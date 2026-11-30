"use client"

import { useState, useEffect } from "react"
import { MessageSquarePlus, Send, CheckCircle2 } from "lucide-react"

interface TeamFeedbackEntry {
  id: string
  category: "song_request" | "feature" | "bug"
  message: string
  createdAt: string
}

const TEAM_FEEDBACK_KEY = "worshipflow_team_feedback_v1"

export function TeamFeedbackCard() {
  const [category, setCategory] = useState<"song_request" | "feature" | "bug">("song_request")
  const [message, setMessage] = useState("")
  const [submitted, setSubmitted] = useState(false)
  const [entries, setEntries] = useState<TeamFeedbackEntry[]>([])

  useEffect(() => {
    try {
      const raw = localStorage.getItem(TEAM_FEEDBACK_KEY)
      if (raw) setEntries(JSON.parse(raw))
    } catch {
      // ignore
    }
  }, [])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!message.trim()) return

    const newEntry: TeamFeedbackEntry = {
      id: `fb-${Date.now()}`,
      category,
      message: message.trim(),
      createdAt: new Date().toISOString(),
    }

    const updated = [newEntry, ...entries].slice(0, 10)
    setEntries(updated)
    try {
      localStorage.setItem(TEAM_FEEDBACK_KEY, JSON.stringify(updated))
    } catch {
      // ignore
    }

    setMessage("")
    setSubmitted(true)
    setTimeout(() => setSubmitted(false), 2500)
  }

  return (
    <section className="rounded-3xl border border-border bg-card p-6 shadow-xs space-y-4">
      <div className="flex items-center justify-between pb-3.5 border-b border-border/70">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-2xl bg-secondary text-foreground">
            <MessageSquarePlus className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-foreground">Team Requests &amp; Feedback</h2>
            <p className="text-xs text-muted-foreground">
              Log new song requests, feature ideas, or rehearsal app issues.
            </p>
          </div>
        </div>
        {submitted && (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-semibold">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Logged</span>
          </span>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: "song_request", label: "Song Request" },
              { id: "feature", label: "Feature Idea" },
              { id: "bug", label: "Report Issue" },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setCategory(opt.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
                category === opt.id
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-secondary/40 text-muted-foreground hover:text-foreground"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="flex gap-2">
          <input
            type="text"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Suggest a song for next month or share rehearsal app feedback..."
            className="flex-1 h-10 px-4 rounded-full border border-border bg-secondary/25 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
          />
          <button
            type="submit"
            disabled={!message.trim()}
            className="inline-flex items-center gap-1.5 px-5 h-10 rounded-full bg-primary text-primary-foreground text-xs font-semibold hover:opacity-90 disabled:opacity-40 transition shadow-xs cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Send</span>
          </button>
        </div>
      </form>

      {entries.length > 0 && (
        <div className="space-y-2 pt-2 border-t border-border/70">
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block">
            Recent Notes ({entries.length})
          </span>
          <div className="space-y-1.5 max-h-36 overflow-y-auto">
            {entries.slice(0, 4).map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-2 px-3.5 py-2 rounded-2xl bg-secondary/35 border border-border/70 text-xs"
              >
                <span className="font-medium text-foreground truncate">{item.message}</span>
                <span className="px-2.5 py-0.5 rounded-full bg-card border border-border text-[10px] font-semibold text-muted-foreground capitalize shrink-0">
                  {item.category.replace("_", " ")}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  )
}
