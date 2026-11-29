"use client"

import { useState, useEffect, useRef } from "react"
import Link from "next/link"
import { AppShell } from "@/components/layout/app-shell"
import {
  getChatHistory,
  saveChatHistory,
  clearChatHistory,
  sendChatMessage,
  type ChatMessage,
  INITIAL_ASSISTANT_MESSAGE,
} from "@/lib/ai/chat"
import { buildWorshipTeamContext } from "@/lib/ai/chat-context"
import { getSongs } from "@/lib/songs"
import { getSetlists, type FullSetlist } from "@/lib/setlists"
import { AiFeedbackButtons } from "@/components/ai/ai-feedback-buttons"
import { AiUsageIndicator } from "@/components/ai/ai-usage-indicator"
import type { Song } from "@/types/database"
import {
  Sparkles,
  Send,
  Loader2,
  Trash2,
  Copy,
  Check,
  User,
  Bot,
  Calendar,
  Music2,
  Mic2,
  Sliders,
  ListMusic,
  ArrowUpRight,
} from "lucide-react"

const STARTER_PROMPTS = [
  {
    title: "Balanced 5-Song Setlist",
    prompt: "Suggest a 5-song setlist for Andrei in Key of D",
    icon: ListMusic,
  },
  {
    title: "Smooth Key Transition",
    prompt: "How to transition between Joyful (Key G) and Worship (Key D)?",
    icon: Sliders,
  },
  {
    title: "9:00 AM Rehearsal Plan",
    prompt: "Sunday 9:00 AM rehearsal checklist for drums & keys",
    icon: Calendar,
  },
  {
    title: "Vocal Sweet Spots",
    prompt: "What are the vocal sweet spots for France, Maegan, and Argel?",
    icon: Mic2,
  },
]

const QUICK_DIRECTOR_ACTIONS = [
  {
    label: "Build a 5-Song Sunday Arc",
    prompt: "Build a balanced 5-song Sunday setlist (2 Joyful, 3 Worship) from our library with recommended keys.",
  },
  {
    label: "Keys & Pad Transitions",
    prompt: "Give Dave (Keys 1) and Rym (Keys 2) smooth pad transition ideas for this Sunday's songs.",
  },
  {
    label: "Drums & Bass Dynamics",
    prompt: "Give Aeron/Kyle (Drums) and Lowell (Bass) groove and dynamic build cues for this Sunday's lineup.",
  },
  {
    label: "Vocal Harmonies & Cues",
    prompt: "Suggest backup vocal harmony parts for Andrei, Roxh, Argel, and Deanne on this Sunday's worship songs.",
  },
]

