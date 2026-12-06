"use client"

import { useState, useEffect, useMemo } from "react"
import Link from "next/link"
import { AppShell } from "@/components/layout/app-shell"
import { getSongs } from "@/lib/songs"
import type { Song, SongCategory } from "@/types/database"
import {
  Music,
  Plus,
  Search,
  Sun,
  Feather,
  ArrowUpRight,
  Clock,
  X,
  Loader2,
  BarChart3,
  LayoutGrid,
  List,
  Disc3,
} from "lucide-react"

export default function SongsPage() {
  const [songs, setSongs] = useState<Song[]>([])
  const [loading, setLoading] = useState(true)

  // Filters & view mode
  const [search, setSearch] = useState("")
  const [selectedCategory, setSelectedCategory] = useState<SongCategory | "all">("all")
  const [selectedKey, setSelectedKey] = useState<string>("all")
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid")

  useEffect(() => {
    async function load() {
      try {
        const data = await getSongs()
        setSongs(data)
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

          {/* Results Count + Grid / List Switcher */}
          <div className="flex items-center justify-between sm:justify-end gap-2.5 shrink-0">
            <span className="text-xs font-medium text-muted-foreground">
              Showing <strong className="text-foreground">{filteredSongs.length}</strong> of{" "}
              {songs.length}
            </span>

            <div className="inline-flex items-center rounded-full border border-border bg-card p-1 shadow-2xs">
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                aria-label="Grid view"
                className={`p-1.5 rounded-full transition cursor-pointer ${
                  viewMode === "grid"
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode("list")}
                aria-label="List view"
                className={`p-1.5 rounded-full transition cursor-pointer ${
                  viewMode === "list"
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <List className="w-3.5 h-3.5" />
              </button>
            </div>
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
        ) : viewMode === "grid" ? (
          /* Die-Cut Sheet-Music Folder Catalog (3-Column Architectural Binder Grid) */
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 pt-1">
            {filteredSongs.map((song, idx) => {
              const isJoyful = song.category === "joyful"
              const bpmValue = song.bpm || 90
              const tempoPct = Math.max(
                10,
                Math.min(92, Math.round(((bpmValue - 55) / (145 - 55)) * 82 + 10))
              )
              const structure = song.default_structure || []
              const visibleSections = structure.slice(0, 3)
              const extraSections = Math.max(0, structure.length - visibleSections.length)

              return (
                <Link
                  key={song.id}
                  href={`/songs/${song.id}`}
                  className="group flex flex-col transition-transform duration-200 hover:-translate-y-0.5"
                >
                  {/* Raised Die-Cut Folder Tab Row */}
                  <div className="flex items-end justify-between gap-2 pr-2">
                    <div className="inline-flex items-center gap-2 h-8 px-4 rounded-t-2xl bg-[#0F254A] text-white shadow-2xs">
                      <span className="text-[11px] font-black tracking-wide">
                        Key {song.original_key}
                      </span>
                      <span className="h-3 w-px bg-white/20" />
                      <span className="text-[10px] font-bold tracking-wider text-blue-200/80">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                    </div>

                    <span className="pb-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground truncate">
                      {song.language} · {isJoyful ? "Joyful" : "Worship"}
                    </span>
                  </div>

                  {/* Seamless White Sheet-Music Folder Body */}
                  <div className="flex-1 rounded-b-3xl rounded-tr-3xl rounded-tl-none border border-border bg-card group-hover:border-primary/50 group-hover:shadow-[0_12px_28px_rgba(15,37,74,0.08)] p-5 sm:p-6 shadow-xs transition-all flex flex-col justify-between gap-5">
                    {/* Title, Artist & Action Arrow */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 space-y-1">
                        <h2 className="font-extrabold text-base sm:text-lg tracking-tight text-foreground group-hover:text-primary transition-colors truncate">
                          {song.title}
                        </h2>
                        <p className="text-xs font-medium text-muted-foreground truncate">
                          {song.artist}
                        </p>
                      </div>

                      <span className="h-8 w-8 rounded-full border border-border bg-secondary/40 group-hover:bg-primary group-hover:text-primary-foreground group-hover:border-primary flex items-center justify-center text-muted-foreground transition-all shrink-0">
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </span>
                    </div>

                    {/* Arrangement Micro-Blueprint Strip */}
                    {visibleSections.length > 0 && (
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {visibleSections.map((sec, sIdx) => (
                          <span
                            key={sec.id || sIdx}
                            className="px-2.5 py-0.5 rounded-full bg-secondary/70 border border-border/70 text-[10px] font-semibold text-foreground"
                          >
                            {sec.name}
                          </span>
                        ))}
                        {extraSections > 0 && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold text-muted-foreground">
                            +{extraSections}
                          </span>
                        )}
                      </div>
                    )}

                    {/* Bottom Precision Tempo Ruler */}
                    <div className="pt-3.5 border-t border-border/70 flex items-center gap-3">
                      <div className="relative h-1.5 flex-1 rounded-full bg-secondary flex items-center">
                        <div
                          style={{ width: `${tempoPct}%` }}
                          className="h-full rounded-full bg-[#0F254A]/20 group-hover:bg-[#0F254A]/35 transition-colors"
                        />
                        <span
                          style={{ left: `calc(${tempoPct}% - 4px)` }}
                          className="absolute h-2.5 w-2.5 rounded-full bg-[#0F254A] ring-2 ring-card shadow-2xs"
                        />
                      </div>
                      <span className="text-[11px] font-extrabold text-foreground shrink-0">
                        {song.bpm ? `${song.bpm} BPM` : "Free"}
                      </span>
                    </div>
                  </div>
                </Link>
              )
            })}
          </div>
        ) : (
          /* Clean Studio Master Sheet List View (Zero Icon Clutter) */
          <div className="rounded-3xl border border-border bg-card overflow-hidden shadow-xs divide-y divide-border/70">
            {filteredSongs.map((song, idx) => {
              const isJoyful = song.category === "joyful"
              return (
                <Link
                  key={song.id}
                  href={`/songs/${song.id}`}
                  className="group flex items-center justify-between gap-4 px-5 py-3.5 hover:bg-secondary/30 transition-colors"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span className="text-[11px] font-extrabold text-muted-foreground w-6 shrink-0">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-sm text-foreground group-hover:text-primary transition-colors truncate">
                          {song.title}
                        </span>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground/80">
                          {song.language}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground truncate">{song.artist}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className="hidden md:inline-block text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                      {isJoyful ? "Joyful" : "Worship"}
                    </span>
                    {song.bpm && (
                      <span className="hidden sm:inline-block text-xs text-muted-foreground font-semibold min-w-[60px] text-right">
                        {song.bpm} BPM
                      </span>
                    )}
                    <span className="h-8 w-8 rounded-full bg-primary text-primary-foreground text-xs font-extrabold flex items-center justify-center shadow-2xs">
                      {song.original_key}
                    </span>
                    <ArrowUpRight className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
                  </div>
                </Link>
              )
            })}
          </div>
        )}
      </div>
    </AppShell>
  )
}
