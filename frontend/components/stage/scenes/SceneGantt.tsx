"use client";
/**
 * SceneGantt — Deep-Dive chapter: builds the Gantt chart left-to-right.
 */
import { useState } from "react";
import { motion } from "motion/react";
import { ArrowRight } from "lucide-react";
import { useScene } from "@/lib/scene-store";
import { AnimatedGantt } from "./AnimatedGantt";

export function SceneGantt() {
  const next = useScene((s) => s.next);
  const [done, setDone] = useState(false);

  return (
    <div className="flex-1 flex flex-col">
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="px-6 md:px-16 pt-8 pb-4 flex items-end justify-between gap-6 hairline-b"
      >
        <div>
          <div className="flex items-center gap-3 mb-2">
            <span className="h-px w-8 bg-accent" />
            <span className="label-mono-bright">Scene 03 · Gantt</span>
          </div>
          <h2 className="font-display text-3xl md:text-5xl tracking-tight leading-none">
            The Gantt.
            <span className="font-display-italic text-muted-foreground ml-3 text-2xl md:text-3xl">
              slices fill in execution order
            </span>
          </h2>
        </div>
        <button
          onClick={next}
          className="group inline-flex items-baseline gap-2 shrink-0 self-start mt-3"
        >
          <span className="label-mono group-hover:text-accent transition-colors">
            {done ? "continue" : "skip"}
          </span>
          <ArrowRight className="h-4 w-4 text-accent group-hover:translate-x-1 transition-transform" />
        </button>
      </motion.div>

      <div className="flex-1 px-6 md:px-16 py-8 flex flex-col">
        <AnimatedGantt onComplete={() => setDone(true)} />
      </div>
    </div>
  );
}
