"use client";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useSim, TICK_MIN, TICK_MAX, TICK_STEP, formatTickDuration } from "@/lib/store";
import { simulate } from "@/lib/api";
import { ALGORITHMS, type Algorithm, type Mode } from "@/lib/types";
import { ProcessGrid } from "./ProcessGrid";
import { Loader2, Play, RotateCcw } from "lucide-react";
import { PRESETS } from "@/lib/presets";

export function InputPanel() {
  const s = useSim();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const showQuantum =
    s.algorithms.includes("round_robin") || s.algorithms.includes("mlq");
  const showPriority = s.algorithms.includes("priority");
  const showQueueNumber = s.algorithms.includes("mlq");
  const modeLocked = s.viewMode === "deep_dive"
    ? ALGORITHMS.find((a) => a.id === s.algorithms[0])?.mode_locked
    : undefined;

  async function runSimulation() {
    setSubmitError(null);
    s.setLoading(true);
    s.setError(null);
    try {
      const result = await simulate({
        view_mode: s.viewMode,
        processes: s.processes,
        algorithms: s.algorithms,
        mode: modeLocked ?? s.mode,
        time_quantum: showQuantum ? s.timeQuantum : null,
        memory_capacity: s.memoryCapacity,
      });
      s.setResult(result);
    } catch (e: any) {
      setSubmitError(e.message ?? "Simulation failed");
      s.setError(e.message ?? "Simulation failed");
    } finally {
      s.setLoading(false);
    }
  }

  return (
    <aside className="flex flex-col gap-3 w-[380px] shrink-0 h-full overflow-y-auto pb-4 pr-2">
      <Card>
        <CardHeader>
          <CardTitle>View Mode</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant={s.viewMode === "deep_dive" ? "default" : "secondary"}
              onClick={() => {
                s.setViewMode("deep_dive");
                if (s.algorithms.length > 1) s.setAlgorithms([s.algorithms[0]]);
              }}
            >
              Deep-Dive
            </Button>
            <Button
              variant={s.viewMode === "compare" ? "default" : "secondary"}
              onClick={() => s.setViewMode("compare")}
            >
              Compare
            </Button>
          </div>
          <p className="text-xs text-muted-foreground leading-snug">
            {s.viewMode === "deep_dive"
              ? "Single algorithm with full 7-state animation."
              : "Run multiple algorithms in parallel for side-by-side comparison."}
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Algorithm</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {s.viewMode === "deep_dive" ? (
            <Select value={s.algorithms[0]} onValueChange={(v) => s.setAlgorithms([v as Algorithm])}>
              <SelectTrigger>
                <SelectValue placeholder="Pick an algorithm" />
              </SelectTrigger>
              <SelectContent>
                {ALGORITHMS.map((a) => (
                  <SelectItem key={a.id} value={a.id}>{a.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : (
            <div className="grid grid-cols-1 gap-2">
              {ALGORITHMS.map((a) => (
                <label key={a.id} className="flex items-center gap-2 cursor-pointer rounded-md border border-border bg-input px-3 py-2 hover:bg-muted/50 transition-colors">
                  <Checkbox
                    checked={s.algorithms.includes(a.id)}
                    onCheckedChange={() => s.toggleAlgorithm(a.id)}
                  />
                  <span className="text-sm">{a.label}</span>
                </label>
              ))}
            </div>
          )}

          <div className="flex items-center justify-between rounded-md bg-input px-3 py-2 border border-border">
            <div>
              <Label>Mode</Label>
              <div className="text-xs text-foreground mt-0.5">
                {modeLocked ?? s.mode}
              </div>
            </div>
            <Switch
              checked={(modeLocked ?? s.mode) === "preemptive"}
              disabled={!!modeLocked}
              onCheckedChange={(b) => s.setMode(b ? "preemptive" : "non_preemptive")}
            />
          </div>

          {showQuantum && (
            <div className="space-y-1">
              <Label>Time Quantum</Label>
              <Input
                type="number"
                min={1}
                value={s.timeQuantum}
                onChange={(e) => s.setTimeQuantum(Math.max(1, +e.target.value || 1))}
              />
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Processes</CardTitle>
          <Button size="sm" variant="ghost" onClick={() => s.addProcess()}>+ Add</Button>
        </CardHeader>
        <CardContent>
          <ProcessGrid
            showPriority={showPriority}
            showQueueNumber={showQueueNumber}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Playback</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div>
            <div className="flex items-center justify-between">
              <Label>Step Duration</Label>
              <span className="text-xs font-mono">{formatTickDuration(s.tickMs)}</span>
            </div>
            <Slider
              min={TICK_MIN}
              max={TICK_MAX}
              step={TICK_STEP}
              value={[s.tickMs]}
              onValueChange={([v]) => s.setTickMs(v)}
              className="mt-2"
              aria-label="Replay step duration (100 ms to 3 s per tick)"
            />
          </div>
          <div>
            <div className="flex items-center justify-between">
              <Label>Memory Capacity (0 = unlimited)</Label>
              <span className="text-xs font-mono">{s.memoryCapacity}</span>
            </div>
            <Input
              type="number"
              min={0}
              value={s.memoryCapacity}
              onChange={(e) => s.setMemoryCapacity(Math.max(0, +e.target.value || 0))}
              className="mt-1"
            />
          </div>
        </CardContent>
      </Card>

      <div className="flex gap-2 sticky bottom-0 pt-2">
        <Button
          className="flex-1"
          size="lg"
          onClick={runSimulation}
          disabled={s.loading || s.algorithms.length === 0 || s.processes.length === 0}
          aria-label="Run simulation"
        >
          {s.loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
          {s.loading ? "Simulating…" : "Run Simulation"}
        </Button>
        <Button variant="secondary" size="lg" onClick={() => s.reset()} aria-label="Reset simulation">
          <RotateCcw className="h-4 w-4" />
        </Button>
        <Button
          size="lg"
          variant="outline"
          onClick={async () => {
            // Apply demo preset and run it
            const demo = PRESETS.find((p) => p.id === "demo-mts");
            if (!demo) return;
            s.setProcesses(demo.processes);
            s.setAlgorithms([demo.algorithm]);
            s.setMode(demo.mode);
            s.setViewMode("deep_dive");
            if (demo.timeQuantum) s.setTimeQuantum(demo.timeQuantum);
            if (demo.memoryCapacity !== undefined) s.setMemoryCapacity(demo.memoryCapacity);
            await runSimulation();
          }}
          aria-label="Run demo preset"
        >
          Demo
        </Button>
      </div>

      {submitError && (
        <div className="rounded-md border border-danger bg-danger/10 text-danger px-3 py-2 text-xs" role="alert" aria-live="polite">
          {submitError}
        </div>
      )}
    </aside>
  );
}
