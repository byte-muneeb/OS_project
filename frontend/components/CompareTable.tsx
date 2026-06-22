"use client";
/**
 * CompareTable — side-by-side algorithm metrics (editorial table).
 * Best per metric is starred and highlighted in the accent color.
 */
import { useSim } from "@/lib/store";

const METRICS = [
  { key: "average_waiting_time" as const, label: "Avg WT", lowerBetter: true },
  { key: "average_turnaround_time" as const, label: "Avg TAT", lowerBetter: true },
  { key: "average_response_time" as const, label: "Avg RT", lowerBetter: true },
  { key: "context_switches" as const, label: "CS", lowerBetter: true },
  { key: "cpu_utilization" as const, label: "Util", lowerBetter: false },
  { key: "throughput" as const, label: "Thr", lowerBetter: false },
  { key: "total_time" as const, label: "Total", lowerBetter: true },
];

export function CompareTable() {
  const result = useSim((s) => s.result);
  if (!result || result.results.length === 0) return null;

  const best: Partial<Record<string, string>> = {};
  for (const m of METRICS) {
    let chosen = result.results[0];
    for (const r of result.results) {
      const a = r.system[m.key] as number;
      const b = chosen.system[m.key] as number;
      if (m.lowerBetter ? a < b : a > b) chosen = r;
    }
    best[m.key] = chosen.algorithm;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-baseline gap-3">
        <span className="h-px w-6 bg-accent" />
        <span className="label-mono-bright">algorithm comparison</span>
        <span className="label-mono text-[9px] text-muted-foreground">best value in each column is highlighted</span>
      </div>
      <div className="overflow-x-auto glow-frame hairline bg-card/50">
        <table className="w-full text-sm label-num">
          <thead>
            <tr className="hairline-b bg-background/70">
              <th className="text-left py-3 pr-4 label-mono">Algorithm</th>
              {METRICS.map((m) => (
                <th key={m.key} className="text-right py-3 px-3 label-mono">
                  {m.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {result.results.map((r) => (
              <tr
                key={r.algorithm}
                className="border-b border-border/70 last:border-b-0 transition-colors hover:bg-white/[0.02]"
              >
                <td className="py-3 pr-4 font-display text-base uppercase tracking-wide">
                  {r.algorithm.replace("_", " ")}
                </td>
                {METRICS.map((m) => {
                  const val = r.system[m.key] as number;
                  const isBest = best[m.key] === r.algorithm;
                  return (
                    <td
                      key={m.key}
                      className={`text-right py-3 px-3 ${isBest ? "text-accent" : "text-foreground/80"}`}
                    >
                      {m.key === "cpu_utilization"
                        ? `${(val * 100).toFixed(1)}%`
                        : typeof val === "number" && !Number.isInteger(val)
                        ? val.toFixed(2)
                        : val}
                      {isBest && <span className="ml-1 text-[10px]">★</span>}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
