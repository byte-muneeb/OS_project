"use client";
/**
 * EditableBlock — wraps a positioned block inside the OS Architect
 * diagram. When `useLayout().editMode` is true, shows a drag-handle bar
 * at the top and 4 corner resize handles. Drag → updates (x, y). Resize
 * → updates (w, h). All writes go through `useLayout().setBlock`.
 */
import { useRef } from "react";
import { useLayout, type BlockId, type BlockRect } from "@/lib/layout-store";

interface EditableBlockProps {
  id: BlockId;
  anchorRef: (el: HTMLDivElement | null) => void;
  children: React.ReactNode;
}

const MIN_W = 100;
const MIN_H = 60;
const FALLBACK_RECT: BlockRect = { x: 0, y: 0, w: MIN_W, h: MIN_H };

type Corner = "nw" | "ne" | "sw" | "se";

export function EditableBlock({ id, anchorRef, children }: EditableBlockProps) {
  const rect = useLayout((s) => s.layout[id]) ?? FALLBACK_RECT;
  const editMode = useLayout((s) => s.editMode);
  const setBlock = useLayout((s) => s.setBlock);

  const elRef = useRef<HTMLDivElement | null>(null);
  const setRefs = (el: HTMLDivElement | null) => {
    elRef.current = el;
    anchorRef(el);
  };

  const startDrag = (mode: "move" | Corner) => (e: React.PointerEvent) => {
    if (!editMode) return;
    e.stopPropagation();
    e.preventDefault();
    const sx = e.clientX;
    const sy = e.clientY;
    const r: BlockRect = { ...rect };
    const onMove = (ev: PointerEvent) => {
      const dx = ev.clientX - sx;
      const dy = ev.clientY - sy;
      if (mode === "move") {
        setBlock(id, { x: Math.round(r.x + dx), y: Math.round(r.y + dy) });
        return;
      }
      let { x, y, w, h } = r;
      if (mode.includes("e")) w = Math.max(MIN_W, r.w + dx);
      if (mode.includes("s")) h = Math.max(MIN_H, r.h + dy);
      if (mode.includes("w")) {
        const nw = Math.max(MIN_W, r.w - dx);
        x = r.x + (r.w - nw);
        w = nw;
      }
      if (mode.includes("n")) {
        const nh = Math.max(MIN_H, r.h - dy);
        y = r.y + (r.h - nh);
        h = nh;
      }
      setBlock(id, {
        x: Math.round(x),
        y: Math.round(y),
        w: Math.round(w),
        h: Math.round(h),
      });
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  return (
    <div
      ref={setRefs}
      className="absolute"
      style={{
        left: rect.x,
        top: rect.y,
        width: rect.w,
        height: rect.h,
        outline: editMode ? "1px dashed #f97316aa" : undefined,
        outlineOffset: editMode ? 2 : 0,
        transition: editMode
          ? "none"
          : "left 220ms, top 220ms, width 220ms, height 220ms",
      }}
    >
      {editMode && (
        <>
          <div
            onPointerDown={startDrag("move")}
            className="absolute -top-5 left-0 right-0 h-5 flex items-center justify-between px-1.5 cursor-move"
            style={{
              background: "#f9731622",
              border: "1px solid #f9731677",
              borderBottom: "none",
              fontFamily: "var(--font-mono, ui-monospace, monospace)",
              fontSize: 9,
              color: "#f97316",
              userSelect: "none",
              letterSpacing: 0.5,
              textTransform: "uppercase",
            }}
          >
            <span>⠿ {id}</span>
            <span>
              {rect.w}×{rect.h}
            </span>
          </div>

          {(["nw", "ne", "sw", "se"] as Corner[]).map((c) => (
            <div
              key={c}
              onPointerDown={startDrag(c)}
              className="absolute w-2.5 h-2.5"
              style={{
                left: c.includes("w") ? -5 : undefined,
                right: c.includes("e") ? -5 : undefined,
                top: c.includes("n") ? -5 : undefined,
                bottom: c.includes("s") ? -5 : undefined,
                background: "#f97316",
                cursor:
                  c === "nw" || c === "se" ? "nwse-resize" : "nesw-resize",
                zIndex: 5,
              }}
            />
          ))}
        </>
      )}

      <div className="w-full h-full overflow-hidden">{children}</div>
    </div>
  );
}
