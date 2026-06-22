"use client";
/**
 * AnimatedGantt — GSAP-driven Gantt chart for the simulation scenes.
 *
 * Editorial styling: hairline border, no glass. Slices fill in
 * execution order, glowing playhead sweeps across, current PID
 * gets a small running tag in the corner. Calls `onComplete`
 * when the last slice finishes.
 */
import { useMemo, useRef, useState } from "react";
import { gsap } from "gsap";
import { useGSAP } from "@gsap/react";
import { useSim, activeResult } from "@/lib/store";
import { colorForPid } from "@/lib/colors";

const DRAW_SECONDS = 8;

interface AnimatedGanttProps {
  algorithmKey?: string;
  compact?: boolean;
  onComplete?: () => void;
  showTitle?: boolean;
  label?: string;
}

export function AnimatedGantt({
  algorithmKey,
  compact = false,
  onComplete,
  showTitle = true,
  label,
}: AnimatedGanttProps) {
  const result = useSim((s) => s.result);
  const activeAlgo = useSim((s) => s.activeAlgorithm);

  const active = useMemo(() => {
    if (!result) return null;
    if (algorithmKey) return result.results.find((r) => r.algorithm === algorithmKey) ?? null;
    return activeResult({ result, activeAlgorithm: activeAlgo });
  }, [result, activeAlgo, algorithmKey]);

  const wrapperRef = useRef<HTMLDivElement>(null);
  const [playhead, setPlayhead] = useState(0);
  const [currentPid, setCurrentPid] = useState<string | null>(null);

  const totalT = active?.system.total_time ?? 1;

  useGSAP(
    () => {
      if (!active) return;
      gsap.set(".gantt-slice-fill", { scaleX: 0, transformOrigin: "left center" });

      const tl = gsap.timeline({
        defaults: { ease: "power2.inOut" },
        onComplete: () => onComplete?.(),
      });

      const totalDuration = DRAW_SECONDS;
      const totalWidthUnits = totalT;

      tl.to(
        { v: 0 },
        {
          v: totalWidthUnits,
          duration: totalDuration,
          ease: "none",
          onUpdate() {
            setPlayhead(this.targets()[0].v);
          },
        },
        0,
      );

      let cursor = 0;
      for (let i = 0; i < active.gantt.length; i++) {
        const slice = active.gantt[i];
        const sliceWidth = slice.end - slice.start;
        const start = (cursor / totalWidthUnits) * totalDuration;
        const dur = (sliceWidth / totalWidthUnits) * totalDuration;
        tl.to(
          `[data-gantt-slice='${i}'] .gantt-slice-fill`,
          {
            scaleX: 1,
            duration: dur,
            ease: "none",
            onStart: () => setCurrentPid(slice.pid),
          },
          start,
        );
        cursor += sliceWidth;
      }
    },
    { scope: wrapperRef, dependencies: [active?.algorithm] },
  );

  if (!active) {
    return (
      <div className="flex-1 flex items-center justify-center label-mono">
        Run a simulation first.
      </div>
    );
  }

  const tickInterval = totalT <= 20 ? 1 : totalT <= 50 ? 5 : 10;
  const ticks = Array.from(
    { length: Math.floor(totalT / tickInterval) + 1 },
    (_, i) => i * tickInterval,
  );

  return (
    <div
      ref={wrapperRef}
      className={`flex flex-col ${compact ? "" : "flex-1 min-h-0"}`}
    >
      {showTitle && (
        <div className="flex items-end justify-between mb-3">
          <div>
            <div className="label-mono">{label ?? `${active.algorithm.replace("_", " ")} · Gantt`}</div>
            <div className="font-display-italic text-base text-muted-foreground mt-1">
              {active.mode.replace("_", "-")}
            </div>
          </div>
          <div className="text-right">
            {currentPid && (
              <div className="label-num text-sm">
                <span className="label-mono">running · </span>
                <span style={{ color: colorForPid(currentPid) }} className="font-semibold">
                  {currentPid}
                </span>
              </div>
            )}
            <div className="label-num text-2xl text-foreground mt-1">
              t<span className="text-accent ml-1">{playhead.toFixed(1)}</span>
              <span className="text-muted-foreground"> / {totalT}</span>
            </div>
          </div>
        </div>
      )}

      <div
        className={`relative w-full hairline overflow-hidden ${
          compact ? "h-16" : "flex-1 min-h-[200px]"
        }`}
      >
        {/* Slices */}
        <div className="absolute inset-0 flex">
          {active.gantt.map((slice, i) => {
            const w = ((slice.end - slice.start) / totalT) * 100;
            const color = colorForPid(slice.pid);
            return (
              <div
                key={i}
                data-gantt-slice={i}
                className="relative border-r border-border last:border-r-0"
                style={{ width: `${w}%` }}
              >
                <div
                  className="absolute inset-0"
                  style={{
                    background: slice.pid ? `${color}10` : "rgba(255,255,255,0.015)",
                  }}
                />
                <div
                  className="gantt-slice-fill absolute inset-0"
                  style={{
                    background: slice.pid
                      ? `linear-gradient(180deg, ${color}f0 0%, ${color}aa 100%)`
                      : "rgba(255,255,255,0.06)",
                  }}
                />
                <div className="relative h-full flex items-center justify-center font-mono text-xs font-bold text-black pointer-events-none">
                  {slice.pid ?? "—"}
                </div>
              </div>
            );
          })}
        </div>

        {/* Playhead */}
        <div
          className="absolute top-0 bottom-0 w-px z-10 pointer-events-none bg-foreground"
          style={{
            left: `${(playhead / totalT) * 100}%`,
            boxShadow: "0 0 12px rgba(235,233,227,0.7), 0 0 24px rgba(249,115,22,0.5)",
          }}
        />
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
    </div>
  );
}
