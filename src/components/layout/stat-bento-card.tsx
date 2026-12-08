"use client"

interface StatBentoCardProps {
  index: string
  title: string
  sub: string
  value: number
  ratioPct: number
  statusLabel?: string
  isActive: boolean
  onClick: () => void
}

const TICK_COUNT = 10

export function StatBentoCard({
  index,
  title,
  sub,
  value,
  ratioPct,
  statusLabel,
  isActive,
  onClick,
}: StatBentoCardProps) {
  const clampedPct = Math.max(0, Math.min(100, Math.round(ratioPct)))
  const filledTicks = value === 0 ? 0 : Math.max(1, Math.round((clampedPct / 100) * TICK_COUNT))

  return (
    <button
      type="button"
      onClick={onClick}
      className={`group relative overflow-hidden text-left rounded-3xl border p-5 flex flex-col justify-between gap-4 transition-all duration-200 cursor-pointer ${
        isActive
          ? "bg-[#0F254A] border-[#0F254A] text-white shadow-[0_10px_24px_rgba(15,37,74,0.18)]"
          : "bg-card border-border text-foreground hover:border-primary/45 shadow-xs hover:shadow-sm"
      }`}
    >
      {/* Top Row: Index + Status Dot (Left) & 10-Tick Precision Ratio Meter (Right) */}
      <div className="relative flex items-center justify-between gap-2">
        <div className="inline-flex items-center gap-2 min-w-0">
          <span
            className={`text-[10px] font-extrabold tracking-[0.16em] ${
              isActive ? "text-blue-200/80" : "text-muted-foreground/80"
            }`}
          >
            {index}
          </span>
          <span
            className={`h-1.5 w-1.5 rounded-full shrink-0 transition-colors ${
              isActive
                ? "bg-emerald-400"
                : "bg-border group-hover:bg-primary/60"
            }`}
          />
          {statusLabel && (
            <span
              className={`text-[9px] font-bold uppercase tracking-wider truncate ${
                isActive ? "text-blue-100/90" : "text-muted-foreground"
              }`}
            >
              {statusLabel}
            </span>
          )}
        </div>

        {/* 10-Tick Precision Studio Meter */}
        <div
          aria-hidden="true"
          className="flex items-end gap-[2.5px] h-3.5 shrink-0"
        >
          {Array.from({ length: TICK_COUNT }).map((_, idx) => {
            const isFilled = idx < filledTicks
            return (
              <span
                key={idx}
                className={`w-[2.5px] rounded-full transition-all duration-300 ${
                  isFilled ? "h-3.5" : "h-2"
                } ${
                  isActive
                    ? isFilled
                      ? "bg-white"
                      : "bg-white/20"
                    : isFilled
                    ? "bg-[#0F254A]"
                    : "bg-border"
                }`}
              />
            )
          })}
        </div>
      </div>

      {/* Bottom Row: Bold Value + Title/Sub (Left) & Clean Share Readout + Corner Bracket (Right) */}
      <div className="relative flex items-end justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <div
            className={`text-3xl sm:text-4xl font-black tracking-tighter leading-none ${
              isActive ? "text-white" : "text-[#0F254A]"
            }`}
          >
            {value}
          </div>
          <div
            className={`text-xs font-extrabold leading-tight pt-1 truncate ${
              isActive ? "text-white" : "text-foreground"
            }`}
          >
            {title}
          </div>
          <div
            className={`text-[11px] truncate ${
              isActive ? "text-blue-100/75" : "text-muted-foreground"
            }`}
          >
            {sub}
          </div>
        </div>

        {/* Minimalist Corner Registration Bracket + Live Ratio */}
        <div className="flex flex-col items-end gap-1.5 shrink-0 pb-0.5">
          <span
            className={`text-[11px] font-extrabold tracking-tight leading-none ${
              isActive ? "text-blue-200/90" : "text-muted-foreground"
            }`}
          >
            {clampedPct}%
          </span>
          <span
            aria-hidden="true"
            className={`h-3 w-3 border-r-2 border-b-2 rounded-br-md transition-colors ${
              isActive
                ? "border-white/40"
                : "border-border group-hover:border-primary/50"
            }`}
          />
        </div>
      </div>
    </button>
  )
}
