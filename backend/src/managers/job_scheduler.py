"""Job Scheduler — admits new arrivals from 'secondary memory' into the system.

This is the first of the four lifecycle schedulers. Every tick the engine
asks it for the set of processes whose ``arrival_time`` has come due. Those
processes transition from NEW to (still NEW, but admitted) — the LTS then
moves them into READY.
"""
from __future__ import annotations

from typing import List

from ..process import Process, ProcessState


class JobScheduler:
    def __init__(self, processes: List[Process]) -> None:
        # Maintain by arrival_time for cheap scanning.
        self._pending: List[Process] = sorted(processes, key=lambda p: p.arrival_time)
        self._admitted: set[str] = set()

    def arrivals_at(self, current_time: int) -> List[Process]:
        """Return — and mark as admitted — processes arriving at this tick."""
        admitted: List[Process] = []
        for p in self._pending:
            if p.arrival_time > current_time:
                break  # list is sorted
            if p.pid in self._admitted:
                continue
            if p.state == ProcessState.NEW:
                self._admitted.add(p.pid)
                admitted.append(p)
        return admitted

    def has_more(self) -> bool:
        return len(self._admitted) < len(self._pending)
