"use client";
/**
 * GanttStrip — full-width Gantt with a playhead driven by the shared
 * simulation clock (`useSim().currentTime`).
 *
 * Slices that the playhead has passed are fully colored; slices ahead of
 * the playhead are dimmed. The currently-running PID is called out next
 * to the playhead.
 *
 * Props:
 *   algorithmKey?  pin to a specific algorithm result (used in Compare).
 *   compact?       smaller row height for stacking.
 *   showHeader?    show the algorithm label on the left edge.
 */
import { useMemo } from "react";
import { useSim, activeResult } from "@/lib/store";
import { colorForPid } from "@/lib/colors";

interface GanttStripProps {
  algorithmKey?: string;
  compact?: boolean;
  showHeader?: boolean;
}

export function GanttStrip({
  algorithmKey,
  compact = false,
  showHeader = false,
}: GanttStripProps) {
  const result = useSim((s) => s.result);
  const activeAlgo = useSim((s) => s.activeAlgorithm);
  const tNow = useSim((s) => s.currentTime);

  const active = useMemo(() => {
    if (!result) return null;
    if (algorithmKey) return result.results.find((r) => r.algorithm === algorithmKey) ?? null;
    return activeResult({ result, activeAlgorithm: activeAlgo });
  }, [result, activeAlgo, algorithmKey]);

  const totalT = active?.system.total_time ?? 1;

  const currentPid = useMemo(() => {
    if (!active) return null;
    for (const slice of active.gantt) {
      if (slice.start <= tNow && tNow < slice.end) return slice.pid;
    }
    return null;
  }, [active, tNow]);

  if (!active) {
    return (
      <div className="label-mono py-6 text-center">no schedule yet.</div>
    );
  }

  const tickInterval = totalT <= 20 ? 1 : totalT <= 50 ? 5 : 10;
  const ticks = Array.from(
    { length: Math.floor(totalT / tickInterval) + 1 },
    (_, i) => i * tickInterval,
  );
  const rowHeight = compact ? 52 : 72;

  return (
    <div className="w-full flex flex-col">
      {showHeader && (
        <div className="flex items-baseline justify-between mb-2">
          <span className="font-display text-xl">
            {active.algorithm.replace("_", " ")}
          </span>
          <span className="label-mono">{active.mode.replace("_", "-")}</span>
        </div>
      )}

      <div
        className="relative w-full hairline overflow-hidden"
        style={{ height: rowHeight }}
      >
        <div className="absolute inset-0 flex">
          {active.gantt.map((slice, i) => {
            const w = ((slice.end - slice.start) / totalT) * 100;
            const color = colorForPid(slice.pid);
            const reached = tNow >= slice.end;
            const playing = tNow >= slice.start && tNow < slice.end;
            const dim = !reached && !playing;
            return (
              <div
                key={i}
                className="relative border-r border-black/50 last:border-r-0"
                style={{ width: `${w}%` }}
              >
                <div
                  className="absolute inset-0"
                  style={{
                    background: slice.pid
                      ? `linear-gradient(180deg, ${color}f0 0%, ${color}aa 100%)`
                      : "rgba(255,255,255,0.06)",
                    opacity: dim ? 0.18 : 1,
                    transition: "opacity 200ms ease",
                  }}
                />
                <div
                  className="relative h-full flex items-center justify-center font-mono text-xs font-bold pointer-events-none"
                  style={{ color: "#0a0a0c", opacity: dim ? 0.35 : 1 }}
                >
                  {slice.pid ?? "—"}
                </div>
              </div>
            );
          })}
        </div>

        {/* Playhead */}
        <div
          className="absolute top-0 bottom-0 w-px z-10 pointer-events-none"
          style={{
            left: `${Math.min(100, (tNow / totalT) * 100)}%`,
            background: "#f97316",
            boxShadow: "0 0 10px #f9731699, 0 0 22px #f9731644",
          }}
        >
          <span
            className="absolute -top-2 -translate-x-1/2 h-2 w-2 rounded-full"
            style={{ background: "#f97316", boxShadow: "0 0 8px #f97316" }}
          />
        </div>
      </div>

      <div className="relative mt-2 h-4 w-full">
        {ticks.map((tick) => (
          <span
            key={tick}
            className="absolute label-num text-[9px] text-muted-foreground -translate-x-1/2"
            style={{ left: `${(tick / totalT) * 100}%` }}
          >
            {tick}
          </span>
        ))}
      </div>

      {currentPid && (
        <div className="mt-3 flex items-baseline gap-3 label-mono">
          <span>running</span>
          <span
            className="font-mono font-semibold"
            style={{ color: colorForPid(currentPid) }}
          >
            {currentPid}
          </span>
          <span className="ml-auto label-num text-foreground">
            t = {tNow.toFixed(1)} / {totalT}
          </span>
        </div>
      )}
    </div>
  );
}
