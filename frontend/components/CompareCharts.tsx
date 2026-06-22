"use client";
/**
 * CompareCharts — editorial 2×2 of ranked bar charts.
 */
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell,
} from "recharts";
import { useSim } from "@/lib/store";
import { colorForPid } from "@/lib/colors";

const CHARTS = [
  { key: "average_waiting_time" as const, label: "Avg Waiting" },
  { key: "average_turnaround_time" as const, label: "Avg Turnaround" },
  { key: "average_response_time" as const, label: "Avg Response" },
  { key: "context_switches" as const, label: "Context Switches" },
];

export function CompareCharts() {
  const result = useSim((s) => s.result);
  if (!result || result.results.length === 0) return null;

  return (
    <div className="space-y-4">
      <div className="flex items-baseline gap-3">
        <span className="h-px w-6 bg-accent" />
        <span className="label-mono-bright">ranked metrics</span>
        <span className="label-mono text-[9px] text-muted-foreground">lower is better for WT, TAT, RT, CS</span>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-px bg-border hairline glow-frame overflow-hidden">
        {CHARTS.map((c) => {
          const data = result.results.map((r) => ({
            name: r.algorithm.toUpperCase(),
            value: r.system[c.key] as number,
          }));
          return (
            <div key={c.key} className="bg-background/90 p-4 md:p-5">
              <div className="flex items-center justify-between gap-3 mb-3">
                <div className="label-mono-bright">{c.label}</div>
                <div className="label-mono text-[9px] text-muted-foreground">compare mode</div>
              </div>
              <div className="h-[200px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data} margin={{ top: 8, right: 8, bottom: 8, left: 8 }}>
                    <CartesianGrid strokeDasharray="2 4" stroke="rgba(143,150,181,0.16)" />
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 9, fill: "#8d96b5", fontFamily: "ui-monospace" }}
                      stroke="rgba(143,150,181,0.24)"
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 9, fill: "#8d96b5", fontFamily: "ui-monospace" }}
                      stroke="rgba(143,150,181,0.24)"
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        background: "#090c1b",
                        border: "1px solid rgba(56,189,248,0.24)",
                        borderRadius: 0,
                        fontSize: 11,
                        fontFamily: "ui-monospace",
                      }}
                      cursor={{ fill: "rgba(94,234,212,0.08)" }}
                    />
                    <Bar dataKey="value">
                      {data.map((row, i) => (
                        <Cell key={i} fill={colorForPid(row.name).replace("#", "#") } />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
