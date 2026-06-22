"""First-Come-First-Served (FCFS) — always non-preemptive."""
from __future__ import annotations

from typing import Optional

from ..process import Process
from .base import Scheduler


class FCFSScheduler(Scheduler):
    name = "fcfs"
    preemptive = False

    def pick_next(self, current_time: int) -> Optional[Process]:
        if not self.ready:
            return None
        # Ready queue is already in admission order; pop the head.
        return self.ready.pop(0)
