import type { ProcessState } from "./types";

// One stable color per PID — deterministic hash so re-renders stay consistent.
const PALETTE = [
  "#5eead4", // aqua
  "#38bdf8", // sky
  "#c084fc", // violet
  "#fb7185", // rose
  "#fbbf24", // amber
  "#22d3ee", // cyan
  "#a78bfa", // lavender
  "#34d399", // emerald
  "#f472b6", // pink
  "#f8fafc", // ice
];

export function colorForPid(pid: string | null | undefined): string {
  if (!pid) return "#3f3f4a"; // idle gray
  let hash = 0;
  for (let i = 0; i < pid.length; i++) hash = (hash * 31 + pid.charCodeAt(i)) | 0;
  return PALETTE[Math.abs(hash) % PALETTE.length];
}

export const STATE_COLORS: Record<ProcessState, string> = {
  new: "#8d96b5",
  ready: "#38bdf8",
  running: "#5eead4",
  waiting: "#fbbf24",
  suspended_ready: "#a78bfa",
  suspended_waiting: "#f472b6",
  terminated: "#47506d",
};

export const STATE_LABEL: Record<ProcessState, string> = {
  new: "New",
  ready: "Ready",
  running: "Running",
  waiting: "Waiting (I/O)",
  suspended_ready: "Suspended-Ready",
  suspended_waiting: "Suspended-Waiting",
  terminated: "Terminated",
};
