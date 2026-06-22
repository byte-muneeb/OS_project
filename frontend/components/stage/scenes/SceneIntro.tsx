"use client";
/**
 * SceneIntro — opening title card for the Simulation page (editorial).
 *
 *   Field Notes · II
 *   ─────────────────────
 *   Tracing the journey
 *   under FCFS.
 *
 *   Italic deck explaining what's about to happen.
 *
 *   [chip] [chip] [chip] [chip]
 *
 *   [ continue ↗ ]
 *
 * Auto-advances at AUTO_ADVANCE_MS or on user click "Continue".
 */
import { useEffect } from "react";
import { motion } from "motion/react";
import { ArrowRight } from "lucide-react";
import { useSim } from "@/lib/store";
import { useScene } from "@/lib/scene-store";
import { colorForPid } from "@/lib/colors";

const AUTO_ADVANCE_MS = 3500;

export function SceneIntro() {
  const viewMode = useSim((s) => s.viewMode);
  const algorithms = useSim((s) => s.algorithms);
  const processes = useSim((s) => s.processes);
  const next = useScene((s) => s.next);

  useEffect(() => {
    const id = setTimeout(next, AUTO_ADVANCE_MS);
    return () => clearTimeout(id);
  }, [next]);

  const algoText =
    viewMode === "deep_dive"
      ? algorithms[0]?.replace("_", " ").toUpperCase()
      : `${algorithms.length} algorithms`;
  const title =
    viewMode === "deep_dive"
      ? "Tracing the journey"
      : "Same workload";
  const subTitle =
    viewMode === "deep_dive" ? `under ${algoText}.` : `${algoText} race.`;
  const dek =
    viewMode === "deep_dive"
      ? "Each process enters at its arrival time, travels through schedulers and states, then exits. We'll watch one full pass — then read the numbers."
      : "Six implementations meet the same arrivals, the same bursts, the same I/O. Their Gantts race side-by-side; the metrics tell us who won.";

  return (
    <div className="flex-1 flex flex-col px-6 md:px-16 py-12">
      {/* Kicker */}
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1, duration: 0.5 }}
        className="flex items-center gap-3 mb-8"
      >
        <span className="h-px w-10 bg-accent" />
        <span className="label-mono-bright">
          Field Notes · {viewMode === "deep_dive" ? "II" : "II"}
        </span>
      </motion.div>

      {/* Heading */}
      <motion.h1
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2, duration: 0.8 }}
        className="font-display text-5xl md:text-7xl leading-[0.95] tracking-tight max-w-4xl"
      >
        {title}
        <span className="block font-display-italic text-muted-foreground">
          {subTitle}
        </span>
      </motion.h1>

      {/* Dek */}
      <motion.p
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.45, duration: 0.6 }}
        className="mt-8 text-base md:text-lg text-foreground/70 max-w-3xl leading-relaxed"
      >
        {dek}
      </motion.p>

      {/* Workload chips */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.8, duration: 0.5 }}
        className="mt-12 flex flex-wrap items-center gap-x-6 gap-y-3 max-w-3xl"
      >
        <span className="label-mono">Cast</span>
        {processes.map((p) => (
          <span
            key={p.pid}
            className="inline-flex items-baseline gap-2 label-num text-sm"
          >
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{
                background: colorForPid(p.pid),
                boxShadow: `0 0 8px ${colorForPid(p.pid)}`,
              }}
            />
            <span className="text-foreground/80 font-semibold">{p.pid}</span>
            <span className="text-muted-foreground">
              AT{p.arrival_time} · BT{p.burst_time}
            </span>
          </span>
        ))}
      </motion.div>

      {/* Continue */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.1, duration: 0.5 }}
        className="mt-auto pt-12 flex items-center justify-between"
      >
        <button onClick={next} className="group inline-flex items-baseline gap-4">
          <span className="label-mono-bright group-hover:text-accent transition-colors">
            begin
          </span>
          <span className="font-display text-3xl md:text-4xl link-underline group-hover:text-accent transition-colors">
            press play
          </span>
          <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-2 text-accent" />
        </button>
        <span className="label-mono">auto-plays in 3.5s</span>
      </motion.div>
    </div>
  );
}
