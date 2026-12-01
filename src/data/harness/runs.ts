// =============================================================================
// Physical RUNS — the distances you measure with a tape in the car.
// -----------------------------------------------------------------------------
// A wire's cut length today comes from a zone route (zones.ts: zone-to-zone
// estimates + a flat 350 mm intra-zone hop). That is coarse. This module
// splits every wire into the physical runs it follows — endpoint → bulkhead
// connector → endpoint — and groups wires that share a run, so ONE tape
// measurement fixes every wire on it.
//
// Suggested length = Manhattan distance between the top-view positions
// (positions.ts — a loom follows panels and rails, not a straight line)
// × ROUTE_FACTOR + END_ALLOWANCE_MM, rounded up to 50 mm. Positions are
// estimates, so these are starting points, not cut lengths.
//
// Importance = how much a REAL measurement matters (how expensive the error is):
//   critical — long runs (≥ 1500 mm), any run that crosses the firewall or
//              reaches the boot, and runs that end at a fixed connector of a
//              detachable module. Too short = rebuild; too long = a coil of
//              loom with nowhere to go.
//   useful   — 500–1500 mm inside a zone. Too short = a re-crimp.
//   low      — < 500 mm: in-cluster jumpers, bench-built legs. Generous slack
//              is fine; measure only if convenient.
//
// Measured values live in measurements.ts and are applied by resolveWire()
// (derive.ts) — a measured run replaces the zone estimate for every wire on it.
// The checklist for the in-car session is generated:
//   npx tsx scripts/gen-measure-checklist.ts   → MEASURE-CHECKLIST.md
// =============================================================================
import { wires } from "./wires";
import { componentPositions } from "./positions";
import { relays } from "./relays";
import { components } from "./components";
import { measurements } from "./measurements";

export type Importance = "critical" | "useful" | "low";

export interface Run {
  /** Stable key: the two place ids, sorted, joined by "~". */
  key: string;
  a: string;
  b: string;
  suggestedMm: number;
  importance: Importance;
  /** Why it got that importance — printed on the checklist. */
  reason: string;
  /** Active (non-future) wires that follow this run. */
  wireIds: string[];
  measuredMm?: number;
  measuredOn?: string;
}

export const ROUTE_FACTOR = 1.1;
export const END_ALLOWANCE_MM = 200;
/** The firewall line in the top view (positions.ts: bracket hole at y 1745). */
const FIREWALL_Y = 1745;
/** Start of the boot area in the top view. */
const BOOT_Y = 3300;

/** Fixed module-boundary connectors (unplug points). A run that ends at one
 *  must reach it exactly — the connector does not move. */
const BOUNDARY_CONNECTORS = new Set(["pt-bracket", "pt-rtmr", "pt-washer", "em1", "fc"]);

/** Measuring points: parts that sit together and share one bundle end. One
 *  tape reading from a point covers every wire leaving it. Legs INSIDE a point
 *  are short bench/cluster jumpers that keep their zone estimate, not a
 *  measurement. Centroid of the members' positions is the point's position. */
