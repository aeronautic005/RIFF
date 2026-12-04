"use client"

import { useMemo, useState } from "react"
import type { SongPlayStat } from "@/lib/analytics"
import { Sun, Feather, BarChart3, PieChart, KeyRound } from "lucide-react"

export type FreshnessBucket = "all" | "ready" | "okay" | "hold_off"

interface SongAnalyticsChartsProps {
  stats: SongPlayStat[]
  freshnessFilter: FreshnessBucket
  onSelectFreshness: (bucket: FreshnessBucket) => void
}

export function SongAnalyticsCharts({
  stats,
  freshnessFilter,
  onSelectFreshness,
}: SongAnalyticsChartsProps) {
  const [hoveredSlice, setHoveredSlice] = useState<"ready" | "okay" | "hold_off" | null>(null)
  const [hoveredBarIdx, setHoveredBarIdx] = useState<number | null>(null)

  // 1. Rotation Freshness Breakdown (for Donut Chart)
  const freshness = useMemo(() => {
    let ready = 0
    let okay = 0
    let holdOff = 0

    for (const s of stats) {
      if (s.daysSincePlayed === null || s.daysSincePlayed >= 45) ready += 1
      else if (s.daysSincePlayed <= 14) holdOff += 1
      else okay += 1
    }

    const total = Math.max(1, stats.length)
    return {
      total: stats.length,
      ready,
      okay,
      holdOff,
      readyPct: Math.round((ready / total) * 100),
      okayPct: Math.round((okay / total) * 100),
      holdOffPct: Math.round((holdOff / total) * 100),
    }
  }, [stats])

  // SVG Donut geometry
  const radius = 54
  const circumference = 2 * Math.PI * radius
  const slices = useMemo(() => {
    const total = Math.max(1, freshness.total)
    const items: Array<{
      id: "ready" | "okay" | "hold_off"
      label: string
      sub: string
      count: number
      pct: number
      color: string
      dotClass: string
    }> = [
      {
        id: "ready",
        label: "Ready to Pick",
        sub: "45+ days or new",
        count: freshness.ready,
        pct: freshness.readyPct,
        color: "#0F254A",
        dotClass: "bg-[#0F254A]",
      },
      {
        id: "okay",
        label: "Okay to Sing",
        sub: "15–44 days ago",
        count: freshness.okay,
        pct: freshness.okayPct,
        color: "#3B82F6",
        dotClass: "bg-blue-500",
      },
      {
        id: "hold_off",
        label: "Hold Off",
        sub: "Sung within 14d",
        count: freshness.holdOff,
        pct: freshness.holdOffPct,
        color: "#DC2626",
        dotClass: "bg-red-600",
      },
    ]

    let cumulative = 0
    return items.map((item) => {
      const fraction = item.count / total
      const dashLength = fraction * circumference
      const dashOffset = -cumulative * circumference
      cumulative += fraction
      return { ...item, dashLength, dashOffset }
    })
  }, [freshness, circumference])

  const activeSliceInfo = useMemo(() => {
    const targetId =
      hoveredSlice || (freshnessFilter !== "all" ? freshnessFilter : null)
    if (!targetId) {
      return {
        value: `${freshness.readyPct}%`,
        label: "Ready to Pick",
      }
    }
    const found = slices.find((s) => s.id === targetId)
    return found
      ? { value: `${found.count}`, label: found.label }
      : { value: `${freshness.readyPct}%`, label: "Ready to Pick" }
  }, [hoveredSlice, freshnessFilter, freshness.readyPct, slices])

  // 2. Top Played Songs (for Vertical Pill Bar Chart)
  const topSongs = useMemo(() => {
    const played = [...stats]
      .sort((a, b) => b.playCount - a.playCount)
      .slice(0, 6)
    const maxPlays = Math.max(1, ...played.map((s) => s.playCount))
    return played.map((s) => ({
      ...s,
      shortTitle: s.title.length > 12 ? s.title.slice(0, 11).trim() + "…" : s.title,
      heightPct: Math.max(14, Math.round((s.playCount / maxPlays) * 100)),
    }))
  }, [stats])

  // 3. Pacing Balance + Top Musical Keys
  const pacingAndKeys = useMemo(() => {
    let joyfulPlays = 0
    let worshipPlays = 0
    const keyCounts = new Map<string, number>()

    for (const s of stats) {
      const weight = Math.max(1, s.playCount)
      if (s.category === "joyful") joyfulPlays += weight
      else worshipPlays += weight

      if (s.keysUsed.length > 0) {
        for (const k of s.keysUsed) {
          keyCounts.set(k, (keyCounts.get(k) || 0) + 1)
        }
      } else if (s.originalKey) {
        keyCounts.set(s.originalKey, (keyCounts.get(s.originalKey) || 0) + 1)
      }
    }

    const totalPacing = Math.max(1, joyfulPlays + worshipPlays)
    const joyfulPct = Math.round((joyfulPlays / totalPacing) * 100)
    const worshipPct = 100 - joyfulPct

    const topKeys = Array.from(keyCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
    const maxKeyCount = Math.max(1, ...topKeys.map(([, c]) => c))

    return {
      joyfulPct,
      worshipPct,
      topKeys: topKeys.map(([key, count]) => ({
        key,
        count,
        pct: Math.round((count / maxKeyCount) * 100),
      })),
    }
  }, [stats])

  const hoveredBarSong = hoveredBarIdx !== null ? topSongs[hoveredBarIdx] : null

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
      {/* CHART 1: Rotation Health Interactive Donut (5 cols) */}
      <div className="lg:col-span-5 rounded-3xl border border-border bg-card p-5 sm:p-6 shadow-xs flex flex-col justify-between gap-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-sm font-extrabold tracking-tight text-foreground">
              Rotation Health
            </h2>
            <p className="text-[11px] text-muted-foreground">
              Click any segment to filter the repertoire below
            </p>
          </div>
          <span className="h-8 w-8 rounded-2xl bg-primary text-primary-foreground flex items-center justify-center shrink-0 shadow-2xs">
            <PieChart className="w-4 h-4" />
          </span>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-5 my-auto">
          {/* Interactive SVG Donut */}
          <div className="relative h-36 w-36 shrink-0 flex items-center justify-center">
            <svg viewBox="0 0 140 140" className="h-36 w-36 -rotate-90">
              <circle
                cx="70"
                cy="70"
                r={radius}
                fill="none"
                stroke="#EEF2F7"
                strokeWidth="16"
              />
              {slices.map((slice) => {
                if (slice.count === 0) return null
                const isSelected = freshnessFilter === slice.id
                const isHovered = hoveredSlice === slice.id
                const isDimmed =
                  (freshnessFilter !== "all" && !isSelected) ||
                  (hoveredSlice !== null && !isHovered)

                return (
                  <circle
                    key={slice.id}
                    cx="70"
                    cy="70"
                    r={radius}
                    fill="none"
                    stroke={slice.color}
                    strokeWidth={isHovered || isSelected ? 19 : 16}
                    strokeDasharray={`${Math.max(0, slice.dashLength - 2)} ${circumference}`}
                    strokeDashoffset={slice.dashOffset}
                    strokeLinecap="butt"
                    className="transition-all duration-300 cursor-pointer"
                    style={{ opacity: isDimmed ? 0.3 : 1 }}
                    onMouseEnter={() => setHoveredSlice(slice.id)}
                    onMouseLeave={() => setHoveredSlice(null)}
                    onClick={() =>
                      onSelectFreshness(freshnessFilter === slice.id ? "all" : slice.id)
                    }
                  />
                )
              })}
            </svg>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-3">
              <span className="text-2xl font-black tracking-tight text-foreground leading-none">
                {activeSliceInfo.value}
              </span>
              <span className="text-[10px] font-bold text-muted-foreground mt-1 leading-tight">
                {activeSliceInfo.label}
              </span>
            </div>
          </div>

          {/* Clickable Interactive Legend */}
          <div className="flex-1 w-full space-y-2">
            {slices.map((slice) => {
              const isSelected = freshnessFilter === slice.id
              return (
                <button
                  key={slice.id}
                  type="button"
                  onMouseEnter={() => setHoveredSlice(slice.id)}
                  onMouseLeave={() => setHoveredSlice(null)}
                  onClick={() =>
                    onSelectFreshness(freshnessFilter === slice.id ? "all" : slice.id)
                  }
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-2xl border text-left transition cursor-pointer ${
                    isSelected
                      ? "border-primary bg-secondary/60 ring-2 ring-primary/10"
                      : "border-border/70 bg-secondary/20 hover:border-primary/40"
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className={`h-2.5 w-2.5 rounded-full shrink-0 ${slice.dotClass}`} />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-foreground truncate">
                        {slice.label}
                      </div>
                      <div className="text-[10px] text-muted-foreground truncate">
                        {slice.sub}
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-xs font-extrabold text-foreground leading-none">
                      {slice.count}
                    </div>
                    <div className="text-[10px] text-muted-foreground mt-0.5">
                      {slice.pct}%
                    </div>
                  </div>
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {/* CHART 2: Top Played Songs Vertical Pill Bar Chart (4 cols) */}
      <div className="lg:col-span-4 rounded-3xl border border-border bg-card p-5 sm:p-6 shadow-xs flex flex-col justify-between gap-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h2 className="text-sm font-extrabold tracking-tight text-foreground">
              Most Played Songs
            </h2>
            <p className="text-[11px] text-muted-foreground truncate">
              {hoveredBarSong
                ? `${hoveredBarSong.title} · ${hoveredBarSong.playCount}× plays`
                : "Top 6 songs by rotation frequency"}
            </p>
          </div>
          <span className="h-8 w-8 rounded-2xl bg-primary text-primary-foreground flex items-center justify-center shrink-0 shadow-2xs">
            <BarChart3 className="w-4 h-4" />
          </span>
        </div>

        {/* Vertical Pill Bar Plot */}
        <div className="relative pt-3">
          {/* Subtle horizontal guide lines */}
          <div className="pointer-events-none absolute inset-x-0 top-3 bottom-7 flex flex-col justify-between">
            <div className="border-t border-dashed border-border/70" />
            <div className="border-t border-dashed border-border/70" />
            <div className="border-t border-border/80" />
          </div>

          <div className="relative grid grid-cols-6 gap-2.5 items-end h-36">
            {topSongs.map((song, idx) => {
              const isHovered = hoveredBarIdx === idx
              const isTop = idx === 0
              return (
                <div
                  key={song.songId}
                  onMouseEnter={() => setHoveredBarIdx(idx)}
                  onMouseLeave={() => setHoveredBarIdx(null)}
                  className="flex flex-col items-center justify-end h-full gap-1.5 cursor-default"
                >
                  <span
                    className={`text-[10px] font-extrabold transition-colors ${
                      isHovered || isTop ? "text-primary" : "text-muted-foreground"
                    }`}
                  >
                    {song.playCount}×
                  </span>
                  <div className="w-full flex-1 flex items-end justify-center">
                    <div
                      style={{ height: `${song.heightPct}%` }}
                      className={`w-full max-w-[28px] rounded-t-xl rounded-b-md transition-all duration-300 ${
                        isHovered
                          ? "bg-blue-600 scale-x-105"
                          : isTop
                          ? "bg-[#0F254A]"
                          : idx === 1
                          ? "bg-[#1E4079]"
                          : "bg-[#CBD5E1]"
                      }`}
                    />
                  </div>
                  <span
                    title={song.title}
                    className="text-[9px] font-semibold text-muted-foreground text-center leading-tight truncate w-full"
                  >
                    {song.shortTitle}
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* CHART 3: Pacing Balance & Top Musical Keys (3 cols) */}
      <div className="lg:col-span-3 rounded-3xl border border-border bg-card p-5 sm:p-6 shadow-xs flex flex-col justify-between gap-5">
        {/* Top Half: Joyful vs Worship Balance */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold tracking-tight text-foreground">
              Pacing &amp; Keys
            </h2>
            <span className="h-8 w-8 rounded-2xl bg-primary text-primary-foreground flex items-center justify-center shrink-0 shadow-2xs">
              <KeyRound className="w-4 h-4" />
            </span>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-bold">
              <span className="inline-flex items-center gap-1 text-foreground">
                <Sun className="w-3 h-3 text-primary" />
                <span>Joyful {pacingAndKeys.joyfulPct}%</span>
              </span>
              <span className="inline-flex items-center gap-1 text-muted-foreground">
                <span>Worship {pacingAndKeys.worshipPct}%</span>
                <Feather className="w-3 h-3" />
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-secondary overflow-hidden flex gap-0.5">
              <div
                style={{ width: `${pacingAndKeys.joyfulPct}%` }}
                className="h-full bg-[#0F254A] rounded-l-full transition-all duration-500"
              />
              <div
                style={{ width: `${pacingAndKeys.worshipPct}%` }}
                className="h-full bg-blue-400 rounded-r-full transition-all duration-500"
              />
            </div>
          </div>
        </div>

        {/* Bottom Half: Top Musical Keys Horizontal Micro-Bars */}
        <div className="space-y-2 pt-2 border-t border-border/70">
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
            Most Sung Keys
          </div>
          <div className="space-y-2">
            {pacingAndKeys.topKeys.map((k, idx) => (
              <div key={k.key} className="flex items-center gap-2.5 text-xs">
                <span className="w-8 font-extrabold text-foreground text-[11px] shrink-0">
                  {k.key}
                </span>
                <div className="flex-1 h-2 rounded-full bg-secondary overflow-hidden">
                  <div
                    style={{ width: `${k.pct}%` }}
                    className={`h-full rounded-full transition-all duration-500 ${
                      idx === 0 ? "bg-[#0F254A]" : "bg-[#0F254A]/45"
                    }`}
                  />
                </div>
                <span className="w-5 text-right text-[11px] font-bold text-muted-foreground shrink-0">
                  {k.count}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
