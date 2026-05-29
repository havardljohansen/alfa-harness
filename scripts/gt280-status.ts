/**
 * GT 280 terminal-inventory diagnostic: tallies wires per gauge tier (22-20 /
 * 18-16 / 14-12) crossing each GT 280 bulkhead OR terminating at em1/fc/dl,
 * then compares the count against owned male + female terminals + cable seals.
 *
 * Used to size the per-gauge top-up entries in `parts.ts` and to detect when
 * a refactor pushes a terminal line below the +20% safety margin.
 *
 * Run: npx tsx scripts/gt280-status.ts
 */
import { resolvedWires } from "../src/data/harness";
import { ownedParts } from "../src/data/harness/parts";

// Count wires PER SIDE crossing each GT 280 connector by wire-gauge tier.
// (Per side because each wire needs ONE male terminal on one half and ONE
// female on the other half — symmetric.)
const GT_BULKHEADS = new Set(["bh1", "bh2", "bh3", "bh4", "em1", "fc"]);
const sizeFor = (c: string) =>
  c === "signal" ? "22-20" : c === "high" ? "14-12" : "18-16";

const perSide: Record<string, { all: number; future: number }> = {
  "22-20": { all: 0, future: 0 },
  "18-16": { all: 0, future: 0 },
  "14-12": { all: 0, future: 0 },
};

// Wires that traverse a GT 280 bulkhead (via:)
for (const w of resolvedWires) {
  for (const v of w.via ?? []) {
    if (GT_BULKHEADS.has(v)) {
      const size = sizeFor(w.gaugeClass);
      perSide[size].all++;
      if (w.future) perSide[size].future++;
    }
  }
}
// Plus wires that terminate AT em1 / fc (those don't have via — they end at the connector)
for (const w of resolvedWires) {
  for (const end of [w.from, w.to]) {
    if (end.component === "em1" || end.component === "fc") {
      // Only count chassis-side endpoints (other endpoint is in the loom).
      // Crude rule: the side facing the chassis "owns" the terminal.
      // We'll just count each pin-terminus once per wire.
      const size = sizeFor(w.gaugeClass);
      perSide[size].all++;
      if (w.future) perSide[size].future++;
      break; // only one side per wire
    }
  }
}

const owned = (pn: string) => ownedParts.find((p) => p.mfgPn === pn)?.qtyOwned ?? 0;

console.log("\nGT 280 terminal status (vs need)\n" + "─".repeat(76));
console.log("Size      Wires (active/future)  Male PN/owned/need    Female PN/owned/need");
console.log("─".repeat(76));
const M = {
  "22-20": { mPn: "15304731-L", fPn: "15304718-L", sPn: "15366065" }, // 22-20: actually mPn typically 15304724 — but model uses 15304731 — verify
  "18-16": { mPn: "15304731-L", fPn: "15304719-L", sPn: "15366066" },
  "14-12": { mPn: "15304724-L", fPn: "15304720-L", sPn: "15366067" },
};

// Use the planner's actual mapping
const PLANNER_M = {
  "22-20": { mPn: "15304730-L", fPn: "15304718-L", sPn: "15366065" },
  "18-16": { mPn: "15304731-L", fPn: "15304719-L", sPn: "15366066" },
  "14-12": { mPn: "15304724-L", fPn: "15304720-L", sPn: "15366067" },
};

for (const size of ["22-20", "18-16", "14-12"] as const) {
  const ws = perSide[size];
  const m = PLANNER_M[size];
  const need = ws.all - ws.future; // active wires only
  const needSp = Math.ceil(need * 1.2);
  const mO = owned(m.mPn);
  const fO = owned(m.fPn);
  const sO = owned(m.sPn);
  console.log(
    `${size}     ${String(ws.all).padStart(3)} (${String(ws.future)})              ${m.mPn}: ${String(mO).padStart(3)}, need ~${needSp}     ${m.fPn}: ${String(fO).padStart(3)}, need ~${needSp}`,
  );
  console.log(`           seals: ${m.sPn}: ${sO}, need ~${needSp * 2}`);
}
