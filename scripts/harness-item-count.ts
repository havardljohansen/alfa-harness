/**
 * Counts EVERY discrete item that goes into the finished harness — wires,
 * terminals (crimp), seals, shrink-tube labels, connectors (housings + TPAs),
 * relays, fuses, fuse blocks, diodes, ring/spade lugs, grounds, etc.
 *
 * Not the order BOM (which includes spares + tools). This is the "what's
 * physically in the car when it's done" count.
 *
 * Run: npx tsx scripts/harness-item-count.ts
 */
import { resolvedWires, harness } from "../src/data/harness";
import { connectors } from "../src/data/harness/connectors";
import { fuses } from "../src/data/harness/fuses";
import { relays } from "../src/data/harness/relays";
import { diodes } from "../src/data/harness/diodes";

// ---------------------------------------------------------------------------
// 1. Wires — cut lengths
// ---------------------------------------------------------------------------
const wireActive = resolvedWires.filter((w) => !w.future);
const wireFuture = resolvedWires.filter((w) => w.future);

// ---------------------------------------------------------------------------
// 2. Crimp terminals — 2 per wire (one each end), minus a small allowance
//    for splices where 3 wires share a single terminal (rare). For a
//    first-cut count we use 2× wire count.
// ---------------------------------------------------------------------------
const termsActive = wireActive.length * 2;
const termsFuture = wireFuture.length * 2;

// ---------------------------------------------------------------------------
// 3. Cable seals — one per crimped terminal that lives in a sealed housing.
//    For our build, all GT 280 + GT 150 housings are sealed and all the
//    flying-lead crimps that land at relays/blocks are unsealed (no seal).
//    Approx: ~half the terminals are in sealed housings.
//    Reality: count wires that pass through (via) any sealed connector or
//    terminate at one, double for both ends if both are sealed.
// ---------------------------------------------------------------------------
// Simpler estimate: every terminal landing in a connector body (em1, fc, dl,
// sw3, bh1-bh4, service-break 2-way) gets a cable seal. Approx ~70% of
// terminals.
const sealedRatio = 0.7;
const sealsActive = Math.round(termsActive * sealedRatio);

// ---------------------------------------------------------------------------
// 4. Heat-shrink wire labels — ONE per wire (the identity label).
//    Plus a small allowance for grouped strain-relief shrink at bundles.
// ---------------------------------------------------------------------------
const labelsActive = wireActive.length; // one per wire
const labelsFuture = wireFuture.length;

// ---------------------------------------------------------------------------
// 5. Connector housings — pairs from connectorBom, plus the 1-way MP 280
//    pairs (4 needed: snd-oil, sw-oillight, o2-sensor + 1 spare? no, build
//    count is 3 — o2 is future).
// ---------------------------------------------------------------------------
// Each physical connector pair = 1 male + 1 female housing
const connectorHousings = connectors.length * 2; // both halves
// Plus MP 280 1-way for snd-oil, sw-oillight (active). o2-sensor is future.
const mp280_1way_active = 2 * 2; // 2 devices × (male+female)
const mp280_1way_future = 1 * 2;

// ---------------------------------------------------------------------------
// 6. TPAs — one per sealed housing half. (Some smaller cluster connectors
//    don't use a TPA.)
// ---------------------------------------------------------------------------
// Approx: one TPA per connector pair × 2 (one per half). Cluster connectors
// (sw3 in old design — now gt150) get TPAs too.
const tpas = connectors.length * 2;

// ---------------------------------------------------------------------------
// 7. Relays
// ---------------------------------------------------------------------------
const relaysActive = relays.length;

// ---------------------------------------------------------------------------
// 8. Fuses
// ---------------------------------------------------------------------------
const fusesFitted = fuses.filter((f) => f.ratingA > 0).length;

// ---------------------------------------------------------------------------
// 9. Fuse/relay blocks (PDM + RTMRs)
// ---------------------------------------------------------------------------
const fuseBlocks = harness.fuseBlocks.length;

