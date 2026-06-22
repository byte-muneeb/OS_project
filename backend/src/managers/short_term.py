"""Short-Term Scheduler — thin wrapper around the chosen CPU scheduler.

Exists so the engine can refer to "STS" semantically and so callers see
the OS-pipeline shape (Job → LTS → STS → CPU) in code as well as in the
animation.
"""
from __future__ import annotations

from typing import Optional

from ..process import Process
from ..schedulers.base import Scheduler


class ShortTermScheduler:
    def __init__(self, scheduler: Scheduler) -> None:
        self.scheduler = scheduler

    def admit(self, process: Process) -> None:
        self.scheduler.admit(process)

    def dispatch(self, current_time: int) -> Optional[Process]:
        return self.scheduler.pick_next(current_time)

    def should_preempt(self, running: Process, current_time: int) -> bool:
        return self.scheduler.should_preempt(running, current_time)

    @property
    def preemptive(self) -> bool:
        return self.scheduler.preemptive

    @property
    def quantum(self) -> Optional[int]:
        return self.scheduler.quantum

    @property
    def name(self) -> str:
        return self.scheduler.name

    def has_ready(self) -> bool:
        return self.scheduler.has_ready()
