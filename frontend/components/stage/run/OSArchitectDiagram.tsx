"use client";
/**
 * OSArchitectDiagram — block diagram of the OS process subsystem.
 *
 * 13 blocks total:
 *   8 state blocks : job · new · ready · cpu · term · wait · suspReady · suspWait
 *   5 sched nodes  : jobSched · lts · sts · ioMgr · mts
 *
 * Each scheduler/manager node sits physically ON the flow arrow between
 * two state blocks, making every path self-describing. Arrows are
 * rendered as 2 segments: state→node (labeled) + node→state (plain).
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { LayoutGroup } from "motion/react";
import { useSim, activeResult } from "@/lib/store";
import { useLayout, CANVAS, type BlockId } from "@/lib/layout-store";
import { derive, recentEventOfTypes } from "@/lib/derive";
import type { SchedulerEvent } from "@/lib/types";
import { QueueLane } from "./QueueLane";
import { CPUBlock } from "./CPUBlock";
import { SchedulerArrow } from "./SchedulerArrow";
import { EditableBlock } from "./EditableBlock";

interface Rect {
  left: number;
  top: number;
  right: number;
  bottom: number;
  cx: number;
  cy: number;
  width: number;
  height: number;
}

const ALL_BLOCK_IDS: BlockId[] = [
  "job", "new", "ready", "cpu", "term",
  "wait", "suspReady", "suspWait",
  "jobSched", "lts", "sts", "ioMgr", "mts",
];

export function OSArchitectDiagram() {
  const result = useSim((s) => s.result);
  const activeAlgo = useSim((s) => s.activeAlgorithm);
  const processes = useSim((s) => s.processes);
  const tNow = useSim((s) => s.currentTime);
  const memoryCapacity = useSim((s) => s.memoryCapacity);
  const timeQuantum = useSim((s) => s.timeQuantum);

  const layout = useLayout((s) => s.layout);
  const editMode = useLayout((s) => s.editMode);

  const active = activeResult({ result, activeAlgorithm: activeAlgo });

  const frame = useMemo(() => {
    if (!active) return null;
    return derive(active, processes, tNow);
  }, [active, processes, tNow]);

  const ioCountByPid = useMemo(() => {
    const m: Record<string, number> = {};
    for (const p of processes) m[p.pid] = p.io_requests?.length ?? 0;
    return m;
  }, [processes]);

  void memoryCapacity;
  const isMlq = active?.algorithm === "mlq";
  const isRR = active?.algorithm === "round_robin" || isMlq;
  const showPreempt = active?.mode === "preemptive";

  const dispatchStart = useMemo(() => {
    if (!frame?.cpuPid || !active) return undefined;
    for (let i = active.events.length - 1; i >= 0; i--) {
      const e = active.events[i];
      if (e.time > tNow) continue;
      if (e.type === "dispatch" && e.pid === frame.cpuPid) return e.time;
    }
    return undefined;
  }, [active, frame?.cpuPid, tNow]);

  const canvasRef = useRef<HTMLDivElement | null>(null);
  const anchorRefs = useRef<Record<BlockId, HTMLDivElement | null>>(
    Object.fromEntries(ALL_BLOCK_IDS.map((id) => [id, null])) as Record<BlockId, HTMLDivElement | null>,
  );

  const [rects, setRects] = useState<Partial<Record<BlockId, Rect>>>({});

  const measure = () => {
    const container = canvasRef.current;
    if (!container) return;
    const cBox = container.getBoundingClientRect();
    const next: Partial<Record<BlockId, Rect>> = {};
    (Object.keys(anchorRefs.current) as BlockId[]).forEach((k) => {
      const el = anchorRefs.current[k];
      if (!el) return;
      const r = el.getBoundingClientRect();
      next[k] = {
        left:   r.left - cBox.left,
        right:  r.right - cBox.left,
        top:    r.top - cBox.top,
        bottom: r.bottom - cBox.top,
        cx:     r.left - cBox.left + r.width / 2,
        cy:     r.top - cBox.top + r.height / 2,
        width:  r.width,
        height: r.height,
      };
    });
    setRects(next);
  };

  useLayoutEffect(() => {
    measure();
    if (!canvasRef.current) return;
    const ro = new ResizeObserver(() => measure());
    ro.observe(canvasRef.current);
    (Object.values(anchorRefs.current) as Array<HTMLDivElement | null>).forEach(
      (el) => el && ro.observe(el),
    );
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isMlq]);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { measure(); }, [layout]);

  useEffect(() => {
    measure();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    frame?.readyQueue.length,
    frame?.waitQueue.length,
    frame?.suspendedReady.length,
    frame?.suspendedWaiting.length,
    frame?.jobPool.length,
    frame?.newQueue.length,
    frame?.terminated.length,
  ]);

  if (!active || !frame) {
    return (
        <div className="hairline grid place-items-center label-mono p-12 w-full h-full">
          load a simulation to reveal the scheduler pipeline.
      </div>
    );
  }

  // ── Event detectors ────────────────────────────────────────────────
  const evLoad     = recentEventOfTypes(active.events, tNow, ["load_to_memory"]);
  const evDispatch = recentEventOfTypes(active.events, tNow, ["dispatch"]);
  const evTerm     = recentEventOfTypes(active.events, tNow, ["terminate"]);
  const evIoReq    = recentEventOfTypes(active.events, tNow, ["io_request"]);
  const evIoDone   = recentEventOfTypes(active.events, tNow, ["io_complete"]);
  const evSwapOut  = recentEventOfTypes(active.events, tNow, ["swap_out"]);
  const evSwapIn   = recentEventOfTypes(active.events, tNow, ["swap_in"]);
  const evPreempt  = recentEventOfTypes(active.events, tNow, ["preempt", "quantum_expired"]);
  const evAdmit    = recentEventOfTypes(active.events, tNow, ["admit"]);

  const burstByPid   = new Map(processes.map((p) => [p.pid, p.burst_time]));
  const cpuBurst     = frame.cpuPid ? burstByPid.get(frame.cpuPid) : undefined;
  const cpuRemaining =
    frame.cpuPid && cpuBurst != null
      ? Math.max(0, cpuBurst - (frame.cpuUsedByPid[frame.cpuPid] ?? 0))
      : undefined;

  // ── Arrow anchor helpers ───────────────────────────────────────────
  const rb = (k: BlockId) => rects[k] ?? null;
  const rightMid  = (k: BlockId) => { const b = rb(k); return b ? { x: b.right, y: b.cy }     : null; };
  const leftMid   = (k: BlockId) => { const b = rb(k); return b ? { x: b.left,  y: b.cy }     : null; };
  const topMid    = (k: BlockId) => { const b = rb(k); return b ? { x: b.cx,    y: b.top }    : null; };
  const bottomMid = (k: BlockId) => { const b = rb(k); return b ? { x: b.cx,    y: b.bottom } : null; };

  return (
    <LayoutGroup>
      <div className="w-full h-full overflow-auto">
        <div
          ref={canvasRef}
          className="relative mx-auto"
          style={{
            width: CANVAS.w,
            height: CANVAS.h,
            background: editMode
              ? "repeating-linear-gradient(0deg, transparent 0 19px, #1a1a1f 19px 20px), repeating-linear-gradient(90deg, transparent 0 19px, #1a1a1f 19px 20px)"
              : undefined,
          }}
        >
          {/* ── State blocks ──────────────────────────────────────── */}

          <EditableBlock id="job" anchorRef={(el) => (anchorRefs.current.job = el)}>
            <BlockShell zone="DISK" zoneTint="#a78bfa">
              <QueueLane title="Job pool" pids={frame.jobPool} accent="#a78bfa"
                cardSize="small" emptyHint="—" ioCountByPid={ioCountByPid} />
            </BlockShell>
          </EditableBlock>

          <EditableBlock id="new" anchorRef={(el) => (anchorRefs.current.new = el)}>
            <BlockShell zone="MAIN MEMORY" zoneTint="#38bdf8">
              <QueueLane title="New" pids={frame.newQueue} accent="#9ca3af"
                cardSize="small" emptyHint="—" ioCountByPid={ioCountByPid} />
            </BlockShell>
          </EditableBlock>

          <EditableBlock id="ready" anchorRef={(el) => (anchorRefs.current.ready = el)}>
            <BlockShell zone="MAIN MEMORY" zoneTint="#38bdf8">
              {isMlq ? (
                <MLQLanes pids={frame.readyQueue}
                  cpuUsedByPid={frame.cpuUsedByPid}
                  ioCountByPid={ioCountByPid} />
              ) : (
                <QueueLane title="Ready queue" pids={frame.readyQueue} accent="#38bdf8"
                  cardSize="default" emptyHint="empty"
                  showPriority={active.algorithm === "priority"}
                  cpuUsedByPid={frame.cpuUsedByPid}
                  ioCountByPid={ioCountByPid} />
              )}
            </BlockShell>
          </EditableBlock>

          <EditableBlock id="cpu" anchorRef={(el) => (anchorRefs.current.cpu = el)}>
            <BlockShell zone="EXEC" zoneTint="#f97316">
              <CPUBlock
                runningPid={frame.cpuPid}
                burst={cpuBurst}
                remaining={cpuRemaining}
                algorithm={active.algorithm}
                mode={active.mode}
                contextSwitches={frame.contextSwitches}
                dispatchStart={dispatchStart}
                quantumTotal={isRR ? timeQuantum : undefined}
                tNow={tNow}
              />
            </BlockShell>
          </EditableBlock>

          <EditableBlock id="term" anchorRef={(el) => (anchorRefs.current.term = el)}>
            <BlockShell zone="EXIT" zoneTint="#6e6e74">
              <QueueLane title="Terminated" pids={frame.terminated} accent="#6e6e74"
                cardSize="small" emptyHint="—" ioCountByPid={ioCountByPid} />
            </BlockShell>
          </EditableBlock>

          <EditableBlock id="wait" anchorRef={(el) => (anchorRefs.current.wait = el)}>
            <BlockShell zone="I/O DEVICE" zoneTint="#fcd34d">
              <QueueLane title="Waiting · I/O" pids={frame.waitQueue} accent="#fcd34d"
                cardSize="small" emptyHint="—" ioCountByPid={ioCountByPid} />
            </BlockShell>
          </EditableBlock>

          <EditableBlock id="suspReady" anchorRef={(el) => (anchorRefs.current.suspReady = el)}>
            <BlockShell zone="DISK · SWAP" zoneTint="#a78bfa">
              <QueueLane title="Suspended ready" pids={frame.suspendedReady} accent="#a78bfa"
                cardSize="small" emptyHint="—" ioCountByPid={ioCountByPid} />
            </BlockShell>
          </EditableBlock>

          <EditableBlock id="suspWait" anchorRef={(el) => (anchorRefs.current.suspWait = el)}>
            <BlockShell zone="DISK · SWAP" zoneTint="#a78bfa">
              <QueueLane title="Suspended wait" pids={frame.suspendedWaiting} accent="#f472b6"
                cardSize="small" emptyHint="—" ioCountByPid={ioCountByPid} />
            </BlockShell>
          </EditableBlock>

          {/* ── Scheduler / manager nodes ─────────────────────────── */}

          <EditableBlock id="jobSched" anchorRef={(el) => (anchorRefs.current.jobSched = el)}>
            <SchedulerBox abbr="JOB" name={"Job\nScheduler"} accent="#a78bfa" recent={evAdmit} />
          </EditableBlock>

          <EditableBlock id="lts" anchorRef={(el) => (anchorRefs.current.lts = el)}>
            <SchedulerBox abbr="LTS" name={"Long-Term\nScheduler"} accent="#38bdf8" recent={evLoad} />
          </EditableBlock>

          <EditableBlock id="sts" anchorRef={(el) => (anchorRefs.current.sts = el)}>
            <SchedulerBox abbr="STS" name={"Short-Term\nScheduler"} accent="#f97316" recent={evDispatch} />
          </EditableBlock>

          <EditableBlock id="ioMgr" anchorRef={(el) => (anchorRefs.current.ioMgr = el)}>
            <SchedulerBox abbr="I/O" name={"I/O\nManager"} accent="#fcd34d" recent={evIoReq ?? evIoDone} />
          </EditableBlock>

          <EditableBlock id="mts" anchorRef={(el) => (anchorRefs.current.mts = el)}>
            {/* Dim / mark inactive when memory capacity is 0 (MTS disabled) */}
            <div
              style={{
                opacity: memoryCapacity > 0 ? 1 : 0.34,
                filter: memoryCapacity > 0 ? undefined : "grayscale(30%)",
              }}
            >
              <SchedulerBox
                abbr="MTS"
                name={"Medium-Term\nScheduler"}
                accent="#f472b6"
                recent={memoryCapacity > 0 ? (evSwapOut ?? evSwapIn) : null}
              />
            </div>
          </EditableBlock>

          {/* ── SVG arrow overlay ─────────────────────────────────── */}
          <svg
            className="absolute inset-0 pointer-events-none"
            width={CANVAS.w}
            height={CANVAS.h}
            viewBox={`0 0 ${CANVAS.w} ${CANVAS.h}`}
          >
            <defs>
              {/* Glow filter for active arrows */}
              <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="2.5" result="coloredBlur" />
                <feMerge><feMergeNode in="coloredBlur" /><feMergeNode in="SourceGraphic" /></feMerge>
              </filter>
            </defs>

            {/* ── Zone backgrounds ─────────────────────────────────── */}
            {/* Zone 1: Primary Memory (main pipeline) */}
            <rect x={8} y={18} width={CANVAS.w - 16} height={215}
              fill="rgba(56,189,248,0.018)" rx={4} />
            <line x1={8} y1={18} x2={CANVAS.w - 8} y2={18}
              stroke="#38bdf820" strokeWidth={1} />
            <text x={14} y={14} fontFamily="ui-monospace,monospace" fontSize={9}
              fill="#38bdf855" letterSpacing="0.22em">PRIMARY MEMORY  ·  SCHEDULER PIPELINE</text>

            {/* Zone 2: I/O path */}
            <rect x={8} y={243} width={CANVAS.w - 16} height={215}
              fill="rgba(252,211,77,0.012)" rx={4} />
            <line x1={8} y1={243} x2={CANVAS.w - 8} y2={243}
              stroke="#fcd34d18" strokeWidth={1} />
            <text x={14} y={239} fontFamily="ui-monospace,monospace" fontSize={9}
              fill="#fcd34d55" letterSpacing="0.22em">I/O PATH</text>

            {/* Zone 3: Suspended (secondary storage) */}
            <rect x={8} y={468} width={CANVAS.w - 16} height={200}
              fill="rgba(167,139,250,0.018)" rx={4} />
            <line x1={8} y1={468} x2={CANVAS.w - 8} y2={468}
              stroke="#a78bfa20" strokeWidth={1} />
            <text x={14} y={464} fontFamily="ui-monospace,monospace" fontSize={9}
              fill="#a78bfa55" letterSpacing="0.22em">SUSPENDED  ·  SECONDARY STORAGE</text>

            {/* ADMIT: Job → JobSched → New */}
            {rightMid("job") && leftMid("jobSched") && (
              <SchedulerArrow from={rightMid("job")!} to={leftMid("jobSched")!}
                baseLabel="ADMIT" verb="ADMIT" recent={evAdmit} accent="#a78bfa" />
            )}
            {rightMid("jobSched") && leftMid("new") && (
              <SchedulerArrow from={rightMid("jobSched")!} to={leftMid("new")!}
                baseLabel="" recent={evAdmit} accent="#a78bfa" showNode={false} />
            )}

            {/* LOAD: New → LTS → Ready */}
            {rightMid("new") && leftMid("lts") && (
              <SchedulerArrow from={rightMid("new")!} to={leftMid("lts")!}
                baseLabel="LONG-TERM" verb="LOAD" recent={evLoad} accent="#38bdf8" />
            )}
            {rightMid("lts") && leftMid("ready") && (
              <SchedulerArrow from={rightMid("lts")!} to={leftMid("ready")!}
                baseLabel="" recent={evLoad} accent="#38bdf8" showNode={false} />
            )}

            {/* DISPATCH: Ready → STS → CPU */}
            {rightMid("ready") && leftMid("sts") && (
              <SchedulerArrow from={rightMid("ready")!} to={leftMid("sts")!}
                baseLabel="DISPATCH" verb="DISPATCH" recent={evDispatch} accent="#f97316" />
            )}
            {rightMid("sts") && leftMid("cpu") && (
              <SchedulerArrow from={rightMid("sts")!} to={leftMid("cpu")!}
                baseLabel="" recent={evDispatch} accent="#f97316" showNode={false} />
            )}

            {/* TERMINATE: CPU → Term (direct) */}
            {rightMid("cpu") && leftMid("term") && (
              <SchedulerArrow from={rightMid("cpu")!} to={leftMid("term")!}
                baseLabel="COMPLETION" verb="TERMINATE" recent={evTerm} accent="#84cc16" />
            )}

            {/* PREEMPT: CPU top → Ready top (curved) — any preemptive mode */}
            {showPreempt && rects.cpu && rects.ready && (
              <SchedulerArrow
                from={{ x: rects.cpu.cx, y: rects.cpu.top }}
                to={{ x: rects.ready.cx, y: rects.ready.top }}
                baseLabel={isRR ? "QUANTUM / PREEMPT" : "PREEMPT"}
                verb="PREEMPT"
                recent={evPreempt} accent="#ef4444" dashed curve={-44} />
            )}

            {/* I/O REQUEST: CPU bottom → IoMgr → Wait */}
            {rects.cpu && topMid("ioMgr") && (
              <SchedulerArrow
                from={{ x: rects.cpu.cx - 18, y: rects.cpu.bottom }}
                to={topMid("ioMgr")!}
                baseLabel="I/O REQ" verb="I/O" recent={evIoReq} accent="#fcd34d" />
            )}
            {bottomMid("ioMgr") && topMid("wait") && (
              <SchedulerArrow from={bottomMid("ioMgr")!} to={topMid("wait")!}
                baseLabel="" recent={evIoReq} accent="#fcd34d" showNode={false} />
            )}

            {/* I/O COMPLETE: Wait left → Ready bottom (direct curved) */}
            {leftMid("wait") && rects.ready && (
              <SchedulerArrow
                from={leftMid("wait")!}
                to={{ x: rects.ready.cx, y: rects.ready.bottom }}
                baseLabel="I/O DONE" verb="I/O DONE"
                recent={evIoDone} accent="#84cc16" dashed curve={36} />
            )}

            {/* SWAP OUT: Ready bottom → MTS → Susp Ready */}
            {rects.ready && topMid("mts") && (
              <SchedulerArrow
                from={{ x: rects.ready.cx - 22, y: rects.ready.bottom }}
                to={topMid("mts")!}
                baseLabel="SWAP OUT" verb="SWAP OUT"
                recent={evSwapOut} accent="#f472b6" dashed />
            )}
            {leftMid("mts") && topMid("suspReady") && (
              <SchedulerArrow from={leftMid("mts")!} to={topMid("suspReady")!}
                baseLabel="" recent={evSwapOut} accent="#f472b6" dashed showNode={false} />
            )}

            {/* SWAP IN: Susp Ready → MTS → Ready */}
            {rects.suspReady && rightMid("mts") && (
              <SchedulerArrow
                from={{ x: rects.suspReady.cx + 22, y: rects.suspReady.top }}
                to={rightMid("mts")!}
                baseLabel="SWAP IN" verb="SWAP IN"
                recent={evSwapIn} accent="#c084fc" dashed />
            )}
            {topMid("mts") && rects.ready && (
              <SchedulerArrow
                from={topMid("mts")!}
                to={{ x: rects.ready.cx + 22, y: rects.ready.bottom }}
                baseLabel="" recent={evSwapIn} accent="#c084fc" dashed showNode={false} />
            )}

            {/* SUSPEND: Wait left → MTS → Susp Wait */}
            {rects.wait && rightMid("mts") && (
              <SchedulerArrow
                from={{ x: rects.wait.left, y: rects.wait.cy + 20 }}
                to={rightMid("mts")!}
                baseLabel="SUSPEND" verb="SUSPEND"
                recent={evSwapOut} accent="#f472b6" dashed />
            )}
            {bottomMid("mts") && topMid("suspWait") && (
              <SchedulerArrow from={bottomMid("mts")!} to={topMid("suspWait")!}
                baseLabel="" recent={evSwapOut} accent="#f472b6" dashed showNode={false} />
            )}

            {/* RESUME: Susp Wait top → Wait bottom (direct arc — MTS handles) */}
            {rects.suspWait && rects.wait && (
              <SchedulerArrow
                from={{ x: rects.suspWait.cx - 24, y: rects.suspWait.top }}
                to={{ x: rects.wait.cx - 24, y: rects.wait.bottom }}
                baseLabel="RESUME" verb="RESUME"
                recent={evSwapIn} accent="#c084fc" dashed curve={-38} />
            )}

            {/* SUSP I/O DONE: Susp Wait → Susp Ready (I/O completes while suspended) */}
            {leftMid("suspWait") && rightMid("suspReady") && (
              <SchedulerArrow
                from={leftMid("suspWait")!}
                to={rightMid("suspReady")!}
                baseLabel="I/O·SUSP" verb="WAKEUP"
                recent={evIoDone} accent="#84cc16" dashed />
            )}
          </svg>
        </div>
      </div>
    </LayoutGroup>
  );
}

