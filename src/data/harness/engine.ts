// =============================================================================
// Propagation engine — "what gets power".
// -----------------------------------------------------------------------------
// Pure function. Given an ignition position and switch states, it propagates
// +12 V from the battery through closed switch contacts and energised relay
// contacts, and works out which terminals are LIVE, which can reach GROUND,
// which relays are energised, and therefore which wires/components are powered.
//
// This is BOTH the test backbone (scenarios.ts assert against it) and the core
// the in-app power-state simulator (task #6) will reuse.
// =============================================================================
import { wires } from "./wires";
import { diodes } from "./diodes";
import { relays, fuseBlocks } from "./relays";
import { fuses } from "./fuses";
import { switchComponents, components } from "./components";
import { harnessModules } from "./modules";

export type IgnitionPos = "off" | "run" | "start";

export interface SimState {
  ignition: IgnitionPos;
  /** switch component id -> selected position name. Missing = first position. */
  switches: Record<string, string>;
  // fuelSafetyOpen removed 2026-07-27 (design review M4/M5): rly-fuel was deleted
  // (redundant) and the pump feeds directly from f-ign-8, and the inertia/crash
  // cut-off was declined for a low-pressure carb pump — so there is no relay to
  // de-energise. If an oil-pressure interlock is ever fitted, model it as an
  // inline switch on w-fuel-feed, not a relay-cutoff state.
  /** Fuse id (e.g. "f-ign-3") to simulate as open-circuit / blown. Removes all
   * edges touching that fuse position — bus side, downstream wires, and any
   * PDM explicit edges land on the same endpoint. Boolean outcome: every load
   * fed exclusively through that fuse goes dark. */
  blownFuse?: string;
  /** Several fuses out at once — the power-up sheet (test-sheets.ts) uses it
   *  for "only the fuses fitted so far are in". Same effect as blownFuse per id. */
  blownFuses?: string[];
  /** Wire id to simulate as physically broken / open-circuit. Use for ground-
   * strap fault tests (e.g. "w-gnd-dash" simulates the dash-to-engine ground
   * trunk failing). Also useful for any "what dies if this single wire is cut"
   * coverage. */
  brokenWire?: string;
  /** Which engine module is currently fitted. Default "nord" (today's build).
   * Switching to "155" excludes engine-nord wires from propagation and
   * includes engine-155ts wires instead — simulates the K6+ swap-day state
   * with the same unchanged chassis loom. Chassis-side wires are always
   * included regardless. */
  engine?: "nord" | "155";
}

// Component → owning engine module (precomputed for fast wire filtering).
// A wire is "engine-nord owned" if EITHER endpoint sits in engine-nord (and
// neither sits in engine-155ts). Same for engine-155ts. Wires with neither
// endpoint in an engine module are always-included chassis wires.
const ENGINE_NORD_COMPONENTS = new Set(
  harnessModules.find((m) => m.id === "engine-nord")?.componentIds ?? []
);
const ENGINE_155_COMPONENTS = new Set(
  harnessModules.find((m) => m.id === "engine-155ts")?.componentIds ?? []
);
function wireOwnedBy(w: { from: { component: string }; to: { component: string } }): "nord" | "155" | null {
  const a = w.from.component, b = w.to.component;
  if (ENGINE_NORD_COMPONENTS.has(a) || ENGINE_NORD_COMPONENTS.has(b)) return "nord";
  if (ENGINE_155_COMPONENTS.has(a) || ENGINE_155_COMPONENTS.has(b)) return "155";
  return null;
}

export interface SimResult {
  live: Set<string>; // endpoints "comp.term" carrying +12 V
  ground: Set<string>; // endpoints that can reach ground
  energizedRelays: Set<string>;
  liveWires: Set<string>;
  poweredComponents: Set<string>;
}

const ep = (comp: string, term: string) => `${comp}.${term}`;

// Ground seed = battery negative only. The four chassis ground studs (gnd-eng,
// gnd-dash, gnd-rear, gnd-front) reach battery.- via their explicit strap
// wires (w-bat-gnd, w-gnd-dash, w-gnd-rear, w-gnd-front). Listing them here
// as additional ground sinks would be redundant in normal operation AND would
// silently mask ground-strap fault tests: if we broke w-gnd-dash, the dash
// stud would still register as 'ground' just because it appears in this list,
// and dash-grounded components would falsely propagate. Seed only at the real
// sink (battery.-) and let the wires do the propagation honestly.
const GROUND_NODES = [ep("battery", "-")];
const HOT_NODES = [ep("battery", "+")];

