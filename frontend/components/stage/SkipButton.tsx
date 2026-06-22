"use client";
/**
 * SkipButton — bottom-right "Skip intro" pill shown on the Landing page.
 */
import { motion } from "motion/react";
import { ArrowRight } from "lucide-react";

export function SkipButton({ onSkip }: { onSkip: () => void }) {
  return (
    <motion.button
      type="button"
      onClick={onSkip}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.6, duration: 0.6 }}
      className="absolute bottom-8 right-8 z-20 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-5 py-2.5 text-xs uppercase tracking-[0.2em] text-white/80 backdrop-blur hover:bg-white/10 hover:border-white/30 hover:text-white transition-all"
    >
      Skip Intro
      <ArrowRight className="h-3.5 w-3.5" />
    </motion.button>
  );
}
