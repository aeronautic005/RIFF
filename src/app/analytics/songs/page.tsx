"use client"

import { useState, useEffect, useMemo } from "react"
import Link from "next/link"
import { AppShell } from "@/components/layout/app-shell"
import { getSongPlayStats, type SongPlayStat } from "@/lib/analytics"
import { SongFrequencyTable } from "@/components/analytics/song-frequency-table"
import {
  Users,
  Music2,
  Clock,
  TrendingUp,
  Award,
  Loader2,
} from "lucide-react"

export default function SongAnalyticsPage() {
  const [stats, setStats] = useState<SongPlayStat[]>([])
  const [loading, setLoading] = useState(true)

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
    const topSong = stats[0] || null
    const freshSongs = stats.filter(
      (s) => s.daysSincePlayed === null || s.daysSincePlayed >= 45
    ).length
    return {
      totalTracked: stats.length,
      totalPlays,
      topSong,
      freshSongs,
    }
  }, [stats])

  return (
    <AppShell>
      <div className="max-w-4xl mx-auto space-y-6 pb-8">
        {/* Header & Sub-nav */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 px-1">
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
              Worship Analytics
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground">
              Track song rotation frequency, recency, and avoid repeating songs too closely.
            </p>
          </div>

          <div className="inline-flex items-center gap-1 p-1 rounded-full border border-border bg-card text-xs font-semibold shadow-2xs shrink-0 self-start sm:self-auto">
            <Link
              href="/analytics/songs"
              className="px-4 py-1.5 rounded-full bg-primary text-primary-foreground flex items-center gap-1.5"
            >
              <Music2 className="w-3.5 h-3.5" />
              <span>Song Frequency</span>
            </Link>
            <Link
              href="/analytics/leaders"
              className="px-4 py-1.5 rounded-full text-muted-foreground hover:text-foreground transition flex items-center gap-1.5"
            >
              <Users className="w-3.5 h-3.5" />
              <span>Leader Keys</span>
            </Link>
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
          <div className="p-5 rounded-3xl border border-border bg-card shadow-xs space-y-1.5">
            <span className="text-[11px] font-semibold text-muted-foreground flex items-center gap-1.5">
              <Music2 className="w-3.5 h-3.5 text-muted-foreground" />
              <span>Songs Tracked</span>
            </span>
            <p className="text-2xl font-extrabold tracking-tight text-foreground">
              {summary.totalTracked}
            </p>
          </div>

          <div className="p-5 rounded-3xl border border-border bg-card shadow-xs space-y-1.5">
            <span className="text-[11px] font-semibold text-muted-foreground flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5 text-muted-foreground" />
              <span>Total Plays</span>
            </span>
            <p className="text-2xl font-extrabold tracking-tight text-foreground">
              {summary.totalPlays}
            </p>
          </div>

          <div className="p-5 rounded-3xl border border-border bg-card shadow-xs space-y-1.5">
            <span className="text-[11px] font-semibold text-muted-foreground flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5 text-muted-foreground" />
              <span>Most Played</span>
            </span>
            <p className="text-sm sm:text-base font-extrabold text-foreground truncate pt-0.5">
              {summary.topSong ? summary.topSong.title : "—"}
            </p>
          </div>

          <div className="p-5 rounded-3xl border border-border bg-card shadow-xs space-y-1.5">
            <span className="text-[11px] font-semibold text-muted-foreground flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-muted-foreground" />
              <span>Due for Rotation</span>
            </span>
            <p className="text-2xl font-extrabold tracking-tight text-primary">
              {summary.freshSongs}
            </p>
          </div>
        </div>

        {/* Table */}
        {loading ? (
          <div className="flex h-48 items-center justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          </div>
        ) : (
          <SongFrequencyTable stats={stats} />
        )}
      </div>
    </AppShell>
  )
}
