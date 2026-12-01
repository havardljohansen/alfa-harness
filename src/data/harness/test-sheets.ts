// =============================================================================
// Test sheets (alfa-harness#29) — generated from the model, so they follow it.
// -----------------------------------------------------------------------------
// (a) CONTINUITY, per module, on the bench: battery off, devices unplugged,
//     fuses and relays out, the module NOT mated to its neighbours.
//       - every piece end to end            → beep
//       - every supply piece to module ground → open
//       - neighbouring cavities of one plug → open (unless the model joins them)
//     "Joined" is a net union over the pieces with devices unplugged: shared
//     terminals, splices, ground blocks, and the RTMR busbar links.
// (b) POWER-UP, once, in the car: test lamp in place of the main fuse first,
//     then one blade fuse at a time in the /build circuit order. After each
//     fuse, the scenarios that now pass — simulated with ONLY the fuses fitted
//     so far — are the ones to run, with their must-stay-dark list.
// =============================================================================
import { resolvedWires, nodesById } from "./index";
import { harnessModules, moduleOf } from "./modules";
import { piecesForModule, type Piece, type PieceEnd } from "./cut-list";
import { isInternalLink } from "./terminations";
import { isGroundTerminal } from "./protection";
import { fuses } from "./fuses";
import { inlineFuses } from "./inline-fuses";
import { scenarios, type Scenario, type Expectation } from "./scenarios";
import { simulate, type SimResult } from "./engine";
import type { Fuse } from "./types";

// ---------------------------------------------------------------------------
// (a) Continuity
// ---------------------------------------------------------------------------

export interface ProbeRow {
  a: string;
  b: string;
  expect: "beep" | "open";
  /** Why a "beep" between neighbours is correct, or other context. */
  note?: string;
}

export interface ContinuitySheet {
  moduleId: string;
  ends: ProbeRow[];
  toGround: ProbeRow[];
  neighbours: ProbeRow[];
  /** The probe point used as module ground, or undefined when the module has none. */
  groundRef?: string;
}

const isJoinAll = (comp: string) => {
  const kind = nodesById.get(comp)?.kind;
  return kind === "ground" || kind === "junction";
};
const endNode = (p: Piece, e: PieceEnd, side: "a" | "b") => {
  if (e.kind === "gt280" || e.kind === "gt150") {
    // A connector end: its own node unless it is a connector COMPONENT's pin.
    if (e.at !== p.wire.from.component && e.at !== p.wire.to.component) return `via:${e.at}:${p.wire.id}:${p.n}:${side}`;
  }
  const term = side === "a" ? (p.n === 1 ? p.wire.from.terminal : "") : p.n === p.of ? p.wire.to.terminal : "";
  return isJoinAll(e.at) ? e.at : `${e.at}.${term}`;
};
const probeName = (e: PieceEnd) => {
  if (!e.cavity || e.name.includes(e.cavity)) return e.name;
  return e.cavity.startsWith(e.name) ? e.cavity : `${e.name} cav ${e.cavity}`;
};

class Nets {
  private parent = new Map<string, string>();
  find(x: string): string {
    const p = this.parent.get(x) ?? x;
    if (p === x) return x;
    const r = this.find(p);
    this.parent.set(x, r);
    return r;
  }
  union(a: string, b: string) {
    this.parent.set(this.find(a), this.find(b));
  }
}

export function continuitySheet(moduleId: string): ContinuitySheet {
  const pieces = piecesForModule(moduleId).filter((p) => !p.wire.future);
  const nets = new Nets();
  const groundNodes = new Set<string>();
  for (const p of pieces) {
    const na = endNode(p, p.a, "a");
    const nb = endNode(p, p.b, "b");
    nets.union(na, nb);
    for (const [e, n, side] of [[p.a, na, "a"], [p.b, nb, "b"]] as const) {
      const term = n.includes(".") ? n.slice(n.indexOf(".") + 1) : "";
      if (nodesById.get(e.at)?.kind === "ground" || (side && term && isGroundTerminal(e.at, term))) groundNodes.add(n);
    }
  }
  // RTMR busbar links join a block stud to relay cavities inside the block.
  for (const w of resolvedWires)
    if (isInternalLink(w) && moduleOf(w.from.component) === moduleId)
      nets.union(`${w.from.component}.${w.from.terminal}`, `${w.to.component}.${w.to.terminal}`);
  const groundNets = new Set([...groundNodes].map((n) => nets.find(n)));
  const netOf = (p: Piece) => nets.find(endNode(p, p.a, "a"));

  const ends = pieces.map((p) => ({ a: `${p.wire.label}: ${probeName(p.a)}`, b: probeName(p.b), expect: "beep" as const }));

  // Module ground: its ground block, else any end on a ground net (a gauge plug pin).
  const block = harnessModules.find((m) => m.id === moduleId)?.componentIds.find((c) => nodesById.get(c)?.kind === "ground");
  const groundEnd = pieces.flatMap((p) => [p.a, p.b]).find((e, i) => groundNets.has(nets.find(endNode(pieces[Math.floor(i / 2)], e, i % 2 ? "b" : "a"))));
  const groundRef = block ? nodesById.get(block)?.name ?? block : groundEnd ? probeName(groundEnd) : undefined;
  const toGround: ProbeRow[] = groundRef
    ? pieces
        .filter((p) => !groundNets.has(netOf(p)))
        .map((p) => {
          const e = p.b.cavity ? p.b : p.a;
          return { a: `${p.wire.label}: ${probeName(e)}`, b: groundRef, expect: "open" as const };
        })
    : [];

  // Neighbouring cavities of each plug this module crimps into.
  const byPlug = new Map<string, Array<{ n: number; label: string; net: string; probe: string }>>();
  for (const p of pieces)
    for (const [e, side] of [[p.a, "a"], [p.b, "b"]] as const) {
      if (!(e.kind === "gt280" || e.kind === "gt150") || !e.cavity) continue;
      const m = /^(.*?)(?:·|pin-)(\d+)$/.exec(e.cavity);
      if (!m) continue;
      const plug = e.cavity.includes("·") ? m[1] : e.at.toUpperCase();
      const list = byPlug.get(plug) ?? [];
      list.push({ n: Number(m[2]), label: p.wire.label, net: nets.find(endNode(p, e, side)), probe: probeName(e) });
      byPlug.set(plug, list);
    }
  const neighbours: ProbeRow[] = [];
  for (const [plug, cavs] of byPlug) {
    const byN = new Map(cavs.map((c) => [c.n, c]));
    for (const c of [...cavs].sort((x, y) => x.n - y.n)) {
      const next = byN.get(c.n + 1);
      if (!next) continue;
      const joined = c.net === next.net;
      neighbours.push({
        a: `${plug} ${c.n} (${c.label})`,
        b: `${plug} ${next.n} (${next.label})`,
        expect: joined ? "beep" : "open",
        note: joined ? "joined in the model (same splice, block or ground)" : undefined,
      });
    }
  }
  return { moduleId, ends, toGround, neighbours, groundRef };
}

