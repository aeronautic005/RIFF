"use client"

import { useId } from "react"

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
  const uid = useId().replace(/:/g, "")
  const clamped = Math.max(0, Math.min(100, Math.round(percent)))

  // Typography metrics calibrated to viewBox="0 0 240 116"
  const isThreeDigits = clamped >= 100
  const numberFontSize = isThreeDigits ? 74 : 90
  const percentFontSize = isThreeDigits ? 28 : 34
  const glyphTop = isThreeDigits ? 36 : 26
  const glyphBottom = 96
  const glyphHeight = glyphBottom - glyphTop

  // Calculate exact liquid surface Y position within the numeral height
  const liquidY =
    clamped === 0
      ? glyphBottom + 6
      : clamped === 100
      ? glyphTop - 8
      : glyphBottom - (clamped / 100) * glyphHeight

  const remaining = Math.max(0, totalCount - readyCount)

  const maskId = `liquid-mask-${uid}`
  const fillGradId = `liquid-grad-${uid}`
  const shadowFilterId = `carved-shadow-${uid}`

  const textCenterX = isThreeDigits ? 105 : 108
  const percentX = isThreeDigits ? 186 : clamped >= 10 ? 174 : 148

  return (
    <div className="rounded-3xl border border-border bg-card p-5 shadow-xs space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-sm font-extrabold tracking-tight text-foreground truncate">
            {isViewingSelf ? "Preparedness" : `${memberName}'s Level`}
          </h2>
          <p className="text-[11px] text-muted-foreground truncate">
            {memberRole} · Sunday Prep
          </p>
        </div>
        <span
          className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0 ${
            clamped === 100
              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
              : "bg-secondary text-foreground border border-border"
          }`}
        >
          {readyCount}/{totalCount} Ready
        </span>
      </div>

      {/* Sculpted Liquid-Fill Typography Stage */}
      <div className="relative rounded-2xl bg-[#F8FAFD] border border-border/70 px-3 py-4 flex flex-col items-center justify-center overflow-hidden">
        <svg
          viewBox="0 0 240 116"
          className="w-full max-w-[232px] h-auto select-none"
          role="img"
          aria-label={`${clamped}% prepared`}
        >
          <defs>
            {/* Mask shaped by the bold numerals + % */}
            <mask id={maskId}>
              <rect x="0" y="0" width="240" height="116" fill="black" />
              <text
                x={textCenterX}
                y={glyphBottom}
                textAnchor="middle"
                fill="white"
                fontSize={numberFontSize}
                fontWeight="900"
                letterSpacing="-3.5"
                style={{ fontFamily: "var(--font-sans), 'Plus Jakarta Sans', system-ui, sans-serif" }}
              >
                {clamped}
              </text>
              <text
                x={percentX}
                y={glyphBottom - 2}
                textAnchor="start"
                fill="white"
                fontSize={percentFontSize}
                fontWeight="900"
                style={{ fontFamily: "var(--font-sans), 'Plus Jakarta Sans', system-ui, sans-serif" }}
              >
                %
              </text>
            </mask>

            {/* Deep Navy to Cobalt rising liquid gradient */}
            <linearGradient id={fillGradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={clamped === 100 ? "#1D4ED8" : "#2563EB"} />
              <stop offset="42%" stopColor="#16396F" />
              <stop offset="100%" stopColor="#0F254A" />
            </linearGradient>

            {/* Carved / debossed inner shadow filter for recessed depth */}
            <filter id={shadowFilterId} x="-10%" y="-10%" width="120%" height="120%">
              <feOffset dx="0" dy="3.2" />
              <feGaussianBlur stdDeviation="2.8" result="offset-blur" />
              <feComposite
                operator="out"
                in="SourceAlpha"
                in2="offset-blur"
                result="inverse"
              />
              <feFlood floodColor="#0F254A" floodOpacity="0.32" result="shadow-color" />
              <feComposite operator="in" in="shadow-color" in2="inverse" result="inner-shadow" />
            </filter>
          </defs>

          {/* Masked liquid fill container */}
          <g mask={`url(#${maskId})`}>
            {/* Unfilled recessed cavity background */}
            <rect x="0" y="0" width="240" height="116" fill="#E6ECF5" />

            {/* Animated rising liquid fill */}
            <g
              style={{
                transform: `translateY(${liquidY}px)`,
                transition: "transform 700ms cubic-bezier(0.22, 1, 0.36, 1)",
              }}
            >
              {/* Soft meniscus highlight band along water surface */}
              <path
                d="M 0 3 Q 60 -2 120 2 T 240 1 L 240 120 L 0 120 Z"
                fill="#60A5FA"
                opacity="0.45"
              />
              {/* Main Deep Navy liquid body */}
              <path
                d="M 0 5 Q 60 1 120 4.5 T 240 3.5 L 240 124 L 0 124 Z"
                fill={`url(#${fillGradId})`}
              />
            </g>
          </g>

          {/* Carved inner-shadow overlay on the letterforms */}
          <g filter={`url(#${shadowFilterId})`} pointerEvents="none">
            <text
              x={textCenterX}
              y={glyphBottom}
              textAnchor="middle"
              fill="#0F254A"
              fontSize={numberFontSize}
              fontWeight="900"
              letterSpacing="-3.5"
              style={{ fontFamily: "var(--font-sans), 'Plus Jakarta Sans', system-ui, sans-serif" }}
            >
              {clamped}
            </text>
            <text
              x={percentX}
              y={glyphBottom - 2}
              textAnchor="start"
              fill="#0F254A"
              fontSize={percentFontSize}
              fontWeight="900"
              style={{ fontFamily: "var(--font-sans), 'Plus Jakarta Sans', system-ui, sans-serif" }}
            >
              %
            </text>
          </g>
        </svg>

        <p className="text-[11px] font-semibold text-muted-foreground -mt-1">
          {totalCount === 0
            ? "No songs scheduled yet"
            : clamped === 100
            ? "All set for Sunday morning!"
            : `${remaining} ${remaining === 1 ? "song" : "songs"} left to reach 100%`}
        </p>
      </div>

      {/* Segmented Status Micro-Bar + Legend */}
      <div className="space-y-2.5">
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

        <div className="grid grid-cols-3 gap-1.5 text-center">
          <div className="rounded-xl bg-secondary/50 py-1.5 px-1">
            <div className="text-xs font-extrabold text-foreground leading-none">{readyCount}</div>
            <div className="inline-flex items-center gap-1 text-[10px] font-semibold text-muted-foreground mt-1">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
              <span>Ready</span>
            </div>
          </div>
          <div className="rounded-xl bg-secondary/50 py-1.5 px-1">
            <div className="text-xs font-extrabold text-foreground leading-none">{needsWorkCount}</div>
            <div className="inline-flex items-center gap-1 text-[10px] font-semibold text-muted-foreground mt-1">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
              <span>Work</span>
            </div>
          </div>
          <div className="rounded-xl bg-secondary/50 py-1.5 px-1">
            <div className="text-xs font-extrabold text-foreground leading-none">{notStartedCount}</div>
            <div className="inline-flex items-center gap-1 text-[10px] font-semibold text-muted-foreground mt-1">
              <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
              <span>Pending</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
