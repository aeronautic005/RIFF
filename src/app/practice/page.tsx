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
} from "lucide-react"

// Active logged-in member (defaults to Aeron — Drums until Auth login is enabled)
const CURRENT_USER_ID = "aeron-id"

export default function IndividualPracticeHubPage() {
  const [setlist, setSetlist] = useState<FullSetlist | null>(null)
  const [loading, setLoading] = useState(true)
  const [viewingMemberId, setViewingMemberId] = useState<string>(CURRENT_USER_ID)
  const [statuses, setStatuses] = useState<PracticeStatusRecord[]>([])
  const [categoryTab, setCategoryTab] = useState<"all" | "joyful" | "worship">("all")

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

  const visibleSongs = useMemo(() => {
    if (categoryTab === "all") return songs
    return songs.filter((s) => s.category === categoryTab)
  }, [songs, categoryTab])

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

  // SVG Radial Donut Ring geometry
  const ringRadius = 52
  const ringCircumference = 2 * Math.PI * ringRadius
  const ringOffset = ringCircumference * (1 - readinessBreakdown.percent / 100)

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
      <div className="max-w-6xl mx-auto space-y-5 pb-8">
        {/* Clean Editorial Title */}
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground">
            <span className="h-2 w-2 rounded-full bg-primary" />
            <span>
              {isViewingSelf
                ? `Sunday Rehearsal Prep${setlist ? ` · ${setlist.service_date}` : ""}`
                : `Teammate Progress · ${viewedMember.role}`}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
            {isViewingSelf ? "Practice Hub" : `${viewedMember.name}'s Progress`}
          </h1>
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
              onClick={() => setViewingMemberId(currentUser.id)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-primary text-primary-foreground text-xs font-semibold hover:opacity-90 transition shrink-0 cursor-pointer self-start sm:self-center"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to My Hub</span>
            </button>
          </div>
        )}

        {/* Unified Single Toolbar Row: Pacing Tabs (Left) + My Role & Team Readiness (Right, aligned!) */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="inline-flex items-center rounded-full border border-border bg-card p-1 text-xs shadow-2xs self-start">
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

          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="inline-flex items-center gap-2 bg-card border border-border px-3.5 h-10 rounded-full shadow-2xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground shrink-0">
                {isViewingSelf ? "My Role" : "Viewing"}
              </span>
              <select
                aria-label="Select team member role"
                value={viewingMemberId}
                onChange={(e) => setViewingMemberId(e.target.value)}
                className="text-xs font-bold bg-transparent text-foreground focus:outline-none cursor-pointer"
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
              className="inline-flex items-center gap-1.5 h-10 px-4 rounded-full border border-border bg-card hover:bg-secondary text-xs font-semibold text-foreground transition shadow-2xs"
            >
              <Users className="w-3.5 h-3.5 text-muted-foreground" />
              <span>Team Readiness</span>
            </Link>
          </div>
        </div>

        {/* 2-Column Rehearsal Studio Workspace (Both columns start flush at the exact same top edge) */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-5 items-start">
          {/* LEFT COLUMN: Active Rehearsal Song Deck */}
          <div className="space-y-4">
            {/* Song Rehearsal Cards */}
            {loading ? (
              <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-40 rounded-3xl border border-border bg-card animate-pulse" />
                ))}
              </div>
            ) : !setlist || visibleSongs.length === 0 ? (
              <div className="p-12 text-center text-xs text-muted-foreground border border-dashed border-border rounded-3xl bg-card space-y-2">
                <CalendarDays className="w-8 h-8 text-muted-foreground mx-auto" />
                <p className="font-bold text-sm text-foreground">No Songs to Display</p>
                <p>Wait for the song leader to publish this week&apos;s lineup or switch categories.</p>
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
                        {/* Song Header + Key/BPM */}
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

                            {/* Key + BPM Stat Pill (Identical heights & clean right alignment) */}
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
                          {/* Quick Practice Tools */}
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

                          {/* Readiness Check-in Control */}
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

          {/* RIGHT STEADY RAIL: Circular Readiness Ring + Reminders + Sunday Duty */}
          <div className="space-y-4">
            {/* Radial Readiness Gauge Card */}
            <div className="rounded-3xl border border-border bg-card p-6 shadow-xs space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-bold text-foreground">
                    {isViewingSelf ? "My Readiness" : `${viewedMember.name}'s Readiness`}
                  </h2>
                  <p className="text-[11px] text-muted-foreground">{viewedMember.role}</p>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-secondary border border-border text-[10px] font-bold text-foreground">
                  {readinessBreakdown.ready}/{songs.length} Ready
                </span>
              </div>

              {/* SVG Circular Donut Gauge */}
              <div className="flex flex-col items-center justify-center py-1">
                <div className="relative h-36 w-36 flex items-center justify-center">
                  <svg className="h-36 w-36 -rotate-90" viewBox="0 0 128 128">
                    <circle
                      cx="64"
                      cy="64"
                      r={ringRadius}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="10"
                      className="text-secondary"
                    />
                    <circle
                      cx="64"
                      cy="64"
                      r={ringRadius}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="10"
                      strokeLinecap="round"
                      strokeDasharray={ringCircumference}
                      strokeDashoffset={ringOffset}
                      className={`transition-all duration-700 ${
                        readinessBreakdown.percent === 100 ? "text-emerald-600" : "text-primary"
                      }`}
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="text-3xl font-extrabold tracking-tight text-foreground leading-none">
                      {readinessBreakdown.percent}%
                    </span>
                    <span className="text-[11px] font-semibold text-muted-foreground mt-1">
                      Prepared
                    </span>
                  </div>
                </div>
              </div>

              {/* 3-State Mini Counter Strip (Harmonized monochrome numbers + crisp status dots) */}
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="px-2 py-2.5 rounded-2xl bg-secondary/40 border border-border/70 space-y-1">
                  <div className="text-base font-extrabold text-foreground leading-none">
                    {readinessBreakdown.ready}
                  </div>
                  <div className="inline-flex items-center justify-center gap-1 text-[10px] font-semibold text-muted-foreground">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 shrink-0" />
                    <span>Ready</span>
                  </div>
                </div>
                <div className="px-2 py-2.5 rounded-2xl bg-secondary/40 border border-border/70 space-y-1">
                  <div className="text-base font-extrabold text-foreground leading-none">
                    {readinessBreakdown.needsWork}
                  </div>
                  <div className="inline-flex items-center justify-center gap-1 text-[10px] font-semibold text-muted-foreground">
                    <span className="h-1.5 w-1.5 rounded-full bg-amber-500 shrink-0" />
                    <span>Work</span>
                  </div>
                </div>
                <div className="px-2 py-2.5 rounded-2xl bg-secondary/40 border border-border/70 space-y-1">
                  <div className="text-base font-extrabold text-foreground leading-none">
                    {readinessBreakdown.notStarted}
                  </div>
                  <div className="inline-flex items-center justify-center gap-1 text-[10px] font-semibold text-muted-foreground">
                    <span className="h-1.5 w-1.5 rounded-full bg-red-600 shrink-0" />
                    <span>Pending</span>
                  </div>
                </div>
              </div>

              {/* Sunday Call Time Footer */}
              <div className="pt-3.5 border-t border-border/70 flex items-center justify-between text-[11px] text-muted-foreground">
                <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
                  <Clock className="w-3.5 h-3.5 text-muted-foreground" />
                  <span>Rehearsal 9:00 AM</span>
                </span>
                <span>Service 2:30 PM</span>
              </div>
            </div>

            {/* Compact Reminders Widget (only shown for own hub) */}
            {isViewingSelf && (
              <PracticeReminderCard serviceDate={setlist?.service_date} compact />
            )}

            {/* Sunday Duty Roster Strip (balances right column height cleanly) */}
            {setlist && (
              <div className="rounded-3xl border border-border bg-card p-5 shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Sunday Duty
                  </h3>
                  <span className="text-[11px] font-semibold text-foreground">
                    {setlist.service_date}
                  </span>
                </div>
                <div className="space-y-2 text-xs">
                  <div className="flex items-center justify-between px-3.5 py-2 rounded-2xl bg-secondary/40 border border-border/70">
                    <span className="text-muted-foreground font-medium">Lead</span>
                    <span className="font-bold text-foreground">
                      {setlist.song_leader_name || "Unassigned"}
                    </span>
                  </div>
                  {setlist.backup_singer_name && (
                    <div className="flex items-center justify-between px-3.5 py-2 rounded-2xl bg-secondary/40 border border-border/70">
                      <span className="text-muted-foreground font-medium">Backup</span>
                      <span className="font-bold text-foreground">
                        {setlist.backup_singer_name}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center justify-between px-3.5 py-2 rounded-2xl bg-secondary/40 border border-border/70">
                    <span className="text-muted-foreground font-medium">Drums</span>
                    <span className="font-bold text-foreground">
                      {setlist.drummer_name || "Unassigned"}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  )
}
