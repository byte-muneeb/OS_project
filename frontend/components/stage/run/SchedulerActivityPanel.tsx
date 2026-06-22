"use client";
/**
 * SchedulerActivityPanel — live 5-lane scheduler ticker shown below the Gantt.
 *
 * Lanes: JOB · LTS · STS · MTS · I/O
 * Each lane shows the 3 most recent events that have fired up to tNow.
 * The latest entry glows in the PID color for 1.5 sim-time ticks.
 */
import { useMemo } from "react";
import { useSim, activeResult } from "@/lib/store";
import { colorForPid } from "@/lib/colors";
import type { SchedulerEvent } from "@/lib/types";

const LANES = [
  { key: "job", label: "JOB SCHED", types: ["admit"] },
  { key: "lts", label: "LTS",       types: ["load_to_memory"] },
  { key: "sts", label: "STS",       types: ["dispatch", "preempt", "quantum_expired", "context_switch"] },
  { key: "mts", label: "MTS",       types: ["swap_out", "swap_in"] },
  { key: "io",  label: "I/O DEV",   types: ["io_request", "io_complete"] },
] as const;

const SHORT: Record<string, string> = {
  admit:           "ADMIT",
  load_to_memory:  "LOAD",
  dispatch:        "RUN",
  preempt:         "PREEMPT",
  quantum_expired: "Q-EXP",
  context_switch:  "CTX-SW",
  swap_out:        "SWAP↓",
  swap_in:         "SWAP↑",
  io_request:      "REQ",
  io_complete:     "DONE",
};

export function SchedulerActivityPanel() {
  const result     = useSim((s) => s.result);
  const activeAlgo = useSim((s) => s.activeAlgorithm);
  const tNow       = useSim((s) => s.currentTime);
  const active     = activeResult({ result, activeAlgorithm: activeAlgo });

  const lanes = useMemo(() => {
    if (!active) {
      return LANES.map((l) => ({ ...l, events: [] as SchedulerEvent[] }));
    }
    return LANES.map((l) => ({
      ...l,
      events: active.events
        .filter((e) => (l.types as readonly string[]).includes(e.type) && e.time <= tNow)
        .slice(-6),
    }));
  }, [active, tNow]);

  return (
    <div className="w-full hairline flex items-stretch">
      {/* Left label */}
      <div className="flex items-center px-2 border-r border-border shrink-0">
        <span
          className="label-mono text-[8px] text-muted-foreground"
          style={{ writingMode: "vertical-rl", transform: "rotate(180deg)" }}
        >
          SCHED
        </span>
      </div>

      {/* Lanes */}
      {lanes.map((lane) => {
        const latest = lane.events.length > 0 ? lane.events[lane.events.length - 1] : null;
        const isLit  = latest != null && tNow - latest.time < 1.5;

        return (
          <div
            key={lane.key}
            className="flex-1 border-r border-border last:border-r-0 px-2 pt-1.5 pb-1 min-w-0 flex flex-col"
          >
            <div
              className="label-mono text-[8px] mb-1 shrink-0 truncate"
              style={{ color: isLit ? "#f97316" : "#4a4a55" }}
            >
              {lane.label}
            </div>

            <div className="flex flex-col gap-0.5 pb-2">
              {lane.events.length === 0 ? (
                <span className="label-num text-[8px]" style={{ color: "#2a2a32" }}>—</span>
              ) : (
                lane.events.map((e, i) => {
                  const isLast = i === lane.events.length - 1;
                  const fresh  = isLast && isLit;
                  return (
                    <div key={i} className="flex items-center gap-1 min-w-0">
                      <span
                        className="label-num text-[8px] shrink-0"
                        style={{ color: fresh ? "#6e6e74" : "#2e2e36" }}
                      >
                        t{e.time}
                      </span>
                      <span
                        className="label-num text-[8px] truncate font-semibold"
                        style={{
                          color: fresh
                            ? (e.pid ? colorForPid(e.pid) : "#f97316")
                            : "#3a3a44",
                        }}
                      >
                        {SHORT[e.type] ?? e.type}
                        {e.pid ? ` ${e.pid}` : ""}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
