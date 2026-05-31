/**
 * Parallel-path candidates — wires that could potentially be combined into
 * one (with a Y-splice at the destination) because they share a source pin
 * and end up at nearby destinations.
 *
 * Two distinct patterns flagged:
 *
 * A) FANOUT AT SOURCE — multiple wires leave the same source pin to reach
 *    multiple destinations. Could be ONE wire from source + a downstream
 *    splice. Trade-off: one wire to crimp vs one splice to make. Typically
 *    worth it when the destinations are physically close.
 *
 * B) PARALLEL ROUTING — two wires NOT sharing a source pin but going from
 *    the same source MODULE to the same destination MODULE on similar
 *    paths. Could be re-architected to share infrastructure (e.g. shared
 *    bus stud + per-leg fuse instead of separate per-leg feeds).
 *
 * Run: npx tsx scripts/analysis/parallel-path-candidates.ts
 */
import { resolvedWires } from "../../src/data/harness";
import { harnessModules } from "../../src/data/harness/modules";

const moduleOf = new Map<string, string>();
for (const m of harnessModules) for (const cid of m.componentIds) moduleOf.set(cid, m.id);

console.log("=".repeat(80));
console.log("A. FANOUT AT SOURCE — same source pin feeds ≥2 wires");
console.log("=".repeat(80));
console.log("(could become one wire + downstream splice — worth it when destinations are close)\n");

const bySource = new Map<string, typeof resolvedWires>();
for (const w of resolvedWires) {
  const key = `${w.from.component}.${w.from.terminal}`;
  if (!bySource.has(key)) bySource.set(key, []);
  bySource.get(key)!.push(w);
}

let fanoutCount = 0;
for (const [src, wires] of [...bySource.entries()].sort()) {
  if (wires.length < 2) continue;
  // Skip ground stars + bus studs — those are naturally fanout points and
  // already physically stack as ring terminals or share a busbar.
  if (src.includes("gnd-") || src.includes(".BUS") || src.includes(".RELAY-BUS")) continue;
  fanoutCount++;
  const destModules = new Set(wires.map((w) => moduleOf.get(w.to.component) || "?"));
  console.log(`  ${src}: ${wires.length} downstream wires`);
  for (const w of wires) {
    const destMod = moduleOf.get(w.to.component) || "?";
    console.log(`    → ${w.to.component}.${w.to.terminal} (${destMod})  [${w.id}]`);
  }
  console.log(`    Destinations span ${destModules.size} module(s)${destModules.size === 1 ? " ← strong candidate (same module = close)" : ""}\n`);
}
if (fanoutCount === 0) console.log("  (no fanout sites by the heuristic)\n");

console.log("=".repeat(80));
console.log("B. PARALLEL ROUTING — distinct sources, same source-mod → same dest-mod, same circuit");
console.log("=".repeat(80));
console.log("(potential shared-infrastructure candidate)\n");

interface PathKey {
  fromMod: string;
  toMod: string;
  circuit: string;
  wires: { id: string; from: string; to: string }[];
}
const pathMap = new Map<string, PathKey>();
for (const w of resolvedWires) {
  const fromMod = moduleOf.get(w.from.component);
  const toMod = moduleOf.get(w.to.component);
  if (!fromMod || !toMod || fromMod === toMod) continue;
  const key = `${fromMod}|${toMod}|${w.circuit}`;
  if (!pathMap.has(key)) pathMap.set(key, { fromMod, toMod, circuit: w.circuit, wires: [] });
  pathMap.get(key)!.wires.push({
    id: w.id,
    from: `${w.from.component}.${w.from.terminal}`,
    to: `${w.to.component}.${w.to.terminal}`,
  });
}

let parallelCount = 0;
for (const path of [...pathMap.values()].sort((a, b) => b.wires.length - a.wires.length)) {
  if (path.wires.length < 3) continue;  // 2 wires often a Sig+Gnd or Hi+Lo legitimately separate
  parallelCount++;
  console.log(`  ${path.fromMod} → ${path.toMod} on circuit "${path.circuit}": ${path.wires.length} wires`);
  for (const w of path.wires.slice(0, 8)) {
    console.log(`    ${w.id.padEnd(20)} ${w.from} → ${w.to}`);
  }
  if (path.wires.length > 8) console.log(`    ... and ${path.wires.length - 8} more`);
  console.log();
}
if (parallelCount === 0) console.log("  (no parallel-routing sets by the heuristic)\n");

console.log("Totals: " + fanoutCount + " fanout sites, " + parallelCount + " parallel-routing sets");
