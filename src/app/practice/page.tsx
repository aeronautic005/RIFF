"use client"

import { useState, useEffect, useMemo } from "react"
import Link from "next/link"
import { AppShell } from "@/components/layout/app-shell"
import { StatBentoCard } from "@/components/layout/stat-bento-card"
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
import { PracticeTempoTrainer } from "@/components/practice/practice-tempo-trainer"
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
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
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
  const [selectedSongId, setSelectedSongId] = useState<string | null>(null)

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

  const activeSong = useMemo(() => {
    if (visibleSongs.length === 0) return null
    if (selectedSongId) {
      const found = visibleSongs.find((s) => s.id === selectedSongId)
      if (found) return found
    }
    return visibleSongs[0]
  }, [visibleSongs, selectedSongId])

  const activeVisibleIdx = activeSong
    ? visibleSongs.findIndex((s) => s.id === activeSong.id)
    : -1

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

  return (
    <AppShell>
      <div className="space-y-5 pb-8">
        {/* Unified Top Header: Deep Navy Hero + Interactive 2x2 Readiness Bento Grid (matches Setlists & Song Library) */}
        <div className="grid grid-cols-1 lg:grid-cols-[1.35fr_1fr] gap-4 items-stretch lg:min-h-[308px]">
          {/* Left: Deep Navy Signature Hero Card */}
          <div className="relative overflow-hidden rounded-3xl bg-[#0F254A] text-white p-6 sm:p-7 flex flex-col justify-between gap-6 shadow-sm">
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

            {/* Integrated Sunday Schedule & Quick Live Stage Strip inside Hero */}
            <Link
              href={setlist ? `/perform/${setlist.id}` : "/setlists"}
              className="group relative px-4 py-3 rounded-2xl bg-white/8 hover:bg-white/12 border border-white/12 transition flex items-center justify-between gap-3"
            >
              <div className="min-w-0 space-y-0.5">
                <div className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-blue-200/75">
                  <Clock className="w-3 h-3 shrink-0" />
                  <span>Sunday Schedule · Live Stage</span>
                </div>
                <div className="text-xs sm:text-sm font-bold text-white truncate">
                  Rehearsal 9:00 AM · Live Service 1:30 PM
                </div>
              </div>
              <span className="h-9 w-9 rounded-full bg-white/15 group-hover:bg-white group-hover:text-[#0F254A] text-white flex items-center justify-center shrink-0 transition">
                <ArrowUpRight className="w-4 h-4" />
              </span>
            </Link>
          </div>

          {/* Right: Unified 2x2 Clickable Readiness Bento Grid */}
          <div className="grid grid-cols-2 gap-3.5">
            <StatBentoCard
              index="01"
              title="All Songs"
              sub={`${joyfulCount} Joyful · ${worshipCount} Worship`}
              value={songs.length}
              ratioPct={songs.length > 0 ? 100 : 0}
              isActive={statusFilter === "all"}
              onClick={() => {
                setStatusFilter("all")
                setCategoryTab("all")
              }}
            />
            <StatBentoCard
              index="02"
              title="Songs Ready"
              sub="Locked for Sunday"
              value={readinessBreakdown.ready}
              ratioPct={
                songs.length > 0
                  ? Math.round((readinessBreakdown.ready / songs.length) * 100)
                  : 0
              }
              isActive={statusFilter === "ready"}
              onClick={() => setStatusFilter(statusFilter === "ready" ? "all" : "ready")}
            />
            <StatBentoCard
              index="03"
              title="Needs Work"
              sub="Practice transitions"
              value={readinessBreakdown.needsWork}
              ratioPct={
                songs.length > 0
                  ? Math.round((readinessBreakdown.needsWork / songs.length) * 100)
                  : 0
              }
              isActive={statusFilter === "needs_work"}
              onClick={() =>
                setStatusFilter(statusFilter === "needs_work" ? "all" : "needs_work")
              }
            />
            <StatBentoCard
              index="04"
              title="Not Started"
              sub="Yet to review"
              value={readinessBreakdown.notStarted}
              ratioPct={
                songs.length > 0
                  ? Math.round((readinessBreakdown.notStarted / songs.length) * 100)
                  : 0
              }
              isActive={statusFilter === "not_started"}
              onClick={() =>
                setStatusFilter(statusFilter === "not_started" ? "all" : "not_started")
              }
            />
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

        {/* Bottom Workspace: Horizontal Rehearsal Queue + Focused Practice Workbench + Liquid Preparedness */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-5 items-start">
          {/* LEFT: Horizontal Song Queue Ribbon + Single Focused Rehearsal Workbench */}
          <div className="space-y-4">
            {loading ? (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="h-20 rounded-2xl border border-border bg-card animate-pulse" />
                  ))}
                </div>
                <div className="h-64 rounded-3xl border border-border bg-card animate-pulse" />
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
              <>
                {/* 1. HORIZONTAL REHEARSAL QUEUE TRACK */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {visibleSongs.map((song) => {
                    const songOrder = songs.findIndex((s) => s.id === song.id) + 1
                    const st = getMemberSongStatus(viewedMember.id, song.song_id)
                    const isSelected = activeSong?.id === song.id
                    const dotColor =
                      st === "ready"
                        ? "bg-emerald-500"
                        : st === "needs_work"
                        ? "bg-amber-400"
                        : "bg-red-500"

                    return (
                      <button
                        key={song.id}
                        type="button"
                        onClick={() => setSelectedSongId(song.id)}
                        className={`group text-left rounded-2xl border p-3.5 transition-all cursor-pointer flex items-center justify-between gap-2.5 shadow-2xs ${
                          isSelected
                            ? "bg-[#0F254A] border-[#0F254A] text-white shadow-sm"
                            : "bg-card border-border text-foreground hover:border-primary/45"
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`h-7 w-7 rounded-xl text-[11px] font-extrabold flex items-center justify-center shrink-0 transition-colors ${
                              isSelected
                                ? "bg-white text-[#0F254A]"
                                : "bg-secondary text-foreground"
                            }`}
                          >
                            {String(songOrder).padStart(2, "0")}
                          </span>
                          <div className="min-w-0">
                            <div className="text-xs font-bold truncate">{song.title}</div>
                            <div
                              className={`text-[10px] font-semibold truncate ${
                                isSelected ? "text-blue-100/75" : "text-muted-foreground"
                              }`}
                            >
                              Key {song.assigned_key}
                              {song.bpm ? ` · ${song.bpm} BPM` : ""}
                            </div>
                          </div>
                        </div>

                        <span
                          title={
                            st === "ready"
                              ? "Ready"
                              : st === "needs_work"
                              ? "Needs Work"
                              : "Not Started"
                          }
                          className={`h-2.5 w-2.5 rounded-full shrink-0 ring-2 ${dotColor} ${
                            isSelected ? "ring-white/25" : "ring-card"
                          }`}
                        />
                      </button>
                    )
                  })}
                </div>

                {/* 2. FOCUSED SONG REHEARSAL WORKBENCH */}
                {activeSong && (() => {
                  const songOrder = songs.findIndex((s) => s.id === activeSong.id) + 1
                  const memberStatus = getMemberSongStatus(viewedMember.id, activeSong.song_id)
                  const isJoyful = activeSong.category === "joyful"
                  const structure = activeSong.custom_structure || activeSong.default_structure
                  const isCustom = !!activeSong.custom_structure
                  const hasPrev = activeVisibleIdx > 0
                  const hasNext =
                    activeVisibleIdx >= 0 && activeVisibleIdx < visibleSongs.length - 1

                  return (
                    <div className="space-y-4">
                    <div className="rounded-3xl border border-border bg-card shadow-xs overflow-hidden flex flex-col">
                      {/* Workbench Header */}
                      <div className="p-6 space-y-5">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="flex items-center gap-3.5 min-w-0">
                            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#0F254A] text-white font-black text-sm shrink-0 shadow-2xs">
                              {String(songOrder).padStart(2, "0")}
                            </span>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <h3 className="font-extrabold text-lg text-foreground truncate">
                                  {activeSong.title}
                                </h3>
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-secondary text-muted-foreground text-[10px] font-bold uppercase tracking-wide">
                                  {isJoyful ? (
                                    <Sun className="w-2.5 h-2.5" />
                                  ) : (
                                    <Feather className="w-2.5 h-2.5" />
                                  )}
                                  <span>{isJoyful ? "Joyful" : "Worship"}</span>
                                </span>
                              </div>
                              <p className="text-xs text-muted-foreground mt-0.5">
                                {activeSong.artist}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0 self-start sm:self-center">
                            {activeSong.bpm && (
                              <span className="inline-flex items-center justify-center h-8 px-3 rounded-full bg-secondary/70 border border-border text-xs font-semibold text-foreground">
                                {activeSong.bpm} BPM
                              </span>
                            )}
                            <span className="inline-flex items-center justify-center h-8 px-3.5 rounded-full bg-primary text-primary-foreground text-xs font-extrabold shadow-2xs min-w-[64px]">
                              Key {activeSong.assigned_key}
                            </span>
                          </div>
                        </div>

                        {/* Arrangement Blueprint */}
                        {structure && structure.length > 0 && (
                          <div className="pt-4 border-t border-border/70 space-y-2.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                                Arrangement Blueprint
                              </span>
                              {isCustom && (
                                <span className="px-2.5 py-0.5 rounded-full bg-secondary text-muted-foreground border border-border text-[10px] font-semibold">
                                  Sunday Flow
                                </span>
                              )}
                            </div>
                            <StructureMap
                              sections={structure}
                              size="sm"
                              bpm={activeSong.bpm}
                            />
                          </div>
                        )}

                        {/* Practice Materials + Prev/Next Song Stepper */}
                        <div className="pt-4 border-t border-border/70 flex flex-wrap items-center justify-between gap-2.5">
                          <div className="flex items-center gap-2">
                            {activeSong.reference_url && (
                              <a
                                href={activeSong.reference_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full border border-border bg-card text-foreground hover:bg-secondary text-xs font-semibold transition"
                              >
                                <Headphones className="w-3.5 h-3.5 text-muted-foreground" />
                                <span>Practice Video</span>
                                <ExternalLink className="w-3 h-3 text-muted-foreground" />
                              </a>
                            )}

                            <Link
                              href={`/songs/${activeSong.song_id}`}
                              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full border border-border bg-card text-xs font-semibold hover:bg-secondary transition text-foreground"
                            >
                              <BookOpen className="w-3.5 h-3.5 text-muted-foreground" />
                              <span>Chord Sheet</span>
                            </Link>
                          </div>

                          {visibleSongs.length > 1 && (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={!hasPrev}
                                onClick={() =>
                                  hasPrev &&
                                  setSelectedSongId(visibleSongs[activeVisibleIdx - 1].id)
                                }
                                aria-label="Previous song"
                                className="h-8 w-8 rounded-full border border-border bg-card hover:bg-secondary text-foreground flex items-center justify-center transition disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                              >
                                <ChevronLeft className="w-4 h-4" />
                              </button>
                              <span className="text-[11px] font-bold text-muted-foreground px-1">
                                {activeVisibleIdx + 1} / {visibleSongs.length}
                              </span>
                              <button
                                type="button"
                                disabled={!hasNext}
                                onClick={() =>
                                  hasNext &&
                                  setSelectedSongId(visibleSongs[activeVisibleIdx + 1].id)
                                }
                                aria-label="Next song"
                                className="h-8 w-8 rounded-full border border-border bg-card hover:bg-secondary text-foreground flex items-center justify-center transition disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                              >
                                <ChevronRight className="w-4 h-4" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Bottom Readiness Check-in Dock */}
                      <div className="px-6 py-4 bg-secondary/25 border-t border-border/70 flex flex-wrap items-center justify-between gap-3">
                        <span className="text-xs font-bold text-muted-foreground">
                          {isViewingSelf
                            ? "My Readiness Check-in"
                            : `${viewedMember.name}'s Status`}
                        </span>

                        {isViewingSelf ? (
                          <PracticeCheckinBadge
                            setlistId={setlist.id}
                            songId={activeSong.song_id}
                            songTitle={activeSong.title}
                            currentStatus={memberStatus}
                            userId={currentUser.id}
                            userName={currentUser.name}
                            instrument={currentUser.role}
                            size="sm"
                            onStatusChange={() => setStatuses(getLocalPracticeStatuses())}
                          />
                        ) : (
                          renderReadOnlyStatusPill(memberStatus)
                        )}
                      </div>
                    </div>

                    {/* 3. INTERACTIVE TEMPO TRAINER & SECTION DRILL DECK (own practice only) */}
                    {isViewingSelf && (
                      <PracticeTempoTrainer
                        songId={activeSong.song_id}
                        songTitle={activeSong.title}
                        baseBpm={activeSong.bpm}
                        sections={structure}
                      />
                    )}
                  </div>
                  )
                })()}
              </>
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
