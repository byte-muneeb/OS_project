"use client";

import { create } from "zustand";
import type {
  Algorithm,
  Mode,
  ProcessInput,
  SimulationResult,
  ViewMode,
  AlgorithmResult,
  ProcessState,
} from "./types";
import { SAMPLE_PROCESSES } from "./sample";
import { useLayout, DEFAULT_LAYOUT_DEEP, DEFAULT_LAYOUT_COMPARE } from "./layout-store";

// -----------------------------------------------------------------------------
// Replay state — derived from the active AlgorithmResult and the current tick.
// -----------------------------------------------------------------------------

export interface ProcessRuntimeState {
  pid: string;
  state: ProcessState;
  remaining: number;
  cpu_used: number;
}

interface SimStore {
  // --- input ---
  viewMode: ViewMode;
  processes: ProcessInput[];
  algorithms: Algorithm[];
  mode: Mode;
  timeQuantum: number;
  memoryCapacity: number;
  tickMs: number; // real-time milliseconds spent per simulation tick (100..3000)
  // --- result + playback ---
  result: SimulationResult | null;
  loading: boolean;
  error: string | null;
  activeAlgorithm: string | null;     // which result panel to display
  playing: boolean;
  currentTime: number;                 // simulation ticks, possibly fractional
  // --- actions ---
  setViewMode: (v: ViewMode) => void;
  setProcesses: (p: ProcessInput[]) => void;
  patchProcess: (idx: number, patch: Partial<ProcessInput>) => void;
  addProcess: () => void;
  removeProcess: (idx: number) => void;
  setAlgorithms: (a: Algorithm[]) => void;
  toggleAlgorithm: (a: Algorithm) => void;
  setMode: (m: Mode) => void;
  setTimeQuantum: (q: number) => void;
  setMemoryCapacity: (c: number) => void;
  setTickMs: (ms: number) => void;
  setResult: (r: SimulationResult | null) => void;
  setLoading: (b: boolean) => void;
  setError: (e: string | null) => void;
  setActiveAlgorithm: (a: string | null) => void;
  setPlaying: (b: boolean) => void;
  setCurrentTime: (t: number) => void;
  step: (dt: number) => void;
  reset: () => void;
}

// -----------------------------------------------------------------------------
// Replay step duration — real time spent per simulation tick.
// Expressed in seconds / milliseconds (per the playback spec). The control is a
// continuous slider scrollable from TICK_MIN (100 ms) to TICK_MAX (3 s).
// -----------------------------------------------------------------------------

export const TICK_MIN = 100; // ms — fastest replay
export const TICK_MAX = 3000; // ms — slowest replay (3 s)
export const TICK_STEP = 50; // ms — slider granularity

/** Quick-jump presets shown alongside the slider. */
export const TICK_OPTIONS = [100, 250, 500, 1000, 2000, 3000] as const;

/** Human-readable label for a tick duration, e.g. 1000 -> "1 s", 250 -> "250 ms". */
export function formatTickDuration(ms: number): string {
  if (ms >= 1000) {
    const sec = ms / 1000;
    // Trim trailing zeros: 1000 -> "1 s", 1500 -> "1.5 s", 1050 -> "1.05 s".
    return `${parseFloat(sec.toFixed(2))} s`;
  }
  return `${Math.round(ms)} ms`;
}

