"use client"

/**
 * Shared decorative corner accent for the unified Deep Navy hero cards.
 * Option 1 (Minimalist Audio Waveform Bars) + whisper-soft Option 5 corner glow.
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
  { height: 96, opacity: 0.18 },
  { height: 64, opacity: 0.15 },
  { height: 42, opacity: 0.12 },
  { height: 74, opacity: 0.14 },
  { height: 32, opacity: 0.1 },
]

export function HeroAccent() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none absolute inset-0 overflow-hidden"
    >
      {/* Whisper-soft corner glow behind the waveform */}
      <div
        className="absolute -top-24 -right-24 w-72 h-72 sm:w-80 sm:h-80 rounded-full"
        style={{
          background:
            "radial-gradient(circle at center, rgba(59, 130, 246, 0.16) 0%, rgba(37, 99, 235, 0.07) 42%, rgba(15, 37, 74, 0) 72%)",
        }}
      />

      {/* Minimalist audio waveform bars */}
      <div className="absolute top-5 right-6 flex items-center gap-[5px]">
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
    </div>
  )
}
