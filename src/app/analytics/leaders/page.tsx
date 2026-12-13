"use client"

import { useState, useEffect, useMemo } from "react"
import { AppShell } from "@/components/layout/app-shell"
import { getLeaderHistoryStats, type LeaderAnalyticsStat } from "@/lib/analytics"
import { InteractiveKeyPiano } from "@/components/analytics/interactive-key-piano"
import {
  Mic2,
  Loader2,
  Sun,
  Feather,
  Calendar,
  KeyRound,
  Music2,
} from "lucide-react"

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

function getInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("")
}

export default function LeaderAnalyticsPage() {
  const [leaders, setLeaders] = useState<LeaderAnalyticsStat[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedLeaderName, setSelectedLeaderName] = useState<string | null>(null)
  const [selectedKey, setSelectedKey] = useState<string | null>(null)

  useEffect(() => {
    async function load() {
      try {
        const data = await getLeaderHistoryStats()
        setLeaders(data)
      } catch (err) {
        console.error("Failed to load leader analytics:", err)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  const teamSummary = useMemo(() => {
    const totalServices = leaders.reduce((acc, l) => acc + l.totalServicesLed, 0)
    const keyCounts: Record<string, number> = {}
    for (const l of leaders) {
      for (const pk of l.preferredKeys) {
        keyCounts[pk.key] = (keyCounts[pk.key] || 0) + pk.count
      }
    }
    const topGlobalKey = Object.entries(keyCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || "G"

    return {
      leaderCount: leaders.length,
      totalServices,
      topGlobalKey,
    }
  }, [leaders])

  const leaderMatchesKey = (leader: LeaderAnalyticsStat, key: string | null) => {
    if (!key) return true
    const normTarget = normalizeKey(key)
    return leader.preferredKeys.some((pk) => normalizeKey(pk.key) === normTarget)
  }

  return (
    <AppShell>
      <div className="max-w-6xl mx-auto space-y-6 pb-8">
        {/* Clean Minimal Header + Inline Metrics Pill */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
              Leader Keys
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground">
              Explore comfortable singing keys across the keyboard, vocal profiles, and song history per leader.
            </p>
          </div>

          <div className="inline-flex items-center gap-4 px-5 py-2.5 rounded-full border border-border bg-card shadow-2xs text-xs self-start lg:self-auto flex-wrap">
            <span className="inline-flex items-center gap-1.5 text-muted-foreground">
              <Mic2 className="w-3.5 h-3.5 text-primary" />
              <strong className="text-foreground font-extrabold">{teamSummary.leaderCount}</strong>
              <span>Vocalists</span>
            </span>
            <span className="h-3.5 w-px bg-border" />
            <span className="inline-flex items-center gap-1.5 text-muted-foreground">
              <KeyRound className="w-3.5 h-3.5 text-primary" />
              <span>Top Key</span>
              <strong className="text-primary font-extrabold">{teamSummary.topGlobalKey}</strong>
            </span>
            <span className="h-3.5 w-px bg-border" />
            <span className="inline-flex items-center gap-1.5 text-muted-foreground">
              <Calendar className="w-3.5 h-3.5 text-primary" />
              <strong className="text-foreground font-extrabold">{teamSummary.totalServices}</strong>
              <span>Services Led</span>
            </span>
          </div>
        </div>

        {loading ? (
          <div className="flex h-64 items-center justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          </div>
        ) : (
          <>
            {/* SIGNATURE INSTRUMENT: Interactive 12-Key Chromatic Piano Atlas */}
            <InteractiveKeyPiano
              leaders={leaders}
              selectedLeaderName={selectedLeaderName}
              selectedKey={selectedKey}
              onSelectKey={(k) => setSelectedKey(k)}
              onClearLeader={() => setSelectedLeaderName(null)}
            />

            {/* Quick Vocalist Pill Switcher */}
            <div className="flex items-center justify-between gap-3 flex-wrap pt-1">
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => setSelectedLeaderName(null)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                    selectedLeaderName === null
                      ? "bg-primary text-primary-foreground shadow-2xs"
                      : "bg-card border border-border text-muted-foreground hover:text-foreground"
                  }`}
                >
                  All Vocalists
                </button>
                {leaders.map((leader) => {
                  const isSelected = selectedLeaderName === leader.leaderName
                  return (
                    <button
                      key={leader.leaderName}
                      type="button"
                      onClick={() =>
                        setSelectedLeaderName(isSelected ? null : leader.leaderName)
                      }
                      className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                        isSelected
                          ? "bg-primary text-primary-foreground shadow-2xs"
                          : "bg-card border border-border text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {leader.leaderName}
                    </button>
                  )
                })}
              </div>

              <span className="text-[11px] text-muted-foreground">
                Click a vocalist card to map their keys on the keyboard
              </span>
            </div>

            {/* Vocalist Profile Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {leaders.map((leader) => {
                const isSelectedLeader = selectedLeaderName === leader.leaderName
                const matchesSelectedKey = leaderMatchesKey(leader, selectedKey)
                const isDimmed =
                  (selectedLeaderName !== null && !isSelectedLeader) ||
                  (selectedKey !== null && !matchesSelectedKey)

                const totalSongs = Math.max(1, leader.joyfulCount + leader.worshipCount)
                const joyfulPct = Math.round((leader.joyfulCount / totalSongs) * 100)
                const worshipPct = leader.totalSongsLed > 0 ? 100 - joyfulPct : 0

                return (
                  <div
                    key={leader.leaderName}
                    onClick={() =>
                      setSelectedLeaderName(isSelectedLeader ? null : leader.leaderName)
                    }
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault()
                        setSelectedLeaderName(isSelectedLeader ? null : leader.leaderName)
                      }
                    }}
                    className={`rounded-3xl border bg-card p-5 shadow-xs transition-all duration-200 cursor-pointer flex flex-col justify-between gap-4 ${
                      isSelectedLeader
                        ? "border-primary ring-2 ring-primary/15"
                        : selectedKey && matchesSelectedKey
                        ? "border-primary/60 ring-1 ring-primary/10"
                        : "border-border hover:border-primary/40"
                    } ${isDimmed ? "opacity-40 hover:opacity-80" : "opacity-100"}`}
                  >
                    {/* Header: Avatar + Name + Vocal Profile + Services */}
                    <div className="space-y-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="h-10 w-10 rounded-2xl bg-primary text-primary-foreground text-xs font-extrabold flex items-center justify-center shrink-0 shadow-2xs">
                            {getInitials(leader.leaderName)}
                          </span>
                          <div className="min-w-0">
                            <h3 className="text-base font-extrabold text-foreground truncate">
                              {leader.leaderName}
                            </h3>
                            <p className="text-[11px] font-medium text-muted-foreground truncate">
                              {leader.vocalProfile}
                            </p>
                          </div>
                        </div>

                        <span className="px-2.5 py-1 rounded-full bg-secondary border border-border text-[10px] font-bold text-foreground shrink-0">
                          {leader.totalServicesLed}{" "}
                          {leader.totalServicesLed === 1 ? "service" : "services"}
                        </span>
                      </div>

                      {/* Comfortable Keys Chips (Interactive with Piano) */}
                      <div className="space-y-1.5">
                        <div className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
                          Comfortable Keys
                        </div>
                        {leader.preferredKeys.length === 0 ? (
                          <p className="text-xs text-muted-foreground italic">
                            No services recorded yet
                          </p>
                        ) : (
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {leader.preferredKeys.map((pk) => {
                              const isKeyActive =
                                selectedKey !== null &&
                                normalizeKey(pk.key) === normalizeKey(selectedKey)
                              return (
                                <button
                                  key={pk.key}
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    const norm = normalizeKey(pk.key)
                                    setSelectedKey(selectedKey === norm ? null : norm)
                                  }}
                                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-extrabold transition cursor-pointer ${
                                    isKeyActive
                                      ? "bg-blue-600 text-white shadow-2xs"
                                      : "bg-primary text-primary-foreground hover:opacity-90"
                                  }`}
                                >
                                  <span>Key {pk.key}</span>
                                  <span className="opacity-70 text-[10px] font-semibold">
                                    {pk.count}×
                                  </span>
                                </button>
                              )
                            })}
                          </div>
                        )}
                      </div>

                      {/* Joyful vs Worship Pacing Split Bar */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-[11px] font-semibold">
                          <span className="inline-flex items-center gap-1 text-foreground">
                            <Sun className="w-3 h-3 text-primary" />
                            <span>Joyful ({leader.joyfulCount})</span>
                          </span>
                          <span className="inline-flex items-center gap-1 text-muted-foreground">
                            <span>Worship ({leader.worshipCount})</span>
                            <Feather className="w-3 h-3" />
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-secondary overflow-hidden flex gap-0.5">
                          {leader.totalSongsLed > 0 && (
                            <>
                              <div
                                style={{ width: `${joyfulPct}%` }}
                                className="h-full bg-[#0F254A] rounded-l-full"
                              />
                              <div
                                style={{ width: `${worshipPct}%` }}
                                className="h-full bg-blue-400 rounded-r-full"
                              />
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Recent / Top Songs Led */}
                    <div className="pt-3.5 border-t border-border/70 space-y-2">
                      <div className="flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <Music2 className="w-3 h-3" />
                          <span>Top Songs Led</span>
                        </span>
                        {leader.lastLedDate && (
                          <span className="font-semibold normal-case">
                            Last: {leader.lastLedDate}
                          </span>
                        )}
                      </div>

                      {leader.topSongs.length === 0 ? (
                        <p className="text-[11px] text-muted-foreground">
                          Ready for upcoming Sunday rotation.
                        </p>
                      ) : (
                        <div className="space-y-1.5">
                          {leader.topSongs.slice(0, 3).map((song) => (
                            <div
                              key={`${song.title}-${song.key}`}
                              className="flex items-center justify-between gap-2 text-xs px-2.5 py-1.5 rounded-xl bg-secondary/40"
                            >
                              <span className="font-semibold text-foreground truncate">
                                {song.title}
                              </span>
                              <span className="px-2 py-0.5 rounded-full bg-card border border-border text-[10px] font-extrabold text-primary shrink-0">
                                Key {song.key}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </>
        )}
      </div>
    </AppShell>
  )
}
