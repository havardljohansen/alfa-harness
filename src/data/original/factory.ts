// =============================================================================
// FACTORY ARCHITECTURE — Alfa Romeo Giulia GT 1300 Junior, Series 2 (10530)
// -----------------------------------------------------------------------------
// A faithful, structured capture of the ORIGINAL wiring, read off the factory
// diagram (owners manual #1490, 11/69) in /reference. This is the reference
// the modern harness is derived from — it makes the original auditable and
// drives the original→modern transformation table.
//
// It is intentionally NOT a full wire-by-wire netlist (we're not rebuilding the
// factory loom) — it captures the architecture: the ignition switch, charging,
// the 10-fuse legend, the colour/gauge code, and the component inventory with
// each item's fate in the modern harness.
// =============================================================================

export const factoryMeta = {
  make: "Alfa Romeo",
  model: "Giulia GT 1300 Junior — Series 2",
  modelCode: "10530",
  chassis: "1230001–1260000 (LHD), 1292001–1295000 (RHD)",
  source: "Owners manual #1490, dated 11/69",
  polarity: "Negative ground (12 V)",
};

// ---------------------------------------------------------------------------
// Ignition switch — 3-position, read from the diagram: the only outputs are
// the run loads (15) and the starter (50); the lights are NOT on it, and there
// is no accessory-only tap. So: STOP / MARCIA (run) / AVVIAMENTO (start).
// ---------------------------------------------------------------------------
export interface FactoryIgnitionPosition {
  name: string;
  din?: string;
  feeds: string;
}

export const factoryIgnition = {
  positions: 3,
  detents: [
    { name: "0 — STOP", feeds: "Nothing." },
    { name: "I — MARCIA (run)", din: "15", feeds: "Ignition coil + the ignition-side fuses (gauges, wipers, fan, turn signals)." },
    { name: "II — AVVIAMENTO (start)", din: "50", feeds: "Starter solenoid (spring-returns to Run)." },
  ] as FactoryIgnitionPosition[],
  terminals: ["30 (battery in)", "15 (run)", "50 (start)"],
  note: "No accessory detent and no lights position — the headlight/position switch is fed from the battery, independent of the key.",
};

// ---------------------------------------------------------------------------
// Charging — dynamo + external regulator (the part the modern harness deletes).
// ---------------------------------------------------------------------------
export const factoryCharging = {
  type: "DC dynamo (generator) + external voltage regulator",
  generatorTerminals: ["D+ / 51 (output)", "DF (field)", "61 (charge lamp)"],
  regulatorTerminals: ["DF", "51", "61"],
  note: "Replaced wholesale by an internally-regulated alternator in the modern harness.",
};

// ---------------------------------------------------------------------------
// Fuses — 10 positions, ALL 8 A, with the factory load legend verbatim.
// `modern` notes where those loads live now.
// ---------------------------------------------------------------------------
export interface FactoryFuse {
  n: number;
  ratingA: number;
  loads: string;
  modern: string;
}

export const factoryFuses: FactoryFuse[] = [
  { n: 1, ratingA: 8, loads: "Lighter, courtesy lights", modern: "Lighter removed (→ hazard switch); courtesy light kept on the constant bus." },
  { n: 2, ratingA: 8, loads: "Wipers, brake lights", modern: "Wipers relayed (ign bus); brake lights on the constant bus." },
  { n: 3, ratingA: 8, loads: "Turn signals, fan", modern: "Turn signals + heater fan relayed (ign bus)." },
  { n: 4, ratingA: 8, loads: "LR tail, L plate, RF parking, reverse", modern: "Position lamps now IGNITION running lights (on with the key, no switch); reverse on the ign bus." },
  { n: 5, ratingA: 8, loads: "RR tail, R plate, LF parking", modern: "Folded in — position lamps are now ignition running lights on one fuse." },
  { n: 6, ratingA: 8, loads: "Gauges", modern: "Gauges + warning lamps on the ign bus." },
  { n: 7, ratingA: 8, loads: "L main beam", modern: "Relay-driven high beam (front RTMR)." },
  { n: 8, ratingA: 8, loads: "R main beam", modern: "Relay-driven high beam (front RTMR)." },
  { n: 9, ratingA: 8, loads: "L dipped beam", modern: "Relay-driven low beam (front RTMR)." },
  { n: 10, ratingA: 8, loads: "R dipped beam", modern: "Relay-driven low beam (front RTMR)." },
];

