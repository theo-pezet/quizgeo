// Generator finance@2: finance cases drawn from the economic simulator, for
// new Training and Deep work cases only. finance@1 stays frozen for every
// past attempt and every exercise already open.
//
// Figures are simulated from teaching assumptions (see DESIGN.md). They are
// coherent with one another; they are not sector statistics.

import { createWorld, simulateMonth, observe } from "./world.mjs";
import { ARCHETYPES } from "./archetypes.mjs";
import { splitmix32 } from "./prng.mjs";

const KINDS = Object.keys(ARCHETYPES);

export function generateCase2(seed) {
  if (!Number.isInteger(seed) || seed < 0 || seed > 4294967295) throw RangeError("Invalid seed");
  const archetype = KINDS[splitmix32(seed ^ 0x5eed) % KINDS.length];
  // Exercises need ratios that exist: no zero spend, revenue or customers.
  // Random worlds always have a budget; the loop is a guard, deterministic.
  for (let k = 0; k < 16; k++) {
    const world = createWorld(archetype, (seed + k * 7919) >>> 0);
    const o = observe(simulateMonth(world), "finance-kpis", { precision: "cent" });
    if (o.adSpend > 0 && o.revenue > 0 && o.newCustomers > 0)
      return { id: `finance-v2-${archetype}-${seed}`, archetype, label: ARCHETYPES[archetype].label, simulated: true, ...o };
  }
  throw Error("No valid case for seed " + seed);
}
