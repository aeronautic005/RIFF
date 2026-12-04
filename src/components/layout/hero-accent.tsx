"use client"

/**
 * Shared decorative corner accent for the unified Deep Navy hero cards.
 * Currently testing Option 5: Pure Atmospheric Corner Glow.
 */
export function HeroAccent() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none absolute -top-20 -right-20 w-80 h-80 sm:w-96 sm:h-96 rounded-full"
      style={{
        background:
          "radial-gradient(circle at center, rgba(59, 130, 246, 0.24) 0%, rgba(37, 99, 235, 0.12) 40%, rgba(15, 37, 74, 0) 72%)",
      }}
    />
  )
}
