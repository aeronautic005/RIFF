"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { AppShell } from "@/components/layout/app-shell"
import { getSetlists, type FullSetlist } from "@/lib/setlists"
import { SetlistStatusBadge } from "@/components/setlist/setlist-status-badge"
import {
  Calendar,
  User,
  Play,
  AlertTriangle,
  ArrowRight,
  Radio,
  Sun,
  Feather,
  Clock,
  Wifi,
  Smartphone,
  Moon,
  ExternalLink,
} from "lucide-react"

type StageViewMode = "full" | "chords" | "cues"

export default function PerformEntryPage() {
  const [setlists, setSetlists] = useState<FullSetlist[]>([])
  const [loading, setLoading] = useState(true)
  const [todayStr, setTodayStr] = useState("")
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [stageView, setStageView] = useState<StageViewMode>("full")

  useEffect(() => {
    setTodayStr(new Date().toISOString().split("T")[0])
    async function load() {
      const data = await getSetlists()
      setSetlists(data)
      setLoading(false)
    }
    load()
  }, [])

  // Upcoming services only (today or future), sorted nearest first
  const upcomingSetlists = useMemo(() => {
    if (!todayStr) return []
    return setlists
      .filter((s) => s.service_date >= todayStr)
      .sort((a, b) => a.service_date.localeCompare(b.service_date))
  }, [setlists, todayStr])

  // Prefer nearest upcoming published service; fallback to latest setlist if none are scheduled ahead
  const defaultFeatured = useMemo(() => {
    if (upcomingSetlists.length > 0) {
      return upcomingSetlists.find((s) => s.status === "published") || upcomingSetlists[0]
    }
    const sortedLatest = [...setlists].sort((a, b) =>
      b.service_date.localeCompare(a.service_date)
    )
    return sortedLatest.find((s) => s.status === "published") || sortedLatest[0] || null
  }, [upcomingSetlists, setlists])

  const activeSetlist = useMemo(() => {
    if (selectedId) {
      return upcomingSetlists.find((s) => s.id === selectedId) || defaultFeatured
    }
    return defaultFeatured
  }, [upcomingSetlists, selectedId, defaultFeatured])

  const activeDateObj = activeSetlist
    ? new Date(activeSetlist.service_date + "T00:00:00")
    : null
  const activeMonth = activeDateObj
    ? activeDateObj.toLocaleDateString("en-US", { month: "short" }).toUpperCase()
    : ""
  const activeDay = activeDateObj
    ? activeDateObj.toLocaleDateString("en-US", { day: "2-digit" })
    : ""
  const activeYear = activeDateObj ? activeDateObj.getFullYear() : ""

  const activeSongs = activeSetlist?.songs || []
  const joyfulCount = activeSongs.filter((s) => s.category === "joyful").length
  const worshipCount = activeSongs.filter((s) => s.category === "worship").length

  return (
    <AppShell>
      <div className="space-y-6 pb-8">
        {/* Editorial Minimal Top Bar (Distinct from the 3 Hero+Bento pages) */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full bg-card px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider text-primary border border-border shadow-2xs">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-600 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-red-600" />
              </span>
              <span>Live Stage Console</span>
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
                Live Stage Mode
              </h1>
              <p className="text-xs sm:text-sm text-muted-foreground max-w-xl mt-1 leading-relaxed">
                Preview the Sunday run-of-show and launch real-time synced cues so the entire band stays locked on every song and section.
              </p>
            </div>
          </div>

          {/* Clean Pre-Stage Readiness Badges + Segmented Stage View Selector */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-card border border-border text-[11px] font-semibold text-foreground">
              <Wifi className="w-3.5 h-3.5 text-primary" />
              <span>Realtime Band Sync</span>
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-card border border-border text-[11px] font-semibold text-foreground">
              <Smartphone className="w-3.5 h-3.5 text-primary" />
              <span>Screen Wake Lock</span>
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-card border border-border text-[11px] font-semibold text-foreground">
              <Moon className="w-3.5 h-3.5 text-primary" />
              <span>Stage Dark Mode</span>
            </span>

            {/* Compact Segmented Role/View Selector */}
            <div
              role="group"
              aria-label="Stage launch layout mode"
              className="inline-flex items-center rounded-full border border-border bg-card p-0.5 text-[11px]"
            >
              {(
                [
                  { id: "full", label: "Full Band" },
                  { id: "chords", label: "Chord Chart" },
                  { id: "cues", label: "Drums / Cue View" },
                ] as const
              ).map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setStageView(mode.id)}
                  className={`px-3 py-1 rounded-full font-semibold transition cursor-pointer ${
                    stageView === mode.id
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {mode.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Centerpiece: Split Stage Cue Console (Dark Stage Deck + White Run-of-Show) */}
        {loading ? (
          <div className="h-[400px] rounded-3xl border border-border bg-card animate-pulse" />
        ) : activeSetlist ? (
          <div className="rounded-3xl border border-border bg-card overflow-hidden shadow-sm grid grid-cols-1 lg:grid-cols-[0.95fr_1.25fr]">
            {/* LEFT PANEL: Deep Stage Launch Deck */}
            <div className="relative overflow-hidden bg-[#0F254A] text-white p-6 sm:p-8 flex flex-col justify-between gap-7">
              <div className="relative space-y-6">
                {/* Top Eyebrow */}
                <div className="flex items-center">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-semibold text-blue-100">
                    <Radio className="w-3 h-3" />
                    <span>
                      {activeSetlist.id === defaultFeatured?.id
                        ? "Up Next · On Deck"
                        : "Selected Service"}
                    </span>
                  </span>
                </div>

                {/* Sculptural Date Block + Title */}
                <div className="flex items-center gap-4">
                  <div className="h-16 w-16 rounded-2xl bg-white text-[#0F254A] flex flex-col items-center justify-center shrink-0 leading-none shadow-sm">
                    <span className="text-[10px] font-extrabold tracking-widest opacity-65">
                      {activeMonth}
                    </span>
                    <span className="text-2xl font-black mt-0.5">{activeDay}</span>
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-blue-200/75">
                      Sunday Worship · {activeYear}
                    </div>
                    <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white truncate">
                      {activeDateObj?.toLocaleDateString("en-US", {
                        weekday: "long",
                        month: "long",
                        day: "numeric",
                      })}
                    </h2>
                    <div className="inline-flex items-center gap-1.5 text-xs text-blue-100/80 mt-1">
                      <Clock className="w-3.5 h-3.5 text-blue-200/70" />
                      <span>Rehearsal 9:00 AM · Live 1:30 PM</span>
                    </div>
                  </div>
                </div>

                {/* Stage Crew Mini-Grid */}
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-2xl bg-white/8 border border-white/12 px-4 py-3">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-blue-200/70">
                      Song Leader
                    </div>
                    <div className="text-sm font-bold text-white mt-0.5 truncate">
                      {activeSetlist.song_leader_name || "TBA"}
                    </div>
                  </div>
                  <div className="rounded-2xl bg-white/8 border border-white/12 px-4 py-3">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-blue-200/70">
                      Drums Rotation
                    </div>
                    <div className="text-sm font-bold text-white mt-0.5 truncate">
                      {activeSetlist.drummer_name || "TBA"}
                    </div>
                  </div>
                  {activeSetlist.backup_singer_name && (
                    <div className="col-span-2 rounded-2xl bg-white/8 border border-white/12 px-4 py-2.5 flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-blue-200/70">
                        Backup Vocals
                      </span>
                      <span className="text-xs font-bold text-white truncate">
                        {activeSetlist.backup_singer_name}
                      </span>
                    </div>
                  )}
                </div>

                {/* Draft Warning if not published */}
                {activeSetlist.status !== "published" && (
                  <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-amber-500/15 border border-amber-400/25 text-xs text-amber-100 leading-relaxed">
                    <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                    <span>
                      This setlist is still a draft. Publish it first so arrangements stay locked on stage.
                    </span>
                  </div>
                )}
              </div>

              {/* Stage Launch Actions */}
              <div className="relative space-y-2.5 pt-2">
                <Link
                  href={
                    stageView === "full"
                      ? `/perform/${activeSetlist.id}`
                      : `/perform/${activeSetlist.id}?view=${stageView}`
                  }
                  className="group w-full inline-flex items-center justify-center gap-2.5 h-12 px-6 rounded-full bg-red-600 hover:bg-red-500 text-white text-sm font-extrabold shadow-lg shadow-red-950/30 transition"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Go Live on Stage</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                </Link>

                <Link
                  href={`/setlists/${activeSetlist.id}`}
                  className="w-full inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-full bg-white/10 hover:bg-white/16 border border-white/15 text-xs font-semibold text-blue-50 transition"
                >
                  <span>Review Full Setlist &amp; Notes</span>
                  <ExternalLink className="w-3.5 h-3.5 opacity-80" />
                </Link>
              </div>
            </div>

            {/* RIGHT PANEL: Clean White Live Run-of-Show */}
            <div className="p-6 sm:p-8 flex flex-col justify-between gap-5 bg-card">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2 flex-wrap border-b border-border/70 pb-4">
                  <div>
                    <h3 className="text-base font-extrabold tracking-tight text-foreground">
                      Stage Run-of-Show
                    </h3>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {activeSongs.length} {activeSongs.length === 1 ? "song" : "songs"} queued in service order
                    </p>
                  </div>
                  <div className="inline-flex items-center gap-2 text-[11px] font-bold text-muted-foreground">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-secondary text-foreground">
                      <Sun className="w-3 h-3 text-primary" />
                      <span>{joyfulCount} Joyful</span>
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-secondary text-foreground">
                      <Feather className="w-3 h-3 text-primary" />
                      <span>{worshipCount} Worship</span>
                    </span>
                  </div>
                </div>

                {/* Connected Vertical Cue Track */}
                {activeSongs.length === 0 ? (
                  <div className="py-10 text-center text-xs text-muted-foreground border border-dashed border-border rounded-2xl">
                    No songs added to this service yet.
                  </div>
                ) : (
                  <div className="relative space-y-2.5">
                    {activeSongs.map((song, idx) => {
                      const isJoyful = song.category === "joyful"
                      const structure = song.custom_structure || song.default_structure || []
                      const sectionPreview =
                        structure.length > 0
                          ? structure
                              .slice(0, 5)
                              .map((sec) => sec.name)
                              .join(" → ") + (structure.length > 5 ? " → …" : "")
                          : null

                      return (
                        <Link
                          key={song.id || idx}
                          href={`/perform/${activeSetlist.id}`}
                          className="group flex items-center justify-between gap-3 p-3.5 rounded-2xl border border-border/80 bg-secondary/20 hover:bg-secondary/50 hover:border-primary/35 transition"
                        >
                          <div className="flex items-center gap-3.5 min-w-0">
                            <span className="h-9 w-9 rounded-xl bg-primary text-primary-foreground text-xs font-extrabold flex items-center justify-center shrink-0 shadow-2xs">
                              {String(idx + 1).padStart(2, "0")}
                            </span>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-sm text-foreground truncate group-hover:text-primary transition-colors">
                                  {song.title}
                                </span>
                                <span className="hidden sm:inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-muted-foreground shrink-0">
                                  {isJoyful ? (
                                    <Sun className="w-2.5 h-2.5" />
                                  ) : (
                                    <Feather className="w-2.5 h-2.5" />
                                  )}
                                  <span>{isJoyful ? "Joyful" : "Worship"}</span>
                                </span>
                              </div>
                              <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                                {sectionPreview || song.artist}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {song.bpm && (
                              <span className="hidden sm:inline-flex items-center px-2.5 py-1 rounded-full bg-card border border-border text-[11px] font-semibold text-muted-foreground">
                                {song.bpm} BPM
                              </span>
                            )}
                            <span className="inline-flex items-center justify-center min-w-[54px] px-3 py-1 rounded-full bg-primary text-primary-foreground text-xs font-extrabold shadow-2xs">
                              Key {song.assigned_key}
                            </span>
                          </div>
                        </Link>
                      )
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="text-center py-14 rounded-3xl border border-dashed border-border bg-card text-sm text-muted-foreground space-y-2">
            <p className="font-bold text-foreground">No service setlists available</p>
            <p className="text-xs">
              Create a Sunday lineup first before launching Live Stage Mode.
            </p>
            <Link
              href="/setlists/builder"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-primary text-primary-foreground text-xs font-bold mt-2"
            >
              Build Setlist
            </Link>
          </div>
        )}

        {/* Bottom Section: Upcoming Service Switcher (only shown when multiple future services exist) */}
        {upcomingSetlists.length > 1 && (
          <div className="space-y-3 pt-1">
            <div className="flex items-center justify-between gap-2 px-1">
              <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                <Calendar className="h-3.5 w-3.5 text-primary" />
                <span>Upcoming Services</span>
              </h3>
              <span className="text-[11px] text-muted-foreground">
                Click any upcoming Sunday to preview in the console above
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {upcomingSetlists.map((s) => {
                const isSelected = activeSetlist?.id === s.id
                const dObj = new Date(s.service_date + "T00:00:00")
                const m = dObj.toLocaleDateString("en-US", { month: "short" }).toUpperCase()
                const d = dObj.toLocaleDateString("en-US", { day: "2-digit" })

                return (
                  <div
                    key={s.id}
                    onClick={() => setSelectedId(s.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault()
                        setSelectedId(s.id)
                      }
                    }}
                    className={`text-left rounded-3xl border p-4 transition cursor-pointer flex items-center justify-between gap-3 shadow-xs ${
                      isSelected
                        ? "border-primary bg-card ring-2 ring-primary/10"
                        : "border-border bg-card hover:border-primary/40"
                    }`}
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div
                        className={`h-12 w-12 rounded-2xl flex flex-col items-center justify-center shrink-0 leading-none ${
                          isSelected
                            ? "bg-primary text-primary-foreground"
                            : "bg-secondary text-foreground"
                        }`}
                      >
                        <span className="text-[9px] font-bold tracking-wider opacity-75">
                          {m}
                        </span>
                        <span className="text-base font-extrabold mt-0.5">{d}</span>
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-bold text-foreground truncate">
                            {dObj.toLocaleDateString("en-US", {
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                            })}
                          </span>
                          <SetlistStatusBadge status={s.status} />
                        </div>
                        <p className="text-xs text-muted-foreground truncate mt-0.5 flex items-center gap-1.5">
                          <User className="w-3 h-3 shrink-0" />
                          <span>
                            <strong className="text-foreground font-semibold">
                              {s.song_leader_name || "TBA"}
                            </strong>{" "}
                            · {s.songs?.length || 0} songs
                          </span>
                        </p>
                      </div>
                    </div>

                    <Link
                      href={`/perform/${s.id}`}
                      onClick={(e) => e.stopPropagation()}
                      aria-label={`Launch Live Stage for ${s.service_date}`}
                      className="h-9 w-9 rounded-full border border-border bg-secondary/50 hover:bg-primary hover:text-primary-foreground hover:border-primary text-foreground flex items-center justify-center shrink-0 transition"
                    >
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </div>
    </AppShell>
  )
}
