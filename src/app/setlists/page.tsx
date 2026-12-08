"use client"

import { useEffect, useState, useMemo } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  Calendar,
  Plus,
  Search,
  Copy,
  FileEdit,
  CalendarDays,
  Layers,
  Clock,
  CheckCircle2,
  PenLine,
  ArrowUpRight,
  ArrowRight,
  Sun,
  Feather,
  User,
  Mic2,
  Music2,
} from "lucide-react"
import { AppShell } from "@/components/layout/app-shell"
import { getSetlists, duplicateSetlist, type FullSetlist } from "@/lib/setlists"
import { SetlistStatusBadge } from "@/components/setlist/setlist-status-badge"

export default function SetlistsPage() {
  const router = useRouter()
  const [setlists, setSetlists] = useState<FullSetlist[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState<"all" | "published" | "draft">("all")
  const [timeFilter, setTimeFilter] = useState<"all" | "upcoming" | "past">("all")
  const [duplicatingId, setDuplicatingId] = useState<string | null>(null)
  const [todayStr, setTodayStr] = useState("")

  useEffect(() => {
    setTodayStr(new Date().toISOString().split("T")[0])
    async function load() {
      setLoading(true)
      const data = await getSetlists()
      setSetlists(data)
      setLoading(false)
    }
    load()
  }, [])

  const filteredSetlists = useMemo(() => {
    return setlists.filter((item) => {
      const query = searchQuery.toLowerCase().trim()
      if (query) {
        const matchesDate = item.service_date.toLowerCase().includes(query)
        const matchesLeader = (item.song_leader_name || "").toLowerCase().includes(query)
        const matchesBackup = (item.backup_singer_name || "").toLowerCase().includes(query)
        const matchesDrummer = (item.drummer_name || "").toLowerCase().includes(query)
        const matchesNotes = (item.notes || "").toLowerCase().includes(query)
        const matchesSong = (item.songs || []).some(
          (s) => s.title.toLowerCase().includes(query) || s.artist.toLowerCase().includes(query)
        )
        if (
          !matchesDate &&
          !matchesLeader &&
          !matchesBackup &&
          !matchesDrummer &&
          !matchesNotes &&
          !matchesSong
        ) {
          return false
        }
      }

      if (statusFilter !== "all" && item.status !== statusFilter) {
        return false
      }

      if (timeFilter === "upcoming" && item.service_date < todayStr) {
        return false
      }
      if (timeFilter === "past" && item.service_date >= todayStr) {
        return false
      }

      return true
    })
  }, [setlists, searchQuery, statusFilter, timeFilter, todayStr])

  const handleDuplicate = async (e: React.MouseEvent, id: string, serviceDate: string) => {
    e.preventDefault()
    e.stopPropagation()
    const targetDate = prompt(
      "Enter new service date for duplicated setlist (YYYY-MM-DD):",
      new Date(new Date(serviceDate).getTime() + 7 * 24 * 60 * 60 * 1000)
        .toISOString()
        .split("T")[0]
    )
    if (!targetDate) return

    setDuplicatingId(id)
    const res = await duplicateSetlist(id, targetDate)
    setDuplicatingId(null)
    if (res.success && res.data) {
      router.push(`/setlists/builder?id=${res.data.id}`)
    } else {
      alert("Failed to duplicate setlist: " + (res.error || "Unknown error"))
    }
  }

  const upcomingCount = useMemo(
    () => setlists.filter((s) => s.service_date >= todayStr).length,
    [setlists, todayStr]
  )
  const publishedCount = useMemo(
    () => setlists.filter((s) => s.status === "published").length,
    [setlists]
  )
  const draftsCount = setlists.length - publishedCount
  const latestSetlist = setlists[0] || null

  return (
    <AppShell>
      <div className="space-y-5">
        {/* Creative Asymmetric Hero + Interactive 2x2 Bento Stats */}
        <div className="grid grid-cols-1 lg:grid-cols-[1.35fr_1fr] gap-4 items-stretch">
          {/* Left: Deep Navy Signature Command Hero */}
          <div className="relative overflow-hidden rounded-3xl bg-[#0F254A] text-white p-6 sm:p-7 flex flex-col justify-between gap-6 shadow-sm">
            <div className="relative space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-semibold text-blue-100">
                <Calendar className="w-3 h-3" />
                <span>Weekly Worship Lineups</span>
              </div>

              <div className="space-y-1.5">
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                  Setlist Archive &amp; Schedules
                </h1>
                <p className="text-xs sm:text-sm text-blue-100/75 max-w-md leading-relaxed">
                  Organize Sunday song flows, vocal keys, and alternating drum rotations in one workspace.
                </p>
              </div>

              <div className="flex items-center gap-2.5 flex-wrap pt-1">
                <Link
                  href="/setlists/builder"
                  className="inline-flex items-center justify-center gap-1.5 h-10 px-5 rounded-full bg-white text-[#0F254A] text-xs font-bold hover:bg-blue-50 transition shadow-xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Build Setlist</span>
                </Link>

                <Link
                  href="/setlists/calendar"
                  className="inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-full bg-white/10 border border-white/15 hover:bg-white/20 text-xs font-semibold text-white transition"
                >
                  <CalendarDays className="w-3.5 h-3.5" />
                  <span>Calendar View</span>
                </Link>
              </div>
            </div>

            {/* Latest Scheduled Service Strip */}
            {latestSetlist && (
              <Link
                href={`/setlists/${latestSetlist.id}`}
                className="relative group flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-white/8 border border-white/12 hover:bg-white/14 transition"
              >
                <div className="min-w-0">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-blue-200/70 block">
                    Latest Lineup
                  </span>
                  <span className="text-xs sm:text-sm font-bold text-white truncate block">
                    {latestSetlist.service_date} · {latestSetlist.song_leader_name || "Leader"} ·{" "}
                    {latestSetlist.songs?.length || 0} songs
                  </span>
                </div>
                <span className="h-8 w-8 rounded-full bg-white/15 group-hover:bg-white group-hover:text-[#0F254A] flex items-center justify-center text-white transition shrink-0">
                  <ArrowUpRight className="w-4 h-4" />
                </span>
              </Link>
            )}
          </div>

          {/* Right: Interactive 2x2 Clickable Stat Bento Grid */}
          <div className="grid grid-cols-2 gap-3.5">
            {/* Tile 1: Total Setlists */}
            <button
              type="button"
              onClick={() => {
                setStatusFilter("all")
                setTimeFilter("all")
              }}
              className={`group text-left rounded-3xl border p-5 flex flex-col justify-between gap-4 transition cursor-pointer shadow-xs ${
                statusFilter === "all" && timeFilter === "all"
                  ? "border-primary bg-card ring-2 ring-primary/10"
                  : "border-border bg-card hover:border-primary/40"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="h-9 w-9 rounded-2xl bg-primary text-primary-foreground flex items-center justify-center shadow-2xs">
                  <Layers className="w-4 h-4" />
                </span>
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  All
                </span>
              </div>
              <div>
                <div className="text-3xl font-extrabold tracking-tight text-foreground leading-none">
                  {setlists.length}
                </div>
                <div className="text-xs font-bold text-foreground mt-1.5">Total Setlists</div>
                <div className="text-[11px] text-muted-foreground">All recorded Sundays</div>
              </div>
            </button>

            {/* Tile 2: Upcoming */}
            <button
              type="button"
              onClick={() => {
                setStatusFilter("all")
                setTimeFilter("upcoming")
              }}
              className={`group text-left rounded-3xl border p-5 flex flex-col justify-between gap-4 transition cursor-pointer shadow-xs ${
                timeFilter === "upcoming"
                  ? "border-primary bg-card ring-2 ring-primary/10"
                  : "border-border bg-card hover:border-primary/40"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="h-9 w-9 rounded-2xl bg-primary text-primary-foreground flex items-center justify-center shadow-2xs">
                  <Clock className="w-4 h-4" />
                </span>
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  Ahead
                </span>
              </div>
              <div>
                <div className="text-3xl font-extrabold tracking-tight text-foreground leading-none">
                  {upcomingCount}
                </div>
                <div className="text-xs font-bold text-foreground mt-1.5">Upcoming</div>
                <div className="text-[11px] text-muted-foreground">Scheduled ahead</div>
              </div>
            </button>

            {/* Tile 3: Published */}
            <button
              type="button"
              onClick={() => {
                setStatusFilter("published")
                setTimeFilter("all")
              }}
              className={`group text-left rounded-3xl border p-5 flex flex-col justify-between gap-4 transition cursor-pointer shadow-xs ${
                statusFilter === "published"
                  ? "border-primary bg-card ring-2 ring-primary/10"
                  : "border-border bg-card hover:border-primary/40"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="h-9 w-9 rounded-2xl bg-primary text-primary-foreground flex items-center justify-center shadow-2xs">
                  <CheckCircle2 className="w-4 h-4" />
                </span>
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  Live
                </span>
              </div>
              <div>
                <div className="text-3xl font-extrabold tracking-tight text-foreground leading-none">
                  {publishedCount}
                </div>
                <div className="text-xs font-bold text-foreground mt-1.5">Published</div>
                <div className="text-[11px] text-muted-foreground">Shared with team</div>
              </div>
            </button>

            {/* Tile 4: Drafts */}
            <button
              type="button"
              onClick={() => {
                setStatusFilter("draft")
                setTimeFilter("all")
              }}
              className={`group text-left rounded-3xl border p-5 flex flex-col justify-between gap-4 transition cursor-pointer shadow-xs ${
                statusFilter === "draft"
                  ? "border-primary bg-card ring-2 ring-primary/10"
                  : "border-border bg-card hover:border-primary/40"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="h-9 w-9 rounded-2xl bg-primary text-primary-foreground flex items-center justify-center shadow-2xs">
                  <PenLine className="w-4 h-4" />
                </span>
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  WIP
                </span>
              </div>
              <div>
                <div className="text-3xl font-extrabold tracking-tight text-foreground leading-none">
                  {draftsCount}
                </div>
                <div className="text-xs font-bold text-foreground mt-1.5">Drafts</div>
                <div className="text-[11px] text-muted-foreground">In preparation</div>
              </div>
            </button>
          </div>
        </div>

        {/* Floating Pill Search & Filter Toolbar */}
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-3 pt-1">
          {/* Search Pill */}
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search by date, leader, backup, drummer, or song..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-10 pl-10 pr-4 text-xs rounded-full border border-border bg-card text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary shadow-2xs"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Time Filter Pills */}
            <div className="inline-flex items-center rounded-full border border-border bg-card p-1 text-xs shadow-2xs">
              {(
                [
                  { id: "all", label: "All Time" },
                  { id: "upcoming", label: "Upcoming" },
                  { id: "past", label: "Past Archive" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setTimeFilter(tab.id)}
                  className={`px-3.5 py-1 rounded-full font-semibold transition-colors cursor-pointer ${
                    timeFilter === tab.id
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Status Filter Pills */}
            <div className="inline-flex items-center rounded-full border border-border bg-card p-1 text-xs shadow-2xs">
              {(
                [
                  { id: "all", label: "All" },
                  { id: "published", label: "Published" },
                  { id: "draft", label: "Drafts" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`px-3.5 py-1 rounded-full font-semibold transition-colors cursor-pointer ${
                    statusFilter === tab.id
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 2-Column Sunday Worship Studio Cards */}
        {loading ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {[1, 2].map((i) => (
              <div key={i} className="h-64 rounded-3xl border border-border bg-card animate-pulse" />
            ))}
          </div>
        ) : filteredSetlists.length === 0 ? (
          <div className="text-center py-14 rounded-3xl border border-dashed border-border bg-card p-8 space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-secondary text-muted-foreground flex items-center justify-center mx-auto">
              <Calendar className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-base text-foreground">No setlists found</h3>
            <p className="text-xs text-muted-foreground max-w-sm mx-auto">
              {searchQuery || statusFilter !== "all" || timeFilter !== "all"
                ? "Try clearing filters or search terms to see available worship setlists."
                : "No weekly setlists have been created yet. Get started by building one."}
            </p>
            <div className="pt-1">
              <Link
                href="/setlists/builder"
                className="inline-flex items-center gap-1.5 h-9 px-5 rounded-full bg-primary text-primary-foreground text-xs font-semibold hover:opacity-90 transition-opacity"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Build First Setlist</span>
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
            {filteredSetlists.map((setlist) => {
              const dateObj = new Date(setlist.service_date + "T00:00:00")
              const monthShort = dateObj
                .toLocaleDateString("en-US", { month: "short" })
                .toUpperCase()
              const dayNum = dateObj.toLocaleDateString("en-US", { day: "2-digit" })
              const yearNum = dateObj.getFullYear()
              const weekdayShort = dateObj
                .toLocaleDateString("en-US", { weekday: "short" })
                .toUpperCase()

              const songs = setlist.songs || []
              const joyfulCount = songs.filter((s) => s.category === "joyful").length
              const worshipCount = songs.filter((s) => s.category === "worship").length

              return (
                <div
                  key={setlist.id}
                  className="group relative rounded-3xl border border-border bg-card shadow-xs hover:border-primary/45 hover:shadow-[0_10px_28px_rgba(15,37,74,0.08)] transition-all flex flex-col sm:flex-row"
                >
                  {/* LEFT TICKET STUB: Deep Navy Editorial Date & Schedule */}
                  <div className="relative bg-[#0F254A] text-white sm:w-[132px] shrink-0 p-5 flex sm:flex-col items-center sm:items-start justify-between gap-4 rounded-t-[23px] sm:rounded-t-none sm:rounded-l-[23px]">
                    {/* Top: Weekday + Song Count */}
                    <div className="flex sm:w-full items-center justify-between gap-2">
                      <span className="text-[10px] font-extrabold tracking-[0.18em] text-blue-200/80">
                        {weekdayShort}
                      </span>
                      <span className="text-[10px] font-bold tracking-[0.12em] uppercase text-blue-200/65">
                        {songs.length} {songs.length === 1 ? "Song" : "Songs"}
                      </span>
                    </div>

                    {/* Center: Sculptural Date Typography */}
                    <div className="flex sm:flex-col items-baseline sm:items-start gap-1.5 sm:gap-0 leading-none">
                      <span className="text-[11px] font-extrabold tracking-[0.2em] text-blue-200/75">
                        {monthShort}
                      </span>
                      <span className="text-3xl sm:text-5xl font-black tracking-tighter text-white sm:mt-1">
                        {dayNum}
                      </span>
                      <span className="text-[11px] font-semibold text-blue-200/60 sm:mt-1">
                        {yearNum}
                      </span>
                    </div>

                    {/* Bottom: Sunday Call & Live Service Times */}
                    <div className="hidden sm:block w-full pt-3 border-t border-white/12 space-y-2">
                      <div className="leading-tight">
                        <div className="text-[9px] font-bold uppercase tracking-[0.16em] text-blue-200/60">
                          Rehearsal
                        </div>
                        <div className="text-xs font-extrabold text-white mt-0.5">
                          9:00 AM
                        </div>
                      </div>
                      <div className="leading-tight">
                        <div className="text-[9px] font-bold uppercase tracking-[0.16em] text-blue-200/60">
                          Service
                        </div>
                        <div className="text-xs font-extrabold text-white mt-0.5">
                          1:30 PM
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* PERFORATED TEAR-OFF SEAM WITH OPEN PUNCHED TICKET NOTCHES (sm+) */}
                  <div className="hidden sm:flex relative w-0 items-center justify-center z-20 shrink-0">
                    {/* Top Open Cutout Notch */}
                    <div className="pointer-events-none absolute -top-[11px] -left-[10px] h-5 w-5 z-20">
                      <div className="h-5 w-5 rounded-full bg-background border border-border group-hover:border-primary/45 transition-colors" />
                      <div className="absolute -top-[2px] -left-[2px] w-6 h-[12px] bg-background" />
                    </div>

                    {/* Subpixel-Proof Perforated Tear-Off Indicator (identical on every ticket) */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute top-3 bottom-3 -left-[2px] w-[4px] z-10"
                      style={{
                        backgroundImage:
                          "radial-gradient(circle, hsl(var(--background)) 1.6px, transparent 1.8px)",
                        backgroundSize: "4px 7px",
                        backgroundRepeat: "repeat-y",
                      }}
                    />

                    {/* Bottom Open Cutout Notch */}
                    <div className="pointer-events-none absolute -bottom-[11px] -left-[10px] h-5 w-5 z-20">
                      <div className="h-5 w-5 rounded-full bg-background border border-border group-hover:border-primary/45 transition-colors" />
                      <div className="absolute -bottom-[2px] -left-[2px] w-6 h-[12px] bg-background" />
                    </div>
                  </div>

                  {/* RIGHT CUE SHEET: Clean Roster Credits + Connected Tracklist + Actions */}
                  <div className="flex-1 flex flex-col justify-between min-w-0 rounded-b-[23px] sm:rounded-b-none sm:rounded-r-[23px] overflow-hidden">
                    <div className="p-5 sm:p-6 space-y-4">
                      {/* Header Row: Swiss-Editorial Roster Credits (Zero Icons) + Utility Buttons */}
                      <div className="flex items-start justify-between gap-3 pb-4 border-b border-border/70">
                        <div className="min-w-0 space-y-2.5 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <Link
                              href={`/setlists/${setlist.id}`}
                              className="text-base font-extrabold tracking-tight text-foreground group-hover:text-primary transition-colors"
                            >
                              Sunday Worship
                            </Link>
                            <span className="text-[11px] font-semibold text-muted-foreground">
                              · {joyfulCount} Joyful, {worshipCount} Worship
                            </span>
                          </div>

                          {/* Pure Typographic Crew Credits */}
                          <div className="flex items-center flex-wrap gap-x-5 gap-y-2">
                            <div className="leading-tight">
                              <div className="text-[9px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                                Lead
                              </div>
                              <div className="text-xs font-extrabold text-foreground mt-0.5">
                                {setlist.song_leader_name || "TBA"}
                              </div>
                            </div>

                            {setlist.backup_singer_name && (
                              <>
                                <span className="h-6 w-px bg-border/80" />
                                <div className="leading-tight">
                                  <div className="text-[9px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                                    Backup
                                  </div>
                                  <div className="text-xs font-extrabold text-foreground mt-0.5">
                                    {setlist.backup_singer_name}
                                  </div>
                                </div>
                              </>
                            )}

                            <span className="h-6 w-px bg-border/80" />
                            <div className="leading-tight">
                              <div className="text-[9px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                                Drums
                              </div>
                              <div className="text-xs font-extrabold text-foreground mt-0.5">
                                {setlist.drummer_name || "TBA"}
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Subtle Utility Buttons */}
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={(e) => handleDuplicate(e, setlist.id, setlist.service_date)}
                            disabled={duplicatingId === setlist.id}
                            className="h-8 w-8 inline-flex items-center justify-center rounded-full border border-border bg-card hover:bg-secondary text-muted-foreground hover:text-foreground transition disabled:opacity-50 cursor-pointer"
                            title="Duplicate for another Sunday"
                            aria-label="Duplicate setlist"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>

                          <Link
                            href={`/setlists/builder?id=${setlist.id}`}
                            className="h-8 w-8 inline-flex items-center justify-center rounded-full border border-border bg-card hover:bg-secondary text-muted-foreground hover:text-foreground transition"
                            title="Edit setlist"
                            aria-label="Edit setlist"
                          >
                            <FileEdit className="w-3.5 h-3.5" />
                          </Link>
                        </div>
                      </div>

                      {/* Connected Vertical Cue Tracklist (Pure Typography, Zero Icons) */}
                      <div className="relative space-y-1">
                        {songs.length > 1 && (
                          <div className="pointer-events-none absolute left-[13px] top-4 bottom-4 w-px bg-border" />
                        )}

                        {songs.map((song, idx) => {
                          const isJoyful = song.category === "joyful"
                          return (
                            <Link
                              key={song.id || idx}
                              href={`/songs/${song.song_id}`}
                              className="group/song relative flex items-center justify-between gap-2.5 py-2 px-1 rounded-xl hover:bg-secondary/45 transition text-xs"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <span className="relative z-10 h-6 w-6 rounded-full bg-card border border-border group-hover/song:border-primary group-hover/song:bg-primary group-hover/song:text-primary-foreground text-[10px] font-extrabold text-muted-foreground flex items-center justify-center shrink-0 transition-colors">
                                  {idx + 1}
                                </span>
                                <span className="font-bold text-foreground group-hover/song:text-primary truncate transition-colors">
                                  {song.title}
                                </span>
                              </div>

                              <div className="flex items-center gap-2 shrink-0">
                                <span className="hidden sm:inline text-[10px] font-bold uppercase tracking-wider text-muted-foreground/80">
                                  {isJoyful ? "Joyful" : "Worship"}
                                </span>
                                <span className="min-w-[30px] text-center px-2.5 py-0.5 rounded-full bg-secondary group-hover/song:bg-primary group-hover/song:text-primary-foreground text-[11px] font-extrabold text-primary transition-colors">
                                  {song.assigned_key}
                                </span>
                              </div>
                            </Link>
                          )
                        })}
                      </div>
                    </div>

                    {/* Clean Ticket Footer Action Rail */}
                    <div className="px-5 sm:px-6 py-3.5 bg-secondary/20 border-t border-border/70 flex items-center justify-between gap-2">
                      <Link
                        href={`/perform/${setlist.id}`}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-border bg-card hover:border-red-300 hover:bg-red-50 text-xs font-semibold text-foreground hover:text-red-700 transition"
                      >
                        <span className="h-2 w-2 rounded-full bg-[#DC2626]" />
                        <span>Go Live</span>
                      </Link>

                      <Link
                        href={`/setlists/${setlist.id}`}
                        className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-primary text-primary-foreground text-xs font-semibold hover:opacity-90 transition shadow-2xs"
                      >
                        <span>Open Setlist</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </AppShell>
  )
}