export const MEASURE_POINTS: Record<string, { name: string; members: string[] }> = {
  "pt-rtmr": {
    name: "RTMR cluster (3 Bussmann blocks + front distribution block + hub ground + front-clip plug)",
    members: ["rtmr-front", "rtmr-const", "rtmr-ign", "jct-front-pwr", "gnd-eng", "bh4", "jct-turn-tell", "jct-pos-ign", "jct-turn-com", "jct-turnL-out", "jct-turnR-out", "jct-park-front", "jct-park-rear"],
  },
  "pt-battery": { name: "Battery + master disconnect", members: ["battery", "sw-master"] },
  "pt-bracket": { name: "Firewall connector bracket (BH1/BH2/BH3/SW3)", members: ["bh1", "bh2", "bh3", "sw3"] },
  "pt-mastercyl": { name: "Master cylinder (brake switches)", members: ["sw-brake", "sw-brake-2"] },
  "pt-switches": { name: "3-way switch cluster bracket", members: ["sw-wiper", "sw-instr", "sw-heaterfan"] },
  "pt-column": { name: "Steering column (ignition switch + stalks + horn)", members: ["ign-switch", "sw-flash", "sw-turn", "sw-horn"] },
  "pt-washer": { name: "Washer module (foot pump area)", members: ["washer-pump-switch", "washer-pump", "wa", "rly-washer"] },
  "pt-tail-l": { name: "Left tail cluster", members: ["tail-rl", "turn-rl"] },
  "pt-tail-r": { name: "Right tail cluster", members: ["tail-rr", "turn-rr"] },
};
const pointOfMember = new Map<string, string>();
for (const [pt, d] of Object.entries(MEASURE_POINTS)) for (const m of d.members) pointOfMember.set(m, pt);
export const pointPositions: Record<string, { x: number; y: number }> = { ...componentPositions };
for (const [pt, d] of Object.entries(MEASURE_POINTS)) {
  const ps = d.members.map((m) => componentPositions[m]).filter(Boolean);
  pointPositions[pt] = {
    x: Math.round(ps.reduce((a, p) => a + p.x, 0) / ps.length),
    y: Math.round(ps.reduce((a, p) => a + p.y, 0) / ps.length),
  };
}

const hostOf = new Map<string, string>();
for (const c of components) if ((c as { mountedIn?: string }).mountedIn) hostOf.set(c.id, (c as { mountedIn?: string }).mountedIn!);
for (const r of relays) if (r.mountedIn) hostOf.set(r.id, r.mountedIn);

/** The positioned place a component sits at (itself, or the housing/block it
 *  is mounted in), then folded into its measuring point if it has one.
 *  Undefined = not positioned. */
export function placeOf(component: string): string | undefined {
  // A part mounted in a housing or block is measured at its host, even when
  // it has its own top-view dot (rly-horn sits inside rtmr-front).
  let x = component;
  for (let i = 0; i < 5; i++) {
    const h = hostOf.get(x);
    if (!h || !(componentPositions[h] || hostOf.has(h))) break;
    x = h;
  }
  if (!componentPositions[x]) return undefined;
  return pointOfMember.get(x) ?? x;
}

const keyOf = (a: string, b: string) => [a, b].sort().join("~");

function suggest(a: string, b: string): number {
  const p = pointPositions[a];
  const q = pointPositions[b];
  const manhattan = Math.abs(p.x - q.x) + Math.abs(p.y - q.y);
  return Math.ceil((manhattan * ROUTE_FACTOR + END_ALLOWANCE_MM) / 50) * 50;
}

function rate(a: string, b: string, mm: number): { importance: Importance; reason: string } {
  const ya = pointPositions[a].y;
  const yb = pointPositions[b].y;
  if (Math.min(ya, yb) < FIREWALL_Y && Math.max(ya, yb) > FIREWALL_Y)
    return { importance: "critical", reason: "crosses the firewall" };
  if (Math.max(ya, yb) > BOOT_Y) return { importance: "critical", reason: "reaches the boot" };
  if (mm >= 1500) return { importance: "critical", reason: "long run (≥ 1.5 m)" };
  if (BOUNDARY_CONNECTORS.has(a) || BOUNDARY_CONNECTORS.has(b))
    return mm >= 500
      ? { importance: "critical", reason: "ends at a fixed module connector" }
      : { importance: "useful", reason: "short leg to a fixed module connector" };
  if (mm >= 500) return { importance: "useful", reason: "mid-length run" };
  return { importance: "low", reason: "short jumper — slack is fine" };
}

