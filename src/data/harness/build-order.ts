// =============================================================================
// Recommended build order — the sequence to actually assemble this harness.
// Grounds and protection first, then power, then sub-looms by zone, then
// circuit-by-circuit with a test after each. Each phase lists the parts you
// need for it and points at the page with the detail.
// =============================================================================

import { relays } from "./relays";
import { diodes } from "./diodes";
import { connectorBom } from "./connectors";
import { piecesForModule } from "./cut-list";

// Counts in the step text come from the model (#25), so a model change cannot
// leave the sheet saying "11 relays" while the blocks hold 13.
const BLOCKS = ["rtmr-front", "rtmr-ign", "rtmr-const"];
const blockRelays = relays.filter((r) => r.mountedIn && BLOCKS.includes(r.mountedIn));
const inBlock = (b: string) => blockRelays.filter((r) => r.mountedIn === b);
const relayList = (b: string) => inBlock(b).map((r) => r.id.replace(/^rly-/, "")).join("/");
const schottky = diodes.filter((d) => /1N58|SB5|Schottky/i.test(d.suggestion ?? "")).length;
const gt280Pairs = connectorBom.filter((c) => c.pairsNeeded > 0).map((c) => `${c.pairsNeeded}× ${c.ways}-way`).join(" + ");

// Pilot modules (alfa-harness#33). Owner decision 2026-12-02: BOTH, fan-adapter
// first (GT 280, fastons, splices), then switch-cluster (GT 150, fastons). They
// prove the crimp table, the labels, the cut-list format and the test sheet
// before the large looms. Piece counts come from the cut list.
export const PILOT_MODULES = ["fan-adapter", "switch-cluster"] as const;
const builtPieces = (m: string) => piecesForModule(m).filter((p) => !p.wire.future);
const pieceCount = (m: string) => builtPieces(m).length;
const KIND_NAME: Record<string, string> = { gt280: "GT 280", gt150: "GT 150", mp280: "MP 280", spade63: "6.3 faston", piggy63: "6.3 piggyback", spade48: "4.8 faston", piggy48: "4.8 piggyback", ring: "ring", splice: "splice" };
const kinds = (m: string) => [...new Set(builtPieces(m).flatMap((p) => [p.a.kind, p.b.kind]))].map((k) => KIND_NAME[k] ?? k).join(", ");

/** What to check and correct after each pilot, before the next module. */
export const PILOT_CORRECTIONS = [
  "Crimp table (/build): write the die position and strip length that passed for each terminal you crimped. Change any crimp height that did not pass the pull test.",
  "Cut list (/modules): for each piece, compare the cut length with what you needed. Note each piece that was too short or too long, and by how much.",
  "Labels: check that each label is readable after heat-shrink, and that it sits where you can see it with the loom wrapped. Change the label text or position if not.",
  "Cavity and gender: check that each terminal went into the cavity the cut list names, with the gender it names. Correct pin-lock.ts if a cavity was wrong, then add the plug to FROZEN_PLUGS.",
  "Test sheet (/tests): run the module's continuity sheet. Write down each row that was unclear or wrong, and correct test-sheets.ts.",
  "Parts: note each part that was missing, wrong or short on the bench, and correct parts.ts or the order list.",
  "Time: write down how long the module took. Use it to plan the bench sessions for the large looms.",
];

export interface BuildStep {
  text: string;
  ref?: string; // app route with the detail
}

export interface BuildPhase {
  id: string;
  title: string;
  why: string;
  parts: string[]; // what to have on the bench for this phase
  steps: BuildStep[];
}

