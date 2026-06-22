"""Medium-Term Scheduler — swaps processes between main and secondary memory.

Policy used here (kept simple and pedagogical):

  * If main memory is full and a new process needs to be loaded, the MTS
    picks the **longest-blocked** WAITING process and swaps it out.
  * Periodically (or when memory frees up) it swaps suspended processes
    back in, preferring the one suspended earliest.

When ``MemoryManager.unlimited`` is True the MTS is effectively a no-op.
"""
from __future__ import annotations

from typing import List, Optional

from ..process import Process, ProcessState
from .memory_manager import MemoryManager


class MediumTermScheduler:
    def __init__(self, memory: MemoryManager) -> None:
        self.memory = memory
        self._suspended: List[Process] = []

    @property
    def active(self) -> bool:
        return not self.memory.unlimited

    # ----- swap out ---------------------------------------------------------

    def pick_swap_out_victim(self, blocked: List[Process]) -> Optional[Process]:
        if not self.active or not blocked:
            return None
        # Longest blocked first (smallest io_unblock_time minus 'now' would be
        # ideal but we don't carry blocked-at; use unblock_time as a proxy:
        # the one that unblocks *latest* has been blocked the longest in
        # expected duration).
        return max(blocked, key=lambda p: (p.io_unblock_time or 0))

    def swap_out(self, process: Process) -> None:
        self.memory.evict(process)
        if process.state == ProcessState.WAITING:
            process.state = ProcessState.SUSPENDED_WAITING
        elif process.state == ProcessState.READY:
            process.state = ProcessState.SUSPENDED_READY
        self._suspended.append(process)

    # ----- swap in ----------------------------------------------------------

    def pop_ready_to_resume(self) -> Optional[Process]:
        """Return the next suspended process that can be brought back to READY.

        Only SUSPENDED_READY processes are eligible for immediate resume;
        SUSPENDED_WAITING ones must still wait for their I/O to complete.
        """
        if not self.active or not self.memory.can_load():
            return None
        for p in list(self._suspended):
            if p.state == ProcessState.SUSPENDED_READY:
                self._suspended.remove(p)
                self.memory.load(p)
                p.state = ProcessState.READY
                return p
        return None

    def io_complete_for_suspended(self, pid: str) -> Optional[Process]:
        """Mark a SUSPENDED_WAITING process as SUSPENDED_READY (I/O done)."""
        for p in self._suspended:
            if p.pid == pid and p.state == ProcessState.SUSPENDED_WAITING:
                p.state = ProcessState.SUSPENDED_READY
                return p
        return None

    def suspended_pids(self) -> List[str]:
        return [p.pid for p in self._suspended]
