"use client";
/**
 * SimulationPage — story-driven single-screen layout.
 *
 *   ┌── StageHeader ─────────────────────────────────────────────┐
 *   ├── TweakBar (algo / mode / quantum / memcap / layout / re-run) ┤
 *   ├── Main viewport (AnimatePresence — main ⇄ outputs) ────────┤
 *   │                                                             │
 *   │   MAIN scene:                                               │
 *   │     ┌─ OSArchitectDiagram ────────────────────────────┐    │
 *   │     │             (full width, flex-1)                │    │
 *   │     └─────────────────────────────────────────────────┘    │
 *   │     ┌─ Animated GanttStrip ─────────────────────────────┐  │
 *   │     │              (h ≈ 160 px)                        │  │
 *   │     └──────────────────────────────────────────────────┘  │
 *   │                  [ VIEW OUTPUTS → ]                        │
 *   │                                                             │
 *   │   OUTPUTS scene (slides in from the right):                │
 *   │     [← back]                                                │
 *   │     SYSTEM (6 big KPI cards)                                │
 *   │     PER-PROCESS (full table)                                │
 *   │     ACTIVITY LOG (stagger fade-in, scroll)                  │
 *   │                                                             │
 *   ├── PlaybackDock (sticky) ──────────────────────────────────┘
 *
 * Compare-mode is unchanged (race-of-Gantts + table + charts).
 */
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowDown, RefreshCw, Loader2 } from "lucide-react";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSim } from "@/lib/store";
import { useStage } from "@/lib/stage-store";
import { useLayout, CANVAS } from "@/lib/layout-store";
import { simulate } from "@/lib/api";
import { ALGORITHMS } from "@/lib/types";

import { StageHeader } from "./StageHeader";
import { OSArchitectDiagram } from "./run/OSArchitectDiagram";
import { GanttStrip } from "./run/GanttStrip";
import { PlaybackDock } from "./run/PlaybackDock";
import { OutputsView } from "./run/OutputsView";
import { SchedulerActivityPanel } from "./run/SchedulerActivityPanel";

import { CompareTable } from "@/components/CompareTable";
import { CompareCharts } from "@/components/CompareCharts";
import { colorForPid } from "@/lib/colors";

export function SimulationPage() {
  const viewMode = useSim((s) => s.viewMode);
  const algorithms = useSim((s) => s.algorithms);
  const result = useSim((s) => s.result);
  const goToInput = useStage((s) => s.goToInput);

  const setPlaying = useSim((s) => s.setPlaying);
  const setCurrentTime = useSim((s) => s.setCurrentTime);
  const resultKey = result?.results.map((r) => r.algorithm).join(",") ?? "";
  useEffect(() => {
    if (!result) return;
    setCurrentTime(0);
    setPlaying(true);
  }, [resultKey, result, setPlaying, setCurrentTime]);

  const subtitle =
    viewMode === "deep_dive"
      ? `deep-dive replay · ${algorithms[0]?.replace("_", " ") ?? "—"}`
      : `compare mode · ${algorithms.length} algorithms`;

  const serial =
    viewMode === "deep_dive"
      ? `CH 02 · REPLAY · ${algorithms[0]?.toUpperCase().replace("_", " ") ?? ""}`
      : `CH 02 · COMPARISON · ${algorithms.length} ALGOS`;

  return (
    <section className="h-screen w-screen flex flex-col overflow-hidden">
      <StageHeader
        serial={serial}
        subtitle={subtitle}
        rightSlot={
          <Button
            variant="ghost"
            size="sm"
            onClick={goToInput}
            className="text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="label-mono">input lab</span>
          </Button>
        }
      />
      <main className="flex-1 min-h-0 overflow-hidden relative">
        {viewMode === "deep_dive" ? <DeepDiveBody /> : <CompareBody />}
      </main>

      <PlaybackDock />
    </section>
  );
}

/* ── Deep-Dive body — long scrollable page ─────────────────────── */

