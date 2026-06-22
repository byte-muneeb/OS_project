"use client";
/**
 * SystemMetrics — top-of-page stat strip for the Data scene.
 *
 * Editorial style: oversized display numerals + tiny mono labels.
 * Hairline dividers between cells, no glass cards.
 */
import { useSim, activeResult } from "@/lib/store";
import { AnimatedCounter } from "./AnimatedCounter";

interface Metric {
  label: string;
  value: number;
  decimals?: number;
  suffix?: string;
}

export function SystemMetrics() {
  const result = useSim((s) => s.result);
  const activeAlgo = useSim((s) => s.activeAlgorithm);
  const active = activeResult({ result, activeAlgorithm: activeAlgo });
  const m = active?.system;

  const metrics: Metric[] = [
    { label: "CPU Utilization", value: (m?.cpu_utilization ?? 0) * 100, decimals: 1, suffix: "%" },
    { label: "Throughput", value: m?.throughput ?? 0, decimals: 3 },
    { label: "Avg Waiting", value: m?.average_waiting_time ?? 0, decimals: 2 },
    { label: "Avg Turnaround", value: m?.average_turnaround_time ?? 0, decimals: 2 },
    { label: "Avg Response", value: m?.average_response_time ?? 0, decimals: 2 },
    { label: "Context Switches", value: m?.context_switches ?? 0 },
    { label: "Total Ticks", value: m?.total_time ?? 0 },
  ];

  return (
    <div className="hairline-t hairline-b glow-frame overflow-hidden">
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 divide-x divide-border bg-card/30">
        {metrics.map((mt, i) => (
          <div
            key={mt.label}
            className={`px-5 py-6 ${i >= 4 ? "border-t md:border-t-0 border-border" : ""}`}
          >
            <div className="label-mono">{mt.label}</div>
            <div className="mt-3 font-display text-3xl md:text-4xl leading-none text-foreground label-num">
              <AnimatedCounter value={mt.value} decimals={mt.decimals} suffix={mt.suffix} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
