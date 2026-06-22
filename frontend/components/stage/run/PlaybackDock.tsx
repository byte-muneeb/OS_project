"use client";
/**
 * PlaybackDock — sticky bottom control bar for the single-spread
 * simulation page. Drives the shared simulation clock via useSim().
 *
 *   ← restart  · ▶/⏸ play  · ⤓ to end
 *   scrub slider (drag = seek)
 *   step-duration slider — scrollable 100 ms .. 3 s (with live readout)
 *   live time readout
 *
 * Also owns the requestAnimationFrame loop that advances currentTime
 * while `playing` is true. One simulation tick is replayed every
 * `tickMs` milliseconds of real time.
 */
import { useEffect, useRef } from "react";
import { Play, Pause, SkipBack, SkipForward } from "lucide-react";
import {
  useSim,
  activeResult,
  TICK_MIN,
  TICK_MAX,
  TICK_STEP,
  formatTickDuration,
} from "@/lib/store";
import { Slider } from "@/components/ui/slider";

export function PlaybackDock() {
  const result = useSim((s) => s.result);
  const activeAlgo = useSim((s) => s.activeAlgorithm);
  const playing = useSim((s) => s.playing);
  const tickMs = useSim((s) => s.tickMs);
  const currentTime = useSim((s) => s.currentTime);
  const setPlaying = useSim((s) => s.setPlaying);
  const setCurrentTime = useSim((s) => s.setCurrentTime);
  const setTickMs = useSim((s) => s.setTickMs);
  const step = useSim((s) => s.step);

  const active = activeResult({ result, activeAlgorithm: activeAlgo });
  const totalT = active?.system.total_time ?? 0;

  const lastRef = useRef<number | null>(null);
  useEffect(() => {
    if (!playing || !active) return;
    let raf = 0;
    lastRef.current = performance.now();
    const tick = (now: number) => {
      // Advance exactly one simulation tick for every `tickMs` of real time.
      const dt = (now - (lastRef.current ?? now)) / tickMs;
      lastRef.current = now;
      step(dt);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, tickMs, active?.algorithm]);

  if (!active) return null;

  return (
    <div className="hairline-t bg-background/95 backdrop-blur-xl">
      <div className="px-6 md:px-10 py-3 flex items-center gap-5">
        <div className="flex items-center gap-1">
          <DockButton
            onClick={() => {
              setPlaying(false);
              setCurrentTime(0);
            }}
            label="restart replay"
          >
            <SkipBack className="h-4 w-4" />
          </DockButton>
          <DockButton
            primary
            onClick={() => {
              if (currentTime >= totalT) setCurrentTime(0);
              setPlaying(!playing);
            }}
            label={playing ? "pause replay" : "play replay"}
          >
            {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          </DockButton>
          <DockButton
            onClick={() => {
              setPlaying(false);
              setCurrentTime(totalT);
            }}
            label="jump to end"
          >
            <SkipForward className="h-4 w-4" />
          </DockButton>
        </div>

        <div className="flex-1 flex items-center gap-4">
          <span className="label-num text-xs text-muted-foreground w-14 text-right">
            t {currentTime.toFixed(1)}
          </span>
          <Slider
            min={0}
            max={totalT}
            step={0.1}
            value={[Math.min(currentTime, totalT)]}
            onValueChange={([v]) => {
              setPlaying(false);
              setCurrentTime(v);
            }}
            className="flex-1"
          />
          <span className="label-num text-xs text-muted-foreground w-10">
            / {totalT}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <span className="label-mono whitespace-nowrap">step duration</span>
          <Slider
            min={TICK_MIN}
            max={TICK_MAX}
            step={TICK_STEP}
            value={[tickMs]}
            onValueChange={([v]) => setTickMs(v)}
            className="w-28 md:w-40"
            aria-label="Replay step duration (100 ms to 3 s per tick)"
          />
          <span className="label-num text-accent w-14 text-right tabular-nums">
            {formatTickDuration(tickMs)}
          </span>
        </div>
      </div>
    </div>
  );
}

function DockButton({
  children,
  onClick,
  label,
  primary,
}: {
  children: React.ReactNode;
  onClick: () => void;
  label: string;
  primary?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={`inline-flex items-center justify-center h-10 w-10 hairline transition-colors ${
        primary
          ? "bg-accent text-accent-foreground border-accent hover:bg-accent/90"
          : "text-foreground/80 hover:text-accent hover:border-accent/50"
      }`}
    >
      {children}
    </button>
  );
}
