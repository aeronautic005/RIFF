"use client"

import { useState, useEffect, useMemo } from "react"
import Link from "next/link"
import { AppShell } from "@/components/layout/app-shell"
import { getSongs } from "@/lib/songs"
import { getSongPlayStats, type SongPlayStat } from "@/lib/analytics"
import { SongStudioInspector } from "@/components/songs/song-studio-inspector"
import type { Song, SongCategory } from "@/types/database"
import {
  Music,
  Plus,
  Search,
  Sun,
  Feather,
  X,
  Loader2,
  BarChart3,
  Disc3,
} from "lucide-react"

export default function SongsPage() {
  const [songs, setSongs] = useState<Song[]>([])
  const [playStats, setPlayStats] = useState<SongPlayStat[]>([])
  const [loading, setLoading] = useState(true)

  // Filters & interactive preview studio state
  const [search, setSearch] = useState("")
  const [selectedCategory, setSelectedCategory] = useState<SongCategory | "all">("all")
  const [selectedKey, setSelectedKey] = useState<string>("all")
  const [activeSongId, setActiveSongId] = useState<string | null>(null)

  useEffect(() => {
    async function load() {
      try {
        const [data, statsData] = await Promise.all([getSongs(), getSongPlayStats()])
        setSongs(data)
        setPlayStats(statsData)
      } catch (err) {
        console.error("Failed to fetch songs:", err)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  const filteredSongs = useMemo(() => {
    return songs.filter((song) => {
      if (selectedCategory !== "all" && song.category !== selectedCategory) {
        return false
      }
      if (selectedKey !== "all" && song.original_key !== selectedKey) {
        return false
      }
      if (search.trim()) {
        const q = search.toLowerCase()
        const matchTitle = song.title.toLowerCase().includes(q)
        const matchArtist = song.artist.toLowerCase().includes(q)
        const matchLang = (song.language || "").toLowerCase().includes(q)
        if (!matchTitle && !matchArtist && !matchLang) return false
      }
      return true
    })
  }, [songs, search, selectedCategory, selectedKey])

  const availableKeys = useMemo(() => {
    const keys = new Set(songs.map((s) => s.original_key))
    return Array.from(keys).sort()
  }, [songs])

  const joyfulCount = useMemo(
    () => songs.filter((s) => s.category === "joyful").length,
    [songs]
  )
  const worshipCount = useMemo(
    () => songs.filter((s) => s.category === "worship").length,
    [songs]
  )

  const activeSong = useMemo(() => {
    if (filteredSongs.length === 0) return null
    if (activeSongId) {
      const found = filteredSongs.find((s) => s.id === activeSongId)
      if (found) return found
    }
    return filteredSongs[0]
  }, [filteredSongs, activeSongId])

  const activePlayStat = useMemo(() => {
    if (!activeSong) return null
    return (
      playStats.find(
        (ps) =>
          ps.songId === activeSong.id ||
          ps.title.toLowerCase() === activeSong.title.toLowerCase()
      ) || null
    )
  }, [activeSong, playStats])

  return (
    <AppShell>
      <div className="space-y-5 pb-8">
        {/* Clean Typographic Page Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
              Song Library
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground">
              Browse original keys, tempos, chord sheets, and arrangement blueprints.
            </p>
            <div className="flex items-center gap-3 pt-1 text-xs text-muted-foreground tabular-nums flex-wrap">
              <span>
                <strong className="font-semibold text-foreground">{songs.length}</strong> songs
              </span>
              <span className="text-border">·</span>
              <span>
                <strong className="font-semibold text-foreground">{joyfulCount}</strong> joyful
              </span>
              <span className="text-border">·</span>
              <span>
                <strong className="font-semibold text-foreground">{worshipCount}</strong> worship
              </span>
              <span className="text-border">·</span>
              <span>
                <strong className="font-semibold text-foreground">{availableKeys.length}</strong> keys
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap shrink-0">
            <Link
              href="/analytics/songs"
              className="inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-full border border-border bg-card hover:bg-secondary text-xs font-semibold text-foreground transition"
            >
              <BarChart3 className="h-3.5 w-3.5 text-muted-foreground" />
              <span>Analytics</span>
            </Link>

            <Link
              href="/songs/new"
              className="inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-full bg-primary text-primary-foreground text-xs font-semibold hover:opacity-90 transition"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add New Song</span>
            </Link>
          </div>
        </div>

        {/* Single Unified Search, Category & Key Filter Toolbar */}
        <div className="rounded-2xl border border-border bg-card p-3.5 space-y-3">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search song title, artist, or language..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full h-9 pl-9 pr-9 rounded-xl border border-border bg-background text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-full text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {/* Category Segmented Filter */}
            <div className="inline-flex items-center rounded-xl border border-border bg-background p-0.5 text-xs shrink-0 self-start sm:self-auto">
              {(
                [
                  { id: "all", label: "All" },
                  { id: "joyful", label: "Joyful" },
                  { id: "worship", label: "Worship" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSelectedCategory(tab.id)}
                  className={`px-3 py-1 rounded-lg font-semibold transition cursor-pointer ${
                    selectedCategory === tab.id
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-2.5 border-t border-border/70">
            {/* Key Filter Chips */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:pb-0">
              <button
                type="button"
                onClick={() => setSelectedKey("all")}
                className={`px-3 py-1 rounded-full text-xs font-semibold border transition shrink-0 cursor-pointer ${
                  selectedKey === "all"
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-background border-border text-muted-foreground hover:text-foreground"
                }`}
              >
                All Keys
              </button>

              {availableKeys.map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setSelectedKey(selectedKey === k ? "all" : k)}
                  className={`px-2.5 py-1 rounded-full text-xs font-mono font-bold border transition shrink-0 cursor-pointer ${
                    selectedKey === k
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-background border-border text-foreground hover:bg-secondary"
                  }`}
                >
                  {k}
                </button>
              ))}
            </div>

            {/* Results Count */}
            <span className="text-[11px] font-medium text-muted-foreground shrink-0 tabular-nums">
              Showing <strong className="text-foreground">{filteredSongs.length}</strong> of{" "}
              {songs.length} songs
            </span>
          </div>
        </div>

        {/* Songs Display */}
        {loading ? (
          <div className="flex h-48 items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : filteredSongs.length === 0 ? (
          <div className="text-center py-14 p-6 rounded-3xl border border-dashed border-border bg-card space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-secondary text-muted-foreground flex items-center justify-center mx-auto">
              <Music className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <h3 className="font-bold text-base text-foreground">No songs found</h3>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                No songs match your current search, category, or key filter.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setSearch("")
                setSelectedCategory("all")
                setSelectedKey("all")
              }}
              className="inline-flex items-center px-4 py-2 rounded-full bg-primary text-primary-foreground text-xs font-semibold hover:opacity-90 transition cursor-pointer"
            >
              Reset all filters
            </button>
          </div>
        ) : (
          /* Interactive Split-Studio Songbook: Index Shelf (Left) + Live Inspector & Key Transposer (Right) */
          <div className="grid grid-cols-1 lg:grid-cols-[1.08fr_0.92fr] gap-5 items-start">
            {/* LEFT: Clean Architectural Song Index Shelf (No Card Grid) */}
            <div className="rounded-3xl border border-border bg-card overflow-hidden shadow-xs">
              <div className="px-5 py-3.5 border-b border-border/70 bg-secondary/25 flex items-center justify-between text-[10px] font-extrabold uppercase tracking-[0.14em] text-muted-foreground">
                <span>Catalog Index</span>
                <span>Tempo · Key</span>
              </div>

              <div className="divide-y divide-border/60">
                {filteredSongs.map((song, idx) => {
                  const isSelected = activeSong?.id === song.id
                  const isJoyful = song.category === "joyful"

                  return (
                    <button
                      key={song.id}
                      type="button"
                      onClick={() => setActiveSongId(song.id)}
                      className={`w-full text-left px-5 py-3.5 flex items-center justify-between gap-3 transition-colors cursor-pointer relative ${
                        isSelected
                          ? "bg-[#0F254A]/[0.06]"
                          : "hover:bg-secondary/35"
                      }`}
                    >
                      {isSelected && (
                        <span className="absolute left-0 top-2.5 bottom-2.5 w-1 rounded-r-full bg-[#0F254A]" />
                      )}

                      <div className="flex items-center gap-3.5 min-w-0">
                        <span
                          className={`text-[11px] font-extrabold w-6 shrink-0 ${
                            isSelected ? "text-[#0F254A]" : "text-muted-foreground"
                          }`}
                        >
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span
                              className={`text-sm font-bold truncate ${
                                isSelected ? "text-[#0F254A]" : "text-foreground"
                              }`}
                            >
                              {song.title}
                            </span>
                            <span className="hidden sm:inline text-[9px] font-bold uppercase tracking-wider text-muted-foreground/80">
                              {isJoyful ? "Joyful" : "Worship"}
                            </span>
                          </div>
                          <p className="text-xs text-muted-foreground truncate">
                            {song.artist} · {song.language}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        {song.bpm && (
                          <span className="hidden sm:inline text-[11px] font-semibold text-muted-foreground">
                            {song.bpm} BPM
                          </span>
                        )}
                        <span
                          className={`h-8 w-8 rounded-full text-xs font-extrabold flex items-center justify-center transition-colors ${
                            isSelected
                              ? "bg-[#0F254A] text-white shadow-xs"
                              : "bg-secondary text-foreground"
                          }`}
                        >
                          {song.original_key}
                        </span>
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* RIGHT: Sculptural Turntable Key Disc & Live Tempo Studio Inspector */}
            {activeSong && (
              <SongStudioInspector song={activeSong} playStat={activePlayStat} />
            )}
          </div>
        )}
      </div>
    </AppShell>
  )
}
