"""Long-Term Scheduler — moves admitted processes from NEW to READY.

In a real OS the LTS controls the multiprogramming level. Here it simply
loads admitted processes into main memory (via MemoryManager) and pushes
them onto the short-term scheduler's ready queue.
"""
from __future__ import annotations

from typing import List

from ..process import Process, ProcessState
from .memory_manager import MemoryManager


class LongTermScheduler:
    def __init__(self, memory: MemoryManager) -> None:
        self.memory = memory

    def admit(self, processes: List[Process]) -> List[Process]:
        """Try to load each process into memory. Return those successfully loaded."""
        loaded: List[Process] = []
        for p in processes:
            if not self.memory.can_load():
                # Out of memory: leave the process in NEW; MTS may later
                # make room, then we retry on a future tick.
                break
            self.memory.load(p)
            p.state = ProcessState.READY
            loaded.append(p)
        return loaded
