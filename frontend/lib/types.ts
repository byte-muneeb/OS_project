// Mirrors backend/src/models.py — kept in sync by hand.

export type Algorithm =
  | "fcfs"
  | "sjf"
  | "ljf"
  | "priority"
  | "round_robin"
  | "mlq";

export type ViewMode = "deep_dive" | "compare";
export type Mode = "preemptive" | "non_preemptive";

export const ALGORITHMS: { id: Algorithm; label: string; mode_locked?: Mode }[] = [
  { id: "fcfs", label: "FCFS", mode_locked: "non_preemptive" },
  { id: "sjf", label: "SJF / SRTF" },
  { id: "ljf", label: "LJF / LRTF" },
  { id: "priority", label: "Priority" },
  { id: "round_robin", label: "Round Robin", mode_locked: "preemptive" },
  { id: "mlq", label: "Multilevel Queue", mode_locked: "preemptive" },
];

export interface IOSpec {
  offset: number;
  duration: number;
}

export interface ProcessInput {
  pid: string;
  arrival_time: number;
  burst_time: number;
  priority?: number;
  queue_number?: number;
  io_requests?: IOSpec[];
}

export interface SimulationConfig {
  view_mode: ViewMode;
  processes: ProcessInput[];
  algorithms: Algorithm[];
  mode: Mode;
  time_quantum?: number | null;
  memory_capacity?: number;
}

export type ProcessState =
  | "new"
  | "ready"
  | "running"
  | "waiting"
  | "suspended_ready"
  | "suspended_waiting"
  | "terminated";

export const ALL_STATES: ProcessState[] = [
  "new",
  "ready",
  "running",
  "waiting",
  "suspended_ready",
  "suspended_waiting",
  "terminated",
];

export type EventType =
  | "admit"
  | "load_to_memory"
  | "dispatch"
  | "preempt"
  | "quantum_expired"
  | "io_request"
  | "io_complete"
  | "swap_out"
  | "swap_in"
  | "terminate"
  | "state_change"
  | "cpu_idle"
  | "cpu_resume"
  | "context_switch"
  | "tick";

export interface SchedulerEvent {
  time: number;
  type: EventType;
  pid?: string | null;
  from_state?: string | null;
  to_state?: string | null;
  scheduler?: string | null;
  extra?: Record<string, any>;
}

export interface GanttSlice {
  pid: string | null;
  start: number;
  end: number;
}

export interface ProcessMetrics {
  pid: string;
  arrival_time: number;
  burst_time: number;
  completion_time: number;
  turnaround_time: number;
  waiting_time: number;
  response_time: number;
}

export interface SystemMetrics {
  total_time: number;
  cpu_utilization: number;
  throughput: number;
  context_switches: number;
  average_waiting_time: number;
  average_turnaround_time: number;
  average_response_time: number;
}

export interface AlgorithmResult {
  algorithm: string;
  mode: string;
  events: SchedulerEvent[];
  gantt: GanttSlice[];
  per_process: ProcessMetrics[];
  system: SystemMetrics;
}

export interface SimulationResult {
  view_mode: string;
  results: AlgorithmResult[];
}
