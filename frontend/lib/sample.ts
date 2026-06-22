import type { ProcessInput } from "./types";

/** Classic 4-process textbook example used as the default form state. */
export const SAMPLE_PROCESSES: ProcessInput[] = [
  { pid: "P1", arrival_time: 0, burst_time: 6, priority: 2, queue_number: 0, io_requests: [] },
  { pid: "P2", arrival_time: 1, burst_time: 4, priority: 1, queue_number: 1, io_requests: [] },
  { pid: "P3", arrival_time: 2, burst_time: 2, priority: 3, queue_number: 1, io_requests: [] },
  { pid: "P4", arrival_time: 3, burst_time: 3, priority: 2, queue_number: 2, io_requests: [] },
];
