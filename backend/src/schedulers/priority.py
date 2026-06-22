"""Priority scheduling.

Convention used throughout the project: **lower priority number = higher
priority**. Tie-breakers use arrival time then PID for determinism.
"""
from __future__ import annotations

from typing import Optional

from ..process import Process
from .base import Scheduler


class PriorityScheduler(Scheduler):
    def __init__(self, preemptive: bool = False, quantum: Optional[int] = None) -> None:
        super().__init__(quantum=quantum)
        self.preemptive = preemptive
        self.name = "priority"

    def pick_next(self, current_time: int) -> Optional[Process]:
        if not self.ready:
            return None
        chosen = min(self.ready, key=lambda p: (p.priority, p.arrival_time, p.pid))
        self.ready.remove(chosen)
        return chosen

    def should_preempt(self, running: Process, current_time: int) -> bool:
        if not self.preemptive or not self.ready:
            return False
        best = min(self.ready, key=lambda p: p.priority)
        return best.priority < running.priority
