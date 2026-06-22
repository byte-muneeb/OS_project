"use client";
/**
 * QueueLane — horizontal FIFO of PCB cards (Ready/Wait/etc).
 *
 * Renders an ordered row of PCBCards using Motion's `AnimatePresence`
 * with `popLayout` so when a PCB is removed from this lane and added to
 * another (matching `layoutId={"pcb-" + pid}`), it animates between
 * lanes via FLIP — this is what makes the diagram feel alive.
 *
 * The lane itself never moves; only the cards inside it shuffle.
 *
 * Props:
 *   title         lane label (e.g. "Ready Queue").
 *   subtitle      optional sub-label (e.g. "FIFO · in primary memory").
 *   pids          ordered list of PIDs currently in this lane.
 *   accent        accent color for the title underline + count chip.
 *   cardSize      default | small — passed to PCBCard.
 *   emptyHint     placeholder copy when pids is empty.
 *   hideWhenEmpty if true, lane collapses to zero height when empty.
 *   showCount     show "n / cap" chip top-right.
 *   capacity      cap shown next to count.
 *   showPriority  pass through to PCBCard (for Priority algorithm).
 *   showQueue     pass through to PCBCard (for MLQ).
 *   cpuUsedByPid  derived map of pid -> cpu time used, used to display
 *                 a progress bar inside each PCBCard.
 *   ioCountByPid  pid -> total #io_requests, used to flag i/o on card.
 *   onPCBClick    forwarded to each PCBCard so parent can open PCB drawer.
 */
import { AnimatePresence, motion } from "motion/react";
import { PCBCard } from "./PCBCard";
import { useSim } from "@/lib/store";

interface QueueLaneProps {
  title: string;
  subtitle?: string;
  pids: string[];
  accent?: string;
  cardSize?: "default" | "small";
  emptyHint?: string;
  hideWhenEmpty?: boolean;
  showCount?: boolean;
  capacity?: number;
  showPriority?: boolean;
  showQueue?: boolean;
  cpuUsedByPid?: Record<string, number>;
  ioCountByPid?: Record<string, number>;
  onPCBClick?: (pid: string) => void;
}

export function QueueLane({
  title,
  subtitle,
  pids,
  accent = "#f97316",
  cardSize = "default",
  emptyHint = "empty",
  hideWhenEmpty = false,
  showCount = true,
  capacity,
  showPriority = false,
  showQueue = false,
  cpuUsedByPid,
  ioCountByPid,
  onPCBClick,
}: QueueLaneProps) {
  const processes = useSim((s) => s.processes);
  const byPid = new Map(processes.map((p) => [p.pid, p]));

  if (hideWhenEmpty && pids.length === 0) return null;

  return (
    <div className="flex flex-col gap-1.5 min-w-0">
      <div className="flex items-baseline gap-2">
        <span
          className="label-mono text-[10px] uppercase tracking-wider"
          style={{ color: accent }}
        >
          {title}
        </span>
        {showCount && pids.length > 0 && (
          <span
            className="ml-auto label-num text-[9px]"
            style={{ color: accent }}
          >
            {pids.length}
            {capacity != null && capacity > 0 ? `/${capacity}` : ""}
          </span>
        )}
      </div>

      <div
        className="px-1.5 py-1.5 min-h-[52px] flex items-center gap-1.5 overflow-x-auto border-l-2"
        style={{ borderColor: `${accent}66` }}
      >
        <AnimatePresence mode="popLayout">
          {pids.length === 0 && (
            <motion.span
              key="__empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.4 }}
              exit={{ opacity: 0 }}
              className="label-mono text-[10px] text-muted-foreground px-2"
            >
              {emptyHint}
            </motion.span>
          )}
          {pids.map((pid) => {
            const p = byPid.get(pid);
            const burst = p?.burst_time;
            const used = cpuUsedByPid?.[pid] ?? 0;
            const remaining =
              burst != null ? Math.max(0, burst - used) : undefined;
            return (
              <PCBCard
                key={pid}
                pid={pid}
                burst={burst}
                remaining={remaining}
                priority={p?.priority}
                queueNumber={p?.queue_number}
                size={cardSize}
                showPriority={showPriority}
                showQueue={showQueue}
                ioTotal={ioCountByPid?.[pid] ?? p?.io_requests?.length ?? 0}
                onClick={onPCBClick ? () => onPCBClick(pid) : undefined}
              />
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
}