/** Renders rich structured markdown (### headings, numbered steps, bullets, `chips`, **bold**, > tips) cleanly */
function renderFormattedMessage(content: string) {
  const lines = content.split("\n")

  const renderInline = (text: string) => {
    const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g)
    return parts.map((part, i) => {
      if (part.startsWith("**") && part.endsWith("**")) {
        return (
          <strong key={i} className="font-bold text-foreground">
            {part.slice(2, -2)}
          </strong>
        )
      }
      if (part.startsWith("`") && part.endsWith("`")) {
        return (
          <span
            key={i}
            className="inline-flex items-center px-2 py-0.5 mx-0.5 rounded-full bg-secondary border border-border text-[11px] font-bold text-primary align-baseline"
          >
            {part.slice(1, -1)}
          </span>
        )
      }
      return <span key={i}>{part}</span>
    })
  }

  return (
    <div className="space-y-2">
      {lines.map((line, idx) => {
        const trimmed = line.trim()
        if (!trimmed) return <div key={idx} className="h-1" />

        // Section Heading (### ...)
        if (trimmed.startsWith("### ")) {
          return (
            <div
              key={idx}
              className="flex items-center gap-2 pt-1 pb-1.5 border-b border-border/70"
            >
              <span className="h-4 w-1 rounded-full bg-primary shrink-0" />
              <h3 className="text-sm font-extrabold tracking-tight text-primary">
                {trimmed.slice(4)}
              </h3>
            </div>
          )
        }

        // Callout / Tip line (> ...)
        if (trimmed.startsWith("> ")) {
          return (
            <div
              key={idx}
              className="mt-2 px-3.5 py-2.5 rounded-2xl bg-secondary/60 border border-border text-xs text-foreground leading-relaxed"
            >
              {renderInline(trimmed.slice(2))}
            </div>
          )
        }

        // Numbered List Item (1. ...)
        const numMatch = trimmed.match(/^(\d+)\.\s+(.*)$/)
        if (numMatch) {
          return (
            <div key={idx} className="flex items-start gap-2.5 pl-0.5">
              <span className="mt-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-primary-foreground text-[10px] font-bold shrink-0">
                {numMatch[1]}
              </span>
              <span className="flex-1 leading-relaxed">{renderInline(numMatch[2])}</span>
            </div>
          )
        }

        // Bullet List Item (- ... or • ...)
        if (trimmed.startsWith("- ") || trimmed.startsWith("• ")) {
          return (
            <div key={idx} className="flex items-start gap-2.5 pl-1">
              <span className="mt-2 h-1.5 w-1.5 rounded-full bg-primary shrink-0" />
              <span className="flex-1 leading-relaxed">{renderInline(trimmed.slice(2))}</span>
            </div>
          )
        }

        return (
          <p key={idx} className="leading-relaxed">
            {renderInline(line)}
          </p>
        )
      })}
    </div>
  )
}