function DeepDiveBody() {
  const result     = useSim((s) => s.result);
  const activeAlgo = useSim((s) => s.activeAlgorithm);
  const tNow       = useSim((s) => s.currentTime);
  const active     = result?.results.find((r) => r.algorithm === activeAlgo) ?? null;

  const outputsRef = useRef<HTMLDivElement>(null);

  let runningPid: string | null = null;
  if (active) {
    for (const slice of active.gantt) {
      if (slice.start <= tNow && tNow < slice.end) {
        runningPid = slice.pid;
        break;
      }
    }
  }

  return (
    <div className="h-full overflow-y-auto">

      {/* ─── Band 1: Architect Diagram ──────────────────────────── */}
      <section className="hairline-b">
        <div className="px-4 pt-3 pb-2 hairline-b flex items-baseline gap-3">
          <span className="h-px w-6 bg-accent shrink-0" />
          <span className="label-mono-bright">pipeline</span>
          <span className="label-mono text-[9px] text-muted-foreground">
            live flow · all 7 states · 4 schedulers
          </span>
        </div>
        {/* Canvas is CANVAS.w × CANVAS.h — give the section exactly that
            height so the content fills it without any internal scrollbar. */}
        <div style={{ height: CANVAS.h }}>
          <OSArchitectDiagram />
        </div>
      </section>

      {/* ─── Band 2: Gantt ─────────────────────────────────────── */}
      <section className="hairline-b px-4 py-5">
        <div className="flex items-baseline gap-3 mb-4">
          <span className="h-px w-6 bg-accent shrink-0" />
          <span className="label-mono-bright">cpu timeline</span>
          <span className="label-mono text-[9px] text-muted-foreground">gantt · live replay</span>
        </div>
        <GanttStrip />
      </section>

      {/* ─── Band 3: Scheduler Activity ────────────────────────── */}
      <section className="hairline-b">
        <div className="px-4 pt-3 pb-2 flex items-baseline gap-3">
          <span className="h-px w-6 bg-accent shrink-0" />
          <span className="label-mono-bright">scheduler log</span>
          <span className="label-mono text-[9px] text-muted-foreground">
            dispatch, preemption, I/O, and swap events
          </span>
        </div>
        <SchedulerActivityPanel />
      </section>

      {/* ─── Scroll-to-outputs CTA ─────────────────────────────── */}
      <div className="flex justify-center py-6 hairline-b">
        <button
          type="button"
          onClick={() => outputsRef.current?.scrollIntoView({ behavior: "smooth" })}
          className="group inline-flex items-center gap-2 hairline px-6 py-2 hover:border-accent hover:text-accent transition-colors"
          style={{ background: "rgba(249,115,22,0.06)" }}
        >
          <span className="label-mono-bright text-[10px]">VIEW REPORT</span>
          <ArrowDown className="h-3.5 w-3.5 transition-transform group-hover:translate-y-0.5" />
        </button>
      </div>

      {/* ─── Band 4: Outputs ────────────────────────────────────── */}
      <div ref={outputsRef}>
        <OutputsView runningPid={runningPid} tNow={tNow} />
      </div>

    </div>
  );
}

/* ── Compare body — race-of-Gantts (scrollable) ────────────────── */

function CompareBody() {
  const result = useSim((s) => s.result);
  if (!result) return null;

  return (
    <div className="h-full overflow-y-auto">
      <section className="hairline-b px-6 md:px-12 py-6">
        <div className="flex items-center gap-3 mb-3">
          <span className="h-px w-8 bg-accent" />
          <span className="label-mono-bright">Race</span>
        </div>
        <h2 className="font-display text-3xl md:text-4xl tracking-tight">
          Same workload.{" "}
          <span className="font-display-italic text-muted-foreground">
            {result.results.length} algorithms.
          </span>
        </h2>
      </section>

      <div className="px-6 md:px-12 py-6 flex flex-col gap-6">
        {result.results.map((r, i) => (
          <div
            key={r.algorithm}
            className="hairline-b pb-5 last:hairline-b-0 last:pb-0"
          >
            <div className="flex items-baseline gap-4 mb-3">
              <span className="font-display text-2xl text-accent leading-none">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className="font-display text-xl capitalize">
                {r.algorithm.replace("_", " ")}
              </span>
              <span className="label-mono">{r.mode.replace("_", "-")}</span>
            </div>
            <GanttStrip algorithmKey={r.algorithm} compact />
          </div>
        ))}
      </div>

      <section className="hairline-t px-6 md:px-12 py-8 flex flex-col gap-10">
        <div className="flex items-center justify-between">
          <CompareTable />
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => downloadCompareCSV(result)}
              className="inline-flex items-center gap-2 hairline px-3 py-1"
            >
              <Download className="h-4 w-4" />
              <span className="label-mono text-[10px]">Export CSV</span>
            </button>
            <button
              type="button"
              onClick={() => downloadCompareJSON(result)}
              className="inline-flex items-center gap-2 hairline px-3 py-1"
            >
              <Download className="h-4 w-4" />
              <span className="label-mono text-[10px]">Export JSON</span>
            </button>
          </div>
        </div>
        <CompareCharts />
        <AlgorithmRanking />
        <IOTimeline />
      </section>
    </div>
  );
}