/** The places a wire passes through, in order: from → each via → to. */
export function wirePlaces(w: { from: { component: string }; to: { component: string }; via?: string[] }): string[] | undefined {
  const chain = [w.from.component, ...(w.via ?? []), w.to.component].map(placeOf);
  if (chain.some((p) => !p)) return undefined;
  // Collapse consecutive duplicates (a relay in the block it is wired to, or
  // two parts inside one measuring point — that leg is a POINT_HOP_MM jumper).
  return (chain as string[]).filter((p, i, arr) => i === 0 || p !== arr[i - 1]);
}

function buildRuns(): { runs: Run[]; unplaced: string[] } {
  const byKey = new Map<string, Run>();
  const unplaced: string[] = [];
  for (const w of wires) {
    if (w.future) continue;
    const places = wirePlaces(w);
    if (!places) {
      unplaced.push(w.id);
      continue;
    }
    for (let i = 0; i < places.length - 1; i++) {
      const [a, b] = [places[i], places[i + 1]].sort();
      const key = keyOf(a, b);
      let run = byKey.get(key);
      if (!run) {
        const suggestedMm = suggest(a, b);
        const m = measurements[key];
        run = { key, a, b, suggestedMm, ...rate(a, b, suggestedMm), wireIds: [], measuredMm: m?.mm, measuredOn: m?.on };
        byKey.set(key, run);
      }
      run.wireIds.push(w.id);
    }
  }
  const order: Record<Importance, number> = { critical: 0, useful: 1, low: 2 };
  const runs = [...byKey.values()].sort(
    (x, y) => order[x.importance] - order[y.importance] || y.wireIds.length - x.wireIds.length || y.suggestedMm - x.suggestedMm || x.key.localeCompare(y.key),
  );
  return { runs, unplaced };
}

const built = buildRuns();
export const runs: Run[] = built.runs;
/** Active wires with an endpoint that has no position (and no positioned host). */
export const unplacedWires: string[] = built.unplaced;
export const runByKey = new Map(runs.map((r) => [r.key, r]));

/** Measured length of a wire, if EVERY run it follows has been measured.
 *  Undefined otherwise — the zone estimate stays in force. */
export function measuredWireMm(w: { from: { component: string }; to: { component: string }; via?: string[] }): number | undefined {
  const places = wirePlaces(w);
  if (!places) return undefined;
  // Entirely inside one measuring point: a cluster jumper — no tape run, so
  // the zone estimate stays (it is short either way). Legs that START inside a
  // point are covered by END_ALLOWANCE_MM (members sit within ~150 mm of the
  // point's centre).
  if (places.length < 2) return undefined;
  let total = 0;
  for (let i = 0; i < places.length - 1; i++) {
    const m = measurements[keyOf(places[i], places[i + 1])];
    if (!m) return undefined;
    total += m.mm;
  }
  return total;
}

/** Top-view length of a wire: the sum of the suggested lengths of the runs it
 *  follows (each run already includes one end allowance, so a wire that is cut
 *  at a connector gets one allowance per piece). Undefined when an end has no
 *  position. This is the honest estimate before the tape session: the zone
 *  estimate gives a flat 350 mm to every wire with both ends in one zone. */
export function suggestedWireMm(w: { from: { component: string }; to: { component: string }; via?: string[]; future?: boolean }): number | undefined {
  const places = wirePlaces(w);
  if (!places || places.length < 2) return undefined;
  let total = 0;
  for (let i = 0; i < places.length - 1; i++) total += suggest(places[i], places[i + 1]);
  return total;
}

/** Length of ONE piece between two components or connectors (alfa-harness#28):
 *  the tape measurement of that run when there is one, else its top-view
 *  suggestion. Undefined when an end has no position, or both ends sit in one
 *  measuring point (a short jumper — the caller keeps the zone estimate). */
export function legMm(a: string, b: string): { mm: number; measured: boolean } | undefined {
  const pa = placeOf(a);
  const pb = placeOf(b);
  if (!pa || !pb || pa === pb) return undefined;
  const m = measurements[keyOf(pa, pb)];
  return m ? { mm: m.mm, measured: true } : { mm: suggest(pa, pb), measured: false };
}
