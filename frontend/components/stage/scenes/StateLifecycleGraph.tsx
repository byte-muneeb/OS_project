"use client";
/**
 * StateLifecycleGraph — the Journey scene.
 *
 * Top swim-lane (the OS scheduling pipeline):
 *   SECONDARY MEMORY · JOB · LTS · STS · CPU · I/O · MTS
 *
 * Bottom layer (the 7-state lifecycle from `states .png`):
 *   New · Ready · Running · Terminated   (main lane)
 *           Wait/Block                   (below Running)
 *   Ready-Suspended · Waiting-Suspended  (below)
 *
 * Process tokens travel between state nodes following the event log.
 * Tokens are rendered ONCE at the SVG top level and re-positioned with
 * `transform="translate(x,y)"` so movement transitions smoothly. The
 * scheduler box responsible for the most recent event pulses.
 */
import { useMemo, useRef, useState } from "react";
import { gsap } from "gsap";
import { useGSAP } from "@gsap/react";
import { useSim, activeResult } from "@/lib/store";
import { colorForPid, STATE_COLORS, STATE_LABEL } from "@/lib/colors";
import type { ProcessState, SchedulerEvent } from "@/lib/types";

gsap.registerPlugin(useGSAP);

/* ──────────────────────────────────────────────────────────────────
 * SVG layout — viewBox 1280 × 720
 * ──────────────────────────────────────────────────────────────── */

const VW = 1280;
const VH = 720;

interface NodePos {
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  sub?: string;
}

/* Top swim-lane: scheduler stages (with Secondary Memory + Job + I/O explicit) */
const SCHEDULERS: Record<string, NodePos> = {
  sec_mem:     { x: 40,   y: 56, w: 150, h: 64, label: "SECONDARY", sub: "MEMORY" },
  job:         { x: 215,  y: 56, w: 130, h: 64, label: "JOB",       sub: "SCHEDULER" },
  long_term:   { x: 370,  y: 56, w: 130, h: 64, label: "LTS",       sub: "LONG-TERM" },
  short_term:  { x: 525,  y: 56, w: 130, h: 64, label: "STS",       sub: "SHORT-TERM" },
  cpu:         { x: 680,  y: 56, w: 130, h: 64, label: "CPU",       sub: "DISPATCH" },
  io:          { x: 835,  y: 56, w: 130, h: 64, label: "I/O",       sub: "INTERRUPT" },
  medium_term: { x: 990,  y: 56, w: 150, h: 64, label: "MTS",       sub: "MEDIUM-TERM" },
};

/* Bottom layer: 7-state lifecycle (matches states.png reference) */
const STATES: Record<ProcessState, NodePos> = {
  new:                { x: 90,   y: 250, w: 120, h: 64, label: "New" },
  ready:              { x: 380,  y: 250, w: 130, h: 64, label: "Ready" },
  running:            { x: 690,  y: 250, w: 140, h: 64, label: "Running" },
  terminated:         { x: 1050, y: 250, w: 150, h: 64, label: "Terminated" },
  waiting:            { x: 690,  y: 430, w: 150, h: 64, label: "Wait · Block" },
  suspended_ready:    { x: 270,  y: 560, w: 180, h: 64, label: "Ready Suspended" },
  suspended_waiting:  { x: 630,  y: 600, w: 210, h: 64, label: "Waiting Suspended" },
};

const center = (n: NodePos) => ({ x: n.x + n.w / 2, y: n.y + n.h / 2 });

/* Lifecycle edges (matching the diagram) */
interface EdgeDef {
  from: ProcessState;
  to: ProcessState;
  label: string;
  curve?: number;
  labelOffset?: { x: number; y: number };
}
const EDGES: EdgeDef[] = [
  { from: "new", to: "ready", label: "Created" },
  { from: "ready", to: "running", label: "Schedule / Dispatch", labelOffset: { x: 0, y: -14 } },
  { from: "running", to: "ready", label: "Priority / Quantum", curve: 50, labelOffset: { x: 0, y: 18 } },
  { from: "running", to: "terminated", label: "Completion" },
  { from: "running", to: "waiting", label: "I/O request", curve: 26 },
  { from: "waiting", to: "ready", label: "I/O complete", curve: -60 },
  { from: "ready", to: "suspended_ready", label: "Suspended", curve: 24 },
  { from: "suspended_ready", to: "ready", label: "Resume", curve: -24 },
  { from: "waiting", to: "suspended_waiting", label: "Suspended" },
  { from: "suspended_waiting", to: "waiting", label: "Resume", curve: 40 },
  { from: "suspended_waiting", to: "suspended_ready", label: "I/O done · still suspended", curve: -28, labelOffset: { x: 0, y: 14 } },
];

