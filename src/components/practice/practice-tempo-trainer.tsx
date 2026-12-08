"use client"

import { useState, useEffect, useRef, useMemo } from "react"
import type { SongSection } from "@/types/database"
import { Play, Square, Volume2, VolumeX, RotateCcw, Check, Minus, Plus } from "lucide-react"

interface PracticeTempoTrainerProps {
  songId: string
  songTitle: string
  baseBpm?: number | null
  sections?: SongSection[] | null
}

const STORAGE_KEY_PREFIX = "worshipflow_practice_sections_v1_"

export function PracticeTempoTrainer({
  songId,
  songTitle,
  baseBpm,
  sections,
}: PracticeTempoTrainerProps) {
  const nominalBpm = baseBpm && baseBpm > 0 ? baseBpm : 80
  const [customBpm, setCustomBpm] = useState<number>(nominalBpm)
  const [isPlaying, setIsPlaying] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const [beatIndex, setBeatIndex] = useState<number>(-1)
  const [masteredSections, setMasteredSections] = useState<Record<string, boolean>>({})

  const audioCtxRef = useRef<AudioContext | null>(null)
  const isMutedRef = useRef(isMuted)

  useEffect(() => {
    isMutedRef.current = isMuted
  }, [isMuted])

  // Load mastered section pads & reset BPM when song changes
  useEffect(() => {
    setIsPlaying(false)
    setBeatIndex(-1)
    setCustomBpm(nominalBpm)
    try {
      const raw = localStorage.getItem(`${STORAGE_KEY_PREFIX}${songId}`)
      setMasteredSections(raw ? JSON.parse(raw) : {})
    } catch {
      setMasteredSections({})
    }
  }, [songId, nominalBpm])

  useEffect(() => {
    return () => {
      if (audioCtxRef.current && audioCtxRef.current.state !== "closed") {
        audioCtxRef.current.close().catch(() => {})
      }
    }
  }, [])

  const targetBpm = Math.max(40, Math.min(240, customBpm))
  const isModified = targetBpm !== nominalBpm

  const adjustBpm = (delta: number) => {
    setCustomBpm((prev) => Math.max(40, Math.min(240, prev + delta)))
  }

  // Zero-drift Web Audio API lookahead scheduler
  useEffect(() => {
    if (!isPlaying) {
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

    const secondsPerBeat = 60 / targetBpm
    const scheduleAheadTime = 0.1
    const lookaheadMs = 25

    let nextNoteTime = ctx.currentTime + 0.03
    let currentBeat = 0
    const visualTimeouts: ReturnType<typeof setTimeout>[] = []

    const scheduleClick = (time: number, beatInBar: number) => {
      if (!isMutedRef.current) {
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()

        osc.type = "triangle"
        osc.frequency.setValueAtTime(beatInBar === 0 ? 1280 : 880, time)

        gain.gain.setValueAtTime(beatInBar === 0 ? 0.3 : 0.17, time)
        gain.gain.exponentialRampToValueAtTime(0.001, time + 0.045)

        osc.connect(gain)
        gain.connect(ctx.destination)

        osc.start(time)
        osc.stop(time + 0.05)
      }

      const delayMs = Math.max(0, (time - ctx.currentTime) * 1000)
      const tid = setTimeout(() => {
        setBeatIndex(beatInBar)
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
  }, [isPlaying, targetBpm])

  const sectionList = useMemo(() => sections || [], [sections])
  const masteredCount = useMemo(
    () => sectionList.filter((s, idx) => masteredSections[s.id || `${idx}`]).length,
    [sectionList, masteredSections]
  )

  const toggleSectionMastery = (key: string) => {
    setMasteredSections((prev) => {
      const next = { ...prev, [key]: !prev[key] }
      try {
        localStorage.setItem(`${STORAGE_KEY_PREFIX}${songId}`, JSON.stringify(next))
      } catch {}
      return next
    })
  }

  const resetSectionMastery = () => {
    setMasteredSections({})
    try {
      localStorage.removeItem(`${STORAGE_KEY_PREFIX}${songId}`)
    } catch {}
  }

  return (
    <div className="rounded-3xl bg-[#0F254A] text-white border border-[#1B3766] p-6 shadow-sm space-y-5">
      {/* ROW 1: Clean Title Header + 4/4 Visual Beat Pads & Audio Mute */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-blue-200/75">
            Practice Tempo Trainer
          </div>
          <div className="text-sm font-extrabold text-white truncate mt-0.5">
            {songTitle}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* 4/4 Visual Studio Beat Pads */}
          <div className="flex items-center gap-1.5" aria-hidden="true">
            {[0, 1, 2, 3].map((b) => {
              const isLit = isPlaying && beatIndex === b
              return (
                <div
                  key={b}
                  className={`h-9 w-9 rounded-xl border flex items-center justify-center text-xs font-black transition-all duration-75 ${
                    isLit
                      ? b === 0
                        ? "bg-emerald-400 border-emerald-300 text-[#0F254A] scale-105 shadow-[0_0_16px_rgba(52,211,153,0.55)]"
                        : "bg-white border-white text-[#0F254A] scale-105 shadow-[0_0_12px_rgba(255,255,255,0.4)]"
                      : "bg-white/[0.06] border-white/12 text-blue-200/60"
                  }`}
                >
                  {b + 1}
                </div>
              )
            })}
          </div>

          <button
            type="button"
            onClick={() => setIsMuted((m) => !m)}
            aria-label={isMuted ? "Unmute metronome click" : "Mute metronome click"}
            title={isMuted ? "Visual pulse only" : "Audible click active"}
            className={`h-9 w-9 rounded-xl border flex items-center justify-center shrink-0 transition cursor-pointer ${
              isMuted
                ? "bg-white/[0.04] border-white/10 text-blue-200/50 hover:text-white"
                : "bg-white/10 border-white/15 text-white hover:bg-white/18"
            }`}
          >
            {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* ROW 2: Primary Metronome Deck (Play + Readout Left | Enlarged Steady +/- Stepper Right) */}
      <div className="rounded-2xl bg-white/[0.06] border border-white/12 p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Left: Play/Stop + Steady BPM Readout */}
        <div className="flex items-center gap-3.5">
          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
            aria-label={isPlaying ? "Stop practice metronome" : "Start practice metronome"}
            className={`h-12 w-12 rounded-2xl flex items-center justify-center shrink-0 transition cursor-pointer shadow-sm ${
              isPlaying
                ? "bg-white text-[#0F254A]"
                : "bg-white/12 hover:bg-white/22 text-white border border-white/15"
            }`}
          >
            {isPlaying ? (
              <Square className="w-4 h-4 fill-current" />
            ) : (
              <Play className="w-4.5 h-4.5 fill-current ml-0.5" />
            )}
          </button>

          <div className="leading-tight">
            <div className="text-2xl sm:text-3xl font-black tracking-tight text-white tabular-nums">
              {targetBpm} <span className="text-sm font-bold text-blue-200/80">BPM</span>
            </div>
            <div className="text-[11px] font-semibold text-blue-200/75 mt-1">
              {isModified ? `Custom speed · Orig ${nominalBpm} BPM` : "Original song tempo"}
            </div>
          </div>
        </div>

        {/* Right: Enlarged, Fixed-Geometry (-5 / - / Orig / + / +5) Stepper */}
        <div className="inline-flex items-center justify-between md:justify-end gap-1.5 rounded-full bg-[#0A1A36]/75 border border-white/12 p-1.5 self-start md:self-auto">
          <button
            type="button"
            onClick={() => adjustBpm(-5)}
            aria-label="Decrease BPM by 5"
            title="-5 BPM"
            className="h-9 px-3 rounded-full text-xs font-extrabold text-blue-100/85 hover:text-white hover:bg-white/12 transition cursor-pointer"
          >
            -5
          </button>

          <button
            type="button"
            onClick={() => adjustBpm(-1)}
            aria-label="Decrease BPM by 1"
            title="-1 BPM"
            className="h-9 w-9 rounded-full bg-white/12 hover:bg-white/22 text-white flex items-center justify-center transition cursor-pointer shrink-0"
          >
            <Minus className="w-4 h-4" />
          </button>

          {/* Always-present fixed-width Orig button so UI never jumps */}
          <button
            type="button"
            disabled={!isModified}
            onClick={() => setCustomBpm(nominalBpm)}
            aria-label="Reset to original BPM"
            title={isModified ? `Reset to ${nominalBpm} BPM` : "At original tempo"}
            className={`h-9 w-[74px] rounded-full text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition shrink-0 ${
              isModified
                ? "bg-white text-[#0F254A] hover:bg-blue-50 cursor-pointer shadow-2xs"
                : "bg-white/8 text-blue-200/60 cursor-default"
            }`}
          >
            <RotateCcw className="w-3 h-3 shrink-0" />
            <span>Orig</span>
          </button>

          <button
            type="button"
            onClick={() => adjustBpm(1)}
            aria-label="Increase BPM by 1"
            title="+1 BPM"
            className="h-9 w-9 rounded-full bg-white/12 hover:bg-white/22 text-white flex items-center justify-center transition cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => adjustBpm(5)}
            aria-label="Increase BPM by 5"
            title="+5 BPM"
            className="h-9 px-3 rounded-full text-xs font-extrabold text-blue-100/85 hover:text-white hover:bg-white/12 transition cursor-pointer"
          >
            +5
          </button>
        </div>
      </div>

      {/* ROW 3: Interactive Section Drill Checklist */}
      {sectionList.length > 0 && (
        <div className="pt-1 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-blue-200/75">
              Section Drill Checklist · {masteredCount}/{sectionList.length} Nailed
            </span>
            <button
              type="button"
              disabled={masteredCount === 0}
              onClick={resetSectionMastery}
              className={`inline-flex items-center gap-1 text-[11px] font-bold transition ${
                masteredCount > 0
                  ? "text-blue-100 hover:text-white cursor-pointer"
                  : "text-blue-200/30 cursor-default"
              }`}
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
          </div>

          <div className="flex items-center flex-wrap gap-2">
            {sectionList.map((sec, idx) => {
              const key = sec.id || `${idx}`
              const isDone = !!masteredSections[key]
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => toggleSectionMastery(key)}
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-bold transition cursor-pointer ${
                    isDone
                      ? "bg-emerald-500/20 border-emerald-400/45 text-emerald-200"
                      : "bg-white/[0.06] border-white/12 text-blue-100/85 hover:bg-white/[0.12]"
                  }`}
                >
                  <span
                    className={`h-4 w-4 rounded-md flex items-center justify-center text-[10px] transition ${
                      isDone
                        ? "bg-emerald-400 text-[#0F254A]"
                        : "bg-white/10 text-blue-200/70"
                    }`}
                  >
                    {isDone ? <Check className="w-3 h-3 stroke-[3]" /> : idx + 1}
                  </span>
                  <span>{sec.name}</span>
                  {sec.repeats && sec.repeats > 1 && (
                    <span className="text-[10px] opacity-75">×{sec.repeats}</span>
                  )}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
