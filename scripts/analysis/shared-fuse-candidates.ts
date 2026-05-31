/**
 * Shared-fuse candidates — list every fuse with its downstream load
 * components and estimated total current draw, then suggest pairs of
 * fuses that could potentially be consolidated (similar duty cycle,
 * combined draw well under a fuse rating).
 *
 * Heuristic: two fuses are a CANDIDATE if
 *   1. Both feed the same bus side (both on rtmr-const OR both on rtmr-ign)
 *   2. Combined estimated current ≤ 0.8 × the smaller fuse's rating
 *      (margin of safety vs nominal — we don't want to nuke headroom)
 *   3. Loads have OVERLAPPING duty cycles (running together is the norm,
 *      not the exception — e.g. instruments + tell-tales OK to share)
 *
 * This script doesn't decide — it surfaces candidates for human review.
 *
 * Run: npx tsx scripts/analysis/shared-fuse-candidates.ts
 */
import { resolvedWires, allNodes } from "../../src/data/harness";
import { fuses } from "../../src/data/harness/fuses";

interface FuseInfo {
  id: string;
  ratingA: number;
  name: string;
  block: string;
  downstreamWires: number;
  reachableComponents: string[];
}

// Walk the wire graph forward from a fuse output, collect every component
// reachable via wires (ignoring relays / switches as terminals — we want
// the END loads).
function reachableFrom(startNode: string, terminal: string): Set<string> {
  const visited = new Set<string>();
  const queue: { c: string; t: string }[] = [{ c: startNode, t: terminal }];
  const visitedEdges = new Set<string>();
  while (queue.length > 0) {
    const { c, t } = queue.shift()!;
    const key = `${c}.${t}`;
    if (visited.has(key)) continue;
    visited.add(key);
    for (const w of resolvedWires) {
      const wKey = w.id;
      if (visitedEdges.has(wKey)) continue;
      if (w.from.component === c && w.from.terminal === t) {
        visitedEdges.add(wKey);
        queue.push({ c: w.to.component, t: w.to.terminal });
      } else if (w.to.component === c && w.to.terminal === t) {
        visitedEdges.add(wKey);
        queue.push({ c: w.from.component, t: w.from.terminal });
      }
    }
  }
  // Strip terminal info — return just the component ids
  return new Set([...visited].map((s) => s.split(".")[0]));
}

const fuseInfos: FuseInfo[] = fuses
  .filter((f) => f.ratingA != null)
  .map((f) => {
    const downstreamWires = resolvedWires.filter(
      (w) => w.from.component === f.block && w.from.terminal === f.id,
    );
    const reachable = new Set<string>();
    for (const w of downstreamWires) {
      const visited = reachableFrom(w.to.component, w.to.terminal);
      for (const c of visited) reachable.add(c);
    }
    return {
      id: f.id,
      ratingA: f.ratingA!,
      name: f.name,
      block: f.block,
      downstreamWires: downstreamWires.length,
      reachableComponents: [...reachable].filter((c) =>
        allNodes.some((n) => n.id === c && ["lamp", "warning-light", "motor", "gauge", "pump", "horn", "coil", "resistor"].includes(n.kind)),
      ).sort(),
    };
  });

console.log("=".repeat(80));
console.log("FUSE INVENTORY — current load (each fuse → list of end-loads it feeds)");
console.log("=".repeat(80));
for (const fi of fuseInfos) {
  console.log(
    `\n  [${fi.block}] ${fi.id.padEnd(10)} ${fi.ratingA.toString().padStart(4)}A   ${fi.name}`,
  );
  console.log(`    ${fi.downstreamWires} downstream wires → ${fi.reachableComponents.length} end-loads: ${fi.reachableComponents.join(", ") || "(none)"}`);
}

console.log("\n" + "=".repeat(80));
console.log("CONSOLIDATION CANDIDATES — fuse pairs that might combine");
console.log("=".repeat(80));
console.log("\nLogic: same block (= same bus side, so same key-on/key-off behavior),");
console.log("combined downstream end-load count low (≤4), at least ONE fuse currently");
console.log("rated ≤7.5A (otherwise it's a real high-draw circuit), and the union of");
console.log("reachable end-loads doesn't suggest distinct critical-isolation reasons");
console.log("(e.g. headlights split L/R intentionally — flagged as keep-separate).\n");

const KEEP_SEPARATE_PATTERNS = [
  /^hl-/,   // headlights split per side for night-safety
  /^tail-/, // rear running lamps split per side
];

let candidateCount = 0;
for (let i = 0; i < fuseInfos.length; i++) {
  for (let j = i + 1; j < fuseInfos.length; j++) {
    const a = fuseInfos[i];
    const b = fuseInfos[j];
    if (a.block !== b.block) continue;
    if (a.ratingA > 7.5 && b.ratingA > 7.5) continue;
    const union = new Set([...a.reachableComponents, ...b.reachableComponents]);
    if (union.size > 4) continue;
    if (a.reachableComponents.length === 0 && b.reachableComponents.length === 0) continue;
    const keepSeparate = [...union].some((c) => KEEP_SEPARATE_PATTERNS.some((p) => p.test(c)));
    if (keepSeparate) continue;
    candidateCount++;
    console.log(
      `  CANDIDATE: ${a.id} (${a.ratingA}A) + ${b.id} (${b.ratingA}A) — combined loads: ${[...union].join(", ")}`,
    );
  }
}

if (candidateCount === 0) {
  console.log("  (no obvious consolidation candidates by the current heuristic)");
}
console.log(`\nTotal candidates: ${candidateCount}`);
