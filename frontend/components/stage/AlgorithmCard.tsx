"use client";
/**
 * AlgorithmCard — algorithm picker for the Input page (editorial).
 *
 * In Deep-Dive mode: a single Select.
 * In Compare mode:   a hairline-divided grid of selectable tiles.
 * Below: Mode toggle and (conditional) Time Quantum stepper.
 */
import { useSim } from "@/lib/store";
import { ALGORITHMS, type Algorithm } from "@/lib/types";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { NumberStepper } from "@/components/ui/number-stepper";
import { Label } from "@/components/ui/label";

export function AlgorithmCard() {
  const s = useSim();
  const showQuantum =
    s.algorithms.includes("round_robin") || s.algorithms.includes("mlq");
  const modeLocked =
    s.viewMode === "deep_dive"
      ? ALGORITHMS.find((a) => a.id === s.algorithms[0])?.mode_locked
      : undefined;

  return (
    <div>
      {/* Algorithm picker */}
      {s.viewMode === "deep_dive" ? (
        <Select
          value={s.algorithms[0]}
          onValueChange={(v) => s.setAlgorithms([v as Algorithm])}
        >
          <SelectTrigger className="h-14 text-base bg-transparent border-0 border-b border-border focus:ring-0 focus:border-accent rounded-none px-0">
            <SelectValue placeholder="Choose the scheduler policy" />
          </SelectTrigger>
          <SelectContent>
            {ALGORITHMS.map((a) => (
              <SelectItem key={a.id} value={a.id}>
                {a.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-px bg-border">
          {ALGORITHMS.map((a) => {
            const checked = s.algorithms.includes(a.id);
            return (
              <button
                key={a.id}
                type="button"
                onClick={() => s.toggleAlgorithm(a.id)}
                className={`relative text-left px-4 py-5 transition-all ${
                  checked
                    ? "bg-accent/[0.06] text-foreground"
                    : "bg-background hover:bg-foreground/[0.02] text-muted-foreground"
                }`}
              >
                {checked && (
                  <span className="absolute top-0 left-0 h-px w-full bg-accent" />
                )}
                <div className="flex items-baseline justify-between">
                  <span className="font-display text-xl">{a.label}</span>
                  <span
                    className={`label-mono ${checked ? "text-accent" : ""}`}
                  >
                    {checked ? "selected" : "available"}
                  </span>
                </div>
                {a.mode_locked && (
                  <div className="label-mono mt-1 tracking-wider">
                    {a.mode_locked.replace("_", "-")}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Mode toggle + Quantum */}
      <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12">
        <div>
          <Label>Execution Mode</Label>
          <div className="mt-2 flex items-center justify-between">
            <span className="font-display text-2xl capitalize">
              {(modeLocked ?? s.mode).replace("_", "-")}
            </span>
            <Switch
              checked={(modeLocked ?? s.mode) === "preemptive"}
              disabled={!!modeLocked}
              onCheckedChange={(b) =>
                s.setMode(b ? "preemptive" : "non_preemptive")
              }
            />
          </div>
          {modeLocked && (
            <p className="mt-2 label-mono">locked by the selected algorithm</p>
          )}
        </div>

        {showQuantum && (
          <div>
            <Label>Time Quantum</Label>
            <div className="mt-2">
              <NumberStepper
                value={s.timeQuantum}
                min={1}
                size="md"
                onChange={(v) => s.setTimeQuantum(v)}
                ariaLabel="time quantum"
                suffix="t"
              />
            </div>
            <p className="mt-2 label-mono">Used by Round Robin and Multilevel Queue.</p>
          </div>
        )}
      </div>
    </div>
  );
}
