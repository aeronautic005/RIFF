"use client"

import { useMemo } from "react"
import type { LeaderAnalyticsStat } from "@/lib/analytics"
import { Music, X } from "lucide-react"

// Canonical enharmonic mapping so Db/C#, Eb/D#, F#/Gb, Ab/G#, Bb/A# map to the right piano key
function normalizeKey(raw: string): string {
  const cleaned = raw.trim().replace(/m$/i, "")
  const map: Record<string, string> = {
    "C#": "Db",
    "D#": "Eb",
    Gb: "F#",
    "G#": "Ab",
    "A#": "Bb",
  }
  return map[cleaned] || cleaned
}

const WHITE_KEYS = ["C", "D", "E", "F", "G", "A", "B"] as const

// Left offset (%) for each black key positioned accurately between white keys (each white key = 100/7 ≈ 14.285%)
const BLACK_KEYS: Array<{ note: string; alt: string; leftPct: number }> = [
  { note: "Db", alt: "C#", leftPct: 10.2 },
  { note: "Eb", alt: "D#", leftPct: 24.5 },
  { note: "F#", alt: "Gb", leftPct: 53.1 },
  { note: "Ab", alt: "G#", leftPct: 67.4 },
  { note: "Bb", alt: "A#", leftPct: 81.7 },
]

interface InteractiveKeyPianoProps {
  leaders: LeaderAnalyticsStat[]
  selectedLeaderName: string | null
  selectedKey: string | null
  onSelectKey: (key: string | null) => void
  onClearLeader: () => void
}

