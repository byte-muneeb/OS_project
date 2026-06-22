"use client";
/**
 * Vignette — top-layer corner darkening that focuses the eye on
 * the centre of the viewport. Single pure-CSS overlay.
 */
export function Vignette() {
  return (
    <div
      aria-hidden
      className="absolute inset-0 pointer-events-none"
      style={{
        background:
          "radial-gradient(ellipse at center, transparent 40%, rgba(0,0,0,0.55) 100%)",
      }}
    />
  );
}