/* ─────────────────────────────────────────────────────────────────── */

function BlockShell({
  zone,
  zoneTint,
  children,
}: {
  zone: string;
  zoneTint: string;
  children: React.ReactNode;
}) {
  return (
    <div className="w-full h-full flex flex-col gap-0">
      {/* Zone badge */}
      <div
        className="flex items-center gap-1.5 shrink-0 px-2 py-0.5"
        style={{
          background: `${zoneTint}12`,
          borderLeft: `2px solid ${zoneTint}`,
          borderBottom: `1px solid ${zoneTint}22`,
        }}
      >
        <span
          className="label-mono text-[9px] uppercase tracking-widest font-semibold"
          style={{ color: zoneTint }}
        >
          {zone}
        </span>
      </div>
      {/* Content area */}
      <div
        className="px-2 py-2 flex-1 min-h-0 overflow-hidden"
        style={{
          background: "rgba(8,8,10,0.7)",
          border: `1px solid ${zoneTint}28`,
          borderTop: "none",
        }}
      >
        {children}
      </div>
    </div>
  );
}

/* Scheduler / manager node — renders inside EditableBlock */
function SchedulerBox({
  abbr,
  name,
  accent,
  recent,
}: {
  abbr: string;
  name: string;
  accent: string;
  recent: SchedulerEvent | null | undefined;
}) {
  const key = recent ? `${recent.time}-${recent.type}` : "";
  const [lit, setLit] = useState(false);

  useEffect(() => {
    if (!recent) return;
    setLit(true);
    const id = setTimeout(() => setLit(false), 1200);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return (
    <div
      className="relative w-full h-full flex flex-col items-center justify-center"
      style={{
        background: lit
          ? `radial-gradient(circle at 50% 50%, ${accent}22 0%, rgba(6,6,8,0.96) 70%)`
          : "rgba(6,6,8,0.96)",
        border: `1px ${lit ? "solid" : "dashed"} ${lit ? accent : "#2e2e3a"}`,
        boxShadow: lit ? `0 0 18px ${accent}55, inset 0 0 10px ${accent}22` : "none",
        transition: "background 300ms, border-color 300ms, box-shadow 300ms",
      }}
    >
      {/* Pulsing corner dots when active */}
      {lit && (
        <>
          <span className="absolute top-1 left-1 h-1 w-1 rounded-full" style={{ background: accent, opacity: 0.8 }} />
          <span className="absolute top-1 right-1 h-1 w-1 rounded-full" style={{ background: accent, opacity: 0.8 }} />
          <span className="absolute bottom-1 left-1 h-1 w-1 rounded-full" style={{ background: accent, opacity: 0.8 }} />
          <span className="absolute bottom-1 right-1 h-1 w-1 rounded-full" style={{ background: accent, opacity: 0.8 }} />
        </>
      )}
      <span
        style={{
          fontFamily: "ui-monospace, 'Cascadia Code', monospace",
          fontWeight: 900,
          fontSize: 14,
          letterSpacing: 1.5,
          color: lit ? accent : "#4a4a58",
          lineHeight: 1,
          transition: "color 300ms",
          textShadow: lit ? `0 0 8px ${accent}88` : "none",
        }}
      >
        {abbr}
      </span>
      <span
        style={{
          fontSize: 7,
          textAlign: "center",
          color: lit ? "#9a9aa2" : "#303038",
          whiteSpace: "pre",
          marginTop: 5,
          lineHeight: 1.4,
          fontFamily: "ui-monospace, monospace",
          letterSpacing: 0.4,
          transition: "color 300ms",
        }}
      >
        {name}
      </span>
    </div>
  );
}

function MLQLanes({
  pids,
  cpuUsedByPid,
  ioCountByPid,
}: {
  pids: string[];
  cpuUsedByPid: Record<string, number>;
  ioCountByPid: Record<string, number>;
}) {
  const processes = useSim((s) => s.processes);
  const queueOf = new Map(processes.map((p) => [p.pid, p.queue_number ?? 0]));

  const lanes: Record<number, string[]> = { 0: [], 1: [], 2: [] };
  for (const pid of pids) {
    const q = queueOf.get(pid) ?? 2;
    const lane = q <= 0 ? 0 : q >= 2 ? 2 : 1;
    lanes[lane].push(pid);
  }

  const META = [
    { i: 0, name: "Q0 · System",      color: "#ef4444" },
    { i: 1, name: "Q1 · Interactive", color: "#38bdf8" },
    { i: 2, name: "Q2 · Batch",       color: "#84cc16" },
  ];

  return (
    <div className="flex flex-col gap-1">
      {META.map((m) => (
        <QueueLane
          key={m.i}
          title={m.name}
          pids={lanes[m.i]}
          accent={m.color}
          cardSize="small"
          emptyHint="—"
          showCount
          showQueue
          cpuUsedByPid={cpuUsedByPid}
          ioCountByPid={ioCountByPid}
        />
      ))}
    </div>
  );
}
