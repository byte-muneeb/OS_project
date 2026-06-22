"""SchedulerEvent — the unit emitted onto the timeline that the frontend replays."""
from __future__ import annotations

from dataclasses import dataclass, field
from enum import Enum
from typing import Any, Dict, Optional


class EventType(str, Enum):
    """Every animation the frontend cares about corresponds to one of these."""

    # Lifecycle transitions
    ADMIT = "admit"                       # Job Scheduler accepts from disk (NEW)
    LOAD_TO_MEMORY = "load_to_memory"     # Long-Term moves into Ready
    DISPATCH = "dispatch"                 # Short-Term sends to CPU (RUNNING)
    PREEMPT = "preempt"                   # Running pushed back to Ready
    QUANTUM_EXPIRED = "quantum_expired"   # RR slice ended
    IO_REQUEST = "io_request"             # Running asks for I/O (WAITING)
    IO_COMPLETE = "io_complete"           # I/O finished, back to Ready
    SWAP_OUT = "swap_out"                 # Medium-Term swaps to disk
    SWAP_IN = "swap_in"                   # Medium-Term swaps back
    TERMINATE = "terminate"               # Process finishes (TERMINATED)
    STATE_CHANGE = "state_change"         # Catch-all explicit state mutation

    # Engine-level annotations (not tied to a single process)
    CPU_IDLE = "cpu_idle"
    CPU_RESUME = "cpu_resume"
    CONTEXT_SWITCH = "context_switch"
    TICK = "tick"                          # Each simulation tick (for fine scrub)


@dataclass
class SchedulerEvent:
    """A single point on the timeline.

    The frontend replays these in order, advancing its master GSAP timeline
    in step with the `time` field.
    """

    time: int
    type: EventType
    pid: Optional[str] = None
    from_state: Optional[str] = None
    to_state: Optional[str] = None
    scheduler: Optional[str] = None   # which scheduler initiated this
    extra: Dict[str, Any] = field(default_factory=dict)

    def to_dict(self) -> Dict[str, Any]:
        return {
            "time": self.time,
            "type": self.type.value,
            "pid": self.pid,
            "from_state": self.from_state,
            "to_state": self.to_state,
            "scheduler": self.scheduler,
            "extra": self.extra,
        }
