"use client";
/**
 * Stage — root of the 3-page cinematic flow. Renders the persistent
 * CinematicBackground once, then crossfades between the three pages
 * using AnimatePresence in "wait" mode.
 *
 *   landing → input → simulation
 *
 * Background `dim` is true on the Simulation page so the dense panels
 * read cleanly.
 */
import { AnimatePresence, motion } from "motion/react";
import { useStage } from "@/lib/stage-store";
import { CinematicBackground } from "./CinematicBackground";
import { LandingPage } from "./LandingPage";
import { InputPage } from "./InputPage";
import { SimulationPage } from "./SimulationPage";

const TRANSITION = { duration: 0.7, ease: [0.22, 1, 0.36, 1] as const };

export function Stage() {
  const page = useStage((s) => s.page);

  return (
    <>
      <CinematicBackground dim={page === "simulation"} />
      <AnimatePresence mode="wait">
        {page === "landing" && (
          <motion.div
            key="landing"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 1.04, filter: "blur(8px)" }}
            transition={TRANSITION}
          >
            <LandingPage />
          </motion.div>
        )}
        {page === "input" && (
          <motion.div
            key="input"
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={TRANSITION}
          >
            <InputPage />
          </motion.div>
        )}
        {page === "simulation" && (
          <motion.div
            key="simulation"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.02 }}
            transition={TRANSITION}
          >
            <SimulationPage />
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
