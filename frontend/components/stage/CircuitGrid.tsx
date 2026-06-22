"use client";
/**
 * CircuitGrid — extremely subtle SVG grid that gives the background a
 * tech / circuit-board feel. Sits above the orbs, below particles.
 */
export function CircuitGrid() {
  return (
    <svg
      aria-hidden
      className="absolute inset-0 w-full h-full pointer-events-none opacity-[0.07]"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <pattern id="circuit" width="60" height="60" patternUnits="userSpaceOnUse">
          <path d="M0 30 H60 M30 0 V60" stroke="#a5b4fc" strokeWidth="0.5" fill="none" />
          <circle cx="30" cy="30" r="1.2" fill="#a5b4fc" />
        </pattern>
        <radialGradient id="circuit-mask" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="white" stopOpacity="1" />
          <stop offset="100%" stopColor="white" stopOpacity="0" />
        </radialGradient>
        <mask id="grid-mask">
          <rect width="100%" height="100%" fill="url(#circuit-mask)" />
        </mask>
      </defs>
      <rect width="100%" height="100%" fill="url(#circuit)" mask="url(#grid-mask)" />
    </svg>
  );
}
