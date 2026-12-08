"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { BarChart3, CheckCircle2 } from "lucide-react"
import type { SongPlayStat } from "@/lib/analytics"

interface SongActivityChartProps {
  songStats: SongPlayStat[]
  loading?: boolean
}

type CategoryFilter = "all" | "worship" | "joyful"

export function SongActivityChart({ songStats, loading }: SongActivityChartProps) {
  const [filter, setFilter] = useState<CategoryFilter>("all")
  const [activeIndex, setActiveIndex] = useState<number>(0)

  const chartSongs = useMemo(() => {
    const filtered =
      filter === "all"
        ? songStats
        : songStats.filter((s) => s.category === filter)
    return filtered.slice(0, 10)
  }, [songStats, filter])

  const safeActiveIndex =
    chartSongs.length > 0 ? Math.min(activeIndex, chartSongs.length - 1) : 0
  const activeSong = chartSongs[safeActiveIndex] || null

  const maxPlays = useMemo(() => {
    const highest = Math.max(...chartSongs.map((s) => Math.max(1, s.playCount)), 4)
    return Math.ceil(highest / 2) * 2
  }, [chartSongs])

  // Compute polyline coordinates (percentage-based SVG 0..1000 x 0..200)
  const linePoints = useMemo(() => {
    if (chartSongs.length === 0) return ""
    const step = 1000 / chartSongs.length
    return chartSongs
      .map((song, idx) => {
        const x = step * idx + step / 2
        const plays = Math.max(0.5, song.playCount)
        // Trend slightly offset smoothly for clean combo chart look
        const ratio = Math.min(0.92, (plays / maxPlays) * 0.78 + 0.1)
        const y = 190 - ratio * 165
        return `${x.toFixed(1)},${y.toFixed(1)}`
      })
      .join(" ")
  }, [chartSongs, maxPlays])

  const shortTitle = (title: string) => {
    const clean = title.replace(/^(The |A )/i, "")
    return clean.length > 10 ? clean.slice(0, 9).trim() + "…" : clean
  }

  return (
    <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-[0_1px_3px_rgba(15,37,74,0.03)] flex flex-col justify-between h-full">
      {/* Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-primary" strokeWidth={2} />
            <h2 className="text-sm font-bold text-primary">Song Rotation &amp; Activity</h2>
          </div>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            Play frequency and rotation history across your worship catalog.
          </p>
        </div>

        {/* Filter Pills (mirrors Tasker's timeframe selector) */}
        <div className="inline-flex items-center rounded-xl border border-border/80 bg-background p-0.5 text-[11px] font-medium">
          {(["all", "worship", "joyful"] as CategoryFilter[]).map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => {
                setFilter(opt)
                setActiveIndex(0)
              }}
              className={`px-2.5 py-1 rounded-lg capitalize transition-colors ${
                filter === opt
                  ? "bg-card text-primary font-semibold shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {opt === "all" ? "All Songs" : opt}
            </button>
          ))}
        </div>
      </div>

      {/* Legend Row */}
      <div className="flex items-center justify-end gap-4 mt-3 mb-2 text-[11px] text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-primary" />
          <span>Selected Song</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-slate-300 dark:bg-slate-600" />
          <span>Catalog Plays</span>
        </span>
      </div>

      {/* Chart Area */}
      {loading ? (
        <div className="h-52 rounded-xl bg-secondary/40 animate-pulse" />
      ) : chartSongs.length === 0 ? (
        <div className="h-52 flex items-center justify-center text-xs text-muted-foreground rounded-xl bg-secondary/30">
          No songs match this filter yet.
        </div>
      ) : (
        <div className="relative pt-12 pb-1">
          {/* Floating Interactive Tooltip Card (mirrors Tasker popover) */}
          {activeSong && (
            <div
              className="absolute top-0 z-10 pointer-events-none transition-all duration-200"
              style={{
                left: `clamp(0px, calc(${((safeActiveIndex + 0.5) / chartSongs.length) * 100}% - 92px), calc(100% - 196px))`,
              }}
            >
              <div className="w-48 rounded-xl border border-border/90 bg-card px-3 py-2 shadow-[0_8px_24px_rgba(15,37,74,0.10)]">
                <div className="text-[11px] font-bold text-primary truncate">
                  {activeSong.title}
                </div>
                <div className="mt-1 space-y-0.5 text-[10px]">
                  <div className="flex items-center justify-between text-foreground">
                    <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                      <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                      Times Sung
                    </span>
                    <span className="font-bold text-primary">{activeSong.playCount}</span>
                  </div>
                  <div className="flex items-center justify-between text-foreground">
                    <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                      <span className="w-1.5 h-1.5 rounded-full bg-slate-300" />
                      Key &amp; Last
                    </span>
                    <span className="font-semibold text-foreground">
                      {activeSong.originalKey} •{" "}
                      {activeSong.lastPlayedDate
                        ? new Date(activeSong.lastPlayedDate + "T00:00:00").toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                          })
                        : "Fresh"}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Grid + Bars + Overlay Trend Line */}
          <div className="flex gap-3">
            {/* Y-Axis Labels */}
            <div className="flex flex-col justify-between text-[10px] font-medium text-muted-foreground/75 pb-6 select-none">
              <span>{maxPlays}</span>
              <span>{Math.round(maxPlays * 0.66)}</span>
              <span>{Math.round(maxPlays * 0.33)}</span>
              <span>0</span>
            </div>

            {/* Plot Container */}
            <div className="relative flex-1">
              {/* Subtle Horizontal Gridlines */}
              <div className="pointer-events-none absolute inset-x-0 top-0 bottom-6 flex flex-col justify-between">
                {[0, 1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="w-full border-t border-dashed border-border/60"
                  />
                ))}
              </div>

              {/* Trend Line SVG Overlay */}
              <svg
                viewBox="0 0 1000 200"
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-x-0 top-0 bottom-6 w-full h-[calc(100%-1.5rem)] overflow-visible"
              >
                <polyline
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  points={linePoints}
                  className="text-slate-400/55 dark:text-slate-500/55"
                />
              </svg>

              {/* Bars */}
              <div className="relative z-1 flex items-end justify-between gap-1.5 sm:gap-2.5 h-44 pb-0">
                {chartSongs.map((song, idx) => {
                  const isActive = idx === safeActiveIndex
                  const heightPct = Math.max(
                    16,
                    Math.min(100, Math.round((Math.max(0.6, song.playCount) / maxPlays) * 100))
                  )

                  return (
                    <button
                      key={song.songId + song.title}
                      type="button"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onFocus={() => setActiveIndex(idx)}
                      onClick={() => setActiveIndex(idx)}
                      className="group flex-1 flex flex-col items-center h-full justify-end focus:outline-none"
                      aria-label={`${song.title}: ${song.playCount} plays`}
                    >
                      <div
                        className={`relative w-full max-w-[26px] rounded-t-lg transition-all duration-200 ${
                          isActive
                            ? "bg-primary shadow-[0_4px_12px_rgba(15,37,74,0.22)]"
                            : "bg-slate-200/80 dark:bg-slate-700/60 group-hover:bg-primary/35"
                        }`}
                        style={{ height: `${heightPct}%` }}
                      >
                        {isActive && (
                          <span className="absolute top-1.5 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-card ring-2 ring-primary" />
                        )}
                      </div>
                    </button>
                  )
                })}
              </div>

              {/* X-Axis Labels */}
              <div className="flex items-center justify-between gap-1.5 sm:gap-2.5 pt-2">
                {chartSongs.map((song, idx) => {
                  const isActive = idx === safeActiveIndex
                  return (
                    <span
                      key={song.songId + "-lbl"}
                      className={`flex-1 text-center text-[10px] truncate transition-colors ${
                        isActive
                          ? "font-bold text-primary"
                          : "font-medium text-muted-foreground/80"
                      }`}
                    >
                      {shortTitle(song.title)}
                    </span>
                  )
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

interface ReadinessDonutCardProps {
  readyCount: number
  needsWorkCount: number
  notStartedCount: number
  readinessPct: number
  loading?: boolean
}

export function ReadinessDonutCard({
  readyCount,
  needsWorkCount,
  notStartedCount,
  readinessPct,
  loading,
}: ReadinessDonutCardProps) {
  const total = readyCount + needsWorkCount + notStartedCount

  const readyPct = total > 0 ? Math.round((readyCount / total) * 100) : 0
  const needsWorkPct = total > 0 ? Math.round((needsWorkCount / total) * 100) : 0
  const notStartedPct = total > 0 ? Math.max(0, 100 - readyPct - needsWorkPct) : 0

  const radius = 50
  const circumference = 2 * Math.PI * radius
  const readyDash = (readyPct / 100) * circumference
  const needsWorkDash = (needsWorkPct / 100) * circumference
  const notStartedDash = (notStartedPct / 100) * circumference

  const rows = [
    {
      label: "Ready",
      count: readyCount,
      pct: readyPct,
      dotClass: "bg-primary",
    },
    {
      label: "Needs Work",
      count: needsWorkCount,
      pct: needsWorkPct,
      dotClass: "bg-slate-400",
    },
    {
      label: "Not Started",
      count: notStartedCount,
      pct: notStartedPct,
      dotClass: "bg-slate-200 dark:bg-slate-700",
    },
  ]

  return (
    <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-[0_1px_3px_rgba(15,37,74,0.03)] flex flex-col justify-between h-full">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-primary" strokeWidth={2} />
            <h2 className="text-sm font-bold text-primary">Readiness by Status</h2>
          </div>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            Team practice check-ins for the upcoming service.
          </p>
        </div>
        <Link
          href="/practice/readiness"
          className="text-[11px] font-semibold text-muted-foreground hover:text-primary transition-colors shrink-0"
        >
          Details
        </Link>
      </div>

      {loading ? (
        <div className="h-44 rounded-xl bg-secondary/40 animate-pulse mt-4" />
      ) : (
        <div className="flex items-center justify-between gap-5 my-auto pt-4">
          {/* Donut Ring */}
          <div className="relative w-32 h-32 shrink-0 flex items-center justify-center">
            <svg viewBox="0 0 124 124" className="w-full h-full -rotate-90">
              {/* Background Track */}
              <circle
                cx="62"
                cy="62"
                r={radius}
                fill="none"
                stroke="currentColor"
                strokeWidth="13"
                className="text-slate-100 dark:text-slate-800"
              />
              {/* Not Started Segment */}
              {notStartedDash > 0 && (
                <circle
                  cx="62"
                  cy="62"
                  r={radius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="13"
                  strokeDasharray={`${notStartedDash} ${circumference}`}
                  strokeDashoffset={-(readyDash + needsWorkDash)}
                  className="text-slate-200 dark:text-slate-700 transition-all duration-500"
                />
              )}
              {/* Needs Work Segment */}
              {needsWorkDash > 0 && (
                <circle
                  cx="62"
                  cy="62"
                  r={radius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="13"
                  strokeDasharray={`${needsWorkDash} ${circumference}`}
                  strokeDashoffset={-readyDash}
                  className="text-slate-400 dark:text-slate-500 transition-all duration-500"
                />
              )}
              {/* Ready Segment (Deep Navy) */}
              {readyDash > 0 && (
                <circle
                  cx="62"
                  cy="62"
                  r={radius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="13"
                  strokeLinecap="round"
                  strokeDasharray={`${readyDash} ${circumference}`}
                  strokeDashoffset={0}
                  className="text-primary transition-all duration-500"
                />
              )}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-2xl font-bold text-primary leading-none tracking-tight">
                {readinessPct}%
              </span>
              <span className="text-[11px] font-medium text-muted-foreground mt-1">
                Ready
              </span>
            </div>
          </div>

          {/* Right Breakdown Table */}
          <div className="flex-1 space-y-3 min-w-0">
            {rows.map((row) => (
              <div
                key={row.label}
                className="flex items-center justify-between gap-2 text-xs"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className={`w-2 h-2 rounded-full shrink-0 ${row.dotClass}`} />
                  <span className="font-medium text-foreground truncate">{row.label}</span>
                </div>
                <div className="flex items-center gap-2.5 shrink-0 tabular-nums">
                  <span className="font-bold text-primary">{row.count}</span>
                  <span className="text-[11px] text-muted-foreground w-8 text-right">
                    {row.pct}%
                  </span>
                </div>
              </div>
            ))}

            <div className="pt-2 border-t border-border/60 flex items-center justify-between text-[11px] text-muted-foreground">
              <span>Total Check-ins</span>
              <span className="font-semibold text-primary">{total}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
