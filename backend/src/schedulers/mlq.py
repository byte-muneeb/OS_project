"""Multilevel Queue (MLQ).

Three fixed priority bands, each with its own discipline:

    Queue 0 — System processes      → Priority (preemptive)
    Queue 1 — Interactive processes → Round Robin (quantum 4)
    Queue 2 — Batch processes       → FCFS

Strict inter-queue priority: as long as queue 0 has a runnable process,
queue 1 and 2 wait. A queue-0 arrival preempts a running queue-1 or
queue-2 process.

Processes carry their `queue_number` field which maps directly onto these
bands. Anything >= 2 falls into the batch queue.
"""
from __future__ import annotations

from typing import Optional

from ..process import Process
from .base import Scheduler
from .fcfs import FCFSScheduler
from .priority import PriorityScheduler
from .round_robin import RoundRobinScheduler


class MLQScheduler(Scheduler):
    name = "mlq"
    preemptive = True

    def __init__(self, quantum: int = 4) -> None:
        super().__init__(quantum=quantum)
        self.q_system = PriorityScheduler(preemptive=True)
        self.q_interactive = RoundRobinScheduler(quantum=quantum)
        self.q_batch = FCFSScheduler()
        self.queues = [self.q_system, self.q_interactive, self.q_batch]

    def _route(self, process: Process) -> Scheduler:
        idx = max(0, min(process.queue_number, len(self.queues) - 1))
        return self.queues[idx]

    def admit(self, process: Process) -> None:
        self._route(process).admit(process)

    def remove(self, process: Process) -> None:
        for q in self.queues:
            q.remove(process)

    def has_ready(self) -> bool:
        return any(q.has_ready() for q in self.queues)

    def pick_next(self, current_time: int) -> Optional[Process]:
        for q in self.queues:
            if q.has_ready():
                return q.pick_next(current_time)
        return None

    def should_preempt(self, running: Process, current_time: int) -> bool:
        running_band = max(0, min(running.queue_number, len(self.queues) - 1))
        # Higher-priority (lower-index) queue with anything ready preempts.
        for idx in range(running_band):
            if self.queues[idx].has_ready():
                return True
        # Within Priority queue, defer to its own preemption rule.
        if running_band == 0:
            return self.q_system.should_preempt(running, current_time)
        return False
