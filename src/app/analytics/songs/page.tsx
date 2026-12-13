"use client"

import { useState, useEffect, useMemo } from "react"
import { AppShell } from "@/components/layout/app-shell"
import { getSongPlayStats, type SongPlayStat } from "@/lib/analytics"
import { SongFrequencyTable } from "@/components/analytics/song-frequency-table"
import {
  SongAnalyticsCharts,
  type FreshnessBucket,
} from "@/components/analytics/song-analytics-charts"
import { Music2, TrendingUp, Clock, Loader2 } from "lucide-react"

export default function SongAnalyticsPage() {
  const [stats, setStats] = useState<SongPlayStat[]>([])
  const [loading, setLoading] = useState(true)
  const [freshnessFilter, setFreshnessFilter] = useState<FreshnessBucket>("all")

  useEffect(() => {
    async function load() {
      try {
        const data = await getSongPlayStats()
        setStats(data)
      } catch (err) {
        console.error("Failed to load song analytics:", err)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  const summary = useMemo(() => {
    const totalPlays = stats.reduce((acc, s) => acc + s.playCount, 0)
    const freshSongs = stats.filter(
      (s) => s.daysSincePlayed === null || s.daysSincePlayed >= 45
    ).length
    return {
      totalTracked: stats.length,
      totalPlays,
      freshSongs,
    }
  }, [stats])

  return (
    <AppShell>
      <div className="max-w-6xl mx-auto space-y-6 pb-8">
        {/* Clean Editorial Header + Quiet Inline KPI Strip */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
              Worship Analytics
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground">
              Visualize song rotation health, frequency trends, pacing balance, and most-sung musical keys.
            </p>
          </div>

          {/* Compact Inline Metrics Pill */}
          <div className="inline-flex items-center gap-4 px-5 py-2.5 rounded-full border border-border bg-card shadow-2xs text-xs self-start lg:self-auto flex-wrap">
            <span className="inline-flex items-center gap-1.5 text-muted-foreground">
              <Music2 className="w-3.5 h-3.5 text-primary" />
              <strong className="text-foreground font-extrabold">{summary.totalTracked}</strong>
              <span>Songs</span>
            </span>
            <span className="h-3.5 w-px bg-border" />
            <span className="inline-flex items-center gap-1.5 text-muted-foreground">
              <TrendingUp className="w-3.5 h-3.5 text-primary" />
              <strong className="text-foreground font-extrabold">{summary.totalPlays}</strong>
              <span>Total Plays</span>
            </span>
            <span className="h-3.5 w-px bg-border" />
            <span className="inline-flex items-center gap-1.5 text-muted-foreground">
              <Clock className="w-3.5 h-3.5 text-primary" />
              <strong className="text-primary font-extrabold">{summary.freshSongs}</strong>
              <span>Ready to Pick</span>
            </span>
          </div>
        </div>

        {/* Interactive Chart Deck + Song Rotation Ledger */}
        {loading ? (
          <div className="flex h-64 items-center justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          </div>
        ) : (
          <>
            <SongAnalyticsCharts
              stats={stats}
              freshnessFilter={freshnessFilter}
              onSelectFreshness={setFreshnessFilter}
            />

            <div className="space-y-3 pt-1">
              <div className="flex items-center justify-between px-1">
                <h2 className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground">
                  Repertoire Rotation Breakdown
                </h2>
                <span className="text-[11px] text-muted-foreground">
                  {stats.length} catalog songs tracked
                </span>
              </div>

              <SongFrequencyTable
                stats={stats}
                freshnessFilter={freshnessFilter}
                onClearFreshness={() => setFreshnessFilter("all")}
              />
            </div>
          </>
        )}
      </div>
    </AppShell>
  )
}
