"use client";
/**
 * SceneMultiGantt — Compare chapter: stacked Gantts racing on the same axis.
 */
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { ArrowRight } from "lucide-react";
import { useSim } from "@/lib/store";
import { useScene } from "@/lib/scene-store";
import { AnimatedGantt } from "./AnimatedGantt";

export function SceneMultiGantt() {
  const result = useSim((s) => s.result);
  const next = useScene((s) => s.next);
  const [completed, setCompleted] = useState(0);
  const total = result?.results.length ?? 0;
  const done = completed >= total && total > 0;

  useEffect(() => setCompleted(0), [result?.results.length]);

  if (!result) return null;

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
            <span className="label-mono-bright">Scene 02 · Race</span>
          </div>
          <h2 className="font-display text-3xl md:text-5xl tracking-tight leading-none">
            The Race.
            <span className="font-display-italic text-muted-foreground ml-3 text-2xl md:text-3xl">
              {total} algorithms · same workload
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

      <div className="flex-1 px-6 md:px-16 py-8 overflow-y-auto">
        <div className="flex flex-col gap-6">
          {result.results.map((r, i) => (
            <motion.div
              key={r.algorithm}
              initial={{ opacity: 0, x: 40 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: i * 0.06 }}
              className="hairline-b pb-6 last:hairline-b-0"
            >
              <div className="flex items-baseline gap-4 mb-2">
                <span className="font-display text-3xl text-accent leading-none">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="font-display text-2xl">
                  {r.algorithm.replace("_", " ")}
                </span>
                <span className="label-mono">{r.mode.replace("_", "-")}</span>
              </div>
              <AnimatedGantt
                algorithmKey={r.algorithm}
                compact
                showTitle={false}
                onComplete={() => setCompleted((c) => c + 1)}
              />
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
