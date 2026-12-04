"use client"

/**
 * Shared decorative corner accent for the unified Deep Navy hero cards.
 * Option 4 (Architectural Dot Matrix) + whisper-soft Option 5 corner glow.
 */
export function HeroAccent() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none absolute inset-0 overflow-hidden"
    >
      {/* Whisper-soft corner glow behind the dot matrix */}
      <div
        className="absolute -top-24 -right-24 w-72 h-72 sm:w-80 sm:h-80 rounded-full"
        style={{
          background:
            "radial-gradient(circle at center, rgba(59, 130, 246, 0.16) 0%, rgba(37, 99, 235, 0.07) 42%, rgba(15, 37, 74, 0) 72%)",
        }}
      />

      {/* Architectural dot matrix with smooth radial fade */}
      <div
        className="absolute top-0 right-0 w-72 sm:w-80 h-44"
        style={{
          backgroundImage:
            "radial-gradient(rgba(255, 255, 255, 0.24) 1.25px, transparent 1.25px)",
          backgroundSize: "16px 16px",
          maskImage: "radial-gradient(ellipse at 92% 8%, black 20%, transparent 72%)",
          WebkitMaskImage: "radial-gradient(ellipse at 92% 8%, black 20%, transparent 72%)",
        }}
      />
    </div>
  )
}