export const buildOrder: BuildPhase[] = [
  {
    id: "pilot",
    title: "0 · Pilot modules — fan-adapter, then switch-cluster",
    why: "Build the two smallest modules first. They use every terminal family at low cost, so a mistake in the crimp table, the labels, the cut list or the test sheet shows here and not in the main loom.",
    parts: [
      "The trial crimps from the crimp table below, done and passed",
      `fan-adapter parts (${pieceCount("fan-adapter")} pieces: ${kinds("fan-adapter")}) — see its owned vs to-buy table on /modules`,
      `switch-cluster parts (${pieceCount("switch-cluster")} pieces: ${kinds("switch-cluster")}) — see its owned vs to-buy table on /modules`,
    ],
    steps: [
      { text: `Step 1 — build fan-adapter (${pieceCount("fan-adapter")} pieces) from its cut list, then run its continuity sheet.`, ref: "/modules" },
      { text: "Correct the sheets with what fan-adapter showed (the list below) before you start switch-cluster.", ref: "/build" },
      { text: `Step 2 — build switch-cluster (${pieceCount("switch-cluster")} pieces), the first module with GT 150 terminals, then run its continuity sheet.`, ref: "/modules" },
      { text: "Correct the sheets again with what switch-cluster showed. Then start phase 1.", ref: "/build" },
      ...PILOT_CORRECTIONS.map((t) => ({ text: `After each pilot — ${t}` })),
    ],
  },
  {
    id: "prep",
    title: "1 · Prepare & label",
    why: "Everything is one wire colour — the labels are the identity, so get them sorted before you cut anything.",
    parts: ["Dymo Rhino heat-shrink label cartridges", "Printed wire schedule + build sheets"],
    steps: [
      { text: "Print the wire schedule and the per-circuit build sheets to work from.", ref: "/wires" },
      { text: "Load the Dymo heat-shrink cartridge; print each wire's label and slide it on before crimping the second end.", ref: "/build" },
      { text: "Confirm wire to buy by gauge tier and order anything you're short of.", ref: "/shopping" },
      { text: "Measure the real zone distances on the car and update them so cut lengths are exact.", ref: "/lengths" },
    ],
  },
  {
    id: "mount",
    title: "2 · Mount the hardware",
    why: "Fix the fixed points first so you can measure looms to them.",
    parts: [
      "Bussmann RTMR ×3 — two 15306-2-2-4 (bussed: constant + ignition bus) + one 15305-4-0-4 (NON-bussed, OWNED; the front-lamp power centre that replaced the Littelfuse PDM 2026-07-27)",
      `GT 280 sealed connector pairs: ${gt280Pairs} (BH1/BH3/BH4/EM1, fc, the fuel-pump break) — plus the GT 150 plugs (BH2 2× 14-way, gauges, wa, sw3); see /shopping`,
      "Mounting brackets / fasteners",
      "Battery; master cut-off switch (optional)",
    ],
    steps: [
      { text: "Mount all three RTMRs clustered together in the LH front-fender area (the two bussed 15306-2-2-4 + the non-bussed 15305-4-0-4 front-lamp centre). Mount the non-bussed one TERMINALS-DOWN (deep relay cover, no Gore vent → sheds condensation); it takes #10-32 English screws, vs metric M5 on the other two.", ref: "/fuses" },
      { text: "Mount the bulkhead connector halves (the dash-disconnect plugs).", ref: "/fuses" },
      { text: "Fit the battery, and the master cut-off if using one." },
    ],
  },
  {
    id: "grounds",
    title: "3 · Grounds first",
    why: "The ground network is the thing most often skimped — do it before any load wiring so every device has a clean return.",
    parts: ["Ground blocks/busbars ×4 (hub + front + dash + rear)", "Earth braid strap (engine ↔ body)", "16 mm² hub cable + 6 mm² module trunks", "Ring terminals"],
    steps: [
      { text: "Set the engine-bay HUB block. Bond battery − and the engine block to it (16 mm²)." },
      { text: "Install each module's ground block: front clip, dash, rear/boot." },
      { text: "Run ONE thick (6 mm²) trunk from each module block back to the hub — front, dash (through BH1), rear (direct, not via the dash)." },
      { text: "Land every device ground in a section on that section's block — no device grounds straight to the body." },
    ],
  },
  {
    id: "power",
    title: "4 · Main power & protection",
    why: "Get the feeds in and FUSED before anything can be energised.",
    parts: [
      "MIDI/MEGA fuse holders + fuses (≈60–80 A constant feed, ≈40 A front-RTMR feed, ≈60–80 A alt B+)",
      "16–25 mm² cable",
      "Heavy starter cable",
      "Ring terminals",
    ],
    steps: [
      { text: "Battery + → MIDI/MEGA fuse → constant-bus stud; a second ~40 A MIDI fuse → the front-RTMR feed. The non-bussed 15305-4-0-4 has NO input stud — that feed lands on the jct-front-pwr distribution block, which fans out 5 legs (rly-low.30, rly-high.30, rly-fog.30, rly-horn.30, f-front-7 for the horn coil). No Y-splices.", ref: "/bom" },
      { text: "Alternator B+ → battery via its mega-fuse; D+ to the charge warning lamp." },
      { text: "Battery + → starter (heavy cable) and → starter-relay common." },
    ],
  },
  {
    id: "subloom",
    title: "5 · Build the sub-looms by zone",
    why: "Build each zone's bundle on the bench, terminate into the bulkhead plugs, then drop them in.",
    parts: [
      "GXL/TXL wire: 0.75 / 1.5 / 2.5 mm²",
      "Terminals per wire end, as counted on /shopping: GT 280 / GT 150 for the plugs, Metri-Pack 280 for the RTMR cavities, fastons and rings for the devices",
      "Single-wire seals + GT 280 TPA locks",
      "Metri-Pack 280 crimp tool",
      `Diodes ×${diodes.length}: ${diodes.length - schottky}× 1N4007 signal + ${schottky}× Schottky 1N5822 (park-lamp isolation)`,
    ],
    steps: [
      { text: "Cut wires in batches by length band; print + fit the label on each.", ref: "/lengths" },
      { text: "Crimp the terminal, fit a seal, insert into the connector and lock the TPA.", ref: "/fuses" },
      { text: "Build engine-front, dash and rear looms; mate them through the bulkhead plugs." },
    ],
  },
  {
    id: "populate",
    title: "6 · Fit relays & fuses",
    why: "Populate the centres once the wiring behind them is in.",
    parts: [
      "Song Chuan ISO-280 MICRO-280 relays — 15 total: 13 block-mounted (rtmr-front 5: low/low-gate/high/fog/horn · rtmr-ign 4 · rtmr-const 4: turnL/turnR/starter/brake) + rly-washer (washer-adapter) + rly-fa (fan-adapter); plus the NO-762-LED flasher in rtmr-const cavity 5. All three blocks' relay cavities are FULL since 2026-11-30. rly-horn sits in the NON-bussed front RTMR (M3 — one-wire ground-type button needs low-side, which the non-bussed block does and the bussed ones can't). Owned 13 (7 SPST + 6 SPDT); BUY 2 SPST for rly-low-gate + rly-brake (audit 2026-11-30, bomGaps relays-audit-2026-11-30). Front RTMR is micro-280 ONLY — do NOT substitute mini-280 (caps that block at 3 relays)",
      "MINI / ATM blade fuses — assorted ratings + spares",
    ],
    steps: [
      { text: `Plug the ${blockRelays.length} block-mounted relays into their positions (${inBlock("rtmr-front").length} in rtmr-front: ${relayList("rtmr-front")} — the horn wired low-side for the one-wire ground-type button, M3; ${inBlock("rtmr-ign").length} in the ignition RTMR: ${relayList("rtmr-ign")}; ${inBlock("rtmr-const").length} in the constant RTMR: ${relayList("rtmr-const")}). Fit a cavity plug in EVERY unused rear cavity of each block to hold IP66 — the front-block count is in FUSE-RELAY-LAYOUT.md.`, ref: "/fuses" },
      { text: "Drop the NO-762-LED electronic flasher into rtmr-const cavity 5 (ISO-280 socket — no external mount). The washer relay is NOT here; it lives in the washer-adapter sub-module (relocated 2026-06-01).", ref: "/fuses" },
      { text: "Fit the MINI blade fuses to the ratings on the Fuses page; keep spares in the kit.", ref: "/fuses" },
    ],
  },
  {
    id: "circuits",
    title: "7 · Wire & test circuit by circuit",
    why: "Bring it up one circuit at a time and verify each against its user-story before moving on.",
    parts: [
      "AMP 250 (6.3 mm) + 187 (4.8 mm) spade terminals",
      "Electronic (load-independent) flasher NO-762-LED — in rtmr-const cavity 5 (ISO-280 socket), not an external mount",
      "H4 headlight bulbs (if upgrading)",
      "(Heater-fan low/high speed is selected by the fan-adapter's SPDT relay picking between the motor's two windings — no dropping resistor)",
      "USB-C PD converter + Bluetooth-amp stereo (accessory circuit)",
    ],
    steps: [
      { text: "Order: charging → ignition (+ main relay) → starting (+ starter relay) → headlights (switch = beams only) → position/tail (ignition running lights, no switch) → turn/hazard → brake/reverse → instruments → wipers → fan → fuel pump → horn → accessory (USB/stereo) → interior.", ref: "/tests" },
      { text: "After each circuit, set the key + switches and confirm the right things light — and that the WRONG things stay dark (the negative scenarios on /explorer guard the sneak paths).", ref: "/explorer" },
    ],
  },
  {
    id: "finish",
    title: "8 · Loom, secure & road-test",
    why: "Only wrap once it all works — convoluted tubing makes changes painful.",
    parts: ["Convoluted tubing / sleeving", "Adhesive-lined heat-shrink", "Bulkhead grommets", "Cable ties / cloth loom tape"],
    steps: [
      { text: "Convolute/sleeve the looms, secure clear of heat and moving parts, grommet every panel pass-through." },
      { text: "Full function check cold, then a road test (charging voltage, all lights, wipers, fan, horn)." },
    ],
  },
];