const IGN_POSITION_NAME: Record<IgnitionPos, string> = {
  off: "Off",
  run: "Run",
  start: "Start",
};

// Relays whose coil pin 86 sits at GND (relay bus stud externally tied to
// ground on each dual-bussed Bussmann RTMR) and the switch sources +12V to
// pin 85. Convention: 85 = switched +12V (HOT), 86 = constant GND.
//
// The 7 bussed-RTMR-mounted relays (rtmr-const: turnL/turnR/starter; rtmr-ign:
// fan/ignmain/wlow/whigh) follow this after the 2026-05-31 refactor — their
// coil pin 86 is hardwired to the RTMR ground bus, so the switch supplies +12V
// on pin 85 (hot=85). NOT in this set: the NON-bussed front RTMR relays
// (rly-low/high/fog + rly-horn) + external rly-washer use conventional
// hot=86/gnd=85. rly-horn is LOW-side (86 = constant +12V from the front
// splice, 85 = the one-wire button that grounds through the column) — also
// hot=86/gnd=85, just with the switch on the GROUND side; it lives in the
// non-bussed front RTMR, which (unlike a bussed block) can wire that.
const GROUND_TRIGGERED = new Set([
  "rly-turnL", "rly-turnR", "rly-starter", "rly-brake",   // rtmr-const (rly-horn moved to the non-bussed front RTMR 2026-07-29, M3)
  "rly-fan", "rly-ignmain", "rly-wlow", "rly-whigh", // rtmr-ign (rly-fuel deleted 2026-07-27, M4)
]);

/** Parts that ground through their own metal, with no ground wire (audit
 *  2026-11-30, S7). The engine block and the body are real nodes, so a broken
 *  engine strap (w-eng-strap) or master Off is visible to the simulator.
 *  Body ↔ hub is a bolted stud (gnd-eng through the inner wing), not a wire,
 *  so it is static. Third field: only for that engine variant. The alternator
 *  is NOT here — it has its own ground wire (w-alt-gnd). */
export const CASE_GROUNDS: Array<[string, string, ("nord" | "155")?]> = [
  ["starter.31", "engine-block.g", "nord"],
  ["starter-155.31", "engine-block-155.g", "155"],
  ["body.g", "gnd-eng.g"],
  ["sw-door-l.g", "body.g"],
  ["sw-door-r.g", "body.g"],
];

export interface Edge {
  a: string;
  b: string;
  directed: boolean; // true: current only a -> b (diode)
  /** If this edge IS a fuse (the bus-to-cavity link inside a bussed block, or
   *  a relay-output-to-output-fuse link in the non-bussed front RTMR), the
   *  fuse id. Ignored by simulate(); `protection.ts` uses it to work out which
   *  fuse protects which wire. Tag every new fuse edge or the protection audit
   *  will treat the circuit downstream of it as unprotected. */
  fuse?: string;
}

// Wires that carry an in-series (isolation) diode become directional.
const inlineDiodeByWire = new Map(
  diodes.filter((d) => d.inline).map((d) => [d.onWire, d]),
);

/** Wire edges only, for the fitted engine variant. */
export function wireEdges(engine: "nord" | "155"): Edge[] {
  const edges: Edge[] = [];
  for (const w of wires) {
    // Engine-side filter: skip wires owned by the OTHER engine module.
    const owner = wireOwnedBy(w);
    if (owner && owner !== engine) continue;
    const from = ep(w.from.component, w.from.terminal);
    const to = ep(w.to.component, w.to.terminal);
    const d = inlineDiodeByWire.get(w.id);
    if (d) {
      // anode at `from` unless reversed; current flows anode -> cathode only.
      edges.push(d.reversed ? { a: to, b: from, directed: true } : { a: from, b: to, directed: true });
    } else {
      edges.push({ a: from, b: to, directed: false });
    }
  }
  return edges;
}

/** Every static edge that is NOT a wire: block internals, cavity buses,
 *  junction splices and module pass-throughs. Exported so `protection.ts`
 *  can build the same electrical graph the simulator sees without
 *  re-declaring the block topology (which would drift). */
