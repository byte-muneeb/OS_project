import type { SimulationConfig, SimulationResult } from "./types";

export async function simulate(config: SimulationConfig): Promise<SimulationResult> {
  const res = await fetch("/api/simulate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(config),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`simulate failed (${res.status}): ${text}`);
  }
  return res.json();
}
