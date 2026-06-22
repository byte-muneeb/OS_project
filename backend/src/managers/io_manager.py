"""I/O Manager — tracks blocked processes and emits IO_COMPLETE events on time."""
from __future__ import annotations

from typing import Dict, List, Tuple

from ..process import Process


class IOManager:
    """Holds processes that are currently in the WAITING state.

    Each blocked process has an ``unblock_time`` — the simulation tick at
    which its I/O is finished and it should be moved back to READY.
    """

    def __init__(self) -> None:
        # pid -> (process, unblock_time)
        self._blocked: Dict[str, Tuple[Process, int]] = {}

    def block(self, process: Process, current_time: int, duration: int) -> int:
        unblock = current_time + duration
        process.io_unblock_time = unblock
        self._blocked[process.pid] = (process, unblock)
        return unblock

    def pop_completed(self, current_time: int) -> List[Process]:
        """Return processes whose I/O completes at or before ``current_time``."""
        done: List[Process] = []
        for pid, (process, unblock) in list(self._blocked.items()):
            if unblock <= current_time:
                done.append(process)
                del self._blocked[pid]
                process.consume_io()
        # Stable order: by PID so the event log is deterministic.
        done.sort(key=lambda p: p.pid)
        return done

    def blocked_processes(self) -> List[Process]:
        return [p for (p, _) in self._blocked.values()]

    def __len__(self) -> int:
        return len(self._blocked)
