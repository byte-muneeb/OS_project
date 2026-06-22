"use client";
/**
 * SchedulerArrow — pure SVG primitive rendered inside the diagram's
 * shared overlay <svg>.
 *
 *   - Always visible: a thin 1px stroke + small uppercase base label.
 *   - When `recent` event fires within `windowMs` of real time, the
 *     stroke thickens + recolors to `accent`, and the label swaps to
 *     "VERB PID" in the pid color.
 *   - No more sliding ghost PCB — process cards FLIP between queues
 *     via Motion's <LayoutGroup>, so the arrow is just a "channel".
 *
 * Geometry: pass `from`/`to` in SVG (= parent container) coordinates.
 * For dashed return paths, set `dashed`. For curved paths, set `curve`
 * to a small offset that lifts the midpoint perpendicular to the chord.
 */
import { useEffect, useState } from "react";
import type { SchedulerEvent } from "@/lib/types";
import { colorForPid } from "@/lib/colors";

interface SchedulerArrowProps {
  from: { x: number; y: number };
  to: { x: number; y: number };
  baseLabel: string;
  verb?: string;
  recent?: SchedulerEvent | null;
  /** Real wall-clock window during which the arrow stays "active" (ms). */
  windowMs?: number;
  accent?: string;
  dashed?: boolean;
  /** Perpendicular lift for the midpoint (pixels). 0 = straight. */
  curve?: number;
  /** Position of label along the arrow (0..1). Default 0.5. */
  labelAt?: number;
  /** Whether to render the mid-point label node. Default true. Set false for
   *  the second segment of a 2-segment arrow that passes through a SchedulerBox. */
  showNode?: boolean;
}

export function SchedulerArrow({
  from,
  to,
  baseLabel,
  verb,
  recent,
  windowMs = 1200,
  accent = "#f97316",
  dashed = false,
  curve = 0,
  labelAt = 0.5,
  showNode = true,
}: SchedulerArrowProps) {
  const eventKey = recent ? `${recent.time}-${recent.type}-${recent.pid ?? ""}` : "";
  // Track the LAST event we saw + its real-time expiry. This keeps the
  // arrow lit for a guaranteed wall-clock window even if `recent` later
  // becomes null because the parent's sim-time window slipped past.
  const [litEvent, setLitEvent] = useState<SchedulerEvent | null>(null);

  useEffect(() => {
    if (!recent) return;
    setLitEvent(recent);
    const id = setTimeout(() => setLitEvent(null), windowMs);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventKey, windowMs]);

  const lit = litEvent != null;
  const eventForLabel = litEvent ?? recent ?? null;

  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = Math.sqrt(dx * dx + dy * dy) || 1;

  const nx = -dy / len;
  const ny = dx / len;
  const mx = from.x + dx * 0.5 + nx * curve;
  const my = from.y + dy * 0.5 + ny * curve;

  const path =
    curve === 0
      ? `M ${from.x} ${from.y} L ${to.x} ${to.y}`
      : `M ${from.x} ${from.y} Q ${mx} ${my} ${to.x} ${to.y}`;

  const t = labelAt;
  const labelX =
    curve === 0
      ? from.x + dx * t
      : (1 - t) * (1 - t) * from.x + 2 * (1 - t) * t * mx + t * t * to.x;
  const labelY =
    curve === 0
      ? from.y + dy * t
      : (1 - t) * (1 - t) * from.y + 2 * (1 - t) * t * my + t * t * to.y;

  const tipDx = curve === 0 ? dx : to.x - mx;
  const tipDy = curve === 0 ? dy : to.y - my;
  const tipAngle = (Math.atan2(tipDy, tipDx) * 180) / Math.PI;

  const ghostPid = lit && eventForLabel?.pid ? eventForLabel.pid : null;
  const ghostColor = ghostPid ? colorForPid(ghostPid) : accent;
  const contextText =
    lit && eventForLabel
      ? `${(verb ?? eventForLabel.type.replace("_", " ")).toUpperCase()}${eventForLabel.pid ? ` ${eventForLabel.pid}` : ""}`
      : null;

  const stroke = lit ? accent : "#4a4a55";
  const strokeWidth = lit ? 2.5 : 1.5;

  return (
    <g pointerEvents="none">
      <path
        d={path}
        fill="none"
        stroke={stroke}
        strokeWidth={strokeWidth}
        strokeDasharray={dashed ? "4 4" : undefined}
        style={{
          filter: lit ? `drop-shadow(0 0 4px ${accent}aa)` : undefined,
          transition: "stroke 200ms, stroke-width 200ms, filter 200ms",
        }}
      />
      <g transform={`translate(${to.x} ${to.y}) rotate(${tipAngle})`}>
        <polygon
          points="-9,-4 0,0 -9,4"
          fill={stroke}
          style={{ transition: "fill 200ms" }}
        />
      </g>

      {/* Scheduler "node" — the labelled box the arrow visually passes
          through. Drawn as a rect + text so it always sits ON the line.
          Hidden on second segments of 2-segment arrows (showNode=false). */}
      {showNode && (
        <SchedulerNode
          cx={labelX}
          cy={labelY}
          text={contextText ?? baseLabel}
          active={lit}
          accent={accent}
          textColor={contextText ? ghostColor : "#9c9690"}
        />
      )}
    </g>
  );
}

function SchedulerNode({
  cx,
  cy,
  text,
  active,
  accent,
  textColor,
}: {
  cx: number;
  cy: number;
  text: string;
  active: boolean;
  accent: string;
  textColor: string;
}) {
  // Width grows with text length; height is fixed.
  const w = Math.max(70, Math.min(160, text.length * 6.4 + 14));
  const h = 18;
  const x = cx - w / 2;
  const y = cy - h / 2;

  return (
    <g pointerEvents="none">
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={3}
        ry={3}
        fill="#0a0a0c"
        stroke={active ? accent : "#3a3a44"}
        strokeWidth={active ? 1.5 : 1}
        style={{
          filter: active ? `drop-shadow(0 0 6px ${accent}88)` : undefined,
          transition: "stroke 200ms, filter 200ms, stroke-width 200ms",
        }}
      />
      <text
        x={cx}
        y={cy + 3.5}
        textAnchor="middle"
        fontSize={active ? 10 : 9}
        fontWeight={active ? 700 : 500}
        letterSpacing={active ? 0.4 : 0.8}
        fontFamily="var(--font-mono, ui-monospace, monospace)"
        fill={textColor}
        style={{ transition: "fill 200ms, font-size 200ms" }}
      >
        {text}
      </text>
    </g>
  );
}
