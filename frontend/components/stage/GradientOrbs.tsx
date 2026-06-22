"use client";
/**
 * GradientOrbs — three large blurred CSS blobs that drift slowly across
 * the screen. Pure CSS — no JS animation cost. Adds the "nebula" feel.
 */
import { motion } from "motion/react";

const ORBS = [
  { color: "rgba(99, 102, 241, 0.35)", size: 720, top: "-20%", left: "-10%", duration: 28 },
  { color: "rgba(236, 72, 153, 0.22)", size: 600, bottom: "-25%", right: "-15%", duration: 36 },
  { color: "rgba(6, 182, 212, 0.20)", size: 540, top: "30%", right: "20%", duration: 44 },
];

export function GradientOrbs() {
  return (
    <div aria-hidden className="absolute inset-0 overflow-hidden pointer-events-none">
      {ORBS.map((o, i) => (
        <motion.div
          key={i}
          className="absolute rounded-full"
          style={{
            width: o.size,
            height: o.size,
            top: o.top,
            left: o.left,
            right: o.right,
            bottom: o.bottom,
            background: `radial-gradient(circle, ${o.color} 0%, transparent 70%)`,
            filter: "blur(80px)",
          }}
          animate={{
            x: [0, 40, -30, 20, 0],
            y: [0, -30, 25, -10, 0],
            scale: [1, 1.08, 0.95, 1.04, 1],
          }}
          transition={{
            duration: o.duration,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />
      ))}
    </div>
  );
}
