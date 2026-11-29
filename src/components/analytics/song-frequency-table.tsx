"use client"

import { useState, useMemo } from "react"
import Link from "next/link"
import type { SongPlayStat } from "@/lib/analytics"
import {
  Search,
  Sun,
  Feather,
  Calendar,
  Users,
  ArrowUpDown,
  Music,
} from "lucide-react"

export interface SongFrequencyTableProps {
  stats: SongPlayStat[]
}

export function SongFrequencyTable({ stats }: SongFrequencyTableProps) {
  const [search, setSearch] = useState("")
  const [categoryFilter, setCategoryFilter] = useState<"all" | "joyful" | "worship">("all")
  const [sortBy, setSortBy] = useState<"most_played" | "most_recent" | "least_recent">("most_played")

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()

    return stats
      .filter((s) => {
        if (categoryFilter !== "all" && s.category !== categoryFilter) return false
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
        // least_recent
        const da = a.daysSincePlayed ?? 9999
        const db = b.daysSincePlayed ?? 9999
        return db - da
      })
  }, [stats, search, categoryFilter, sortBy])

  const getRecencyBadge = (days: number | null) => {
    if (days === null) {
      return (
        <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] font-semibold">
          Never Played
        </span>
      )
    }
    if (days <= 14) {
      return (
        <span className="px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-semibold">
          Recent · {days}d ago
        </span>
      )
    }
    if (days >= 45) {
      return (
        <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] font-semibold">
          Fresh · {days}d ago
        </span>
      )
    }
    return (
      <span className="px-2.5 py-0.5 rounded-full bg-secondary border border-border text-muted-foreground text-[10px] font-semibold">
        {days}d ago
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
              onChange={(e) => setSortBy(e.target.value as "most_played" | "most_recent" | "least_recent")}
              className="h-10 pl-8 pr-4 rounded-full border border-border bg-card text-xs font-semibold text-foreground focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer"
            >
              <option value="most_played">Most Played</option>
              <option value="most_recent">Recently Sung</option>
              <option value="least_recent">Due for Rotation</option>
            </select>
          </div>
        </div>
      </div>

      {/* Song Rows */}
      {filtered.length === 0 ? (
        <div className="text-center py-12 rounded-3xl border border-dashed border-border bg-card text-xs text-muted-foreground">
          No songs match the selected filters.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => (
            <Link
              key={item.songId + item.title}
              href={`/songs/${item.songId}`}
              className="block rounded-3xl border border-border bg-card hover:border-primary/35 p-5 transition shadow-xs"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    {item.category === "joyful" ? (
                      <Sun className="w-3.5 h-3.5 text-foreground shrink-0" />
                    ) : (
                      <Feather className="w-3.5 h-3.5 text-foreground shrink-0" />
                    )}
                    <h3 className="text-sm font-bold text-foreground">{item.title}</h3>
                    <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-secondary border border-border text-muted-foreground font-semibold">
                      Orig: {item.originalKey}
                    </span>
                    {getRecencyBadge(item.daysSincePlayed)}
                  </div>

                  <p className="text-xs text-muted-foreground pl-5">{item.artist}</p>
                </div>

                {/* Right stats */}
                <div className="flex items-center gap-3.5 shrink-0 text-xs pl-5 sm:pl-0">
                  {item.leadersUsed.length > 0 && (
                    <div className="hidden md:flex items-center gap-1.5 text-muted-foreground">
                      <Users className="w-3.5 h-3.5 text-muted-foreground" />
                      <span className="font-medium">{item.leadersUsed.join(", ")}</span>
                    </div>
                  )}

                  {item.keysUsed.length > 0 && (
                    <div className="flex items-center gap-1 text-[11px] font-semibold text-muted-foreground">
                      <Music className="w-3 h-3" />
                      <span>{item.keysUsed.join(", ")}</span>
                    </div>
                  )}

                  <div className="px-3.5 py-1.5 rounded-full bg-secondary border border-border text-foreground font-bold text-xs min-w-[82px] text-center">
                    {item.playCount}× played
                  </div>
                </div>
              </div>

              {item.lastPlayedDate && (
                <div className="mt-3 pt-2.5 border-t border-border/70 flex items-center justify-between text-[11px] text-muted-foreground">
                  <span className="flex items-center gap-1.5">
                    <Calendar className="w-3 h-3" />
                    <span>Last sung: {item.lastPlayedDate}</span>
                  </span>
                  {item.leadersUsed.length > 0 && (
                    <span className="md:hidden">Led by: {item.leadersUsed.join(", ")}</span>
                  )}
                </div>
              )}
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
