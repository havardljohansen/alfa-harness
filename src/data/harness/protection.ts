// =============================================================================
// Overcurrent protection audit — WHICH FUSE PROTECTS WHICH WIRE.
// -----------------------------------------------------------------------------
// Answers the only question that matters for a harness fire: for each wire,
// what is the largest fuse that can deliver current into it? If that fuse is
// rated above the wire's ampacity, the fuse will not open before the wire
// overheats.
//
// WHY THIS EXISTS (audit 2026-07-29). `validateModel()` used to answer this by
// matching fuse.circuit === wire.circuit and taking the FIRST hit. That had two
// structural blind spots:
//
//   (a) a circuit with NO fuse row was skipped ENTIRELY — `.find()` returned
//       undefined and the check `continue`d. So the circuits most in need of the
//       check (c-turn, which genuinely had no fuse at all) were exactly the ones
//       it could never look at. The unfused turn/hazard load path lived in the
//       model for two months with a green test suite.
//   (b) `.find()` took the first fuse of a circuit, not the largest, so
//       c-headlights validated against f-front-1 @ 10 A while f-ign-6 @ 15 A
//       also fed that circuit.
//
// Circuit membership is a LABEL. Protection is a TOPOLOGY. This module walks the
// topology: from each fuse's output terminal, reachability stops at any other
// fuse, so every wire is attributed to the fuse(s) that actually feed it.
//
// The graph is built from the same edges the simulator uses (`engine.ts`
// exports them) so the two can't drift. Switches and relay contacts are treated
// as CLOSED — protection must hold in every switch position, not just the
// default one.
// =============================================================================
import type { ResolvedWire } from "./types";
import { wires } from "./wires";
import { resolveWire } from "./derive";
import { relays } from "./relays";
import { fuses } from "./fuses";
import { inlineFuses } from "./inline-fuses";
import { switchComponents, components } from "./components";
import { nonWireStaticEdges } from "./engine";

const ep = (c: string, t: string) => `${c}.${t}`;

export interface Feeder {
  id: string;
  ratingA: number;
  /** "blade" = MINI/ATM in a block position; "inline" = MIDI/MEGA on a wire. */
  kind: "blade" | "inline";
}

interface Link {
  a: string;
  b: string;
  fuse?: string;
}

/** Build the worst-case electrical graph: every switch position closed, every
 *  relay contact closed. Fuse links carry their fuse id so traversal can stop
 *  at them. */
function buildLinks(): Link[] {
  const links: Link[] = [];

  // Wires — an inline MIDI/MEGA makes the wire itself a fuse link.
  const inlineByWire = new Map(inlineFuses.map((f) => [f.onWire, f.id]));
  for (const w of wires) {
    links.push({
      a: ep(w.from.component, w.from.terminal),
      b: ep(w.to.component, w.to.terminal),
      fuse: inlineByWire.get(w.id),
    });
  }

  // Block internals + junction splices + module pass-throughs, straight from
  // the simulator's own topology (fuse links already tagged there).
  // Engine variant "155" is a superset for reachability purposes: it adds the
  // K6+ pass-throughs without removing any chassis edge.
  // EXCEPT the K6+ kit's internal links (ECU +12V → 5V-ref / fan-trg-out /
  // cts-pass, amp +12V → coil-out, sensor +5V → sig). The simulator needs them
  // to say "this output is on", but in the real kit each one is a regulator or
  // driver output with its own current limit — not copper from the 12 V fuse.
  // Tracing f-ign-1 through them flagged 0.5 mm² sensor wires as over-fused
  // (audit 2026-11-30, S5).
  const isKitInternal = (e: { a: string; b: string }) =>
    e.a.split(".")[0] === e.b.split(".")[0] && e.a.startsWith("k6plus-");
  for (const e of nonWireStaticEdges("155")) if (!isKitInternal(e)) links.push({ a: e.a, b: e.b, fuse: e.fuse });
  for (const e of nonWireStaticEdges("nord")) links.push({ a: e.a, b: e.b, fuse: e.fuse });

  // Switch contacts — ALL positions closed (worst case).
  for (const sw of switchComponents)
    for (const p of sw.positions)
      for (const [x, y] of p.closes) links.push({ a: ep(sw.id, x), b: ep(sw.id, y) });

  // Relay contacts closed (both throws for SPDT — worst case).
  for (const r of relays) {
    links.push({ a: ep(r.id, "30"), b: ep(r.id, "87") });
    if (r.type === "SPDT") links.push({ a: ep(r.id, "30"), b: ep(r.id, "87a") });
  }

  return links;
}

