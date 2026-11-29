"use client"

import type { LeaderAnalyticsStat } from "@/lib/analytics"
import { Sun, Feather, Music, Calendar, Award } from "lucide-react"

export interface LeaderStatsCardProps {
  leader: LeaderAnalyticsStat
}

export function LeaderStatsCard({ leader }: LeaderStatsCardProps) {
  const totalCategory = leader.joyfulCount + leader.worshipCount
  const joyfulPct = totalCategory > 0 ? Math.round((leader.joyfulCount / totalCategory) * 100) : 0

  return (
    <div className="rounded-3xl border border-border bg-card p-6 shadow-xs space-y-5 hover:border-primary/35 transition flex flex-col justify-between">
      <div className="space-y-5">
        {/* Top Profile Header */}
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-border/70">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-primary text-primary-foreground flex items-center justify-center font-extrabold text-base shrink-0 shadow-2xs">
              {leader.leaderName.charAt(0)}
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-extrabold text-foreground truncate">
                {leader.leaderName}
              </h3>
              <p className="text-xs text-muted-foreground truncate">{leader.vocalProfile}</p>
            </div>
          </div>

          <div className="text-right shrink-0">
            <span className="text-sm font-extrabold text-primary block leading-tight">
              {leader.totalServicesLed} {leader.totalServicesLed === 1 ? "service" : "services"}
            </span>
            <span className="text-[11px] font-medium text-muted-foreground">
              {leader.totalSongsLed} {leader.totalSongsLed === 1 ? "song" : "songs"} led
            </span>
          </div>
        </div>

        {/* Category Split Bar */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-[11px] font-semibold text-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Sun className="w-3.5 h-3.5 text-primary" />
              <span>{leader.joyfulCount} Joyful</span>
            </span>
            <span className="inline-flex items-center gap-1.5 text-muted-foreground">
              <Feather className="w-3.5 h-3.5" />
              <span>{leader.worshipCount} Worship</span>
            </span>
          </div>
          <div className="h-2 rounded-full bg-secondary overflow-hidden flex">
            {totalCategory > 0 && (
              <>
                <div
                  className="h-full bg-primary transition-all duration-500"
                  style={{ width: `${joyfulPct}%` }}
                  title={`${leader.joyfulCount} Joyful songs`}
                />
                <div
                  className="h-full bg-primary/25 transition-all duration-500"
                  style={{ width: `${100 - joyfulPct}%` }}
                  title={`${leader.worshipCount} Worship songs`}
                />
              </>
            )}
          </div>
        </div>

        {/* Preferred Keys */}
        <div className="space-y-2">
          <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
            <Music className="w-3.5 h-3.5" />
            <span>Preferred Keys</span>
          </span>
          {leader.preferredKeys.length === 0 ? (
            <p className="text-xs text-muted-foreground italic">No key history logged yet</p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {leader.preferredKeys.map((k, idx) => (
                <span
                  key={k.key}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${
                    idx === 0
                      ? "bg-primary text-primary-foreground border-primary shadow-2xs"
                      : "bg-secondary/60 text-foreground border-border"
                  }`}
                >
                  <span>Key {k.key}</span>
                  <span className="text-[10px] opacity-75 font-semibold">· {k.count}×</span>
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Recent / Top Songs */}
        {leader.topSongs.length > 0 && (
          <div className="space-y-2">
            <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5" />
              <span>Recent / Top Songs</span>
            </span>
            <div className="space-y-1.5">
              {leader.topSongs.slice(0, 3).map((song) => (
                <div
                  key={song.title}
                  className="flex items-center justify-between text-xs py-2 px-3.5 rounded-2xl bg-secondary/35 border border-border/70"
                >
                  <span className="font-semibold text-foreground truncate pr-2">{song.title}</span>
                  <span className="px-2.5 py-0.5 rounded-full bg-card border border-border text-[11px] font-bold text-foreground shrink-0">
                    Key {song.key}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Footer Last Led */}
      <div className="pt-3.5 border-t border-border/70 flex items-center gap-1.5 text-[11px] text-muted-foreground">
        <Calendar className="w-3.5 h-3.5 shrink-0" />
        <span>
          {leader.lastLedDate
            ? `Last led Sunday service: ${leader.lastLedDate}`
            : "No Sunday services logged yet"}
        </span>
      </div>
    </div>
  )
}
