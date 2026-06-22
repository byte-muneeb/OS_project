"use client";
/**
 * TypedTitle — character-by-character reveal driven by GSAP.
 *
 * Splits the title into individual span chars and staggers their
 * opacity+y from a starting offset, then keeps a tasteful gradient
 * sweep across the final text.
 */
import { useEffect, useRef } from "react";
import { gsap } from "gsap";

export function TypedTitle({
  text,
  delay = 0,
  className = "",
}: {
  text: string;
  delay?: number;
  className?: string;
}) {
  const ref = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (!ref.current) return;
    const chars = ref.current.querySelectorAll<HTMLSpanElement>("[data-ch]");
    gsap.fromTo(
      chars,
      { opacity: 0, y: 20, filter: "blur(8px)" },
      {
        opacity: 1,
        y: 0,
        filter: "blur(0px)",
        duration: 0.6,
        stagger: 0.025,
        ease: "power3.out",
        delay,
      },
    );
  }, [text, delay]);

  return (
    <h1
      ref={ref}
      className={`text-glow font-semibold tracking-tight ${className}`}
      style={{
        backgroundImage:
          "linear-gradient(90deg, #f8fafc 0%, #c7d2fe 40%, #f0abfc 70%, #f8fafc 100%)",
        WebkitBackgroundClip: "text",
        WebkitTextFillColor: "transparent",
        backgroundSize: "200% 100%",
      }}
    >
      {text.split("").map((ch, i) => (
        <span
          key={i}
          data-ch
          style={{ display: "inline-block", whiteSpace: "pre" }}
        >
          {ch}
        </span>
      ))}
    </h1>
  );
}
