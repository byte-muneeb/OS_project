"""FastAPI entry-point. Single endpoint: POST /simulate.

Run with:
    uvicorn src.main:app --reload --port 8000
"""
from __future__ import annotations

from typing import List

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from .engine import SimulationEngine
from .models import (
    Algorithm,
    AlgorithmResult,
    EventOut,
    GanttSlice,
    Mode,
    ProcessInput,
    ProcessMetrics,
    SimulationConfig,
    SimulationResult,
    SystemMetrics,
)
from .process import IORequest, Process
from .schedulers.base import Scheduler
from .schedulers.fcfs import FCFSScheduler
from .schedulers.ljf import LJFScheduler
from .schedulers.mlq import MLQScheduler
from .schedulers.priority import PriorityScheduler
from .schedulers.round_robin import RoundRobinScheduler
from .schedulers.sjf import SJFScheduler


app = FastAPI(
    title="OS Process Lifecycle Simulator",
    version="1.0.0",
    description="Tick-based scheduling simulator with full event-timeline output.",
)

# Permissive CORS for local dev — the Next.js frontend on :3000 calls /simulate on :8000.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------------------------------------------------------------------
# Algorithm factory
# ---------------------------------------------------------------------------

def build_scheduler(algo: Algorithm, mode: Mode, quantum: int | None) -> Scheduler:
    preemptive = mode == Mode.PREEMPTIVE
    if algo == Algorithm.FCFS:
        return FCFSScheduler()
    if algo == Algorithm.SJF:
        return SJFScheduler(preemptive=preemptive)
    if algo == Algorithm.LJF:
        return LJFScheduler(preemptive=preemptive)
    if algo == Algorithm.PRIORITY:
        return PriorityScheduler(preemptive=preemptive)
    if algo == Algorithm.ROUND_ROBIN:
        if quantum is None:
            raise HTTPException(status_code=422, detail="Round Robin requires time_quantum")
        return RoundRobinScheduler(quantum=quantum)
    if algo == Algorithm.MLQ:
        return MLQScheduler(quantum=quantum or 4)
    raise HTTPException(status_code=422, detail=f"Unknown algorithm: {algo}")


def to_processes(inputs: List[ProcessInput]) -> List[Process]:
    return [
        Process(
            pid=p.pid,
            arrival_time=p.arrival_time,
            burst_time=p.burst_time,
            priority=p.priority,
            queue_number=p.queue_number,
            io_requests=[IORequest(offset=io.offset, duration=io.duration)
                         for io in p.io_requests],
        )
        for p in inputs
    ]


# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------

@app.get("/")
def health() -> dict:
    return {"status": "ok", "service": "os-simulator", "version": app.version}


@app.post("/simulate", response_model=SimulationResult)
def simulate(config: SimulationConfig) -> SimulationResult:
    """Run the simulation for every algorithm in ``config.algorithms`` and
    return a single envelope with one ``AlgorithmResult`` per algorithm.

    Deep-Dive mode just sends one algorithm; Compare mode sends many. The
    backend doesn't care which — same code path either way.
    """
    results: List[AlgorithmResult] = []
    base_processes = to_processes(config.processes)

    for algo in config.algorithms:
        scheduler = build_scheduler(algo, config.mode, config.time_quantum)
        engine = SimulationEngine(
            processes=base_processes,
            scheduler=scheduler,
            memory_capacity=config.memory_capacity,
        )
        engine.run()

        results.append(
            AlgorithmResult(
                algorithm=algo.value,
                mode=config.mode.value,
                events=[EventOut(**e) for e in engine.events_dicts()],
                gantt=[GanttSlice(**g) for g in engine.gantt_dicts()],
                per_process=[ProcessMetrics(**m) for m in engine.per_process_dicts()],
                system=SystemMetrics(**engine.system_metrics_dict()),
            )
        )

    return SimulationResult(view_mode=config.view_mode.value, results=results)
