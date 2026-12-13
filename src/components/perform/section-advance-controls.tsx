"use client"

import type { SongSection } from "@/types/database"
import { ChevronLeft, ChevronRight, Repeat, Sparkles } from "lucide-react"

interface SectionAdvanceControlsProps {
  sections: SongSection[]
  activeIndex: number
  onPrev: () => void
  onNext: () => void
  isLargeFont?: boolean
  isStageDark?: boolean
}

/**
 * Large "NOW PLAYING / UP NEXT" stage cue card with crisp tap targets
 * aligned with RIFF's Midnight Deep Navy + Crisp White stage palette.
 */
export function SectionAdvanceControls({
  sections,
  activeIndex,
  onPrev,
  onNext,
  isLargeFont = false,
  isStageDark = true,
}: SectionAdvanceControlsProps) {
  const current = sections[activeIndex]
  const next = sections[activeIndex + 1]
  const isAtStart = activeIndex <= 0
  const isAtEnd = activeIndex >= sections.length - 1

  return (
    <div className="grid grid-cols-[auto_1fr_auto] gap-3 items-stretch select-none">
      {/* Previous Section Paddle */}
      <button
        type="button"
        onClick={onPrev}
        disabled={isAtStart}
        aria-label="Previous section"
        className={`flex items-center justify-center rounded-3xl border transition active:scale-95 disabled:opacity-25 cursor-pointer disabled:cursor-not-allowed ${
          isStageDark
            ? "bg-[#0D1B35] border-white/10 text-slate-200 hover:bg-[#14274A] hover:border-white/20"
            : "bg-card border-border/80 text-[#0F254A] hover:bg-secondary shadow-2xs"
        } ${isLargeFont ? "w-16 sm:w-22" : "w-14 sm:w-18"}`}
      >
        <ChevronLeft className={isLargeFont ? "h-8 w-8 sm:h-9 sm:w-9" : "h-6 w-6 sm:h-7 sm:w-7"} />
      </button>

      {/* Hero NOW PLAYING / UP NEXT Stage Cue Card */}
      <button
        type="button"
        onClick={onNext}
        aria-label="Advance to next section"
        className={`text-left rounded-3xl border transition active:scale-[0.995] cursor-pointer flex flex-col justify-between ${
          isStageDark
            ? "bg-[#0F254A] border-white/15 hover:border-white/30 text-white shadow-[0_12px_36px_rgba(0,0,0,0.35)]"
            : "bg-card border-[#0F254A]/20 hover:border-[#0F254A]/45 text-foreground shadow-[0_4px_20px_rgba(15,37,74,0.06)]"
        } ${isLargeFont ? "p-7 sm:p-10 space-y-6" : "p-6 sm:p-8 space-y-5"}`}
      >
        {/* Top Cue Status + Huge Section Title */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-400" />
              </span>
              <p
                className={`font-bold uppercase tracking-[0.2em] ${
                  isStageDark ? "text-blue-200/75" : "text-muted-foreground"
                } ${isLargeFont ? "text-xs" : "text-[11px]"}`}
              >
                Now Playing
              </p>
            </div>

            <span
              className={`font-mono font-bold tabular-nums ${
                isStageDark ? "text-blue-200/60" : "text-muted-foreground"
              } ${isLargeFont ? "text-xs" : "text-[11px]"}`}
            >
              {sections.length > 0 ? `${activeIndex + 1} / ${sections.length}` : "—"}
            </span>
          </div>

          <div className="flex items-baseline gap-3.5 flex-wrap pt-1">
            <span
              className={`font-black tracking-tight leading-none ${
                isStageDark ? "text-white" : "text-[#0F254A]"
              } ${isLargeFont ? "text-6xl sm:text-8xl" : "text-4xl sm:text-6xl"}`}
            >
              {current?.name || "End"}
            </span>

            {current?.repeats && current.repeats > 1 && (
              <span
                className={`inline-flex items-center gap-1.5 rounded-full font-black ${
                  isStageDark
                    ? "bg-white text-[#0F254A]"
                    : "bg-[#0F254A] text-white"
                } ${
                  isLargeFont ? "px-4 py-1.5 text-2xl sm:text-3xl" : "px-3 py-1 text-base sm:text-lg"
                }`}
              >
                <Repeat className={isLargeFont ? "h-5 w-5" : "h-4 w-4"} />
                ×{current.repeats}
              </span>
            )}

            {current?.bars && (
              <span
                className={`font-semibold tabular-nums ${
                  isStageDark ? "text-blue-200/70" : "text-muted-foreground"
                } ${isLargeFont ? "text-lg sm:text-xl" : "text-sm"}`}
              >
                {current.bars} bars
              </span>
            )}
          </div>
        </div>

        {/* Band & Instrument Cue Banner */}
        {current?.notes && (
          <div
            className={`rounded-2xl border font-semibold flex items-start gap-3 ${
              isStageDark
                ? "bg-amber-400/12 border-amber-400/30 text-amber-100"
                : "bg-amber-50 border-amber-200 text-amber-950"
            } ${isLargeFont ? "p-4 sm:p-5 text-base sm:text-xl" : "p-3.5 text-xs sm:text-sm"}`}
          >
            <Sparkles
              className={`shrink-0 mt-0.5 ${
                isStageDark ? "text-amber-300" : "text-amber-600"
              } ${isLargeFont ? "w-5 h-5" : "w-4 h-4"}`}
            />
            <div className="leading-snug">
              <span
                className={`uppercase font-bold tracking-[0.14em] block mb-0.5 ${
                  isStageDark ? "text-amber-300/90" : "text-amber-700"
                } ${isLargeFont ? "text-[11px]" : "text-[10px]"}`}
              >
                Band &amp; Instrument Cue
              </span>
              <span>{current.notes}</span>
            </div>
          </div>
        )}

        {/* UP NEXT Footer Strip */}
        <div
          className={`pt-4 border-t flex items-center justify-between gap-3 flex-wrap ${
            isStageDark ? "border-white/12" : "border-border/70"
          }`}
        >
          <div className="flex items-center gap-2.5 flex-wrap">
            <span
              className={`font-bold uppercase tracking-[0.18em] ${
                isStageDark ? "text-blue-200/65" : "text-muted-foreground"
              } ${isLargeFont ? "text-xs" : "text-[10px]"}`}
            >
              Up Next
            </span>
            {next ? (
              <span
                className={`rounded-full font-bold ${
                  isStageDark
                    ? "bg-white/12 text-white border border-white/15"
                    : "bg-[#EFF4FA] text-[#0F254A]"
                } ${isLargeFont ? "px-4 py-1 text-base sm:text-lg" : "px-3 py-1 text-xs sm:text-sm"}`}
              >
                {next.name}
                {next.repeats && next.repeats > 1 ? ` ×${next.repeats}` : ""}
              </span>
            ) : (
              <span
                className={`text-xs font-semibold ${
                  isStageDark ? "text-blue-200/60" : "text-muted-foreground"
                }`}
              >
                End of song
              </span>
            )}
          </div>

          <span
            className={`${
              isStageDark ? "text-blue-200/50" : "text-muted-foreground"
            } ${isLargeFont ? "text-xs" : "text-[11px]"}`}
          >
            {next?.notes
              ? `Cue: ${next.notes}`
              : "Tap card or press Space / → to advance"}
          </span>
        </div>
      </button>

      {/* Next Section Paddle — Crisp White on Dark Stage, Deep Navy on Light Stage */}
      <button
        type="button"
        onClick={onNext}
        disabled={isAtEnd}
        aria-label="Next section"
        className={`flex items-center justify-center rounded-3xl transition active:scale-95 disabled:opacity-25 cursor-pointer disabled:cursor-not-allowed shadow-sm ${
          isStageDark
            ? "bg-white text-[#071124] hover:bg-blue-50"
            : "bg-[#0F254A] text-white hover:opacity-90"
        } ${isLargeFont ? "w-16 sm:w-22" : "w-14 sm:w-18"}`}
      >
        <ChevronRight className={isLargeFont ? "h-8 w-8 sm:h-9 sm:w-9" : "h-6 w-6 sm:h-7 sm:w-7"} />
      </button>
    </div>
  )
}
