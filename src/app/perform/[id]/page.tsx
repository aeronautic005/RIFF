"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useParams, useSearchParams } from "next/navigation"
import Link from "next/link"
import { getSetlistById, type FullSetlist } from "@/lib/setlists"
import {
  buildLiveSongs,
  startPerformanceSession,
  endPerformanceSession,
  type PerformanceSessionLog,
} from "@/lib/perform"
import { useLiveSync } from "@/hooks/use-live-sync"
import { LiveSongView } from "@/components/perform/live-song-view"
import { SectionAdvanceControls } from "@/components/perform/section-advance-controls"
import { SongNavigator } from "@/components/perform/song-navigator"
import { LiveChordModal } from "@/components/perform/live-chord-modal"
import { ScreenWakeControls } from "@/components/perform/screen-wake-controls"
import {
  ArrowLeft,
  Loader2,
  Wifi,
  WifiOff,
  Crown,
  Eye,
  FileCode,
  Timer,
  CheckCircle2,
  Moon,
  Sun,
  Type,
  ListMusic,
} from "lucide-react"

export default function LivePerformancePage() {
  const params = useParams()
  const searchParams = useSearchParams()
  const setlistId = params.id as string
  const initialView = searchParams.get("view")

  const [setlist, setSetlist] = useState<FullSetlist | null>(null)
  const [loading, setLoading] = useState(true)
  const [songIndex, setSongIndex] = useState(0)
  const [sectionIndex, setSectionIndex] = useState(0)
  const [isController, setIsController] = useState(false)
  const [lastSyncFrom, setLastSyncFrom] = useState<string | null>(null)
  const [isStageDark, setIsStageDark] = useState(true) // Defaults to pure dark for live stage
  const [isLargeFont, setIsLargeFont] = useState(initialView === "cues")
  const [showChordsModal, setShowChordsModal] = useState(initialView === "chords")
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  const [completedSession, setCompletedSession] = useState<PerformanceSessionLog | null>(null)
  const syncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    async function load() {
      const data = await getSetlistById(setlistId)
      setSetlist(data)
      setLoading(false)

      if (data) {
        const sess = startPerformanceSession({
          setlistId: data.id,
          serviceDate: data.service_date,
          songsCount: data.songs?.length || 0,
          leaderName: data.song_leader_name,
          drummerName: data.drummer_name,
        })
        setSessionId(sess.id)
      }
    }
    if (setlistId) load()
  }, [setlistId])

  // Session elapsed timer ticker
  useEffect(() => {
    if (completedSession) return
    const interval = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1)
    }, 1000)
    return () => clearInterval(interval)
  }, [completedSession])

  const handleEndSession = () => {
    if (sessionId) {
      const ended = endPerformanceSession(sessionId)
      if (ended) {
        setCompletedSession(ended)
      }
    }
  }

  const songs = useMemo(() => (setlist ? buildLiveSongs(setlist) : []), [setlist])
  const currentSong = songs[songIndex]
  const sectionCount = currentSong?.structure.length || 0

  // Realtime live sync across band members
  const handleRemoteSync = useCallback(
    (state: { song_index: number; section_index: number; leader_name?: string }) => {
      // If we are following, automatically jump to the leader's position with bounds safety
      if (!isController) {
        if (
          state.song_index !== undefined &&
          state.song_index >= 0 &&
          state.song_index < songs.length &&
          state.song_index !== songIndex
        ) {
          setSongIndex(state.song_index)
        }
        if (state.section_index !== undefined && state.section_index >= 0) {
          setSectionIndex(state.section_index)
        }
        if (state.leader_name) {
          setLastSyncFrom(state.leader_name)
          if (syncTimerRef.current) clearTimeout(syncTimerRef.current)
          syncTimerRef.current = setTimeout(() => setLastSyncFrom(null), 3000)
        }
      }
    },
    [isController, songIndex, songs.length]
  )

  const { connectionStatus, isConnected, sendPosition } = useLiveSync({
    setlistId,
    enabled: !!setlistId,
    isController,
    onRemoteSync: handleRemoteSync,
  })

  const goToSection = useCallback(
    (index: number) => {
      if (index < 0 || index >= sectionCount) return
      setSectionIndex(index)
      if (isController) {
        sendPosition(songIndex, index, setlist?.song_leader_name)
      }
    },
    [sectionCount, isController, sendPosition, songIndex, setlist?.song_leader_name]
  )

  const nextSection = useCallback(() => goToSection(sectionIndex + 1), [goToSection, sectionIndex])
  const prevSection = useCallback(() => goToSection(sectionIndex - 1), [goToSection, sectionIndex])

  const goToSong = useCallback(
    (index: number) => {
      if (index < 0 || index >= songs.length) return
      setSongIndex(index)
      setSectionIndex(0)
      if (isController) {
        sendPosition(index, 0, setlist?.song_leader_name)
      }
    },
    [songs.length, isController, sendPosition, setlist?.song_leader_name]
  )

  // Keyboard / foot-pedal support (Bluetooth page turners)
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      if (e.key === "c" || e.key === "C") {
        e.preventDefault()
        setShowChordsModal((prev) => !prev)
        return
      }
      if (e.key === "Escape") {
        setShowChordsModal(false)
        setCompletedSession(null)
        return
      }
      if (e.shiftKey && e.key === "ArrowRight") {
        e.preventDefault()
        goToSong(songIndex + 1)
      } else if (e.shiftKey && e.key === "ArrowLeft") {
        e.preventDefault()
        goToSong(songIndex - 1)
      } else if (e.key === "]" || e.key === "n") {
        e.preventDefault()
        goToSong(songIndex + 1)
      } else if (e.key === "[" || e.key === "p") {
        e.preventDefault()
        goToSong(songIndex - 1)
      } else if (e.key === " " || e.key === "ArrowRight" || e.key === "PageDown") {
        e.preventDefault()
        nextSection()
      } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
        e.preventDefault()
        prevSection()
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [nextSection, prevSection, goToSong, songIndex])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  if (!setlist || !currentSong) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 text-sm">
        <p className="font-semibold">Setlist not found or has no songs.</p>
        <Link href="/perform" className="text-primary hover:underline">
          Back to Performance Mode
        </Link>
      </div>
    )
  }

  return (
    <div
      className={`min-h-screen flex flex-col transition-colors duration-200 ${
        isStageDark
          ? "dark bg-[#071124] text-slate-100"
          : "bg-[#EDF0F4] text-foreground"
      } ${isLargeFont ? "text-lg" : "text-base"}`}
    >
      {/* Clean, Calm Top Stage Bar */}
      <header
        className={`sticky top-0 z-30 border-b backdrop-blur-md ${
          isStageDark
            ? "bg-[#0A162E]/90 border-white/10"
            : "bg-card/95 border-border/80"
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          {/* Left: Exit + LIVE Badge + Timer */}
          <div className="flex items-center gap-2.5 min-w-0">
            <Link
              href="/perform"
              className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-full border text-xs font-semibold transition-colors shrink-0 ${
                isStageDark
                  ? "border-white/12 bg-white/[0.05] text-slate-200 hover:bg-white/10"
                  : "border-border bg-background text-foreground hover:bg-secondary"
              }`}
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Exit</span>
            </Link>

            <div className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full bg-[#DC2626] text-white text-[10px] font-bold tracking-wider shrink-0">
              <span className="relative flex h-1.5 w-1.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75" />
                <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-white" />
              </span>
              <span>LIVE</span>
            </div>

            <div
              className={`hidden sm:inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full border text-[11px] font-mono font-bold tabular-nums shrink-0 ${
                isStageDark
                  ? "border-white/10 bg-white/[0.04] text-slate-300"
                  : "border-border bg-background text-[#0F254A]"
              }`}
            >
              <Timer className="w-3 h-3 opacity-70" />
              <span>
                {Math.floor(elapsedSeconds / 60)}:
                {elapsedSeconds % 60 < 10 ? "0" : ""}
                {elapsedSeconds % 60}
              </span>
            </div>
          </div>

          {/* Right: Neatly Grouped Low-Glare Stage Controls */}
          <div className="flex items-center gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {/* Sync Status + Leader/Follower Toggle */}
            <div
              className={`hidden md:inline-flex items-center gap-1.5 h-8 px-2.5 rounded-full border text-[11px] font-semibold shrink-0 ${
                isConnected
                  ? "bg-emerald-500/12 text-emerald-400 border-emerald-500/25"
                  : isStageDark
                  ? "bg-white/[0.04] text-slate-400 border-white/10"
                  : "bg-background text-muted-foreground border-border"
              }`}
              title={
                isConnected
                  ? "Realtime band sync connected"
                  : "Running locally (no live Supabase channel)"
              }
            >
              {isConnected ? (
                <>
                  <Wifi className="w-3 h-3" />
                  <span>Synced</span>
                </>
              ) : (
                <>
                  <WifiOff className="w-3 h-3" />
                  <span>Local</span>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => setIsController(!isController)}
              className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-xs font-semibold border transition cursor-pointer shrink-0 ${
                isController
                  ? "bg-amber-400/15 border-amber-400/35 text-amber-300"
                  : isStageDark
                  ? "bg-white/[0.05] border-white/12 text-slate-200 hover:bg-white/10"
                  : "bg-background border-border text-foreground hover:bg-secondary"
              }`}
              title={
                isController
                  ? "Broadcasting section changes to the band"
                  : "Following song leader (click to take control)"
              }
            >
              {isController ? (
                <>
                  <Crown className="w-3.5 h-3.5 text-amber-400" />
                  <span>Leading</span>
                </>
              ) : (
                <>
                  <Eye className="w-3.5 h-3.5 opacity-70" />
                  <span className="hidden sm:inline">Following</span>
                </>
              )}
            </button>

            {/* Quick Chords Sheet */}
            <button
              type="button"
              onClick={() => setShowChordsModal(true)}
              className={`inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full text-xs font-bold transition cursor-pointer shrink-0 ${
                isStageDark
                  ? "bg-white text-[#071124] hover:bg-blue-50"
                  : "bg-[#0F254A] text-white hover:opacity-90"
              }`}
              title="Open chord sheet (press 'C')"
            >
              <FileCode className="w-3.5 h-3.5" />
              <span>Chords</span>
            </button>

            {/* Compact Dark/Light + Large Text Group */}
            <div
              className={`inline-flex items-center rounded-full border p-0.5 shrink-0 ${
                isStageDark
                  ? "border-white/12 bg-white/[0.04]"
                  : "border-border bg-background"
              }`}
            >
              <button
                type="button"
                onClick={() => setIsStageDark(!isStageDark)}
                title={isStageDark ? "Switch to Daylight Stage" : "Switch to Dark Stage"}
                aria-label="Toggle stage theme"
                className={`h-7 w-7 rounded-full inline-flex items-center justify-center transition cursor-pointer ${
                  isStageDark
                    ? "text-slate-200 hover:bg-white/10"
                    : "text-[#0F254A] hover:bg-secondary"
                }`}
              >
                {isStageDark ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => setIsLargeFont(!isLargeFont)}
                title="Toggle large stage typography"
                aria-label="Toggle large text"
                className={`h-7 px-2 rounded-full inline-flex items-center gap-1 text-[11px] font-bold transition cursor-pointer ${
                  isLargeFont
                    ? isStageDark
                      ? "bg-white text-[#071124]"
                      : "bg-[#0F254A] text-white"
                    : isStageDark
                    ? "text-slate-300 hover:bg-white/10"
                    : "text-muted-foreground hover:bg-secondary"
                }`}
              >
                <Type className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="hidden md:flex items-center shrink-0">
              <ScreenWakeControls />
            </div>

            {/* Subtle Finish Service Button */}
            <button
              type="button"
              onClick={handleEndSession}
              className={`inline-flex items-center h-8 px-3.5 rounded-full text-xs font-bold border transition cursor-pointer shrink-0 ${
                isStageDark
                  ? "border-red-500/40 bg-red-500/15 text-red-200 hover:bg-[#DC2626] hover:text-white hover:border-[#DC2626]"
                  : "border-red-200 bg-red-50 text-red-700 hover:bg-[#DC2626] hover:text-white hover:border-[#DC2626]"
              }`}
              title="Log service completion and view recap"
            >
              Finish
            </button>
          </div>
        </div>
      </header>

      {/* Sync Flash Notice */}
      {lastSyncFrom && !isController && (
        <div
          className={`border-b px-4 py-1.5 text-center text-xs font-semibold animate-in fade-in duration-150 ${
            isStageDark
              ? "bg-white/10 border-white/10 text-white"
              : "bg-[#EFF4FA] border-border text-[#0F254A]"
          }`}
        >
          Position updated by {lastSyncFrom}
        </div>
      )}

      {/* Main 2-Column Widescreen Stage Console */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Primary Stage Cue Column (9 cols) */}
          <div className="lg:col-span-9 space-y-5">
            <LiveSongView
              song={currentSong}
              songIndex={songIndex}
              totalSongs={songs.length}
              activeSectionIndex={sectionIndex}
              onSectionClick={goToSection}
              isLargeFont={isLargeFont}
              isStageDark={isStageDark}
            />

            <SectionAdvanceControls
              sections={currentSong.structure}
              activeIndex={sectionIndex}
              onPrev={prevSection}
              onNext={nextSection}
              isLargeFont={isLargeFont}
              isStageDark={isStageDark}
            />

            <div className="lg:hidden">
              <SongNavigator
                songs={songs}
                currentIndex={songIndex}
                onSelectSong={goToSong}
                isStageDark={isStageDark}
              />
            </div>
          </div>

          {/* Right Sticky Run-of-Show Queue Rail (Desktop, 3 cols) */}
          <aside className="hidden lg:flex lg:col-span-3 flex-col gap-4 sticky top-20">
            <div
              className={`rounded-3xl border p-4 space-y-3 ${
                isStageDark
                  ? "bg-[#0D1B35]/90 border-white/10"
                  : "bg-card border-border/80 shadow-[0_2px_10px_rgba(15,37,74,0.03)]"
              }`}
            >
              <div className="flex items-center justify-between px-1">
                <div className="flex items-center gap-2">
                  <ListMusic
                    className={`w-4 h-4 ${isStageDark ? "text-blue-200" : "text-[#0F254A]"}`}
                  />
                  <span
                    className={`text-xs font-bold uppercase tracking-[0.14em] ${
                      isStageDark ? "text-slate-300" : "text-[#0F254A]"
                    }`}
                  >
                    Run of Show
                  </span>
                </div>
                <span
                  className={`text-[11px] font-mono font-bold tabular-nums ${
                    isStageDark ? "text-slate-400" : "text-muted-foreground"
                  }`}
                >
                  {songIndex + 1}/{songs.length}
                </span>
              </div>

              <div className="space-y-1.5">
                {songs.map((s, idx) => {
                  const isCurrent = idx === songIndex
                  return (
                    <button
                      key={s.id || idx}
                      type="button"
                      onClick={() => goToSong(idx)}
                      className={`w-full flex items-center justify-between gap-2.5 p-3 rounded-2xl border text-left transition cursor-pointer ${
                        isCurrent
                          ? isStageDark
                            ? "bg-white text-[#071124] border-white shadow-sm"
                            : "bg-[#0F254A] text-white border-[#0F254A] shadow-sm"
                          : isStageDark
                          ? "bg-white/[0.03] border-white/8 text-slate-200 hover:bg-white/[0.08]"
                          : "bg-background/70 border-border/70 text-foreground hover:bg-secondary/60"
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="text-[10px] font-mono font-bold opacity-60 shrink-0">
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs font-bold truncate">{s.title}</div>
                          <div className="text-[10px] opacity-65 truncate">
                            {s.artist}
                            {s.bpm ? ` · ${s.bpm} BPM` : ""}
                          </div>
                        </div>
                      </div>

                      <span
                        className={`font-mono font-bold text-[11px] px-2 py-0.5 rounded-lg shrink-0 ${
                          isCurrent
                            ? isStageDark
                              ? "bg-[#071124] text-white"
                              : "bg-white/20 text-white"
                            : isStageDark
                            ? "bg-white/10 text-white"
                            : "bg-[#0F254A] text-white"
                        }`}
                      >
                        {s.assigned_key}
                      </span>
                    </button>
                  )
                })}
              </div>

              {/* Compact Keyboard Shortcuts Reference */}
              <div
                className={`pt-3 border-t space-y-1.5 text-[10px] ${
                  isStageDark
                    ? "border-white/10 text-slate-400"
                    : "border-border/70 text-muted-foreground"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span>Next / Prev Section</span>
                  <span className="font-mono font-semibold">Space · ← →</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Toggle Chords</span>
                  <span className="font-mono font-semibold">C</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Prev / Next Song</span>
                  <span className="font-mono font-semibold">[ · ]</span>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </main>

      {/* Live Chord Sheet Quick View Modal */}
      <LiveChordModal
        isOpen={showChordsModal}
        onClose={() => setShowChordsModal(false)}
        songId={currentSong.song_id}
        songTitle={currentSong.title}
        assignedKey={currentSong.assigned_key}
        originalKey={currentSong.original_key}
      />

      {/* Performance Session Completion Recap Modal */}
      {completedSession && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-card border border-border rounded-2xl max-w-md w-full p-6 text-card-foreground shadow-2xl space-y-5 animate-in zoom-in-95 duration-200">
            <div className="text-center space-y-2">
              <div className="w-12 h-12 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h2 className="text-xl font-bold tracking-tight">Service Completed!</h2>
              <p className="text-xs text-muted-foreground">
                Great worship session. Performance duration and log have been recorded.
              </p>
            </div>

            <div className="bg-secondary/40 border border-border/50 rounded-xl p-4 divide-y divide-border/40 text-sm space-y-2.5">
              <div className="flex justify-between items-center pt-1">
                <span className="text-xs text-muted-foreground">Setlist / Service Date</span>
                <span className="font-semibold">{completedSession.service_date}</span>
              </div>
              <div className="flex justify-between items-center pt-2.5">
                <span className="text-xs text-muted-foreground">Song Leader</span>
                <span className="font-semibold">{completedSession.leader_name || "Unassigned"}</span>
              </div>
              <div className="flex justify-between items-center pt-2.5">
                <span className="text-xs text-muted-foreground">Songs Performed</span>
                <span className="font-semibold">{completedSession.songs_played_count} songs</span>
              </div>
              <div className="flex justify-between items-center pt-2.5">
                <span className="text-xs text-muted-foreground">Total Duration</span>
                <span className="font-mono font-bold text-primary">
                  {Math.floor((completedSession.total_duration_seconds || 0) / 60)}m{" "}
                  {(completedSession.total_duration_seconds || 0) % 60}s
                </span>
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setCompletedSession(null)}
                className="flex-1 px-4 py-2.5 rounded-xl border border-border text-xs font-semibold hover:bg-secondary transition"
              >
                Back to Stage
              </button>
              <Link
                href="/perform"
                className="flex-1 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold text-center hover:opacity-90 transition flex items-center justify-center gap-1.5"
              >
                <span>Exit Mode</span>
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
