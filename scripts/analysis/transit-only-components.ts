/**
 * Transit-only components — find nodes that look like pass-throughs: one
 * wire in, one wire out on the same circuit, with the component itself
 * doing no apparent electrical work (no switching, transformation, or
 * load). These are candidates for elimination — the upstream wire could
 * terminate directly at the downstream component.
 *
 * Important: many "transit-only" nodes are intentional (service-break
 * connectors, sealed bulkheads, junction points) and should NOT be
 * eliminated. The script lists them ALL; the audit decides which are
 * worth keeping vs which were accidental.
 *
 * Output groups results by category:
 *   - PURE PASS-THROUGH: 1 in, 1 out, no other wires, component kind
 *     suggests it's a junction (connector / collector) — likely fine
 *   - LOW-FANOUT DEVICE: 2-3 wires total, on a "real" device kind
 *     (switch / lamp / etc.) — flag for review
 *   - HIGH-FANOUT HUB: 5+ wires on one node, NOT a connector / fuse-block
 *     — fine; just useful to see the inventory
 *
 * Run: npx tsx scripts/analysis/transit-only-components.ts
 */
import { resolvedWires, allNodes } from "../../src/data/harness";

interface NodeWireInfo {
  id: string;
  kind: string;
  name: string;
  incoming: { id: string; circuit: string; from: string }[];
  outgoing: { id: string; circuit: string; to: string }[];
}

const infos: Map<string, NodeWireInfo> = new Map();
for (const n of allNodes) {
  infos.set(n.id, { id: n.id, kind: n.kind, name: n.name, incoming: [], outgoing: [] });
}

for (const w of resolvedWires) {
  const fromInfo = infos.get(w.from.component);
  const toInfo = infos.get(w.to.component);
  if (fromInfo) fromInfo.outgoing.push({ id: w.id, circuit: w.circuit, to: `${w.to.component}.${w.to.terminal}` });
  if (toInfo) toInfo.incoming.push({ id: w.id, circuit: w.circuit, from: `${w.from.component}.${w.from.terminal}` });
}

console.log("=".repeat(80));
console.log("PURE PASS-THROUGH — 1 in + 1 out, same circuit");
console.log("=".repeat(80));
console.log("(connector/junction nodes here are expected; flag any DEVICE node)\n");

let pureCount = 0;
for (const ni of [...infos.values()].sort((a, b) => a.id.localeCompare(b.id))) {
  if (ni.incoming.length === 1 && ni.outgoing.length === 1) {
    const inC = ni.incoming[0].circuit;
    const outC = ni.outgoing[0].circuit;
    if (inC === outC) {
      pureCount++;
      const flag = !["connector", "fuse-block", "distribution", "ground"].includes(ni.kind)
        ? " ⚠ DEVICE — review"
        : "";
      console.log(`  ${ni.id.padEnd(22)} kind=${ni.kind.padEnd(14)} circuit=${inC.padEnd(14)}  ${ni.incoming[0].from} → [${ni.id}] → ${ni.outgoing[0].to}${flag}`);
    }
  }
}
if (pureCount === 0) console.log("  (none)");

console.log("\n" + "=".repeat(80));
console.log("LOW-FANOUT DEVICES — 2-3 wires total, on a non-passive component kind");
console.log("=".repeat(80));
console.log("(devices with minimal connectivity might be redundant in the topology)\n");

const PASSIVE_KINDS = new Set(["connector", "fuse-block", "distribution", "ground", "battery"]);
let lowFanoutCount = 0;
for (const ni of [...infos.values()].sort((a, b) => a.id.localeCompare(b.id))) {
  const total = ni.incoming.length + ni.outgoing.length;
  if (total < 2 || total > 3) continue;
  if (PASSIVE_KINDS.has(ni.kind)) continue;
  if (ni.kind === "relay" || ni.kind === "switch" || ni.kind === "ignition-switch") continue; // expected to have multiple legs
  lowFanoutCount++;
  console.log(`  ${ni.id.padEnd(22)} kind=${ni.kind.padEnd(14)}  ${total} wires (${ni.incoming.length} in + ${ni.outgoing.length} out)`);
  for (const w of [...ni.incoming, ...ni.outgoing]) {
    const dir = "from" in w ? "←" : "→";
    const other = "from" in w ? w.from : w.to;
    console.log(`    [${w.id}]  ${dir} ${other}  (${w.circuit})`);
  }
  console.log();
}
if (lowFanoutCount === 0) console.log("  (none)\n");

console.log("=".repeat(80));
console.log("HIGH-FANOUT HUBS — 5+ wires on one node");
console.log("=".repeat(80));
console.log("(inventory only — these are usually intentional, e.g. dash switches, grounds)\n");

let hubCount = 0;
const hubs: NodeWireInfo[] = [];
for (const ni of infos.values()) {
  if (ni.incoming.length + ni.outgoing.length >= 5) hubs.push(ni);
}
hubs.sort((a, b) => b.incoming.length + b.outgoing.length - a.incoming.length - a.outgoing.length);
for (const ni of hubs) {
  hubCount++;
  console.log(`  ${ni.id.padEnd(22)} kind=${ni.kind.padEnd(14)}  ${ni.incoming.length} in + ${ni.outgoing.length} out = ${ni.incoming.length + ni.outgoing.length} total`);
}
if (hubCount === 0) console.log("  (none)");

console.log("\nTotals: " + pureCount + " pass-throughs, " + lowFanoutCount + " low-fanout devices, " + hubCount + " hubs (5+ wires)");
