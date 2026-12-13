"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { AppShell } from "@/components/layout/app-shell"
import { createSong } from "@/lib/songs"
import { showToast } from "@/components/ui/toast"
import type { SongCategory } from "@/types/database"
import {
  ArrowLeft,
  Music,
  Sun,
  Feather,
  Link as LinkIcon,
  Clock,
  Globe,
  FileText,
  Loader2,
  AlertCircle,
  Plus,
  Check,
} from "lucide-react"

const CHROMATIC_ROOTS = ["C", "Db", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"]

const LANGUAGES = ["English", "Tagalog", "Taglish", "Cebuano", "Instrumental"]

const BPM_PRESETS = [
  { label: "Slow", bpm: "68" },
  { label: "Mid", bpm: "74" },
  { label: "Upbeat", bpm: "120" },
  { label: "Fast", bpm: "128" },
]

export default function NewSongPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Form states
  const [title, setTitle] = useState("")
  const [artist, setArtist] = useState("")
  const [rootKey, setRootKey] = useState("G")
  const [isMinor, setIsMinor] = useState(false)
  const [category, setCategory] = useState<SongCategory>("worship")
  const [bpm, setBpm] = useState<string>("72")
  const [language, setLanguage] = useState("English")
  const [referenceUrl, setReferenceUrl] = useState("")
  const [lyrics, setLyrics] = useState("")

  const fullKey = `${rootKey}${isMinor ? "m" : ""}`

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim() || !artist.trim()) {
      setError("Please fill in both the song title and artist.")
      return
    }

    setLoading(true)
    setError(null)

    const res = await createSong({
      title: title.trim(),
      artist: artist.trim(),
      original_key: fullKey,
      category,
      bpm: bpm ? parseInt(bpm, 10) : null,
      language,
      reference_url: referenceUrl.trim() || null,
      lyrics: lyrics.trim() || null,
    })

    if (res.success) {
      showToast({
        type: "created",
        title: "Song added",
        description: `"${title.trim()}" (${fullKey}) was added to the Song Library.`,
      })
      router.push("/songs")
      router.refresh()
    } else {
      setError(res.error || "Failed to save song to library.")
      setLoading(false)
    }
  }

  return (
    <AppShell>
      <form onSubmit={handleSubmit} className="space-y-6 pb-8">
        {/* Top Back Link */}
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/songs"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-primary transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Song Library</span>
          </Link>
        </div>

        {/* Hero Header Card — Single Deep Navy Focal Banner */}
        <div className="rounded-3xl bg-[#0F254A] text-white p-6 sm:p-7 shadow-sm">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/12 border border-white/15 text-[11px] font-semibold text-white">
                <Music className="w-3 h-3" />
                <span>Master Song Catalog</span>
              </span>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white leading-tight">
                Add New Song
              </h1>
              <p className="text-xs sm:text-sm text-blue-100/80 max-w-xl">
                Register a new praise or worship song with its original key, tempo, reference track, and lyrics.
              </p>
            </div>

            <div className="flex items-center gap-2 flex-wrap text-[11px] font-semibold text-blue-100/90">
              <span className="px-3 py-1.5 rounded-full bg-white/10 border border-white/15 capitalize">
                {category}
              </span>
              <span className="px-3 py-1.5 rounded-full bg-white/10 border border-white/15 font-mono">
                Key {fullKey}
              </span>
              {bpm && (
                <span className="px-3 py-1.5 rounded-full bg-white/10 border border-white/15 tabular-nums">
                  {bpm} BPM
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="flex items-center gap-2 px-4 py-3 rounded-2xl border border-red-200 bg-red-50 text-red-700 text-xs font-medium">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Two-Column Split-Studio Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Column (8 cols): Clean Form Cards */}
          <div className="lg:col-span-8 space-y-5">
            {/* Card 1: Song Identity & Musical Profile */}
            <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-[0_1px_3px_rgba(15,37,74,0.03)] space-y-5">
              <div className="pb-3 border-b border-border/60">
                <h2 className="text-sm font-bold text-[#0F254A] dark:text-white">
                  Song Identity &amp; Musical Profile
                </h2>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  Set the category, title, artist, original key, and base tempo.
                </p>
              </div>

              {/* Category Toggle (Clean RIFF Deep Navy Style) */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                  Song Category
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setCategory("joyful")
                      if (bpm === "72") setBpm("125")
                    }}
                    className={`flex items-center justify-center gap-2 h-11 px-4 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                      category === "joyful"
                        ? "bg-[#0F254A] border-[#0F254A] text-white shadow-xs"
                        : "bg-background/80 border-border/80 text-muted-foreground hover:text-[#0F254A] hover:border-[#0F254A]/35"
                    }`}
                  >
                    <Sun className="h-4 w-4" />
                    <span>Joyful · Fast Praise</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setCategory("worship")
                      if (bpm === "125") setBpm("72")
                    }}
                    className={`flex items-center justify-center gap-2 h-11 px-4 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                      category === "worship"
                        ? "bg-[#0F254A] border-[#0F254A] text-white shadow-xs"
                        : "bg-background/80 border-border/80 text-muted-foreground hover:text-[#0F254A] hover:border-[#0F254A]/35"
                    }`}
                  >
                    <Feather className="h-4 w-4" />
                    <span>Worship · Slow</span>
                  </button>
                </div>
              </div>

              {/* Title & Artist */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                    Song Title *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Holy Forever"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full h-10 px-3.5 rounded-xl border border-border/80 bg-background/80 text-xs font-semibold text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                    Artist / Band *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Chris Tomlin"
                    value={artist}
                    onChange={(e) => setArtist(e.target.value)}
                    className="w-full h-10 px-3.5 rounded-xl border border-border/80 bg-background/80 text-xs font-semibold text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
              </div>

              {/* Tactile Chromatic Original Key Picker */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                    Original Key
                  </label>
                  <div className="inline-flex rounded-full border border-border/80 bg-background p-0.5 text-[10px] font-bold">
                    <button
                      type="button"
                      onClick={() => setIsMinor(false)}
                      className={`px-2.5 py-0.5 rounded-full transition cursor-pointer ${
                        !isMinor
                          ? "bg-[#0F254A] text-white"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      Major
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsMinor(true)}
                      className={`px-2.5 py-0.5 rounded-full transition cursor-pointer ${
                        isMinor
                          ? "bg-[#0F254A] text-white"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      Minor
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-6 sm:grid-cols-12 gap-1.5">
                  {CHROMATIC_ROOTS.map((note) => {
                    const active = rootKey === note
                    return (
                      <button
                        key={note}
                        type="button"
                        onClick={() => setRootKey(note)}
                        className={`h-9 rounded-xl border text-xs font-extrabold transition cursor-pointer ${
                          active
                            ? "bg-[#0F254A] border-[#0F254A] text-white shadow-xs"
                            : "bg-background/80 border-border/80 text-foreground hover:border-[#0F254A]/40 hover:bg-[#EFF4FA]/60"
                        }`}
                      >
                        {note}
                        {isMinor ? "m" : ""}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* BPM & Language */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5" />
                      <span>BPM / Tempo</span>
                    </label>
                    <div className="flex items-center gap-1">
                      {BPM_PRESETS.map((preset) => (
                        <button
                          key={preset.bpm}
                          type="button"
                          onClick={() => setBpm(preset.bpm)}
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold transition cursor-pointer ${
                            bpm === preset.bpm
                              ? "bg-[#0F254A] text-white"
                              : "bg-secondary text-muted-foreground hover:text-[#0F254A]"
                          }`}
                        >
                          {preset.bpm}
                        </button>
                      ))}
                    </div>
                  </div>
                  <input
                    type="number"
                    min="40"
                    max="240"
                    placeholder="72"
                    value={bpm}
                    onChange={(e) => setBpm(e.target.value)}
                    className="w-full h-10 px-3.5 rounded-xl border border-border/80 bg-background/80 text-xs font-bold text-[#0F254A] dark:text-white tabular-nums focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground flex items-center gap-1.5">
                    <Globe className="h-3.5 w-3.5" />
                    <span>Language</span>
                  </label>
                  <select
                    aria-label="Language"
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    className="w-full h-10 px-3.5 rounded-xl border border-border/80 bg-background/80 text-xs font-bold text-[#0F254A] dark:text-white focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer"
                  >
                    {LANGUAGES.map((lang) => (
                      <option key={lang} value={lang}>
                        {lang}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Card 2: Reference Track & Lyrics */}
            <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-[0_1px_3px_rgba(15,37,74,0.03)] space-y-4">
              <div className="pb-3 border-b border-border/60">
                <h2 className="text-sm font-bold text-[#0F254A] dark:text-white">
                  Reference Track &amp; Lyrics
                </h2>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  Attach an official reference recording so the whole band practices the exact same version.
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground flex items-center gap-1.5">
                  <LinkIcon className="h-3.5 w-3.5" />
                  <span>Reference Track Link (YouTube or Spotify)</span>
                </label>
                <input
                  type="url"
                  placeholder="https://www.youtube.com/watch?v=..."
                  value={referenceUrl}
                  onChange={(e) => setReferenceUrl(e.target.value)}
                  className="w-full h-10 px-3.5 rounded-xl border border-border/80 bg-background/80 text-xs text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground flex items-center gap-1.5">
                  <FileText className="h-3.5 w-3.5" />
                  <span>Song Lyrics (Optional)</span>
                </label>
                <textarea
                  rows={6}
                  placeholder="Paste verses, chorus, and bridge lyrics here..."
                  value={lyrics}
                  onChange={(e) => setLyrics(e.target.value)}
                  className="w-full p-3.5 rounded-xl border border-border/80 bg-background/80 text-xs text-foreground placeholder:text-muted-foreground/70 leading-relaxed focus:outline-none focus:ring-1 focus:ring-primary resize-y"
                />
              </div>
            </div>
          </div>

          {/* Right Column (4 cols): Sticky Live Song Card Preview + Submit Dock */}
          <div className="lg:col-span-4 lg:sticky lg:top-20 space-y-4">
            <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-[0_2px_10px_rgba(15,37,74,0.04)] space-y-5">
              <div className="flex items-start justify-between gap-3 pb-4 border-b border-border/60">
                <div className="min-w-0">
                  <div className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#0F254A]/70 dark:text-slate-300">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#0F254A] dark:bg-blue-400" />
                    <span>
                      {language} · {category === "joyful" ? "Joyful" : "Worship"}
                    </span>
                  </div>
                  <h3 className="text-lg font-black tracking-tight text-[#0F254A] dark:text-white truncate mt-1">
                    {title.trim() || "Untitled Song"}
                  </h3>
                  <p className="text-xs text-muted-foreground truncate mt-0.5">
                    {artist.trim() || "Artist / Band"}
                  </p>
                </div>

                {/* Live Key Medallion */}
                <div className="h-12 w-12 rounded-2xl bg-[#0F254A] text-white flex flex-col items-center justify-center shrink-0 shadow-xs">
                  <span className="text-[8px] font-bold uppercase tracking-widest text-blue-200/80 leading-none">
                    KEY
                  </span>
                  <span className="text-base font-black leading-none mt-0.5 font-mono">
                    {fullKey}
                  </span>
                </div>
              </div>

              {/* Metadata Checklist */}
              <div className="space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground font-medium">Base Tempo</span>
                  <span className="font-bold text-[#0F254A] dark:text-white tabular-nums">
                    {bpm ? `${bpm} BPM` : "Free Tempo"}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground font-medium">Reference Audio</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-foreground">
                    {referenceUrl.trim() ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span className="text-emerald-700 dark:text-emerald-400">Linked</span>
                      </>
                    ) : (
                      <span className="text-muted-foreground">Optional</span>
                    )}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground font-medium">Lyrics</span>
                  <span className="font-semibold text-foreground">
                    {lyrics.trim() ? `${lyrics.trim().split("\n").length} lines` : "Optional"}
                  </span>
                </div>
              </div>

              {/* Lyrics Preview Snippet */}
              {lyrics.trim() && (
                <div className="p-3 rounded-xl bg-background/80 border border-border/60 text-[11px] text-muted-foreground line-clamp-3 whitespace-pre-line leading-relaxed">
                  {lyrics.trim()}
                </div>
              )}

              {/* Primary Submit & Cancel Actions */}
              <div className="pt-3.5 border-t border-border/60 space-y-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full inline-flex items-center justify-center gap-2 h-10 px-5 rounded-full bg-[#0F254A] text-white text-xs font-bold hover:opacity-90 transition shadow-xs cursor-pointer disabled:opacity-50"
                >
                  {loading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add Song to Library</span>
                    </>
                  )}
                </button>

                <Link
                  href="/songs"
                  className="w-full inline-flex items-center justify-center h-9 px-4 rounded-full border border-border bg-card text-xs font-semibold text-foreground hover:bg-secondary transition"
                >
                  Cancel
                </Link>
              </div>
            </div>
          </div>
        </div>
      </form>
    </AppShell>
  )
}
