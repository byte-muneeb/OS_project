"use client";
/**
 * IOLog — timestamped activity log (editorial column).
 */
import { useMemo } from "react";
import { useSim, activeResult } from "@/lib/store";
import { colorForPid } from "@/lib/colors";

const RELEVANT = new Set([
  "admit", "load_to_memory", "dispatch", "preempt", "quantum_expired",
  "io_request", "io_complete", "swap_out", "swap_in", "terminate",
]);

const EVENT_LABEL: Record<string, string> = {
  admit: "admitted",
  load_to_memory: "→ ready",
  dispatch: "→ cpu",
  preempt: "preempted",
  quantum_expired: "quantum out",
  io_request: "→ i/o",
  io_complete: "i/o done",
  swap_out: "swapped out",
  swap_in: "swapped in",
  terminate: "terminated",
};

const EVENT_COLOR: Record<string, string> = {
  admit: "#a1a1a3",
  load_to_memory: "#c084fc",
  dispatch: "#f97316",
  preempt: "#ef4444",
  quantum_expired: "#fbbf24",
  io_request: "#fcd34d",
  io_complete: "#84cc16",
  swap_out: "#f472b6",
  swap_in: "#c084fc",
  terminate: "#6e6e74",
};

export function IOLog() {
  const result = useSim((s) => s.result);
  const activeAlgo = useSim((s) => s.activeAlgorithm);
  const active = activeResult({ result, activeAlgorithm: activeAlgo });

  const events = useMemo(() => {
    if (!active) return [];
    return active.events.filter((e) => RELEVANT.has(e.type));
  }, [active]);

  return (
    <div className="h-full flex flex-col">
      <div className="flex items-baseline gap-3 mb-4">
        <span className="h-px w-6 bg-accent" />
        <span className="label-mono-bright">Activity Log</span>
        <span className="label-mono ml-auto">{events.length} events</span>
      </div>
      <div className="flex-1 overflow-y-auto pr-2 min-h-0">
        {events.length === 0 ? (
          <div className="label-mono py-4">No activity.</div>
        ) : (
          <ol className="space-y-1.5">
            {events.map((e, i) => (
              <li key={i} className="grid grid-cols-12 items-baseline gap-2 text-xs">
                <span className="col-span-2 label-num text-muted-foreground">
                  t{String(e.time).padStart(2, "0")}
                </span>
                <span
                  className="col-span-6 label-num uppercase tracking-wider"
                  style={{ color: EVENT_COLOR[e.type] }}
                >
                  {EVENT_LABEL[e.type] ?? e.type}
                </span>
                {e.pid && (
                  <span
                    className="col-span-4 label-num text-right font-semibold"
                    style={{ color: colorForPid(e.pid) }}
                  >
                    {e.pid}
                  </span>
                )}
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}
