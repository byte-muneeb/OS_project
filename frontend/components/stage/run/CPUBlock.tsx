"use client";
/**
 * CPUBlock — the hero "execution unit" of the diagram.
 *
 *   ┌──── CPU ─────────────────────────────────┐
 *   │   ALGO · MODE              ctx-switch 4   │
 *   │   ┌──────── PCB ─────────┐                │
 *   │   │   ● P2     3/7       │   EXECUTING    │
 *   │   │   ████████░░░ 57%    │                │
 *   │   └──────────────────────┘                │
 *   │   quantum: ▓▓▓░ 1.4 / 2                  │  (only for RR / MLQ)
 *   └───────────────────────────────────────────┘
 *
 * - Subtle rotating accent ring when something is running.
 * - "IDLE" placeholder when no PCB is on the CPU.
 * - Quantum bar only shown when `quantumTotal` > 0.
 * - Receives the running PID, its derived remaining/used, and the
 *   quantum window (start/total) for the current dispatch slice.
 */
import { motion } from "motion/react";
import { PCBCard } from "./PCBCard";

interface CPUBlockProps {
  runningPid: string | null;
  burst?: number;
  remaining?: number;
  algorithm: string;
  mode: string;
  contextSwitches: number;
  /** Tick when the current dispatch began (for quantum readout). */
  dispatchStart?: number;
  /** Quantum length in ticks (0/undefined hides the bar). */
  quantumTotal?: number;
  tNow: number;
}

export function CPUBlock({
  runningPid,
  burst,
  remaining,
  algorithm,
  mode,
  contextSwitches,
  dispatchStart,
  quantumTotal,
  tNow,
}: CPUBlockProps) {
  const showQuantum =
    !!quantumTotal &&
    quantumTotal > 0 &&
    dispatchStart != null &&
    runningPid != null;
  const qElapsed = showQuantum ? Math.max(0, tNow - (dispatchStart ?? 0)) : 0;
  const qFrac = showQuantum
    ? Math.min(1, qElapsed / Math.max(0.001, quantumTotal!))
    : 0;

  return (
    <div className="relative overflow-hidden">
      {runningPid && (
        <motion.div
          aria-hidden
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "conic-gradient(from 0deg, #f9731600, #f9731680, #f9731600)",
            filter: "blur(3px)",
            opacity: 0.35,
          }}
          animate={{ rotate: 360 }}
          transition={{ duration: 8, ease: "linear", repeat: Infinity }}
        />
      )}

      <div
        className="relative hairline px-3 py-2 flex flex-col gap-1.5 min-w-[170px]"
        style={{
          background: runningPid
            ? "linear-gradient(180deg, rgba(249,115,22,0.08), rgba(10,10,12,0.85))"
            : "rgba(10,10,12,0.75)",
          borderColor: runningPid ? "#f9731677" : "#2e2a26",
          boxShadow: runningPid ? "inset 0 0 12px #f9731622" : "none",
          transition: "background 220ms, border-color 220ms, box-shadow 220ms",
        }}
      >
        <div className="flex items-baseline justify-between gap-2">
          <span className="label-mono-bright text-[10px]">CPU</span>
          <span className="label-mono text-[9px] text-muted-foreground truncate">
            ctx-sw {contextSwitches}
          </span>
        </div>
        <div className="label-mono text-[9px] truncate" style={{ color: "#a1a1a3" }}>
          <span className="uppercase">{algorithm.replace("_", " ")}</span>
          <span className="mx-1 text-muted-foreground">·</span>
          <span className="text-muted-foreground">{mode.replace("_", "-")}</span>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {runningPid ? (
            <PCBCard
              pid={runningPid}
              burst={burst}
              remaining={remaining}
              size="default"
              highlight
            />
          ) : (
            <div className="hairline px-2 py-1 label-mono text-muted-foreground text-[10px]">
              idle
            </div>
          )}
          <motion.span
            key={runningPid ?? "idle"}
            initial={{ opacity: 0, x: -4 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.25 }}
            className="label-mono-bright text-[9px]"
            style={{ color: runningPid ? "#f97316" : "#7a7570" }}
          >
            {runningPid ? "EXEC" : "IDLE"}
          </motion.span>
        </div>

        {showQuantum && (
          <div className="flex items-center gap-2">
            <span className="label-mono text-[9px]">quantum</span>
            <div className="relative flex-1 h-1 bg-white/5 overflow-hidden">
              <div
                className="absolute inset-y-0 left-0"
                style={{
                  width: `${qFrac * 100}%`,
                  background: qFrac > 0.85 ? "#ef4444" : "#f97316",
                  transition: "width 200ms ease, background 200ms",
                }}
              />
            </div>
            <span className="label-num text-[9px] text-muted-foreground">
              {qElapsed.toFixed(1)} / {quantumTotal}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
