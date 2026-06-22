"""Run a backend-only simulation using the `swap-pressure` preset to
verify that swap_out / swap_in events (MTS) are emitted.

Run: python backend/tools/run_swap_preset.py
"""
from pathlib import Path
import sys

# Make `backend` root importable so `src` package resolves.
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from src.engine import SimulationEngine
from src.process import Process, IORequest
from src.schedulers.fcfs import FCFSScheduler


def run_swap_pressure():
    procs = [
        Process(pid="P1", arrival_time=0, burst_time=8, io_requests=[]),
        Process(pid="P2", arrival_time=0, burst_time=7, io_requests=[IORequest(offset=3, duration=3)]),
        Process(pid="P3", arrival_time=1, burst_time=6, io_requests=[]),
        Process(pid="P4", arrival_time=2, burst_time=5, io_requests=[IORequest(offset=2, duration=4)]),
        Process(pid="P5", arrival_time=3, burst_time=4, io_requests=[]),
    ]

    engine = SimulationEngine(processes=procs, scheduler=FCFSScheduler(), memory_capacity=2)
    engine.run()

    mts_events = [e for e in engine.events if e.type.value in ("swap_out", "swap_in")]
    print(f"Total events: {len(engine.events)}; MTS events: {len(mts_events)}")
    for e in mts_events:
        print(f"t={e.time:2d} {e.type.value:10s} pid={e.pid} from={e.from_state} to={e.to_state}")


if __name__ == "__main__":
    run_swap_pressure()