export function InteractiveKeyPiano({
  leaders,
  selectedLeaderName,
  selectedKey,
  onSelectKey,
  onClearLeader,
}: InteractiveKeyPianoProps) {
  const activeLeader = useMemo(
    () =>
      selectedLeaderName
        ? leaders.find((l) => l.leaderName === selectedLeaderName) || null
        : null,
    [leaders, selectedLeaderName]
  )

  // Compute usage count + which leaders use each normalized key
  const keyStats = useMemo(() => {
    const counts = new Map<string, { count: number; leaders: string[] }>()
    const sourceLeaders = activeLeader ? [activeLeader] : leaders

    for (const leader of sourceLeaders) {
      for (const pk of leader.preferredKeys) {
        const norm = normalizeKey(pk.key)
        const existing = counts.get(norm) || { count: 0, leaders: [] }
        existing.count += pk.count
        if (!existing.leaders.includes(leader.leaderName)) {
          existing.leaders.push(leader.leaderName)
        }
        counts.set(norm, existing)
      }
    }
    return counts
  }, [leaders, activeLeader])

  const selectedKeyInfo = selectedKey ? keyStats.get(normalizeKey(selectedKey)) : null

  return (
    <div className="rounded-3xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-5">
      {/* Studio Instrument Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="h-9 w-9 rounded-2xl bg-primary text-primary-foreground flex items-center justify-center shrink-0 shadow-2xs">
            <Music className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-extrabold tracking-tight text-foreground truncate">
              {activeLeader
                ? `${activeLeader.leaderName}'s Vocal Key Footprint`
                : "Interactive 12-Key Vocal Atlas"}
            </h2>
            <p className="text-[11px] sm:text-xs text-muted-foreground truncate">
              {selectedKey
                ? selectedKeyInfo && selectedKeyInfo.leaders.length > 0
                  ? `Key ${selectedKey}: sung by ${selectedKeyInfo.leaders.join(", ")} (${selectedKeyInfo.count}× total)`
                  : `No leaders currently recorded in Key ${selectedKey}`
                : activeLeader
                ? `${activeLeader.vocalProfile} · Highlighted keys show ${activeLeader.leaderName}'s comfort zone`
                : "Click any piano key to filter matching leaders, or select a vocalist below"}
            </p>
          </div>
        </div>

        {/* Active Filter Clear Pills */}
        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          {activeLeader && (
            <button
              type="button"
              onClick={onClearLeader}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-border bg-secondary/50 hover:bg-secondary text-xs font-semibold text-foreground transition cursor-pointer"
            >
              <span>Leader: {activeLeader.leaderName}</span>
              <X className="w-3 h-3 text-muted-foreground" />
            </button>
          )}
          {selectedKey && (
            <button
              type="button"
              onClick={() => onSelectKey(null)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary text-primary-foreground text-xs font-semibold hover:opacity-90 transition cursor-pointer"
            >
              <span>Key {selectedKey}</span>
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>

      {/* Sculpted 1-Octave Chromatic Piano Keyboard */}
      <div className="rounded-2xl bg-[#F4F7FB] border border-border/80 p-3 sm:p-4">
        <div className="relative h-36 sm:h-40 w-full select-none">
          {/* 7 White Natural Keys */}
          <div className="grid grid-cols-7 gap-1.5 h-full">
            {WHITE_KEYS.map((note) => {
              const info = keyStats.get(note)
              const count = info?.count || 0
              const isSelected = selectedKey === note
              const isUsed = count > 0

              return (
                <button
                  key={note}
                  type="button"
                  onClick={() => onSelectKey(isSelected ? null : note)}
                  className={`group relative h-full rounded-b-2xl rounded-t-lg border flex flex-col items-center justify-end pb-2.5 sm:pb-3 transition-all duration-150 cursor-pointer ${
                    isSelected
                      ? "bg-[#0F254A] border-[#0F254A] text-white shadow-md translate-y-0.5"
                      : isUsed
                      ? "bg-white border-primary/30 text-foreground hover:border-primary shadow-[0_3px_0_0_rgba(15,37,74,0.08)] hover:bg-blue-50/40"
                      : "bg-white/85 border-border/80 text-muted-foreground hover:border-border hover:bg-white shadow-[0_2px_0_0_rgba(15,37,74,0.04)]"
                  }`}
                >
                  {/* Usage Count Dot / Badge */}
                  {isUsed && (
                    <span
                      className={`mb-1.5 px-1.5 py-0.5 rounded-full text-[9px] font-extrabold leading-none ${
                        isSelected
                          ? "bg-white/20 text-white"
                          : "bg-primary text-primary-foreground"
                      }`}
                    >
                      {count}×
                    </span>
                  )}
                  <span
                    className={`text-xs sm:text-sm font-extrabold leading-none ${
                      isSelected
                        ? "text-white"
                        : isUsed
                        ? "text-[#0F254A]"
                        : "text-muted-foreground/75"
                    }`}
                  >
                    {note}
                  </span>
                </button>
              )
            })}
          </div>

          {/* 5 Elevated Sharp / Flat Keys */}
          {BLACK_KEYS.map((bk) => {
            const info = keyStats.get(bk.note)
            const count = info?.count || 0
            const isSelected = selectedKey === bk.note
            const isUsed = count > 0

            return (
              <button
                key={bk.note}
                type="button"
                onClick={() => onSelectKey(isSelected ? null : bk.note)}
                style={{ left: `${bk.leftPct}%`, width: "8.2%" }}
                title={`${bk.note} / ${bk.alt}`}
                className={`absolute top-0 z-10 h-[56%] rounded-b-xl rounded-t-md border flex flex-col items-center justify-end pb-2 transition-all duration-150 cursor-pointer ${
                  isSelected
                    ? "bg-blue-600 border-blue-700 text-white shadow-md translate-y-0.5"
                    : isUsed
                    ? "bg-[#0F254A] border-[#0A1A36] text-white shadow-[0_4px_8px_rgba(15,37,74,0.28)] hover:bg-[#163466]"
                    : "bg-[#1E293B] border-[#0F172A] text-slate-300/80 shadow-[0_3px_6px_rgba(15,23,42,0.22)] hover:bg-[#273549]"
                }`}
              >
                {isUsed && (
                  <span
                    className={`mb-1 h-1.5 w-1.5 rounded-full ${
                      isSelected ? "bg-white" : "bg-blue-300"
                    }`}
                  />
                )}
                <span className="text-[10px] font-bold leading-none">{bk.note}</span>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
