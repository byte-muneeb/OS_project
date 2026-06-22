"use client";
import { useEffect, useRef } from "react";
import { Play, Pause, SkipBack, SkipForward } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { useSim, activeResult, formatTickDuration } from "@/lib/store";

export function PlaybackBar() {
  const s = useSim();
  const active = activeResult(s);
  const total = active?.system.total_time ?? 0;
  const playing = s.playing;
  const tickMs = s.tickMs;
  const lastTickRef = useRef<number | null>(null);
  // PlaybackDock owns the master RAF loop and advances `currentTime`.
  // PlaybackBar should only render controls and reflect state.

  if (!active) return null;

  return (
    <div className="flex items-center gap-3 rounded-xl border border-border bg-card/60 px-3 py-2 glass">
      <Button size="icon" variant="ghost" onClick={() => s.setCurrentTime(0)} aria-label="Restart">
        <SkipBack className="h-4 w-4" />
      </Button>
      <Button
        size="icon"
        variant="default"
        onClick={() => {
          if (s.currentTime >= total) s.setCurrentTime(0);
          s.setPlaying(!playing);
        }}
        aria-label={playing ? "Pause" : "Play"}
      >
        {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
      </Button>
      <Button size="icon" variant="ghost" onClick={() => s.setCurrentTime(total)} aria-label="Skip to end">
        <SkipForward className="h-4 w-4" />
      </Button>

      <div className="flex-1 flex items-center gap-3">
        <span className="text-xs font-mono text-muted-foreground tabular-nums w-12 text-right">
          t {s.currentTime.toFixed(1)}
        </span>
        <Slider
          min={0}
          max={total}
          step={0.1}
          value={[Math.min(s.currentTime, total)]}
          onValueChange={([v]) => {
            s.setPlaying(false);
            s.setCurrentTime(v);
          }}
          aria-label="Timeline position"
        />
        <span className="text-xs font-mono text-muted-foreground tabular-nums w-12">
          / {total}
        </span>
      </div>

      <div className="flex items-center gap-2">
        <span className="text-[10px] uppercase tracking-wider text-muted-foreground">step</span>
        <span className="text-xs font-mono font-semibold w-12 text-right">{formatTickDuration(tickMs)}</span>
      </div>
    </div>
  );
}
