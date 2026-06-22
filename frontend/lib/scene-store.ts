"use client";
/**
 * Scene store — tracks the current "chapter" within the Simulation page
 * and the direction of the last transition (forward / back) so that the
 * SceneController can pick the right slide variant.
 *
 * Forward slide (Next):  current →  exits LEFT, next ← enters from RIGHT
 * Back slide (Prev):     current →  exits RIGHT, prev → enters from LEFT
 */
import { create } from "zustand";

export type SceneDirection = "forward" | "back";

interface SceneStore {
  sceneIndex: number;
  direction: SceneDirection;
  next: () => void;
  prev: () => void;
  goTo: (i: number) => void;
  reset: () => void;
}

export const useScene = create<SceneStore>((set, get) => ({
  sceneIndex: 0,
  direction: "forward",
  next: () =>
    set((s) => ({ sceneIndex: s.sceneIndex + 1, direction: "forward" })),
  prev: () =>
    set((s) => ({
      sceneIndex: Math.max(0, s.sceneIndex - 1),
      direction: "back",
    })),
  goTo: (i) =>
    set((s) => ({
      sceneIndex: i,
      direction: i > s.sceneIndex ? "forward" : "back",
    })),
  reset: () => set({ sceneIndex: 0, direction: "forward" }),
}));
