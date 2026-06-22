"use client";
/**
 * Stage store — controls the 3-page cinematic flow.
 *
 *   landing  →  input  →  simulation
 *      ↑                       │
 *      └──── (reset to input) ─┘
 *
 * Keep this store deliberately tiny — page navigation only. All
 * simulation state lives in `lib/store.ts` (useSim).
 */
import { create } from "zustand";

export type StagePage = "landing" | "input" | "simulation";

interface StageStore {
  page: StagePage;
  hasSeenLanding: boolean;
  goTo: (page: StagePage) => void;
  goToInput: () => void;
  goToSimulation: () => void;
  goToLanding: () => void;
}

export const useStage = create<StageStore>((set) => ({
  page: "landing",
  hasSeenLanding: false,
  goTo: (page) => set({ page }),
  goToInput: () => set({ page: "input", hasSeenLanding: true }),
  goToSimulation: () => set({ page: "simulation" }),
  goToLanding: () => set({ page: "landing" }),
}));
