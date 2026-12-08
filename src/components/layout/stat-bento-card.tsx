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

// Geometric 5-bar studio sparkline heights (in px)
const BAR_PATTERN = [10, 18, 13, 24, 16]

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
  const activeBars =
    value === 0 ? 0 : Math.max(1, Math.round((clampedPct / 100) * BAR_PATTERN.length))
  const slotIndex = Math.max(0, Math.min(3, (parseInt(index, 10) || 1) - 1))

  return (
    <button
      type="button"
      onClick={onClick}
      className={`group text-left rounded-3xl border bg-card p-5 flex flex-col justify-between gap-4 transition-all duration-200 cursor-pointer shadow-xs ${
        isActive
          ? "border-primary ring-2 ring-primary/10"
          : "border-border hover:border-primary/40"
      }`}
    >
      {/* Top Row: Minimal 4-Pip Position Indicator (Left) + Subtle Active Indicator (Right) */}
      <div className="flex items-center justify-between gap-2">
        <div aria-hidden="true" className="inline-flex items-center gap-1">
          {[0, 1, 2, 3].map((dotIdx) => {
            const isCurrentSlot = dotIdx === slotIndex
            return (
              <span
                key={dotIdx}
                className={`h-1.5 rounded-full transition-all duration-200 ${
                  isCurrentSlot
                    ? isActive
                      ? "w-4 bg-[#0F254A]"
                      : "w-3.5 bg-[#0F254A]/65 group-hover:bg-[#0F254A]"
                    : "w-1.5 bg-border"
                }`}
              />
            )
          })}
        </div>

        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider transition-colors ${
            isActive
              ? "bg-[#0F254A] text-white"
              : "bg-secondary/60 text-muted-foreground group-hover:text-foreground"
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              isActive
                ? "bg-emerald-400"
                : "bg-border group-hover:bg-primary/50"
            }`}
          />
          <span>{statusLabel || (isActive ? "Active" : "Filter")}</span>
        </span>
      </div>

      {/* Bottom Row: Numeral + Title/Sub (Left) & Minimalist 5-Bar Sparkline (Right) */}
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <div className="text-3xl sm:text-4xl font-black tracking-tighter text-[#0F254A] leading-none">
            {value}
          </div>
          <div className="text-xs font-extrabold text-foreground mt-2 leading-tight truncate">
            {title}
          </div>
          <div className="text-[11px] text-muted-foreground mt-0.5 truncate">
            {sub}
          </div>
        </div>

        {/* Minimalist 5-Bar Geometric Sparkline */}
        <div
          aria-hidden="true"
          className="flex items-end gap-[3.5px] h-7 shrink-0 pb-0.5"
        >
          {BAR_PATTERN.map((heightPx, idx) => {
            const isLit = idx < activeBars
            return (
              <span
                key={idx}
                style={{ height: `${heightPx}px` }}
                className={`w-[4px] rounded-full transition-all duration-300 ${
                  isLit
                    ? isActive
                      ? "bg-[#0F254A]"
                      : "bg-[#0F254A]/70 group-hover:bg-[#0F254A]"
                    : "bg-secondary"
                }`}
              />
            )
          })}
        </div>
      </div>
    </button>
  )
}