export function nonWireStaticEdges(engine: "nord" | "155"): Edge[] {
  const edges: Edge[] = [];

  // --- Bussed fuse blocks: input stud feeds every fitted fuse position ------
  for (const b of fuseBlocks.filter((b) => b.bussed)) {
    for (const f of fuses.filter((f) => f.block === b.id && f.ratingA > 0)) {
      edges.push({ a: ep(b.id, "BUS"), b: ep(b.id, f.id), directed: false, fuse: f.id });
    }
  }

  // --- Front RTMR internals (hard-wired) -----------------------------------
  // The owned NON-bussed 15305-4-0-4 front RTMR is wired like the PDM it
  // replaced. It has NO input stud (the -4 has no bussing/studs at all), so
  // `rtmr-front.BUS` here is a LOGICAL constant-feed SPLICE node, not a
  // physical stud: the 40 A MIDI feed (w-front-main) lands on the jct-front-pwr
  // distribution block, whose legs feed the relay commons (rly-low/high/fog/
  // horn.30) and f-front-7 (horn coil) in their individual cavities. Since
  // 2026-11-30 the LOW-beam common is on this constant feed too; the ignition
  // gates rly-low's COIL through rly-low-gate instead — that keeps LOW
  // key-dependent while HIGH stays key-independent, without the ~10 A
  // low-beam load on rly-ignmain. (Until then the low common took its feed
  // from rtmr-ign.f-ign-6, which a non-bussed block allows per relay.)
  // THE ONLY internal edges left in this block are the FUSES themselves — the
  // link between each fuse position's input blade and its output blade.
  //
  // Everything else that used to live here as a static edge (the constant feed
  // to the relay commons + the horn coil, and the relay-output-to-fuse
  // jumpers) is now a REAL WIRE in wires.ts. Håvard's correction 2026-07-29:
  // the non-bussed 15305-4-0-4 "is basically just a grid for terminals, there
  // is no bussing at all" — so every one of those connections is a physical
  // jumper somebody has to crimp, and modelling them as invisible edges kept
  // them out of the BOM, the wire schedule, the build sheets and the length
  // totals. Same defect class as the flasher feed found earlier the same day.
  //
  // Feed distribution is now `jct-front-pwr` (an owned distribution block) and
  // the beams piggyback L→R at the lamps like the fog and parking lamps
  // already did, so no Y-splices are needed at the relay outputs at all.
  for (const f of fuses.filter((x) => x.block === "rtmr-front" && x.ratingA > 0)) {
    edges.push({ a: ep("rtmr-front", `${f.id}-in`), b: ep("rtmr-front", f.id), directed: false, fuse: f.id });
  }

  // --- Case grounds (audit 2026-11-30, S7) ----------------------------------
  // See CASE_GROUNDS below.
  for (const [a, b, eng] of CASE_GROUNDS) {
    if (eng && eng !== engine) continue;
    edges.push({ a, b, directed: false });
  }

  // --- K6+ kit internal pass-throughs (engine=155 only) --------------------
  // Boolean-model abstractions for the kit's internal signal generation:
  // - The ECU's regulated 5V reference is derived from +12V (used by CPS/TPS)
  // - Ignition amps drive their coil-out when powered (we don't model timing)
  // - Sensors with +5V supply generate signals at their .sig output
  // Without these, sensor outputs would be perpetually dead in the boolean
  // model since their physical inputs (crank rotation, throttle position) are
  // not represented.
  if (engine === "155") {
    edges.push({ a: ep("k6plus-ecu", "+12V"), b: ep("k6plus-ecu", "5V-ref"), directed: false });
    edges.push({ a: ep("k6plus-ecu", "+12V"), b: ep("k6plus-ecu", "fan-trg-out"), directed: false });
    edges.push({ a: ep("k6plus-ecu", "+12V"), b: ep("k6plus-ecu", "cts-pass"), directed: false });
    edges.push({ a: ep("k6plus-amp-1", "+12V"), b: ep("k6plus-amp-1", "coil-out"), directed: false });
    edges.push({ a: ep("k6plus-amp-2", "+12V"), b: ep("k6plus-amp-2", "coil-out"), directed: false });
    edges.push({ a: ep("k6plus-cps", "+5V"), b: ep("k6plus-cps", "sig"), directed: false });
    edges.push({ a: ep("k6plus-tps", "+5V"), b: ep("k6plus-tps", "sig"), directed: false });
  }

  // --- Flasher in rtmr-const cavity 5 (NO-762-LED, ISO-280 socket) ----------
  // The flasher's 49 (input) pin sits in the cavity's 30 position. Until
  // 2026-07-29 this was modeled as an internal bond straight to the constant
  // input stud — which (a) contradicted how every OTHER cavity-30 pin in this
  // block is treated (rly-ignmain, rly-starter and the turn relays all take an
  // explicit wire to their 30 pin) and (b) left the whole turn/hazard LOAD path
  // — flasher → both turn-relay commons → four indicators + two repeaters, on
  // 1 mm² wire out to the front clip and the boot — with no protection nearer
  // than the 80 A battery MEGA. It was the only load circuit in the car in that
  // state. The feed is now an explicit fused wire (w-flasher-feed, off f-con-2
  // @ 10 A) like every other cavity-30 pin; see wires.ts.
  //
  // Pass-through (we model "powered", not the oscillation). The flasher's 49a
  // output is exposed at the cavity's 87 pin and jumpered to the turn-relay
  // commons across the RTMR back panel (see w-turnL-30).
  edges.push({ a: ep("flasher", "49"), b: ep("flasher", "49a"), directed: false });

  // --- Junctions: passive splice — all terminals always electrically joined ----
  // A junction component models a heat-shrink butt-splice or similar in-loom
  // merge point. Every pair of terminals is internally connected, both
  // directions. Used where Aptiv cavities prevent landing 2 wires at the
  // same pin so an external splice is the only way to merge.
  for (const c of components) {
    if (c.kind !== "junction") continue;
    for (let i = 0; i < c.terminals.length; i++) {
      for (let j = i + 1; j < c.terminals.length; j++) {
        edges.push({
          a: ep(c.id, c.terminals[i].id),
          b: ep(c.id, c.terminals[j].id),
          directed: false,
        });
      }
    }
  }

  // --- Instrument-light PWM dimmer: either input drives the lamp out ---
  // Directed (input -> output): the module's output is electronically isolated
  // from its control inputs, so a live output must not backfeed an input.
  // Boolean model — brightness level isn't represented, just lit/dark.
  // The PWM has a SINGLE control input `on`: hot whenever the instrument-light
  // switch is in either non-off detent — fed direct from sw-instr.dim (the
  // cumulative first-detent contact, hot in both positions) via sw3.pin-2.
  // Its output lights at one fixed brightness. (History: the diode-OR that
  // combined the two detents was removed 2026-07-27 (F1) as redundant; a 2nd
  // `brt` input drove a BRIGHT preset until 2026-07-27, when the switch's top
  // detent was repurposed to the fog relay and `brt` was removed.)
  edges.push({ a: ep("instr-pwm", "on"), b: ep("instr-pwm", "out"), directed: true });
  // (instr-pwm.brt removed 2026-07-27 — the switch's 2nd detent now drives fog,
  // so the PWM runs a single fixed brightness with no BRIGHT-override input.)

  // Relay coil terminal 85 used to be wired here implicitly (gnd-eng for most,
  // rtmr-const.BUS for the ground-triggered horn relay). Now defined as
  // explicit wires in wires.ts (w-rly-*-gnd + w-rly-horn-pwr) so the build
  // sheet shows them. The GROUND_TRIGGERED set above is still used by
  // simulate() to identify which side of the coil needs +12V vs ground.

  return edges;
}

