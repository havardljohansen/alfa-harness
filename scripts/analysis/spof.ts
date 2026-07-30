// =============================================================================
// Single-point-of-failure analysis.
//
// For a given switch state and a set of load endpoints that SHOULD be live,
// injects every single wire-break and every single blown-fuse in turn and
// reports which faults take out ALL of the set (common-mode) vs only SOME
// (the set is partially redundant).
//
// WHY: added 2026-07-30 after Håvard asked whether splitting the headlight
// feeds for per-side fusing buys redundancy or just adds failure points. The
// answer only exists as a number. For low beam it was 19 single faults killing
// both lamps, of which per-side fusing would address 2 — while adding a link to
// the shared path and ~6 crimped contacts. Reach for this before any
// "add redundancy" change, so the change is justified by the shared-fault count
// rather than by intuition.
//
//   npx tsx scripts/analysis/spof.ts
// =============================================================================
import { simulate, type SimState } from "../../src/data/harness/engine";
import { wires } from "../../src/data/harness/wires";
import { fuses } from "../../src/data/harness/fuses";

type Endpoint = readonly [string, string];

interface Case {
  label: string;
  state: SimState;
  /** Endpoints that must all be live in the healthy baseline. */
  expect: readonly Endpoint[];
}

const CASES: Case[] = [
  {
    label: "LOW BEAM (both lamps)",
    state: { ignition: "run", switches: { "sw-headlight": "Low" } },
    expect: [["hl-L", "56b"], ["hl-R", "56b"]],
  },
  {
    label: "HIGH BEAM (both lamps)",
    state: { ignition: "run", switches: { "sw-headlight": "High" } },
    expect: [["hl-L", "56a"], ["hl-R", "56a"]],
  },
  {
    label: "FRONT FOG (both lamps)",
    state: { ignition: "run", switches: { "sw-instr": "Inst+Fog" } },
    expect: [["fog-l", "in"], ["fog-r", "in"]],
  },
  {
    label: "TURN LEFT (front + rear + repeater)",
    state: { ignition: "run", switches: { "sw-turn": "Left" } },
    expect: [["turn-fl", "L"], ["turn-rl", "L"], ["side-l", "in"]],
  },
  {
    label: "BRAKE LIGHTS (both)",
    state: { ignition: "run", switches: { "sw-brake": "Pressed" } },
    expect: [["tail-rl", "54"], ["tail-rr", "54"]],
  },
];

function deadIn(state: SimState, set: readonly Endpoint[]): string[] {
  const r = simulate(state);
  return set.filter(([c, t]) => !r.live.has(`${c}.${t}`)).map(([c, t]) => `${c}.${t}`);
}

let exit = 0;
for (const c of CASES) {
  const healthy = deadIn(c.state, c.expect);
  if (healthy.length) {
    console.log(`\n### ${c.label}\n  SKIPPED — baseline not fully lit (dead: ${healthy.join(", ")}).`);
    console.log("  Either the switch position name changed or the circuit regressed.");
    exit = 1;
    continue;
  }
  const all: string[] = [];
  const partial: Array<{ fault: string; dead: string[] }> = [];
  const consider = (fault: string, state: SimState) => {
    const d = deadIn(state, c.expect);
    if (d.length === c.expect.length) all.push(fault);
    else if (d.length > 0) partial.push({ fault, dead: d });
  };
  for (const w of wires) consider(`wire ${w.id}`, { ...c.state, brokenWire: w.id });
  for (const f of fuses.filter((f) => f.ratingA > 0)) consider(`fuse ${f.id}`, { ...c.state, blownFuse: f.id });

  console.log(`\n### ${c.label}`);
  console.log(`  COMMON-MODE — single faults that kill ALL ${c.expect.length}: ${all.length}`);
  for (const f of all) console.log(`    ${f}`);
  console.log(`  PARTIAL — single faults that kill only some: ${partial.length}`);
  for (const p of partial) console.log(`    ${p.fault.padEnd(30)} → dead: ${p.dead.join(", ")}`);
}
process.exit(exit);
