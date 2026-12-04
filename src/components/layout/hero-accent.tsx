"use client"

/**
 * Shared decorative corner accent for the unified Deep Navy hero cards.
 * Currently testing Option 4: Architectural Dot Matrix Fade.
 */
export function HeroAccent() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none absolute top-0 right-0 w-72 sm:w-80 h-44"
      style={{
        backgroundImage: "radial-gradient(rgba(255, 255, 255, 0.22) 1.25px, transparent 1.25px)",
        backgroundSize: "16px 16px",
        maskImage: "radial-gradient(ellipse at 92% 8%, black 18%, transparent 72%)",
        WebkitMaskImage: "radial-gradient(ellipse at 92% 8%, black 18%, transparent 72%)",
      }}
    />
  )
}
