"use client"

import { useState, useEffect, useMemo } from "react"
import Link from "next/link"
import { AppShell } from "@/components/layout/app-shell"
import { getSetlists, type FullSetlist } from "@/lib/setlists"
import {
  PRACTICE_TEAM_ROSTER,
  getLocalPracticeStatuses,
  type PracticeStatusRecord,
} from "@/lib/practice"
import type { PracticeStatusType } from "@/types/database"
import { StructureMap } from "@/components/structure/structure-map"
import { PracticeCheckinBadge } from "@/components/practice/practice-checkin-badge"
import { PracticeReminderCard } from "@/components/practice/practice-reminder-card"
import { LiquidReadinessGauge } from "@/components/practice/liquid-readiness-gauge"
import {
  CalendarDays,
  Clock,
  ExternalLink,
  Sun,
  Feather,
  Users,
  Headphones,
  Eye,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  XCircle,
  BookOpen,
  Music,
  Sparkles,
  X,
} from "lucide-react"

// Active logged-in member (defaults to Aeron — Drums until Auth login is enabled)
const CURRENT_USER_ID = "aeron-id"

export default function IndividualPracticeHubPage() {
  const [setlist, setSetlist] = useState<FullSetlist | null>(null)
  const [loading, setLoading] = useState(true)
  const [viewingMemberId, setViewingMemberId] = useState<string>(CURRENT_USER_ID)
  const [statuses, setStatuses] = useState<PracticeStatusRecord[]>([])
  const [categoryTab, setCategoryTab] = useState<"all" | "joyful" | "worship">("all")
  const [statusFilter, setStatusFilter] = useState<"all" | PracticeStatusType>("all")

  useEffect(() => {
    async function load() {
      setLoading(true)
      const list = await getSetlists()
      const upcoming = list.find((s) => s.status === "published") || list[0] || null
      setSetlist(upcoming)
      setStatuses(getLocalPracticeStatuses())
      setLoading(false)
    }
    load()
  }, [])

  const currentUser =
    PRACTICE_TEAM_ROSTER.find((m) => m.id === CURRENT_USER_ID) || PRACTICE_TEAM_ROSTER[0]
  const viewedMember =
    PRACTICE_TEAM_ROSTER.find((m) => m.id === viewingMemberId) || currentUser
  const isViewingSelf = viewedMember.id === currentUser.id

  const songs = setlist?.songs || []
  const joyfulCount = songs.filter((s) => s.category === "joyful").length
  const worshipCount = songs.filter((s) => s.category === "worship").length

  const getMemberSongStatus = (memberId: string, songId: string): PracticeStatusType => {
    if (!setlist) return "not_started"
    const match = statuses.find(
      (st) =>
        st.setlist_id === setlist.id &&
        st.song_id === songId &&
        st.user_id === memberId
    )
    return match?.status || "not_started"
  }

  // Readiness counts for whichever member is being viewed
  const readinessBreakdown = useMemo(() => {
    if (!setlist || songs.length === 0) {
      return { ready: 0, needsWork: 0, notStarted: 0, percent: 0 }
    }
    let ready = 0
    let needsWork = 0
    let notStarted = 0

    for (const song of songs) {
      const match = statuses.find(
        (st) =>
          st.setlist_id === setlist.id &&
          st.song_id === song.song_id &&
          st.user_id === viewedMember.id
      )
      const st = match?.status || "not_started"
      if (st === "ready") ready += 1
      else if (st === "needs_work") needsWork += 1
      else notStarted += 1
    }

    const percent = Math.round((ready / songs.length) * 100)
    return { ready, needsWork, notStarted, percent }
  }, [setlist, songs, statuses, viewedMember.id])

  const visibleSongs = useMemo(() => {
    return songs.filter((song) => {
      if (categoryTab !== "all" && song.category !== categoryTab) return false
      if (statusFilter !== "all") {
        const st = getMemberSongStatus(viewedMember.id, song.song_id)
        if (st !== statusFilter) return false
      }
      return true
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [songs, categoryTab, statusFilter, statuses, viewedMember.id, setlist?.id])

  const renderReadOnlyStatusPill = (status: PracticeStatusType) => {
    if (status === "ready") {
      return (
        <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-emerald-600 text-white text-xs font-semibold shadow-2xs">
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>Ready</span>
        </span>
      )
    }
    if (status === "needs_work") {
      return (
        <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-amber-500 text-white text-xs font-semibold shadow-2xs">
          <AlertCircle className="w-3.5 h-3.5" />
          <span>Needs Work</span>
        </span>
      )
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-red-600 text-white text-xs font-semibold shadow-2xs">
        <XCircle className="w-3.5 h-3.5" />
        <span>Not Started</span>
      </span>
    )
  }

  const getStatusAccentBar = (status: PracticeStatusType) => {
    if (status === "ready") return "bg-emerald-600"
    if (status === "needs_work") return "bg-amber-500"
    return "bg-red-600"
  }

  return (
    <AppShell>
      <div className="space-y-5 pb-8">
        {/* Unified Top Header: Deep Navy Hero + Interactive 2x2 Readiness Bento Grid (matches Setlists & Song Library) */}
        <div className="grid grid-cols-1 lg:grid-cols-[1.35fr_1fr] gap-4 items-stretch">
          {/* Left: Deep Navy Signature Hero Card */}
          <div className="relative overflow-hidden rounded-3xl bg-[#0F254A] text-white p-6 sm:p-7 flex flex-col justify-between gap-6 shadow-sm">
            {/* Subtle Architectural Rings */}
            <div className="pointer-events-none absolute -top-16 -right-16 h-56 w-56 rounded-full border border-white/10" />
            <div className="pointer-events-none absolute -top-6 -right-6 h-36 w-36 rounded-full border border-white/10" />

            <div className="relative space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-semibold text-blue-100">
                <Sparkles className="w-3 h-3" />
                <span>
                  {isViewingSelf
                    ? `Home Practice Companion${setlist ? ` · ${setlist.service_date}` : ""}`
                    : `Teammate Progress · ${viewedMember.role}`}
                </span>
              </div>

              <div className="space-y-1.5">
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                  {isViewingSelf ? "Practice Hub" : `${viewedMember.name}'s Progress`}
                </h1>
                <p className="text-xs sm:text-sm text-blue-100/75 max-w-md leading-relaxed">
                  {isViewingSelf
                    ? "Practice this Sunday's songs with pinned reference tracks, agreed arrangements, and readiness check-ins."
                    : `Read-only overview of ${viewedMember.name}'s (${viewedMember.role}) preparation for this Sunday's lineup.`}
                </p>
              </div>

              {/* Action Controls directly below description */}
              <div className="flex items-center gap-2.5 flex-wrap pt-1">
                <div className="inline-flex items-center gap-2 h-10 px-4 rounded-full bg-white text-[#0F254A] shadow-xs">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#0F254A]/60 shrink-0">
                    {isViewingSelf ? "My Role" : "Viewing"}
                  </span>
                  <select
                    aria-label="Select team member role"
                    value={viewingMemberId}
                    onChange={(e) => {
                      setViewingMemberId(e.target.value)
                      setStatusFilter("all")
                    }}
                    className="text-xs font-bold bg-transparent text-[#0F254A] focus:outline-none cursor-pointer"
                  >
                    {PRACTICE_TEAM_ROSTER.map((member) => (
                      <option key={member.id} value={member.id}>
                        {member.label}
                        {member.id === currentUser.id ? " (Me)" : ""}
                      </option>
                    ))}
                  </select>
                </div>

                <Link
                  href="/practice/readiness"
                  className="inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-full bg-white/10 border border-white/15 hover:bg-white/20 text-xs font-semibold text-white transition"
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>Team Readiness</span>
                </Link>
              </div>
            </div>

            {/* Integrated Readiness Progress Strip inside Hero */}
            <div className="relative px-4 py-3.5 rounded-2xl bg-white/8 border border-white/12 space-y-2.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs">
                <span className="inline-flex items-center gap-1.5 text-blue-100/90 font-medium">
                  <Clock className="w-3.5 h-3.5 text-blue-200/80 shrink-0" />
                  <span>Rehearsal 9:00 AM · Live Service 2:30 PM</span>
                </span>
                <span className="font-bold text-white">
                  {readinessBreakdown.ready} of {songs.length} Ready ({readinessBreakdown.percent}%)
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-white/15 overflow-hidden">
                <div
                  style={{ width: `${readinessBreakdown.percent}%` }}
                  className={`h-full rounded-full transition-all duration-500 ${
                    readinessBreakdown.percent === 100 ? "bg-emerald-400" : "bg-white"
                  }`}
                />
              </div>
            </div>
          </div>

          {/* Right: Interactive 2x2 Clickable Readiness Bento Grid */}
          <div className="grid grid-cols-2 gap-3.5">
            {/* Tile 1: Sunday Lineup Total */}
            <button
              type="button"
              onClick={() => {
                setStatusFilter("all")
                setCategoryTab("all")
              }}
              className={`text-left rounded-3xl border p-5 flex flex-col justify-between gap-4 transition cursor-pointer shadow-xs ${
                statusFilter === "all"
                  ? "border-primary bg-card ring-2 ring-primary/10"
                  : "border-border bg-card hover:border-primary/40"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="h-9 w-9 rounded-2xl bg-primary text-primary-foreground flex items-center justify-center shadow-2xs">
                  <Music className="w-4 h-4" />
                </span>
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  Lineup
                </span>
              </div>
              <div>
                <div className="text-3xl font-extrabold tracking-tight text-foreground leading-none">
                  {songs.length}
                </div>
                <div className="text-xs font-bold text-foreground mt-1.5">All Songs</div>
                <div className="text-[11px] text-muted-foreground">
                  {joyfulCount} Joyful · {worshipCount} Worship
                </div>
              </div>
            </button>

            {/* Tile 2: Ready */}
            <button
              type="button"
              onClick={() => setStatusFilter(statusFilter === "ready" ? "all" : "ready")}
              className={`text-left rounded-3xl border p-5 flex flex-col justify-between gap-4 transition cursor-pointer shadow-xs ${
                statusFilter === "ready"
                  ? "border-primary bg-card ring-2 ring-primary/10"
                  : "border-border bg-card hover:border-primary/40"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="h-9 w-9 rounded-2xl bg-primary text-primary-foreground flex items-center justify-center shadow-2xs">
                  <CheckCircle2 className="w-4 h-4" />
                </span>
                <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
                  <span>Ready</span>
                </span>
              </div>
              <div>
                <div className="text-3xl font-extrabold tracking-tight text-foreground leading-none">
                  {readinessBreakdown.ready}
                </div>
                <div className="text-xs font-bold text-foreground mt-1.5">Songs Ready</div>
                <div className="text-[11px] text-muted-foreground">Locked for Sunday</div>
              </div>
            </button>

            {/* Tile 3: Needs Work */}
            <button
              type="button"
              onClick={() => setStatusFilter(statusFilter === "needs_work" ? "all" : "needs_work")}
              className={`text-left rounded-3xl border p-5 flex flex-col justify-between gap-4 transition cursor-pointer shadow-xs ${
                statusFilter === "needs_work"
                  ? "border-primary bg-card ring-2 ring-primary/10"
                  : "border-border bg-card hover:border-primary/40"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="h-9 w-9 rounded-2xl bg-primary text-primary-foreground flex items-center justify-center shadow-2xs">
                  <AlertCircle className="w-4 h-4" />
                </span>
                <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                  <span>Focus</span>
                </span>
              </div>
              <div>
                <div className="text-3xl font-extrabold tracking-tight text-foreground leading-none">
                  {readinessBreakdown.needsWork}
                </div>
                <div className="text-xs font-bold text-foreground mt-1.5">Needs Work</div>
                <div className="text-[11px] text-muted-foreground">Practice transitions</div>
              </div>
            </button>

            {/* Tile 4: Not Started */}
            <button
              type="button"
              onClick={() =>
                setStatusFilter(statusFilter === "not_started" ? "all" : "not_started")
              }
              className={`text-left rounded-3xl border p-5 flex flex-col justify-between gap-4 transition cursor-pointer shadow-xs ${
                statusFilter === "not_started"
                  ? "border-primary bg-card ring-2 ring-primary/10"
                  : "border-border bg-card hover:border-primary/40"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="h-9 w-9 rounded-2xl bg-primary text-primary-foreground flex items-center justify-center shadow-2xs">
                  <XCircle className="w-4 h-4" />
                </span>
                <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  <span className="h-1.5 w-1.5 rounded-full bg-red-600" />
                  <span>Pending</span>
                </span>
              </div>
              <div>
                <div className="text-3xl font-extrabold tracking-tight text-foreground leading-none">
                  {readinessBreakdown.notStarted}
                </div>
                <div className="text-xs font-bold text-foreground mt-1.5">Not Started</div>
                <div className="text-[11px] text-muted-foreground">Yet to review</div>
              </div>
            </button>
          </div>
        </div>

        {/* Read-Only Teammate Banner (when inspecting someone else) */}
        {!isViewingSelf && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-3.5 rounded-3xl bg-card border border-border shadow-xs text-xs">
            <div className="flex items-center gap-2.5 text-foreground">
              <div className="p-2 rounded-full bg-secondary text-primary shrink-0">
                <Eye className="w-4 h-4" />
              </div>
              <span>
                Viewing <strong>{viewedMember.name}</strong> ({viewedMember.role}) in{" "}
                <strong>Read-Only</strong> mode. Private practice notes and check-in controls are hidden.
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setViewingMemberId(currentUser.id)
                setStatusFilter("all")
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-primary text-primary-foreground text-xs font-semibold hover:opacity-90 transition shrink-0 cursor-pointer self-start sm:self-center"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to My Hub</span>
            </button>
          </div>
        )}

        {/* Floating Filter Row: Pacing Tabs (Left) + Active Filter Chip & Sunday Duty (Right) */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-2 flex-wrap">
            <div className="inline-flex items-center rounded-full border border-border bg-card p-1 text-xs shadow-2xs">
              <button
                type="button"
                onClick={() => setCategoryTab("all")}
                className={`px-3.5 py-1.5 rounded-full font-semibold transition cursor-pointer ${
                  categoryTab === "all"
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                All Songs ({songs.length})
              </button>
              <button
                type="button"
                onClick={() => setCategoryTab("joyful")}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full font-semibold transition cursor-pointer ${
                  categoryTab === "joyful"
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
                <span>Joyful ({joyfulCount})</span>
              </button>
              <button
                type="button"
                onClick={() => setCategoryTab("worship")}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full font-semibold transition cursor-pointer ${
                  categoryTab === "worship"
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Feather className="w-3.5 h-3.5" />
                <span>Worship ({worshipCount})</span>
              </button>
            </div>

            {statusFilter !== "all" && (
              <button
                type="button"
                onClick={() => setStatusFilter("all")}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-border bg-card text-xs font-semibold text-foreground hover:bg-secondary transition cursor-pointer"
              >
                <span>
                  Status:{" "}
                  {statusFilter === "ready"
                    ? "Ready"
                    : statusFilter === "needs_work"
                    ? "Needs Work"
                    : "Not Started"}
                </span>
                <X className="w-3 h-3 text-muted-foreground" />
              </button>
            )}
          </div>

          {setlist && (
            <div className="inline-flex items-center gap-3 px-4 py-2 rounded-full border border-border bg-card text-xs text-muted-foreground shadow-2xs self-start sm:self-auto">
              <span>
                Lead: <strong className="text-foreground">{setlist.song_leader_name}</strong>
              </span>
              {setlist.backup_singer_name && (
                <>
                  <span className="h-3 w-px bg-border" />
                  <span>
                    Backup: <strong className="text-foreground">{setlist.backup_singer_name}</strong>
                  </span>
                </>
              )}
              <span className="h-3 w-px bg-border" />
              <span>
                Drums: <strong className="text-foreground">{setlist.drummer_name}</strong>
              </span>
            </div>
          )}
        </div>

        {/* Bottom Workspace: Rehearsal Song Deck + Steady Companion Rail */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-5 items-start">
          {/* LEFT: Status-Spined Rehearsal Cards */}
          <div className="space-y-4">
            {loading ? (
              <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-40 rounded-3xl border border-border bg-card animate-pulse" />
                ))}
              </div>
            ) : !setlist || visibleSongs.length === 0 ? (
              <div className="p-12 text-center text-xs text-muted-foreground border border-dashed border-border rounded-3xl bg-card space-y-2.5">
                <CalendarDays className="w-8 h-8 text-muted-foreground mx-auto" />
                <p className="font-bold text-sm text-foreground">No matching songs</p>
                <p>Try clearing your status or category filter to see the full Sunday lineup.</p>
                {(statusFilter !== "all" || categoryTab !== "all") && (
                  <button
                    type="button"
                    onClick={() => {
                      setStatusFilter("all")
                      setCategoryTab("all")
                    }}
                    className="inline-flex items-center px-4 py-2 rounded-full bg-primary text-primary-foreground text-xs font-semibold hover:opacity-90 transition cursor-pointer mt-1"
                  >
                    Show all songs
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                {visibleSongs.map((song) => {
                  const songOrder = songs.findIndex((s) => s.id === song.id) + 1
                  const memberStatus = getMemberSongStatus(viewedMember.id, song.song_id)
                  const isJoyful = song.category === "joyful"

                  // Compact Read-Only Card when viewing a teammate
                  if (!isViewingSelf) {
                    return (
                      <div
                        key={song.id}
                        className="relative overflow-hidden rounded-3xl border border-border bg-card shadow-xs flex items-stretch"
                      >
                        <div className={`w-1.5 shrink-0 ${getStatusAccentBar(memberStatus)}`} />
                        <div className="flex-1 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="flex items-center gap-3.5 min-w-0">
                            <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-primary text-primary-foreground font-extrabold text-xs shrink-0">
                              {String(songOrder).padStart(2, "0")}
                            </span>
                            <div className="min-w-0">
                              <h3 className="font-bold text-base text-foreground truncate">
                                {song.title}
                              </h3>
                              <p className="text-xs text-muted-foreground inline-flex items-center gap-1.5">
                                {isJoyful ? <Sun className="w-3 h-3" /> : <Feather className="w-3 h-3" />}
                                <span>
                                  {song.artist} · Key {song.assigned_key}
                                  {song.bpm ? ` · ${song.bpm} BPM` : ""}
                                </span>
                              </p>
                            </div>
                          </div>
                          <div className="shrink-0 self-end sm:self-center">
                            {renderReadOnlyStatusPill(memberStatus)}
                          </div>
                        </div>
                      </div>
                    )
                  }

                  // Full Rehearsal Studio Card for own role
                  const structure = song.custom_structure || song.default_structure
                  const isCustom = !!song.custom_structure

                  return (
                    <div
                      key={song.id}
                      className="relative overflow-hidden rounded-3xl border border-border bg-card shadow-xs hover:border-primary/35 transition flex items-stretch"
                    >
                      {/* Live Left Readiness Accent Spine */}
                      <div className={`w-1.5 shrink-0 transition-colors ${getStatusAccentBar(memberStatus)}`} />

                      <div className="flex-1 flex flex-col">
                        <div className="p-5 sm:p-6 space-y-4">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="flex items-center gap-3.5 min-w-0">
                              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-primary text-primary-foreground font-extrabold text-sm shrink-0 shadow-2xs">
                                {String(songOrder).padStart(2, "0")}
                              </span>
                              <div className="min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <h3 className="font-extrabold text-base text-foreground truncate">
                                    {song.title}
                                  </h3>
                                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-secondary text-muted-foreground text-[10px] font-bold uppercase tracking-wide">
                                    {isJoyful ? <Sun className="w-2.5 h-2.5" /> : <Feather className="w-2.5 h-2.5" />}
                                    <span>{isJoyful ? "Joyful" : "Worship"}</span>
                                  </span>
                                </div>
                                <p className="text-xs text-muted-foreground mt-0.5">
                                  {song.artist}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0 self-start sm:self-center">
                              {song.bpm && (
                                <span className="inline-flex items-center justify-center h-8 px-3 rounded-full bg-secondary/70 border border-border text-xs font-semibold text-foreground">
                                  {song.bpm} BPM
                                </span>
                              )}
                              <span className="inline-flex items-center justify-center h-8 px-3.5 rounded-full bg-primary text-primary-foreground text-xs font-extrabold shadow-2xs min-w-[64px]">
                                Key {song.assigned_key}
                              </span>
                            </div>
                          </div>

                          {/* Arrangement Blueprint */}
                          {structure && structure.length > 0 && (
                            <div className="pt-3.5 border-t border-border/70 space-y-2">
                              <div className="flex items-center gap-2">
                                <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                                  Arrangement Blueprint
                                </span>
                                {isCustom && (
                                  <span className="px-2.5 py-0.5 rounded-full bg-secondary text-muted-foreground border border-border text-[10px] font-semibold">
                                    Sunday Flow
                                  </span>
                                )}
                              </div>
                              <StructureMap sections={structure} size="sm" bpm={song.bpm} />
                            </div>
                          )}
                        </div>

                        {/* Bottom Studio Action & Check-in Strip */}
                        <div className="px-5 sm:px-6 py-3 bg-secondary/25 border-t border-border/70 flex flex-wrap items-center justify-between gap-2.5">
                          <div className="flex items-center gap-2">
                            {song.reference_url && (
                              <a
                                href={song.reference_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full border border-border bg-card text-foreground hover:bg-secondary text-xs font-semibold transition"
                              >
                                <Headphones className="w-3.5 h-3.5 text-muted-foreground" />
                                <span>Video</span>
                                <ExternalLink className="w-3 h-3 text-muted-foreground" />
                              </a>
                            )}

                            <Link
                              href={`/songs/${song.song_id}`}
                              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full border border-border bg-card text-xs font-semibold hover:bg-secondary transition text-foreground"
                            >
                              <BookOpen className="w-3.5 h-3.5 text-muted-foreground" />
                              <span>Chords</span>
                            </Link>
                          </div>

                          <PracticeCheckinBadge
                            setlistId={setlist.id}
                            songId={song.song_id}
                            songTitle={song.title}
                            currentStatus={memberStatus}
                            userId={currentUser.id}
                            userName={currentUser.name}
                            instrument={currentUser.role}
                            size="sm"
                            onStatusChange={() => setStatuses(getLocalPracticeStatuses())}
                          />
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {/* RIGHT STEADY RAIL: Sculpted Liquid-Fill Preparedness + Rehearsal Reminders */}
          <div className="space-y-4">
            <LiquidReadinessGauge
              percent={readinessBreakdown.percent}
              readyCount={readinessBreakdown.ready}
              needsWorkCount={readinessBreakdown.needsWork}
              notStartedCount={readinessBreakdown.notStarted}
              totalCount={songs.length}
              memberName={viewedMember.name}
              memberRole={viewedMember.role}
              isViewingSelf={isViewingSelf}
            />
            {isViewingSelf && (
              <PracticeReminderCard serviceDate={setlist?.service_date} compact />
            )}
          </div>
        </div>
      </div>
    </AppShell>
  )
}
