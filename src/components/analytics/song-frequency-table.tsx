"use client"

import { useState, useMemo } from "react"
import Link from "next/link"
import type { SongPlayStat } from "@/lib/analytics"
import type { FreshnessBucket } from "@/components/analytics/song-analytics-charts"
import {
  Search,
  Sun,
  Feather,
  Calendar,
  User,
  ArrowUpDown,
  ArrowUpRight,
  X,
} from "lucide-react"

export interface SongFrequencyTableProps {
  stats: SongPlayStat[]
  freshnessFilter?: FreshnessBucket
  onClearFreshness?: () => void
}

export function SongFrequencyTable({
  stats,
  freshnessFilter = "all",
  onClearFreshness,
}: SongFrequencyTableProps) {
  const [search, setSearch] = useState("")
  const [categoryFilter, setCategoryFilter] = useState<"all" | "joyful" | "worship">("all")
  const [sortBy, setSortBy] = useState<"most_played" | "most_recent" | "least_recent">("most_played")

  const maxPlays = useMemo(() => {
    return Math.max(1, ...stats.map((s) => s.playCount))
  }, [stats])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()

    return stats
      .filter((s) => {
        if (categoryFilter !== "all" && s.category !== categoryFilter) return false
        if (freshnessFilter !== "all") {
          const isReady = s.daysSincePlayed === null || s.daysSincePlayed >= 45
          const isHoldOff = s.daysSincePlayed !== null && s.daysSincePlayed <= 14
          const isOkay = !isReady && !isHoldOff
          if (freshnessFilter === "ready" && !isReady) return false
          if (freshnessFilter === "hold_off" && !isHoldOff) return false
          if (freshnessFilter === "okay" && !isOkay) return false
        }
        if (q && !s.title.toLowerCase().includes(q) && !s.artist.toLowerCase().includes(q)) {
          return false
        }
        return true
      })
      .sort((a, b) => {
        if (sortBy === "most_played") return b.playCount - a.playCount
        if (sortBy === "most_recent") {
          const da = a.daysSincePlayed ?? 9999
          const db = b.daysSincePlayed ?? 9999
          return da - db
        }
        const da = a.daysSincePlayed ?? 9999
        const db = b.daysSincePlayed ?? 9999
        return db - da
      })
  }, [stats, search, categoryFilter, freshnessFilter, sortBy])

  const getRecencyBadge = (days: number | null) => {
    if (days === null) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] font-semibold">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
          Ready to Pick · Never Sung
        </span>
      )
    }
    if (days <= 14) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-red-50 border border-red-300 text-red-700 text-[10px] font-bold">
          <span className="h-1.5 w-1.5 rounded-full bg-red-600" />
          Hold Off · Sung {days}d ago
        </span>
      )
    }
    if (days >= 45) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] font-semibold">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
          Ready to Pick · {days}d ago
        </span>
      )
    }
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-secondary border border-border text-muted-foreground text-[10px] font-semibold">
        Okay to Sing · {days}d ago
      </span>
    )
  }

  return (
    <div className="space-y-4">
      {/* Filter & Sort Controls */}
      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter songs by title or artist..."
            className="w-full h-10 pl-9 pr-4 rounded-full border border-border bg-card text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {freshnessFilter !== "all" && onClearFreshness && (
            <button
              type="button"
              onClick={onClearFreshness}
              className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-full border border-primary/40 bg-card text-xs font-semibold text-foreground hover:bg-secondary transition cursor-pointer"
            >
              <span>
                {freshnessFilter === "ready"
                  ? "Ready to Pick"
                  : freshnessFilter === "hold_off"
                  ? "Hold Off"
                  : "Okay to Sing"}
              </span>
              <X className="w-3.5 h-3.5 text-muted-foreground" />
            </button>
          )}

          <div className="inline-flex rounded-full border border-border bg-card p-1 text-xs">
            {(["all", "joyful", "worship"] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1 rounded-full capitalize font-semibold transition cursor-pointer ${
                  categoryFilter === cat
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="relative flex items-center">
            <ArrowUpDown className="w-3.5 h-3.5 text-muted-foreground absolute left-3 pointer-events-none" />
            <select
              aria-label="Sort songs"
              value={sortBy}
              onChange={(e) =>
                setSortBy(e.target.value as "most_played" | "most_recent" | "least_recent")
              }
              className="h-10 pl-8 pr-4 rounded-full border border-border bg-card text-xs font-semibold text-foreground focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer"
            >
              <option value="most_played">Most Played</option>
              <option value="most_recent">Hold Off First (Recently Sung)</option>
              <option value="least_recent">Ready to Pick First</option>
            </select>
          </div>
        </div>
      </div>

      {/* Upgraded Song Analytics Cards */}
      {filtered.length === 0 ? (
        <div className="text-center py-12 rounded-3xl border border-dashed border-border bg-card text-xs text-muted-foreground">
          No songs match the selected filters.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((item, idx) => {
            const barPercent = item.playCount > 0 ? Math.max(12, Math.round((item.playCount / maxPlays) * 100)) : 0
            const isPlayed = item.playCount > 0

            return (
              <Link
                key={item.songId + item.title}
                href={`/songs/${item.songId}`}
                className="group block rounded-3xl border border-border bg-card hover:border-primary/40 hover:shadow-[0_6px_18px_rgba(15,37,74,0.06)] p-5 transition-all shadow-xs"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  {/* Left: Icon Badge + Title + Artist + Recency */}
                  <div className="flex items-center gap-3.5 min-w-0 flex-1">
                    <div
                      className={`relative h-11 w-11 rounded-2xl flex items-center justify-center shrink-0 transition-colors ${
                        isPlayed
                          ? "bg-primary text-primary-foreground shadow-2xs"
                          : "bg-secondary text-muted-foreground"
                      }`}
                    >
                      {item.category === "joyful" ? (
                        <Sun className="w-4 h-4" />
                      ) : (
                        <Feather className="w-4 h-4" />
                      )}
                      <span className="absolute -top-1.5 -left-1.5 h-5 min-w-5 px-1 rounded-full bg-card border border-border text-[10px] font-extrabold text-foreground flex items-center justify-center shadow-2xs">
                        {idx + 1}
                      </span>
                    </div>

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-sm sm:text-base font-extrabold text-foreground group-hover:text-primary transition-colors truncate">
                          {item.title}
                        </h3>
                        {getRecencyBadge(item.daysSincePlayed)}
                      </div>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground flex-wrap">
                        <span className="truncate">{item.artist}</span>
                        <span>·</span>
                        <span className="font-semibold text-foreground/80">
                          Orig {item.originalKey}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Center: Play Frequency Visual Bar */}
                  <div className="w-full md:w-44 shrink-0 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-muted-foreground">Rotation Share</span>
                      <span className="font-extrabold text-foreground">
                        {item.playCount}× {item.playCount === 1 ? "play" : "plays"}
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-secondary overflow-hidden">
                      <div
                        style={{ width: `${barPercent}%` }}
                        className="h-full rounded-full bg-primary transition-all duration-500"
                      />
                    </div>
                  </div>

                  {/* Right: Stat Pill + Hover Arrow */}
                  <div className="hidden md:flex items-center gap-2 shrink-0">
                    <span className="h-8 w-8 rounded-full border border-border bg-secondary/50 group-hover:bg-primary group-hover:text-primary-foreground group-hover:border-primary flex items-center justify-center text-muted-foreground transition-all">
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>

                {/* Structured Bottom Meta Strip */}
                <div className="mt-4 pt-3 border-t border-border/70 flex items-center justify-between gap-3 flex-wrap text-[11px] text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5 font-medium shrink-0">
                    <Calendar className="w-3.5 h-3.5 text-muted-foreground" />
                    <span>
                      {item.lastPlayedDate ? `Last sung ${item.lastPlayedDate}` : "Not sung yet"}
                    </span>
                  </span>

                  {/* Paired Leader → Key Pills (clearly shows whose key is whose) */}
                  {item.leaderKeys && item.leaderKeys.length > 0 && (
                    <div className="flex items-center gap-2 flex-wrap">
                      {item.leaderKeys.map((lk, lkIdx) => (
                        <span
                          key={`${lk.leader}-${lk.key}-${lkIdx}`}
                          className="inline-flex items-center gap-1.5 pl-2.5 pr-1 py-0.5 rounded-full bg-secondary/60 border border-border text-foreground font-semibold"
                        >
                          <User className="w-3 h-3 text-muted-foreground shrink-0" />
                          <span>{lk.leader}</span>
                          <span className="px-2 py-0.5 rounded-full bg-primary text-primary-foreground text-[10px] font-extrabold leading-none">
                            Key {lk.key}
                          </span>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
