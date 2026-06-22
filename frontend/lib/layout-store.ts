"use client";
/**
 * Layout store for the OS Architect diagram + page sections.
 *
 * DIAGRAM BLOCKS
 * Blocks live in a virtual 1440×600 canvas with absolute (x, y, w, h)
 * coordinates. The user can enter `editMode` to drag/resize blocks; the
 * resulting layout is persisted to localStorage under
 * `os-architect-layout`. To make the user's edit permanent in the
 * codebase, copy the JSON via the toolbar button and paste it as the
 * new `DEFAULT_LAYOUT` below.
 *
 * PAGE SECTIONS
 * `sections` stores the pixel heights of the Gantt strip and Scheduler
 * panel in the simulation page main scene. Both shrink/grow via drag
 * handles that appear in editMode; the diagram area (flex-1) takes
 * whatever space is left.
 */
import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface BlockRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type BlockId =
  | "job"
  | "new"
  | "ready"
  | "cpu"
  | "term"
  | "wait"
  | "suspReady"
  | "suspWait"
  | "jobSched"
  | "lts"
  | "sts"
  | "ioMgr"
  | "mts";

export const CANVAS = { w: 1440, h: 700 } as const;

export const DEFAULT_LAYOUT_DEEP: Record<BlockId, BlockRect> = {
  // ── Row 1: Main horizontal pipeline (y 36–198) ───────────────────────
  // Each scheduler node centres in the 108px gap between adjacent state blocks
  // (20px clearance on each side). All state-block cy ≈ 117.
  job:       { x: 20,   y: 40,  w: 150, h: 155 },
  new:       { x: 278,  y: 40,  w: 150, h: 155 },
  ready:     { x: 536,  y: 36,  w: 220, h: 162 },
  cpu:       { x: 866,  y: 36,  w: 200, h: 162 },
  term:      { x: 1190, y: 40,  w: 175, h: 155 },
  // ── Scheduler nodes (sit on flow arrows, cy = 118) ───────────────────
  jobSched:  { x: 190,  y: 86,  w: 68,  h: 64  },
  lts:       { x: 448,  y: 86,  w: 68,  h: 64  },
  sts:       { x: 776,  y: 86,  w: 70,  h: 64  },
  // ── I/O path: ioMgr vertically between CPU-bottom and Wait-top ───────
  ioMgr:     { x: 908,  y: 216, w: 80,  h: 66  },
  wait:      { x: 780,  y: 300, w: 250, h: 130 },
  // ── Medium-term + suspended (lower section, y 300–610) ───────────────
  // MTS sits between suspReady-right (550) and suspWait-left (660), 18px gap
  // each side. Math confirms swap-in / swap-out segments do NOT cross.
  mts:       { x: 568,  y: 300, w: 74,  h: 66  },
  suspReady: { x: 345,  y: 490, w: 205, h: 120 },
  suspWait:  { x: 660,  y: 490, w: 205, h: 120 },
};

// A compact 'compare' layout that places the MTS/STS/LTS blocks closer
// together and gives more horizontal room to the gantt/outputs area when
// showing algorithm comparisons side-by-side.
export const DEFAULT_LAYOUT_COMPARE: Record<BlockId, BlockRect> = {
  job:       { x: 12,   y: 30,  w: 120, h: 120 },
  new:       { x: 156,  y: 30,  w: 120, h: 120 },
  ready:     { x: 300,  y: 30,  w: 180, h: 140 },
  cpu:       { x: 520,  y: 30,  w: 160, h: 140 },
  term:      { x: 760,  y: 30,  w: 140, h: 120 },
  jobSched:  { x: 120,  y: 80,  w: 56,  h: 56  },
  lts:       { x: 288,  y: 80,  w: 56,  h: 56  },
  sts:       { x: 464,  y: 80,  w: 56,  h: 56  },
  ioMgr:     { x: 560,  y: 180, w: 64,  h: 56  },
  wait:      { x: 640,  y: 260, w: 220, h: 120 },
  mts:       { x: 420,  y: 260, w: 90,  h: 70  },
  suspReady: { x: 260,  y: 420, w: 160, h: 110 },
  suspWait:  { x: 520,  y: 420, w: 160, h: 110 },
};

// Keep `DEFAULT_LAYOUT` for backwards compatibility pointing at the deep layout.
export const DEFAULT_LAYOUT = DEFAULT_LAYOUT_DEEP;

export interface PageSections {
  ganttH: number;   // px — height of the Gantt strip band
  schedH: number;   // px — height of the Scheduler activity panel
}

export const DEFAULT_SECTIONS: PageSections = {
  ganttH: 160,
  schedH: 68,
};

interface LayoutState {
  layout: Record<BlockId, BlockRect>;
  sections: PageSections;
  editMode: boolean;
  setBlock: (id: BlockId, rect: Partial<BlockRect>) => void;
  setLayout: (next: Record<BlockId, BlockRect>) => void;
  setSection: (key: keyof PageSections, val: number) => void;
  setSections: (next: PageSections) => void;
  setEditMode: (b: boolean) => void;
  resetLayout: () => void;
  exportJSON: () => string;
}

export const useLayout = create<LayoutState>()(
  persist(
    (set, get) => ({
      layout:   DEFAULT_LAYOUT,
      sections: DEFAULT_SECTIONS,
      editMode: false,

      setBlock: (id, rect) =>
        set((s) => ({
          layout: { ...s.layout, [id]: { ...s.layout[id], ...rect } },
        })),
      setLayout: (next) => set({ layout: next }),

      setSection: (key, val) =>
        set((s) => ({ sections: { ...s.sections, [key]: val } })),
      setSections: (next) => set({ sections: next }),

      setEditMode: (b) => set({ editMode: b }),
      resetLayout: () => set({ layout: DEFAULT_LAYOUT, sections: DEFAULT_SECTIONS }),

      exportJSON: () =>
        JSON.stringify({ layout: get().layout, sections: get().sections }, null, 2),
    }),
    {
      name: "os-architect-layout",
      version: 7,
      migrate: (_persisted: any) => ({
        // Version 7: full redesign — always reset to DEFAULT_LAYOUT.
        layout:   DEFAULT_LAYOUT,
        sections: DEFAULT_SECTIONS,
        editMode: false,
      }),
    },
  ),
);