/** Edges that never change with state. Per-engine variant: only wires
 * belonging to the FITTED engine module are included (chassis + that engine);
 * the other engine's wires are excluded (it's physically unplugged). */
function staticEdges(engine: "nord" | "155"): Edge[] {
  return [...wireEdges(engine), ...nonWireStaticEdges(engine)];
}

// Pre-computed static edge sets for each engine selection. The simulator
// picks one at runtime based on state.engine (default "nord"). Computed
// once per module load — each set is ~250 edges.
const STATIC_NORD = staticEdges("nord");
const STATIC_155 = staticEdges("155");

/** Switch-contact edges for the given state. */
function switchEdges(state: SimState): Edge[] {
  const edges: Edge[] = [];
  for (const sw of switchComponents) {
    if (!sw.positions?.length) continue;
    let posName: string | undefined;
    if (sw.id === "ign-switch") posName = IGN_POSITION_NAME[state.ignition];
    else posName = state.switches[sw.id] ?? sw.positions[0]?.name;
    const pos = sw.positions.find((p) => p.name === posName) ?? sw.positions[0];
    for (const [x, y] of pos?.closes ?? []) {
      edges.push({ a: ep(sw.id, x), b: ep(sw.id, y), directed: false });
    }
  }
  return edges;
}

/** Relay-contact edges given the currently-energised set. */
function relayEdges(energized: Set<string>): Edge[] {
  const edges: Edge[] = [];
  for (const r of relays) {
    if (energized.has(r.id)) {
      edges.push({ a: ep(r.id, "30"), b: ep(r.id, "87"), directed: false });
    } else if (r.type === "SPDT") {
      edges.push({ a: ep(r.id, "30"), b: ep(r.id, "87a"), directed: false });
    }
  }
  return edges;
}