// ---------------------------------------------------------------------------
// Colour & gauge code (the factory used colour-coded wire; we use one colour +
// labels). Gauge conversion table is straight off the diagram.
// ---------------------------------------------------------------------------
export const factoryWireNote = "All wires 1.0 mm² unless noted; all fuses 8 A.";

export const factoryGaugeTable = [
  { mm2: 1.0, awg: 16 },
  { mm2: 1.5, awg: 14 },
  { mm2: 2.5, awg: 12 },
  { mm2: 4.0, awg: 10 },
];

export const factoryColours = [
  "Black",
  "Gray",
  "Gray/Black",
  "Green",
  "Green/Black",
  "Red",
  "Red/Black",
  "Blue",
  "Blue/Black",
  "Yellow",
  "Yellow/Black",
  "White",
  "White/Black",
  "Brown",
  "Violet",
  "Pink",
];

// ---------------------------------------------------------------------------
// Component inventory — what the factory diagram shows, and each item's fate.
// This is the data-backed version of the "nothing lost" audit.
// ---------------------------------------------------------------------------
export type ModernStatus = "preserved" | "modernized" | "removed" | "added";

export interface FactoryComponent {
  name: string;
  status: ModernStatus;
  modern: string;
}

export const factoryComponents: FactoryComponent[] = [
  // Lighting
  { name: "Headlights L/R (main + dip)", status: "modernized", modern: "Relay-driven from the front-clip RTMR (the owned non-bussed unit that replaced the Littelfuse PDM 2026-07-27), ignition-gated, H4-capable." },
  { name: "Front parking lights L/R", status: "modernized", modern: "Now ignition-fed running lights (on with the key) — off the headlight switch, which is headlights-only." },
  { name: "Front turn signals L/R", status: "modernized", modern: "Relay-driven; weak column switch carries coil current only." },
  { name: "Front fog lamps L/R", status: "added", modern: "Not on the factory car — added 2026-07-27. Relay-driven (rly-fog in the front RTMR, f-front-5), switched by the instrument-light switch's top detent (OFF / instr / instr + fog). Key-on only; case-grounded via their housings." },
  { name: "Side Signal (side markers/repeaters) L/R", status: "preserved", modern: "Restored — flash with the indicators (EU repeater)." },
  { name: "Rear tail/brake L/R", status: "modernized", modern: "Tail on the ignition running-light circuit (on with the key); brake on the constant bus so it works key-off." },
  { name: "Rear turn signals L/R", status: "modernized", modern: "Relay-driven." },
  { name: "Number-plate lights (×2)", status: "preserved", modern: "Both retained on the position circuit." },
  { name: "Reverse light + gearbox switch", status: "preserved", modern: "On the ignition bus." },
  // Signalling / horns
  { name: "Flasher unit", status: "modernized", modern: "Electronic, load-independent; feeds the turn-relay commons." },
  { name: "Horns ×2 + horn relay + button", status: "preserved", modern: "Relay retained (in the non-bussed front RTMR, wired low-side); the one-wire ground-type button grounds the coil, as per factory." },
  { name: "Turn-signal column switch", status: "modernized", modern: "Triggers relay coils only." },
  // Instruments
  { name: "Fuel gauge + tank sender", status: "preserved", modern: "Ignition-fed gauge, sender signal back via the rear loom." },
  { name: "Coolant-temp gauge + sender", status: "preserved", modern: "Unchanged function." },
  { name: "Oil-pressure gauge + sender", status: "preserved", modern: "Unchanged function." },
  { name: "Oil-pressure warning switch", status: "preserved", modern: "Separate from the gauge sender, as per factory." },
  { name: "Speedometer", status: "preserved", modern: "Mechanical; illumination only electrically." },
  { name: "Tachometer", status: "preserved", modern: "Triggered from coil −." },
  { name: "Main-beam tell-tale (blue)", status: "preserved", modern: "From the high-beam feed." },
  { name: "Parking-lights tell-tale (green)", status: "removed", modern: "Dropped — position lamps are now always-on running lights with the key, so a parking tell-tale would just be permanently lit. Redundant." },
  { name: "Turn tell-tale", status: "preserved", modern: "Single lamp OR-fed from both sides via diodes." },
  { name: "Instrument lights + switch", status: "modernized", modern: "Switch fed from ignition (Run). Repurposed 2026-07-27 to a 3-position OFF / instr lights / instr lights + FRONT FOG — the second detent now switches added front fog lamps (via rly-fog in the front RTMR) instead of a PWM bright preset; instrument lighting runs a single fixed brightness." },
  // Comfort
  { name: "Wipers (2-speed self-park) + switch", status: "modernized", modern: "Bosch motor; switch triggers low/high relays; self-park via the low relay." },
  { name: "Washer — manual foot pump (its contact triggers the wipers)", status: "modernized", modern: "Factory item is a foot pump: squirts fluid mechanically and its contact runs the wipers. Rebuild retires the foot pump for a modern electric pump, RELAY-driven (rly-washer, mounted inside the self-contained washer-adapter module — no longer in the RTMR) so the period-correct dash button stays a low-current trigger. Relay is bought (order 280336112); relay + pump install deferred (module unplugs at the 4-pin wa connector)." },
  { name: "Heater fan (blower) + switch", status: "modernized", modern: "Gate relay (rly-fan) feeds the pluggable fan-adapter module across the fc connector; the adapter's SPDT (rly-fa) selects between the 3-wire motor's two windings for low/high — no dropping resistor. Switch carries coil current only." },
  { name: "Interior light + door switches ×2", status: "preserved", modern: "Door-triggered on the constant bus." },
  { name: "Cigar lighter", status: "removed", modern: "Removed — hazard switch fitted in its place." },
  // Engine / power
  { name: "Ignition coil", status: "preserved", modern: "Fed from the ignition bus via the main relay." },
  { name: "Distributor", status: "preserved", modern: "Unchanged (carburetted, points)." },
  { name: "Starter", status: "modernized", modern: "Starter relay added so the ignition switch only carries coil current." },
  { name: "Generator (dynamo)", status: "removed", modern: "Replaced by an internally-regulated alternator." },
  { name: "External voltage regulator", status: "removed", modern: "Gone — regulation is internal to the alternator." },
  { name: "Battery", status: "preserved", modern: "Now feeds the engine-bay distribution; main feeds need MIDI/MEGA fusing." },
  { name: "Fusebox (10 × 8 A)", status: "modernized", modern: "Three Bussmann RTMR blade-fuse/relay centres (constant bus + ignition bus + the front-clip power centre that replaced the Littelfuse PDM 2026-07-27)." },
  // Added (not in the factory diagram)
  { name: "Hazard flashers", status: "added", modern: "All-four flash via the turn relays; works key-off." },
  { name: "Electric fuel pump", status: "added", modern: "Ignition-switched DIRECT off f-ign-8 (low-pressure carb pump). A pump relay was considered and removed as redundant 2026-07-27 — the pump already runs/stops with the key." },
  { name: "Ignition main relay", status: "added", modern: "Offloads the worn ignition switch; feeds the whole ignition bus." },
  { name: "Dedicated star grounds", status: "added", modern: "Per-module ground blocks (front clip / dash / rear), each with one thick trunk back to the engine-bay/battery hub — replaces the factory body-return." },
  { name: "Battery master disconnect", status: "added", modern: "Heavy isolator in the battery ground lead (design review L4) — one flip kills all power for storage / fire-safety / anti-theft, and eliminates every parasitic drain (incl. the H4 low-beam coil drain) when parked." },
  { name: "O2 sensor + AFR gauge", status: "added", modern: "Provisioned (ignition-fed, fused, capped) for the future." },
];

