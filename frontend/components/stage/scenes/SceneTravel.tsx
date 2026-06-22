"use client";
/**
 * SceneTravel — Deep-Dive chapter that shows processes traveling
 * through the combined scheduler-pipeline + 7-state lifecycle diagram.
 *
 * Editorial title bar (kicker · hed · skip), then the graph fills the
 * canvas.
 */
import { useState } from "react";
import { motion } from "motion/react";
import { ArrowRight } from "lucide-react";
import { useScene } from "@/lib/scene-store";
import { StateLifecycleGraph } from "./StateLifecycleGraph";

export function SceneTravel() {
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
            <span className="label-mono-bright">Scene 02 · Journey</span>
          </div>
          <h2 className="font-display text-3xl md:text-5xl tracking-tight leading-none">
            The Journey.
            <span className="font-display-italic text-muted-foreground ml-3 text-2xl md:text-3xl">
              schedulers up top · states below · tokens are processes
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

      {/* The graph can be taller than the viewport on small windows —
          wrap it in an overflow-y-auto container so the user can scroll. */}
      <div className="flex-1 min-h-0 overflow-y-auto">
        <div className="min-h-full flex flex-col">
          <StateLifecycleGraph onComplete={() => setDone(true)} />
        </div>
      </div>
    </div>
  );
}
