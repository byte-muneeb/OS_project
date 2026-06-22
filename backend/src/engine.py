"""SimulationEngine — drives the tick-based simulation and emits the event timeline.

The engine is the single owner of the simulation clock. It wires together:
    - JobScheduler        (admits new arrivals)
    - LongTermScheduler   (loads admitted into main memory + Ready queue)
    - ShortTermScheduler  (the chosen CPU algorithm)
    - MediumTermScheduler (swap-out / swap-in under memory pressure)
    - IOManager           (blocked queue)

On each tick it advances state, emits SchedulerEvents, and accumulates
metrics. The full event list is what the frontend replays.
"""
from __future__ import annotations

import copy
from typing import Dict, List, Optional, Tuple

from .events import EventType, SchedulerEvent
from .managers.io_manager import IOManager
from .managers.job_scheduler import JobScheduler
from .managers.long_term import LongTermScheduler
from .managers.medium_term import MediumTermScheduler
from .managers.memory_manager import MemoryManager
from .managers.short_term import ShortTermScheduler
from .process import Process, ProcessState
from .schedulers.base import Scheduler


# Safety cap — if the simulation hasn't terminated by this many ticks
# something is wrong (infinite loop, malformed input). Generous so that
# Round Robin on long bursts still completes.
MAX_TICKS = 10_000


