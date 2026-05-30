/**
 * Per-connector gauge audit: lists every wire crossing each logical
 * bulkhead / boundary connector, broken down by gauge class. Identifies
 * connectors that could downsize from GT 280 (~25 A / 12 AWG max) to
 * GT 150 (~10 A / 18 AWG max) — a candidate if every wire is "signal" or
 * "low" gauge and no cavity carries > ~10 A.
 *
 * Run: npx tsx scripts/connector-gauge-audit.ts
 */
import { resolvedWires } from "../src/data/harness";
import { logicalBulkheads } from "../src/data/harness/connectors";

const ALL_IDS = logicalBulkheads.map((b) => b.id);
const GT150_OK_GAUGES = new Set(["signal", "low"]);

type Row = { gaugeClass: string; count: number };
const perConn: Record<string, Record<string, number>> = {};
for (const id of ALL_IDS) perConn[id] = {};

for (const w of resolvedWires) {
  const touched = new Set<string>();
  for (const v of w.via ?? []) if (ALL_IDS.includes(v)) touched.add(v);
  if (ALL_IDS.includes(w.from.component)) touched.add(w.from.component);
  if (ALL_IDS.includes(w.to.component)) touched.add(w.to.component);
  for (const t of touched) {
    perConn[t][w.gaugeClass] = (perConn[t][w.gaugeClass] ?? 0) + 1;
  }
}

console.log("\nConnector gauge audit\n" + "─".repeat(76));
console.log("connector  signal  low  medium  high  feed  main   GT150 OK?");
console.log("─".repeat(76));
for (const id of ALL_IDS) {
  const c = perConn[id];
  const total = Object.values(c).reduce((a, b) => a + b, 0);
  const heavyTotal = (c.medium ?? 0) + (c.high ?? 0) + (c.feed ?? 0) + (c.main ?? 0);
  const ok = heavyTotal === 0 && total > 0;
  console.log(
    id.padEnd(10) +
      String(c.signal ?? 0).padStart(6) +
      String(c.low ?? 0).padStart(5) +
      String(c.medium ?? 0).padStart(8) +
      String(c.high ?? 0).padStart(6) +
      String(c.feed ?? 0).padStart(6) +
      String(c.main ?? 0).padStart(6) +
      "    " +
      (ok ? "YES" : heavyTotal === 0 ? "(no wires found)" : `NO — ${heavyTotal} heavy wire(s)`),
  );
}

// For the NO connectors, name the offending wires so the user can judge
console.log("\nHeavy wires (>= medium gauge) per connector — would block GT 150:");
for (const id of ALL_IDS) {
  const heavies = resolvedWires.filter((w) => {
    const inThis = (w.via ?? []).includes(id) || w.from.component === id || w.to.component === id;
    if (!inThis) return false;
    return !GT150_OK_GAUGES.has(w.gaugeClass);
  });
  if (heavies.length === 0) continue;
  console.log(`\n  ${id}:`);
  for (const w of heavies) {
    console.log(`    ${w.id.padEnd(28)} ${w.gaugeClass.padEnd(7)} ${w.name}`);
  }
}