// ---------------------------------------------------------------------------
// 10. Diodes
// ---------------------------------------------------------------------------
const diodesActive = diodes.length;

// ---------------------------------------------------------------------------
// 11. Battery
// ---------------------------------------------------------------------------
const batteries = 1;

// ---------------------------------------------------------------------------
// 12. Ring/spade lugs at heavy stud terminations + ground hubs
//    Rough estimate: alternator B+, battery main +/−, ground hubs (×4 hubs
//    × several ring terminations each), starter B+, ignition main stud,
//    MIDI fuse holders (×3 = 6 ring lugs).
// ---------------------------------------------------------------------------
const rings = 30; // rough — ring lugs at battery, alt, starter, midi, grounds, etc.
const spades187 = 15; // for relay coil triggers crimped at switches that take spades

// ---------------------------------------------------------------------------
// 13. Ground hubs / busbars
// ---------------------------------------------------------------------------
const groundHubs = 4; // gnd-eng, gnd-front, gnd-dash, gnd-rear

// ---------------------------------------------------------------------------
// 14. Wire — measured in METRES, not pieces. Total active cut length.
// ---------------------------------------------------------------------------
const totalWireMm = wireActive.reduce((a, w) => a + w.lengthMm, 0);

// ---------------------------------------------------------------------------
// Report
// ---------------------------------------------------------------------------
console.log("\nHarness item count (active build, finished install — not order quantities)");
console.log("─".repeat(76));

const rows: [string, string | number][] = [
  ["Wires (cut lengths, active)", wireActive.length],
  ["  + future-provisioned wires", wireFuture.length],
  ["Total wire length (active, cut)", `${(totalWireMm / 1000).toFixed(1)} m`],
  ["", ""],
  ["Crimp terminals (2 per wire ≈)", termsActive],
  ["  + future", termsFuture],
  [`Cable seals (~${Math.round(sealedRatio * 100)}% of terminals in sealed housings)`, sealsActive],
  ["Heat-shrink wire labels (1 per wire)", labelsActive],
  ["", ""],
  ["Connector housings (pairs × 2)", connectorHousings + mp280_1way_active],
  ["  + future MP 280 housings (o2-sensor)", mp280_1way_future],
  ["TPAs (secondary locks)", tpas],
  ["", ""],
  ["Relays", relaysActive],
  ["Diodes (signal-OR + isolation)", diodesActive],
  ["Fuses (fitted in PDM + RTMRs)", fusesFitted],
  ["Fuse/relay blocks (PDM + 2× RTMR)", fuseBlocks],
  ["Battery", batteries],
  ["", ""],
  ["Ring lugs (≈ at heavy stud terminations)", `~${rings}`],
  ["Spade terminals (187/250 at relays/switches)", `~${spades187}`],
  ["Ground hubs / busbars", groundHubs],
];

let total = 0;
for (const [label, value] of rows) {
  if (label === "") {
    console.log("─".repeat(76));
    continue;
  }
  console.log(label.padEnd(54) + String(value).padStart(20));
  if (typeof value === "number") total += value;
  else if (typeof value === "string" && /^~?\d+$/.test(value)) total += parseInt(value.replace("~", ""));
}

console.log("─".repeat(76));
console.log(
  "GRAND TOTAL discrete items (approx, EXCL. wire metres)".padEnd(54) +
    String(total).padStart(20),
);
console.log(`  Of which: ~${termsActive + sealsActive + labelsActive} are sub-millimetre consumables (terminals + seals + labels)`);
console.log(`  And: ~${wireActive.length + connectorHousings + relaysActive + diodesActive + fusesFitted} are countable assembled items`);
console.log(
  `\nWire (volumetric, not piece): ${(totalWireMm / 1000).toFixed(1)} m active across ${wireActive.length} cut lengths`,
);
