"""Shortest Job First — non-preemptive picks shortest burst,
preemptive variant (SRTF) compares remaining time."""
from __future__ import annotations

from typing import Optional

from ..process import Process
from .base import Scheduler


class SJFScheduler(Scheduler):
    """SJF / SRTF.

    - Non-preemptive: at dispatch, pick the process with the shortest *total*
      burst time among ready.
    - Preemptive (Shortest Remaining Time First): also preempt the running
      process if a ready process has strictly less remaining time.
    """

    def __init__(self, preemptive: bool = False, quantum: Optional[int] = None) -> None:
        super().__init__(quantum=quantum)
        self.preemptive = preemptive
        self.name = "sjf"

    def pick_next(self, current_time: int) -> Optional[Process]:
        if not self.ready:
            return None
        # Use remaining_time so the same code works for both variants;
        # for non-preemptive at dispatch, remaining == burst anyway.
        chosen = min(self.ready, key=lambda p: (p.remaining_time, p.arrival_time, p.pid))
        self.ready.remove(chosen)
        return chosen

    def should_preempt(self, running: Process, current_time: int) -> bool:
        if not self.preemptive or not self.ready:
            return False
        shortest_ready = min(self.ready, key=lambda p: p.remaining_time)
        return shortest_ready.remaining_time < running.remaining_time
