"use client"

import { useMemo } from "react"
import type { UserProfile } from "@/types/database"

export type StageZoneId = "all" | "vocals" | "drums" | "keys" | "bass" | "guitars"

interface InteractiveStagePlotProps {
  members: UserProfile[]
  selectedZone: StageZoneId
  onSelectZone: (zone: StageZoneId) => void
}

export function getMemberStageZone(instrument?: string | null): Exclude<StageZoneId, "all"> {
  const inst = (instrument || "").toLowerCase()
  if (inst.includes("drum")) return "drums"
  if (inst.includes("key")) return "keys"
  if (inst.includes("bass")) return "bass"
  if (inst.includes("guitar")) return "guitars"
  return "vocals"
}

function getInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("")
}

interface ChannelConfig {
  id: Exclude<StageZoneId, "all">
  code: string
  label: string
  short: string
}

const CHANNELS: ChannelConfig[] = [
  { id: "vocals", code: "CH 01", label: "Vocals", short: "Lead & BV" },
  { id: "drums", code: "CH 02", label: "Drums", short: "Rhythm" },
  { id: "keys", code: "CH 03", label: "Keys", short: "Keys 1 & 2" },
  { id: "guitars", code: "CH 04", label: "Guitars", short: "Lead & Ac." },
  { id: "bass", code: "CH 05", label: "Bass", short: "Low End" },
]

export function InteractiveStagePlot({
  members,
  selectedZone,
  onSelectZone,
}: InteractiveStagePlotProps) {
  const grouped = useMemo(() => {
    const map: Record<Exclude<StageZoneId, "all">, UserProfile[]> = {
      vocals: [],
      drums: [],
      keys: [],
      bass: [],
      guitars: [],
    }
    for (const m of members) {
      map[getMemberStageZone(m.instrument)].push(m)
    }
    return map
  }, [members])

  const totalMembers = Math.max(1, members.length)
  const maxCount = useMemo(() => {
    return Math.max(1, ...Object.values(grouped).map((arr) => arr.length))
  }, [grouped])

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
      {CHANNELS.map((ch) => {
        const list = grouped[ch.id]
        const count = list.length
        const sharePct = Math.round((count / totalMembers) * 100)
        const isSelected = selectedZone === ch.id
        const isDimmed = selectedZone !== "all" && !isSelected

        // Proportional fader position (16% minimum so knob stays neatly inside track, up to 92%)
        const fillPct = count === 0 ? 12 : Math.round(18 + (count / maxCount) * 74)

        return (
          <button
            key={ch.id}
            type="button"
            onClick={() => onSelectZone(isSelected ? "all" : ch.id)}
            className={`group relative text-left rounded-3xl border p-4 sm:p-5 transition-all duration-200 cursor-pointer flex flex-col justify-between gap-4 shadow-xs ${
              isSelected
                ? "bg-[#0F254A] border-[#0F254A] text-white shadow-md -translate-y-0.5"
                : "bg-card border-border text-foreground hover:border-primary/45"
            } ${isDimmed ? "opacity-45 hover:opacity-85" : "opacity-100"}`}
          >
            {/* Top: Typographic Studio Channel Tag + Sculptural Count */}
            <div className="flex items-start justify-between gap-2">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-extrabold font-mono tracking-wider border transition-colors ${
                  isSelected
                    ? "bg-white/12 border-white/20 text-blue-100"
                    : "bg-secondary/70 border-border/80 text-muted-foreground group-hover:text-foreground"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    count === 0
                      ? "bg-muted-foreground/40"
                      : isSelected
                      ? "bg-emerald-400"
                      : "bg-[#0F254A]"
                  }`}
                />
                <span>{ch.code}</span>
              </span>

              <div className="text-right leading-none">
                <span
                  className={`text-2xl font-black tracking-tight ${
                    isSelected ? "text-white" : "text-foreground"
                  }`}
                >
                  {count}
                </span>
                <div
                  className={`text-[10px] font-bold mt-1 ${
                    isSelected ? "text-blue-200/75" : "text-muted-foreground"
                  }`}
                >
                  {sharePct}%
                </div>
              </div>
            </div>

            {/* Middle: Section Label + Precision Horizontal Studio Fader Track */}
            <div className="space-y-2.5">
              <div>
                <div className="text-sm font-extrabold tracking-tight leading-none">
                  {ch.label}
                </div>
                <div
                  className={`text-[11px] mt-1 ${
                    isSelected ? "text-blue-100/75" : "text-muted-foreground"
                  }`}
                >
                  {ch.short}
                </div>
              </div>

              <div className="relative h-2 w-full rounded-full flex items-center">
                <div
                  className={`absolute inset-0 rounded-full ${
                    isSelected ? "bg-white/15" : "bg-secondary"
                  }`}
                />
                <div
                  style={{ width: `${fillPct}%` }}
                  className={`relative h-full rounded-full transition-all duration-500 ${
                    isSelected ? "bg-white" : "bg-[#0F254A]"
                  }`}
                />
                {/* Tactile Fader Thumb */}
                <span
                  style={{ left: `calc(${fillPct}% - 6px)` }}
                  className={`absolute h-3 w-3 rounded-full border-2 shadow-xs transition-all duration-500 ${
                    isSelected
                      ? "bg-white border-[#0F254A]"
                      : "bg-card border-[#0F254A]"
                  }`}
                />
              </div>
            </div>

            {/* Bottom: Overlapping Live Avatar Stack + Names Preview */}
            <div className="flex items-center justify-between gap-2 pt-1">
              {list.length === 0 ? (
                <span
                  className={`text-[11px] italic ${
                    isSelected ? "text-blue-100/60" : "text-muted-foreground"
                  }`}
                >
                  Open slot
                </span>
              ) : (
                <>
                  <div className="flex items-center -space-x-2">
                    {list.slice(0, 4).map((m) => (
                      <span
                        key={m.id}
                        title={m.name}
                        className={`h-6 w-6 rounded-full text-[9px] font-extrabold inline-flex items-center justify-center ring-2 ${
                          isSelected
                            ? "bg-white/20 text-white ring-[#0F254A]"
                            : "bg-secondary text-foreground ring-card border border-border/60"
                        }`}
                      >
                        {getInitials(m.name)}
                      </span>
                    ))}
                    {list.length > 4 && (
                      <span
                        className={`h-6 w-6 rounded-full text-[9px] font-extrabold inline-flex items-center justify-center ring-2 ${
                          isSelected
                            ? "bg-white text-[#0F254A] ring-[#0F254A]"
                            : "bg-primary text-primary-foreground ring-card"
                        }`}
                      >
                        +{list.length - 4}
                      </span>
                    )}
                  </div>

                  <span
                    className={`text-[10px] font-semibold truncate ${
                      isSelected ? "text-blue-100/80" : "text-muted-foreground"
                    }`}
                  >
                    {list.length === 1 ? list[0].name : `${list[0].name}…`}
                  </span>
                </>
              )}
            </div>
          </button>
        )
      })}
    </div>
  )
}
