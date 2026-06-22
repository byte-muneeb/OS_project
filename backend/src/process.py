"""Process domain object — 7-state lifecycle and per-process metrics."""
from __future__ import annotations

from dataclasses import dataclass, field
from enum import Enum
from typing import List, Optional, Tuple


class ProcessState(str, Enum):
    """The seven canonical OS process states."""

    NEW = "new"
    READY = "ready"
    RUNNING = "running"
    WAITING = "waiting"
    SUSPENDED_READY = "suspended_ready"
    SUSPENDED_WAITING = "suspended_waiting"
    TERMINATED = "terminated"


@dataclass
class IORequest:
    """A single I/O request.

    Attributes:
        offset: CPU time elapsed (since the process first started running) when
                this I/O is requested. Independent of wall-clock time.
        duration: How many simulation ticks the process stays in WAITING.
    """

    offset: int
    duration: int


@dataclass
class Process:
    """Single process control block (PCB) used by the simulator."""

    pid: str
    arrival_time: int
    burst_time: int
    priority: int = 0
    queue_number: int = 0
    io_requests: List[IORequest] = field(default_factory=list)

    # Mutable simulation state
    state: ProcessState = ProcessState.NEW
    remaining_time: int = 0
    cpu_time_used: int = 0  # how many ticks of CPU consumed so far
    next_io_index: int = 0  # index into io_requests of the next pending I/O
    io_unblock_time: Optional[int] = None  # simulation time at which WAITING ends

    # Metrics — filled in by the engine
    first_dispatch_time: Optional[int] = None
    completion_time: Optional[int] = None
    response_time: Optional[int] = None
    turnaround_time: Optional[int] = None
    waiting_time: Optional[int] = None

    def __post_init__(self) -> None:
        if self.remaining_time == 0:
            self.remaining_time = self.burst_time
        # Defensive: keep I/O requests sorted by offset so we can
        # advance through them in order.
        self.io_requests.sort(key=lambda r: r.offset)

    @property
    def is_terminated(self) -> bool:
        return self.state == ProcessState.TERMINATED

    @property
    def total_io_time(self) -> int:
        """Sum of all I/O durations — used when computing waiting time."""
        return sum(r.duration for r in self.io_requests)

    def pending_io_at(self, cpu_time_used: int) -> Optional[IORequest]:
        """Return the I/O request that fires now, if any.

        Called by the engine after a CPU tick has been credited. If the
        next-in-line I/O request's offset equals the cumulative CPU time
        used so far, that I/O fires.
        """
        if self.next_io_index >= len(self.io_requests):
            return None
        req = self.io_requests[self.next_io_index]
        if req.offset == cpu_time_used:
            return req
        return None

    def consume_io(self) -> None:
        """Advance past the I/O request we just blocked on."""
        self.next_io_index += 1
        self.io_unblock_time = None

    def snapshot(self) -> dict:
        """Lightweight serialisation for inclusion in the event stream."""
        return {
            "pid": self.pid,
            "state": self.state.value,
            "remaining": self.remaining_time,
            "cpu_used": self.cpu_time_used,
        }
