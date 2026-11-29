"use client"

import { useState, useEffect, useMemo } from "react"
import Link from "next/link"
import { AppShell } from "@/components/layout/app-shell"
import { getSetlists, type FullSetlist } from "@/lib/setlists"
import {
  getTeamReadinessForSetlist,
  type PracticeStatusRecord,
  type SongReadinessSummary,
} from "@/lib/practice"
import {
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  XCircle,
  Sun,
  Feather,
  Music2,
  ExternalLink,
} from "lucide-react"

export default function TeamReadinessDashboardPage() {
  const [setlists, setSetlists] = useState<FullSetlist[]>([])
  const [selectedSetlistId, setSelectedSetlistId] = useState<string>("")
  const [loading, setLoading] = useState(true)
  const [readinessData, setReadinessData] = useState<{
    statuses: PracticeStatusRecord[]
    summaries: SongReadinessSummary[]
  }>({ statuses: [], summaries: [] })

  useEffect(() => {
    async function loadInitial() {
      setLoading(true)
      const list = await getSetlists()
      setSetlists(list)
      const current = list[0]
      if (current) {
        setSelectedSetlistId(current.id)
        const rd = await getTeamReadinessForSetlist(current.id)
        setReadinessData(rd)
      }
      setLoading(false)
    }
    loadInitial()
  }, [])

  const handleSelectSetlist = async (id: string) => {
    setSelectedSetlistId(id)
    setLoading(true)
    const rd = await getTeamReadinessForSetlist(id)
    setReadinessData(rd)
    setLoading(false)
  }

  const currentSetlist = useMemo(
    () => setlists.find((s) => s.id === selectedSetlistId) || setlists[0] || null,
    [setlists, selectedSetlistId]
  )

  const overallStats = useMemo(() => {
    const statuses = readinessData.statuses
    if (statuses.length === 0) {
      return { ready: 0, needsWork: 0, notStarted: 0, readyPct: 0, needsWorkPct: 0, notStartedPct: 0 }
    }
    const ready = statuses.filter((s) => s.status === "ready").length
    const needsWork = statuses.filter((s) => s.status === "needs_work").length
    const notStarted = statuses.filter((s) => s.status === "not_started").length
    const total = statuses.length
    return {
      ready,
      needsWork,
      notStarted,
      readyPct: Math.round((ready / total) * 100),
      needsWorkPct: Math.round((needsWork / total) * 100),
      notStartedPct: Math.round((notStarted / total) * 100),
    }
  }, [readinessData.statuses])

  return (
    <AppShell>
      <div className="max-w-4xl mx-auto space-y-6 pb-8">
        {/* Top Navigation */}
        <div className="flex items-center justify-between px-1">
          <Link
            href="/practice"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Practice Hub</span>
          </Link>

          <Link
            href="/setlists"
            className="text-xs text-primary hover:underline font-semibold"
          >
            View Weekly Setlists
          </Link>
        </div>

        {/* Hero Summary Card */}
        <div className="rounded-3xl border border-border bg-card p-6 sm:p-7 shadow-xs space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="space-y-1.5">
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-secondary text-muted-foreground text-[11px] font-semibold border border-border">
                Sunday Rehearsal Readiness
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
                Team Practice Status
              </h1>
              <p className="text-xs sm:text-sm text-muted-foreground max-w-lg leading-relaxed">
                Track who has checked in for each song and spot which parts need extra focus at Sunday morning rehearsal.
              </p>
            </div>

            {/* Service Date Selector */}
            <div className="flex items-center gap-2 bg-secondary/50 border border-border px-3.5 py-2 rounded-full shrink-0 self-start">
              <span className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">
                Service
              </span>
              <select
                aria-label="Select service date"
                value={selectedSetlistId}
                onChange={(e) => handleSelectSetlist(e.target.value)}
                className="text-xs font-bold bg-transparent text-foreground focus:outline-none cursor-pointer"
              >
                {setlists.map((s) => (
                  <option key={s.id} value={s.id}>
                    {new Date(s.service_date + "T00:00:00").toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                    })}{" "}
                    ({s.song_leader_name || "Leader"})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Overall Progress Meter */}
          <div className="p-4 rounded-2xl bg-secondary/40 border border-border/80 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <span className="font-bold text-foreground">
                Overall Lineup Readiness: {overallStats.readyPct}% Ready
              </span>
              <div className="flex items-center gap-3 text-[11px] font-semibold">
                <span className="inline-flex items-center gap-1 text-emerald-700">
                  <span className="h-2 w-2 rounded-full bg-emerald-600" />
                  {overallStats.ready} Ready
                </span>
                <span className="inline-flex items-center gap-1 text-amber-700">
                  <span className="h-2 w-2 rounded-full bg-amber-500" />
                  {overallStats.needsWork} Needs Work
                </span>
                <span className="inline-flex items-center gap-1 text-red-700">
                  <span className="h-2 w-2 rounded-full bg-red-600" />
                  {overallStats.notStarted} Not Started
                </span>
              </div>
            </div>

            {/* Multi-segment progress bar */}
            <div className="h-2.5 w-full rounded-full bg-border/80 overflow-hidden flex">
              <div
                style={{ width: `${overallStats.readyPct}%` }}
                className="bg-emerald-600 transition-all duration-500"
                title={`${overallStats.ready} ready`}
              />
              <div
                style={{ width: `${overallStats.needsWorkPct}%` }}
                className="bg-amber-500 transition-all duration-500"
                title={`${overallStats.needsWork} needs work`}
              />
              <div
                style={{ width: `${overallStats.notStartedPct}%` }}
                className="bg-red-600 transition-all duration-500"
                title={`${overallStats.notStarted} not started`}
              />
            </div>
          </div>
        </div>

        {/* Songs Readiness Breakdown */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 px-1">
            <Music2 className="w-4 h-4 text-foreground" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-foreground">
              Readiness by Song in Setlist
            </h2>
          </div>

          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-36 rounded-3xl border border-border bg-card animate-pulse" />
              ))}
            </div>
          ) : !currentSetlist?.songs || currentSetlist.songs.length === 0 ? (
            <div className="p-10 text-center text-xs text-muted-foreground border border-dashed border-border rounded-3xl bg-card">
              No songs in this setlist.
            </div>
          ) : (
            <div className="space-y-4">
              {currentSetlist.songs.map((song, idx) => {
                const songStatuses = readinessData.statuses.filter(
                  (s) => s.song_id === song.song_id
                )
                const isJoyful = song.category === "joyful"
                const songReadyCount = songStatuses.filter((s) => s.status === "ready").length

                return (
                  <div
                    key={song.id || idx}
                    className="rounded-3xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-4"
                  >
                    {/* Song Header */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-border/70">
                      <div className="flex items-center gap-3.5 min-w-0">
                        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-secondary text-foreground font-bold text-sm shrink-0">
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <Link
                              href={`/songs/${song.song_id}`}
                              className="font-bold text-base text-foreground hover:text-primary hover:underline truncate"
                            >
                              {song.title}
                            </Link>
                            <span className="px-2.5 py-0.5 rounded-full bg-secondary border border-border text-[11px] font-bold text-foreground">
                              Key {song.assigned_key}
                            </span>
                          </div>
                          <p className="text-xs text-muted-foreground inline-flex items-center gap-1.5 mt-0.5">
                            {isJoyful ? (
                              <Sun className="w-3 h-3 shrink-0" />
                            ) : (
                              <Feather className="w-3 h-3 shrink-0" />
                            )}
                            <span>{song.artist}</span>
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 self-start sm:self-center">
                        {songStatuses.length > 0 && (
                          <span className="px-3 py-1 rounded-full bg-secondary text-xs font-semibold text-foreground">
                            {songReadyCount}/{songStatuses.length} Ready
                          </span>
                        )}
                        {song.reference_url && (
                          <a
                            href={song.reference_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-border bg-card hover:bg-secondary text-xs font-semibold text-foreground transition"
                          >
                            <span>Reference</span>
                            <ExternalLink className="w-3 h-3 text-muted-foreground" />
                          </a>
                        )}
                      </div>
                    </div>

                    {/* Musician Check-ins Grid */}
                    <div className="space-y-2.5">
                      <p className="text-[11px] uppercase font-bold tracking-wider text-muted-foreground">
                        Musician Check-ins
                      </p>

                      {songStatuses.length === 0 ? (
                        <div className="py-5 px-4 rounded-2xl border border-dashed border-border/80 bg-secondary/20 text-center text-xs text-muted-foreground">
                          Awaiting member check-ins for this song.
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                          {songStatuses.map((st) => {
                            const isReady = st.status === "ready"
                            const isNeedsWork = st.status === "needs_work"

                            return (
                              <div
                                key={st.id}
                                className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl border border-border bg-secondary/30"
                              >
                                <div className="min-w-0">
                                  <p className="font-bold text-xs text-foreground truncate">
                                    {st.user_name}
                                  </p>
                                  <p className="text-[11px] text-muted-foreground truncate">
                                    {st.instrument}
                                  </p>
                                </div>

                                <div className="shrink-0">
                                  {isReady ? (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-600 text-white text-[10px] font-semibold">
                                      <CheckCircle2 className="w-3 h-3" />
                                      <span>Ready</span>
                                    </span>
                                  ) : isNeedsWork ? (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-500 text-white text-[10px] font-semibold">
                                      <AlertCircle className="w-3 h-3" />
                                      <span>Needs Work</span>
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-red-600 text-white text-[10px] font-semibold">
                                      <XCircle className="w-3 h-3" />
                                      <span>Not Started</span>
                                    </span>
                                  )}
                                </div>
                              </div>
                            )
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  )
}
