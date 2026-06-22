"use client";
/**
 * OutputsView — all textual data for the Deep-Dive mode.
 *
 * Six panels stagger-animate in:
 *   0. SYSTEM       — six big KPI cards
 *   1. PER-PROCESS  — table with AT · BT · CT · TAT · WT · RT
 *   2. ACTIVITY LOG — chronological event scroll
 *   3. I/O LOG      — io_request / io_complete events per PID
 *   4. SUSPENDED    — processes that were swapped out
 *   5. EXPORT       — download CSV / JSON report
 */
import { useEffect, useMemo, useRef } from "react";
import { motion, type Variants } from "motion/react";
import { Download } from "lucide-react";
import { useSim, activeResult, processSnapshot } from "@/lib/store";
import { colorForPid } from "@/lib/colors";

const EASE = [0.22, 1, 0.36, 1] as const;

const KPI_ORDER = [
  { key: "cpu_utilization",        label: "CPU UTIL",  fmt: (v: number) => `${(v * 100).toFixed(0)}%` },
  { key: "throughput",             label: "THROUGHPUT", fmt: (v: number) => v.toFixed(2) },
  { key: "context_switches",       label: "CTX-SW",    fmt: (v: number) => String(v) },
  { key: "average_waiting_time",   label: "AVG WT",    fmt: (v: number) => v.toFixed(1) },
  { key: "average_turnaround_time",label: "AVG TAT",   fmt: (v: number) => v.toFixed(1) },
  { key: "average_response_time",  label: "AVG RT",    fmt: (v: number) => v.toFixed(1) },
] as const;

const RELEVANT = new Set([
  "admit", "load_to_memory", "dispatch", "preempt", "quantum_expired",
  "io_request", "io_complete", "swap_out", "swap_in", "terminate",
]);

const EVENT_LABEL: Record<string, string> = {
  admit:           "admitted",
  load_to_memory:  "→ ready",
  dispatch:        "→ cpu",
  preempt:         "preempted",
  quantum_expired: "quantum out",
  io_request:      "→ i/o",
  io_complete:     "i/o done",
  swap_out:        "swapped out",
  swap_in:         "swapped in",
  terminate:       "terminated",
};

const EVENT_COLOR: Record<string, string> = {
  admit:           "#a1a1a3",
  load_to_memory:  "#c084fc",
  dispatch:        "#f97316",
  preempt:         "#ef4444",
  quantum_expired: "#fbbf24",
  io_request:      "#fcd34d",
  io_complete:     "#84cc16",
  swap_out:        "#f472b6",
  swap_in:         "#c084fc",
  terminate:       "#6e6e74",
};

const panelVariants: Variants = {
  hidden: { opacity: 0, y: 18 },
  show: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: 0.08 + i * 0.09, duration: 0.45, ease: EASE },
  }),
};

interface OutputsViewProps {
  runningPid: string | null;
  tNow: number;
}

