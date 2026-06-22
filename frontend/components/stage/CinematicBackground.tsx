"use client";
/**
 * CinematicBackground — the persistent atmosphere behind every page.
 *
 * Magazine-editorial style: warm-black canvas + grain + extremely
 * faint blueprint coordinate grid + corner viewfinder brackets.
 * No orbs, no starfield, no nebulae. Restraint is the design.
 */
import { motion } from "motion/react";

export function CinematicBackground({ dim = false }: { dim?: boolean }) {
  return (
    <>
      <div className="fixed inset-0 -z-10 overflow-hidden grain bg-blueprint">
        <div className="absolute inset-0 bg-background" />
        <div
          aria-hidden
          className="absolute inset-0 bg-blueprint-soft opacity-40"
          style={{ maskImage: "linear-gradient(180deg, rgba(0,0,0,0.9), transparent 85%)" }}
        />
        <motion.div
          aria-hidden
          className="scene-orb"
          style={{
            left: "-8%",
            top: "14%",
            width: 320,
            height: 320,
            background: "radial-gradient(circle, rgba(56, 189, 248, 0.32), transparent 70%)",
          }}
          animate={{ x: [0, 28, -12, 0], y: [0, -18, 8, 0], scale: [1, 1.06, 0.96, 1] }}
          transition={{ duration: 20, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          aria-hidden
          className="scene-orb"
          style={{
            right: "-6%",
            top: "8%",
            width: 360,
            height: 360,
            background: "radial-gradient(circle, rgba(192, 132, 252, 0.26), transparent 70%)",
          }}
          animate={{ x: [0, -24, 16, 0], y: [0, 20, -12, 0], scale: [1, 0.98, 1.04, 1] }}
          transition={{ duration: 24, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          aria-hidden
          className="scene-orb"
          style={{
            left: "32%",
            bottom: "-14%",
            width: 420,
            height: 420,
            background: "radial-gradient(circle, rgba(251, 191, 36, 0.18), transparent 72%)",
          }}
          animate={{ x: [0, 12, -18, 0], y: [0, -8, 16, 0], scale: [1, 1.03, 0.99, 1] }}
          transition={{ duration: 28, repeat: Infinity, ease: "easeInOut" }}
        />
        <div
          aria-hidden
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "radial-gradient(ellipse at 50% 30%, transparent 55%, rgba(0,0,0,0.6) 100%)",
          }}
        />
        <div aria-hidden className="scene-scanline" />
        <motion.div
          aria-hidden
          className="absolute inset-0 bg-black pointer-events-none"
          animate={{ opacity: dim ? 0.28 : 0 }}
          transition={{ duration: 0.6 }}
        />
      </div>
      {/* Viewfinder corner brackets — frame the canvas */}
      <div className="viewfinder">
        <div className="viewfinder-inner h-full w-full" />
      </div>
    </>
  );
}
