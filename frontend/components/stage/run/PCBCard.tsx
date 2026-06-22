"use client";
/**
 * PCBCard — visual Process Control Block. Rendered everywhere a process
 * appears on screen (job pool, queues, CPU). Three sizes:
 *
 *   default  — used inside queues. PID + remaining/burst progress + chips.
 *   small    — used in compact lists (terminated tray, job pool).
 *   ghost    — used as a flying "in-transit" pill on a scheduler arrow.
 *
 * Uses Motion `layoutId={"pcb-" + pid}` so the same PCB animates as it
 * moves between parents (FLIP). PID is the stable identity.
 */
import { motion } from "motion/react";
import { colorForPid } from "@/lib/colors";

const fmtNum = (n: number) =>
  Number.isInteger(n) ? String(n) : n.toFixed(1);

interface PCBCardProps {
  pid: string;
  burst?: number;
  remaining?: number;
  priority?: number;
  queueNumber?: number;
  size?: "default" | "ghost" | "small";
  highlight?: boolean;
  showPriority?: boolean;
  showQueue?: boolean;
  ioTotal?: number;
  onClick?: () => void;
}

export function PCBCard({
  pid,
  burst,
  remaining,
  priority,
  queueNumber,
  size = "default",
  highlight = false,
  showPriority = false,
  showQueue = false,
  ioTotal = 0,
  onClick,
}: PCBCardProps) {
  const color = colorForPid(pid);
  const progress =
    burst != null && remaining != null
      ? Math.max(0, Math.min(1, (burst - remaining) / burst))
      : 0;

  if (size === "ghost") {
    return (
      <div
        className="inline-flex items-center gap-1.5 px-2 py-1 rounded-full"
        style={{
          background: "rgba(10,10,12,0.85)",
          border: `1px solid ${color}`,
          boxShadow: `0 0 10px ${color}88`,
        }}
      >
        <span
          className="h-2 w-2 rounded-full shrink-0"
          style={{ background: color, boxShadow: `0 0 6px ${color}` }}
        />
        <span className="font-mono text-[10px] font-bold" style={{ color }}>
          {pid}
        </span>
      </div>
    );
  }

  if (size === "small") {
    return (
      <motion.button
        layoutId={`pcb-${pid}`}
        onClick={onClick}
        className="inline-flex items-center gap-1 px-1.5 py-0.5 hairline shrink-0"
        style={{
          background: highlight ? `${color}22` : "rgba(10,10,12,0.7)",
          borderColor: highlight ? color : "#2e2a26",
          boxShadow: highlight ? `0 0 8px ${color}88` : "none",
          transition: "box-shadow 200ms, background 200ms, border-color 200ms",
        }}
      >
        <span
          className="h-1.5 w-1.5 rounded-full"
          style={{ background: color }}
        />
        <span className="font-mono text-[10px] font-semibold" style={{ color }}>
          {pid}
        </span>
      </motion.button>
    );
  }

  // default
  return (
    <motion.button
      layoutId={`pcb-${pid}`}
      onClick={onClick}
      whileHover={{ y: -2 }}
      className="inline-flex flex-col items-stretch text-left shrink-0 cursor-pointer hairline"
      style={{
        background: highlight
          ? `linear-gradient(180deg, ${color}22, ${color}10)`
          : "rgba(10,10,12,0.75)",
        borderColor: highlight ? color : "#2e2a26",
        boxShadow: highlight ? `0 0 14px ${color}99` : "none",
        minWidth: 78,
        transition: "box-shadow 200ms, background 200ms, border-color 200ms",
      }}
    >
      <div
        className="flex items-center justify-between px-2 py-1 border-b"
        style={{ borderColor: highlight ? `${color}66` : "#1d1d23" }}
      >
        <span className="inline-flex items-center gap-1">
          <span
            className="h-1.5 w-1.5 rounded-full"
            style={{ background: color, boxShadow: `0 0 6px ${color}` }}
          />
          <span
            className="font-mono text-[11px] font-bold"
            style={{ color }}
          >
            {pid}
          </span>
        </span>
        {burst != null && (
          <span className="label-num text-[9px] text-muted-foreground">
            {fmtNum(remaining ?? burst)}/{burst}
          </span>
        )}
      </div>

      <div className="px-2 py-1 space-y-1">
        {burst != null && (
          <div className="h-1 bg-white/5 overflow-hidden">
            <div
              className="h-full"
              style={{
                width: `${progress * 100}%`,
                background: color,
                transition: "width 220ms ease",
              }}
            />
          </div>
        )}
        <div className="flex items-center gap-1 flex-wrap">
          {showPriority && priority != null && (
            <span className="label-num text-[8px] px-1 hairline">
              pri {priority}
            </span>
          )}
          {showQueue && queueNumber != null && (
            <span className="label-num text-[8px] px-1 hairline">
              q{queueNumber}
            </span>
          )}
          {ioTotal > 0 && (
            <span
              className="label-num text-[8px] px-1 hairline"
              style={{ color: "#fcd34d", borderColor: "#fcd34d44" }}
            >
              i/o
            </span>
          )}
        </div>
      </div>
    </motion.button>
  );
}
