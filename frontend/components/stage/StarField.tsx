"use client";
/**
 * StarField — full-screen canvas particle field used as the base layer
 * of the cinematic background. Renders at requestAnimationFrame, pauses
 * when the page is hidden, and is fully GPU-accelerated.
 */
import { useEffect, useRef } from "react";

interface Particle {
  x: number;
  y: number;
  z: number; // depth (0..1) — controls size + speed + opacity
  vx: number;
  vy: number;
  twinkleSeed: number;
}

export function StarField({
  density = 0.00018,
  baseHue = 230, // bluish-purple
}: {
  density?: number;
  baseHue?: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let particles: Particle[] = [];
    let raf = 0;
    let lastTs = performance.now();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      const { innerWidth: w, innerHeight: h } = window;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.scale(dpr, dpr);
      const target = Math.max(40, Math.floor(w * h * density));
      particles = Array.from({ length: target }, () => spawn(w, h));
    };

    const spawn = (w: number, h: number): Particle => {
      const z = Math.random();
      return {
        x: Math.random() * w,
        y: Math.random() * h,
        z,
        vx: (Math.random() - 0.5) * 0.06 * (0.4 + z),
        vy: (Math.random() - 0.5) * 0.06 * (0.4 + z),
        twinkleSeed: Math.random() * Math.PI * 2,
      };
    };

    const tick = (ts: number) => {
      const dt = Math.min(48, ts - lastTs);
      lastTs = ts;
      const w = window.innerWidth;
      const h = window.innerHeight;

      // Trail / dim effect
      ctx.fillStyle = "rgba(7, 7, 11, 0.28)";
      ctx.fillRect(0, 0, w, h);

      for (const p of particles) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.x < -10) p.x = w + 10;
        if (p.x > w + 10) p.x = -10;
        if (p.y < -10) p.y = h + 10;
        if (p.y > h + 10) p.y = -10;

        const twinkle = 0.5 + 0.5 * Math.sin(ts / 700 + p.twinkleSeed);
        const r = 0.5 + p.z * 1.4;
        const alpha = (0.15 + p.z * 0.7) * twinkle;

        ctx.beginPath();
        ctx.fillStyle = `hsla(${baseHue + p.z * 40}, 90%, ${60 + p.z * 25}%, ${alpha})`;
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fill();
      }

      raf = requestAnimationFrame(tick);
    };

    resize();
    window.addEventListener("resize", resize);
    raf = requestAnimationFrame(tick);

    const onVis = () => {
      if (document.hidden) {
        cancelAnimationFrame(raf);
      } else {
        lastTs = performance.now();
        raf = requestAnimationFrame(tick);
      }
    };
    document.addEventListener("visibilitychange", onVis);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [density, baseHue]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className="absolute inset-0 pointer-events-none"
    />
  );
}
