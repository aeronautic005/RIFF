"use client"

import { useState, useEffect, useMemo } from "react"
import Link from "next/link"
import { getSongs } from "@/lib/songs"
import { getSetlists, type FullSetlist } from "@/lib/setlists"
import {
  getTeamReadinessForSetlist,
  PRACTICE_TEAM_ROSTER,
  type PracticeStatusRecord,
  type SongReadinessSummary,
} from "@/lib/practice"
import { getSongPlayStats, type SongPlayStat } from "@/lib/analytics"
import { SongActivityChart, ReadinessDonutCard } from "./dashboard-charts"
import {
  Activity,
  ArrowUpRight,
  Calendar,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ListMusic,
  Mic2,
  Music,
  Plus,
} from "lucide-react"

interface DashboardState {
  totalSongs: number
  joyfulSongs: number
  worshipSongs: number
  setlists: FullSetlist[]
  publishedSetlists: number
  readinessPct: number
  readyCount: number
  needsWorkCount: number
  notStartedCount: number
  statuses: PracticeStatusRecord[]
  songSummaries: SongReadinessSummary[]
  songStats: SongPlayStat[]
}

const LOCAL_PROFILE_KEY = "worshipflow_user_profile_v1"
const VOCAL_LEADS = ["France", "Maegan", "Deanne", "Argel", "Andrei"]

function getInitials(name?: string) {
  if (!name) return "TM"
  return (
    name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || "")
      .join("") || "TM"
  )
}

function getRelativeTime(isoDate: string) {
  const diffMs = Date.now() - new Date(isoDate).getTime()
  const mins = Math.max(1, Math.floor(diffMs / 60000))
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  const days = Math.floor(hrs / 24)
  return `${days}d ago`
}

function getTimeGreeting() {
  const hour = new Date().getHours()
  if (hour < 12) return "Good morning"
  if (hour < 18) return "Good afternoon"
  return "Good evening"
}

