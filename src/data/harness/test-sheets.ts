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
//     An INLINE DIODE is not a beep: it is a diode-mode row, and its two sides
//     are not joined. An inline-fuse wire beeps only with its fuse fitted.
// (b) POWER-UP, once, in the car: a test lamp in series with battery − (so
//     every feed, the unfused starter cable too, goes through it), then one
//     blade fuse at a time. The coil and starter fuses come LAST. After each fuse,
//     the scenarios that now pass — simulated with ONLY the fuses fitted so far
//     — are the ones to run. A check that something stays DARK passes with no
//     fuses at all, so every scenario with one runs again after the last fuse.
// =============================================================================
import { resolvedWires, nodesById } from "./index";
import { harnessModules, moduleOf } from "./modules";
import { piecesForModule, type Piece, type PieceEnd } from "./cut-list";
import { isInternalLink } from "./terminations";
import { isGroundTerminal } from "./protection";
import { fuses } from "./fuses";
import { inlineFuses } from "./inline-fuses";
import { scenarios, type Scenario, type Expectation } from "./scenarios";
import { diodes } from "./diodes";
import { simulate, type SimResult } from "./engine";
import type { Fuse } from "./types";

// ---------------------------------------------------------------------------
// (a) Continuity
// ---------------------------------------------------------------------------

export interface ProbeRow {
  a: string;
  b: string;
  expect: "beep" | "open" | "diode";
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

/** Inline (series) diodes by wire: a meter in beep mode reads them open. */
const inlineDiodeOn = new Map(diodes.filter((d) => d.inline).map((d) => [d.onWire, d]));
const inlineFuseOn = new Map(inlineFuses.map((f) => [f.onWire, f]));

export function continuitySheet(moduleId: string): ContinuitySheet {
  const pieces = piecesForModule(moduleId).filter((p) => !p.wire.future);
  const nets = new Nets();
  const groundNodes = new Set<string>();
  for (const p of pieces) {
    const na = endNode(p, p.a, "a");
    const nb = endNode(p, p.b, "b");
    // Not joined through a diode: two wires that meet only through diodes
    // must not be called a beep, and a short across them must still show.
    if (!inlineDiodeOn.has(p.wire.id)) nets.union(na, nb);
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

  const ends: ProbeRow[] = pieces.map((p) => {
    const a = `${p.wire.label}: ${probeName(p.a)}`;
    const b = probeName(p.b);
    const d = inlineDiodeOn.get(p.wire.id);
    if (d) {
      const anodeAtA = !d.reversed;
      return {
        a,
        b,
        expect: "diode",
        note: `${d.id}${p.of > 1 ? " (if the diode is in this piece; else beep)" : ""}: meter on diode mode — red on ${anodeAtA ? "A" : "B"}, black on ${anodeAtA ? "B" : "A"} reads 0.2–0.8 V; reversed reads OL. A beep both ways is a shorted or bypassed diode.`,
      };
    }
    const f = inlineFuseOn.get(p.wire.id);
    if (f) return { a, b, expect: "beep", note: `${f.id} must be fitted for this row (it is in this wire).` };
    return { a, b, expect: "beep" };
  });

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

/** Fitted LAST in the power-up (Fable review of #48): the coil fuse — on
 *  points ignition a live coil with the key in Run overheats — and the starter
 *  fuse, so nothing cranks until the rest of the harness is proven. The
 *  ignition SWITCH feed (f-con-7) and the main ignition relay stay early: every
 *  ignition-fed circuit needs them. */
export const LAST_FUSES = ["f-ign-1", "f-con-8"];
const lastIdx = (id: string) => LAST_FUSES.indexOf(id);

export const activeFuses: Fuse[] = fuses
  .filter((f) => !f.future && f.ratingA > 0)
  .sort(
    (a, b) =>
      lastIdx(a.id) - lastIdx(b.id) ||
      CIRCUIT_ORDER.indexOf(a.circuit) - CIRCUIT_ORDER.indexOf(b.circuit) ||
      a.block.localeCompare(b.block) ||
      a.position - b.position,
  );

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
  /** Other parts to fit at this step (the flasher at the first turn/hazard fuse). */
  parts: string[];
}

/** A scenario with a must-stay-dark / must-stay-off / must-float check. */
const hasNegative = (s: Scenario) => !!(s.expect.dead?.length || s.expect.relaysOff?.length || s.expect.floating?.length);

/** Scenarios for a running harness: no injected fault, today's engine. */
const runnable = scenarios.filter((s) => !s.state.blownFuse && !s.state.brokenWire && (s.state.engine ?? "nord") === "nord");

export function powerUpSheet(): { before: Scenario[]; steps: PowerStep[]; never: Scenario[]; final: Scenario[] } {
  const ids = activeFuses.map((f) => f.id);
  const passesWith = (s: Scenario, fitted: number) => meets(simulate({ ...s.state, blownFuses: ids.slice(fitted) }), s.expect);
  const placed = new Set<string>();
  const before = runnable.filter((s) => passesWith(s, 0));
  before.forEach((s) => placed.add(s.id));
  const fitted = new Set<string>();
  let flasherFitted = false;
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
    const parts: string[] = [];
    if (!flasherFitted && (fuse.circuit === "c-turn" || fuse.circuit === "c-hazard")) {
      flasherFitted = true;
      parts.push("flasher");
    }
    return { fuse, scenarios: now, relays, parts };
  });
  // Every negative check again with ALL fuses in: only then can a reversed or
  // missing isolation diode show (d-park-ign-iso, d-turn-feed, d-foot-wiper).
  const final = runnable.filter(hasNegative);
  return { before, steps, never: runnable.filter((s) => !placed.has(s.id)), final };
}

/** The fixed steps before the first blade fuse (#29 done-when (b)). */
export const POWER_UP_PREP = [
  "Gearbox in neutral, handbrake on. Disconnect the coil − (points) lead so the engine cannot start. Key out.",
  "Both battery cables off. Master switch (sw-master) Off. Every blade fuse, every relay and the flasher out of all three RTMR blocks.",
  `Inline fuses IN: ${inlineFuses.map((f) => `${f.id} (${f.ratingA} A)`).join(", ")}. The starter cable (w-start-b) has no fuse — during the test the lamp is its only protection.`,
  "Ohmmeter between the loose battery + cable lug and body ground: it must NOT read near 0 Ω. Near 0 Ω is a short on a main feed or the starter cable — find it before any battery connection.",
  "Prove the test lamp (21 W bulb on two leads): touch it across battery + and −. It must light. A lamp that does not light proves nothing below.",
  "Connect battery + only. Put the test lamp in series between the battery − post and the loose battery − cable. Then master switch On. Every feed, the starter cable too, now goes through the lamp.",
  "The lamp must stay DARK. Full brightness = a short to ground on a feed: master Off and find it. A faint glow = a small drain (a clock, a stuck relay): find it, then continue.",
  "Lamp dark: master Off, remove the lamp, connect battery −, master On. Then fit the blade fuses one at a time, in the order below.",
  "After each fuse: run the listed scenarios (key and switch positions). The listed lamps must light, and the must-stay-dark list must stay dark. A fuse that blows at once is a short on that circuit — stop there.",
  "A fuse that feeds a relay contact has no load until a LATER step fits that relay. Check its circuit again at that step.",
  "Reconnect the coil − lead only after the last fuse and the final checks, and only to start the engine.",
];
