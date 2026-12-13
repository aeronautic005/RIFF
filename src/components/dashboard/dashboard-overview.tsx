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

/** Tasker-inspired compact 16-bar vertical barcode density meter */
function BarcodeMeter({ ratio }: { ratio: number }) {
  const totalBars = 16
  const filledBars = Math.max(
    1,
    Math.min(totalBars, Math.round(Math.max(0, Math.min(1, ratio)) * totalBars))
  )

  return (
    <div className="flex items-end gap-[2.5px] h-6 shrink-0" aria-hidden="true">
      {Array.from({ length: totalBars }).map((_, idx) => (
        <span
          key={idx}
          className={`w-[2.5px] h-full rounded-full transition-colors ${
            idx < filledBars
              ? "bg-primary/85"
              : "bg-slate-200/90 dark:bg-slate-700/70"
          }`}
        />
      ))}
    </div>
  )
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

  // Refresh readiness when user switches setlist in timeline card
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
      .slice(0, 3)
  }, [data.statuses])

  const sundayDutySlots = useMemo(() => {
    return [
      {
        dayLabel: "9:00 AM",
        subLabel: "Rehearsal",
        name: activeSetlist?.song_leader_name || "France",
        role: "Song Leader • Lead Vocals",
        statusColor: "bg-primary",
      },
      {
        dayLabel: "1:30 PM",
        subLabel: "Service",
        name: activeSetlist?.backup_singer_name || "Andrei",
        role: "Backup Vocals • Harmony",
        statusColor: "bg-sky-500",
      },
      {
        dayLabel: "Sun",
        subLabel: "Rotation",
        name: activeSetlist?.drummer_name || "Aeron",
        role: "Drums • Alternating Rotation",
        statusColor: "bg-emerald-500",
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
      {/* Row 1: 7 / 5 Split — Compact Deep Navy Welcome Card + White Next Service Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Left (7 cols): Deep Navy Welcome Card with Enlarged RIFF Mascot */}
        <div className="lg:col-span-7 rounded-3xl bg-[#0F254A] text-white px-6 sm:px-8 py-5 shadow-sm flex items-center justify-between gap-4 sm:gap-6 overflow-visible">
          <div className="min-w-0 space-y-3">
            <div className="space-y-1">
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white leading-tight">
                {greeting}, {userName}!
              </h1>
              <p className="text-xs sm:text-sm text-blue-100/80">
                It&apos;s good to see you again.
              </p>
            </div>

            {/* Compact Live Service Summary Pills */}
            <div className="flex items-center gap-2 flex-wrap">
              <Link
                href={activeSetlist ? `/setlists/${activeSetlist.id}` : "/setlists"}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 hover:bg-white/18 border border-white/15 text-[11px] font-semibold text-white transition-colors"
              >
                <Music className="w-3 h-3 text-blue-200" />
                <span>
                  {upcomingSongs.length} {upcomingSongs.length === 1 ? "song" : "songs"} queued
                </span>
              </Link>

              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-semibold text-blue-100">
                <Mic2 className="w-3 h-3 text-blue-200" />
                <span>Lead: {activeSetlist?.song_leader_name || "France"}</span>
              </span>

              <Link
                href="/practice"
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 hover:bg-white/18 border border-white/15 text-[11px] font-semibold text-white transition-colors"
              >
                <CheckCircle2 className="w-3 h-3 text-emerald-300" />
                <span>Practice Hub</span>
                <ArrowUpRight className="w-3 h-3 opacity-75" />
              </Link>
            </div>
          </div>

          <img
            src="/images/riff-mascot-welcome.png"
            alt="RIFF Mascot welcoming you"
            className="pointer-events-none select-none h-32 sm:h-40 w-auto -my-5 sm:-my-6 object-contain shrink-0 drop-shadow-[0_10px_22px_rgba(0,0,0,0.32)]"
          />
        </div>

        {/* Right (5 cols): Crisp White Next Sunday Service & Quick Launch Card */}
        <div className="lg:col-span-5 rounded-3xl border border-border/70 bg-card p-5 sm:p-6 shadow-[0_1px_3px_rgba(15,37,74,0.03)] flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-muted-foreground">
                <Calendar className="w-3 h-3 text-[#0F254A] dark:text-blue-400" />
                <span>Next Service</span>
              </div>
              <div className="text-lg font-black tracking-tight text-[#0F254A] dark:text-white leading-tight mt-1 truncate">
                {loading ? "Loading..." : formattedServiceDate}
              </div>
              <div className="text-[11px] text-muted-foreground mt-0.5">
                9:00 AM Rehearsal · 1:30 PM Service
              </div>
            </div>

            <Link
              href="/setlists/calendar"
              aria-label="Open schedule calendar"
              className="h-8 w-8 rounded-full border border-border/80 bg-background hover:bg-secondary text-[#0F254A] dark:text-white flex items-center justify-center shrink-0 transition-colors"
            >
              <ArrowUpRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="flex items-center gap-2 pt-1">
            <Link
              href="/setlists/builder"
              className="flex-1 inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-full bg-[#0F254A] text-white hover:opacity-90 text-xs font-bold transition-opacity shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Setlist</span>
            </Link>

            <Link
              href="/perform"
              className="inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-full bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-bold shadow-xs transition-colors shrink-0"
            >
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-white" />
              </span>
              <span>Live Mode</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Row 2: 4 Horizontal KPI Cards with Signature Barcode Progress Strips */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* KPI 1: Team Readiness */}
        <Link
          href="/practice/readiness"
          className="group rounded-2xl border border-border/70 bg-card p-5 shadow-[0_1px_3px_rgba(15,37,74,0.03)] hover:border-primary/35 hover:shadow-[0_4px_14px_rgba(15,37,74,0.06)] transition-all flex flex-col justify-between gap-4"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-muted-foreground">
              Team Readiness
            </span>
            <span className="w-6 h-6 rounded-full bg-primary/8 text-primary flex items-center justify-center group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
              <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={2} />
            </span>
          </div>
          <div className="flex items-end justify-between gap-3">
            <div>
              <div className="text-2xl font-bold text-primary leading-none tracking-tight tabular-nums">
                {loading ? "—" : `${data.readinessPct}%`}
              </div>
              <p className="text-[11px] text-muted-foreground mt-2">
                <span className="font-semibold text-primary">
                  {data.readyCount}/{data.statuses.length}
                </span>{" "}
                check-ins ready
              </p>
            </div>
            <BarcodeMeter ratio={data.readinessPct / 100} />
          </div>
        </Link>

        {/* KPI 2: Total Songs */}
        <Link
          href="/songs"
          className="group rounded-2xl border border-border/70 bg-card p-5 shadow-[0_1px_3px_rgba(15,37,74,0.03)] hover:border-primary/35 hover:shadow-[0_4px_14px_rgba(15,37,74,0.06)] transition-all flex flex-col justify-between gap-4"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-muted-foreground">
              Total Songs
            </span>
            <span className="w-6 h-6 rounded-full bg-primary/8 text-primary flex items-center justify-center group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
              <Music className="w-3.5 h-3.5" strokeWidth={2} />
            </span>
          </div>
          <div className="flex items-end justify-between gap-3">
            <div>
              <div className="text-2xl font-bold text-primary leading-none tracking-tight tabular-nums">
                {loading ? "—" : data.totalSongs}
              </div>
              <p className="text-[11px] text-muted-foreground mt-2">
                <span className="font-semibold text-primary">{data.joyfulSongs}</span> joyful
                {" • "}
                <span className="font-semibold text-primary">{data.worshipSongs}</span> worship
              </p>
            </div>
            <BarcodeMeter
              ratio={data.totalSongs > 0 ? data.worshipSongs / data.totalSongs : 0.5}
            />
          </div>
        </Link>

        {/* KPI 3: Active Setlists */}
        <Link
          href="/setlists"
          className="group rounded-2xl border border-border/70 bg-card p-5 shadow-[0_1px_3px_rgba(15,37,74,0.03)] hover:border-primary/35 hover:shadow-[0_4px_14px_rgba(15,37,74,0.06)] transition-all flex flex-col justify-between gap-4"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-muted-foreground">
              Active Setlists
            </span>
            <span className="w-6 h-6 rounded-full bg-primary/8 text-primary flex items-center justify-center group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
              <CalendarDays className="w-3.5 h-3.5" strokeWidth={2} />
            </span>
          </div>
          <div className="flex items-end justify-between gap-3">
            <div>
              <div className="text-2xl font-bold text-primary leading-none tracking-tight tabular-nums">
                {loading ? "—" : data.setlists.length}
              </div>
              <p className="text-[11px] text-muted-foreground mt-2">
                <span className="font-semibold text-primary">
                  {data.publishedSetlists} published
                </span>{" "}
                • 9:00 AM reh.
              </p>
            </div>
            <BarcodeMeter
              ratio={
                data.setlists.length > 0
                  ? data.publishedSetlists / data.setlists.length
                  : 0.5
              }
            />
          </div>
        </Link>

        {/* KPI 4: Song Leaders */}
        <Link
          href="/analytics/leaders"
          className="group rounded-2xl border border-border/70 bg-card p-5 shadow-[0_1px_3px_rgba(15,37,74,0.03)] hover:border-primary/35 hover:shadow-[0_4px_14px_rgba(15,37,74,0.06)] transition-all flex flex-col justify-between gap-4"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-muted-foreground">
              Song Leaders
            </span>
            <span className="w-6 h-6 rounded-full bg-primary/8 text-primary flex items-center justify-center group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
              <Mic2 className="w-3.5 h-3.5" strokeWidth={2} />
            </span>
          </div>
          <div className="flex items-end justify-between gap-3">
            <div>
              <div className="text-2xl font-bold text-primary leading-none tracking-tight tabular-nums">
                {VOCAL_LEADS.length}
              </div>
              <p className="text-[11px] text-muted-foreground mt-2">
                <span className="font-semibold text-primary">
                  {PRACTICE_TEAM_ROSTER.length}
                </span>{" "}
                total team roster
              </p>
            </div>
            <BarcodeMeter ratio={VOCAL_LEADS.length / PRACTICE_TEAM_ROSTER.length} />
          </div>
        </Link>
      </div>

      {/* Row 3: Middle Analytics Row (8 cols Activity Chart + 4 cols Status Donut) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-8">
          <SongActivityChart songStats={data.songStats} loading={loading} />
        </div>
        <div className="lg:col-span-4">
          <ReadinessDonutCard
            readyCount={data.readyCount}
            needsWorkCount={data.needsWorkCount}
            notStartedCount={data.notStartedCount}
            readinessPct={data.readinessPct}
            loading={loading}
          />
        </div>
      </div>

      {/* Row 4: Bottom Asymmetric Grid (8 cols Service Lineup Timeline + 4 cols Duty & Activity) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Left (8 cols): Service Lineup & Flow (Tasker Project Timeline style) */}
        <div className="lg:col-span-8 rounded-2xl border border-border/70 bg-card p-5 shadow-[0_1px_3px_rgba(15,37,74,0.03)] flex flex-col justify-between">
          <div>
            {/* Card Header */}
            <div className="flex flex-wrap items-start justify-between gap-3 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <ListMusic className="w-4 h-4 text-primary" strokeWidth={2} />
                  <h2 className="text-sm font-bold text-primary">
                    Service Lineup &amp; Flow
                  </h2>
                </div>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  {activeSetlist
                    ? `Scheduled songs, arrangement structure, and readiness for ${formattedServiceDate}.`
                    : "No upcoming Sunday setlist scheduled yet."}
                </p>
              </div>

              <div className="flex items-center gap-1.5">
                {data.setlists.length > 1 && (
                  <div className="inline-flex items-center rounded-xl border border-border/80 bg-background p-0.5">
                    <button
                      type="button"
                      onClick={() => handleCycleSetlist(-1)}
                      className="w-7 h-7 rounded-lg flex items-center justify-center text-muted-foreground hover:text-primary hover:bg-card transition-colors"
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
                      className="w-7 h-7 rounded-lg flex items-center justify-center text-muted-foreground hover:text-primary hover:bg-card transition-colors"
                      aria-label="Next setlist"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                <Link
                  href={activeSetlist ? `/setlists/${activeSetlist.id}` : "/setlists"}
                  className="inline-flex items-center gap-1 h-8 px-3 rounded-xl border border-border/80 bg-background hover:bg-secondary/70 text-[11px] font-semibold text-primary transition-colors"
                >
                  <span>View all</span>
                  <ArrowUpRight className="w-3 h-3" />
                </Link>
              </div>
            </div>

            {/* Structured Timeline Table */}
            {loading ? (
              <div className="h-52 rounded-xl bg-secondary/40 animate-pulse" />
            ) : !activeSetlist || upcomingSongs.length === 0 ? (
              <div className="py-12 text-center rounded-xl bg-background/60 border border-dashed border-border space-y-2">
                <p className="text-xs text-muted-foreground">
                  No songs scheduled for this service yet.
                </p>
                <Link
                  href="/setlists/builder"
                  className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Build Setlist</span>
                </Link>
              </div>
            ) : (
              <div className="rounded-xl border border-border/70 overflow-hidden">
                {/* Timeline Column Header */}
                <div className="grid grid-cols-12 items-center bg-background/70 border-b border-border/70 px-4 py-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  <div className="col-span-5 sm:col-span-4">Song &amp; Readiness</div>
                  <div className="col-span-7 sm:col-span-8 flex items-center justify-between">
                    <span>Arrangement &amp; Stage Cue</span>
                    <span className="hidden sm:inline">Key / Tempo</span>
                  </div>
                </div>

                {/* Song Timeline Rows */}
                <div className="divide-y divide-border/60">
                  {upcomingSongs.map((song, idx) => {
                    const summary = data.songSummaries.find(
                      (s) => s.song_id === song.song_id
                    )
                    const pct = summary?.percent_ready ?? data.readinessPct
                    const readyMembers = data.statuses
                      .filter(
                        (st) => st.song_id === song.song_id && st.status === "ready"
                      )
                      .slice(0, 3)
                    const sections =
                      song.custom_structure || song.default_structure || []
                    const sectionSummary =
                      sections.length > 0
                        ? sections
                            .slice(0, 4)
                            .map((sec) => sec.name)
                            .join(" → ")
                        : `${song.category} arrangement`

                    // Subtle visual timeline stagger matching Tasker's Project Timeline pills
                    const leftOffsetPct = idx === 0 ? 0 : idx === 1 ? 10 : 18

                    return (
                      <Link
                        key={song.id || idx}
                        href={`/songs/${song.song_id}`}
                        className="group grid grid-cols-12 items-center gap-3 px-4 py-3.5 hover:bg-secondary/35 transition-colors"
                      >
                        {/* Left Column: Song Info + Mini Progress */}
                        <div className="col-span-5 sm:col-span-4 min-w-0 pr-2">
                          <div className="flex items-center gap-2.5">
                            <span className="w-6 h-6 rounded-lg bg-secondary text-primary text-[11px] font-bold flex items-center justify-center shrink-0">
                              {idx + 1}
                            </span>
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-foreground group-hover:text-primary truncate transition-colors">
                                {song.title}
                              </div>
                              <div className="text-[10px] text-muted-foreground truncate">
                                {song.artist}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 mt-2 pl-8">
                            <div className="h-1 flex-1 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                              <div
                                className="h-full rounded-full bg-primary transition-all"
                                style={{ width: `${Math.max(10, pct)}%` }}
                              />
                            </div>
                            <span className="text-[10px] font-semibold text-muted-foreground tabular-nums">
                              {pct}%
                            </span>
                          </div>
                        </div>

                        {/* Right Column: Visual Timeline Bar */}
                        <div className="col-span-7 sm:col-span-8 flex items-center justify-between gap-2 min-w-0">
                          <div className="flex-1 min-w-0">
                            <div
                              className="inline-flex items-center gap-2.5 max-w-full rounded-full border border-border/80 bg-background px-3 py-1.5 shadow-2xs group-hover:border-primary/30 transition-colors"
                              style={{ marginLeft: `${leftOffsetPct}%` }}
                            >
                              {/* Overlapping ready-musician avatars */}
                              {readyMembers.length > 0 && (
                                <div className="hidden sm:flex -space-x-1.5 shrink-0">
                                  {readyMembers.map((m) => (
                                    <span
                                      key={m.id}
                                      title={`${m.user_name || "Musician"} — Ready`}
                                      className="w-5 h-5 rounded-full bg-primary text-primary-foreground text-[9px] font-bold flex items-center justify-center ring-2 ring-background"
                                    >
                                      {getInitials(m.user_name)}
                                    </span>
                                  ))}
                                </div>
                              )}
                              <span className="text-[11px] font-medium text-foreground truncate">
                                {sectionSummary}
                              </span>
                            </div>
                          </div>

                          {/* Key + BPM Pill */}
                          <div className="flex items-center gap-1.5 shrink-0">
                            {song.bpm && (
                              <span className="hidden md:inline-block text-[10px] font-medium text-muted-foreground tabular-nums">
                                {song.bpm} BPM
                              </span>
                            )}
                            <span className="px-2.5 py-0.5 rounded-lg bg-primary text-primary-foreground text-[11px] font-mono font-bold min-w-[34px] text-center">
                              {song.assigned_key}
                            </span>
                          </div>
                        </div>
                      </Link>
                    )
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Service Notes Footer Strip */}
          {activeSetlist?.notes && (
            <div className="mt-4 px-3.5 py-2.5 rounded-xl bg-background border border-border/60 text-[11px] text-muted-foreground flex items-center justify-between gap-3">
              <p className="truncate">
                <strong className="text-primary font-semibold">Service Note:</strong>{" "}
                {activeSetlist.notes}
              </p>
              <Link
                href={`/setlists/${activeSetlist.id}`}
                className="text-primary font-semibold hover:underline shrink-0"
              >
                Open Pass
              </Link>
            </div>
          )}
        </div>

        {/* Right (4 cols): Stacked Sunday Duty + Recent Activity */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          {/* Top Card: Sunday Duty (Tasker Upcoming Tasks style) */}
          <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-[0_1px_3px_rgba(15,37,74,0.03)] flex-1">
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-primary" strokeWidth={2} />
                <h2 className="text-sm font-bold text-primary">Sunday Duty</h2>
              </div>
              <Link
                href="/admin/team"
                className="text-[11px] font-semibold text-muted-foreground hover:text-primary transition-colors"
              >
                View all
              </Link>
            </div>

            <div className="space-y-3">
              {sundayDutySlots.map((slot) => (
                <Link
                  key={slot.name + slot.role}
                  href="/admin/team"
                  className="group flex items-center justify-between gap-3 py-1.5 rounded-xl hover:bg-secondary/40 px-1.5 -mx-1.5 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {/* Left Compact Slot Label (mirrors Oct 12 / Mon column) */}
                    <div className="w-12 shrink-0 leading-tight">
                      <div className="text-[11px] font-bold text-primary">
                        {slot.dayLabel}
                      </div>
                      <div className="text-[10px] text-muted-foreground">
                        {slot.subLabel}
                      </div>
                    </div>

                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${slot.statusColor}`}
                    />

                    <div className="min-w-0">
                      <div className="text-xs font-bold text-foreground group-hover:text-primary truncate transition-colors">
                        {slot.name}
                      </div>
                      <div className="text-[10px] text-muted-foreground truncate">
                        {slot.role}
                      </div>
                    </div>
                  </div>

                  <span className="w-7 h-7 rounded-full bg-primary text-primary-foreground text-[10px] font-bold flex items-center justify-center shrink-0">
                    {getInitials(slot.name)}
                  </span>
                </Link>
              ))}
            </div>
          </div>

          {/* Bottom Card: Recent Activity (Tasker Recent Activity style) */}
          <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-[0_1px_3px_rgba(15,37,74,0.03)] flex-1">
            <div className="flex items-center justify-between gap-2 mb-4">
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
              <p className="text-xs text-muted-foreground py-4 text-center">
                No recent practice check-ins yet.
              </p>
            ) : (
              <div className="space-y-3">
                {recentActivity.map((item) => (
                  <Link
                    key={item.id}
                    href="/practice/readiness"
                    className="group flex items-start justify-between gap-2.5 py-1 rounded-xl hover:bg-secondary/40 px-1.5 -mx-1.5 transition-colors"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <span className="w-7 h-7 rounded-full bg-secondary text-primary text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                        {getInitials(item.user_name)}
                      </span>
                      <div className="min-w-0">
                        <p className="text-[11px] text-foreground leading-snug line-clamp-2">
                          <span className="font-bold text-primary">
                            {item.user_name || "Musician"}
                          </span>{" "}
                          {item.status === "ready"
                            ? "marked ready on"
                            : "is practicing"}{" "}
                          <span className="font-semibold">
                            {item.song_title || "a song"}
                          </span>
                        </p>
                        <span className="text-[10px] text-muted-foreground">
                          {item.instrument || "Worship Team"}
                        </span>
                      </div>
                    </div>

                    <span className="text-[10px] text-muted-foreground shrink-0 pt-0.5 tabular-nums">
                      {getRelativeTime(item.last_practiced_at)}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