function edgePath(e: EdgeDef): string {
  const a = center(STATES[e.from]);
  const b = center(STATES[e.to]);
  const curve = e.curve ?? 0;
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2 - curve;
  return `M ${a.x} ${a.y} Q ${mx} ${my} ${b.x} ${b.y}`;
}
function edgeMid(e: EdgeDef): { x: number; y: number } {
  const a = center(STATES[e.from]);
  const b = center(STATES[e.to]);
  const off = e.labelOffset ?? { x: 0, y: -8 };
  return { x: (a.x + b.x) / 2 + off.x, y: (a.y + b.y) / 2 + off.y };
}

/* Which scheduler "owns" which event */
const EVENT_SCHEDULER: Record<string, keyof typeof SCHEDULERS> = {
  admit: "job",
  load_to_memory: "long_term",
  dispatch: "short_term",
  preempt: "short_term",
  quantum_expired: "short_term",
  io_request: "io",
  io_complete: "io",
  swap_out: "medium_term",
  swap_in: "medium_term",
  terminate: "cpu",
};

/* Vertical dashed connectors scheduler ↓ state */
const VERT_CONNECTORS: Array<[keyof typeof SCHEDULERS, ProcessState]> = [
  ["sec_mem", "new"],
  ["long_term", "ready"],
  ["short_term", "running"],
  ["cpu", "running"],
  ["io", "waiting"],
  ["medium_term", "suspended_ready"],
  ["medium_term", "suspended_waiting"],
];

/* ──────────────────────────────────────────────────────────────────
 * Build a step list from the event log: for each tick, where each pid is.
 * ──────────────────────────────────────────────────────────────── */

interface TokenStep {
  pid: string;
  t: number;
  state: ProcessState;
  scheduler?: string;
  eventType?: string;
}

function buildTimeline(events: SchedulerEvent[]): TokenStep[] {
  const steps: TokenStep[] = [];
  for (const e of events) {
    if (e.type === "state_change" && e.pid && e.to_state) {
      steps.push({
        pid: e.pid,
        t: e.time,
        state: e.to_state as ProcessState,
        scheduler: e.scheduler ?? undefined,
        eventType: e.type,
      });
    }
  }
  return steps;
}

/* For an event log, find the most recent scheduler-firing event near time t */
function recentSchedulerFor(events: SchedulerEvent[], t: number, window = 0.6): string | null {
  for (let i = events.length - 1; i >= 0; i--) {
    const e = events[i];
    if (e.time > t) continue;
    if (e.time < t - window) break;
    const s = EVENT_SCHEDULER[e.type];
    if (s) return s;
  }
  return null;
}

const TIMELINE_SECONDS = 11;

/* ──────────────────────────────────────────────────────────────────
 * Component
 * ──────────────────────────────────────────────────────────────── */

