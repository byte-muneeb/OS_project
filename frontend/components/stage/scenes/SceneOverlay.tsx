"use client";
/**
 * SceneOverlay — editorial chapter navigator. Sits at the very bottom
 * of the simulation page as a hairline strip with chapter dots and
 * Prev/Next at the edges. Vertical scene transitions, so keys map:
 *   ↓ / → / Space / PageDown  → next
 *   ↑ / ← / PageUp            → back
 */
import { useEffect } from "react";
import { ChevronUp, ChevronDown } from "lucide-react";
import { useScene } from "@/lib/scene-store";
import { motion } from "motion/react";

interface SceneOverlayProps {
  count: number;
  labels: string[];
}

export function SceneOverlay({ count, labels }: SceneOverlayProps) {
  const sceneIndex = useScene((s) => s.sceneIndex);
  const next = useScene((s) => s.next);
  const prev = useScene((s) => s.prev);
  const goTo = useScene((s) => s.goTo);

  const canPrev = sceneIndex > 0;
  const canNext = sceneIndex < count - 1;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.matches("input, textarea, [contenteditable]")) return;
      // Vertical scenes: ↓ / Right / Space / PageDown advance; ↑ / Left / PageUp go back.
      if ((e.key === "ArrowDown" || e.key === "ArrowRight" || e.key === "PageDown" || e.key === " ") && canNext) {
        e.preventDefault();
        next();
      } else if ((e.key === "ArrowUp" || e.key === "ArrowLeft" || e.key === "PageUp") && canPrev) {
        e.preventDefault();
        prev();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, prev, canNext, canPrev]);

  return (
    <motion.div
      initial={{ y: 40, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ delay: 0.4, duration: 0.5 }}
      className="hairline-t bg-background"
    >
      <div className="grid grid-cols-12 items-center min-h-[68px]">
        {/* Prev */}
        <button
          onClick={prev}
          disabled={!canPrev}
          aria-label="previous chapter"
          className="col-span-2 group flex items-center gap-3 px-4 md:px-8 py-4 border-r border-border disabled:opacity-30"
        >
          <ChevronUp className="h-4 w-4 group-hover:-translate-y-1 transition-transform" />
          <span className="label-mono group-hover:text-foreground transition-colors">
            back
          </span>
        </button>

        {/* Chapter ticker */}
        <div className="col-span-8 flex items-center justify-center gap-8">
          {labels.map((label, i) => {
            const active = i === sceneIndex;
            const seen = i < sceneIndex;
            return (
              <button
                key={label + i}
                onClick={() => goTo(i)}
                className="group flex items-baseline gap-2"
                aria-label={label}
              >
                <span
                  className={`label-num text-xs ${
                    active
                      ? "text-accent"
                      : seen
                      ? "text-foreground/60"
                      : "text-muted-foreground"
                  }`}
                >
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span
                  className={`font-display text-base transition-colors ${
                    active
                      ? "text-foreground"
                      : "text-muted-foreground group-hover:text-foreground/80"
                  }`}
                >
                  {label.toLowerCase()}
                </span>
                {active && (
                  <motion.span
                    layoutId="scene-underline"
                    className="ml-1 h-px w-6 bg-accent"
                    transition={{ type: "spring", stiffness: 320, damping: 30 }}
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Next */}
        <button
          onClick={next}
          disabled={!canNext}
          aria-label="next chapter"
          className="col-span-2 group flex items-center justify-end gap-3 px-4 md:px-8 py-4 border-l border-border disabled:opacity-30"
        >
          <span
            className={`label-mono transition-colors ${
              canNext ? "text-accent" : ""
            } group-hover:text-foreground`}
          >
            next
          </span>
          <ChevronDown className="h-4 w-4 group-hover:translate-y-1 transition-transform" />
        </button>
      </div>
    </motion.div>
  );
}
