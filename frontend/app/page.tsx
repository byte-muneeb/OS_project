import { Stage } from "@/components/stage/Stage";

/**
 * Root page — renders the 3-page cinematic flow.
 *
 *   Stage owns:
 *     • CinematicBackground (persistent across pages)
 *     • LandingPage  →  InputPage  →  SimulationPage
 *
 * All simulation backend wiring lives in `lib/api.ts` (single REST call
 * to POST /simulate) — swap implementations there without touching the UI.
 */
export default function Home() {
  return <Stage />;
}
