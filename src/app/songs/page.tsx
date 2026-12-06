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
        {/* Asymmetric Deep Navy Catalog Hero + Interactive 2x2 Bento Stats */}
        <div className="grid grid-cols-1 lg:grid-cols-[1.35fr_1fr] gap-4 items-stretch">
          {/* Left: Deep Navy Signature Catalog Hero with Integrated Search */}
          <div className="relative overflow-hidden rounded-3xl bg-[#0F254A] text-white p-6 sm:p-7 flex flex-col justify-between gap-6 shadow-sm">
            <div className="relative space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-semibold text-blue-100">
                <Music className="w-3 h-3" />
                <span>Master Song Catalog</span>
              </div>

              <div className="space-y-1.5">
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                  Song Library
                </h1>
                <p className="text-xs sm:text-sm text-blue-100/75 max-w-md leading-relaxed">
                  Browse original keys, BPM tempos, transposable chord sheets, and arrangement blueprints.
                </p>
              </div>

              <div className="flex items-center gap-2.5 flex-wrap pt-1">
                <Link
                  href="/songs/new"
                  className="inline-flex items-center justify-center gap-1.5 h-10 px-5 rounded-full bg-white text-[#0F254A] text-xs font-bold hover:bg-blue-50 transition shadow-xs"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add New Song</span>
                </Link>

                <Link
                  href="/analytics/songs"
                  className="inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-full bg-white/10 border border-white/15 hover:bg-white/20 text-xs font-semibold text-white transition"
                >
                  <BarChart3 className="h-3.5 w-3.5" />
                  <span>Analytics</span>
                </Link>
              </div>
            </div>

            {/* Integrated Search Bar inside Hero */}
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-blue-200/70" />
              <input
                type="text"
                placeholder="Search song title, artist, or language..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full h-11 pl-11 pr-10 rounded-full bg-white/10 border border-white/15 text-xs sm:text-sm text-white placeholder:text-blue-200/65 focus:outline-none focus:bg-white/15 focus:border-white/35 transition"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1 rounded-full text-blue-200 hover:text-white cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Right: Interactive 2x2 Clickable Catalog Bento Grid */}
          <div className="grid grid-cols-2 gap-3.5">
            {/* Tile 1: All Songs */}
            <button
              type="button"
              onClick={() => {
                setSelectedCategory("all")
                setSelectedKey("all")
              }}
              className={`text-left rounded-3xl border p-5 flex flex-col justify-between gap-4 transition cursor-pointer shadow-xs ${
                selectedCategory === "all" && selectedKey === "all"
                  ? "border-primary bg-card ring-2 ring-primary/10"
                  : "border-border bg-card hover:border-primary/40"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="h-9 w-9 rounded-2xl bg-primary text-primary-foreground flex items-center justify-center shadow-2xs">
                  <Music className="w-4 h-4" />
                </span>
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  Catalog
                </span>
              </div>
              <div>
                <div className="text-3xl font-extrabold tracking-tight text-foreground leading-none">
                  {songs.length}
                </div>
                <div className="text-xs font-bold text-foreground mt-1.5">All Songs</div>
                <div className="text-[11px] text-muted-foreground">Complete repertoire</div>
              </div>
            </button>

            {/* Tile 2: Joyful */}
            <button
              type="button"
              onClick={() => setSelectedCategory("joyful")}
              className={`text-left rounded-3xl border p-5 flex flex-col justify-between gap-4 transition cursor-pointer shadow-xs ${
                selectedCategory === "joyful"
                  ? "border-primary bg-card ring-2 ring-primary/10"
                  : "border-border bg-card hover:border-primary/40"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="h-9 w-9 rounded-2xl bg-primary text-primary-foreground flex items-center justify-center shadow-2xs">
                  <Sun className="w-4 h-4" />
                </span>
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  Fast
                </span>
              </div>
              <div>
                <div className="text-3xl font-extrabold tracking-tight text-foreground leading-none">
                  {joyfulCount}
                </div>
                <div className="text-xs font-bold text-foreground mt-1.5">Joyful Praise</div>
                <div className="text-[11px] text-muted-foreground">Upbeat openers</div>
              </div>
            </button>

            {/* Tile 3: Worship */}
            <button
              type="button"
              onClick={() => setSelectedCategory("worship")}
              className={`text-left rounded-3xl border p-5 flex flex-col justify-between gap-4 transition cursor-pointer shadow-xs ${
                selectedCategory === "worship"
                  ? "border-primary bg-card ring-2 ring-primary/10"
                  : "border-border bg-card hover:border-primary/40"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="h-9 w-9 rounded-2xl bg-primary text-primary-foreground flex items-center justify-center shadow-2xs">
                  <Feather className="w-4 h-4" />
                </span>
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  Slow
                </span>
              </div>
              <div>
                <div className="text-3xl font-extrabold tracking-tight text-foreground leading-none">
                  {worshipCount}
                </div>
                <div className="text-xs font-bold text-foreground mt-1.5">Worship Flow</div>
                <div className="text-[11px] text-muted-foreground">Adoration &amp; prayer</div>
              </div>
            </button>

            {/* Tile 4: Keys Available */}
            <button
              type="button"
              onClick={() => setSelectedKey("all")}
              className={`text-left rounded-3xl border p-5 flex flex-col justify-between gap-4 transition cursor-pointer shadow-xs ${
                selectedKey !== "all"
                  ? "border-primary bg-card ring-2 ring-primary/10"
                  : "border-border bg-card hover:border-primary/40"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="h-9 w-9 rounded-2xl bg-primary text-primary-foreground flex items-center justify-center shadow-2xs">
                  <Disc3 className="w-4 h-4" />
                </span>
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  {selectedKey === "all" ? "Keys" : `Key ${selectedKey}`}
                </span>
              </div>
              <div>
                <div className="text-3xl font-extrabold tracking-tight text-foreground leading-none">
                  {availableKeys.length}
                </div>
                <div className="text-xs font-bold text-foreground mt-1.5">Musical Keys</div>
                <div className="text-[11px] text-muted-foreground">
                  {selectedKey === "all" ? "Across catalog" : "Click to clear key"}
                </div>
              </div>
            </button>
          </div>
        </div>

        {/* Floating Key Filter Strip + Grid / List Toggle */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          {/* Interactive Key Filter Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            <button
              type="button"
              onClick={() => setSelectedKey("all")}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition shrink-0 cursor-pointer ${
                selectedKey === "all"
                  ? "bg-primary text-primary-foreground border-primary shadow-2xs"
                  : "bg-card border-border text-muted-foreground hover:text-foreground"
              }`}
            >
              All Keys
            </button>

            {availableKeys.map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setSelectedKey(selectedKey === k ? "all" : k)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold border transition shrink-0 cursor-pointer ${
                  selectedKey === k
                    ? "bg-primary text-primary-foreground border-primary shadow-2xs"
                    : "bg-card border-border text-foreground hover:bg-secondary"
                }`}
              >
                {k}
              </button>
            ))}
          </div>

          {/* Results Count */}
          <span className="text-xs font-medium text-muted-foreground shrink-0">
            Showing <strong className="text-foreground">{filteredSongs.length}</strong> of{" "}
            {songs.length} songs
          </span>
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
