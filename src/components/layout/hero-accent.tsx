"use client"

import { useId } from "react"

/**
 * Shared decorative corner accent for the unified Deep Navy hero cards.
 * Currently testing Option 2: Flowing Musical Staff Lines.
 */
const STAFF_OFFSETS = [0, 11, 22, 33, 44]

export function HeroAccent() {
  const uid = useId().replace(/:/g, "")
  const strokeGradId = `staff-grad-${uid}`

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none absolute top-0 right-0 w-[340px] sm:w-[400px] h-[160px] overflow-hidden"
    >
      <svg
        viewBox="0 0 400 160"
        fill="none"
        className="w-full h-full"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id={strokeGradId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
            <stop offset="35%" stopColor="#DBEAFE" stopOpacity="0.16" />
            <stop offset="80%" stopColor="#FFFFFF" stopOpacity="0.13" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.05" />
          </linearGradient>
        </defs>

        {STAFF_OFFSETS.map((offset, idx) => {
          const y1 = 76 + offset
          const cy1 = 22 + offset * 0.92
          const cy2 = 104 + offset * 0.95
          const y2 = 24 + offset * 0.88
          return (
            <path
              key={idx}
              d={`M 10 ${y1} C 125 ${cy1}, 255 ${cy2}, 410 ${y2}`}
              stroke={`url(#${strokeGradId})`}
              strokeWidth="1.25"
              strokeLinecap="round"
            />
          )
        })}
      </svg>
    </div>
  )
}