export function OutputsView({ runningPid, tNow }: OutputsViewProps) {
  const result     = useSim((s) => s.result);
  const activeAlgo = useSim((s) => s.activeAlgorithm);
  const processes  = useSim((s) => s.processes);
  const active     = activeResult({ result, activeAlgorithm: activeAlgo });

  /* ── Derived event lists ─────────────────────────────────────────── */
  const events = useMemo(() => {
    if (!active) return [];
    return active.events
      .filter((e) => RELEVANT.has(e.type) && e.time <= tNow)
      .slice(-400);
  }, [active, tNow]);

  const ioEvents = useMemo(() => {
    if (!active) return [];
    return active.events
      .filter((e) => (e.type === "io_request" || e.type === "io_complete") && e.time <= tNow);
  }, [active, tNow]);

  const swapEvents = useMemo(() => {
    if (!active) return [];
    return active.events
      .filter((e) => (e.type === "swap_out" || e.type === "swap_in") && e.time <= tNow);
  }, [active, tNow]);

  /* ── Currently suspended processes ──────────────────────────────── */
  const suspendedNow = useMemo(() => {
    if (!active) return [];
    const snap = processSnapshot(active, tNow, processes);
    return snap.filter(
      (p) => p.state === "suspended_ready" || p.state === "suspended_waiting",
    );
  }, [active, tNow, processes]);

  /* ── Auto-scroll activity log ─────────────────────────────────────── */
  const logRef = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const el = logRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [events.length]);

  /* ── Export helpers ────────────────────────────────────────────────── */
  function downloadCSV() {
    if (!active) return;
    const cols = ["pid", "arrival_time", "burst_time", "completion_time",
                  "turnaround_time", "waiting_time", "response_time"];
    const header = cols.join(",");
    const rows = active.per_process.map((p) =>
      cols.map((c) => (p as any)[c] ?? "").join(","),
    );
    const sys = active.system;
    const summary = [
      "",
      "# System metrics",
      `total_time,${sys.total_time}`,
      `cpu_utilization,${(sys.cpu_utilization * 100).toFixed(2)}%`,
      `throughput,${sys.throughput.toFixed(4)}`,
      `context_switches,${sys.context_switches}`,
      `avg_waiting_time,${sys.average_waiting_time.toFixed(2)}`,
      `avg_turnaround_time,${sys.average_turnaround_time.toFixed(2)}`,
      `avg_response_time,${sys.average_response_time.toFixed(2)}`,
    ];
    const csv = [header, ...rows, ...summary].join("\n");
    triggerDownload(csv, `sim_${active.algorithm}_report.csv`, "text/csv");
  }

  function downloadJSON() {
    if (!active) return;
    const payload = {
      algorithm: active.algorithm,
      mode: active.mode,
      system: active.system,
      per_process: active.per_process,
      gantt: active.gantt,
    };
    triggerDownload(JSON.stringify(payload, null, 2),
      `sim_${active.algorithm}_report.json`, "application/json");
  }

  if (!active) {
    return (
      <div className="grid place-items-center h-full label-mono">
        run a simulation to see outputs.
      </div>
    );
  }

  const m      = active.system;
  const latest = events[events.length - 1];

  return (
    <div className="w-full px-6 md:px-12 py-6">
      <div className="max-w-[1400px] mx-auto flex flex-col gap-5">

        {/* ── Title ─────────────────────────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: EASE }}
          className="flex items-baseline gap-3"
        >
          <span className="h-px w-8 bg-accent" />
          <span className="label-mono-bright">Execution report</span>
          <h2 className="font-display text-2xl md:text-3xl tracking-tight">
            Execution summary.{" "}
            <span className="font-display-italic text-muted-foreground">
              {active.algorithm.replace("_", " ")} · {active.mode.replace("_", "-")}
            </span>
          </h2>
        </motion.div>

        {/* ── Panel 0 · SYSTEM KPIs ─────────────────────────────────── */}
        <motion.section
          custom={0}
          initial="hidden"
          animate="show"
          variants={panelVariants}
          className="hairline"
        >
          <div className="px-3 py-2 hairline-b flex items-baseline justify-between">
            <span className="label-mono-bright">SYSTEM METRICS</span>
            <span className="label-mono text-[10px] text-muted-foreground">
              total time {m.total_time}
            </span>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6">
            {KPI_ORDER.map((k) => {
              const raw = (m as any)[k.key] ?? 0;
              return (
                <div
                  key={k.key}
                  className="px-4 py-4 border-r border-b border-border last:border-r-0"
                >
                  <div className="label-mono text-[9px]">{k.label}</div>
                  <div className="label-num font-display text-2xl md:text-3xl leading-tight mt-1">
                    {k.fmt(raw)}
                  </div>
                </div>
              );
            })}
          </div>
        </motion.section>

        {/* ── Panel 1 · PER-PROCESS ────────────────────────────────── */}
        <motion.section
          custom={1}
          initial="hidden"
          animate="show"
          variants={panelVariants}
          className="hairline"
        >
          <div className="px-3 py-2 hairline-b flex items-baseline gap-3">
            <span className="label-mono-bright">PROCESS TABLE</span>
            <span className="label-mono text-[10px] text-muted-foreground">
              {active.per_process.length} pcb · running {runningPid ?? "—"}
            </span>
          </div>
          <table className="w-full text-sm label-num">
            <thead>
              <tr className="hairline-b">
                <th className="text-left py-2 px-4 label-mono text-[10px]">pid</th>
                <th className="text-right py-2 px-3 label-mono text-[10px]">arrival</th>
                <th className="text-right py-2 px-3 label-mono text-[10px]">burst</th>
                <th className="text-right py-2 px-3 label-mono text-[10px]">completion</th>
                <th className="text-right py-2 px-3 label-mono text-[10px]">turnaround</th>
                <th className="text-right py-2 px-3 label-mono text-[10px]">waiting</th>
                <th className="text-right py-2 px-4 label-mono text-[10px]">response</th>
              </tr>
            </thead>
            <tbody>
              {active.per_process.map((p) => {
                const live = runningPid === p.pid;
                return (
                  <tr
                    key={p.pid}
                    className="border-b border-border/60 last:border-b-0"
                    style={{ background: live ? `${colorForPid(p.pid)}14` : undefined }}
                  >
                    <td className="py-2 px-4">
                      <span
                        className="inline-flex items-center gap-2 font-semibold"
                        style={{ color: colorForPid(p.pid) }}
                      >
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{
                            background: colorForPid(p.pid),
                            boxShadow: live ? `0 0 8px ${colorForPid(p.pid)}` : "none",
                          }}
                        />
                        {p.pid}
                      </span>
                    </td>
                    <td className="text-right py-2 px-3">{p.arrival_time}</td>
                    <td className="text-right py-2 px-3">{p.burst_time}</td>
                    <td className="text-right py-2 px-3">{p.completion_time}</td>
                    <td className="text-right py-2 px-3 text-accent">{p.turnaround_time}</td>
                    <td className="text-right py-2 px-3">{p.waiting_time}</td>
                    <td className="text-right py-2 px-4">{p.response_time}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </motion.section>

        {/* ── Panel 2 · ACTIVITY LOG ───────────────────────────────── */}
        <motion.section
          custom={2}
          initial="hidden"
          animate="show"
          variants={panelVariants}
          className="hairline"
        >
          <div className="px-3 py-2 hairline-b flex items-baseline justify-between">
            <span className="label-mono-bright">EVENT CHRONICLE</span>
            <span className="label-mono text-[10px] text-muted-foreground">
              {events.length} events · t {tNow.toFixed(1)}
            </span>
          </div>
          <ol
            ref={logRef}
            className="px-4 py-2 grid grid-cols-1 md:grid-cols-2 gap-x-6"
          >
            {events.length === 0 ? (
              <li className="label-mono py-2 text-[10px] text-muted-foreground">waiting…</li>
            ) : (
              events.map((e, i) => {
                const isLatest =
                  latest != null &&
                  e.time === latest.time &&
                  e.type === latest.type &&
                  e.pid === latest.pid &&
                  tNow - e.time < 1.2;
                return (
                  <li
                    key={i}
                    className="grid grid-cols-[3rem_1fr_2.5rem] items-baseline gap-2 py-1 text-[11px]"
                    style={{
                      background:  isLatest ? `${EVENT_COLOR[e.type]}1f` : "transparent",
                      borderLeft:  isLatest ? `2px solid ${EVENT_COLOR[e.type]}` : "2px solid transparent",
                      paddingLeft: 6,
                    }}
                  >
                    <span className="label-num text-muted-foreground">t{String(e.time).padStart(2, "0")}</span>
                    <span
                      className="label-num uppercase truncate"
                      style={{ color: EVENT_COLOR[e.type], fontWeight: isLatest ? 700 : 400 }}
                    >
                      {EVENT_LABEL[e.type] ?? e.type}
                    </span>
                    {e.pid ? (
                      <span className="label-num text-right font-semibold" style={{ color: colorForPid(e.pid) }}>
                        {e.pid}
                      </span>
                    ) : <span />}
                  </li>
                );
              })
            )}
          </ol>
        </motion.section>

        {/* ── Panel 3 · I/O ACTIVITY ───────────────────────────────── */}
        <motion.section
          custom={3}
          initial="hidden"
          animate="show"
          variants={panelVariants}
          className="hairline"
        >
          <div className="px-3 py-2 hairline-b flex items-baseline gap-3">
            <span className="label-mono-bright">I/O INTERRUPTS</span>
            <span className="label-mono text-[10px] text-muted-foreground">
              {ioEvents.length} i/o events
            </span>
          </div>
          {ioEvents.length === 0 ? (
            <div className="px-4 py-4 label-mono text-[10px] text-muted-foreground">
              no i/o events recorded yet
            </div>
          ) : (
            <IOTimeline events={ioEvents} totalTime={m.total_time} tNow={tNow} />
          )}
        </motion.section>

        {/* ── Panel 4 · SUSPENDED TRACKER ─────────────────────────── */}
        <motion.section
          custom={4}
          initial="hidden"
          animate="show"
          variants={panelVariants}
          className="hairline"
        >
          <div className="px-3 py-2 hairline-b flex items-baseline gap-3">
            <span className="label-mono-bright">SUSPEND / SWAP</span>
            <span className="label-mono text-[10px] text-muted-foreground">
              {swapEvents.length} swap events · {suspendedNow.length} swapped out now
            </span>
          </div>
          {swapEvents.length === 0 ? (
            <div className="px-4 py-4 label-mono text-[10px] text-muted-foreground">
              no swap events — memory capacity not reached
            </div>
          ) : (
            <div className="px-4 py-3 flex flex-col gap-1">
              {/* Currently suspended */}
              {suspendedNow.length > 0 && (
                <div className="flex items-center gap-3 mb-2 flex-wrap">
                  <span className="label-mono text-[9px] text-muted-foreground">CURRENTLY OUT</span>
                  {suspendedNow.map((p) => (
                    <span
                      key={p.pid}
                      className="inline-flex items-center gap-1 hairline px-2 py-0.5 label-num text-[10px]"
                      style={{ color: colorForPid(p.pid), borderColor: `${colorForPid(p.pid)}44` }}
                    >
                      <span className="h-1.5 w-1.5 rounded-full" style={{ background: colorForPid(p.pid) }} />
                      {p.pid}
                      <span className="label-mono text-[8px] text-muted-foreground ml-0.5">
                        {p.state === "suspended_ready" ? "s-ready" : "s-wait"}
                      </span>
                    </span>
                  ))}
                </div>
              )}
              {/* Swap event log */}
              <ol className="grid grid-cols-1 md:grid-cols-2 gap-x-6">
                {swapEvents.map((e, i) => (
                  <li
                    key={i}
                    className="grid grid-cols-[3rem_1fr_2.5rem] items-baseline gap-2 py-0.5 text-[11px]"
                  >
                    <span className="label-num text-muted-foreground">t{String(e.time).padStart(2, "0")}</span>
                    <span
                      className="label-num uppercase"
                      style={{ color: e.type === "swap_out" ? "#f472b6" : "#c084fc" }}
                    >
                      {e.type === "swap_out" ? "SWAP OUT" : "SWAP IN"}
                    </span>
                    {e.pid ? (
                      <span className="label-num text-right font-semibold" style={{ color: colorForPid(e.pid) }}>
                        {e.pid}
                      </span>
                    ) : <span />}
                  </li>
                ))}
              </ol>
            </div>
          )}
        </motion.section>

        {/* ── Panel 5 · EXPORT ─────────────────────────────────────── */}
        <motion.section
          custom={5}
          initial="hidden"
          animate="show"
          variants={panelVariants}
          className="hairline"
        >
          <div className="px-3 py-2 hairline-b">
            <span className="label-mono-bright">EXPORT REPORT</span>
          </div>
          <div className="px-4 py-4 flex flex-wrap items-center gap-4">
            <p className="label-mono text-[10px] text-muted-foreground flex-1">
              Download the full statistics for{" "}
              <span className="text-foreground">{active.algorithm.replace("_", " ")}</span> in machine-readable form.
            </p>
            <button
              type="button"
              onClick={downloadCSV}
              className="inline-flex items-center gap-1.5 hairline px-4 py-2 hover:border-accent hover:text-accent transition-colors"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="label-mono text-[10px]">CSV</span>
            </button>
            <button
              type="button"
              onClick={downloadJSON}
              className="inline-flex items-center gap-1.5 hairline px-4 py-2 hover:border-accent hover:text-accent transition-colors"
              style={{ background: "rgba(249,115,22,0.05)" }}
            >
              <Download className="h-3.5 w-3.5" />
              <span className="label-mono text-[10px]">JSON</span>
            </button>
          </div>
        </motion.section>

      </div>
    </div>
  );
}

/* ── I/O Timeline SVG ────────────────────────────────────────────── */

function IOTimeline({
  events,
  totalTime,
  tNow,
}: {
  events: { time: number; type: string; pid?: string | null }[];
  totalTime: number;
  tNow: number;
}) {
  const pids = Array.from(new Set(events.map((e) => e.pid).filter(Boolean))) as string[];
  const ROW_H = 28;
  const LABEL_W = 48;
  const H_PAD = 12;
  const svgH = pids.length * ROW_H + H_PAD * 2;
  const maxT = Math.max(totalTime, 1);

  function tx(t: number, svgW: number) {
    return LABEL_W + ((t / maxT) * (svgW - LABEL_W - 8));
  }

  return (
    <div className="px-4 py-3 overflow-x-auto">
      <svg
        viewBox={`0 0 900 ${svgH}`}
        width="100%"
        style={{ maxHeight: 200, display: "block" }}
        preserveAspectRatio="none"
      >
        {pids.map((pid, row) => {
          const y = H_PAD + row * ROW_H + ROW_H / 2;
          const pidColor = colorForPid(pid);
          return (
            <g key={pid}>
              {/* Row label */}
              <text
                x={LABEL_W - 4}
                y={y + 4}
                textAnchor="end"
                fontSize={9}
                fontFamily="ui-monospace, monospace"
                fill={pidColor}
              >
                {pid}
              </text>
              {/* Baseline */}
              <line
                x1={LABEL_W}
                y1={y}
                x2={900 - 8}
                y2={y}
                stroke="#1d1d23"
                strokeWidth={1}
              />
              {/* Events */}
              {events
                .filter((e) => e.pid === pid)
                .map((e, i) => {
                  const cx = tx(e.time, 900);
                  const isReq = e.type === "io_request";
                  const fresh = tNow - e.time < 1.5 && e.time <= tNow;
                  return (
                    <g key={i}>
                      {isReq ? (
                        /* Down-arrow for io_request */
                        <polygon
                          points={`${cx},${y + 7} ${cx - 5},${y - 3} ${cx + 5},${y - 3}`}
                          fill={fresh ? "#fcd34d" : "#4a4a20"}
                        />
                      ) : (
                        /* Up-arrow for io_complete */
                        <polygon
                          points={`${cx},${y - 7} ${cx - 5},${y + 3} ${cx + 5},${y + 3}`}
                          fill={fresh ? "#84cc16" : "#1a3010"}
                        />
                      )}
                      <text
                        x={cx}
                        y={isReq ? y + 19 : y - 10}
                        textAnchor="middle"
                        fontSize={7}
                        fontFamily="ui-monospace, monospace"
                        fill={isReq ? "#fcd34d99" : "#84cc1699"}
                      >
                        {e.time}
                      </text>
                    </g>
                  );
                })}
            </g>
          );
        })}

        {/* tNow playhead */}
        {tNow > 0 && tNow <= maxT && (
          <line
            x1={tx(tNow, 900)}
            y1={H_PAD}
            x2={tx(tNow, 900)}
            y2={svgH - H_PAD}
            stroke="#f97316"
            strokeWidth={1}
            strokeDasharray="3 3"
            opacity={0.5}
          />
        )}
      </svg>
    </div>
  );
}

/* ── Utility ─────────────────────────────────────────────────────── */

function triggerDownload(content: string, filename: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement("a");
  a.href     = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
