"""Memory Manager — main-memory occupancy used by the Medium-Term Scheduler.

Each process occupies one slot. When ``capacity`` is 0, the simulator runs
in unlimited-memory mode and the MTS never swaps anything.
"""
from __future__ import annotations

from typing import List, Set

from ..process import Process


class MemoryManager:
    def __init__(self, capacity: int = 0) -> None:
        self.capacity = capacity
        self._resident: Set[str] = set()

    @property
    def unlimited(self) -> bool:
        return self.capacity == 0

    @property
    def free(self) -> int:
        if self.unlimited:
            return 10**9
        return max(0, self.capacity - len(self._resident))

    def is_resident(self, process: Process) -> bool:
        return process.pid in self._resident

    def can_load(self) -> bool:
        return self.unlimited or self.free > 0

    def load(self, process: Process) -> None:
        if not self.can_load():
            raise RuntimeError(
                f"Memory full (capacity={self.capacity}); cannot load {process.pid}"
            )
        self._resident.add(process.pid)

    def evict(self, process: Process) -> None:
        self._resident.discard(process.pid)

    def resident_pids(self) -> List[str]:
        return sorted(self._resident)
