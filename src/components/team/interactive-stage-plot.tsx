"use client"

import { useMemo } from "react"
import type { UserProfile } from "@/types/database"
import { Mic2, Drum, Piano, Guitar, Radio, X, Layers } from "lucide-react"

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

interface ZoneConfig {
  id: Exclude<StageZoneId, "all">
  label: string
  sub: string
  icon: React.ComponentType<{ className?: string }>
}

const STAGE_ZONES: ZoneConfig[] = [
  { id: "keys", label: "Keys", sub: "Keys 1 & 2", icon: Piano },
  { id: "drums", label: "Drums", sub: "Backline Rhythm", icon: Drum },
  { id: "bass", label: "Bass", sub: "Low End", icon: Radio },
  { id: "guitars", label: "Guitars", sub: "Lead & Acoustic", icon: Guitar },
  { id: "vocals", label: "Vocals", sub: "Frontline Leaders & BVs", icon: Mic2 },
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

  const renderZoneCard = (zone: ZoneConfig, className = "") => {
    const Icon = zone.icon
    const list = grouped[zone.id]
    const isSelected = selectedZone === zone.id
    const isDimmed = selectedZone !== "all" && !isSelected

    return (
      <button
        key={zone.id}
        type="button"
        onClick={() => onSelectZone(isSelected ? "all" : zone.id)}
        className={`group text-left rounded-2xl border p-3.5 sm:p-4 transition-all duration-200 cursor-pointer flex flex-col justify-between gap-3 ${
          isSelected
            ? "bg-[#0F254A] border-[#0F254A] text-white shadow-md -translate-y-0.5"
            : "bg-card border-border/90 text-foreground hover:border-primary/50 hover:shadow-xs"
        } ${isDimmed ? "opacity-45 hover:opacity-85" : "opacity-100"} ${className}`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className={`h-8 w-8 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                isSelected
                  ? "bg-white text-[#0F254A]"
                  : "bg-primary text-primary-foreground"
              }`}
            >
              <Icon className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <div className="text-xs font-extrabold tracking-tight truncate">{zone.label}</div>
              <div
                className={`text-[10px] truncate ${
                  isSelected ? "text-blue-100/75" : "text-muted-foreground"
                }`}
              >
                {zone.sub}
              </div>
            </div>
          </div>

          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold shrink-0 ${
              isSelected
                ? "bg-white/15 text-white"
                : "bg-secondary text-foreground border border-border"
            }`}
          >
            {list.length}
          </span>
        </div>

        {/* Live Member Chips inside Stage Zone */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {list.length === 0 ? (
            <span
              className={`text-[10px] italic ${
                isSelected ? "text-blue-100/60" : "text-muted-foreground"
              }`}
            >
              Unassigned
            </span>
          ) : (
            list.map((m) => (
              <span
                key={m.id}
                className={`inline-flex items-center gap-1 pl-1 pr-2 py-0.5 rounded-full text-[10px] font-semibold ${
                  isSelected
                    ? "bg-white/12 text-white border border-white/15"
                    : "bg-secondary/70 text-foreground border border-border/70"
                }`}
              >
                <span
                  className={`h-4 w-4 rounded-full text-[8px] font-extrabold inline-flex items-center justify-center ${
                    isSelected
                      ? "bg-white text-[#0F254A]"
                      : "bg-primary text-primary-foreground"
                  }`}
                >
                  {getInitials(m.name)}
                </span>
                <span>{m.name}</span>
              </span>
            ))
          )}
        </div>
      </button>
    )
  }

  const keysZone = STAGE_ZONES[0]
  const drumsZone = STAGE_ZONES[1]
  const bassZone = STAGE_ZONES[2]
  const guitarsZone = STAGE_ZONES[3]
  const vocalsZone = STAGE_ZONES[4]

  return (
    <div className="rounded-3xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-4">
      {/* Blueprint Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-center gap-3">
          <span className="h-9 w-9 rounded-2xl bg-primary text-primary-foreground flex items-center justify-center shrink-0 shadow-2xs">
            <Layers className="w-4 h-4" />
          </span>
          <div>
            <h2 className="text-sm sm:text-base font-extrabold tracking-tight text-foreground">
              Interactive Worship Stage Plot
            </h2>
            <p className="text-[11px] sm:text-xs text-muted-foreground">
              Click any stage section to filter the roster below · Updating an instrument moves members live
            </p>
          </div>
        </div>

        {selectedZone !== "all" && (
          <button
            type="button"
            onClick={() => onSelectZone("all")}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-primary text-primary-foreground text-xs font-semibold hover:opacity-90 transition cursor-pointer self-start sm:self-auto"
          >
            <span className="capitalize">Section: {selectedZone}</span>
            <X className="w-3 h-3" />
          </button>
        )}
      </div>

      {/* Architectural Overhead Platform Grid */}
      <div
        className="relative rounded-2xl border border-border/80 bg-[#F6F9FC] p-4 sm:p-5 space-y-3.5 overflow-hidden"
        style={{
          backgroundImage:
            "radial-gradient(rgba(15, 37, 74, 0.08) 1px, transparent 1px)",
          backgroundSize: "18px 18px",
        }}
      >
        {/* Backline Label */}
        <div className="flex items-center justify-between text-[10px] font-extrabold uppercase tracking-[0.16em] text-muted-foreground/80 px-1">
          <span>Backline</span>
          <span>Stage Platform · {members.length} Active</span>
        </div>

        {/* Row 1: Backline (Keys · Drums · Bass) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {renderZoneCard(keysZone)}
          {renderZoneCard(drumsZone)}
          {renderZoneCard(bassZone)}
        </div>

        {/* Row 2: Frontline (Guitars · Vocals) */}
        <div className="grid grid-cols-1 md:grid-cols-[0.9fr_1.6fr] gap-3">
          {renderZoneCard(guitarsZone)}
          {renderZoneCard(vocalsZone)}
        </div>

        {/* Front-of-Stage Subtle Curved Edge Indicator */}
        <div className="pt-1 flex flex-col items-center gap-1">
          <div className="w-2/3 h-1 rounded-full bg-gradient-to-r from-transparent via-primary/25 to-transparent" />
          <span className="text-[9px] font-extrabold uppercase tracking-[0.22em] text-muted-foreground/75">
            Front of Stage · Congregation
          </span>
        </div>
      </div>
    </div>
  )
}
