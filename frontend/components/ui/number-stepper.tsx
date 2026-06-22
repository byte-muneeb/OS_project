"use client";
/**
 * NumberStepper — hand-built numeric input that replaces native
 * `<input type="number">`. No browser spinner arrows, supports:
 *
 *   - click  / hold +  ·  −  buttons (hold-to-repeat after 400ms)
 *   - drag the digit horizontally to scrub the value
 *   - keyboard:  ArrowUp / ArrowDown step, Shift = ×10
 *   - typing while focused (commits on blur or Enter)
 *
 * Tailwind only. No native widgets. Looks identical on every OS.
 */
import * as React from "react";
import { Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

interface NumberStepperProps {
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  step?: number;
  size?: "sm" | "md" | "lg";
  suffix?: string;
  ariaLabel?: string;
  className?: string;
  disabled?: boolean;
}

export function NumberStepper({
  value,
  onChange,
  min = -Infinity,
  max = Infinity,
  step = 1,
  size = "md",
  suffix,
  ariaLabel,
  className,
  disabled = false,
}: NumberStepperProps) {
  const [editing, setEditing] = React.useState(false);
  const [draft, setDraft] = React.useState<string>(String(value));
  const repeatTimer = React.useRef<number | null>(null);
  const dragStart = React.useRef<{ x: number; v: number } | null>(null);

  // Keep a live ref of value+callbacks so hold-to-repeat doesn't
  // stale-close on the initial press.
  const valueRef = React.useRef(value);
  const onChangeRef = React.useRef(onChange);
  React.useEffect(() => {
    valueRef.current = value;
    onChangeRef.current = onChange;
  }, [value, onChange]);

  React.useEffect(() => {
    if (!editing) setDraft(String(value));
  }, [value, editing]);

  const clamp = (v: number) => Math.max(min, Math.min(max, v));

  const commit = (v: number) => {
    const c = clamp(Number.isFinite(v) ? v : valueRef.current);
    if (c !== valueRef.current) onChangeRef.current(c);
    setDraft(String(c));
  };

  const bump = (mult: number) => commit(valueRef.current + step * mult);

  /* hold-to-repeat */
  const startRepeat = (dir: 1 | -1, shift: boolean) => {
    if (disabled) return;
    bump(dir * (shift ? 10 : 1));
    if (repeatTimer.current) window.clearInterval(repeatTimer.current);
    const after = window.setTimeout(() => {
      repeatTimer.current = window.setInterval(
        () => bump(dir * (shift ? 10 : 1)),
        60,
      ) as unknown as number;
    }, 400);
    repeatTimer.current = after as unknown as number;
  };
  const stopRepeat = () => {
    if (repeatTimer.current) {
      window.clearInterval(repeatTimer.current);
      window.clearTimeout(repeatTimer.current);
      repeatTimer.current = null;
    }
  };

  /* drag-to-scrub */
  const onPointerDown = (e: React.PointerEvent) => {
    if (disabled || editing) return;
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    dragStart.current = { x: e.clientX, v: value };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!dragStart.current) return;
    const dx = e.clientX - dragStart.current.x;
    const next = dragStart.current.v + Math.round(dx / 6) * step;
    commit(next);
  };
  const onPointerUp = (e: React.PointerEvent) => {
    if (!dragStart.current) return;
    (e.target as HTMLElement).releasePointerCapture(e.pointerId);
    dragStart.current = null;
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;
    if (e.key === "ArrowUp") {
      e.preventDefault();
      bump(e.shiftKey ? 10 : 1);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      bump(e.shiftKey ? -10 : -1);
    } else if (e.key === "Enter") {
      (e.target as HTMLInputElement).blur();
    }
  };

  const dims = {
    sm: { h: "h-7", text: "text-xs", btn: "h-7 w-7" },
    md: { h: "h-9", text: "text-sm", btn: "h-9 w-9" },
    lg: { h: "h-11", text: "text-base", btn: "h-11 w-11" },
  }[size];

  return (
    <div
      className={cn(
        "inline-flex items-stretch rounded-lg border border-white/10 bg-input overflow-hidden",
        "transition-colors focus-within:border-accent/60 focus-within:bg-accent/[0.04]",
        disabled && "opacity-50 pointer-events-none",
        dims.h,
        className,
      )}
    >
      <button
        type="button"
        aria-label="decrement"
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          (e.target as HTMLElement).setPointerCapture(e.pointerId);
          startRepeat(-1, e.shiftKey);
        }}
        onPointerUp={stopRepeat}
        onPointerLeave={stopRepeat}
        onPointerCancel={stopRepeat}
        className={cn(
          dims.btn,
          "flex items-center justify-center text-white/60 hover:text-white hover:bg-white/5 transition-colors",
          "border-r border-white/10",
        )}
      >
        <Minus className="h-3.5 w-3.5" />
      </button>

      {editing ? (
        <input
          type="text"
          inputMode="numeric"
          autoFocus
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={() => {
            setEditing(false);
            commit(parseFloat(draft));
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") (e.target as HTMLInputElement).blur();
            if (e.key === "Escape") {
              setDraft(String(value));
              setEditing(false);
            }
          }}
          className={cn(
            "flex-1 min-w-0 w-full bg-transparent text-center font-mono tabular-nums outline-none px-1",
            dims.text,
          )}
          aria-label={ariaLabel}
        />
      ) : (
        <button
          type="button"
          tabIndex={0}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onDoubleClick={() => setEditing(true)}
          onFocus={(e) => {
            // make sure keyboard arrows still work without entering edit mode
            e.currentTarget.focus();
          }}
          onKeyDown={onKeyDown}
          className={cn(
            "flex-1 min-w-0 inline-flex items-center justify-center font-mono tabular-nums select-none cursor-ew-resize",
            "hover:bg-white/5 focus:outline-none focus:bg-accent/10",
            dims.text,
          )}
          aria-label={ariaLabel}
        >
          {value}
          {suffix && <span className="ml-0.5 text-white/40">{suffix}</span>}
        </button>
      )}

      <button
        type="button"
        aria-label="increment"
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          (e.target as HTMLElement).setPointerCapture(e.pointerId);
          startRepeat(1, e.shiftKey);
        }}
        onPointerUp={stopRepeat}
        onPointerLeave={stopRepeat}
        onPointerCancel={stopRepeat}
        className={cn(
          dims.btn,
          "flex items-center justify-center text-white/60 hover:text-white hover:bg-white/5 transition-colors",
          "border-l border-white/10",
        )}
      >
        <Plus className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
