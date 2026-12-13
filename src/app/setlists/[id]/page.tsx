"use client"

import { useState, useEffect } from "react"
import { useParams } from "next/navigation"
import Link from "next/link"
import { AppShell } from "@/components/layout/app-shell"
import { getSetlistById, type FullSetlist } from "@/lib/setlists"
import { PracticeCheckinBadge } from "@/components/practice/practice-checkin-badge"
import { getTeamReadinessForSetlist, type PracticeStatusRecord } from "@/lib/practice"
import { RehearsalBriefingModal } from "@/components/ai/rehearsal-briefing-modal"
import { ShareSetlistButton } from "@/components/setlist/share-setlist-button"
import {
  ArrowLeft,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Sparkles,
  Music2,
  Sliders,
} from "lucide-react"

function getInitials(name?: string | null) {
  if (!name) return "—"
  return (
    name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || "")
      .join("") || "—"
  )
}

function formatServiceDateLong(dateStr: string) {
  const parsed = new Date(dateStr + "T00:00:00")
  if (Number.isNaN(parsed.getTime())) return dateStr
  return parsed.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  })
}

export default function SetlistDetailPage() {
  const params = useParams()
  const setlistId = params.id as string

  const [setlist, setSetlist] = useState<FullSetlist | null>(null)
  const [loading, setLoading] = useState(true)
  const [teamStatuses, setTeamStatuses] = useState<PracticeStatusRecord[]>([])
  const [showBriefingModal, setShowBriefingModal] = useState(false)

  useEffect(() => {
    async function load() {
      if (!setlistId) return
      try {
        const [data, rd] = await Promise.all([
          getSetlistById(setlistId),
          getTeamReadinessForSetlist(setlistId),
        ])
        setSetlist(data)
        setTeamStatuses(rd.statuses)
      } catch (err) {
        console.error("Failed to load setlist:", err)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [setlistId])

  if (loading) {
    return (
      <AppShell>
        <div className="flex h-64 items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      </AppShell>
    )
  }

  if (!setlist) {
    return (
      <AppShell>
        <div className="rounded-3xl border border-border/80 bg-card p-12 text-center space-y-3">
          <h2 className="text-lg font-bold text-primary">Setlist not found</h2>
          <p className="text-xs text-muted-foreground">
            This setlist may have been removed or the link is no longer valid.
          </p>
          <Link
            href="/setlists"
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-primary text-primary-foreground text-xs font-semibold"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Setlists</span>
          </Link>
        </div>
      </AppShell>
    )
  }

  const allSongs = setlist.songs || []
  const joyfulSongs = allSongs.filter((s) => s.category === "joyful")
  const worshipSongs = allSongs.filter((s) => s.category === "worship")
  const readyCount = teamStatuses.filter((s) => s.status === "ready").length
  const readyPct =
    teamStatuses.length > 0 ? Math.round((readyCount / teamStatuses.length) * 100) : 0

  const renderSongCard = (
    song: NonNullable<FullSetlist["songs"]>[number],
    displayNumber: number
  ) => {
    const structure = song.custom_structure || song.default_structure || []
    const isCustom = !!song.custom_structure

    return (
      <div
        key={song.id}
        className="rounded-2xl border border-border/80 bg-card p-5 shadow-[0_1px_3px_rgba(15,37,74,0.03)] hover:border-primary/30 transition-all space-y-4"
      >
        {/* Row 1: Song Identity + Key & Quick Links */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <span className="h-9 w-9 rounded-xl bg-[#EFF4FA] dark:bg-white/10 text-[#0F254A] dark:text-white font-mono font-extrabold text-xs flex items-center justify-center shrink-0">
              {String(displayNumber).padStart(2, "0")}
            </span>
            <div className="min-w-0">
              <Link
                href={`/songs/${song.song_id}`}
                className="font-bold text-sm sm:text-[15px] text-[#0F254A] dark:text-white hover:underline transition-colors truncate block"
              >
                {song.title}
              </Link>
              <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                <span className="truncate">{song.artist}</span>
                {song.bpm && (
                  <>
                    <span className="text-border">•</span>
                    <span className="tabular-nums font-medium">{song.bpm} BPM</span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap shrink-0">
            <span className="inline-flex items-center h-8 px-3 rounded-full bg-[#0F254A] text-white font-mono font-bold text-xs">
              Key {song.assigned_key}
            </span>

            {song.reference_url && (
              <a
                href={song.reference_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full border border-border bg-card hover:bg-secondary text-xs font-semibold text-foreground transition-colors"
              >
                <Music2 className="h-3.5 w-3.5 text-muted-foreground" />
                <span>Reference</span>
                <ExternalLink className="h-3 w-3 text-muted-foreground" />
              </a>
            )}

            <Link
              href={`/songs/${song.song_id}`}
              className="inline-flex items-center gap-1 h-8 px-3.5 rounded-full border border-border bg-card hover:bg-secondary text-xs font-semibold text-[#0F254A] dark:text-white transition-colors"
            >
              <span>Chords</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {/* Row 2: Clean Light Arrangement Blueprint */}
        {structure.length > 0 && (
          <div className="pt-3.5 border-t border-border/60 space-y-2.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted-foreground">
                  Arrangement Blueprint
                </span>
                {isCustom && (
                  <span className="px-2 py-0.5 rounded-full bg-[#EFF4FA] dark:bg-white/10 text-[#0F254A] dark:text-slate-200 text-[10px] font-semibold">
                    Sunday Custom Flow
                  </span>
                )}
              </div>
              <Link
                href={`/songs/${song.song_id}/structure`}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-muted-foreground hover:text-primary transition-colors"
              >
                <Sliders className="w-3 h-3" />
                <span>Edit Flow</span>
              </Link>
            </div>

            <div className="flex items-center flex-wrap gap-1.5">
              {structure.map((sec, idx) => (
                <div key={sec.id || idx} className="inline-flex items-center gap-1.5">
                  <span
                    title={sec.notes || undefined}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-background border border-border/80 text-foreground"
                  >
                    <span className="text-[9px] font-bold text-muted-foreground leading-none">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <span className="text-[11px] font-bold leading-none">
                      {sec.name}
                    </span>
                    {sec.repeats && sec.repeats > 1 && (
                      <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded-md bg-[#0F254A]/10 text-[#0F254A] dark:bg-white/15 dark:text-white leading-none">
                        ×{sec.repeats}
                      </span>
                    )}
                  </span>

                  {idx < structure.length - 1 && (
                    <span className="text-[10px] text-slate-300 dark:text-slate-600 select-none">
                      →
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Row 3: Clean Dedicated Practice Check-in Footer */}
        <div className="pt-3.5 border-t border-border/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <span className="text-[11px] font-semibold text-muted-foreground">
            Your Practice Check-in
          </span>
          <PracticeCheckinBadge
            setlistId={setlist.id}
            songId={song.song_id}
            songTitle={song.title}
            size="sm"
          />
        </div>
      </div>
    )
  }

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Top Back Link & Utility Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/setlists"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-primary transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Setlists</span>
          </Link>

          <div className="flex items-center gap-2 flex-wrap">
            <ShareSetlistButton setlist={setlist} />

            <button
              type="button"
              onClick={() => setShowBriefingModal(true)}
              className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full border border-border bg-card text-primary text-xs font-semibold hover:bg-secondary transition-colors cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              <span>9AM Briefing</span>
            </button>

            <Link
              href={`/perform/${setlist.id}`}
              className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-semibold shadow-xs transition-colors"
            >
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-white" />
              </span>
              <span>Live Mode</span>
            </Link>
          </div>
        </div>

        {/* Hero Card: Single Deep Navy Highlight (Consistent with Setlists, Song Library, Practice Hub) */}
        <div className="rounded-3xl bg-[#0F254A] text-white p-6 sm:p-8 shadow-sm">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-3 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/12 border border-white/15 text-[11px] font-semibold text-white capitalize">
                  <Calendar className="w-3 h-3" />
                  <span>{setlist.status}</span>
                </span>
                <span className="text-xs font-medium text-blue-200/80">
                  Rehearsal 9:00 AM · Service 1:30 PM · {allSongs.length}{" "}
                  {allSongs.length === 1 ? "Song" : "Songs"}
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white leading-tight">
                {formatServiceDateLong(setlist.service_date)}
              </h1>

              {setlist.notes && (
                <p className="text-xs sm:text-sm text-blue-100/80 max-w-2xl leading-relaxed">
                  {setlist.notes}
                </p>
              )}
            </div>

            <div className="flex items-center gap-2.5 flex-wrap shrink-0">
              <Link
                href="/practice"
                className="inline-flex items-center gap-2 h-10 px-5 rounded-full bg-white text-[#0F254A] hover:bg-blue-50 text-xs font-bold shadow-xs transition-colors"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>Check-in Practice</span>
              </Link>

              <Link
                href="/practice/readiness"
                className="inline-flex items-center gap-1.5 h-10 px-4 rounded-full bg-white/10 hover:bg-white/18 border border-white/15 text-white text-xs font-semibold transition-colors"
              >
                <span>Team Readiness</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>

        {/* 4-Column Roster & Readiness Summary Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {/* Song Leader */}
          <div className="rounded-2xl border border-border/80 bg-card p-4 shadow-[0_1px_3px_rgba(15,37,74,0.03)] flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                Song Leader
              </div>
              <div className="text-sm font-bold text-[#0F254A] dark:text-white truncate mt-1">
                {setlist.song_leader_name || "France"}
              </div>
              <div className="text-[11px] text-muted-foreground mt-0.5">Lead Vocals</div>
            </div>
            <span className="h-10 w-10 rounded-full bg-[#0F254A] text-white text-xs font-bold flex items-center justify-center shrink-0">
              {getInitials(setlist.song_leader_name || "France")}
            </span>
          </div>

          {/* Backup Vocalist */}
          <div className="rounded-2xl border border-border/80 bg-card p-4 shadow-[0_1px_3px_rgba(15,37,74,0.03)] flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                Backup Vocalist
              </div>
              <div className="text-sm font-bold text-[#0F254A] dark:text-white truncate mt-1">
                {setlist.backup_singer_name || "Solo / None"}
              </div>
              <div className="text-[11px] text-muted-foreground mt-0.5">Vocal Harmony</div>
            </div>
            <span className="h-10 w-10 rounded-full bg-[#EFF4FA] dark:bg-white/10 text-[#0F254A] dark:text-white text-xs font-bold flex items-center justify-center shrink-0">
              {getInitials(setlist.backup_singer_name)}
            </span>
          </div>

          {/* Drummer */}
          <div className="rounded-2xl border border-border/80 bg-card p-4 shadow-[0_1px_3px_rgba(15,37,74,0.03)] flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                Drummer
              </div>
              <div className="text-sm font-bold text-[#0F254A] dark:text-white truncate mt-1">
                {setlist.drummer_name || "Aeron"}
              </div>
              <div className="text-[11px] text-muted-foreground mt-0.5">
                Alternating Rotation
              </div>
            </div>
            <span className="h-10 w-10 rounded-full bg-[#EFF4FA] dark:bg-white/10 text-[#0F254A] dark:text-white text-xs font-bold flex items-center justify-center shrink-0">
              {getInitials(setlist.drummer_name || "Aeron")}
            </span>
          </div>

          {/* Team Practice Readiness */}
          <Link
            href="/practice/readiness"
            className="group rounded-2xl border border-border/80 bg-card p-4 shadow-[0_1px_3px_rgba(15,37,74,0.03)] hover:border-primary/35 transition-all flex flex-col justify-between gap-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                Team Readiness
              </span>
              <span className="text-xs font-extrabold text-[#0F254A] dark:text-white tabular-nums">
                {teamStatuses.length > 0 ? `${readyPct}%` : "Open"}
              </span>
            </div>

            <div className="h-1.5 w-full rounded-full bg-secondary overflow-hidden">
              <div
                style={{ width: `${Math.max(8, readyPct)}%` }}
                className="h-full rounded-full bg-[#0F254A] dark:bg-blue-400 transition-all duration-300"
              />
            </div>

            <div className="flex items-center justify-between text-[11px] text-muted-foreground">
              <span>
                {teamStatuses.length > 0
                  ? `${readyCount} of ${teamStatuses.length} ready`
                  : "Check-ins open"}
              </span>
              <span className="font-semibold text-[#0F254A] dark:text-white group-hover:underline">
                Details →
              </span>
            </div>
          </Link>
        </div>

        {/* Run-of-Show Song Sections */}
        <div className="space-y-6">
          {/* Joyful Songs */}
          {joyfulSongs.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center justify-between gap-2 px-1">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#0F254A] dark:bg-blue-400" />
                  <h2 className="text-xs font-bold uppercase tracking-[0.16em] text-[#0F254A] dark:text-white">
                    Joyful Songs · Fast Praise
                  </h2>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-card border border-border/80 text-[11px] font-semibold text-muted-foreground">
                  {joyfulSongs.length} {joyfulSongs.length === 1 ? "song" : "songs"}
                </span>
              </div>

              <div className="space-y-3">
                {joyfulSongs.map((song, idx) => renderSongCard(song, idx + 1))}
              </div>
            </section>
          )}

          {/* Worship Songs */}
          {worshipSongs.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center justify-between gap-2 px-1">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#0F254A] dark:bg-blue-400" />
                  <h2 className="text-xs font-bold uppercase tracking-[0.16em] text-[#0F254A] dark:text-white">
                    Worship Songs · Slow
                  </h2>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-card border border-border/80 text-[11px] font-semibold text-muted-foreground">
                  {worshipSongs.length} {worshipSongs.length === 1 ? "song" : "songs"}
                </span>
              </div>

              <div className="space-y-3">
                {worshipSongs.map((song, idx) =>
                  renderSongCard(song, joyfulSongs.length + idx + 1)
                )}
              </div>
            </section>
          )}
        </div>

        {/* Sunday 9AM Rehearsal Briefing Modal */}
        <RehearsalBriefingModal
          isOpen={showBriefingModal}
          onClose={() => setShowBriefingModal(false)}
          serviceDate={setlist.service_date}
          songLeaderName={setlist.song_leader_name || "Leader"}
          drummerName={setlist.drummer_name || undefined}
          backupSingerName={setlist.backup_singer_name || undefined}
          songs={allSongs.map((s) => ({
            title: s.title,
            key: s.assigned_key,
            category: s.category,
            bpm: s.bpm,
          }))}
          leaderNotes={setlist.notes || undefined}
        />
      </div>
    </AppShell>
  )
}