class SimulationEngine:
    def __init__(
        self,
        processes: List[Process],
        scheduler: Scheduler,
        memory_capacity: int = 0,
    ) -> None:
        # Work on independent copies so a single config can be run through
        # multiple algorithms back-to-back without state bleed.
        self.processes: List[Process] = [copy.deepcopy(p) for p in processes]
        self.scheduler = scheduler

        self.memory = MemoryManager(capacity=memory_capacity)
        self.job = JobScheduler(self.processes)
        self.lts = LongTermScheduler(self.memory)
        self.sts = ShortTermScheduler(scheduler)
        self.mts = MediumTermScheduler(self.memory)
        self.io = IOManager()

        self.events: List[SchedulerEvent] = []
        self.gantt: List[Tuple[Optional[str], int, int]] = []  # (pid, start, end)
        self.context_switches: int = 0
        self.cpu_busy_ticks: int = 0
        self.total_ticks: int = 0

    # ----- event helpers ----------------------------------------------------

    def _emit(
        self,
        time: int,
        type_: EventType,
        pid: Optional[str] = None,
        from_state: Optional[str] = None,
        to_state: Optional[str] = None,
        scheduler: Optional[str] = None,
        **extra,
    ) -> None:
        self.events.append(
            SchedulerEvent(
                time=time,
                type=type_,
                pid=pid,
                from_state=from_state,
                to_state=to_state,
                scheduler=scheduler,
                extra=extra,
            )
        )

    def _transition(self, p: Process, new_state: ProcessState, time: int) -> None:
        old = p.state
        p.state = new_state
        self._emit(
            time,
            EventType.STATE_CHANGE,
            pid=p.pid,
            from_state=old.value,
            to_state=new_state.value,
        )

    def _extend_gantt(self, pid: Optional[str], time: int) -> None:
        """Record CPU occupancy for the just-completed tick (time-1 -> time)."""
        start = time - 1
        end = time
        if self.gantt and self.gantt[-1][0] == pid and self.gantt[-1][2] == start:
            # Extend previous slice.
            prev_pid, prev_start, _ = self.gantt[-1]
            self.gantt[-1] = (prev_pid, prev_start, end)
        else:
            self.gantt.append((pid, start, end))

    # ----- main loop --------------------------------------------------------

    def run(self) -> None:
        running: Optional[Process] = None
        quantum_left: Optional[int] = None
        time = 0

        while time < MAX_TICKS:
            # 1. Admit new arrivals (Job Scheduler -> Long-Term).
            for p in self.job.arrivals_at(time):
                self._emit(time, EventType.ADMIT, pid=p.pid, scheduler="job")
                # LTS tries to load immediately.
                for loaded in self.lts.admit([p]):
                    self._emit(
                        time,
                        EventType.LOAD_TO_MEMORY,
                        pid=loaded.pid,
                        scheduler="long_term",
                        to_state=ProcessState.READY.value,
                    )
                    self.sts.admit(loaded)

            # 2. Resume any I/O completions.
            for p in self.io.pop_completed(time):
                if p.state == ProcessState.SUSPENDED_WAITING:
                    # I/O finished while the process was swapped out.
                    self.mts.io_complete_for_suspended(p.pid)
                    self._emit(time, EventType.IO_COMPLETE, pid=p.pid, scheduler="io")
                    continue
                self._emit(time, EventType.IO_COMPLETE, pid=p.pid, scheduler="io")
                self._transition(p, ProcessState.READY, time)
                self.sts.admit(p)

            # 3. Bring a SUSPENDED_READY process back if there's room.
            resumed = self.mts.pop_ready_to_resume()
            if resumed is not None:
                self._emit(
                    time,
                    EventType.SWAP_IN,
                    pid=resumed.pid,
                    scheduler="medium_term",
                    to_state=ProcessState.READY.value,
                )
                self.sts.admit(resumed)

            # 4. Retry loading any NEW processes that were stranded by memory pressure.
            stranded = [p for p in self.processes if p.state == ProcessState.NEW
                        and p.arrival_time <= time]
            for loaded in self.lts.admit(stranded):
                self._emit(
                    time,
                    EventType.LOAD_TO_MEMORY,
                    pid=loaded.pid,
                    scheduler="long_term",
                    to_state=ProcessState.READY.value,
                )
                self.sts.admit(loaded)

            # 5. Preemption check (preemptive policies only).
            if running is not None and self.sts.preemptive:
                if self.sts.should_preempt(running, time):
                    self._emit(time, EventType.PREEMPT, pid=running.pid,
                               scheduler=self.sts.name)
                    self._transition(running, ProcessState.READY, time)
                    self.sts.admit(running)
                    running = None
                    quantum_left = None
                    self.context_switches += 1

            # 6. Dispatch if CPU idle.
            if running is None and self.sts.has_ready():
                nxt = self.sts.dispatch(time)
                if nxt is not None:
                    if nxt.first_dispatch_time is None:
                        nxt.first_dispatch_time = time
                        nxt.response_time = time - nxt.arrival_time
                    self._transition(nxt, ProcessState.RUNNING, time)
                    self._emit(
                        time,
                        EventType.DISPATCH,
                        pid=nxt.pid,
                        scheduler=self.sts.name,
                    )
                    running = nxt
                    quantum_left = self.sts.quantum

            # 7. Termination check (all processes done).
            if all(p.is_terminated for p in self.processes):
                self.total_ticks = time
                break

            # 8. Execute one tick of CPU work.
            current_pid = running.pid if running else None
            if running is not None:
                running.remaining_time -= 1
                running.cpu_time_used += 1
                self.cpu_busy_ticks += 1
                if quantum_left is not None:
                    quantum_left -= 1
            self._extend_gantt(current_pid, time + 1)

            # 9. Post-tick: did the running process finish, request I/O, or burn its quantum?
            if running is not None:
                # 9a. Termination.
                if running.remaining_time == 0:
                    self._transition(running, ProcessState.TERMINATED, time + 1)
                    running.completion_time = time + 1
                    self.memory.evict(running)
                    self._emit(time + 1, EventType.TERMINATE, pid=running.pid)
                    running = None
                    quantum_left = None
                # 9b. I/O request.
                elif (req := running.pending_io_at(running.cpu_time_used)) is not None:
                    self.io.block(running, time + 1, req.duration)
                    self._transition(running, ProcessState.WAITING, time + 1)
                    self._emit(
                        time + 1,
                        EventType.IO_REQUEST,
                        pid=running.pid,
                        scheduler="io",
                        duration=req.duration,
                    )
                    # Possibly swap out if memory pressure demands it.
                    self._maybe_swap_out(time + 1)
                    running = None
                    quantum_left = None
                    self.context_switches += 1
                # 9c. Round Robin quantum expired.
                elif quantum_left is not None and quantum_left == 0:
                    self._emit(
                        time + 1,
                        EventType.QUANTUM_EXPIRED,
                        pid=running.pid,
                        scheduler=self.sts.name,
                    )
                    self._transition(running, ProcessState.READY, time + 1)
                    self.sts.admit(running)
                    running = None
                    quantum_left = None
                    self.context_switches += 1

            time += 1

        # Termination bookkeeping (in case loop hit MAX_TICKS).
        if self.total_ticks == 0:
            self.total_ticks = time
        self._compute_metrics()

    def _maybe_swap_out(self, time: int) -> None:
        if not self.mts.active:
            return
        # If there are NEW processes waiting and memory is full, evict the
        # longest-blocked WAITING process.
        if not self.memory.can_load():
            victim = self.mts.pick_swap_out_victim(self.io.blocked_processes())
            if victim is not None:
                self.mts.swap_out(victim)
                self._emit(
                    time,
                    EventType.SWAP_OUT,
                    pid=victim.pid,
                    scheduler="medium_term",
                    to_state=ProcessState.SUSPENDED_WAITING.value,
                )

    # ----- metrics ----------------------------------------------------------

    def _compute_metrics(self) -> None:
        for p in self.processes:
            if p.completion_time is None:
                # Defensive: if we hit MAX_TICKS without finishing, set to total.
                p.completion_time = self.total_ticks
            p.turnaround_time = p.completion_time - p.arrival_time
            # Waiting Time = Turnaround - Burst - I/O time spent blocked.
            p.waiting_time = max(0, p.turnaround_time - p.burst_time - p.total_io_time)
            if p.response_time is None:
                p.response_time = max(0, (p.first_dispatch_time or 0) - p.arrival_time)

    # ----- serialisation ----------------------------------------------------

    def gantt_dicts(self) -> List[Dict]:
        return [{"pid": pid, "start": s, "end": e} for (pid, s, e) in self.gantt]

    def per_process_dicts(self) -> List[Dict]:
        out = []
        for p in self.processes:
            out.append({
                "pid": p.pid,
                "arrival_time": p.arrival_time,
                "burst_time": p.burst_time,
                "completion_time": p.completion_time or 0,
                "turnaround_time": p.turnaround_time or 0,
                "waiting_time": p.waiting_time or 0,
                "response_time": p.response_time or 0,
            })
        return out

    def system_metrics_dict(self) -> Dict:
        n = max(1, len(self.processes))
        total = max(1, self.total_ticks)
        per_proc = self.per_process_dicts()
        return {
            "total_time": self.total_ticks,
            "cpu_utilization": round(self.cpu_busy_ticks / total, 4),
            "throughput": round(len(self.processes) / total, 4),
            "context_switches": self.context_switches,
            "average_waiting_time": round(sum(p["waiting_time"] for p in per_proc) / n, 3),
            "average_turnaround_time": round(sum(p["turnaround_time"] for p in per_proc) / n, 3),
            "average_response_time": round(sum(p["response_time"] for p in per_proc) / n, 3),
        }

    def events_dicts(self) -> List[Dict]:
        return [e.to_dict() for e in self.events]
