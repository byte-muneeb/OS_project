"use client";
import { motion } from "motion/react";
import { colorForPid } from "@/lib/colors";

interface ProcessCardProps {
  pid: string;
  burst?: number;
  remaining?: number;
  priority?: number;
  size?: "sm" | "md";
  pulsing?: boolean;
}

export function ProcessCard({
  pid,
  burst,
  remaining,
  priority,
  size = "md",
  pulsing = false,
}: ProcessCardProps) {
  const color = colorForPid(pid);
  const pct = burst && remaining != null ? Math.max(0, Math.min(1, (burst - remaining) / burst)) : 0;

  return (
    <motion.div
      layout
      layoutId={`card-${pid}`}
      initial={{ opacity: 0, scale: 0.85 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.85 }}
      transition={{ type: "spring", stiffness: 320, damping: 28 }}
      className={`relative overflow-hidden rounded-[0.9rem] border bg-card/75 flex flex-col ${
        size === "sm" ? "h-12 w-12 p-1" : "h-16 w-20 p-2"
      }`}
      style={{
        boxShadow: pulsing
          ? `0 0 20px ${color}66, 0 0 42px ${color}33`
          : `0 0 10px ${color}22`,
        borderColor: `${color}66`,
      }}
    >
      {pulsing && (
        <motion.div
          aria-hidden
          className="absolute inset-0 pointer-events-none"
          style={{ background: `radial-gradient(circle at 50% 50%, ${color}33, transparent 70%)` }}
          animate={{ opacity: [0.4, 0.9, 0.4] }}
          transition={{ duration: 1.4, repeat: Infinity }}
        />
      )}
      <div className="relative flex flex-col flex-1 justify-between">
        <span className={`font-mono font-semibold ${size === "sm" ? "text-[10px]" : "text-sm"}`} style={{ color }}>
          {pid}
        </span>
        {size === "md" && (
          <>
            {burst != null && (
              <div className="flex items-center gap-1 text-[9px] text-muted-foreground">
                <span>BT</span>
                <span className="font-mono">{burst}</span>
              </div>
            )}
            {priority != null && (
              <div className="text-[9px] text-muted-foreground">P:{priority}</div>
            )}
          </>
        )}
      </div>
      {burst != null && remaining != null && (
        <div className="absolute bottom-0 left-0 h-0.5 w-full bg-muted/80">
          <motion.div
            className="h-full"
            style={{ background: color }}
            initial={{ width: 0 }}
            animate={{ width: `${pct * 100}%` }}
            transition={{ duration: 0.25 }}
          />
        </div>
      )}
    </motion.div>
  );
}