/** Forward reachability from `starts` over the edge set. */
function reachable(edges: Edge[], starts: string[]): Set<string> {
  const fwd = new Map<string, string[]>();
  const add = (k: string, v: string) => {
    const arr = fwd.get(k);
    if (arr) arr.push(v);
    else fwd.set(k, [v]);
  };
  for (const e of edges) {
    add(e.a, e.b);
    if (!e.directed) add(e.b, e.a);
  }
  const seen = new Set<string>(starts);
  const stack = [...starts];
  while (stack.length) {
    const n = stack.pop()!;
    for (const m of fwd.get(n) ?? []) if (!seen.has(m)) {
      seen.add(m);
      stack.push(m);
    }
  }
  return seen;
}

/** Reverse reachability — set of nodes from which any `target` is reachable. */
function canReach(edges: Edge[], targets: string[]): Set<string> {
  const rev: Edge[] = edges.map((e) => ({ a: e.b, b: e.a, directed: e.directed }));
  return reachable(rev, targets);
}

export function simulate(state: SimState): SimResult {
  let baseStatic: Edge[] = state.engine === "155" ? STATIC_155 : STATIC_NORD;

  // Fault injection: blown fuse — remove every edge touching the fuse position.
  // Works uniformly for bussed RTMR fuses (drops the BUS↔fuse edge) and PDM
  // fuses with explicit incoming edges (drops the rly-X.87→f-front-N edge).
  const blown = [...(state.blownFuses ?? []), ...(state.blownFuse ? [state.blownFuse] : [])];
  if (blown.length) {
    const eps = new Set(fuses.filter((f) => blown.includes(f.id)).map((f) => ep(f.block, f.id)));
    baseStatic = baseStatic.filter((e) => !eps.has(e.a) && !eps.has(e.b));
  }
  // Fault injection: broken wire — remove that specific wire's edge(s).
  if (state.brokenWire) {
    const w = wires.find((x) => x.id === state.brokenWire);
    if (w) {
      const a = ep(w.from.component, w.from.terminal);
      const b = ep(w.to.component, w.to.terminal);
      baseStatic = baseStatic.filter((e) => !((e.a === a && e.b === b) || (e.a === b && e.b === a)));
    }
  }

  const base = [...baseStatic, ...switchEdges(state)];

  let energized = new Set<string>();
  let live = new Set<string>();
  let ground = new Set<string>();

  for (let iter = 0; iter < 16; iter++) {
    const edges = [...base, ...relayEdges(energized)];
    live = reachable(edges, HOT_NODES);
    ground = canReach(edges, GROUND_NODES);

    const next = new Set<string>();
    for (const r of relays) {
      const hot = GROUND_TRIGGERED.has(r.id) ? ep(r.id, "85") : ep(r.id, "86");
      const gnd = GROUND_TRIGGERED.has(r.id) ? ep(r.id, "86") : ep(r.id, "85");
      const on = live.has(hot) && ground.has(gnd);
      if (on) next.add(r.id);
    }

    const same = next.size === energized.size && [...next].every((x) => energized.has(x));
    energized = next;
    if (same) break;
  }

  const liveWires = new Set<string>();
  for (const w of wires) {
    if (live.has(ep(w.from.component, w.from.terminal)) || live.has(ep(w.to.component, w.to.terminal))) {
      liveWires.add(w.id);
    }
  }

  const poweredComponents = new Set<string>();
  for (const e of live) poweredComponents.add(e.split(".")[0]);

  return { live, ground, energizedRelays: energized, liveWires, poweredComponents };
}

/** Convenience: is a given component+terminal live? */
export function isLive(result: SimResult, comp: string, term: string) {
  return result.live.has(ep(comp, term));
}
