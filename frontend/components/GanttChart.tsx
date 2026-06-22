"use client";
import { useMemo } from "react";
import { motion } from "motion/react";
import { useSim, activeResult } from "@/lib/store";
import { colorForPid } from "@/lib/colors";

interface GanttChartProps {
  height?: number;
  showTitle?: boolean;
  label?: string;
  algorithmKey?: string;
}

export function GanttChart({ height = 60, showTitle = true, label, algorithmKey }: GanttChartProps) {
  const result = useSim((s) => s.result);
  const activeAlgo = useSim((s) => s.activeAlgorithm);
  const t = useSim((s) => s.currentTime);

  const active = useMemo(() => {
    if (algorithmKey && result) {
      return result.results.find((r) => r.algorithm === algorithmKey) ?? null;
    }
    return activeResult({ result, activeAlgorithm: activeAlgo });
  }, [result, activeAlgo, algorithmKey]);

  if (!active) {
    return (
      <div className="rounded-[1rem] border border-border bg-card/40 p-4 text-xs text-muted-foreground glow-frame">
        Run a simulation to see the CPU timeline.
      </div>
    );
  }

  const totalT = active.system.total_time || 1;
  const tickMarks = Array.from({ length: totalT + 1 }, (_, i) => i);
  const showAllTicks = totalT <= 30;

  return (
    <div className="rounded-[1rem] border border-border bg-card/40 p-3 glow-frame">
      {showTitle && (
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-semibold tracking-wide uppercase text-muted-foreground">
            {label ?? "Gantt Chart"}
          </span>
          <span className="text-[10px] font-mono text-muted-foreground">
            t = {t.toFixed(1)} / {totalT}
          </span>
        </div>
      )}
      <div className="relative w-full" style={{ height }}>
        <svg viewBox={`0 0 ${totalT} 10`} preserveAspectRatio="none" className="w-full h-full">
          {active.gantt.map((slice, i) => {
            const color = colorForPid(slice.pid);
            const width = slice.end - slice.start;
            const visibleEnd = Math.min(slice.end, t);
            const visibleWidth = Math.max(0, visibleEnd - slice.start);
            return (
              <g key={i}>
                <rect
                  x={slice.start}
                  y={0}
                  width={width}
                  height={10}
                  fill={slice.pid ? `${color}26` : "#11172b"}
                  stroke={slice.pid ? `${color}66` : "#232e4b"}
                  strokeWidth={0.05}
                />
                <rect
                  x={slice.start}
                  y={0}
                  width={visibleWidth}
                  height={10}
                  fill={slice.pid ? color : "#47506d"}
                />
              </g>
            );
          })}
          {/* Playhead */}
          <line
            x1={t}
            x2={t}
            y1={0}
            y2={10}
            stroke="#5eead4"
            strokeWidth={0.08}
            strokeDasharray="0.4,0.2"
            opacity={0.95}
          />
        </svg>
        {/* Pid labels on top of slices */}
        <div className="absolute inset-0 flex pointer-events-none">
          {active.gantt.map((slice, i) => {
            const width = ((slice.end - slice.start) / totalT) * 100;
            return (
              <div
                key={i}
                className="flex items-center justify-center font-mono text-[10px] font-semibold border-r border-border/20"
                style={{ width: `${width}%`, color: "#f8fafc" }}
              >
                {slice.pid ?? "—"}
              </div>
            );
          })}
        </div>
      </div>
      {showAllTicks && (
        <div className="relative mt-1 h-3 w-full">
          {tickMarks.map((tick) => (
            <span
              key={tick}
              className="absolute text-[9px] text-muted-foreground -translate-x-1/2 font-mono"
              style={{ left: `${(tick / totalT) * 100}%` }}
            >
              {tick}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