export const useSim = create<SimStore>((set, get) => ({
  viewMode: "deep_dive",
  processes: SAMPLE_PROCESSES,
  algorithms: ["fcfs"],
  mode: "non_preemptive",
  timeQuantum: 2,
  memoryCapacity: 0,
  tickMs: 500,
  result: null,
  loading: false,
  error: null,
  activeAlgorithm: null,
  playing: false,
  currentTime: 0,

  setViewMode: (v) => {
    // Apply recommended layout pair: deep_dive -> A2 (DEFAULT_LAYOUT_DEEP),
    // compare -> B1 (DEFAULT_LAYOUT_COMPARE). Persisted layout remains
    // managed by the layout store; update it here for a consistent UX.
    try {
      const layoutSetter = useLayout.getState().setLayout;
      if (v === "deep_dive") layoutSetter(DEFAULT_LAYOUT_DEEP);
      else layoutSetter(DEFAULT_LAYOUT_COMPARE);
    } catch (e) {
      // noop if layout store is unavailable for any reason
    }
    set({ viewMode: v });
  },

  setProcesses: (p) => set({ processes: p }),
  patchProcess: (idx, patch) =>
    set((s) => {
      const next = [...s.processes];
      next[idx] = { ...next[idx], ...patch };
      return { processes: next };
    }),
  addProcess: () =>
    set((s) => ({
      processes: [
        ...s.processes,
        {
          pid: `P${s.processes.length + 1}`,
          arrival_time: 0,
          burst_time: 3,
          priority: 1,
          queue_number: 0,
          io_requests: [],
        },
      ],
    })),
  removeProcess: (idx) =>
    set((s) => ({ processes: s.processes.filter((_, i) => i !== idx) })),
  setAlgorithms: (a) => set({ algorithms: a }),
  toggleAlgorithm: (a) =>
    set((s) => ({
      algorithms: s.algorithms.includes(a)
        ? s.algorithms.filter((x) => x !== a)
        : [...s.algorithms, a],
    })),
  setMode: (m) => set({ mode: m }),
  setTimeQuantum: (q) => set({ timeQuantum: q }),
  setMemoryCapacity: (c) => set({ memoryCapacity: c }),
  setTickMs: (ms_) => {
    const v = Number(ms_);
    // Clamp to the scrollable range: 100 ms (fast) .. 3000 ms / 3 s (slow) per tick.
    const clamped = Math.max(TICK_MIN, Math.min(TICK_MAX, isNaN(v) ? 500 : Math.round(v)));
    set({ tickMs: clamped });
  },
  setResult: (r) =>
    set({
      result: r,
      activeAlgorithm: r?.results[0]?.algorithm ?? null,
      currentTime: 0,
      playing: false,
    }),
  setLoading: (b) => set({ loading: b }),
  setError: (e) => set({ error: e }),
  setActiveAlgorithm: (a) => set({ activeAlgorithm: a, currentTime: 0, playing: false }),
  setPlaying: (b) => set({ playing: b }),
  setCurrentTime: (t) => set({ currentTime: Math.max(0, t) }),
  step: (dt) =>
    set((s) => {
      const active = activeResult(s);
      const max = active?.system.total_time ?? 0;
      const nextT = Math.min(max, s.currentTime + dt);
      const done = nextT >= max;
      return { currentTime: nextT, playing: done ? false : s.playing };
    }),
  reset: () => set({ currentTime: 0, playing: false }),
}));

// -----------------------------------------------------------------------------
// Derived selectors
// -----------------------------------------------------------------------------

export function activeResult(s: {
  result: SimulationResult | null;
  activeAlgorithm: string | null;
}): AlgorithmResult | null {
  if (!s.result || !s.activeAlgorithm) return null;
  return s.result.results.find((r) => r.algorithm === s.activeAlgorithm) ?? null;
}

/** Compute the live state of every process at simulation tick `t`. */
export function processSnapshot(
  active: AlgorithmResult,
  t: number,
  initial: ProcessInput[],
): ProcessRuntimeState[] {
  const stateMap = new Map<string, ProcessRuntimeState>();
  initial.forEach((p) =>
    stateMap.set(p.pid, {
      pid: p.pid,
      state: "new",
      remaining: p.burst_time,
      cpu_used: 0,
    }),
  );

  // Apply state_change events up to t.
  for (const e of active.events) {
    if (e.time > t) break;
    if (e.type === "state_change" && e.pid && e.to_state) {
      const s = stateMap.get(e.pid);
      if (s) s.state = e.to_state as ProcessState;
    }
  }

  // CPU time consumed = total ticks the PID was in the Gantt up to t.
  for (const slice of active.gantt) {
    if (!slice.pid) continue;
    if (slice.start >= t) break;
    const end = Math.min(slice.end, Math.floor(t));
    const consumed = Math.max(0, end - slice.start);
    const s = stateMap.get(slice.pid);
    if (s) {
      s.cpu_used += consumed;
      // Subtract from remaining (caps at 0).
      const initBurst = initial.find((p) => p.pid === slice.pid)?.burst_time ?? 0;
      s.remaining = Math.max(0, initBurst - s.cpu_used);
    }
  }

  return Array.from(stateMap.values());
}

/** Pid currently on the CPU at tick t (None if idle). */
export function currentRunningPid(active: AlgorithmResult, t: number): string | null {
  for (const slice of active.gantt) {
    if (slice.start <= t && t < slice.end) return slice.pid;
  }
  return null;
}