export default function WorshipAiChatPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState("")
  const [sending, setSending] = useState(false)
  const [copiedId, setCopiedId] = useState<string | null>(null)

  const [songs, setSongs] = useState<Song[]>([])
  const [activeSetlist, setActiveSetlist] = useState<FullSetlist | null>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setMessages(getChatHistory())

    async function loadContext() {
      try {
        const songData = await getSongs()
        setSongs(songData)
        const setlists = await getSetlists()
        if (setlists && setlists.length > 0) {
          setActiveSetlist(setlists[0])
        }
      } catch (err) {
        console.error("Failed to load context for AI chat:", err)
      }
    }
    loadContext()
  }, [])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages, sending])

  const handleSend = async (textToSend?: string) => {
    const prompt = (textToSend || input).trim()
    if (!prompt || sending) return

    const userMsg: ChatMessage = {
      id: `usr-${Date.now()}`,
      role: "user",
      content: prompt,
      createdAt: new Date().toISOString(),
    }

    const updated = [...messages, userMsg]
    setMessages(updated)
    saveChatHistory(updated)
    setInput("")
    setSending(true)

    try {
      const systemContext = buildWorshipTeamContext({
        songs,
        activeSetlist,
      })

      const reply = await sendChatMessage(updated, prompt, systemContext)
      const withReply = [...updated, reply]
      setMessages(withReply)
      saveChatHistory(withReply)
    } catch (err) {
      console.error("Chat message error:", err)
    } finally {
      setSending(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const handleClear = () => {
    if (window.confirm("Clear conversation history?")) {
      clearChatHistory()
      setMessages([INITIAL_ASSISTANT_MESSAGE])
    }
  }

  const handleCopyMessage = (id: string, text: string) => {
    navigator.clipboard.writeText(text)
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  return (
    <AppShell>
      <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-5 items-start">
        {/* Main Chat Workspace Card */}
        <div className="rounded-3xl border border-border bg-card shadow-xs flex flex-col h-[calc(100vh-8rem)] min-h-[560px] overflow-hidden">
          {/* Header Bar */}
          <div className="flex items-center justify-between px-5 py-4 border-b border-border/70 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-2xl bg-primary text-primary-foreground flex items-center justify-center shrink-0 shadow-xs">
                <Sparkles className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-sm sm:text-base font-extrabold tracking-tight text-foreground">
                    Worship Director AI
                  </h1>
                  <span className="px-2.5 py-0.5 rounded-full bg-secondary border border-border text-[10px] font-bold text-muted-foreground">
                    Gemini 2.5 Flash
                  </span>
                </div>
                <p className="text-xs text-muted-foreground truncate">
                  Connected to your song library, roster, and Sunday setlists
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <AiUsageIndicator compact />

              <button
                type="button"
                onClick={handleClear}
                className="h-8 w-8 inline-flex items-center justify-center rounded-full border border-border bg-card text-muted-foreground hover:text-red-600 hover:bg-red-50 transition cursor-pointer"
                title="Clear conversation"
                aria-label="Clear conversation"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Message Stream */}
          <div className="flex-1 overflow-y-auto px-5 py-5 space-y-4 bg-secondary/20">
            {messages.map((msg) => {
              const isUser = msg.role === "user"

              return (
                <div
                  key={msg.id}
                  className={`flex gap-3 ${isUser ? "justify-end" : "justify-start"} animate-in fade-in duration-150`}
                >
                  {!isUser && (
                    <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center shrink-0 mt-0.5 shadow-2xs">
                      <Bot className="w-4 h-4" />
                    </div>
                  )}

                  <div
                    className={`group relative max-w-[88%] sm:max-w-[82%] rounded-3xl px-5 py-4 text-[13px] sm:text-sm leading-relaxed ${
                      isUser
                        ? "bg-primary text-primary-foreground font-medium rounded-tr-sm shadow-xs"
                        : "bg-card border border-border text-foreground rounded-tl-sm shadow-xs"
                    }`}
                  >
                    {isUser ? (
                      <div className="whitespace-pre-wrap">{msg.content}</div>
                    ) : (
                      renderFormattedMessage(msg.content)
                    )}

                    {/* Message footer & feedback / copy controls */}
                    <div
                      className={`flex items-center justify-between gap-2 mt-2.5 pt-2 border-t ${
                        isUser
                          ? "border-primary-foreground/15 text-primary-foreground/75"
                          : "border-border/60 text-muted-foreground"
                      }`}
                    >
                      <span className="text-[10px]">
                        {new Date(msg.createdAt).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>

                      <div className="flex items-center gap-1.5">
                        {!isUser && (
                          <AiFeedbackButtons
                            targetId={msg.id}
                            feature="chat"
                            model={msg.model}
                          />
                        )}

                        <button
                          type="button"
                          onClick={() => handleCopyMessage(msg.id, msg.content)}
                          className="opacity-70 group-hover:opacity-100 hover:text-foreground transition p-0.5 cursor-pointer"
                          title="Copy response"
                        >
                          {copiedId === msg.id ? (
                            <Check className="w-3 h-3 text-emerald-600" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>

                  {isUser && (
                    <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center shrink-0 mt-0.5">
                      <User className="w-4 h-4" />
                    </div>
                  )}
                </div>
              )
            })}

            {sending && (
              <div className="flex gap-3 justify-start animate-in fade-in duration-150">
                <div className="w-8 h-8 rounded-full bg-secondary border border-border text-foreground flex items-center justify-center shrink-0 mt-0.5">
                  <Bot className="w-4 h-4" />
                </div>
                <div className="px-4 py-3 rounded-3xl bg-secondary/35 border border-border/80 rounded-tl-sm flex items-center gap-2 text-xs text-muted-foreground">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />
                  <span>Thinking with your team context...</span>
                </div>
              </div>
            )}

            {/* Starter Prompt Cards inside empty chat state */}
            {messages.length <= 2 && !sending && (
              <div className="pt-4 space-y-2.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground px-1">
                  Try Asking
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {STARTER_PROMPTS.map((item, idx) => {
                    const Icon = item.icon
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleSend(item.prompt)}
                        className="group p-3.5 rounded-2xl border border-border bg-card hover:bg-secondary/50 hover:border-primary/30 transition text-left space-y-1 cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-foreground">
                            <Icon className="w-3.5 h-3.5 text-primary" />
                            <span>{item.title}</span>
                          </span>
                          <ArrowUpRight className="w-3.5 h-3.5 text-muted-foreground group-hover:text-primary transition" />
                        </div>
                        <p className="text-[11px] text-muted-foreground line-clamp-2">
                          {item.prompt}
                        </p>
                      </button>
                    )
                  })}
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Message Input Bar */}
          <div className="p-4 border-t border-border/70 bg-secondary/20 shrink-0">
            <div className="flex items-end gap-2 rounded-2xl border border-border bg-card px-3.5 py-2 shadow-2xs focus-within:border-primary/40 transition">
              <textarea
                rows={1}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask anything about setlists, vocal keys, transitions, or rehearsal cues..."
                className="flex-1 bg-transparent py-1.5 text-xs sm:text-sm text-foreground focus:outline-none resize-none leading-relaxed placeholder:text-muted-foreground/75 max-h-28"
              />

              <button
                type="button"
                disabled={!input.trim() || sending}
                onClick={() => handleSend()}
                className="h-9 w-9 inline-flex items-center justify-center rounded-full bg-primary hover:opacity-90 disabled:opacity-35 text-primary-foreground shadow-xs transition shrink-0 cursor-pointer disabled:cursor-not-allowed"
                title="Send message"
                aria-label="Send message"
              >
                {sending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Right Side Panel: Live Context + Quick Director Actions */}
        <div className="space-y-4">
          {/* Card 1: Active Context Snapshot */}
          <div className="rounded-3xl border border-border bg-card p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Loaded Team Context
              </h2>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 text-[10px] font-bold">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
                Active
              </span>
            </div>

            {activeSetlist ? (
              <div className="space-y-3">
                <div className="p-3.5 rounded-2xl bg-secondary/40 border border-border/80 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Next Service</span>
                    <span className="font-bold text-foreground">{activeSetlist.service_date}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Song Leader</span>
                    <span className="font-bold text-foreground">
                      {activeSetlist.song_leader_name || "Unassigned"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Drummer</span>
                    <span className="font-bold text-foreground">
                      {activeSetlist.drummer_name || "Unassigned"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Songs in Library</span>
                    <span className="font-bold text-foreground">{songs.length} songs</span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={sending}
                  onClick={() =>
                    handleSend(
                      `Create a concise 9:00 AM Sunday rehearsal plan for ${activeSetlist.service_date} (Leader: ${activeSetlist.song_leader_name || "Team"}, Drummer: ${activeSetlist.drummer_name || "Rotation"}) covering transitions, keys, and dynamics.`
                    )
                  }
                  className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full bg-primary text-primary-foreground text-xs font-semibold hover:opacity-90 transition shadow-xs cursor-pointer disabled:opacity-50"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Prep 9AM Rehearsal Plan</span>
                </button>
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">
                Loading active setlist and {songs.length} library songs...
              </p>
            )}
          </div>

          {/* Card 2: Quick Director Actions */}
          <div className="rounded-3xl border border-border bg-card p-5 shadow-xs space-y-3">
            <div className="flex items-center gap-2">
              <Music2 className="w-4 h-4 text-primary" />
              <h2 className="text-xs font-bold uppercase tracking-wider text-foreground">
                Quick Director Prompts
              </h2>
            </div>

            <div className="space-y-2">
              {QUICK_DIRECTOR_ACTIONS.map((action, idx) => (
                <button
                  key={idx}
                  type="button"
                  disabled={sending}
                  onClick={() => handleSend(action.prompt)}
                  className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl border border-border bg-secondary/30 hover:bg-secondary/70 text-xs font-semibold text-foreground transition text-left cursor-pointer disabled:opacity-50"
                >
                  <span className="truncate">{action.label}</span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                </button>
              ))}
            </div>

            <div className="pt-2 border-t border-border/70">
              <Link
                href="/setlists/builder"
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline"
              >
                <span>Open Setlist Builder →</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  )
}
