"use client";
/**
 * MetricsTable — per-process metrics, editorial table style.
 */
import { useSim, activeResult } from "@/lib/store";
import { colorForPid } from "@/lib/colors";

export function MetricsTable() {
  const result = useSim((s) => s.result);
  const activeAlgo = useSim((s) => s.activeAlgorithm);
  const active = activeResult({ result, activeAlgorithm: activeAlgo });

  if (!active) return <div className="label-mono">No data yet.</div>;

  return (
    <div className="space-y-4">
      <div className="flex items-baseline gap-3">
        <span className="h-px w-6 bg-accent" />
        <span className="label-mono-bright">per-process metrics</span>
        <span className="label-mono text-[9px] text-muted-foreground">AT · BT · CT · TAT · WT · RT</span>
      </div>
      <div className="overflow-x-auto glow-frame hairline bg-card/50">
        <table className="w-full text-sm label-num">
          <thead>
            <tr className="hairline-b bg-background/70">
              <th className="text-left py-3 pr-4 label-mono">PID</th>
              <th className="text-right py-3 px-3 label-mono">AT</th>
              <th className="text-right py-3 px-3 label-mono">BT</th>
              <th className="text-right py-3 px-3 label-mono">CT</th>
              <th className="text-right py-3 px-3 label-mono">TAT</th>
              <th className="text-right py-3 px-3 label-mono">WT</th>
              <th className="text-right py-3 pl-3 label-mono">RT</th>
            </tr>
          </thead>
          <tbody>
            {active.per_process.map((p) => (
              <tr key={p.pid} className="border-b border-border/70 last:border-b-0 hover:bg-white/[0.02] transition-colors">
                <td className="py-3 pr-4">
                  <span
                    className="font-semibold inline-flex items-center gap-2"
                    style={{ color: colorForPid(p.pid) }}
                  >
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ background: colorForPid(p.pid), boxShadow: `0 0 8px ${colorForPid(p.pid)}` }}
                    />
                    {p.pid}
                  </span>
                </td>
                <td className="text-right py-3 px-3">{p.arrival_time}</td>
                <td className="text-right py-3 px-3">{p.burst_time}</td>
                <td className="text-right py-3 px-3">{p.completion_time}</td>
                <td className="text-right py-3 px-3 text-accent">{p.turnaround_time}</td>
                <td className="text-right py-3 px-3">{p.waiting_time}</td>
                <td className="text-right py-3 pl-3">{p.response_time}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
