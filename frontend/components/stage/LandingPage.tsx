"use client";
/**
 * LandingPage — page 1, redesigned as a magazine cover.
 *
 *   ┌─ Top masthead bar
 *   │  ISSUE · DATE · CREDITS
 *   ├──────────────────────────
 *   │  [rail]  COVER STORY        [rail]
 *   │  [rail]  OS.                [rail]
 *   │  [rail]  Process            [rail]
 *   │  [rail]  Lifecycle          [rail]
 *   │  [rail]  Italic tagline     [rail]
 *   ├──────────────────────────
 *   │  07 States · 04 Schedulers · 06 Algorithms · 02 Modes
 *   └──────────────────────────
 *
 * Click anywhere or press Enter / Space to advance.
 */
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { useStage } from "@/lib/stage-store";

const TAGLINES = [
  "Watch every process move through New, Ready, Running, Waiting, Suspended, and Terminated states.",
  "Four schedulers. Six CPU algorithms. One deterministic replay engine.",
  "A live OS lab where lifecycle, I/O, and memory pressure are visible instead of assumed.",
];

const ISSUE_DATE = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "long",
  year: "numeric",
}).format(new Date());

export function LandingPage() {
  const goToInput = useStage((s) => s.goToInput);
  const [tagIndex, setTagIndex] = useState(0);

  useEffect(() => {
    const id = setInterval(
      () => setTagIndex((i) => (i + 1) % TAGLINES.length),
      3400,
    );
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        goToInput();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [goToInput]);

  return (
    <section
      onClick={goToInput}
      role="button"
      tabIndex={0}
      aria-label="Enter simulator"
      className="relative min-h-screen w-screen flex flex-col cursor-pointer select-none"
    >
      {/* ── Top masthead ─────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.8 }}
        className="hairline-b flex items-center justify-between px-8 py-4"
      >
        <span className="label-mono">course project · csc203</span>
        <span className="label-mono">{ISSUE_DATE}</span>
        <span className="label-mono hidden sm:inline">Group F · UIT University</span>
      </motion.div>

      {/* ── Editorial cover ──────────────────────────────────── */}
      <div className="flex-1 grid grid-cols-12 min-h-0">
        <motion.aside
          initial={{ opacity: 0, x: -16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2, duration: 0.8 }}
          className="col-span-1 hidden md:flex flex-col items-center justify-between border-r border-border py-12"
        >
          <span
            className="label-mono"
            style={{ writingMode: "vertical-rl" as const, transform: "rotate(180deg)" }}
          >
            OS process lifecycle simulator
          </span>
          <span className="label-mono">N° 001</span>
        </motion.aside>

        <div className="col-span-12 md:col-span-10 flex flex-col justify-center px-6 md:px-16 py-12">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1, duration: 0.6 }}
            className="flex items-center gap-3 mb-8"
          >
            <span className="h-px w-12 bg-accent" />
            <span className="label-mono-bright">project brief</span>
          </motion.div>

          <h1 className="font-display text-[clamp(3rem,11vw,11rem)] leading-[0.9] text-foreground max-w-[11ch]">
            <motion.span
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25, duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
              className="block"
            >
              Process
            </motion.span>
            <motion.span
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.45, duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
              className="block font-display-italic text-accent"
            >
              Lifecycle
            </motion.span>
            <motion.span
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.65, duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
              className="block"
            >
              Simulator
            </motion.span>
          </h1>

          <div className="mt-10 max-w-3xl space-y-6">
            <AnimatePresence mode="wait">
              <motion.p
                key={tagIndex}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.5 }}
                className="font-display-italic text-xl md:text-2xl text-foreground/70 leading-snug"
              >
                {TAGLINES[tagIndex]}
              </motion.p>
            </AnimatePresence>
            <div className="grid gap-px bg-border md:grid-cols-3">
              {[
                ["7 states", "New → Ready → Running → Waiting → Suspended → Terminated"],
                ["4 schedulers", "Job, Long-Term, Short-Term, and Medium-Term decisions"],
                ["2 modes", "Deep-Dive replay and Compare mode with ranked metrics"],
              ].map(([title, body]) => (
                <div key={title} className="bg-background/70 backdrop-blur-sm px-4 py-4">
                  <div className="label-mono-bright">{title}</div>
                  <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{body}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <motion.aside
          initial={{ opacity: 0, x: 16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.3, duration: 0.8 }}
          className="col-span-1 hidden md:flex flex-col items-center justify-between border-l border-border py-12"
        >
          <span className="label-mono">OS / 7 · 4 · 6 · 2</span>
          <span
            className="label-mono"
            style={{ writingMode: "vertical-rl" as const, transform: "rotate(180deg)" }}
          >
            Continued inside →
          </span>
        </motion.aside>
      </div>

      {/* ── Bottom features strip ────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.9, duration: 0.7 }}
        className="hairline-t grid grid-cols-2 md:grid-cols-4 divide-x divide-border"
      >
        {[
          ["07", "States", "New through Terminated, including both suspended states"],
          ["04", "Schedulers", "Job · Long-Term · Short-Term · Medium-Term"],
          ["06", "Algorithms", "FCFS · SJF · LJF · Priority · RR · MLQ"],
          ["02", "Modes", "Deep-Dive replay · Compare mode"],
        ].map(([n, label, blurb]) => (
          <div key={label} className="px-6 py-5 flex flex-col">
            <div className="flex items-baseline gap-3">
              <span className="font-display text-3xl text-accent leading-none">
                {n}
              </span>
              <span className="label-mono-bright">{label}</span>
            </div>
            <span className="mt-2 text-xs text-muted-foreground leading-snug">
              {blurb}
            </span>
          </div>
        ))}
      </motion.div>

      {/* ── Click-anywhere hint (its own hairline row so it never
            overlaps the features strip above) ───────────────────── */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.4, duration: 0.6 }}
        className="hairline-t flex items-center justify-center py-3"
      >
        <span className="label-mono inline-flex items-center gap-3">
          <span className="h-px w-8 bg-foreground/30" />
          Click anywhere to enter the simulator · or press <span className="px-1 py-px hairline">↵</span>
          <span className="h-px w-8 bg-foreground/30" />
        </span>
      </motion.div>
    </section>
  );
}