// ---------------------------------------------------------------------------
// (b) Power-up
// ---------------------------------------------------------------------------

/** The circuit order of /build step 7 (build-order.ts). A test fails when an
 *  active fuse's circuit is missing here. */
export const CIRCUIT_ORDER = [
  "c-power", "c-charging", "c-ignition", "c-starting", "c-headlights", "c-fog", "c-position", "c-turn", "c-hazard",
  "c-brake", "c-reverse", "c-instruments", "c-wipers", "c-cooling", "c-fuel", "c-horn", "c-accessory", "c-interior",
];

export const activeFuses: Fuse[] = fuses
  .filter((f) => !f.future && f.ratingA > 0)
  .sort((a, b) => CIRCUIT_ORDER.indexOf(a.circuit) - CIRCUIT_ORDER.indexOf(b.circuit) || a.block.localeCompare(b.block) || a.position - b.position);

/** Does a simulation meet a scenario's expectation? */
export function meets(r: SimResult, x: Expectation): boolean {
  const has = (set: Set<string>, [c, t]: [string, string]) => set.has(`${c}.${t}`);
  return (
    (x.live ?? []).every((e) => has(r.live, e)) &&
    (x.dead ?? []).every((e) => !has(r.live, e)) &&
    (x.relaysOn ?? []).every((id) => r.energizedRelays.has(id)) &&
    (x.relaysOff ?? []).every((id) => !r.energizedRelays.has(id)) &&
    (x.grounded ?? []).every((e) => has(r.ground, e)) &&
    (x.floating ?? []).every((e) => !has(r.ground, e))
  );
}

export interface PowerStep {
  fuse: Fuse;
  /** Scenarios that pass with the fuses fitted up to and including this one, and not before. */
  scenarios: Scenario[];
  /** Relays those scenarios energise that no earlier step fitted. */
  relays: string[];
}

/** Scenarios for a running harness: no injected fault, today's engine. */
const runnable = scenarios.filter((s) => !s.state.blownFuse && !s.state.brokenWire && (s.state.engine ?? "nord") === "nord");

export function powerUpSheet(): { before: Scenario[]; steps: PowerStep[]; never: Scenario[] } {
  const ids = activeFuses.map((f) => f.id);
  const passesWith = (s: Scenario, fitted: number) => meets(simulate({ ...s.state, blownFuses: ids.slice(fitted) }), s.expect);
  const placed = new Set<string>();
  const before = runnable.filter((s) => passesWith(s, 0));
  before.forEach((s) => placed.add(s.id));
  const fitted = new Set<string>();
  const steps: PowerStep[] = activeFuses.map((fuse, i) => {
    const now = runnable.filter((s) => !placed.has(s.id) && passesWith(s, i + 1));
    now.forEach((s) => placed.add(s.id));
    const relays: string[] = [];
    for (const s of now)
      for (const r of simulate({ ...s.state, blownFuses: ids.slice(i + 1) }).energizedRelays)
        if (!fitted.has(r)) {
          fitted.add(r);
          relays.push(r);
        }
    return { fuse, scenarios: now, relays };
  });
  return { before, steps, never: runnable.filter((s) => !placed.has(s.id)) };
}

/** The fixed steps before the first blade fuse (#29 done-when (b)). */
export const POWER_UP_PREP = [
  "Battery disconnected. Every blade fuse and every relay out of all three RTMR blocks; the flasher out.",
  `Inline fuses out: ${inlineFuses.map((f) => `${f.id} (${f.ratingA} A)`).join(", ")}.`,
  "In place of the main feed fuse (f-bat-main), fit a 5 A fuse or a 21 W test lamp.",
  "Connect battery + first, then battery − LAST. The test lamp must stay DARK — a lit lamp is a short on a main feed: disconnect and find it.",
  "Lamp dark: disconnect battery −, fit the real main fuses, reconnect battery −. Then fit the blade fuses one at a time, in the order below.",
  "After each fuse: run the listed scenarios (key and switch positions). The listed lamps must light, and the must-stay-dark list must stay dark. A fuse that blows at once is a short on that circuit — stop there.",
];
