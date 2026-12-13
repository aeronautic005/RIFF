"use client"

interface LiquidReadinessGaugeProps {
  percent: number
  readyCount: number
  needsWorkCount: number
  notStartedCount: number
  totalCount: number
  memberName: string
  memberRole: string
  isViewingSelf: boolean
}

export function LiquidReadinessGauge({
  percent,
  readyCount,
  needsWorkCount,
  notStartedCount,
  totalCount,
  memberName,
  memberRole,
  isViewingSelf,
}: LiquidReadinessGaugeProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)))
  const remaining = Math.max(0, totalCount - readyCount)

  return (
    <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-sm font-bold tracking-tight text-primary truncate">
            {isViewingSelf ? "Preparedness" : `${memberName}'s Level`}
          </h2>
          <p className="text-[11px] text-muted-foreground truncate">
            {memberRole} · Sunday Prep
          </p>
        </div>
        <span className="text-[11px] font-semibold text-muted-foreground tabular-nums shrink-0">
          {readyCount}/{totalCount} Ready
        </span>
      </div>

      {/* Crisp, Flat Typographic Metric Display (Zero Drop Shadow) */}
      <div className="py-2 text-center space-y-1">
        <div className="text-5xl font-black tracking-tight text-primary tabular-nums leading-none">
          {clamped}
          <span className="text-2xl font-extrabold text-muted-foreground ml-0.5">%</span>
        </div>
        <p className="text-[11px] font-medium text-muted-foreground">
          {totalCount === 0
            ? "No songs scheduled yet"
            : clamped === 100
            ? "All set for Sunday morning!"
            : `${remaining} ${remaining === 1 ? "song" : "songs"} left to reach 100%`}
        </p>
      </div>

      {/* Segmented Status Micro-Bar + Flattened 1px-Divided Breakdown */}
      <div className="space-y-3">
        <div className="h-1.5 w-full rounded-full bg-secondary overflow-hidden flex gap-0.5">
          {totalCount > 0 && readyCount > 0 && (
            <div
              style={{ width: `${(readyCount / totalCount) * 100}%` }}
              className="h-full bg-emerald-600 rounded-full transition-all duration-500"
            />
          )}
          {totalCount > 0 && needsWorkCount > 0 && (
            <div
              style={{ width: `${(needsWorkCount / totalCount) * 100}%` }}
              className="h-full bg-amber-500 rounded-full transition-all duration-500"
            />
          )}
          {totalCount > 0 && notStartedCount > 0 && (
            <div
              style={{ width: `${(notStartedCount / totalCount) * 100}%` }}
              className="h-full bg-red-500 rounded-full transition-all duration-500"
            />
          )}
        </div>

        <div className="grid grid-cols-3 divide-x divide-border text-center pt-1">
          <div className="px-1">
            <div className="text-xs font-bold text-primary leading-none tabular-nums">
              {readyCount}
            </div>
            <div className="inline-flex items-center gap-1 text-[10px] font-medium text-muted-foreground mt-1">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
              <span>Ready</span>
            </div>
          </div>
          <div className="px-1">
            <div className="text-xs font-bold text-primary leading-none tabular-nums">
              {needsWorkCount}
            </div>
            <div className="inline-flex items-center gap-1 text-[10px] font-medium text-muted-foreground mt-1">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
              <span>Work</span>
            </div>
          </div>
          <div className="px-1">
            <div className="text-xs font-bold text-primary leading-none tabular-nums">
              {notStartedCount}
            </div>
            <div className="inline-flex items-center gap-1 text-[10px] font-medium text-muted-foreground mt-1">
              <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
              <span>Pending</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
