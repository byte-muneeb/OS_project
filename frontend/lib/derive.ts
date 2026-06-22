/**
 * Derive live OS-state from the simulation result at a given clock value.
 *
 * The backend returns a sequence of SchedulerEvents. To render the live
 * "OS Architect" diagram (job pool / ready queue / wait queue / suspended
 * zones / CPU) at simulation tick `tNow`, we replay all events with
 * `time ≤ tNow` and maintain the queues as actual ordered lists —
 * exactly how the Lecture 1B "OS maintains queues for each state" model
 * describes it.
 */
import type {
  AlgorithmResult,
  ProcessInput,
  ProcessState,
  SchedulerEvent,
} from "./types";

export interface DerivedFrame {
  /** pid → current state, including the synthetic "limbo" (arrival > t) */
  procStates: Record<string, ProcessState | "limbo">;
  jobPool: string[];
  newQueue: string[];
  readyQueue: string[];
  waitQueue: string[];
  suspendedReady: string[];
  suspendedWaiting: string[];
  cpuPid: string | null;
  terminated: string[];
  contextSwitches: number;
  /** Most-recent event ≤ tNow per "agent" (scheduler / IO / completion) */
  recentByAgent: Record<string, SchedulerEvent | undefined>;
  /** Per-process CPU time used so far (from gantt slices) */
  cpuUsedByPid: Record<string, number>;
}

export const AGENT_FOR_EVENT: Record<string, string> = {
  admit: "job",
  load_to_memory: "long_term",
  dispatch: "short_term",
  preempt: "short_term",
  quantum_expired: "short_term",
  io_request: "io_out",
  io_complete: "io_in",
  swap_out: "medium_term_out",
  swap_in: "medium_term_in",
  terminate: "completion",
};

export function derive(
  result: AlgorithmResult,
  processes: ProcessInput[],
  tNow: number,
): DerivedFrame {
  const procStates: Record<string, ProcessState | "limbo"> = {};
  const jobPool: string[] = [];
  const newQueue: string[] = [];
  const readyQueue: string[] = [];
  const waitQueue: string[] = [];
  const suspendedReady: string[] = [];
  const suspendedWaiting: string[] = [];
  const terminated: string[] = [];
  let cpuPid: string | null = null;
  let contextSwitches = 0;
  const recentByAgent: Record<string, SchedulerEvent | undefined> = {};

  for (const p of processes) {
    procStates[p.pid] = p.arrival_time > tNow ? "limbo" : "new";
    if (p.arrival_time > tNow) jobPool.push(p.pid);
    else newQueue.push(p.pid);
  }

  const removeFirst = (arr: string[], pid: string) => {
    const idx = arr.indexOf(pid);
    if (idx >= 0) arr.splice(idx, 1);
  };

  for (const ev of result.events) {
    if (ev.time > tNow) break;
    const agent = AGENT_FOR_EVENT[ev.type];
    if (agent) recentByAgent[agent] = ev;
    const pid = ev.pid;
    if (!pid) continue;

    switch (ev.type) {
      case "admit":
        break; // already in newQueue from init
      case "load_to_memory":
        removeFirst(newQueue, pid);
        readyQueue.push(pid);
        procStates[pid] = "ready";
        break;
      case "dispatch":
        removeFirst(readyQueue, pid);
        if (cpuPid !== null && cpuPid !== pid) contextSwitches++;
        cpuPid = pid;
        procStates[pid] = "running";
        break;
      case "preempt":
      case "quantum_expired":
        if (cpuPid === pid) cpuPid = null;
        readyQueue.push(pid);
        contextSwitches++;
        procStates[pid] = "ready";
        break;
      case "io_request":
        if (cpuPid === pid) cpuPid = null;
        waitQueue.push(pid);
        contextSwitches++;
        procStates[pid] = "waiting";
        break;
      case "io_complete":
        if (procStates[pid] === "suspended_waiting") {
          removeFirst(suspendedWaiting, pid);
          suspendedReady.push(pid);
          procStates[pid] = "suspended_ready";
        } else {
          removeFirst(waitQueue, pid);
          readyQueue.push(pid);
          procStates[pid] = "ready";
        }
        break;
      case "swap_out": {
        const prev = procStates[pid];
        if (prev === "ready") {
          removeFirst(readyQueue, pid);
          suspendedReady.push(pid);
          procStates[pid] = "suspended_ready";
        } else if (prev === "waiting") {
          removeFirst(waitQueue, pid);
          suspendedWaiting.push(pid);
          procStates[pid] = "suspended_waiting";
        }
        break;
      }
      case "swap_in":
        removeFirst(suspendedReady, pid);
        readyQueue.push(pid);
        procStates[pid] = "ready";
        break;
      case "terminate":
        if (cpuPid === pid) cpuPid = null;
        terminated.push(pid);
        procStates[pid] = "terminated";
        break;
    }
  }

  // CPU time per pid from gantt slices ≤ tNow
  const cpuUsedByPid: Record<string, number> = {};
  for (const p of processes) cpuUsedByPid[p.pid] = 0;
  for (const slice of result.gantt) {
    if (!slice.pid) continue;
    if (slice.start >= tNow) break;
    const end = Math.min(slice.end, tNow);
    cpuUsedByPid[slice.pid] = (cpuUsedByPid[slice.pid] ?? 0) + Math.max(0, end - slice.start);
  }

  return {
    procStates,
    jobPool,
    newQueue,
    readyQueue,
    waitQueue,
    suspendedReady,
    suspendedWaiting,
    cpuPid,
    terminated,
    contextSwitches,
    recentByAgent,
    cpuUsedByPid,
  };
}

/**
 * Get the most recent event of the given types within `windowSec` seconds
 * before `tNow`. Drives the dynamic "DISPATCHING P2" arrow labels +
 * the per-arrow PCB ghost animation.
 */
export function recentEventOfTypes(
  events: SchedulerEvent[],
  tNow: number,
  types: string[],
  windowSec = 1.0,
): SchedulerEvent | null {
  const set = new Set(types);
  for (let i = events.length - 1; i >= 0; i--) {
    const e = events[i];
    if (e.time > tNow) continue;
    if (e.time < tNow - windowSec) return null;
    if (set.has(e.type)) return e;
  }
  return null;
}
