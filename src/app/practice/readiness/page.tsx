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
  LayoutGrid,
  List,
  Target,
  ArrowUpRight,
  SlidersHorizontal,
} from "lucide-react"

const VU_SEGMENT_COUNT = 32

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
  const [loading, setLoading] = useState(true)
  const [viewMode, setViewMode] = useState<"matrix" | "songs">("matrix")
  const [statusFilter, setStatusFilter] = useState<"all" | PracticeStatusType>("all")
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
    setStatusFilter("all")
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

  const overallStats = useMemo(() => {
    const statuses = readinessData.statuses
    if (statuses.length === 0) {
      return {
        ready: 0,
        needsWork: 0,
        notStarted: 0,
        total: 0,
        readyPct: 0,
        needsWorkPct: 0,
        notStartedPct: 0,
      }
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
      needsWorkPct: Math.round((needsWork / total) * 100),
      notStartedPct: Math.round((notStarted / total) * 100),
    }
  }, [readinessData.statuses])

  // Build 32-segment precision VU meter array
  const vuSegments = useMemo(() => {
    if (overallStats.total === 0) {
      return Array.from({ length: VU_SEGMENT_COUNT }, () => "empty" as const)
    }
    const readySegs = Math.round((overallStats.ready / overallStats.total) * VU_SEGMENT_COUNT)
    const workSegs = Math.round((overallStats.needsWork / overallStats.total) * VU_SEGMENT_COUNT)
    const pendingSegs = Math.max(
      0,
      Math.min(
        VU_SEGMENT_COUNT - readySegs - workSegs,
        Math.round((overallStats.notStarted / overallStats.total) * VU_SEGMENT_COUNT)
      )
    )
    const arr: Array<"ready" | "needs_work" | "not_started" | "empty"> = []
    for (let i = 0; i < VU_SEGMENT_COUNT; i++) {
      if (i < readySegs) arr.push("ready")
      else if (i < readySegs + workSegs) arr.push("needs_work")
      else if (i < readySegs + workSegs + pendingSegs) arr.push("not_started")
      else arr.push("empty")
    }
    return arr
  }, [overallStats])

  // Unique musicians who have check-in records for the selected service
  const musicians = useMemo(() => {
    const map = new Map<
      string,
      {
        user_id: string
        user_name: string
        instrument: string
        readyCount: number
        totalCount: number
        bySong: Record<string, PracticeStatusRecord>
      }
    >()

    for (const st of readinessData.statuses) {
      const existing = map.get(st.user_id)
      const entry = existing ?? {
        user_id: st.user_id,
        user_name: st.user_name || "Team Member",
        instrument: st.instrument || "Musician",
        readyCount: 0,
        totalCount: 0,
        bySong: {},
      }
      if (!existing) {
        map.set(st.user_id, entry)
      }
      entry.bySong[st.song_id] = st
      entry.totalCount += 1
      if (st.status === "ready") entry.readyCount += 1
    }

    return Array.from(map.values())
  }, [readinessData.statuses])

  // Song rehearsal priority radar (lowest readiness first)
  const songRadar = useMemo(() => {
    return songs
      .map((song, idx) => {
        const list = readinessData.statuses.filter((s) => s.song_id === song.song_id)
        const ready = list.filter((s) => s.status === "ready").length
        const needsWork = list.filter((s) => s.status === "needs_work").length
        const notStarted = list.filter((s) => s.status === "not_started").length
        const pct = list.length > 0 ? Math.round((ready / list.length) * 100) : 0
        return {
          song,
          order: idx + 1,
          ready,
          needsWork,
          notStarted,
          total: list.length,
          pct,
          attentionCount: needsWork + notStarted,
        }
      })
      .sort((a, b) => a.pct - b.pct)
  }, [songs, readinessData.statuses])

  const renderStatusPill = (status: PracticeStatusType, compact = false) => {
    if (status === "ready") {
      return (
        <span
          className={`inline-flex items-center justify-center gap-1 rounded-full bg-emerald-600 text-white font-semibold shadow-2xs ${
            compact ? "px-2.5 py-1 text-[10px]" : "px-3 py-1 text-[11px]"
          }`}
        >
          <CheckCircle2 className="w-3 h-3 shrink-0" />
          <span>Ready</span>
        </span>
      )
    }
    if (status === "needs_work") {
      return (
        <span
          className={`inline-flex items-center justify-center gap-1 rounded-full bg-amber-500 text-white font-semibold shadow-2xs ${
            compact ? "px-2.5 py-1 text-[10px]" : "px-3 py-1 text-[11px]"
          }`}
        >
          <AlertCircle className="w-3 h-3 shrink-0" />
          <span>Needs Work</span>
        </span>
      )
    }
    return (
      <span
        className={`inline-flex items-center justify-center gap-1 rounded-full bg-red-600 text-white font-semibold shadow-2xs ${
          compact ? "px-2.5 py-1 text-[10px]" : "px-3 py-1 text-[11px]"
        }`}
      >
        <XCircle className="w-3 h-3 shrink-0" />
        <span>Not Started</span>
      </span>
    )
  }

  return (
    <AppShell>
      <div className="space-y-6 pb-8">
        {/* Editorial Minimal Top Bar (Distinct from Main Menu Hero+Bento) */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-card border border-border text-[11px] font-bold uppercase tracking-wider text-primary shadow-2xs">
              <SlidersHorizontal className="w-3 h-3" />
              <span>Sunday Rehearsal Soundcheck</span>
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
              Team Readiness
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground max-w-xl leading-relaxed">
              Scan every musician across Sunday&apos;s lineup at a glance and pinpoint which songs need extra focus at morning rehearsal.
            </p>
          </div>

          {/* Right Controls: Service Selector + Matrix/Songs Mode Toggle */}
          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="inline-flex items-center gap-2 h-10 px-4 rounded-full bg-card border border-border shadow-2xs">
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

            <div className="inline-flex items-center rounded-full border border-border bg-card p-1 text-xs shadow-2xs">
              <button
                type="button"
                onClick={() => setViewMode("matrix")}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full font-semibold transition cursor-pointer ${
                  viewMode === "matrix"
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>Band Matrix</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("songs")}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full font-semibold transition cursor-pointer ${
                  viewMode === "songs"
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <List className="w-3.5 h-3.5" />
                <span>By Song</span>
              </button>
            </div>
          </div>
        </div>

        {/* SIGNATURE STUDIO ELEMENT: Precision 32-Segment VU Readiness Console */}
        <div className="rounded-3xl border border-border bg-card p-5 sm:p-6 shadow-xs">
          <div className="grid grid-cols-1 lg:grid-cols-[auto_1fr_auto] items-center gap-5 lg:gap-7">
            {/* Big Sculptural Percentage Readout */}
            <div className="flex items-baseline gap-2.5">
              <span className="text-4xl sm:text-5xl font-black tracking-tight text-primary leading-none">
                {overallStats.readyPct}%
              </span>
              <div className="leading-tight">
                <div className="text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground">
                  Band Ready
                </div>
                <div className="text-xs font-semibold text-foreground">
                  {overallStats.ready} of {overallStats.total} check-ins
                </div>
              </div>
            </div>

            {/* 32-Segment Precision Studio VU Meter */}
            <div className="space-y-2">
              <div
                className="flex items-end gap-[3px] sm:gap-1 h-9 w-full"
                role="img"
                aria-label={`Overall lineup readiness: ${overallStats.readyPct}% ready`}
              >
                {vuSegments.map((seg, idx) => {
                  const colorClass =
                    seg === "ready"
                      ? "bg-emerald-600"
                      : seg === "needs_work"
                      ? "bg-amber-500"
                      : seg === "not_started"
                      ? "bg-red-600"
                      : "bg-secondary"
                  const isDimmed =
                    statusFilter !== "all" && seg !== statusFilter && seg !== "empty"

                  return (
                    <span
                      key={idx}
                      className={`flex-1 rounded-full transition-all duration-300 ${colorClass} ${
                        seg === "empty" ? "h-5" : "h-9"
                      } ${isDimmed ? "opacity-25" : "opacity-100"}`}
                    />
                  )
                })}
              </div>
              <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                <span>0%</span>
                <span>Rehearsal Telemetry</span>
                <span>100%</span>
              </div>
            </div>

            {/* Interactive Status Spotlight Filter Pills */}
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => setStatusFilter(statusFilter === "ready" ? "all" : "ready")}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border text-xs font-bold transition cursor-pointer ${
                  statusFilter === "ready"
                    ? "border-emerald-600 bg-emerald-50 text-emerald-800 ring-2 ring-emerald-600/15"
                    : "border-border bg-secondary/40 text-foreground hover:border-primary/40"
                }`}
              >
                <span className="h-2 w-2 rounded-full bg-emerald-600" />
                <span>{overallStats.ready} Ready</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  setStatusFilter(statusFilter === "needs_work" ? "all" : "needs_work")
                }
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border text-xs font-bold transition cursor-pointer ${
                  statusFilter === "needs_work"
                    ? "border-amber-500 bg-amber-50 text-amber-800 ring-2 ring-amber-500/15"
                    : "border-border bg-secondary/40 text-foreground hover:border-primary/40"
                }`}
              >
                <span className="h-2 w-2 rounded-full bg-amber-500" />
                <span>{overallStats.needsWork} Needs Work</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  setStatusFilter(statusFilter === "not_started" ? "all" : "not_started")
                }
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border text-xs font-bold transition cursor-pointer ${
                  statusFilter === "not_started"
                    ? "border-red-600 bg-red-50 text-red-800 ring-2 ring-red-600/15"
                    : "border-border bg-secondary/40 text-foreground hover:border-primary/40"
                }`}
              >
                <span className="h-2 w-2 rounded-full bg-red-600" />
                <span>{overallStats.notStarted} Pending</span>
              </button>
            </div>
          </div>
        </div>

        {/* Main 2-Column Workspace: Interactive Band Matrix / Song Breakdown + Rehearsal Focus Radar */}
        <div className="grid grid-cols-1 xl:grid-cols-[1fr_290px] gap-5 items-start">
          {/* LEFT: Main Readiness View */}
          <div>
            {loading ? (
              <div className="h-80 rounded-3xl border border-border bg-card animate-pulse" />
            ) : songs.length === 0 ? (
              <div className="p-12 text-center text-xs text-muted-foreground border border-dashed border-border rounded-3xl bg-card">
                No songs in this setlist.
              </div>
            ) : viewMode === "matrix" ? (
              /* INTERACTIVE BAND x SONG READINESS MATRIX */
              <div className="rounded-3xl border border-border bg-card shadow-xs overflow-hidden">
                <div className="px-5 sm:px-6 py-4 border-b border-border/70 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-extrabold tracking-tight text-foreground">
                      Band Readiness Matrix
                    </h2>
                    <p className="text-[11px] text-muted-foreground">
                      {musicians.length} active musicians across {songs.length} Sunday songs
                    </p>
                  </div>
                  {statusFilter !== "all" && (
                    <button
                      type="button"
                      onClick={() => setStatusFilter("all")}
                      className="text-xs font-semibold text-primary hover:underline cursor-pointer"
                    >
                      Clear status filter
                    </button>
                  )}
                </div>

                {musicians.length === 0 ? (
                  <div className="p-10 text-center text-xs text-muted-foreground">
                    Awaiting musician check-ins for this service.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-border/70 bg-secondary/30">
                          <th className="py-3.5 pl-5 sm:pl-6 pr-4 text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground min-w-[190px]">
                            Musician
                          </th>
                          {songs.map((song, idx) => (
                            <th
                              key={song.id || idx}
                              className="py-3.5 px-3 text-center min-w-[140px]"
                            >
                              <Link
                                href={`/songs/${song.song_id}`}
                                className="group inline-flex flex-col items-center gap-1"
                              >
                                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-foreground group-hover:text-primary transition-colors">
                                  <span className="h-5 w-5 rounded-md bg-primary text-primary-foreground text-[10px] font-extrabold inline-flex items-center justify-center">
                                    {idx + 1}
                                  </span>
                                  <span className="max-w-[120px] truncate">{song.title}</span>
                                </span>
                                <span className="text-[10px] font-semibold text-muted-foreground">
                                  Key {song.assigned_key}
                                </span>
                              </Link>
                            </th>
                          ))}
                          <th className="py-3.5 pl-3 pr-5 sm:pr-6 text-right text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground min-w-[84px]">
                            Score
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/60">
                        {musicians.map((m) => {
                          const allReady = m.totalCount > 0 && m.readyCount === m.totalCount
                          return (
                            <tr
                              key={m.user_id}
                              className="hover:bg-secondary/25 transition-colors"
                            >
                              <td className="py-3.5 pl-5 sm:pl-6 pr-4">
                                <div className="flex items-center gap-3 min-w-0">
                                  <span className="h-9 w-9 rounded-2xl bg-primary text-primary-foreground text-xs font-extrabold flex items-center justify-center shrink-0 shadow-2xs">
                                    {getInitials(m.user_name)}
                                  </span>
                                  <div className="min-w-0">
                                    <div className="text-xs font-bold text-foreground truncate">
                                      {m.user_name}
                                    </div>
                                    <div className="text-[11px] text-muted-foreground truncate">
                                      {m.instrument}
                                    </div>
                                  </div>
                                </div>
                              </td>

                              {songs.map((song, idx) => {
                                const rec = m.bySong[song.song_id]
                                const isDimmed =
                                  statusFilter !== "all" && (!rec || rec.status !== statusFilter)
                                return (
                                  <td
                                    key={song.id || idx}
                                    className={`py-3.5 px-3 text-center transition-opacity ${
                                      isDimmed ? "opacity-25" : "opacity-100"
                                    }`}
                                  >
                                    {rec ? (
                                      renderStatusPill(rec.status, true)
                                    ) : (
                                      <span className="text-xs font-medium text-muted-foreground/50">
                                        —
                                      </span>
                                    )}
                                  </td>
                                )
                              })}

                              <td className="py-3.5 pl-3 pr-5 sm:pr-6 text-right">
                                <span
                                  className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-extrabold ${
                                    allReady
                                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                      : "bg-secondary text-foreground border border-border"
                                  }`}
                                >
                                  {m.readyCount}/{m.totalCount}
                                </span>
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            ) : (
              /* DETAILED BY-SONG VIEW */
              <div className="space-y-4">
                {songs.map((song, idx) => {
                  const songStatuses = readinessData.statuses.filter(
                    (s) =>
                      s.song_id === song.song_id &&
                      (statusFilter === "all" || s.status === statusFilter)
                  )
                  const allSongStatuses = readinessData.statuses.filter(
                    (s) => s.song_id === song.song_id
                  )
                  const isJoyful = song.category === "joyful"
                  const songReadyCount = allSongStatuses.filter((s) => s.status === "ready").length

                  return (
                    <div
                      key={song.id || idx}
                      className="rounded-3xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-4"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-border/70">
                        <div className="flex items-center gap-3.5 min-w-0">
                          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-primary text-primary-foreground font-extrabold text-sm shrink-0 shadow-2xs">
                            {String(idx + 1).padStart(2, "0")}
                          </span>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <Link
                                href={`/songs/${song.song_id}`}
                                className="font-extrabold text-base text-foreground hover:text-primary transition-colors truncate"
                              >
                                {song.title}
                              </Link>
                              <span className="px-2.5 py-0.5 rounded-full bg-primary text-primary-foreground text-[11px] font-bold">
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
                          {allSongStatuses.length > 0 && (
                            <span className="px-3 py-1 rounded-full bg-secondary border border-border text-xs font-bold text-foreground">
                              {songReadyCount}/{allSongStatuses.length} Ready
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

                      {songStatuses.length === 0 ? (
                        <div className="py-5 px-4 rounded-2xl border border-dashed border-border/80 bg-secondary/20 text-center text-xs text-muted-foreground">
                          {statusFilter === "all"
                            ? "Awaiting member check-ins for this song."
                            : "No musicians match the selected status filter for this song."}
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {songStatuses.map((st) => (
                            <div
                              key={st.id}
                              className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl border border-border bg-secondary/25"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span className="h-8 w-8 rounded-xl bg-primary text-primary-foreground text-[11px] font-extrabold flex items-center justify-center shrink-0">
                                  {getInitials(st.user_name)}
                                </span>
                                <div className="min-w-0">
                                  <p className="font-bold text-xs text-foreground truncate">
                                    {st.user_name}
                                  </p>
                                  <p className="text-[11px] text-muted-foreground truncate">
                                    {st.instrument}
                                  </p>
                                </div>
                              </div>
                              <div className="shrink-0">{renderStatusPill(st.status, true)}</div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {/* RIGHT STEADY RAIL: Rehearsal Focus Radar */}
          <div className="space-y-4">
            <div className="rounded-3xl border border-border bg-card p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-extrabold tracking-tight text-foreground">
                    Rehearsal Focus
                  </h3>
                  <p className="text-[11px] text-muted-foreground">
                    Priority order for 9:00 AM run-through
                  </p>
                </div>
                <span className="h-8 w-8 rounded-2xl bg-primary text-primary-foreground flex items-center justify-center shrink-0 shadow-2xs">
                  <Target className="w-4 h-4" />
                </span>
              </div>

              <div className="space-y-2.5">
                {songRadar.map((item) => {
                  const isLocked = item.total > 0 && item.attentionCount === 0
                  return (
                    <div
                      key={item.song.id || item.order}
                      className="rounded-2xl border border-border/80 bg-secondary/25 p-3.5 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-foreground truncate">
                            {item.order}. {item.song.title}
                          </div>
                          <div className="text-[11px] text-muted-foreground">
                            Key {item.song.assigned_key} · {item.ready}/{item.total} ready
                          </div>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold shrink-0 ${
                            isLocked
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : "bg-amber-50 text-amber-700 border border-amber-200"
                          }`}
                        >
                          {isLocked ? "Locked" : `${item.attentionCount} focus`}
                        </span>
                      </div>

                      <div className="h-1.5 w-full rounded-full bg-border/80 overflow-hidden">
                        <div
                          style={{ width: `${item.pct}%` }}
                          className={`h-full rounded-full transition-all duration-500 ${
                            isLocked ? "bg-emerald-600" : "bg-primary"
                          }`}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>

              <Link
                href="/practice"
                className="w-full inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-full bg-primary text-primary-foreground text-xs font-bold hover:opacity-90 transition shadow-xs"
              >
                <span>Open My Practice Hub</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  )
}
