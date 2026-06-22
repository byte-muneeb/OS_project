"""Pydantic schemas for the /simulate REST contract."""
from __future__ import annotations

from enum import Enum
from typing import Dict, List, Optional, Tuple

from pydantic import BaseModel, Field, field_validator


class Algorithm(str, Enum):
    FCFS = "fcfs"
    SJF = "sjf"
    LJF = "ljf"
    PRIORITY = "priority"
    ROUND_ROBIN = "round_robin"
    MLQ = "mlq"


class ViewMode(str, Enum):
    DEEP_DIVE = "deep_dive"
    COMPARE = "compare"


class Mode(str, Enum):
    PREEMPTIVE = "preemptive"
    NON_PREEMPTIVE = "non_preemptive"


class IOSpec(BaseModel):
    """User-facing I/O pair: offset (CPU time elapsed) and duration."""

    offset: int = Field(ge=0)
    duration: int = Field(gt=0)


class ProcessInput(BaseModel):
    pid: str
    arrival_time: int = Field(ge=0)
    burst_time: int = Field(gt=0)
    priority: int = 0
    queue_number: int = 0
    io_requests: List[IOSpec] = Field(default_factory=list)


class SimulationConfig(BaseModel):
    """The full configuration the frontend POSTs to /simulate."""

    view_mode: ViewMode = ViewMode.DEEP_DIVE
    processes: List[ProcessInput]
    algorithms: List[Algorithm]
    mode: Mode = Mode.NON_PREEMPTIVE
    time_quantum: Optional[int] = Field(default=None, ge=1)
    # Memory cap before the Medium-Term Scheduler starts swapping out.
    # 0 disables the medium-term scheduler entirely.
    memory_capacity: int = Field(default=0, ge=0)

    @field_validator("processes")
    @classmethod
    def _at_least_one_process(cls, v: List[ProcessInput]) -> List[ProcessInput]:
        if not v:
            raise ValueError("at least one process is required")
        pids = [p.pid for p in v]
        if len(pids) != len(set(pids)):
            raise ValueError("process PIDs must be unique")
        return v

    @field_validator("algorithms")
    @classmethod
    def _at_least_one_algo(cls, v: List[Algorithm]) -> List[Algorithm]:
        if not v:
            raise ValueError("at least one algorithm is required")
        return v


class EventOut(BaseModel):
    time: int
    type: str
    pid: Optional[str] = None
    from_state: Optional[str] = None
    to_state: Optional[str] = None
    scheduler: Optional[str] = None
    extra: Dict = Field(default_factory=dict)


class ProcessMetrics(BaseModel):
    pid: str
    arrival_time: int
    burst_time: int
    completion_time: int
    turnaround_time: int
    waiting_time: int
    response_time: int


class GanttSlice(BaseModel):
    pid: Optional[str]        # None for idle
    start: int
    end: int


class SystemMetrics(BaseModel):
    total_time: int
    cpu_utilization: float    # 0.0–1.0
    throughput: float         # processes per unit time
    context_switches: int
    average_waiting_time: float
    average_turnaround_time: float
    average_response_time: float


class AlgorithmResult(BaseModel):
    algorithm: str
    mode: str
    events: List[EventOut]
    gantt: List[GanttSlice]
    per_process: List[ProcessMetrics]
    system: SystemMetrics


class SimulationResult(BaseModel):
    view_mode: str
    results: List[AlgorithmResult]
