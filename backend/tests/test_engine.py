"""Smoke tests for the SimulationEngine across every algorithm.

Run with: python -m pytest backend/tests/  (or just `python tests/test_engine.py`)
"""
from __future__ import annotations

import sys
from pathlib import Path

# Make `src` importable when running directly with `python tests/test_engine.py`.
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from src.engine import SimulationEngine
from src.process import IORequest, Process
from src.schedulers.fcfs import FCFSScheduler
from src.schedulers.ljf import LJFScheduler
from src.schedulers.mlq import MLQScheduler
from src.schedulers.priority import PriorityScheduler
from src.schedulers.round_robin import RoundRobinScheduler
from src.schedulers.sjf import SJFScheduler


def sample_processes():
    """Classic textbook example for FCFS/SJF comparisons."""
    return [
        Process(pid="P1", arrival_time=0, burst_time=6, priority=2, queue_number=0),
        Process(pid="P2", arrival_time=1, burst_time=4, priority=1, queue_number=1),
        Process(pid="P3", arrival_time=2, burst_time=2, priority=3, queue_number=1),
        Process(pid="P4", arrival_time=3, burst_time=3, priority=2, queue_number=2),
    ]


def run_and_report(name: str, engine: SimulationEngine) -> None:
    engine.run()
    sys_m = engine.system_metrics_dict()
    print(f"\n=== {name} ===")
    print(f"  total_time={sys_m['total_time']}  "
          f"avg WT={sys_m['average_waiting_time']}  "
          f"avg TAT={sys_m['average_turnaround_time']}  "
          f"avg RT={sys_m['average_response_time']}  "
          f"CS={sys_m['context_switches']}  "
          f"util={sys_m['cpu_utilization']}")
    print(f"  Gantt: {engine.gantt_dicts()}")
    for m in engine.per_process_dicts():
        print(f"  {m['pid']}: WT={m['waiting_time']} TAT={m['turnaround_time']} "
              f"RT={m['response_time']} CT={m['completion_time']}")
    # Sanity assertions.
    assert all(p.is_terminated for p in engine.processes), "all processes must terminate"
    assert sys_m["total_time"] > 0


def test_all_algorithms() -> None:
    schedulers = [
        ("FCFS", FCFSScheduler()),
        ("SJF (non-preemptive)", SJFScheduler(preemptive=False)),
        ("SRTF (preemptive)", SJFScheduler(preemptive=True)),
        ("LJF (non-preemptive)", LJFScheduler(preemptive=False)),
        ("LRTF (preemptive)", LJFScheduler(preemptive=True)),
        ("Priority (non-preemptive)", PriorityScheduler(preemptive=False)),
        ("Priority (preemptive)", PriorityScheduler(preemptive=True)),
        ("Round Robin (q=2)", RoundRobinScheduler(quantum=2)),
        ("Multilevel Queue", MLQScheduler(quantum=2)),
    ]
    for name, s in schedulers:
        engine = SimulationEngine(processes=sample_processes(), scheduler=s)
        run_and_report(name, engine)


def test_with_io_request() -> None:
    """Process P1 requests I/O after 3 ticks of CPU; verify WAITING/RESUME events."""
    procs = [
        Process(
            pid="P1", arrival_time=0, burst_time=6,
            io_requests=[IORequest(offset=3, duration=2)],
        ),
        Process(pid="P2", arrival_time=1, burst_time=3),
    ]
    engine = SimulationEngine(processes=procs, scheduler=FCFSScheduler())
    engine.run()
    types = [e.type.value for e in engine.events]
    assert "io_request" in types, "I/O request event missing"
    assert "io_complete" in types, "I/O complete event missing"
    print("\n=== I/O Smoke ===")
    for e in engine.events:
        print(f"  t={e.time:2d} {e.type.value:18s} pid={e.pid}")


if __name__ == "__main__":
    test_all_algorithms()
    test_with_io_request()
    print("\nAll smoke tests passed.")
