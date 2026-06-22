"use client";
/**
 * SceneController — VERTICAL slide-deck for the Simulation page.
 *
 *   Forward (Next):  current → exits UP   (-100%), next ↑ enters from BELOW (+100% → 0)
 *   Back     (Prev):  current → exits DOWN (+100%), prev ↓ enters from ABOVE (-100% → 0)
 *
 * Feels like scrolling down a long magazine article: pressing → / Next
 * lifts the current scene off the top, the next scene rises from below.
 * Back reverses — the just-read scene drops back, the older scene falls in from above.
 *
 * The active scene is supplied as `children`. The direction comes from
 * `useScene().direction`. Wrapped in Motion AnimatePresence mode="wait"
 * so the exit completes before the next enters.
 */
import { AnimatePresence, motion } from "motion/react";
import { useScene } from "@/lib/scene-store";
import type { ReactNode } from "react";

const variants = {
  enter: (dir: "forward" | "back") => ({
    y: dir === "forward" ? "100%" : "-100%",
    opacity: 0,
  }),
  center: { y: 0, opacity: 1 },
  exit: (dir: "forward" | "back") => ({
    y: dir === "forward" ? "-100%" : "100%",
    opacity: 0,
  }),
};

export function SceneController({
  sceneKey,
  children,
}: {
  sceneKey: string;
  children: ReactNode;
}) {
  const direction = useScene((s) => s.direction);

  return (
    <div className="relative flex-1 min-h-0 overflow-hidden">
      <AnimatePresence mode="wait" custom={direction} initial={false}>
        <motion.div
          key={sceneKey}
          custom={direction}
          variants={variants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{
            y: { type: "spring", stiffness: 230, damping: 28, mass: 0.9 },
            opacity: { duration: 0.25 },
          }}
          className="absolute inset-0 flex flex-col"
        >
          {children}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