const links = buildLinks();

// Relay coil pins are not a current path to the contact side — a fault
// downstream of a coil is limited by the coil, not by the contact's fuse.
const RELAY_COIL_PINS = new Set(relays.flatMap((r) => [ep(r.id, "85"), ep(r.id, "86")]));

const adjacency = (() => {
  const m = new Map<string, Link[]>();
  for (const l of links) {
    if (l.fuse) continue; // traversal never crosses a fuse
    for (const k of [l.a, l.b]) {
      const arr = m.get(k);
      if (arr) arr.push(l);
      else m.set(k, [l]);
    }
  }
  return m;
})();

/** Endpoints reachable from `start` without crossing any fuse. */
function downstreamOf(start: string): Set<string> {
  const seen = new Set([start]);
  const stack = [start];
  while (stack.length) {
    const n = stack.pop()!;
    if (RELAY_COIL_PINS.has(n) && n !== start) continue;
    for (const l of adjacency.get(n) ?? []) {
      const m = l.a === n ? l.b : l.a;
      if (!seen.has(m)) {
        seen.add(m);
        stack.push(m);
      }
    }
  }
  return seen;
}

/** Every overcurrent device, keyed to the endpoint it feeds into. */
export const feeders: Array<Feeder & { out: string }> = [
  ...fuses
    .filter((f) => f.ratingA > 0)
    .map((f) => ({ id: f.id, ratingA: f.ratingA, kind: "blade" as const, out: ep(f.block, f.id) })),
  ...inlineFuses.flatMap((f) => {
    const w = wires.find((x) => x.id === f.onWire);
    if (!w) return [];
    return [{ id: f.id, ratingA: f.ratingA, kind: "inline" as const, out: ep(w.to.component, w.to.terminal) }];
  }),
];

const reachOf = new Map(feeders.map((f) => [f.id, downstreamOf(f.out)]));

/** Which fuses can deliver current into this wire (both ends downstream of
 *  the fuse without crossing another fuse). */
export function feedersFor(w: { from: { component: string; terminal: string }; to: { component: string; terminal: string } }): Feeder[] {
  const a = ep(w.from.component, w.from.terminal);
  const b = ep(w.to.component, w.to.terminal);
  return feeders
    .filter((f) => reachOf.get(f.id)!.has(a) && reachOf.get(f.id)!.has(b))
    .map(({ id, ratingA, kind }) => ({ id, ratingA, kind }));
}

/** Wires where overcurrent protection is deliberately NOT required, keyed to
 *  the reasoning. Applies to BOTH failure modes (no fuse at all, and a feeding
 *  fuse above ampacity) — a wire that is battery-direct by design is exempt
 *  however the audit happens to classify it.
 *
 *  Anything NOT listed here that the audit flags is a defect. Adding an entry
 *  is a design decision: write the reasoning, and put it in the wire's note too. */