export function DashboardOverview() {
  const [data, setData] = useState<DashboardState>({
    totalSongs: 0,
    joyfulSongs: 0,
    worshipSongs: 0,
    setlists: [],
    publishedSetlists: 0,
    readinessPct: 0,
    readyCount: 0,
    needsWorkCount: 0,
    notStartedCount: 0,
    statuses: [],
    songSummaries: [],
    songStats: [],
  })
  const [selectedSetlistIndex, setSelectedSetlistIndex] = useState(0)
  const [userName, setUserName] = useState("Aeron")
  const [greeting, setGreeting] = useState("Good day")
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setGreeting(getTimeGreeting())
    try {
      const raw = localStorage.getItem(LOCAL_PROFILE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw)
        if (parsed.name) {
          setUserName(String(parsed.name).split(" ")[0])
        }
      }
    } catch {}
  }, [])

  useEffect(() => {
    async function loadDashboard() {
      try {
        const [songs, setlists, songStats] = await Promise.all([
          getSongs(),
          getSetlists(),
          getSongPlayStats(),
        ])

        const today = new Date().toISOString().split("T")[0]
        const sortedSetlists = [...setlists].sort((a, b) =>
          a.service_date.localeCompare(b.service_date)
        )

        const upcomingIdx = sortedSetlists.findIndex(
          (s) => s.service_date >= today && s.status === "published"
        )
        const initialIdx = upcomingIdx >= 0 ? upcomingIdx : 0
        setSelectedSetlistIndex(initialIdx)

        const activeSetlist = sortedSetlists[initialIdx] || null

        let readinessPct = 0
        let readyCount = 0
        let needsWorkCount = 0
        let notStartedCount = 0
        let statuses: PracticeStatusRecord[] = []
        let songSummaries: SongReadinessSummary[] = []

        if (activeSetlist) {
          const rd = await getTeamReadinessForSetlist(activeSetlist.id)
          statuses = rd.statuses
          songSummaries = rd.summaries
          readyCount = statuses.filter((s) => s.status === "ready").length
          needsWorkCount = statuses.filter((s) => s.status === "needs_work").length
          notStartedCount = statuses.filter((s) => s.status === "not_started").length
          if (statuses.length > 0) {
            readinessPct = Math.round((readyCount / statuses.length) * 100)
          }
        }

        setData({
          totalSongs: songs.length,
          joyfulSongs: songs.filter((s) => s.category === "joyful").length,
          worshipSongs: songs.filter((s) => s.category === "worship").length,
          setlists: sortedSetlists,
          publishedSetlists: setlists.filter((s) => s.status === "published").length,
          readinessPct,
          readyCount,
          needsWorkCount,
          notStartedCount,
          statuses,
          songSummaries,
          songStats,
        })
      } catch (err) {
        console.error("Failed to load dashboard:", err)
      } finally {
        setLoading(false)
      }
    }
    loadDashboard()
  }, [])

  const activeSetlist = data.setlists[selectedSetlistIndex] || null

  useEffect(() => {
    if (!activeSetlist || loading) return
    let cancelled = false
    async function refreshReadiness() {
      if (!activeSetlist) return
      const rd = await getTeamReadinessForSetlist(activeSetlist.id)
      if (cancelled) return
      const readyCount = rd.statuses.filter((s) => s.status === "ready").length
      const needsWorkCount = rd.statuses.filter((s) => s.status === "needs_work").length
      const notStartedCount = rd.statuses.filter((s) => s.status === "not_started").length
      const readinessPct =
        rd.statuses.length > 0
          ? Math.round((readyCount / rd.statuses.length) * 100)
          : 0
      setData((prev) => ({
        ...prev,
        readinessPct,
        readyCount,
        needsWorkCount,
        notStartedCount,
        statuses: rd.statuses,
        songSummaries: rd.summaries,
      }))
    }
    refreshReadiness()
    return () => {
      cancelled = true
    }
  }, [activeSetlist?.id])

  const upcomingSongs = activeSetlist?.songs || []

  const formattedServiceDate = activeSetlist
    ? new Date(activeSetlist.service_date + "T00:00:00").toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "No service scheduled"

  const recentActivity = useMemo(() => {
    return [...data.statuses]
      .sort(
        (a, b) =>
          new Date(b.last_practiced_at).getTime() -
          new Date(a.last_practiced_at).getTime()
      )
      .slice(0, 4)
  }, [data.statuses])

  const sundayDutySlots = useMemo(() => {
    return [
      {
        timeLabel: "9:00 AM",
        subLabel: "Rehearsal",
        name: activeSetlist?.song_leader_name || "France",
        role: "Song Leader · Lead Vocals",
      },
      {
        timeLabel: "1:30 PM",
        subLabel: "Service",
        name: activeSetlist?.backup_singer_name || "Andrei",
        role: "Backup Vocals · Harmony",
      },
      {
        timeLabel: "Sun",
        subLabel: "Rotation",
        name: activeSetlist?.drummer_name || "Aeron",
        role: "Drums · Alternating",
      },
    ]
  }, [activeSetlist])

  const handleCycleSetlist = (dir: -1 | 1) => {
    if (data.setlists.length <= 1) return
    setSelectedSetlistIndex(
      (prev) => (prev + dir + data.setlists.length) % data.setlists.length
    )
  }

  return (
    <div className="space-y-5">
      {/* Row 1: Unified Compact Upcoming Service Command Bar */}
      <div className="rounded-2xl border border-border bg-card px-5 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="min-w-0 space-y-1">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-primary leading-tight">
            {greeting}, {userName}!
          </h1>
          <div className="flex items-center gap-2 flex-wrap text-xs text-muted-foreground">
            <Link
              href="/setlists/calendar"
              className="inline-flex items-center gap-1.5 font-semibold text-foreground hover:text-primary transition-colors"
            >
              <Calendar className="w-3.5 h-3.5 text-primary" />
              <span>Sunday Worship · {loading ? "Loading..." : formattedServiceDate}</span>
            </Link>
            <span className="text-border">·</span>
            <span>Rehearsal 9:00 AM</span>
            <span className="text-border">·</span>
            <span>Live 1:30 PM</span>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap shrink-0">
          <Link
            href="/perform"
            className="inline-flex items-center gap-2 h-9 px-4 rounded-full border border-border bg-card hover:border-red-300 hover:bg-red-50/70 text-xs font-semibold text-foreground hover:text-red-700 transition-colors"
          >
            <span className="h-2 w-2 rounded-full bg-[#DC2626]" />
            <span>Live Mode</span>
          </Link>

          <Link
            href="/setlists/builder"
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-primary text-primary-foreground text-xs font-semibold hover:opacity-90 transition-opacity"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Setlist</span>
          </Link>
        </div>
      </div>

      {/* Row 2: 4 Clean Typographic KPI Metric Cards (Zero Decorative Chrome) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* KPI 1: Team Readiness */}
        <Link
          href="/practice/readiness"
          className="group rounded-2xl border border-border bg-card p-5 hover:border-primary/35 transition-colors flex flex-col justify-between gap-3"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-muted-foreground">
              Team Readiness
            </span>
            <CheckCircle2 className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors" strokeWidth={1.75} />
          </div>
          <div className="space-y-2.5">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-2xl font-bold text-primary leading-none tracking-tight tabular-nums">
                {loading ? "—" : `${data.readinessPct}%`}
              </span>
              <span className="text-[11px] text-muted-foreground tabular-nums">
                {data.readyCount}/{data.statuses.length} ready
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-secondary overflow-hidden">
              <div
                className="h-full rounded-full bg-primary transition-all duration-300"
                style={{ width: `${Math.max(4, data.readinessPct)}%` }}
              />
            </div>
          </div>
        </Link>

        {/* KPI 2: Total Songs */}
        <Link
          href="/songs"
          className="group rounded-2xl border border-border bg-card p-5 hover:border-primary/35 transition-colors flex flex-col justify-between gap-3"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-muted-foreground">
              Total Songs
            </span>
            <Music className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors" strokeWidth={1.75} />
          </div>
          <div>
            <div className="text-2xl font-bold text-primary leading-none tracking-tight tabular-nums">
              {loading ? "—" : data.totalSongs}
            </div>
            <p className="text-[11px] text-muted-foreground mt-2 tabular-nums">
              {data.joyfulSongs} joyful · {data.worshipSongs} worship
            </p>
          </div>
        </Link>

        {/* KPI 3: Active Setlists */}
        <Link
          href="/setlists"
          className="group rounded-2xl border border-border bg-card p-5 hover:border-primary/35 transition-colors flex flex-col justify-between gap-3"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-muted-foreground">
              Active Setlists
            </span>
            <CalendarDays className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors" strokeWidth={1.75} />
          </div>
          <div>
            <div className="text-2xl font-bold text-primary leading-none tracking-tight tabular-nums">
              {loading ? "—" : data.setlists.length}
            </div>
            <p className="text-[11px] text-muted-foreground mt-2 tabular-nums">
              {data.publishedSetlists} published ·{" "}
              {Math.max(0, data.setlists.length - data.publishedSetlists)} draft
            </p>
          </div>
        </Link>

        {/* KPI 4: Song Leaders */}
        <Link
          href="/analytics/leaders"
          className="group rounded-2xl border border-border bg-card p-5 hover:border-primary/35 transition-colors flex flex-col justify-between gap-3"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-muted-foreground">
              Song Leaders
            </span>
            <Mic2 className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors" strokeWidth={1.75} />
          </div>
          <div>
            <div className="text-2xl font-bold text-primary leading-none tracking-tight tabular-nums">
              {VOCAL_LEADS.length}
            </div>
            <p className="text-[11px] text-muted-foreground mt-2 tabular-nums">
              {PRACTICE_TEAM_ROSTER.length} total team roster
            </p>
          </div>
        </Link>
      </div>

      {/* Row 3: Primary Sunday Workspace — Flattened Service Lineup (8 cols) + Readiness by Status & Sunday Duty (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left (8 cols): Flattened Service Lineup & Flow */}
        <div className="lg:col-span-8 rounded-2xl border border-border bg-card overflow-hidden">
          {/* Card Header */}
          <div className="px-5 py-4 border-b border-border/80 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <ListMusic className="w-4 h-4 text-primary" strokeWidth={2} />
                <h2 className="text-sm font-bold text-primary">
                  Service Lineup &amp; Flow
                </h2>
              </div>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                {activeSetlist
                  ? `Scheduled songs, arrangement flow, and readiness for ${formattedServiceDate}.`
                  : "No upcoming Sunday setlist scheduled yet."}
              </p>
            </div>

            <div className="flex items-center gap-2">
              {data.setlists.length > 1 && (
                <div className="inline-flex items-center rounded-lg border border-border bg-background p-0.5">
                  <button
                    type="button"
                    onClick={() => handleCycleSetlist(-1)}
                    className="w-7 h-7 rounded-md flex items-center justify-center text-muted-foreground hover:text-primary hover:bg-card transition-colors cursor-pointer"
                    aria-label="Previous setlist"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <span className="px-2 text-[11px] font-semibold text-primary tabular-nums">
                    {activeSetlist
                      ? new Date(
                          activeSetlist.service_date + "T00:00:00"
                        ).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                        })
                      : "—"}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCycleSetlist(1)}
                    className="w-7 h-7 rounded-md flex items-center justify-center text-muted-foreground hover:text-primary hover:bg-card transition-colors cursor-pointer"
                    aria-label="Next setlist"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              <Link
                href={activeSetlist ? `/setlists/${activeSetlist.id}` : "/setlists"}
                className="inline-flex items-center gap-1 h-8 px-3 rounded-lg border border-border bg-card hover:bg-secondary text-[11px] font-semibold text-primary transition-colors"
              >
                <span>Open Setlist</span>
                <ArrowUpRight className="w-3 h-3" />
              </Link>
            </div>
          </div>

          {/* Flattened 1px-Divided Table */}
          {loading ? (
            <div className="h-52 m-5 rounded-xl bg-secondary/40 animate-pulse" />
          ) : !activeSetlist || upcomingSongs.length === 0 ? (
            <div className="py-12 px-5 text-center space-y-2">
              <p className="text-xs text-muted-foreground">
                No songs scheduled for this service yet.
              </p>
              <Link
                href="/setlists/builder"
                className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full bg-primary text-primary-foreground text-xs font-semibold"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Build Setlist</span>
              </Link>
            </div>
          ) : (
            <div>
              {/* Column Header Row */}
              <div className="grid grid-cols-12 items-center border-b border-border/70 px-5 py-2.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground bg-secondary/25">
                <div className="col-span-5 sm:col-span-4">Song &amp; Readiness</div>
                <div className="col-span-5 sm:col-span-6">Arrangement Flow</div>
                <div className="col-span-2 text-right">Key / BPM</div>
              </div>

              {/* Clean 1px-Divided Rows */}
              <div className="divide-y divide-border/70">
                {upcomingSongs.map((song, idx) => {
                  const summary = data.songSummaries.find(
                    (s) => s.song_id === song.song_id
                  )
                  const pct = summary?.percent_ready ?? data.readinessPct
                  const sections =
                    song.custom_structure || song.default_structure || []
                  const sectionBreadcrumbs =
                    sections.length > 0
                      ? sections
                          .slice(0, 4)
                          .map((sec) => sec.name)
                          .join(" → ")
                      : `${song.category === "joyful" ? "Joyful" : "Worship"} arrangement`

                  return (
                    <Link
                      key={song.id || idx}
                      href={`/songs/${song.song_id}`}
                      className="group grid grid-cols-12 items-center gap-3 px-5 py-3.5 hover:bg-secondary/35 transition-colors"
                    >
                      {/* Song Title, Artist & Slim Readiness Bar */}
                      <div className="col-span-5 sm:col-span-4 min-w-0 pr-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="text-[11px] font-mono font-semibold text-muted-foreground w-4 shrink-0 tabular-nums">
                            {idx + 1}.
                          </span>
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-foreground group-hover:text-primary truncate transition-colors">
                              {song.title}
                            </div>
                            <div className="text-[11px] text-muted-foreground truncate">
                              {song.artist}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 mt-2 pl-6">
                          <div className="h-1 flex-1 rounded-full bg-secondary overflow-hidden">
                            <div
                              className="h-full rounded-full bg-primary transition-all"
                              style={{ width: `${Math.max(8, pct)}%` }}
                            />
                          </div>
                          <span className="text-[10px] font-semibold text-muted-foreground tabular-nums">
                            {pct}%
                          </span>
                        </div>
                      </div>

                      {/* Clean Typographic Breadcrumbs (No Nested Pill Box) */}
                      <div className="col-span-5 sm:col-span-6 min-w-0">
                        <p className="text-xs text-muted-foreground truncate">
                          {sectionBreadcrumbs}
                        </p>
                      </div>

                      {/* Lightweight Key & BPM Metadata */}
                      <div className="col-span-2 text-right shrink-0">
                        <div className="text-xs font-mono font-bold text-primary">
                          Key {song.assigned_key}
                        </div>
                        {song.bpm && (
                          <div className="text-[10px] text-muted-foreground tabular-nums">
                            {song.bpm} BPM
                          </div>
                        )}
                      </div>
                    </Link>
                  )
                })}
              </div>
            </div>
          )}

          {/* Subtle Tinted Service Note Footer Bar */}
          {activeSetlist?.notes && (
            <div className="px-5 py-3 bg-secondary/35 border-t border-border/70 text-xs text-muted-foreground flex items-center justify-between gap-3">
              <p className="truncate">
                <strong className="text-primary font-semibold">Service Note:</strong>{" "}
                {activeSetlist.notes}
              </p>
              <Link
                href={`/setlists/${activeSetlist.id}`}
                className="text-primary font-semibold hover:underline shrink-0 text-[11px]"
              >
                View Pass
              </Link>
            </div>
          )}
        </div>

        {/* Right (4 cols): Readiness by Status FIRST (above the fold) + Sunday Duty */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          <ReadinessDonutCard
            readyCount={data.readyCount}
            needsWorkCount={data.needsWorkCount}
            notStartedCount={data.notStartedCount}
            readinessPct={data.readinessPct}
            loading={loading}
          />

          {/* Sunday Duty — Flattened 1px-Divided Rows */}
          <div className="rounded-2xl border border-border bg-card overflow-hidden">
            <div className="px-5 py-3.5 border-b border-border/70 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-primary" strokeWidth={2} />
                <h2 className="text-sm font-bold text-primary">Sunday Duty</h2>
              </div>
              <Link
                href="/admin/team"
                className="text-[11px] font-semibold text-muted-foreground hover:text-primary transition-colors"
              >
                Roster
              </Link>
            </div>

            <div className="divide-y divide-border/70">
              {sundayDutySlots.map((slot) => (
                <Link
                  key={slot.name + slot.role}
                  href="/admin/team"
                  className="group flex items-center justify-between gap-3 px-5 py-3 hover:bg-secondary/35 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-16 shrink-0 leading-tight">
                      <div className="text-[11px] font-bold text-primary whitespace-nowrap tabular-nums">
                        {slot.timeLabel}
                      </div>
                      <div className="text-[10px] text-muted-foreground whitespace-nowrap">
                        {slot.subLabel}
                      </div>
                    </div>

                    <div className="min-w-0">
                      <div className="text-xs font-bold text-foreground group-hover:text-primary truncate transition-colors">
                        {slot.name}
                      </div>
                      <div className="text-[11px] text-muted-foreground truncate">
                        {slot.role}
                      </div>
                    </div>
                  </div>

                  <span className="text-[11px] font-semibold text-muted-foreground shrink-0">
                    {getInitials(slot.name)}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Row 4: Repertoire Analytics (8 cols) + Recent Activity (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-8">
          <SongActivityChart songStats={data.songStats} loading={loading} />
        </div>

        {/* Recent Activity — Flattened 1px-Divided Rows */}
        <div className="lg:col-span-4 rounded-2xl border border-border bg-card overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-border/70 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-primary" strokeWidth={2} />
              <h2 className="text-sm font-bold text-primary">Recent Activity</h2>
            </div>
            <Link
              href="/practice/readiness"
              className="text-[11px] font-semibold text-muted-foreground hover:text-primary transition-colors"
            >
              View all
            </Link>
          </div>

          {recentActivity.length === 0 ? (
            <p className="text-xs text-muted-foreground py-8 text-center">
              No recent practice check-ins yet.
            </p>
          ) : (
            <div className="divide-y divide-border/70 flex-1">
              {recentActivity.map((item) => (
                <Link
                  key={item.id}
                  href="/practice/readiness"
                  className="group flex items-start justify-between gap-3 px-5 py-3.5 hover:bg-secondary/35 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-xs text-foreground leading-snug line-clamp-2">
                      <span className="font-bold text-primary">
                        {item.user_name || "Musician"}
                      </span>{" "}
                      {item.status === "ready" ? "marked ready on" : "is practicing"}{" "}
                      <span className="font-semibold">
                        {item.song_title || "a song"}
                      </span>
                    </p>
                    <span className="text-[11px] text-muted-foreground">
                      {item.instrument || "Worship Team"}
                    </span>
                  </div>

                  <span className="text-[11px] text-muted-foreground shrink-0 pt-0.5 tabular-nums">
                    {getRelativeTime(item.last_practiced_at)}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
