// =============================================================================
// Re-orders PIN_LOCK so the wires in each GT plug are GROUPED BY DIRECTION
// (owner request 2026-12-01): wires that leave the plug toward the same place
// sit in neighbouring cavities, so the bundle behind the plug does not cross.
//
//   npx tsx scripts/gen-pin-lock.ts          # print the proposed order
//   npx tsx scripts/gen-pin-lock.ts --write  # rewrite PIN_LOCK in pin-lock.ts
//
// For each bulkhead: on the MALE side (the side away from the battery, where
// the wires fan out to the loads) take the NEXT point each wire goes to after
// the plug, and sort by the compass direction from the plug to that point
// (top view, positions.ts), then by that point, then by label. Spare and
// reserved cavities go last. Bulkheads listed in FROZEN_PLUGS keep their
// order — add a plug there once it is crimped.
//
// Cavity numbers then run in direction order. Which physical row a number is
// in comes from the Aptiv face drawing (#8 / #30) — confirm before crimping.
// =============================================================================
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { wires } from "../src/data/harness/wires";
import { PIN_LOCK, FEMALE_TERMINALS_ON, INLINE_BREAKS, FROZEN_PLUGS } from "../src/data/harness/pin-lock";
import { moduleOf } from "../src/data/harness/modules";
import { placeOf, pointPositions } from "../src/data/harness/runs";

const FILE = join(import.meta.dirname, "..", "src", "data", "harness", "pin-lock.ts");
const BULKHEADS = new Set(Object.keys(PIN_LOCK));

/** The next point a wire reaches after leaving `bh` on its male side. */
export function nextOnMaleSide(w: (typeof wires)[number], bh: string): string {
  const chain = [w.from.component, ...(w.via ?? []), w.to.component];
  const k = chain.indexOf(bh);
  const fem = FEMALE_TERMINALS_ON[bh];
  const sideIsFemale = (n: string) => (BULKHEADS.has(n) ? true : moduleOf(n) === fem);
  const before = chain[k - 1];
  const after = chain[k + 1];
  // The male side is the neighbour that is NOT on the female (battery) side.
  if (before && !sideIsFemale(before)) return before;
  if (after && !sideIsFemale(after)) return after;
  return after ?? before;
}

export function directionOrder(bh: string): (string | null)[] {
  const lock = PIN_LOCK[bh];
  if (FROZEN_PLUGS.has(bh) || INLINE_BREAKS[bh]) return lock;
  const here = pointPositions[placeOf(bh) ?? bh];
  const ids = lock.filter((x): x is string => !!x);
  const active = ids.filter((id) => !wires.find((w) => w.id === id)!.future);
  const reserved = ids.filter((id) => wires.find((w) => w.id === id)!.future);
  const key = (id: string) => {
    const w = wires.find((x) => x.id === id)!;
    const next = nextOnMaleSide(w, bh);
    const p = pointPositions[placeOf(next) ?? next];
    const ang = p && here && (p.x !== here.x || p.y !== here.y) ? Math.atan2(p.y - here.y, p.x - here.x) : -Math.PI;
    return { ang: Math.round((ang * 180) / Math.PI), next: placeOf(next) ?? next, label: w.label };
  };
  const sorted = [...active].sort((a, b) => {
    const A = key(a);
    const B = key(b);
    return A.ang - B.ang || A.next.localeCompare(B.next) || A.label.localeCompare(B.label);
  });
  return [...sorted, ...reserved];
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const order: Record<string, (string | null)[]> = {};
  for (const bh of Object.keys(PIN_LOCK)) {
    order[bh] = directionOrder(bh);
    console.log(`\n${bh}${FROZEN_PLUGS.has(bh) ? " (frozen)" : ""}`);
    order[bh].forEach((id, i) => {
      const w = id ? wires.find((x) => x.id === id) : undefined;
      console.log(`  ${String(i + 1).padStart(2)} ${w ? `${w.label.padEnd(16)} → ${nextOnMaleSide(w, bh)}` : "(plug)"}`);
    });
  }
  if (process.argv.includes("--write")) {
    const src = readFileSync(FILE, "utf8");
    const start = src.indexOf("export const PIN_LOCK");
    const end = src.indexOf("\n};\n", start) + 4;
    const body = Object.entries(order)
      .map(([bh, ids]) => `  ${/^[a-z0-9]+$/.test(bh) ? bh : `"${bh}"`}: [\n${ids.map((id, i) => `    /* ${String(i + 1).padStart(2)} */ ${id ? `"${id}"` : "null"},`).join("\n")}\n  ],`)
      .join("\n");
    writeFileSync(FILE, `${src.slice(0, start)}export const PIN_LOCK: Record<string, (string | null)[]> = {\n${body}\n};\n${src.slice(end)}`);
    console.log("\npin-lock.ts PIN_LOCK rewritten in direction order.");
  }
}