export const PROTECTION_EXEMPT: Record<string, string> = {
  // --- Upstream of all protection by definition -----------------------------
  // The MIDI/MEGA holders bolt to the battery post on these very cables, so
  // the stub between post and fuse cannot itself be fused. Kept as short as
  // physically possible. See inline-fuses.ts.
  "w-bat-main": "battery + → rtmr-const stud; the 80 A MEGA sits on this cable at the post",
  "w-front-main": "battery + → front-RTMR splice; the 40 A MIDI sits on this cable at the post",
  "w-alt-b": "alternator B+ → battery; the 80 A MEGA sits on this cable at the post",
  "w-alt-155-b": "155 TS equivalent of w-alt-b (future) — same MEGA-at-the-post arrangement",

  // --- Cranking path: battery-direct by design (review M8) ------------------
  // A fuse that opens mid-crank strands the car. Runs are short and heavy, the
  // only load is the starter solenoid, and it's momentary. Standard OEM
  // practice. The audit reads these as fed by f-alt-b @ 80 A because the
  // alternator lands on battery.+ — an artifact of tracing through the post,
  // not a real protection claim.
  "w-start-b": "battery + → starter B+ (25 mm²) — battery-direct cranking cable, review M8",
  "w-starter-155-30": "155 TS equivalent of w-start-b (future)",
  "w-em1-strt-chassis": "rly-starter.87 → em1 pin 9 — momentary solenoid trigger, downstream of the crank feed",
  "w-em1-strt-engine-nord": "engine-side leg of the solenoid trigger",
  "w-em1-strt-engine-155": "155 TS engine-side leg of the solenoid trigger (future)",

  // --- Front-clip distribution pigtails -------------------------------------
  // ~150 mm legs from the jct-front-pwr distribution block to the three front
  // relay commons + the horn coil, behind the 40 A MIDI. They read as
  // "over-fused" (2.5 mm², 20 A) but 2.5 mm² is the heaviest an MP-280 cavity
  // terminal barrel accepts, so a heavier wire physically cannot land there.
  // The real bound on each leg is the relay it feeds — 35 A contact, 30 A
  // cavity terminal — and the MIDI is sized to protect the FEED CABLE, not
  // these stubs. Same reasoning as the ignition-bus feed below.
  "w-hl-lo-com": "distribution block → rly-low.30; same as w-front-pwr-high (moved off f-ign-6 2026-11-30)",
  "w-front-pwr-high": "distribution block → rly-high.30; ~150 mm in-block leg, bounded by the relay/cavity rating",
  "w-front-pwr-fog": "distribution block → rly-fog.30; same",
  "w-front-pwr-horn": "distribution block → rly-horn.30; same",

  // --- K6+ ignition amp outputs (future, 155 swap) --------------------------
  // amp coil-out → coil pack. The amp's driver sets the current (it switches the
  // coil primary); the 12 V feed side of each amp is fused on f-ign-1. These
  // read as unprotected only since the kit-internal links left the protection
  // graph (audit 2026-11-30, S5) — before that they borrowed f-ign-1 through
  // the amp as if it were copper.
  "w-k6-coil1-drive": "K6+ amp 1 coil-out → coil 1; current set by the amp driver (future)",
  "w-k6-coil2-drive": "K6+ amp 2 coil-out → coil 2; same (future)",

  // --- Turn tell-tale taps (audit 2026-11-30, S5) ---------------------------
  // 0.5 mm² carrying ~0.05 A, but they hang off the turn-relay outputs, so the
  // largest fuse behind them is f-con-2 @ 10 A (the indicator load fuse; it
  // cannot drop — hazards draw ~7.7 A incandescent). 10 A is above the 7.5 A
  // bundled rating but below the 12 A FLRY 0.5 mm² datasheet figure, and the
  // 1N4007 isolation diode sits in series on the two short engine-bay legs.
  // Accepted rather than adding an inline fuse for a tell-tale lamp.
  "w-tell-L": "rly-turnL.87 → tell-tale junction via d-tell-L; f-con-2 10 A < 12 A datasheet rating (S5)",
  "w-tell-R": "rly-turnR.87 → tell-tale junction via d-tell-R; same",
  "w-tell-out": "tell-tale junction → wl-turn across bh2; same 10 A vs 12 A reasoning (S5)",
  "w-front-pwr-horn-coil": "distribution block → f-front-7 input blade; in-block leg upstream of its own 5 A fuse (audit 2026-11-30, S5)",

  // --- Relay-output → fuse-input jumpers (front RTMR) ------------------------
  // Downstream-of-relay fusing means these ~150 mm cavity-to-cavity jumpers sit
  // UPSTREAM of their own fuse by construction, so their only upstream device
  // is the 40 A MIDI. Same bound + same terminal-barrel ceiling as the
  // distribution pigtails above.
  //
  // w-hl-lo-fuse joined this list 2026-11-30: rly-low's common moved from
  // f-ign-6 to the front constant feed (ignition now gates the coil via
  // rly-low-gate), so it is the same in-block jumper as its siblings.
  "w-hl-lo-fuse": "rly-low.87 → f-front-1 input blade; upstream of its own fuse by construction",
  "w-hl-hi-fuse": "rly-high.87 → f-front-3 input blade; upstream of its own fuse by construction",
  "w-fog-fuse": "rly-fog.87 → f-front-5 input blade; same",
  "w-horn-fuse": "rly-horn.87 → f-front-6 input blade; same",

  // --- Ignition-bus feed ----------------------------------------------------
  // 6 mm² (50 A in this project's deliberately conservative table; real GXL
  // 6 mm² carries ~60-75 A) fed through the 80 A MEGA. Not fused separately
  // because the LIMIT on this path is rly-ignmain's 35 A contacts, not the
  // cable — a downstream fault is bounded by the relay long before the cable
  // is at risk, and both runs are short, heavy, and inside the RTMR cluster in
  // the engine bay. Adding a MIDI here would protect a cable that the relay
  // already protects. FLAGGED FOR REVIEW at the 2026-07-29 audit — revisit if
  // the ign-bus ever grows past what a 35 A relay should carry (fitted-fuse
  // sum is already 92.5 A, though heavily diversified).
  "w-ignmain-30": "rtmr-const.BUS → rly-ignmain.30 — bounded by the relay's 35 A contacts, not the 80 A MEGA",
  "w-ignmain-bus": "rly-ignmain.87 → rtmr-ign.BUS — same; the relay is the limiting element",
};

