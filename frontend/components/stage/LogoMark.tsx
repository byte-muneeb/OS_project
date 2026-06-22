"use client";
/**
 * LogoMark — an animated SVG of a CPU surrounded by orbiting circuit
 * traces. Used as the focal element on the Landing page and the small
 * brand mark on the Input / Simulation pages.
 */
import { motion } from "motion/react";

export function LogoMark({ size = 120, glow = true }: { size?: number; glow?: boolean }) {
  return (
    <div
      className="relative"
      style={{ width: size, height: size }}
    >
      {glow && (
        <motion.div
          className="absolute inset-0 rounded-full"
          style={{
            background:
              "radial-gradient(circle, rgba(99,102,241,0.55) 0%, transparent 65%)",
            filter: "blur(20px)",
          }}
          animate={{ scale: [1, 1.12, 1], opacity: [0.55, 0.85, 0.55] }}
          transition={{ duration: 3.5, repeat: Infinity, ease: "easeInOut" }}
        />
      )}
      <svg
        viewBox="0 0 100 100"
        className="relative w-full h-full"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="cpu-grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#a5b4fc" />
            <stop offset="100%" stopColor="#ec4899" />
          </linearGradient>
          <linearGradient id="ring-grad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#6366f1" stopOpacity="0" />
            <stop offset="50%" stopColor="#a5b4fc" stopOpacity="1" />
            <stop offset="100%" stopColor="#6366f1" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Outer rotating ring */}
        <motion.g
          style={{ originX: "50px", originY: "50px" }}
          animate={{ rotate: 360 }}
          transition={{ duration: 24, repeat: Infinity, ease: "linear" }}
        >
          <circle
            cx="50"
            cy="50"
            r="42"
            fill="none"
            stroke="url(#ring-grad)"
            strokeWidth="0.6"
            strokeDasharray="3 6"
          />
        </motion.g>

        {/* Inner reverse ring */}
        <motion.g
          style={{ originX: "50px", originY: "50px" }}
          animate={{ rotate: -360 }}
          transition={{ duration: 16, repeat: Infinity, ease: "linear" }}
        >
          <circle cx="50" cy="50" r="34" fill="none" stroke="#a5b4fc" strokeOpacity="0.25" strokeWidth="0.4" />
        </motion.g>

        {/* CPU square */}
        <rect
          x="32"
          y="32"
          width="36"
          height="36"
          rx="4"
          fill="url(#cpu-grad)"
          opacity="0.18"
          stroke="url(#cpu-grad)"
          strokeWidth="1.2"
        />
        {/* Inner core */}
        <rect x="40" y="40" width="20" height="20" rx="2" fill="url(#cpu-grad)" opacity="0.8" />
        <text
          x="50"
          y="54"
          textAnchor="middle"
          fontSize="9"
          fontFamily="ui-monospace, monospace"
          fill="white"
          fontWeight="700"
          letterSpacing="0.5"
        >
          OS
        </text>

        {/* CPU pins */}
        {[34, 42, 50, 58, 66].map((p) => (
          <g key={p}>
            <line x1={p} y1="28" x2={p} y2="32" stroke="#a5b4fc" strokeWidth="0.8" />
            <line x1={p} y1="68" x2={p} y2="72" stroke="#a5b4fc" strokeWidth="0.8" />
            <line x1="28" y1={p} x2="32" y2={p} stroke="#a5b4fc" strokeWidth="0.8" />
            <line x1="68" y1={p} x2="72" y2={p} stroke="#a5b4fc" strokeWidth="0.8" />
          </g>
        ))}

        {/* Orbiting dot */}
        <motion.g
          style={{ originX: "50px", originY: "50px" }}
          animate={{ rotate: 360 }}
          transition={{ duration: 6, repeat: Infinity, ease: "linear" }}
        >
          <circle cx="92" cy="50" r="1.6" fill="#ec4899">
            <animate attributeName="r" values="1.6;2.4;1.6" dur="1.4s" repeatCount="indefinite" />
          </circle>
        </motion.g>
      </svg>
    </div>
  );
}
