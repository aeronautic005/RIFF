"use client"

/**
 * Shared decorative corner accent for the unified Deep Navy hero cards.
 * Currently testing Option 3: Subtle Brand Watermark.
 */
export function HeroAccent() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none absolute -top-8 -right-8 w-52 h-52 sm:w-60 sm:h-60 flex items-center justify-center"
      style={{
        maskImage: "radial-gradient(circle at 65% 35%, black 35%, transparent 82%)",
        WebkitMaskImage: "radial-gradient(circle at 65% 35%, black 35%, transparent 82%)",
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/worshipflow-icon.png"
        alt=""
        className="w-full h-full object-contain opacity-[0.09] brightness-0 invert -rotate-6"
      />
    </div>
  )
}
