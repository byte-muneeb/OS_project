"""Longest Job First — mirror of SJF, picks the longest remaining job."""
from __future__ import annotations

from typing import Optional

from ..process import Process
from .base import Scheduler


class LJFScheduler(Scheduler):
    """LJF / LRTF (Longest Remaining Time First when preemptive)."""

    def __init__(self, preemptive: bool = False, quantum: Optional[int] = None) -> None:
        super().__init__(quantum=quantum)
        self.preemptive = preemptive
        self.name = "ljf"

    def pick_next(self, current_time: int) -> Optional[Process]:
        if not self.ready:
            return None
        chosen = max(self.ready, key=lambda p: (p.remaining_time, -p.arrival_time, p.pid))
        self.ready.remove(chosen)
        return chosen

    def should_preempt(self, running: Process, current_time: int) -> bool:
        if not self.preemptive or not self.ready:
            return False
        longest_ready = max(self.ready, key=lambda p: p.remaining_time)
        return longest_ready.remaining_time > running.remaining_time
