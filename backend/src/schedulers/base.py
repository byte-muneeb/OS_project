"""Abstract base class for CPU scheduling algorithms.

Concrete subclasses must implement ``pick_next``. Preemptive schedulers
override ``should_preempt`` as well.
"""
from __future__ import annotations

from abc import ABC, abstractmethod
from typing import List, Optional

from ..process import Process


class Scheduler(ABC):
    """A CPU scheduling policy.

    The engine drives the simulation tick-by-tick. On each tick it asks the
    scheduler to dispatch the next process from its ready queue (``pick_next``)
    and, for preemptive policies, whether the currently-running process should
    yield in favour of a higher-priority candidate (``should_preempt``).
    """

    name: str = "base"
    preemptive: bool = False

    def __init__(self, quantum: Optional[int] = None) -> None:
        self.quantum: Optional[int] = quantum
        self.ready: List[Process] = []

    # ----- queue management -------------------------------------------------

    def admit(self, process: Process) -> None:
        """Push a process into the ready queue."""
        self.ready.append(process)

    def remove(self, process: Process) -> None:
        if process in self.ready:
            self.ready.remove(process)

    def has_ready(self) -> bool:
        return bool(self.ready)

    # ----- dispatch decisions ----------------------------------------------

    @abstractmethod
    def pick_next(self, current_time: int) -> Optional[Process]:
        """Choose the next process to run and remove it from the ready queue."""

    def should_preempt(self, running: Process, current_time: int) -> bool:
        """Return True if the currently-running process should be preempted.

        Default: never preempt (i.e. non-preemptive). Preemptive subclasses
        compare ``running`` against the head of their ready queue.
        """
        return False

    # ----- helpers ---------------------------------------------------------

    def __repr__(self) -> str:  # pragma: no cover
        return f"<{self.__class__.__name__} ready={len(self.ready)}>"
