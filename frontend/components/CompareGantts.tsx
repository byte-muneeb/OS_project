"use client";
import { useSim } from "@/lib/store";
import { GanttChart } from "./GanttChart";

export function CompareGantts() {
  const result = useSim((s) => s.result);
  if (!result) return null;

  return (
    <div className="space-y-3">
      {result.results.map((r) => (
        <GanttChart
          key={r.algorithm}
          algorithmKey={r.algorithm}
          label={r.algorithm.toUpperCase()}
          showTitle
        />
      ))}
    </div>
  );
}
