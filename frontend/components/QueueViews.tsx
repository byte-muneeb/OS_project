"use client";
/**
 * QueueViews — three editorial columns showing Ready / Waiting /
 * Suspended snapshots at the current simulation tick.
 */
import { AnimatePresence } from "motion/react";
import { useMemo } from "react";
import { useSim, activeResult, processSnapshot } from "@/lib/store";
import { ProcessCard } from "./ProcessCard";
import type { ProcessState } from "@/lib/types";

const QUEUES: { key: ProcessState[]; title: string; accent: string }[] = [
  { key: ["ready"], title: "Ready", accent: "#93c5fd" },
  { key: ["waiting"], title: "Waiting · I/O", accent: "#fcd34d" },
  { key: ["suspended_ready", "suspended_waiting"], title: "Suspended", accent: "#c084fc" },
];

export function QueueViews() {
  const result = useSim((s) => s.result);
  const activeAlgo = useSim((s) => s.activeAlgorithm);
  const t = useSim((s) => s.currentTime);
  const processes = useSim((s) => s.processes);

  const snap = useMemo(() => {
    const active = activeResult({ result, activeAlgorithm: activeAlgo });
    if (!active) return [];
    return processSnapshot(active, t, processes);
  }, [result, activeAlgo, t, processes]);

  return (
    <div>
      <div className="flex items-baseline gap-3 mb-4">
        <span className="h-px w-6 bg-accent" />
        <span className="label-mono-bright">Queues — final state</span>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-px bg-border hairline">
        {QUEUES.map(({ key, title, accent }) => {
          const items = snap.filter((s) => key.includes(s.state));
          return (
            <div key={title} className="bg-background p-4 min-h-[120px]">
              <div className="flex items-baseline justify-between mb-3">
                <span className="label-mono-bright" style={{ color: accent }}>
                  {title}
                </span>
                <span className="label-num text-xs text-muted-foreground">
                  {String(items.length).padStart(2, "0")}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <AnimatePresence mode="popLayout">
                  {items.map((p) => {
                    const init = processes.find((q) => q.pid === p.pid);
                    return (
                      <ProcessCard
                        key={p.pid + p.state}
                        pid={p.pid}
                        burst={init?.burst_time}
                        remaining={p.remaining}
                        priority={init?.priority}
                        size="sm"
                      />
                    );
                  })}
                </AnimatePresence>
                {items.length === 0 && (
                  <span className="label-mono opacity-50">empty</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