export const factoryArchitectureNotes = [
  "Negative-ground 12 V; DC dynamo + external regulator for charging.",
  "10 fuses, all 8 A; all wire 1.0 mm² unless noted — coarse by modern standards.",
  "Ignition switch is 3-position (Stop / Run / Start) — no accessory detent.",
  "Lights are independent of the ignition (light switch fed from the battery).",
  "Headlight dash switch is a 4-pin assembly with mutually-exclusive contacts (confirmed via AlfaBB 2026-05-28 — three responders converged): one rotary KNOB + a separate dash LEVER together produce 4 electrical positions (OFF / PARK / LOW / HIGH), only one output hot at a time. The 4-headlight GTV variant has overlapping contacts (LOW stays on when HIGH is selected, so all 4 lamps light at high) — that's a different switch part. On this 2-headlight Junior, the only way both H4 filaments light is the column flash stalk held on top of LOW (flash-to-pass). Wire count: 1 constant in + PARK out + LOW out + HIGH out = 4.",
  "Mechanical fuel pump (no electric pump in the factory car).",
  "Windscreen washer is a manual FOOT pump — no electric pump motor; pressing it squirts fluid and its contact runs the wipers (shares the wiper fuse).",
  "Loads switched directly by their dash switches — almost no relays (only the horn).",
  "Grounds returned through the body/chassis — no dedicated ground wiring (the classic reliability weak point the modern star-ground replaces).",
];