function triggerDownload(content: string, filename: string, mime = "application/json") {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function downloadCompareJSON(result: any) {
  if (!result) return;
  triggerDownload(JSON.stringify(result, null, 2), `compare_report.json`, "application/json");
}

function downloadCompareCSV(result: any) {
  if (!result) return;
  const cols = ["algorithm", "pid", "arrival_time", "burst_time", "completion_time", "turnaround_time", "waiting_time", "response_time"];
  const header = cols.join(",");
  const rows: string[] = [];
  for (const r of result.results) {
    for (const p of r.per_process) {
      const row = [r.algorithm, p.pid, p.arrival_time, p.burst_time, p.completion_time, p.turnaround_time, p.waiting_time, p.response_time].join(",");
      rows.push(row);
    }
    // Add a blank line and system summary per algorithm
    rows.push("");
    rows.push(`# System metrics for ${r.algorithm}`);
    const sys = r.system;
    rows.push(["metric","value"].join(","));
    rows.push(["total_time", sys.total_time].join(","));
    rows.push(["cpu_utilization", (sys.cpu_utilization * 100).toFixed(2) + "%"].join(","));
    rows.push(["throughput", sys.throughput].join(","));
    rows.push(["context_switches", sys.context_switches].join(","));
    rows.push(["avg_waiting_time", sys.average_waiting_time].join(","));
    rows.push(["avg_turnaround_time", sys.average_turnaround_time].join(","));
    rows.push(["avg_response_time", sys.average_response_time].join(","));
    rows.push("");
  }
  const csv = [header, ...rows].join("\n");
  triggerDownload(csv, `compare_report.csv`, "text/csv");
}

/* TweakBar removed — inline tweak UI eliminated per request. */

/* ── Algorithm Ranking (Compare mode — Output #13) ──────────────── */

const RANK_METRICS = [
  { key: "average_waiting_time"    as const, label: "Avg WT",  lowerBetter: true },
  { key: "average_turnaround_time" as const, label: "Avg TAT", lowerBetter: true },
  { key: "average_response_time"   as const, label: "Avg RT",  lowerBetter: true },
  { key: "context_switches"        as const, label: "CS",      lowerBetter: true },
  { key: "cpu_utilization"         as const, label: "CPU%",    lowerBetter: false },
  { key: "throughput"              as const, label: "Thr",     lowerBetter: false },
];

function AlgorithmRanking() {
  const result = useSim((s) => s.result);
  if (!result || result.results.length < 2) return null;

  // For each metric, rank all algorithms 1…N (1 = best).
  const ranked = result.results.map((r) => {
    let score = 0;
    const perMetric: Record<string, number> = {};
    for (const m of RANK_METRICS) {
      const sorted = [...result.results].sort((a, b) => {
        const av = a.system[m.key] as number;
        const bv = b.system[m.key] as number;
        return m.lowerBetter ? av - bv : bv - av;
      });
      const rank = sorted.findIndex((x) => x.algorithm === r.algorithm) + 1;
      perMetric[m.key] = rank;
      score += rank;
    }
    return { algorithm: r.algorithm, score, perMetric };
  });
  ranked.sort((a, b) => a.score - b.score);

  return (
    <div>
      <div className="flex items-baseline gap-3 mb-4">
        <span className="h-px w-6 bg-accent" />
        <span className="label-mono-bright">Algorithm Ranking</span>
        <span className="label-mono text-[10px] text-muted-foreground">
          overall score = sum of per-metric ranks (lower = better)
        </span>
      </div>
      <div className="overflow-x-auto hairline">
        <table className="w-full text-sm label-num">
          <thead>
            <tr className="hairline-b">
              <th className="text-left py-2 px-4 label-mono text-[10px]">#</th>
              <th className="text-left py-2 px-3 label-mono text-[10px]">algorithm</th>
              {RANK_METRICS.map((m) => (
                <th key={m.key} className="text-right py-2 px-3 label-mono text-[10px]">
                  {m.label}
                </th>
              ))}
              <th className="text-right py-2 px-4 label-mono text-[10px]">score</th>
            </tr>
          </thead>
          <tbody>
            {ranked.map((r, i) => (
              <tr
                key={r.algorithm}
                className="border-b border-border last:border-b-0"
                style={{ background: i === 0 ? "rgba(249,115,22,0.06)" : undefined }}
              >
                <td className="py-2.5 px-4">
                  <span
                    className="label-num font-display text-base"
                    style={{ color: i === 0 ? "#f97316" : "#6e6e74" }}
                  >
                    {i === 0 ? "★" : String(i + 1).padStart(2, "0")}
                  </span>
                </td>
                <td className="py-2.5 px-3 font-display text-sm uppercase tracking-wide">
                  {r.algorithm.replace("_", " ")}
                </td>
                {RANK_METRICS.map((m) => (
                  <td
                    key={m.key}
                    className="text-right py-2.5 px-3"
                    style={{ color: r.perMetric[m.key] === 1 ? "#f97316" : "#6e6e74" }}
                  >
                    {r.perMetric[m.key] === 1 ? "★" : r.perMetric[m.key]}
                  </td>
                ))}
                <td className="text-right py-2.5 px-4 label-num font-semibold">
                  {r.score}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ── I/O Timeline across algorithms (Compare mode — Output #14) ──── */

function IOTimeline() {
  const result = useSim((s) => s.result);
  if (!result || result.results.length === 0) return null;

  // Collect all io_request and io_complete events per algorithm.
  const ioByAlgo = result.results.map((r) => ({
    algorithm: r.algorithm,
    events: r.events.filter(
      (e) => e.type === "io_request" || e.type === "io_complete",
    ),
    totalTime: r.system.total_time,
  }));

  const hasIO = ioByAlgo.some((a) => a.events.length > 0);
  if (!hasIO) return null;

  const maxT = Math.max(...result.results.map((r) => r.system.total_time), 1);
  const ROW_H  = 36;
  const LABEL_W = 72;
  const SVG_W  = 900;
  const svgH   = ioByAlgo.length * ROW_H + 24;

  function tx(t: number) {
    return LABEL_W + (t / maxT) * (SVG_W - LABEL_W - 12);
  }

  return (
    <div>
      <div className="flex items-baseline gap-3 mb-4">
        <span className="h-px w-6 bg-accent" />
        <span className="label-mono-bright">I/O Timeline</span>
        <span className="label-mono text-[10px] text-muted-foreground">
          same i/o requests mapped per algorithm
        </span>
      </div>
      <div className="hairline overflow-x-auto">
        <svg
          viewBox={`0 0 ${SVG_W} ${svgH}`}
          width="100%"
          style={{ display: "block", maxHeight: 300 }}
          preserveAspectRatio="none"
        >
          {/* Time axis ticks */}
          {Array.from({ length: Math.min(maxT + 1, 21) }, (_, i) =>
            Math.round((i / 20) * maxT),
          ).map((t, i) => (
            <g key={i}>
              <line
                x1={tx(t)} y1={0}
                x2={tx(t)} y2={svgH}
                stroke="#1d1d23" strokeWidth={1}
              />
              <text
                x={tx(t)} y={svgH - 4}
                textAnchor="middle"
                fontSize={7}
                fontFamily="ui-monospace, monospace"
                fill="#3a3a44"
              >
                {t}
              </text>
            </g>
          ))}

          {ioByAlgo.map(({ algorithm, events }, row) => {
            const y = 12 + row * ROW_H + ROW_H / 2;
            return (
              <g key={algorithm}>
                {/* Row label */}
                <text
                  x={LABEL_W - 4} y={y + 4}
                  textAnchor="end"
                  fontSize={9}
                  fontFamily="ui-monospace, monospace"
                  fill="#6e6e74"
                >
                  {algorithm.replace("_", " ").toUpperCase()}
                </text>
                {/* Baseline */}
                <line
                  x1={LABEL_W} y1={y}
                  x2={SVG_W - 8} y2={y}
                  stroke="#1d1d23" strokeWidth={1}
                />
                {/* Events */}
                {events.map((e, i) => {
                  const cx = tx(e.time);
                  const isReq = e.type === "io_request";
                  const pidColor = e.pid ? colorForPid(e.pid) : "#f97316";
                  return (
                    <g key={i}>
                      {isReq ? (
                        <polygon
                          points={`${cx},${y + 8} ${cx - 5},${y - 4} ${cx + 5},${y - 4}`}
                          fill={pidColor}
                          opacity={0.7}
                        />
                      ) : (
                        <polygon
                          points={`${cx},${y - 8} ${cx - 5},${y + 4} ${cx + 5},${y + 4}`}
                          fill={pidColor}
                          opacity={0.7}
                        />
                      )}
                      {e.pid && (
                        <text
                          x={cx} y={isReq ? y + 18 : y - 11}
                          textAnchor="middle"
                          fontSize={7}
                          fontFamily="ui-monospace, monospace"
                          fill={pidColor}
                          opacity={0.6}
                        >
                          {e.pid}
                        </text>
                      )}
                    </g>
                  );
                })}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
