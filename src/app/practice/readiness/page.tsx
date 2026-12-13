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
import type { PracticeStatusType } from "@/types/database"
import {
  CheckCircle2,
  AlertCircle,
  XCircle,
  Sun,
  Feather,
  ExternalLink,
  ChevronRight,
  Music2,
  ArrowUpRight,
} from "lucide-react"

function getInitials(name?: string) {
  if (!name) return "?"
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("")
}

export default function TeamReadinessDashboardPage() {
  const [setlists, setSetlists] = useState<FullSetlist[]>([])
  const [selectedSetlistId, setSelectedSetlistId] = useState<string>("")
  const [selectedSongId, setSelectedSongId] = useState<string>("")
  const [statusFilter, setStatusFilter] = useState<"all" | PracticeStatusType>("all")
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
        setSelectedSongId(current.songs?.[0]?.song_id || "")
        const rd = await getTeamReadinessForSetlist(current.id)
        setReadinessData(rd)
      }
      setLoading(false)
    }
    loadInitial()
  }, [])

  const handleSelectSetlist = async (id: string) => {
    setSelectedSetlistId(id)
    setStatusFilter("all")
    const target = setlists.find((s) => s.id === id)
    setSelectedSongId(target?.songs?.[0]?.song_id || "")
    setLoading(true)
    const rd = await getTeamReadinessForSetlist(id)
    setReadinessData(rd)
    setLoading(false)
  }

  const currentSetlist = useMemo(
    () => setlists.find((s) => s.id === selectedSetlistId) || setlists[0] || null,
    [setlists, selectedSetlistId]
  )

  const songs = currentSetlist?.songs || []

  const activeSong = useMemo(() => {
    if (songs.length === 0) return null
    return songs.find((s) => s.song_id === selectedSongId) || songs[0]
  }, [songs, selectedSongId])

  const overallStats = useMemo(() => {
    const statuses = readinessData.statuses
    if (statuses.length === 0) {
      return { ready: 0, needsWork: 0, notStarted: 0, total: 0, readyPct: 0 }
    }
    const ready = statuses.filter((s) => s.status === "ready").length
    const needsWork = statuses.filter((s) => s.status === "needs_work").length
    const notStarted = statuses.filter((s) => s.status === "not_started").length
    const total = statuses.length
    return {
      ready,
      needsWork,
      notStarted,
      total,
      readyPct: Math.round((ready / total) * 100),
    }
  }, [readinessData.statuses])

  // Compute per-song stats for the left rail + top focus callout
  const songMetrics = useMemo(() => {
    return songs.map((song, idx) => {
      const list = readinessData.statuses.filter((s) => s.song_id === song.song_id)
      const ready = list.filter((s) => s.status === "ready").length
      const needsWork = list.filter((s) => s.status === "needs_work").length
      const notStarted = list.filter((s) => s.status === "not_started").length
      const total = list.length
      const pct = total > 0 ? Math.round((ready / total) * 100) : 0
      return {
        song,
        order: idx + 1,
        list,
        ready,
        needsWork,
        notStarted,
        total,
        pct,
      }
    })
  }, [songs, readinessData.statuses])

  const topFocusSong = useMemo(() => {
    const needingAttention = songMetrics
      .filter((m) => m.total > 0 && m.ready < m.total)
      .sort((a, b) => a.pct - b.pct)
    return needingAttention[0] || null
  }, [songMetrics])

  const activeMetric = useMemo(() => {
    if (!activeSong) return null
    return songMetrics.find((m) => m.song.song_id === activeSong.song_id) || null
  }, [songMetrics, activeSong])

  const filteredMusicians = useMemo(() => {
    if (!activeMetric) return []
    if (statusFilter === "all") return activeMetric.list
    return activeMetric.list.filter((st) => st.status === statusFilter)
  }, [activeMetric, statusFilter])

  // SVG Ring calculation for Overall Readiness
  const ringRadius = 22
  const ringCircumference = 2 * Math.PI * ringRadius
  const ringOffset = ringCircumference - (overallStats.readyPct / 100) * ringCircumference

  const renderStatusPill = (status: PracticeStatusType) => {
    if (status === "ready") {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-600 text-white text-[11px] font-semibold">
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>Ready</span>
        </span>
      )
    }
    if (status === "needs_work") {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500 text-white text-[11px] font-semibold">
          <AlertCircle className="w-3.5 h-3.5" />
          <span>Needs Work</span>
        </span>
      )
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-600 text-white text-[11px] font-semibold">
        <XCircle className="w-3.5 h-3.5" />
        <span>Not Started</span>
      </span>
    )
  }

  return (
    <AppShell>
      <div className="max-w-6xl mx-auto space-y-6 pb-8">
        {/* Clean Minimal Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
              Team Readiness
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground">
              Track Sunday rehearsal check-ins and see which songs need focus before morning soundcheck.
            </p>
          </div>

          <div className="inline-flex items-center gap-2 h-10 px-4 rounded-full bg-card border border-border shadow-2xs shrink-0 self-start sm:self-auto">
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

        {/* Unified 3-Column Clean Summary Strip */}
        <div className="rounded-3xl border border-border bg-card shadow-xs grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-border">
          {/* Cell 1: Overall Progress Ring */}
          <div className="p-5 sm:p-6 flex items-center gap-4">
            <div className="relative h-14 w-14 shrink-0 flex items-center justify-center">
              <svg className="h-14 w-14 -rotate-90" viewBox="0 0 56 56">
                <circle
                  cx="28"
                  cy="28"
                  r={ringRadius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="5"
                  className="text-secondary"
                />
                <circle
                  cx="28"
                  cy="28"
                  r={ringRadius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  className="text-primary transition-all duration-500"
                />
              </svg>
              <span className="absolute text-xs font-extrabold text-foreground">
                {overallStats.readyPct}%
              </span>
            </div>
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                Overall Readiness
              </div>
              <div className="text-lg font-extrabold text-foreground leading-tight mt-0.5">
                {overallStats.ready} of {overallStats.total} Ready
              </div>
              <div className="text-xs text-muted-foreground mt-0.5">
                Across {songs.length} Sunday {songs.length === 1 ? "song" : "songs"}
              </div>
            </div>
          </div>

          {/* Cell 2: Clean Status Breakdown */}
          <div className="p-5 sm:p-6 flex items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                Check-in Breakdown
              </div>
              <div className="flex items-center gap-5 pt-1">
                <div>
                  <div className="text-xl font-extrabold text-foreground leading-none">
                    {overallStats.ready}
                  </div>
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground mt-1.5">
                    <span className="h-2 w-2 rounded-full bg-emerald-600" />
                    <span>Ready</span>
                  </div>
                </div>
                <div>
                  <div className="text-xl font-extrabold text-foreground leading-none">
                    {overallStats.needsWork}
                  </div>
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground mt-1.5">
                    <span className="h-2 w-2 rounded-full bg-amber-500" />
                    <span>Needs Work</span>
                  </div>
                </div>
                <div>
                  <div className="text-xl font-extrabold text-foreground leading-none">
                    {overallStats.notStarted}
                  </div>
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground mt-1.5">
                    <span className="h-2 w-2 rounded-full bg-red-600" />
                    <span>Pending</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Cell 3: Rehearsal Priority Callout */}
          <div className="p-5 sm:p-6 flex items-center justify-between gap-3">
            <div className="min-w-0 space-y-1">
              <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                Rehearsal Focus
              </div>
              {topFocusSong ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedSongId(topFocusSong.song.song_id)
                      setStatusFilter("all")
                    }}
                    className="text-left font-extrabold text-base text-foreground hover:text-primary transition-colors truncate block max-w-full cursor-pointer"
                  >
                    {topFocusSong.song.title}
                  </button>
                  <div className="text-xs text-muted-foreground">
                    {topFocusSong.ready}/{topFocusSong.total} ready · Key{" "}
                    {topFocusSong.song.assigned_key}
                  </div>
                </>
              ) : (
                <>
                  <div className="font-extrabold text-base text-foreground">
                    All Songs Locked
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Everyone is ready for Sunday morning.
                  </div>
                </>
              )}
            </div>

            <Link
              href="/practice"
              title="Open Practice Hub"
              className="h-10 w-10 rounded-full border border-border bg-secondary/40 hover:bg-primary hover:text-primary-foreground hover:border-primary text-foreground flex items-center justify-center shrink-0 transition"
            >
              <ArrowUpRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        {/* Master-Detail Song Inspector Workspace */}
        {loading ? (
          <div className="grid grid-cols-1 lg:grid-cols-[310px_1fr] gap-6">
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-24 rounded-3xl border border-border bg-card animate-pulse" />
              ))}
            </div>
            <div className="h-96 rounded-3xl border border-border bg-card animate-pulse" />
          </div>
        ) : songs.length === 0 ? (
          <div className="p-12 text-center text-xs text-muted-foreground border border-dashed border-border rounded-3xl bg-card">
            No songs in this setlist.
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-[310px_1fr] gap-6 items-start">
            {/* LEFT MASTER RAIL: Clean Song Selector List */}
            <div className="space-y-3">
              <div className="flex items-center justify-between px-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground inline-flex items-center gap-1.5">
                  <Music2 className="w-3.5 h-3.5 text-primary" />
                  <span>Songs in Lineup ({songs.length})</span>
                </span>
              </div>

              <div className="space-y-2.5">
                {songMetrics.map((item) => {
                  const isSelected = activeSong?.song_id === item.song.song_id
                  const isJoyful = item.song.category === "joyful"
                  const isFullReady = item.total > 0 && item.ready === item.total

                  return (
                    <button
                      key={item.song.id || item.order}
                      type="button"
                      onClick={() => {
                        setSelectedSongId(item.song.song_id)
                        setStatusFilter("all")
                      }}
                      className={`w-full text-left rounded-3xl border p-4 transition cursor-pointer space-y-3 ${
                        isSelected
                          ? "bg-[#0F254A] border-[#0F254A] text-white shadow-sm"
                          : "bg-card border-border text-foreground hover:border-primary/40 shadow-2xs"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className={`h-8 w-8 rounded-xl text-xs font-extrabold flex items-center justify-center shrink-0 ${
                              isSelected
                                ? "bg-white text-[#0F254A]"
                                : "bg-secondary text-foreground"
                            }`}
                          >
                            {String(item.order).padStart(2, "0")}
                          </span>
                          <div className="min-w-0">
                            <div className="text-sm font-bold truncate">
                              {item.song.title}
                            </div>
                            <div
                              className={`text-[11px] inline-flex items-center gap-1 truncate mt-0.5 ${
                                isSelected ? "text-blue-100/80" : "text-muted-foreground"
                              }`}
                            >
                              {isJoyful ? (
                                <Sun className="w-3 h-3 shrink-0" />
                              ) : (
                                <Feather className="w-3 h-3 shrink-0" />
                              )}
                              <span>Key {item.song.assigned_key}</span>
                            </div>
                          </div>
                        </div>

                        <ChevronRight
                          className={`w-4 h-4 shrink-0 mt-1 transition-transform ${
                            isSelected
                              ? "text-white translate-x-0.5"
                              : "text-muted-foreground"
                          }`}
                        />
                      </div>

                      {/* Subtle Progress Line + Fraction */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-[11px] font-semibold">
                          <span className={isSelected ? "text-blue-100/85" : "text-muted-foreground"}>
                            {item.ready}/{item.total} Ready
                          </span>
                          <span className={isSelected ? "text-white font-bold" : "text-foreground font-bold"}>
                            {item.pct}%
                          </span>
                        </div>
                        <div
                          className={`h-1.5 w-full rounded-full overflow-hidden ${
                            isSelected ? "bg-white/15" : "bg-secondary"
                          }`}
                        >
                          <div
                            style={{ width: `${item.pct}%` }}
                            className={`h-full rounded-full transition-all duration-500 ${
                              isSelected
                                ? isFullReady
                                  ? "bg-emerald-400"
                                  : "bg-white"
                                : isFullReady
                                ? "bg-emerald-600"
                                : "bg-primary"
                            }`}
                          />
                        </div>
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* RIGHT DETAIL INSPECTOR: Focused Song Check-in Roster */}
            {activeMetric && (
              <div className="rounded-3xl border border-border bg-card shadow-xs overflow-hidden">
                {/* Song Detail Header */}
                <div className="p-6 border-b border-border/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <Link
                        href={`/songs/${activeMetric.song.song_id}`}
                        className="text-xl font-extrabold tracking-tight text-foreground hover:text-primary transition-colors truncate"
                      >
                        {activeMetric.song.title}
                      </Link>
                      <span className="px-3 py-0.5 rounded-full bg-primary text-primary-foreground text-xs font-bold">
                        Key {activeMetric.song.assigned_key}
                      </span>
                      {activeMetric.song.bpm && (
                        <span className="px-2.5 py-0.5 rounded-full bg-secondary border border-border text-xs font-semibold text-muted-foreground">
                          {activeMetric.song.bpm} BPM
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground inline-flex items-center gap-1.5">
                      {activeMetric.song.category === "joyful" ? (
                        <Sun className="w-3.5 h-3.5" />
                      ) : (
                        <Feather className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {activeMetric.song.artist} · {activeMetric.ready} of {activeMetric.total}{" "}
                        musicians ready
                      </span>
                    </p>
                  </div>

                  {activeMetric.song.reference_url && (
                    <a
                      href={activeMetric.song.reference_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full border border-border bg-card hover:bg-secondary text-xs font-semibold text-foreground transition shrink-0 self-start sm:self-center"
                    >
                      <span>Reference Track</span>
                      <ExternalLink className="w-3.5 h-3.5 text-muted-foreground" />
                    </a>
                  )}
                </div>

                {/* Clean Status Filter Bar */}
                <div className="px-6 py-3.5 bg-secondary/25 border-b border-border/70 flex items-center gap-2 flex-wrap">
                  {(
                    [
                      { id: "all", label: `All (${activeMetric.total})` },
                      { id: "ready", label: `Ready (${activeMetric.ready})` },
                      { id: "needs_work", label: `Needs Work (${activeMetric.needsWork})` },
                      { id: "not_started", label: `Not Started (${activeMetric.notStarted})` },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setStatusFilter(tab.id)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                        statusFilter === tab.id
                          ? "bg-primary text-primary-foreground"
                          : "bg-card border border-border text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {/* Clean 2-Column Musician Roster */}
                <div className="p-6">
                  {filteredMusicians.length === 0 ? (
                    <div className="py-12 text-center text-xs text-muted-foreground border border-dashed border-border rounded-2xl">
                      {activeMetric.total === 0
                        ? "Awaiting musician check-ins for this song."
                        : "No musicians in this status category."}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {filteredMusicians.map((st) => (
                        <div
                          key={st.id}
                          className="flex items-center justify-between gap-3 px-4 py-3.5 rounded-2xl border border-border/80 bg-secondary/20"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="h-9 w-9 rounded-2xl bg-primary text-primary-foreground text-xs font-extrabold flex items-center justify-center shrink-0">
                              {getInitials(st.user_name)}
                            </span>
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-foreground truncate">
                                {st.user_name || "Team Member"}
                              </p>
                              <p className="text-xs text-muted-foreground truncate">
                                {st.instrument || "Musician"}
                              </p>
                            </div>
                          </div>

                          <div className="shrink-0">{renderStatusPill(st.status)}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </AppShell>
  )
}
