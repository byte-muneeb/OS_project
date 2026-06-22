"use client";
/**
 * AutoAdvanceBar — thin progress line at the very bottom of the Landing
 * page that fills over `durationMs` and then calls `onComplete`.
 */
import { motion } from "motion/react";
import { useEffect } from "react";

export function AutoAdvanceBar({
  durationMs,
  onComplete,
}: {
  durationMs: number;
  onComplete: () => void;
}) {
  useEffect(() => {
    const id = setTimeout(onComplete, durationMs);
    return () => clearTimeout(id);
  }, [durationMs, onComplete]);

  return (
    <div className="absolute bottom-0 left-0 right-0 h-[3px] bg-white/5 overflow-hidden">
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: "100%" }}
        transition={{ duration: durationMs / 1000, ease: "linear" }}
        className="h-full"
        style={{
          background:
            "linear-gradient(90deg, #6366f1 0%, #ec4899 50%, #06b6d4 100%)",
          boxShadow: "0 0 14px rgba(99,102,241,0.6)",
        }}
      />
    </div>
  );
}
