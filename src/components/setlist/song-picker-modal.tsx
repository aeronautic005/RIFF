"use client"

import { useState, useEffect, useMemo } from "react"
import { getSongs } from "@/lib/songs"
import { getSongPlayStats, type SongPlayStat } from "@/lib/analytics"
import type { Song, SongCategory } from "@/types/database"
import { Search, Plus, X, Music, Sun, Feather, Check, AlertTriangle } from "lucide-react"

interface SongPickerModalProps {
  isOpen: boolean
  onClose: () => void
  onSelectSong: (song: Song) => void
  alreadySelectedIds: string[]
  suggestedCategory?: SongCategory
}

export function SongPickerModal({
  isOpen,
  onClose,
  onSelectSong,
  alreadySelectedIds,
  suggestedCategory,
}: SongPickerModalProps) {
  const [songs, setSongs] = useState<Song[]>([])
  const [playStats, setPlayStats] = useState<SongPlayStat[]>([])
  const [search, setSearch] = useState("")
  const [categoryFilter, setCategoryFilter] = useState<SongCategory | "all">(
    suggestedCategory || "all"
  )

  useEffect(() => {
    if (suggestedCategory) {
      setCategoryFilter(suggestedCategory)
    }
  }, [suggestedCategory, isOpen])

  useEffect(() => {
    async function load() {
      const [data, stats] = await Promise.all([getSongs(), getSongPlayStats()])
      setSongs(data)
      setPlayStats(stats)
    }
    if (isOpen) {
      load()
    }
  }, [isOpen])

  const statsByTitle = useMemo(() => {
    const map = new Map<string, SongPlayStat>()
    for (const st of playStats) {
      map.set(st.title.toLowerCase(), st)
    }
    return map
  }, [playStats])

  const filtered = useMemo(() => {
    return songs.filter((s) => {
      if (categoryFilter !== "all" && s.category !== categoryFilter) return false
      if (search.trim()) {
        const q = search.toLowerCase()
        return s.title.toLowerCase().includes(q) || s.artist.toLowerCase().includes(q)
      }
      return true
    })
  }, [songs, search, categoryFilter])

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#071327]/55 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="w-full max-w-lg rounded-2xl border border-border bg-card shadow-2xl flex flex-col max-h-[85vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-border/80">
          <div className="flex items-center gap-2">
            <Music className="h-4 w-4 text-primary" />
            <h3 className="font-bold text-sm text-primary">Select Song from Library</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close song picker"
            className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Search & Category Filter Bar */}
        <div className="px-5 py-3.5 border-b border-border/70 space-y-2.5 bg-secondary/25">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search title or artist..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full h-9 pl-9 pr-3 rounded-xl border border-border bg-card text-xs focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setCategoryFilter("all")}
              className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                categoryFilter === "all"
                  ? "bg-primary text-primary-foreground"
                  : "border border-border bg-card text-muted-foreground hover:text-foreground"
              }`}
            >
              All
            </button>
            <button
              type="button"
              onClick={() => setCategoryFilter("joyful")}
              className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                categoryFilter === "joyful"
                  ? "bg-primary text-primary-foreground"
                  : "border border-border bg-card text-muted-foreground hover:text-foreground"
              }`}
            >
              <Sun className="h-3 w-3" />
              <span>Joyful</span>
            </button>
            <button
              type="button"
              onClick={() => setCategoryFilter("worship")}
              className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                categoryFilter === "worship"
                  ? "bg-primary text-primary-foreground"
                  : "border border-border bg-card text-muted-foreground hover:text-foreground"
              }`}
            >
              <Feather className="h-3 w-3" />
              <span>Worship</span>
            </button>
          </div>
        </div>

        {/* Flattened 1px-Divided Song List with Rotation Warnings */}
        <div className="overflow-y-auto flex-1 divide-y divide-border/70">
          {filtered.length === 0 ? (
            <div className="py-12 text-center text-xs text-muted-foreground">
              No matching songs found.
            </div>
          ) : (
            filtered.map((song) => {
              const isSelected = alreadySelectedIds.includes(song.id)
              const stat = statsByTitle.get(song.title.toLowerCase())
              const daysAgo = stat?.daysSincePlayed ?? null
              const isHoldOff = daysAgo !== null && daysAgo <= 14

              return (
                <div
                  key={song.id}
                  className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-secondary/35 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-xs text-foreground truncate">
                        {song.title}
                      </span>
                      <span className="text-[11px] font-mono font-bold text-primary">
                        Key {song.original_key}
                      </span>
                      {isHoldOff && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-semibold">
                          <AlertTriangle className="h-2.5 w-2.5" />
                          <span>Hold Off · Sung {daysAgo}d ago</span>
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground mt-0.5">
                      <span className="truncate">{song.artist}</span>
                      {!isHoldOff && daysAgo !== null && (
                        <>
                          <span className="text-border">·</span>
                          <span className="shrink-0 tabular-nums">Sung {daysAgo}d ago</span>
                        </>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={isSelected}
                    onClick={() => {
                      onSelectSong(song)
                      onClose()
                    }}
                    className={`inline-flex items-center gap-1 h-8 px-3 rounded-full text-xs font-semibold shrink-0 transition-colors ${
                      isSelected
                        ? "bg-secondary text-muted-foreground cursor-not-allowed"
                        : "bg-primary text-primary-foreground hover:opacity-90 cursor-pointer"
                    }`}
                  >
                    {isSelected ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        <span>Added</span>
                      </>
                    ) : (
                      <>
                        <Plus className="h-3.5 w-3.5" />
                        <span>Add</span>
                      </>
                    )}
                  </button>
                </div>
              )
            })
          )}
        </div>
      </div>
    </div>
  )
}
