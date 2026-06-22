"use client";
import { AnimatePresence } from "motion/react";
import { useMemo } from "react";
import { useSim, activeResult, processSnapshot } from "@/lib/store";
import { ALL_STATES, type ProcessState } from "@/lib/types";
import { STATE_COLORS, STATE_LABEL } from "@/lib/colors";
import { ProcessCard } from "./ProcessCard";

export function LifecyclePanel() {
  const result = useSim((s) => s.result);
  const activeAlgo = useSim((s) => s.activeAlgorithm);
  const t = useSim((s) => s.currentTime);
  const processes = useSim((s) => s.processes);

  const buckets = useMemo(() => {
    const active = activeResult({ result, activeAlgorithm: activeAlgo });
    const map: Record<ProcessState, { pid: string; burst: number; remaining: number; priority: number }[]> = {
      new: [], ready: [], running: [], waiting: [],
      suspended_ready: [], suspended_waiting: [], terminated: [],
    };
    if (!active) return map;
    const snap = processSnapshot(active, t, processes);
    for (const s of snap) {
      const init = processes.find((p) => p.pid === s.pid);
      map[s.state].push({
        pid: s.pid,
        burst: init?.burst_time ?? 0,
        remaining: s.remaining,
        priority: init?.priority ?? 0,
      });
    }
    return map;
  }, [result, activeAlgo, t, processes]);

  return (
    <div className="grid grid-cols-7 gap-2 h-full">
      {ALL_STATES.map((state) => (
        <div
          key={state}
          className="flex flex-col border border-border/80 rounded-[1rem] bg-card/40 overflow-hidden glow-frame"
        >
          <div
            className="px-2 py-1.5 border-b border-border flex items-center justify-between"
            style={{ background: `linear-gradient(180deg, ${STATE_COLORS[state]}22, transparent)` }}
          >
            <span className="text-[10px] uppercase tracking-wider font-semibold" style={{ color: STATE_COLORS[state] }}>
              {STATE_LABEL[state]}
            </span>
            <span className="text-[10px] font-mono text-muted-foreground">{buckets[state].length}</span>
          </div>
          <div className="flex-1 p-2 flex flex-wrap gap-1.5 content-start overflow-y-auto bg-black/10">
            <AnimatePresence mode="popLayout">
              {buckets[state].map((p) => (
                <ProcessCard
                  key={p.pid}
                  pid={p.pid}
                  burst={p.burst}
                  remaining={p.remaining}
                  priority={p.priority}
                  size="sm"
                  pulsing={state === "running"}
                />
              ))}
            </AnimatePresence>
          </div>
        </div>
      ))}
    </div>
  );
}
