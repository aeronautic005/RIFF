"use client"

import type { SongSection } from "@/types/database"
import { Sun, Feather, Clock } from "lucide-react"

export interface LiveSong {
  id: string
  song_id: string
  title: string
  artist: string
  assigned_key: string
  original_key: string
  bpm?: number | null
  category: "joyful" | "worship"
  structure: SongSection[]
}

interface LiveSongViewProps {
  song: LiveSong
  songIndex: number
  totalSongs: number
  activeSectionIndex?: number
  onSectionClick?: (index: number) => void
  isLargeFont?: boolean
  isStageDark?: boolean
}

export function LiveSongView({
  song,
  songIndex,
  totalSongs,
  activeSectionIndex = 0,
  onSectionClick,
  isLargeFont = false,
  isStageDark = true,
}: LiveSongViewProps) {
  const isJoyful = song.category === "joyful"
  const sections = song.structure || []
  const totalBars = sections.reduce(
    (sum, s) => sum + (s.bars || 8) * (s.repeats || 1),
    0
  )
  const estSeconds =
    song.bpm && song.bpm > 0 ? Math.round(((totalBars * 4) / song.bpm) * 60) : null
  const estLabel = estSeconds
    ? `~${Math.floor(estSeconds / 60)}m ${estSeconds % 60}s`
    : null

  return (
    <div className="space-y-5">
      {/* Song Identity Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-2">
            <span
              className={`font-bold uppercase tracking-[0.18em] ${
                isStageDark ? "text-slate-400" : "text-muted-foreground"
              } ${isLargeFont ? "text-xs" : "text-[11px]"}`}
            >
              Song {songIndex + 1} of {totalSongs}
            </span>
            <span className={isStageDark ? "text-white/20" : "text-border"}>•</span>
            <span
              className={`inline-flex items-center gap-1 font-semibold uppercase tracking-[0.14em] ${
                isStageDark ? "text-slate-300" : "text-[#0F254A]/70"
              } ${isLargeFont ? "text-xs" : "text-[10px]"}`}
            >
              {isJoyful ? (
                <Sun className="h-3 w-3" />
              ) : (
                <Feather className="h-3 w-3" />
              )}
              <span>{isJoyful ? "Joyful" : "Worship"}</span>
            </span>
          </div>

          <h1
            className={`font-black tracking-tight truncate leading-tight ${
              isStageDark ? "text-white" : "text-[#0F254A]"
            } ${isLargeFont ? "text-4xl sm:text-5xl" : "text-2xl sm:text-4xl"}`}
          >
            {song.title}
          </h1>

          <p
            className={`font-medium ${
              isStageDark ? "text-slate-400" : "text-muted-foreground"
            } ${isLargeFont ? "text-base sm:text-lg" : "text-sm"}`}
          >
            {song.artist}
          </p>
        </div>

        {/* High-Contrast Sculpted BPM + Key Medallions */}
        <div className="flex items-center gap-2.5 shrink-0">
          {song.bpm && (
            <div
              className={`flex flex-col items-center justify-center rounded-2xl border ${
                isStageDark
                  ? "bg-[#0D1B35] border-white/10 text-white"
                  : "bg-card border-border/80 text-[#0F254A]"
              } ${isLargeFont ? "px-4 py-2.5 min-w-[100px]" : "px-3.5 py-2 min-w-[88px]"}`}
            >
              <span
                className={`font-bold uppercase tracking-[0.16em] inline-flex items-center gap-1 ${
                  isStageDark ? "text-slate-400" : "text-muted-foreground"
                } ${isLargeFont ? "text-[10px]" : "text-[9px]"}`}
              >
                <Clock className="h-3 w-3" />
                <span>Tempo</span>
              </span>
              <span
                className={`font-black tabular-nums leading-tight mt-0.5 ${
                  isLargeFont ? "text-xl" : "text-base"
                }`}
              >
                {song.bpm}
                <span className="text-[10px] font-semibold opacity-65 ml-0.5">BPM</span>
              </span>
            </div>
          )}

          {/* Sculpted Key Medallion — Crisp White on Dark Stage, Deep Navy on Light Stage */}
          <div
            className={`flex flex-col items-center justify-center rounded-2xl shadow-sm ${
              isStageDark
                ? "bg-white text-[#071124]"
                : "bg-[#0F254A] text-white"
            } ${isLargeFont ? "px-6 py-2.5 min-w-[92px]" : "px-5 py-2 min-w-[76px]"}`}
          >
            <span
              className={`font-bold uppercase tracking-[0.18em] opacity-65 ${
                isLargeFont ? "text-[10px]" : "text-[9px]"
              }`}
            >
              Key
            </span>
            <span
              className={`font-mono font-black leading-tight ${
                isLargeFont ? "text-3xl" : "text-2xl"
              }`}
            >
              {song.assigned_key}
            </span>
          </div>
        </div>
      </div>

      {/* Clean Interactive Arrangement Sequencer Rail */}
      <div
        className={`rounded-3xl border p-5 space-y-4 ${
          isStageDark
            ? "bg-[#0D1B35]/90 border-white/10"
            : "bg-card border-border/80 shadow-[0_2px_10px_rgba(15,37,74,0.03)]"
        }`}
      >
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <span
              className={`text-[10px] font-bold uppercase tracking-[0.18em] ${
                isStageDark ? "text-slate-400" : "text-muted-foreground"
              }`}
            >
              Arrangement Flow
            </span>
            <span
              className={`text-[11px] font-semibold ${
                isStageDark ? "text-slate-300" : "text-[#0F254A]"
              }`}
            >
              · {sections.length} Sections
              {totalBars > 0 ? ` · ${totalBars} Bars` : ""}
            </span>
          </div>

          {estLabel && (
            <span
              className={`text-[11px] font-semibold tabular-nums ${
                isStageDark ? "text-slate-400" : "text-muted-foreground"
              }`}
            >
              Est. {estLabel}
            </span>
          )}
        </div>

        {/* Proportional Progress Bar */}
        {sections.length > 0 && (
          <div className="flex items-center gap-1 h-1.5 w-full">
            {sections.map((sec, idx) => {
              const isCurrent = idx === activeSectionIndex
              const isPast = idx < activeSectionIndex
              const weight = sec.repeats && sec.repeats > 1 ? sec.repeats : 1

              return (
                <button
                  key={`seg-${sec.id || idx}`}
                  type="button"
                  onClick={() => onSectionClick?.(idx)}
                  style={{ flexGrow: weight }}
                  aria-label={`Jump to ${sec.name}`}
                  className={`h-full rounded-full transition-all duration-200 cursor-pointer ${
                    isCurrent
                      ? isStageDark
                        ? "bg-white scale-y-125"
                        : "bg-[#0F254A] scale-y-125"
                      : isPast
                      ? isStageDark
                        ? "bg-white/35"
                        : "bg-[#0F254A]/35"
                      : isStageDark
                      ? "bg-white/12 hover:bg-white/25"
                      : "bg-slate-200 hover:bg-[#0F254A]/25"
                  }`}
                />
              )
            })}
          </div>
        )}

        {/* Clean Interactive Section Chips */}
        {sections.length > 0 ? (
          <div className="flex items-center flex-wrap gap-2">
            {sections.map((sec, idx) => {
              const isCurrent = idx === activeSectionIndex
              const isPast = idx < activeSectionIndex

              return (
                <div key={sec.id || idx} className="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onSectionClick?.(idx)}
                    className={`inline-flex items-center gap-2 rounded-xl border transition-all duration-150 cursor-pointer ${
                      isLargeFont ? "px-3.5 py-2 text-sm" : "px-3 py-1.5 text-xs"
                    } ${
                      isCurrent
                        ? isStageDark
                          ? "bg-white text-[#071124] border-white font-extrabold shadow-[0_0_20px_rgba(255,255,255,0.22)] scale-[1.03]"
                          : "bg-[#0F254A] text-white border-[#0F254A] font-extrabold shadow-sm scale-[1.03]"
                        : isPast
                        ? isStageDark
                          ? "bg-white/[0.03] border-white/8 text-slate-500 hover:text-slate-300 hover:bg-white/[0.07] font-semibold"
                          : "bg-secondary/40 border-border/60 text-muted-foreground/70 hover:text-foreground font-semibold"
                        : isStageDark
                        ? "bg-white/[0.06] border-white/12 text-slate-200 hover:bg-white/[0.12] font-semibold"
                        : "bg-background border-border/80 text-foreground hover:border-[#0F254A]/40 font-semibold"
                    }`}
                  >
                    <span
                      className={`text-[10px] font-mono font-bold leading-none ${
                        isCurrent
                          ? isStageDark
                            ? "text-[#071124]/60"
                            : "text-blue-200/80"
                          : "opacity-55"
                      }`}
                    >
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <span className="leading-none">{sec.name}</span>
                    {sec.repeats && sec.repeats > 1 && (
                      <span
                        className={`text-[10px] font-black px-1.5 py-0.5 rounded-md leading-none ${
                          isCurrent
                            ? isStageDark
                              ? "bg-[#071124] text-white"
                              : "bg-white/20 text-white"
                            : isStageDark
                            ? "bg-white/12 text-white"
                            : "bg-[#0F254A]/10 text-[#0F254A]"
                        }`}
                      >
                        ×{sec.repeats}
                      </span>
                    )}
                  </button>

                  {idx < sections.length - 1 && (
                    <span
                      className={`text-[10px] select-none ${
                        isStageDark ? "text-white/20" : "text-slate-300"
                      }`}
                    >
                      →
                    </span>
                  )}
                </div>
              )
            })}
          </div>
        ) : (
          <p className="text-xs text-muted-foreground italic">
            No arrangement blueprint set for this song. Follow the song leader.
          </p>
        )}
      </div>
    </div>
  )
}
