/**
 * Process workload presets — one-click examples for the Input page.
 *
 * Each preset is a known-good workload that exercises a specific
 * scheduling scenario. Used in `ProcessEditor`'s preset toolbar.
 */
import type { ProcessInput, Algorithm, Mode } from "./types";

export interface Preset {
  id: string;
  label: string;
  description: string;
  algorithm: Algorithm;
  mode: Mode;
  timeQuantum?: number;
  memoryCapacity?: number;
  processes: ProcessInput[];
}

export const PRESETS: Preset[] = [
  {
    id: "fcfs-textbook",
    label: "FCFS classic",
    description: "4 processes, no I/O, demonstrates convoy effect.",
    algorithm: "fcfs",
    mode: "non_preemptive",
    processes: [
      { pid: "P1", arrival_time: 0, burst_time: 8, priority: 1, queue_number: 0, io_requests: [] },
      { pid: "P2", arrival_time: 1, burst_time: 4, priority: 2, queue_number: 0, io_requests: [] },
      { pid: "P3", arrival_time: 2, burst_time: 2, priority: 1, queue_number: 0, io_requests: [] },
      { pid: "P4", arrival_time: 3, burst_time: 1, priority: 3, queue_number: 0, io_requests: [] },
    ],
  },
  {
    id: "sjf-demo",
    label: "SJF / SRTF",
    description: "Short jobs arriving after long ones — preemption wins.",
    algorithm: "sjf",
    mode: "preemptive",
    processes: [
      { pid: "P1", arrival_time: 0, burst_time: 7, priority: 0, queue_number: 0, io_requests: [] },
      { pid: "P2", arrival_time: 2, burst_time: 4, priority: 0, queue_number: 0, io_requests: [] },
      { pid: "P3", arrival_time: 4, burst_time: 1, priority: 0, queue_number: 0, io_requests: [] },
      { pid: "P4", arrival_time: 5, burst_time: 4, priority: 0, queue_number: 0, io_requests: [] },
    ],
  },
  {
    id: "rr-io",
    label: "Round Robin + I/O",
    description: "RR with quantum=2 and an I/O request mid-burst.",
    algorithm: "round_robin",
    mode: "preemptive",
    timeQuantum: 2,
    processes: [
      { pid: "P1", arrival_time: 0, burst_time: 6, priority: 0, queue_number: 0, io_requests: [{ offset: 3, duration: 2 }] },
      { pid: "P2", arrival_time: 1, burst_time: 4, priority: 0, queue_number: 0, io_requests: [] },
      { pid: "P3", arrival_time: 2, burst_time: 5, priority: 0, queue_number: 0, io_requests: [{ offset: 2, duration: 3 }] },
    ],
  },
  {
    id: "priority",
    label: "Priority",
    description: "Lower number = higher priority. Preemptive variant shines.",
    algorithm: "priority",
    mode: "preemptive",
    processes: [
      { pid: "P1", arrival_time: 0, burst_time: 5, priority: 3, queue_number: 0, io_requests: [] },
      { pid: "P2", arrival_time: 1, burst_time: 3, priority: 1, queue_number: 0, io_requests: [] },
      { pid: "P3", arrival_time: 2, burst_time: 8, priority: 4, queue_number: 0, io_requests: [] },
      { pid: "P4", arrival_time: 3, burst_time: 2, priority: 2, queue_number: 0, io_requests: [] },
    ],
  },
  {
    id: "mlq-mix",
    label: "Multilevel Queue",
    description: "System (Q0), Interactive (Q1), Batch (Q2) mix.",
    algorithm: "mlq",
    mode: "preemptive",
    timeQuantum: 2,
    processes: [
      { pid: "P1", arrival_time: 0, burst_time: 4, priority: 1, queue_number: 0, io_requests: [] },
      { pid: "P2", arrival_time: 1, burst_time: 5, priority: 0, queue_number: 1, io_requests: [] },
      { pid: "P3", arrival_time: 2, burst_time: 3, priority: 0, queue_number: 1, io_requests: [] },
      { pid: "P4", arrival_time: 3, burst_time: 6, priority: 0, queue_number: 2, io_requests: [] },
    ],
  },
  {
    id: "swap-pressure",
    label: "Swap pressure",
    description: "Small memory capacity forces swapping (MTS active).",
    algorithm: "fcfs",
    mode: "non_preemptive",
    memoryCapacity: 2,
    processes: [
      { pid: "P1", arrival_time: 0, burst_time: 8, priority: 0, queue_number: 0, io_requests: [] },
      { pid: "P2", arrival_time: 0, burst_time: 7, priority: 0, queue_number: 0, io_requests: [{ offset: 3, duration: 3 }] },
      { pid: "P3", arrival_time: 1, burst_time: 6, priority: 0, queue_number: 0, io_requests: [] },
      { pid: "P4", arrival_time: 2, burst_time: 5, priority: 0, queue_number: 0, io_requests: [{ offset: 2, duration: 4 }] },
      { pid: "P5", arrival_time: 3, burst_time: 4, priority: 0, queue_number: 0, io_requests: [] },
    ],
  },
  {
    id: "suspend-io",
    label: "Suspended I/O",
    description: "I/O completes while process is swapped out to exercise resume paths.",
    algorithm: "round_robin",
    mode: "preemptive",
    timeQuantum: 2,
    memoryCapacity: 1,
    processes: [
      { pid: "P1", arrival_time: 0, burst_time: 10, priority: 0, queue_number: 0, io_requests: [{ offset: 2, duration: 6 }] },
      { pid: "P2", arrival_time: 1, burst_time: 3, priority: 0, queue_number: 0, io_requests: [] },
      { pid: "P3", arrival_time: 2, burst_time: 4, priority: 0, queue_number: 0, io_requests: [] },
    ],
  },
  {
    id: "demo-mts",
    label: "Demo: MTS swap",
    description: "Short demo that triggers medium-term swapping and I/O to highlight swap in/out.",
    algorithm: "fcfs",
    mode: "non_preemptive",
    memoryCapacity: 2,
    processes: [
      { pid: "P1", arrival_time: 0, burst_time: 8, priority: 0, queue_number: 0, io_requests: [{ offset: 3, duration: 3 }] },
      { pid: "P2", arrival_time: 0, burst_time: 7, priority: 0, queue_number: 0, io_requests: [] },
      { pid: "P3", arrival_time: 1, burst_time: 6, priority: 0, queue_number: 0, io_requests: [] },
      { pid: "P4", arrival_time: 2, burst_time: 5, priority: 0, queue_number: 0, io_requests: [{ offset: 2, duration: 4 }] },
    ],
  },
];
