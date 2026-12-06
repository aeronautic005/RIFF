"use client"

import { useState, useEffect, useMemo } from "react"
import Link from "next/link"
import type { Song } from "@/types/database"
import { StructureMap } from "@/components/structure/structure-map"
import {
  ArrowUpRight,
  ExternalLink,
  Minus,
  Plus,
  RotateCcw,
  Sliders,
  Play,
  Square,
} from "lucide-react"

const CHROMATIC_KEYS = ["C", "Db", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"]

function transposeKeyName(baseKey: string, semitones: number): string {
  const cleaned = baseKey.trim()
  const isMinor = cleaned.endsWith("m")
  const root = isMinor ? cleaned.slice(0, -1) : cleaned
  const alias: Record<string, string> = {
    "C#": "Db",
    "D#": "Eb",
    Gb: "F#",
    "G#": "Ab",
    "A#": "Bb",
  }
  const normalized = alias[root] || root
  const idx = CHROMATIC_KEYS.indexOf(normalized)
  if (idx === -1) return baseKey
  const nextIdx = (idx + semitones + 120) % 12
  return CHROMATIC_KEYS[nextIdx] + (isMinor ? "m" : "")
}

interface SongStudioInspectorProps {
  song: Song
}

export function SongStudioInspector({ song }: SongStudioInspectorProps) {
  const [transposeOffset, setTransposeOffset] = useState(0)
  const [isPulsingBpm, setIsPulsingBpm] = useState(false)
  const [beatFlash, setBeatFlash] = useState(false)
  const [activeTab, setActiveTab] = useState<"lyrics" | "transpose">("lyrics")

  // Reset transposer and tempo pulse whenever the selected song changes
  useEffect(() => {
    setTransposeOffset(0)
    setIsPulsingBpm(false)
    setBeatFlash(false)
  }, [song.id])

  // Real-time visual BPM tempo pulse at exact song BPM
  useEffect(() => {
    if (!isPulsingBpm || !song.bpm) {
      setBeatFlash(false)
      return
    }
    const intervalMs = Math.max(250, Math.round(60000 / song.bpm))
    let timeoutId: ReturnType<typeof setTimeout> | null = null

    const triggerBeat = () => {
      setBeatFlash(true)
      timeoutId = setTimeout(() => setBeatFlash(false), Math.min(180, intervalMs * 0.35))
    }

    triggerBeat()
    const id = setInterval(triggerBeat, intervalMs)
    return () => {
      clearInterval(id)
      if (timeoutId) clearTimeout(timeoutId)
    }
  }, [isPulsingBpm, song.bpm])

  const previewKey = transposeKeyName(song.original_key, transposeOffset)
  const isJoyful = song.category === "joyful"

  const lyricSnippetLines = useMemo(() => {
    if (!song.lyrics) return []
    return song.lyrics
      .split("\n")
      .map((line: string) => line.trimEnd())
      .filter((line: string) => line.trim().length > 0)
      .slice(0, 6)
  }, [song.lyrics])

  const quickSemitones = [-3, -2, -1, 0, 1, 2, 3]

  return (
    <div className="rounded-3xl border border-border bg-card overflow-hidden shadow-xs flex flex-col">
      {/* TOP STAGE: Sculptural Key Disc + Editorial Song Spotlight */}
      <div className="p-6 sm:p-7 space-y-6 border-b border-border/70">
        <div className="flex items-center gap-5">
          {/* Tactile Sculpted Vinyl Key Disc with Live BPM Pulse Ring */}
          <div className="relative h-24 w-24 shrink-0 flex items-center justify-center select-none">
            {/* Subtle outer tempo pulse halo */}
            <span
              className={`pointer-events-none absolute inset-0 rounded-full border-2 border-[#0F254A] transition-all duration-150 ${
                beatFlash ? "scale-110 opacity-35" : "scale-100 opacity-0"
              }`}
            />
            <div
              className={`relative h-24 w-24 rounded-full bg-[#0F254A] text-white flex flex-col items-center justify-center shadow-[0_10px_24px_rgba(15,37,74,0.22)] transition-transform duration-150 ${
                beatFlash ? "scale-[1.03]" : "scale-100"
              }`}
            >
              {/* Concentric studio vinyl groove rings */}
              <span className="pointer-events-none absolute inset-2 rounded-full border border-white/10" />
              <span className="pointer-events-none absolute inset-4 rounded-full border border-white/8" />

              <span className="relative text-[9px] font-bold uppercase tracking-[0.18em] text-blue-200/75 leading-none">
                {transposeOffset === 0 ? "Key" : transposeOffset > 0 ? `+${transposeOffset}` : transposeOffset}
              </span>
              <span className="relative text-3xl font-black tracking-tight text-white leading-none mt-1">
                {previewKey}
              </span>
            </div>
          </div>

          {/* Song Editorial Identity */}
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-muted-foreground">
                {song.language} · {isJoyful ? "Joyful Praise" : "Worship Flow"}
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight text-foreground leading-tight">
              {song.title}
            </h2>
            <p className="text-xs sm:text-sm font-medium text-muted-foreground truncate">
              {song.artist}
            </p>
          </div>
        </div>

        {/* Tactile Studio Control Bar: Instant Key Stepper + Live Visual Tempo Pulse */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {/* Instant Key Stepper */}
          <div className="rounded-2xl bg-secondary/45 border border-border/80 px-3.5 py-2.5 flex items-center justify-between gap-2">
            <div className="leading-tight">
              <div className="text-[9px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                Transpose
              </div>
              <div className="text-xs font-extrabold text-foreground mt-0.5">
                {transposeOffset === 0 ? `Orig ${song.original_key}` : `Key ${previewKey}`}
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setTransposeOffset((v) => v - 1)}
                aria-label="Transpose down half step"
                className="h-7 w-7 rounded-full border border-border bg-card hover:bg-primary hover:text-primary-foreground hover:border-primary text-foreground flex items-center justify-center transition cursor-pointer"
              >
                <Minus className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => setTransposeOffset((v) => v + 1)}
                aria-label="Transpose up half step"
                className="h-7 w-7 rounded-full border border-border bg-card hover:bg-primary hover:text-primary-foreground hover:border-primary text-foreground flex items-center justify-center transition cursor-pointer"
              >
                <Plus className="w-3 h-3" />
              </button>
              {transposeOffset !== 0 && (
                <button
                  type="button"
                  onClick={() => setTransposeOffset(0)}
                  aria-label="Reset key"
                  title="Reset to original key"
                  className="h-7 w-7 rounded-full bg-primary text-primary-foreground flex items-center justify-center hover:opacity-90 transition cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>

          {/* Live Visual Tempo Pulse Button */}
          <button
            type="button"
            disabled={!song.bpm}
            onClick={() => setIsPulsingBpm((p) => !p)}
            className={`rounded-2xl border px-3.5 py-2.5 flex items-center justify-between gap-2 text-left transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
              isPulsingBpm
                ? "bg-[#0F254A] border-[#0F254A] text-white shadow-xs"
                : "bg-secondary/45 border-border/80 text-foreground hover:border-primary/40"
            }`}
          >
            <div className="leading-tight">
              <div
                className={`text-[9px] font-bold uppercase tracking-[0.14em] ${
                  isPulsingBpm ? "text-blue-200/75" : "text-muted-foreground"
                }`}
              >
                {isPulsingBpm ? "Feeling Tempo" : "Tempo Pulse"}
              </div>
              <div className="text-xs font-extrabold mt-0.5 inline-flex items-center gap-1.5">
                <span>{song.bpm ? `${song.bpm} BPM` : "Free Tempo"}</span>
                {isPulsingBpm && (
                  <span
                    className={`h-2 w-2 rounded-full transition-all duration-100 ${
                      beatFlash ? "bg-emerald-400 scale-125" : "bg-white/30 scale-90"
                    }`}
                  />
                )}
              </div>
            </div>

            <span
              className={`h-7 w-7 rounded-full flex items-center justify-center shrink-0 transition ${
                isPulsingBpm
                  ? "bg-white/15 text-white"
                  : "bg-card border border-border text-primary"
              }`}
            >
              {isPulsingBpm ? (
                <Square className="w-3 h-3 fill-current" />
              ) : (
                <Play className="w-3 h-3 fill-current ml-0.5" />
              )}
            </span>
          </button>
        </div>
      </div>

      {/* MIDDLE: Arrangement Blueprint + Tabbed Quick Drawer */}
      <div className="p-6 space-y-5">
        {/* Arrangement Blueprint */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-muted-foreground">
              Arrangement Blueprint
            </span>
            <span className="text-[11px] font-semibold text-muted-foreground">
              {(song.default_structure || []).length} sections
            </span>
          </div>

          {song.default_structure && song.default_structure.length > 0 ? (
            <StructureMap sections={song.default_structure} size="sm" bpm={song.bpm} />
          ) : (
            <p className="text-xs text-muted-foreground">
              No arrangement blueprint configured yet.
            </p>
          )}
        </div>

        {/* Clean Segmented Sub-Tab Switcher (Lyrics vs Quick Key Matrix) */}
        <div className="pt-4 border-t border-border/70 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center rounded-full border border-border bg-secondary/40 p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => setActiveTab("lyrics")}
                className={`px-3 py-1 rounded-full font-bold transition cursor-pointer ${
                  activeTab === "lyrics"
                    ? "bg-card text-foreground shadow-2xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Sheet Preview
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("transpose")}
                className={`px-3 py-1 rounded-full font-bold transition cursor-pointer ${
                  activeTab === "transpose"
                    ? "bg-card text-foreground shadow-2xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Quick Keys
              </button>
            </div>
          </div>

          {activeTab === "lyrics" ? (
            lyricSnippetLines.length > 0 ? (
              <pre className="p-3.5 rounded-2xl bg-secondary/35 border border-border/70 text-[11px] font-mono text-foreground leading-relaxed overflow-x-auto whitespace-pre-wrap">
                {lyricSnippetLines.join("\n")}
              </pre>
            ) : (
              <div className="p-4 rounded-2xl bg-secondary/30 border border-dashed border-border text-xs text-muted-foreground">
                Open the chord sheet to view or edit full lyrics and chord progressions.
              </div>
            )
          ) : (
            <div className="grid grid-cols-7 gap-1.5">
              {quickSemitones.map((semi) => {
                const keyLabel = transposeKeyName(song.original_key, semi)
                const isActive = transposeOffset === semi
                return (
                  <button
                    key={semi}
                    type="button"
                    onClick={() => setTransposeOffset(semi)}
                    className={`py-2.5 rounded-2xl border text-center transition cursor-pointer ${
                      isActive
                        ? "bg-[#0F254A] border-[#0F254A] text-white shadow-2xs"
                        : "bg-secondary/35 border-border/80 text-foreground hover:border-primary/40"
                    }`}
                  >
                    <div className="text-xs font-black leading-none">{keyLabel}</div>
                    <div
                      className={`text-[9px] font-bold mt-1 leading-none ${
                        isActive ? "text-blue-200/80" : "text-muted-foreground"
                      }`}
                    >
                      {semi === 0 ? "Orig" : semi > 0 ? `+${semi}` : semi}
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {/* BOTTOM ACTION RAIL */}
      <div className="px-6 py-4 bg-secondary/20 border-t border-border/70 flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <Link
            href={`/songs/${song.id}/structure`}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full border border-border bg-card hover:bg-secondary text-xs font-semibold text-foreground transition"
          >
            <Sliders className="w-3.5 h-3.5 text-muted-foreground" />
            <span>Blueprint</span>
          </Link>

          {song.reference_url && (
            <a
              href={song.reference_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full border border-border bg-card hover:bg-secondary text-xs font-semibold text-foreground transition"
            >
              <span>Video</span>
              <ExternalLink className="w-3 h-3 text-muted-foreground" />
            </a>
          )}
        </div>

        <Link
          href={`/songs/${song.id}`}
          className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-primary text-primary-foreground text-xs font-bold hover:opacity-90 transition shadow-2xs"
        >
          <span>Open Chord Sheet</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  )
}
