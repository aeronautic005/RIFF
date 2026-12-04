"use client"

/**
 * Shared decorative corner accent for the unified Deep Navy hero cards.
 * Currently testing Option 1: Minimalist Audio Waveform Bars.
 */
const WAVEFORM_BARS = [
  { height: 18, opacity: 0.05 },
  { height: 34, opacity: 0.07 },
  { height: 24, opacity: 0.08 },
  { height: 52, opacity: 0.1 },
  { height: 36, opacity: 0.11 },
  { height: 68, opacity: 0.13 },
  { height: 46, opacity: 0.14 },
  { height: 84, opacity: 0.16 },
  { height: 58, opacity: 0.15 },
  { height: 96, opacity: 0.17 },
  { height: 64, opacity: 0.15 },
  { height: 42, opacity: 0.12 },
  { height: 74, opacity: 0.14 },
  { height: 32, opacity: 0.1 },
]

export function HeroAccent() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none absolute top-5 right-6 flex items-center gap-[5px]"
    >
      {WAVEFORM_BARS.map((bar, idx) => (
        <span
          key={idx}
          style={{
            height: `${bar.height}px`,
            opacity: bar.opacity,
          }}
          className="w-[4px] rounded-full bg-gradient-to-b from-blue-100 via-white to-white/40"
        />
      ))}
    </div>
  )
}
