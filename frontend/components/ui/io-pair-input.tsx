"use client";
/**
 * IOPairInput — two NumberSteppers side-by-side for (offset, duration).
 * Replaces the brittle "2, 3" text field. Both empty = no I/O.
 */
import { NumberStepper } from "./number-stepper";
import { cn } from "@/lib/utils";

interface IOPairInputProps {
  offset: number | null;
  duration: number | null;
  onChange: (offset: number | null, duration: number | null) => void;
  className?: string;
}

export function IOPairInput({
  offset,
  duration,
  onChange,
  className,
}: IOPairInputProps) {
  const hasIO = offset !== null && duration !== null;

  return (
    <div className={cn("flex items-center gap-1", className)}>
      <NumberStepper
        value={offset ?? 0}
        min={0}
        size="sm"
        ariaLabel="I/O offset"
        suffix="t"
        onChange={(v) => onChange(v, duration ?? 1)}
      />
      <span className="text-white/30 text-xs px-0.5 select-none">→</span>
      <NumberStepper
        value={duration ?? 0}
        min={hasIO ? 1 : 0}
        size="sm"
        ariaLabel="I/O duration"
        suffix="t"
        onChange={(v) => {
          if (v === 0 && (offset ?? 0) === 0) onChange(null, null);
          else onChange(offset ?? 0, v);
        }}
      />
    </div>
  );
}
