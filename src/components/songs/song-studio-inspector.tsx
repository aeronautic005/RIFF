"use client"

import { useState, useEffect, useMemo, useRef } from "react"
import Link from "next/link"
import type { Song } from "@/types/database"
import type { SongPlayStat } from "@/lib/analytics"
import {
  ArrowUpRight,
  ExternalLink,
  RotateCcw,
  Sliders,
  Play,
  Square,
  Volume2,
  VolumeX,
} from "lucide-react"

const CHROMATIC_KEYS = ["C", "Db", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"]

function normalizeRootKey(baseKey: string): { root: string; isMinor: boolean; index: number } {
  const cleaned = baseKey.trim()
  const isMinor = cleaned.endsWith("m")
  const rawRoot = isMinor ? cleaned.slice(0, -1) : cleaned
  const alias: Record<string, string> = {
    "C#": "Db",
    "D#": "Eb",
    Gb: "F#",
    "G#": "Ab",
    "A#": "Bb",
  }
  const root = alias[rawRoot] || rawRoot
  const index = CHROMATIC_KEYS.indexOf(root)
  return { root, isMinor, index: index === -1 ? 0 : index }
}

const WAVE_BASE_HEIGHTS = [24, 52, 36, 78, 44, 92, 60, 84, 38, 70, 48, 88, 34, 56]

interface SongStudioInspectorProps {
  song: Song
  playStat?: SongPlayStat | null
}

export function SongStudioInspector({ song, playStat }: SongStudioInspectorProps) {
  const { index: origIndex, isMinor } = useMemo(
    () => normalizeRootKey(song.original_key),
    [song.original_key]
  )

  const [selectedKeyIdx, setSelectedKeyIdx] = useState<number>(origIndex)
  const [isPulsingBpm, setIsPulsingBpm] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const [beatIndex, setBeatIndex] = useState<number>(-1) // 0..3 within a 4/4 bar
  const [beatTick, setBeatTick] = useState<number>(0)
  const [activeSectionIdx, setActiveSectionIdx] = useState<number | null>(null)

  const audioCtxRef = useRef<AudioContext | null>(null)
  const isMutedRef = useRef(isMuted)

  useEffect(() => {
    isMutedRef.current = isMuted
  }, [isMuted])

  useEffect(() => {
    setSelectedKeyIdx(origIndex)
    setIsPulsingBpm(false)
    setBeatIndex(-1)
    setBeatTick(0)
    setActiveSectionIdx(null)
  }, [song.id, origIndex])

  // Cleanup AudioContext on unmount
  useEffect(() => {
    return () => {
      if (audioCtxRef.current && audioCtxRef.current.state !== "closed") {
        audioCtxRef.current.close().catch(() => {})
      }
    }
  }, [])

  // Zero-drift Web Audio API lookahead scheduler (sub-millisecond hardware clock)
  useEffect(() => {
    if (!isPulsingBpm || !song.bpm) {
      setBeatIndex(-1)
      return
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return

    if (!audioCtxRef.current || audioCtxRef.current.state === "closed") {
      audioCtxRef.current = new AudioCtx()
    }
    const ctx = audioCtxRef.current
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {})
    }

    const secondsPerBeat = 60 / song.bpm
    const scheduleAheadTime = 0.1 // 100ms lookahead
    const lookaheadMs = 25

    let nextNoteTime = ctx.currentTime + 0.03
    let currentBeat = 0
    const visualTimeouts: ReturnType<typeof setTimeout>[] = []

    const scheduleClick = (time: number, beatInBar: number) => {
      if (!isMutedRef.current) {
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()

        // Crisp studio click: accented Beat 1 (1280 Hz), steady Beats 2-4 (880 Hz)
        osc.type = "triangle"
        osc.frequency.setValueAtTime(beatInBar === 0 ? 1280 : 880, time)

        gain.gain.setValueAtTime(beatInBar === 0 ? 0.32 : 0.18, time)
        gain.gain.exponentialRampToValueAtTime(0.001, time + 0.045)

        osc.connect(gain)
        gain.connect(ctx.destination)

        osc.start(time)
        osc.stop(time + 0.05)
      }

      // Sync visual pulse precisely to the scheduled hardware audio timestamp
      const delayMs = Math.max(0, (time - ctx.currentTime) * 1000)
      const tid = setTimeout(() => {
        setBeatIndex(beatInBar)
        setBeatTick((t) => t + 1)
      }, delayMs)
      visualTimeouts.push(tid)
    }

    const scheduler = () => {
      while (nextNoteTime < ctx.currentTime + scheduleAheadTime) {
        scheduleClick(nextNoteTime, currentBeat % 4)
        nextNoteTime += secondsPerBeat
        currentBeat += 1
      }
    }

    scheduler()
    const timerId = setInterval(scheduler, lookaheadMs)

    return () => {
      clearInterval(timerId)
      visualTimeouts.forEach(clearTimeout)
      setBeatIndex(-1)
    }
  }, [isPulsingBpm, song.bpm])

  const activeRoot = CHROMATIC_KEYS[selectedKeyIdx]
  const previewKey = activeRoot + (isMinor ? "m" : "")
  const semitoneDiff = useMemo(() => {
    let diff = (selectedKeyIdx - origIndex + 12) % 12
    if (diff > 6) diff -= 12
    return diff
  }, [selectedKeyIdx, origIndex])

  const isJoyful = song.category === "joyful"
  const sections = song.default_structure || []
  const focusedSection =
    activeSectionIdx !== null && sections[activeSectionIdx]
      ? sections[activeSectionIdx]
      : null

  // Radial Dial geometry (viewBox 0 0 184 184, center 92,92)
  const cx = 92
  const cy = 92
  const dialRadius = 72
  const activeAngleRad = ((selectedKeyIdx * 30 - 90) * Math.PI) / 180
  const pointerX = cx + Math.cos(activeAngleRad) * (dialRadius - 22)
  const pointerY = cy + Math.sin(activeAngleRad) * (dialRadius - 22)

  return (
    <div className="rounded-3xl bg-[#0F254A] text-white border border-[#1B3766] shadow-sm overflow-hidden flex flex-col">
      {/* TOP CONSOLE DECK: Interactive 12-Note Radial Chromatic Dial + Telemetry */}
      <div className="p-6 space-y-6">
        <div className="flex flex-col sm:flex-row items-center gap-6">
          {/* SIGNATURE HIGH-TECH INSTRUMENT: 12-Note Interactive Radial Chromatic Dial */}
          <div className="relative h-[184px] w-[184px] shrink-0 select-none">
            <svg viewBox="0 0 184 184" className="h-full w-full">
              {/* Outer precision track ring */}
              <circle
                cx={cx}
                cy={cy}
                r={dialRadius}
                fill="none"
                stroke="rgba(255,255,255,0.10)"
                strokeWidth="1.5"
                strokeDasharray="2 4"
              />
              {/* Inner instrument bezel — pulses brighter on Beat 1 */}
              <circle
                cx={cx}
                cy={cy}
                r="42"
                fill="rgba(255,255,255,0.04)"
                stroke={
                  isPulsingBpm && beatIndex === 0
                    ? "rgba(52,211,153,0.85)"
                    : isPulsingBpm && beatIndex > 0
                    ? "rgba(96,165,250,0.55)"
                    : "rgba(255,255,255,0.14)"
                }
                strokeWidth={isPulsingBpm && beatIndex === 0 ? "2" : "1.5"}
                className="transition-all duration-100"
              />
              {/* Active radial indicator vector */}
              <line
                x1={cx}
                y1={cy}
                x2={pointerX}
                y2={pointerY}
                stroke="rgba(96,165,250,0.75)"
                strokeWidth="2"
                strokeLinecap="round"
              />
              {/* Center hub */}
              <circle cx={cx} cy={cy} r="36" fill="#15315E" stroke="rgba(255,255,255,0.14)" />
            </svg>

            {/* Center Sculpted Key Readout */}
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-[9px] font-bold uppercase tracking-[0.18em] text-blue-200/70 leading-none">
                {semitoneDiff === 0
                  ? "ORIG"
                  : semitoneDiff > 0
                  ? `+${semitoneDiff} ST`
                  : `${semitoneDiff} ST`}
              </span>
              <span className="text-2xl font-black tracking-tight text-white leading-none mt-1">
                {previewKey}
              </span>
            </div>

            {/* 12 Clickable Chromatic Perimeter Nodes */}
            {CHROMATIC_KEYS.map((note, idx) => {
              const rad = ((idx * 30 - 90) * Math.PI) / 180
              const leftPx = cx + Math.cos(rad) * dialRadius
              const topPx = cy + Math.sin(rad) * dialRadius
              const isSelected = idx === selectedKeyIdx
              const isOriginal = idx === origIndex

              return (
                <button
                  key={note}
                  type="button"
                  onClick={() => setSelectedKeyIdx(idx)}
                  style={{ left: `${leftPx}px`, top: `${topPx}px` }}
                  title={`Transpose to ${note}${isMinor ? "m" : ""}`}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 h-6 w-6 rounded-full text-[9px] font-extrabold flex items-center justify-center transition-all duration-150 cursor-pointer ${
                    isSelected
                      ? "bg-white text-[#0F254A] scale-115 shadow-[0_0_12px_rgba(255,255,255,0.45)] z-10"
                      : isOriginal
                      ? "bg-blue-500/30 text-blue-100 border border-blue-300/50 hover:bg-white/25"
                      : "bg-[#15315E] text-blue-200/75 border border-white/12 hover:text-white hover:border-white/35"
                  }`}
                >
                  {note}
                </button>
              )
            })}
          </div>

          {/* Right Telemetry Identity + Drummer-Grade Web Audio Metronome Strip */}
          <div className="flex-1 min-w-0 w-full space-y-4 text-center sm:text-left">
            <div className="space-y-1">
              <div className="flex items-center justify-center sm:justify-between gap-2 flex-wrap">
                <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-blue-300/80">
                  {song.language} · {isJoyful ? "Joyful" : "Worship"}
                </span>
                {semitoneDiff !== 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedKeyIdx(origIndex)}
                    className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/12 hover:bg-white/20 text-[10px] font-bold text-white transition cursor-pointer"
                  >
                    <RotateCcw className="w-2.5 h-2.5" />
                    <span>Reset {song.original_key}</span>
                  </button>
                )}
              </div>

              <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white leading-tight">
                {song.title}
              </h2>
              <p className="text-xs text-blue-200/75 truncate">{song.artist}</p>
            </div>

            {/* Zero-Drift Web Audio Metronome + Waveform Bar */}
            <div
              className={`w-full rounded-2xl border px-3.5 py-3 flex items-center justify-between gap-2.5 transition ${
                isPulsingBpm
                  ? "bg-white/12 border-blue-400/50"
                  : "bg-white/[0.05] border-white/10"
              }`}
            >
              <button
                type="button"
                disabled={!song.bpm}
                onClick={() => setIsPulsingBpm((v) => !v)}
                className="flex items-center gap-2.5 cursor-pointer disabled:opacity-50 min-w-0"
              >
                <span
                  className={`h-8 w-8 rounded-xl flex items-center justify-center shrink-0 transition ${
                    isPulsingBpm
                      ? "bg-white text-[#0F254A]"
                      : "bg-white/10 hover:bg-white/20 text-white"
                  }`}
                >
                  {isPulsingBpm ? (
                    <Square className="w-3 h-3 fill-current" />
                  ) : (
                    <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                  )}
                </span>
                <div className="text-left leading-tight">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-extrabold text-white">
                      {song.bpm ? `${song.bpm} BPM` : "Free Tempo"}
                    </span>
                  </div>
                  {/* 4/4 Beat Indicator Dots */}
                  <div className="flex items-center gap-1 mt-1">
                    {[0, 1, 2, 3].map((b) => {
                      const isActiveBeat = isPulsingBpm && beatIndex === b
                      return (
                        <span
                          key={b}
                          className={`h-1.5 w-1.5 rounded-full transition-all duration-100 ${
                            isActiveBeat
                              ? b === 0
                                ? "bg-emerald-400 scale-125"
                                : "bg-blue-300 scale-125"
                              : "bg-white/20"
                          }`}
                        />
                      )
                    })}
                  </div>
                </div>
              </button>

              {/* 14-Bar Precision Acoustic Waveform */}
              <div className="hidden xs:flex sm:flex items-center gap-[3px] h-7">
                {WAVE_BASE_HEIGHTS.map((baseH, i) => {
                  const activeBoost = isPulsingBpm
                    ? (beatTick + i) % 3 === 0
                      ? 100
                      : Math.max(22, baseH - 18)
                    : Math.round(baseH * 0.55)
                  return (
                    <span
                      key={i}
                      style={{ height: `${Math.round((activeBoost / 100) * 26)}px` }}
                      className={`w-[3px] rounded-full transition-all duration-100 ${
                        isPulsingBpm
                          ? beatIndex === 0 && (beatTick + i) % 3 === 0
                            ? "bg-emerald-300"
                            : (beatTick + i) % 4 === 0
                            ? "bg-blue-300"
                            : "bg-white/80"
                          : "bg-white/30"
                      }`}
                    />
                  )
                })}
              </div>

              {/* Audible Click Mute / Unmute Button */}
              <button
                type="button"
                onClick={() => setIsMuted((m) => !m)}
                aria-label={isMuted ? "Unmute click sound" : "Mute click sound"}
                title={isMuted ? "Click muted (visual only)" : "Audible click active"}
                className={`h-8 w-8 rounded-xl flex items-center justify-center shrink-0 transition cursor-pointer ${
                  isMuted
                    ? "bg-white/5 text-blue-200/50 hover:text-white"
                    : "bg-white/10 text-white hover:bg-white/20"
                }`}
              >
                {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>
        </div>

        {/* MODULE 2: Zero-Scroll Sequencer Arrangement Track */}
        <div className="space-y-3 pt-4 border-t border-white/10">
          <div className="flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-[0.16em]">
            <span className="text-blue-200/70 shrink-0">Arrangement Track</span>
            <span className="text-blue-100/90 truncate text-right">
              {focusedSection
                ? `${String((activeSectionIdx ?? 0) + 1).padStart(2, "0")} ${focusedSection.name}${
                    focusedSection.repeats && focusedSection.repeats > 1
                      ? ` ×${focusedSection.repeats}`
                      : ""
                  }${focusedSection.notes ? ` · ${focusedSection.notes}` : ""}`
                : `${sections.length} Sections`}
            </span>
          </div>

          {sections.length > 0 ? (
            <div className="space-y-3">
              {/* Sleek DAW Proportional Segment Bar (Zero Scrollbar) */}
              <div className="flex items-center gap-1 h-1.5 w-full">
                {sections.map((sec, idx) => {
                  const isFocused = activeSectionIdx === idx
                  const weight = sec.repeats && sec.repeats > 1 ? sec.repeats : 1
                  return (
                    <button
                      key={`bar-${sec.id || idx}`}
                      type="button"
                      aria-label={`Highlight ${sec.name}`}
                      style={{ flexGrow: weight }}
                      onMouseEnter={() => setActiveSectionIdx(idx)}
                      onMouseLeave={() => setActiveSectionIdx(null)}
                      onClick={() => setActiveSectionIdx(isFocused ? null : idx)}
                      className={`h-full rounded-full transition-all duration-150 cursor-pointer ${
                        isFocused
                          ? "bg-white scale-y-125"
                          : activeSectionIdx !== null
                          ? "bg-white/15 hover:bg-white/40"
                          : "bg-white/25 hover:bg-white/60"
                      }`}
                    />
                  )
                })}
              </div>

              {/* Wrapping Numbered Sequencer Chips (Clean, Zero Overflow) */}
              <div className="flex items-center flex-wrap gap-1.5">
                {sections.map((sec, idx) => {
                  const isFocused = activeSectionIdx === idx
                  return (
                    <div key={sec.id || idx} className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onMouseEnter={() => setActiveSectionIdx(idx)}
                        onMouseLeave={() => setActiveSectionIdx(null)}
                        onClick={() => setActiveSectionIdx(isFocused ? null : idx)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-left transition cursor-pointer ${
                          isFocused
                            ? "bg-white text-[#0F254A] border-white shadow-xs"
                            : "bg-white/[0.06] text-white border-white/12 hover:bg-white/[0.14]"
                        }`}
                      >
                        <span
                          className={`text-[9px] font-bold leading-none ${
                            isFocused ? "text-[#0F254A]/60" : "text-blue-200/55"
                          }`}
                        >
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                        <span className="text-[11px] font-extrabold leading-none">
                          {sec.name}
                        </span>
                        {sec.repeats && sec.repeats > 1 && (
                          <span
                            className={`text-[9px] font-black px-1 py-0.5 rounded-md leading-none ${
                              isFocused
                                ? "bg-[#0F254A] text-white"
                                : "bg-white/15 text-blue-100"
                            }`}
                          >
                            ×{sec.repeats}
                          </span>
                        )}
                      </button>

                      {idx < sections.length - 1 && (
                        <span className="text-[10px] text-white/25 select-none">→</span>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          ) : (
            <p className="text-xs text-blue-200/60">No arrangement track configured yet.</p>
          )}
        </div>
      </div>

      {/* MODULE 3: Simple Useful Song Rotation Summary + Launch Dock */}
      <div className="bg-card text-foreground mx-3 mb-3 rounded-2xl p-5 space-y-4">
        {/* 3-Column Clean Song Info Strip */}
        <div className="grid grid-cols-3 divide-x divide-border text-center">
          <div className="px-2">
            <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              Last Sung
            </div>
            <div className="text-xs sm:text-sm font-extrabold text-foreground mt-1 truncate">
              {playStat?.lastPlayedDate
                ? new Date(playStat.lastPlayedDate + "T00:00:00").toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                  })
                : "Never"}
            </div>
          </div>

          <div className="px-2">
            <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              Times Sung
            </div>
            <div className="text-xs sm:text-sm font-extrabold text-foreground mt-1">
              {playStat && playStat.playCount > 0 ? `${playStat.playCount}×` : "0×"}
            </div>
          </div>

          <div className="px-2">
            <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              Rotation
            </div>
            <div className="mt-1">
              {playStat?.daysSincePlayed === null ||
              playStat?.daysSincePlayed === undefined ||
              playStat.daysSincePlayed >= 45 ? (
                <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-bold">
                  Ready to Pick
                </span>
              ) : playStat.daysSincePlayed <= 14 ? (
                <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-red-50 border border-red-200 text-red-700 text-[10px] font-bold">
                  Hold Off
                </span>
              ) : (
                <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-secondary border border-border text-foreground text-[10px] font-bold">
                  Okay to Sing
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Past Song Leaders & Keys Used (only shown when song has been led before) */}
        {playStat && playStat.leaderKeys.length > 0 && (
          <div className="pt-3 border-t border-border/70 flex items-center justify-between gap-2 flex-wrap">
            <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              Led By
            </span>
            <div className="flex items-center gap-1.5 flex-wrap">
              {playStat.leaderKeys.map((lk) => (
                <span
                  key={`${lk.leader}-${lk.key}`}
                  className="inline-flex items-center gap-1.5 pl-2.5 pr-1 py-0.5 rounded-full bg-secondary/60 border border-border/80 text-[11px] font-semibold text-foreground"
                >
                  <span>{lk.leader}</span>
                  <span className="px-1.5 py-0.5 rounded-full bg-[#0F254A] text-white text-[9px] font-extrabold">
                    Key {lk.key}
                  </span>
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Precision Launch Dock */}
        <div className="pt-3 border-t border-border/70 flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-1.5">
            <Link
              href={`/songs/${song.id}/structure`}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full border border-border bg-card hover:bg-secondary text-xs font-semibold text-foreground transition"
            >
              <Sliders className="w-3.5 h-3.5 text-muted-foreground" />
              <span>Blueprint</span>
            </Link>

            {song.reference_url && (
              <a
                href={song.reference_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full border border-border bg-card hover:bg-secondary text-xs font-semibold text-foreground transition"
              >
                <span>Video</span>
                <ExternalLink className="w-3 h-3 text-muted-foreground" />
              </a>
            )}
          </div>

          <Link
            href={`/songs/${song.id}`}
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-[#0F254A] text-white text-xs font-bold hover:opacity-90 transition shadow-xs"
          >
            <span>Open Sheet</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  )
}