export function StateLifecycleGraph({ onComplete }: { onComplete?: () => void }) {
  const result = useSim((s) => s.result);
  const activeAlgo = useSim((s) => s.activeAlgorithm);
  const processes = useSim((s) => s.processes);
  const active = activeResult({ result, activeAlgorithm: activeAlgo });

  const containerRef = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);
  const [tNow, setTNow] = useState(0);

  const steps = useMemo(
    () => (active ? buildTimeline(active.events) : []),
    [active],
  );
  const pids = useMemo(() => processes.map((p) => p.pid), [processes]);

  /* Compute live state for each pid at simulation time tNow */
  const procStates = useMemo(() => {
    const map: Record<string, ProcessState | "limbo"> = {};
    for (const p of processes) {
      map[p.pid] = p.arrival_time > tNow ? "limbo" : "new";
    }
    for (const s of steps) {
      if (s.t > tNow) break;
      map[s.pid] = s.state;
    }
    return map;
  }, [tNow, steps, processes]);

  /* Which scheduler pulses right now */
  const pulseScheduler = useMemo(
    () => (active ? recentSchedulerFor(active.events, tNow) : null),
    [active, tNow],
  );

  /* Token position lookup: pid -> {x,y} based on current state */
  const tokenPositions = useMemo(() => {
    const buckets: Record<string, string[]> = {};
    for (const pid of pids) {
      const st = procStates[pid];
      const key = st as string;
      if (!buckets[key]) buckets[key] = [];
      buckets[key].push(pid);
    }
    const positions: Record<string, { x: number; y: number }> = {};
    for (const [stateKey, pidsInState] of Object.entries(buckets)) {
      const node =
        stateKey === "limbo"
          ? { ...SCHEDULERS.sec_mem }
          : STATES[stateKey as ProcessState];
      const c = center(node);
      const count = pidsInState.length;
      pidsInState.forEach((pid, idx) => {
        // arrange tokens around the node — small grid below the box
        const cols = Math.min(count, 4);
        const row = Math.floor(idx / cols);
        const col = idx % cols;
        const xOff = (col - (cols - 1) / 2) * 22;
        const yOff = node.h / 2 + 22 + row * 22;
        positions[pid] = { x: c.x + xOff, y: c.y + yOff };
      });
    }
    return positions;
  }, [pids, procStates]);

  /* Drive the animated clock */
  useGSAP(
    () => {
      if (!active) return;
      const totalSimTime = active.system.total_time || 1;
      const obj = { t: 0 };
      gsap.to(obj, {
        t: totalSimTime,
        duration: TIMELINE_SECONDS,
        ease: "none",
        onUpdate: () => {
          setTNow(obj.t);
          setProgress(obj.t / totalSimTime);
        },
        onComplete: () => onComplete?.(),
      });
    },
    { scope: containerRef, dependencies: [active?.algorithm] },
  );

  if (!active) {
    return (
      <div className="flex-1 flex items-center justify-center label-mono">
        Run a simulation first.
      </div>
    );
  }

  return (
    <div ref={containerRef} className="flex-1 flex flex-col">
      {/* progress meter */}
      <div className="mx-auto w-full max-w-6xl px-6 mt-2 mb-3">
        <div className="h-px w-full bg-border relative overflow-hidden">
          <div
            className="absolute top-0 left-0 h-full bg-accent"
            style={{ width: `${progress * 100}%`, transition: "width 80ms linear" }}
          />
        </div>
      </div>

      {/* SVG container: force aspect ratio so the diagram never collapses
          below a readable size. When viewport is short, its parent
          scroll container takes over. */}
      <div className="flex items-start justify-center px-4">
        <svg
          viewBox={`0 0 ${VW} ${VH}`}
          className="w-full max-w-[1280px]"
          style={{ aspectRatio: `${VW} / ${VH}`, minHeight: 540 }}
          preserveAspectRatio="xMidYMid meet"
        >
          <defs>
            <marker id="arrow" markerWidth="10" markerHeight="10" refX="9" refY="5" orient="auto">
              <path d="M0,0 L10,5 L0,10 Z" fill="#7a7368" />
            </marker>
            <marker id="arrow-dim" markerWidth="10" markerHeight="10" refX="9" refY="5" orient="auto">
              <path d="M0,0 L10,5 L0,10 Z" fill="#4a4740" />
            </marker>
          </defs>

          {/* Swim-lane band labels */}
          <text x={32} y={42} fontFamily="ui-monospace,monospace" fontSize="10" fill="#7a7368" letterSpacing="0.22em">
            SCHEDULER PIPELINE
          </text>
          <text x={32} y={222} fontFamily="ui-monospace,monospace" fontSize="10" fill="#7a7368" letterSpacing="0.22em">
            7-STATE LIFECYCLE
          </text>

          {/* Horizontal arrows along the top swim-lane (pipeline flow) */}
          {Object.values(SCHEDULERS).slice(0, -1).map((n, i) => {
            const next = Object.values(SCHEDULERS)[i + 1];
            return (
              <line
                key={`pipe-${i}`}
                x1={n.x + n.w}
                y1={n.y + n.h / 2}
                x2={next.x}
                y2={next.y + next.h / 2}
                stroke="#3a3530"
                strokeWidth={1}
                markerEnd="url(#arrow-dim)"
              />
            );
          })}

          {/* Vertical dashed connectors scheduler ↓ state */}
          {VERT_CONNECTORS.map(([sch, st], i) => {
            const top = SCHEDULERS[sch];
            const bottom = STATES[st];
            const a = { x: top.x + top.w / 2, y: top.y + top.h };
            const b = { x: bottom.x + bottom.w / 2, y: bottom.y };
            return (
              <line
                key={`vc-${i}`}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke="#2e2a26"
                strokeDasharray="3 6"
                strokeWidth={1}
              />
            );
          })}

          {/* Lifecycle edges (curved paths with labels) */}
          {EDGES.map((e, i) => {
            const mid = edgeMid(e);
            return (
              <g key={`e-${i}`}>
                <path
                  d={edgePath(e)}
                  fill="none"
                  stroke="#3a3530"
                  strokeWidth={1}
                  markerEnd="url(#arrow)"
                />
                <text
                  x={mid.x}
                  y={mid.y}
                  textAnchor="middle"
                  fontSize="10"
                  fill="#8a8478"
                  fontFamily="ui-monospace,monospace"
                  letterSpacing="0.16em"
                >
                  {e.label}
                </text>
              </g>
            );
          })}

          {/* Scheduler boxes — top swim-lane */}
          {Object.entries(SCHEDULERS).map(([id, n]) => {
            const pulsing = pulseScheduler === id;
            return (
              <g key={`sch-${id}`}>
                <rect
                  x={n.x}
                  y={n.y}
                  width={n.w}
                  height={n.h}
                  fill={pulsing ? "rgba(255,179,71,0.10)" : "transparent"}
                  stroke={pulsing ? "#ffb347" : "#3a3530"}
                  strokeWidth={pulsing ? 1.5 : 1}
                  style={{ transition: "all 200ms ease" }}
                />
                <text
                  x={n.x + n.w / 2}
                  y={n.y + n.h / 2 - 4}
                  textAnchor="middle"
                  fontSize="15"
                  fontWeight={600}
                  fill={pulsing ? "#ffb347" : "#ebe9e3"}
                  fontFamily="ui-monospace,monospace"
                  letterSpacing="0.18em"
                  style={{ textTransform: "uppercase", transition: "fill 200ms ease" }}
                >
                  {n.label}
                </text>
                {n.sub && (
                  <text
                    x={n.x + n.w / 2}
                    y={n.y + n.h / 2 + 14}
                    textAnchor="middle"
                    fontSize="8"
                    fill={pulsing ? "#ffb347" : "#7a7368"}
                    fontFamily="ui-monospace,monospace"
                    letterSpacing="0.3em"
                    style={{ transition: "fill 200ms ease" }}
                  >
                    {n.sub}
                  </text>
                )}
              </g>
            );
          })}

          {/* State boxes — bottom lifecycle */}
          {(Object.entries(STATES) as [ProcessState, NodePos][]).map(([id, n]) => (
            <g key={`st-${id}`}>
              <rect
                x={n.x}
                y={n.y}
                width={n.w}
                height={n.h}
                fill="transparent"
                stroke={STATE_COLORS[id]}
                strokeWidth={1.4}
              />
              <text
                x={n.x + n.w / 2}
                y={n.y + n.h / 2 + 5}
                textAnchor="middle"
                fontSize="15"
                fontWeight={500}
                fill={STATE_COLORS[id]}
                fontFamily="ui-serif, Georgia, serif"
              >
                {STATE_LABEL[id]}
              </text>
            </g>
          ))}

          {/* Tokens — single top-level group, stable keys by pid.
              Positioned via transform so movement TRANSITIONS smoothly. */}
          <g style={{ pointerEvents: "none" }}>
            {pids.map((pid) => {
              const pos = tokenPositions[pid] ?? { x: -50, y: -50 };
              const state = procStates[pid];
              const isTerminated = state === "terminated";
              const isLimbo = state === "limbo";
              return (
                <g
                  key={pid}
                  style={{
                    transform: `translate(${pos.x}px, ${pos.y}px)`,
                    transition: "transform 520ms cubic-bezier(0.22, 0.61, 0.36, 1), opacity 320ms ease",
                    opacity: isTerminated ? 0.35 : isLimbo ? 0.45 : 1,
                  }}
                >
                  <circle
                    r={14}
                    fill={colorForPid(pid)}
                    stroke="#0a0a0c"
                    strokeWidth={2}
                    style={{ filter: `drop-shadow(0 0 12px ${colorForPid(pid)}aa)` }}
                  />
                  <text
                    textAnchor="middle"
                    dy={4}
                    fontSize="10"
                    fontWeight={700}
                    fontFamily="ui-monospace, monospace"
                    fill="#0a0a0c"
                  >
                    {pid}
                  </text>
                </g>
              );
            })}
          </g>
        </svg>
      </div>

      {/* legend */}
      <div className="mx-auto w-full max-w-6xl px-6 py-3 flex flex-wrap items-center justify-center gap-x-6 gap-y-1 label-mono">
        <span>Top · scheduler pipeline</span>
        <span className="opacity-30">·</span>
        <span>Bottom · 7-state lifecycle</span>
        <span className="opacity-30">·</span>
        <span>Dots · processes (color stamps)</span>
        <span className="opacity-30">·</span>
        <span className="text-accent">amber pulse · scheduler firing</span>
      </div>
    </div>
  );
}
