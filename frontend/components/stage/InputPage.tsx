"use client";
/**
 * InputPage — page 2, redesigned as a magazine spread.
 *
 * Each form section becomes a "field note" with an oversized Roman
 * numeral on the left and content on the right. Hairline dividers,
 * no glass cards.
 *
 *   I.   View Mode
 *   II.  Algorithm
 *   III. Workload
 *   IV.  Parameters
 *
 * Pressing Launch posts to /api/simulate (lib/api.ts).
 */
import { useState } from "react";
import { motion } from "motion/react";
import { ArrowLeft, ArrowRight, Loader2, HardDrive } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { NumberStepper } from "@/components/ui/number-stepper";
import {
  useSim,
  TICK_MIN,
  TICK_MAX,
  TICK_STEP,
  TICK_OPTIONS,
  formatTickDuration,
} from "@/lib/store";
import { useStage } from "@/lib/stage-store";
import { simulate } from "@/lib/api";
import { ALGORITHMS } from "@/lib/types";
import { StageHeader } from "./StageHeader";
import { AlgorithmCard } from "./AlgorithmCard";
import { ProcessEditor } from "./ProcessEditor";

export function InputPage() {
  const s = useSim();
  const stage = useStage();
  const [error, setError] = useState<string | null>(null);

  const showPriority = s.algorithms.includes("priority");
  const showQueueNumber = s.algorithms.includes("mlq");
  const modeLocked =
    s.viewMode === "deep_dive"
      ? ALGORITHMS.find((a) => a.id === s.algorithms[0])?.mode_locked
      : undefined;
  const showQuantum =
    s.algorithms.includes("round_robin") || s.algorithms.includes("mlq");

  async function runSimulation() {
    setError(null);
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
      stage.goToSimulation();
    } catch (e: any) {
      setError(e.message ?? "Simulation failed");
      s.setError(e.message ?? "Simulation failed");
    } finally {
      s.setLoading(false);
    }
  }

  return (
    <section className="min-h-screen w-screen flex flex-col">
      <StageHeader
        subtitle="the simulator workbench"
        serial="CHAPTER 01 · INPUT LAB"
        rightSlot={
          <Button
            variant="ghost"
            size="sm"
            onClick={stage.goToLanding}
            className="text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="label-mono">cover</span>
          </Button>
        }
      />

      <div className="flex-1 pb-32">
        {/* Editorial intro */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="px-6 md:px-16 pt-10 pb-12 grid grid-cols-12 gap-6"
        >
          <div className="col-span-12 md:col-span-10 md:col-start-2">
            <div className="flex items-center gap-3 mb-5">
              <span className="h-px w-10 bg-accent" />
              <span className="label-mono-bright">setup notes · i</span>
            </div>
            <h2 className="font-display text-4xl md:text-6xl leading-[0.95] tracking-tight">
              Stage the workload.
              <span className="block font-display-italic text-muted-foreground mt-1">
                Choose the scheduler, then decide how it should be seen.
              </span>
            </h2>
            <p className="mt-6 text-base text-muted-foreground max-w-2xl">
              Enter the process table once, then replay it through the full
              operating-system pipeline. Deep-Dive gives you one algorithm with
              full lifecycle motion; Compare runs the same input through several
              algorithms and ranks the results by standard metrics.
            </p>
          </div>
        </motion.div>

        <Section number="I" title="View Mode" caption="The lens for this run.">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-px bg-border">
            <ModeTile
              active={s.viewMode === "deep_dive"}
              onClick={() => {
                s.setViewMode("deep_dive");
                if (s.algorithms.length > 1) s.setAlgorithms([s.algorithms[0]]);
              }}
              title="Deep-Dive"
              description="One algorithm, one deterministic run: lifecycle panel, Gantt chart, activity log, and final metrics."
            />
            <ModeTile
              active={s.viewMode === "compare"}
              onClick={() => s.setViewMode("compare")}
              title="Compare"
              description="Run the same workload across multiple algorithms and compare the schedules side by side."
            />
          </div>
        </Section>

        <Section number="II" title="Scheduling rule" caption="The policy the CPU scheduler obeys.">
          <AlgorithmCard />
        </Section>

        <Section number="III" title="Process table" caption="Arrival, burst, priority, queue band, and optional I/O.">
          <ProcessEditor
            showPriority={showPriority}
            showQueueNumber={showQueueNumber}
          />
        </Section>

        <Section number="IV" title="Playback controls" caption="Replay step duration and memory capacity for medium-term scheduling.">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12">
            <div>
              <div className="flex items-baseline justify-between mb-3">
                <Label>Replay Step Duration</Label>
                <span className="font-display text-3xl text-accent leading-none label-num">
                  {formatTickDuration(s.tickMs)}
                </span>
              </div>
              <div className="px-2">
                <Slider
                  min={TICK_MIN}
                  max={TICK_MAX}
                  step={TICK_STEP}
                  value={[s.tickMs]}
                  onValueChange={([v]) => s.setTickMs(v)}
                  aria-label="Replay step duration (100 ms to 3 s per tick)"
                />
                {/* scrollable range bounds */}
                <div className="mt-2 flex justify-between label-mono text-muted-foreground">
                  <span>{formatTickDuration(TICK_MIN)}</span>
                  <span>{formatTickDuration(TICK_MAX)}</span>
                </div>
              </div>
              {/* quick-jump presets — evenly spaced so labels never overlap */}
              <div className="mt-4 grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                {TICK_OPTIONS.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => s.setTickMs(t)}
                    className={`label-mono text-center px-1 py-1 hairline whitespace-nowrap transition-colors ${
                      s.tickMs === t
                        ? "text-accent border-accent"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {formatTickDuration(t)}
                  </button>
                ))}
              </div>
              <p className="mt-4 label-mono text-muted-foreground">
                Real time spent replaying each simulation tick — scrollable from 100 ms to 3 s.
              </p>
            </div>

            <div>
              <div className="flex items-baseline justify-between mb-3">
                <Label className="inline-flex items-center gap-2">
                  <HardDrive className="h-3 w-3" />
                  Memory Capacity
                </Label>
                <div className="inline-flex items-center gap-2 label-mono">
                  unlimited
                  <Switch
                    checked={s.memoryCapacity === 0}
                    onCheckedChange={(b) => s.setMemoryCapacity(b ? 0 : 3)}
                  />
                </div>
              </div>
              <NumberStepper
                value={s.memoryCapacity}
                min={0}
                onChange={(v) => s.setMemoryCapacity(v)}
                disabled={s.memoryCapacity === 0}
                suffix={s.memoryCapacity > 0 ? "slots" : ""}
              />
              <p className="mt-3 label-mono">
                {s.memoryCapacity === 0
                  ? "MTS is effectively disabled; every process stays resident."
                  : `MTS swaps when more than ${s.memoryCapacity} processes are resident.`}
              </p>
            </div>
          </div>
        </Section>

        {error && (
          <div className="px-6 md:px-16 pb-4">
            <div className="border border-danger/40 text-danger px-4 py-3 text-sm">
              {error}
            </div>
          </div>
        )}
      </div>

      {/* Launch footer */}
      <motion.div
        initial={{ y: 80, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.3, duration: 0.5 }}
        className="fixed bottom-0 left-0 right-0 z-30 hairline-t bg-background"
      >
        <div className="px-6 md:px-16 py-5 flex items-center justify-between gap-6">
          <div className="flex flex-col">
            <span className="label-mono">Run summary</span>
            <span className="mt-1 text-sm text-foreground/80">
              <span className="font-display text-base text-accent">
                {s.processes.length}
              </span>{" "}
              process{s.processes.length === 1 ? "" : "es"} ·{" "}
              <span className="capitalize">
                {s.viewMode === "deep_dive"
                  ? `${s.algorithms[0]?.replace("_", " ") ?? "—"} (${(modeLocked ?? s.mode).replace("_", "-")})`
                  : `${s.algorithms.length} algorithms`}
              </span>
            </span>
          </div>
          <button
            onClick={runSimulation}
            disabled={
              s.loading ||
              s.algorithms.length === 0 ||
              s.processes.length === 0
            }
            className="group inline-flex items-center gap-4 disabled:opacity-40"
          >
            <span className="label-mono-bright">launch</span>
            <span className="font-display text-2xl md:text-3xl text-foreground group-hover:text-accent transition-colors link-underline">
              {s.loading ? "simulating…" : "run the lab"}
            </span>
            {s.loading ? (
              <Loader2 className="h-5 w-5 animate-spin text-accent" />
            ) : (
              <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-2 text-accent" />
            )}
          </button>
        </div>
      </motion.div>
    </section>
  );
}

/* ── Section helper (Roman numeral + content column) ─────────── */

function Section({
  number,
  title,
  caption,
  children,
}: {
  number: string;
  title: string;
  caption: string;
  children: React.ReactNode;
}) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.6 }}
      className="hairline-t"
    >
      <div className="px-6 md:px-16 py-12 grid grid-cols-12 gap-6">
        <div className="col-span-12 md:col-span-3">
          <div className="flex items-baseline gap-3 md:flex-col md:items-start md:gap-1">
            <span className="font-display text-6xl md:text-8xl leading-none text-accent">
              {number}
            </span>
            <div className="md:mt-3">
              <div className="label-mono-bright">{title}</div>
              <div className="label-mono mt-1">{caption}</div>
            </div>
          </div>
        </div>
        <div className="col-span-12 md:col-span-9">{children}</div>
      </div>
    </motion.section>
  );
}

function ModeTile({
  active,
  onClick,
  title,
  description,
}: {
  active: boolean;
  onClick: () => void;
  title: string;
  description: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`relative text-left px-6 py-8 transition-all group ${
        active ? "bg-accent/[0.06]" : "bg-background hover:bg-foreground/[0.02]"
      }`}
    >
      {active && (
        <motion.span
          layoutId="mode-marker"
          className="absolute top-0 left-0 h-px w-full bg-accent"
          transition={{ type: "spring", stiffness: 320, damping: 30 }}
        />
      )}
      <div className="flex items-center gap-3 mb-2">
        <span className={`label-mono ${active ? "text-accent" : ""}`}>
          {active ? "selected" : "available"}
        </span>
      </div>
      <h4
        className={`font-display text-3xl mb-3 ${
          active ? "text-accent" : "text-foreground"
        }`}
      >
        {title}
      </h4>
      <p className="text-sm text-muted-foreground leading-relaxed max-w-md">
        {description}
      </p>
    </button>
  );
}