export interface ProtectionFinding {
  wire: string;
  name: string;
  mm2: number;
  ampacity: number;
  /** "over-fused" = a feeding fuse is rated above the wire's ampacity.
   *  "unprotected" = no overcurrent device feeds this wire at all. */
  issue: "over-fused" | "unprotected";
  worst?: Feeder;
  feeders: Feeder[];
}

// --- Ground-return detection ------------------------------------------------
// A wire is on the return side if it lands on a ground hub, or if EITHER of
// its endpoint terminals is a ground terminal. "Ground terminal" is read off
// the model's own DIN 72552 designation (31 = ground) with a fallback to the
// conventional terminal ids, which covers the handful of modern components
// (K6+ ECU, washer pump) whose pins have no DIN equivalent.
//
// This deliberately catches SWITCHED-ground legs too — e.g. int-light.sw
// (DIN 31) → sw-door-l.in, the period-correct topology where the door switch
// gates the ground side. Those are return conductors even though neither end
// is a ground hub.
const GROUND_NODES = new Set(components.filter((c) => c.kind === "ground").map((c) => c.id));
const GROUND_TERMINAL_IDS = new Set(["g", "gnd", "-", "31"]);
const terminalsOf = new Map(components.map((c) => [c.id, c.terminals]));
export function isGroundTerminal(comp: string, term: string): boolean {
  if (GROUND_TERMINAL_IDS.has(term)) return true;
  return terminalsOf.get(comp)?.find((t) => t.id === term)?.din === "31";
}
const isGroundWire = (w: ResolvedWire) =>
  GROUND_NODES.has(w.from.component) ||
  GROUND_NODES.has(w.to.component) ||
  isGroundTerminal(w.from.component, w.from.terminal) ||
  isGroundTerminal(w.to.component, w.to.terminal);

/** Wires whose protection doesn't hold.
 *
 *  One structural exemption, deliberate. (Signal wires were skipped until
 *  2026-11-30; audit S5 found a 0.5 mm² coil leg on the 40 A MIDI hiding
 *  behind that skip, so they are checked like every other wire now.)
 *  - GROUND wires carry return current, not source current. A fuse in a ground
 *    path is an anti-pattern — it converts a broken bond into a floating
 *    chassis, which is more dangerous than the fault it guards. Return current
 *    is already bounded by the supply-side fuse of the same circuit. The
 *    battery master disconnect (sw-master) is the control on the ground side. */
export function protectionFindings(): ProtectionFinding[] {
  const out: ProtectionFinding[] = [];
  const resolved: ResolvedWire[] = wires.map(resolveWire);

  for (const w of resolved) {
    if (isGroundWire(w)) continue;
    if (PROTECTION_EXEMPT[w.id]) continue;
    const fs = feedersFor(w);
    // A signal wire that NO fuse reaches is on the return side of a load
    // (gauge → sender, relay coil → ground bus or button): its current is
    // bounded by that load. Every + side wire is reached by at least the
    // battery-post MEGA/MIDI, so "no feeder" cannot hide an unfused + wire.
    // Signal wires are still checked for over-fusing below.
    if (!fs.length && w.gaugeClass === "signal") continue;
    if (!fs.length) {
      out.push({
        wire: w.id,
        name: w.name,
        mm2: w.mm2,
        ampacity: w.ampacity,
        issue: "unprotected",
        feeders: [],
      });
      continue;
    }
    const worst = fs.reduce((x, y) => (y.ratingA > x.ratingA ? y : x));
    if (worst.ratingA > w.ampacity) {
      out.push({
        wire: w.id,
        name: w.name,
        mm2: w.mm2,
        ampacity: w.ampacity,
        issue: "over-fused",
        worst,
        feeders: fs,
      });
    }
  }
  return out;
}
