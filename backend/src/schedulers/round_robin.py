"""Round Robin — always preemptive, slice == quantum."""
from __future__ import annotations

from typing import Optional

from ..process import Process
from .base import Scheduler


class RoundRobinScheduler(Scheduler):
    """FIFO queue with a fixed time slice (`quantum`).

    Preemption itself is handled by the engine when the quantum expires —
    the scheduler doesn't override `should_preempt` because it's not a
    priority comparison, it's a timer.
    """

    name = "round_robin"
    preemptive = True

    def __init__(self, quantum: int) -> None:
        if quantum < 1:
            raise ValueError("Round Robin quantum must be >= 1")
        super().__init__(quantum=quantum)

    def pick_next(self, current_time: int) -> Optional[Process]:
        if not self.ready:
            return None
        return self.ready.pop(0)
