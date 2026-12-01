import type { DeviceComponent, SwitchComponent } from "./types";

// Shorthand for a terminal.
const t = (id: string, label: string, din?: string) => ({ id, label, din });

// ===========================================================================
// POWER / CHARGING / STARTING / IGNITION
// ===========================================================================
const power: DeviceComponent[] = [
  {
    id: "battery",
    name: "Battery (12 V, neg. ground)",
    kind: "battery",
    zone: "battery",
    terminals: [t("+", "Positive — constant hot", "30"), t("-", "Negative — chassis ground", "31")],
  },
  {
    id: "gnd-eng",
    name: "Ground HUB — engine bay / battery",
    kind: "ground",
    zone: "engine-front",
    terminals: [t("g", "Central star-ground hub (battery − + engine block + body)", "31")],
    note: "The star point. Battery − and the engine-block strap land here; every module ground block (front / dash / rear) runs ONE thick cable back to this hub. Engine, alternator and coil/sender grounds are local to this block.",
  },
  {
    id: "gnd-front",
    name: "Ground block — front clip",
    kind: "ground",
    zone: "engine-front",
    terminals: [t("g", "Front-clip ground block", "31")],
    note: "Collects every ground in the detachable front clip (headlights, side repeaters, horns). One thick trunk (GND.FRONT) runs back to the battery hub; detaches with the clip as a heavy ring/stud, separate from the BH4 signal plug. Since gnd-front and gnd-eng sit adjacent to each other in the engine bay (front clip terminates right next to the Bussmann blocks), the 'trunk' is intended as a SHORT (~15–30 cm) bolted copper strap between adjacent studs on the same physical ground bar — not a long cable run. Electrically still a star topology (local collection here, single trunk to the hub), but the physical implementation is essentially two ring lugs on the same block.",
  },
  {
    id: "gnd-dash",
    name: "Ground block — dash",
    kind: "ground",
    zone: "dash",
    terminals: [t("g", "Dash ground block", "31")],
    note: "Collects the dash module grounds (gauges, tell-tales, dimmer, horn button). One thick trunk (GND.DASH) back to the battery hub as a SEPARATE dedicated heavy cable — NOT through BH1 (6 mm² won't fit the MP280 connector terminals, and a ground belongs on a stud, not a signal pin). Matches the front/rear ground trunks. (design review L1 — reconciled with w-gnd-dash.)",
  },
  {
    id: "gnd-rear",
    name: "Ground block — rear / boot",
    kind: "ground",
    zone: "rear",
    terminals: [t("g", "Rear ground block (boot)", "31")],
    note: "Collects the rear module grounds (tails, plates, fuel pump). One thick trunk (GND.REAR) runs the length of the car straight back to the battery hub — not daisy-chained through the dash.",
  },
  {
    id: "engine-block",
    name: "Engine block (Nord) — case-ground node",
    kind: "ground",
    zone: "engine-rear",
    terminals: [t("g", "Block metal: starter, alternator, coil and sender case grounds", "31")],
    note: "Audit 2026-11-30 (S7). The block is the return path for the starter (cranking current), the alternator case and the senders, which have no ground wire of their own. It reaches the hub ONLY through the engine strap (w-eng-strap) — before this node existed the cranking return lived in prose and a broken strap could not be tested. Detaches with the engine.",
  },
  {
    id: "engine-block-155",
    name: "Engine block (155 TS) — case-ground node",
    kind: "ground",
    zone: "engine-rear",
    future: true,
    terminals: [t("g", "Block metal: 155 starter, alternator, amp and coil-pack case grounds", "31")],
    note: "FUTURE — the 155 TS block. Same role as engine-block; bonds to the hub through w-eng-strap-155.",
  },
  {
    id: "body",
    name: "Body shell — case-ground node",
    kind: "ground",
    zone: "cabin",
    terminals: [t("g", "Body metal (door pillars, panels)", "31")],
    note: "Audit 2026-11-30 (S7). Parts that ground through their mounting to the body steel (the door pin switches) land here. The body is bonded to the hub where the gnd-eng stud bolts through the inner wing — a bolted joint, not a wire, so it is a static link in engine.ts and cannot be 'broken' in a scenario. The battery−→hub path (w-bat-gnd / sw-master / w-master-gnd) still sits upstream, so master Off floats the body too. PHYSICAL-TODO: hub-to-body resistance after paint.",
  },
  // =========================================================================
  // K6+ kit components (engine-155ts module — FUTURE swap). All marked future
  // so they don't affect today's Nord-engine propagation. Live behind the
  // engine-side EM1 mating face. Wired in engine-155ts internal wires below.
  // =========================================================================
  {
    id: "k6plus-ecu",
    name: "Emerald K6+ ECU (155 TS, via Alfaholics 3D Mapped Ignition Kit)",
    kind: "sensor", // closest match in current kinds
    zone: "engine-rear",
    loadA: 1,
    future: true,
    terminals: [
      t("+12V", "Power in (from EM1 pin 1)", ""),
      t("gnd", "Ground (to EM1 pin 2)", ""),
      t("tach-out", "Tach signal to EM1 pin 3", ""),
      t("temp-in", "Coolant-temp signal in (from EM1 pin 4)", ""),
      t("temp-gnd", "Coolant-temp ground (to EM1 pin 5)", ""),
      t("oil-in", "Oil-pressure signal in (from EM1 pin 6 — pass-through to gauge)", ""),
      t("oil-warn-in", "Oil-pressure warning in (from EM1 pin 7 — pass-through to lamp)", ""),
      t("fan-trg-out", "ECU rad-fan trigger (low-side / switch-to-ground → EM1 pin 10 → drives an interposing relay, NOT rly-fan — design review H2)", ""),
      t("cts-pass", "Coolant-temp pass-through (to EM1 pin 11 — secondary gauge)", ""),
      t("cps-in", "Crank position sensor input", ""),
      t("tps-in", "Throttle position sensor input", ""),
      t("coil-1-trg", "Coil pack 1 trigger out (to amp 1)", ""),
      t("coil-2-trg", "Coil pack 2 trigger out (to amp 2)", ""),
      t("5V-ref", "5V sensor reference (to CPS / TPS)", ""),
    ],
    note: "Emerald K6+ ECU embedded in the Alfaholics kit's universal loom. All inputs/outputs route via EM1 or internally within engine-155ts. FUTURE — only active when state.engine='155'.",
  },
  {
    id: "k6plus-amp-1",
    name: "Ignition amplifier 1 (cyl 1+4 — Twin Spark waste-spark)",
    kind: "sensor",
    zone: "engine-rear",
    loadA: 1,
    future: true,
    terminals: [
      t("+12V", "Power in (from k6plus-ecu.+12V via kit-internal jumper)", ""),
      t("gnd", "Ground (to k6plus-ecu.gnd)", ""),
      t("trg-in", "Trigger in (from k6plus-ecu.coil-1-trg)", ""),
      t("coil-out", "Drive out to coil pack 1", ""),
    ],
    note: "FUTURE 155 TS kit component.",
  },
  {
    id: "k6plus-amp-2",
    name: "Ignition amplifier 2 (cyl 2+3 — Twin Spark waste-spark)",
    kind: "sensor",
    zone: "engine-rear",
    loadA: 1,
    future: true,
    terminals: [
      t("+12V", "Power in", ""),
      t("gnd", "Ground", ""),
      t("trg-in", "Trigger in (from k6plus-ecu.coil-2-trg)", ""),
      t("coil-out", "Drive out to coil pack 2", ""),
    ],
    note: "FUTURE 155 TS kit component.",
  },
  {
    id: "k6plus-coil-1",
    name: "Coil pack 1 (155 TS waste-spark, cyl 1+4)",
    kind: "coil",
    zone: "engine-rear",
    loadA: 4,
    future: true,
    terminals: [
      t("+", "Coil + (driven by amp 1)", ""),
      t("HT-1", "HT out to cyl 1 plug", ""),
      t("HT-4", "HT out to cyl 4 plug", ""),
    ],
    note: "FUTURE 155 TS kit component.",
  },
  {
    id: "k6plus-coil-2",
    name: "Coil pack 2 (155 TS waste-spark, cyl 2+3)",
    kind: "coil",
    zone: "engine-rear",
    loadA: 4,
    future: true,
    terminals: [
      t("+", "Coil + (driven by amp 2)", ""),
      t("HT-2", "HT out to cyl 2 plug", ""),
      t("HT-3", "HT out to cyl 3 plug", ""),
    ],
    note: "FUTURE 155 TS kit component.",
  },
  {
    id: "k6plus-cps",
    name: "Crank position sensor (155 TS)",
    kind: "sensor",
    zone: "engine-rear",
    loadA: 0.05,
    future: true,
    terminals: [
      t("sig", "Signal to k6plus-ecu.cps-in", ""),
      t("+5V", "5V ref from ECU", ""),
      t("gnd", "Ground to ECU", ""),
    ],
    note: "FUTURE 155 TS kit component.",
  },
  {
    id: "k6plus-tps",
    name: "Throttle position sensor (155 TS)",
    kind: "sensor",
    zone: "engine-rear",
    loadA: 0.05,
    future: true,
    terminals: [
      t("sig", "Signal to k6plus-ecu.tps-in", ""),
      t("+5V", "5V ref from ECU", ""),
      t("gnd", "Ground to ECU", ""),
    ],
    note: "FUTURE 155 TS kit component.",
  },
  {
    id: "snd-temp-155",
    name: "Coolant temp sender (155 TS — different curve than Nord)",
    kind: "sender",
    zone: "engine-rear",
    loadA: 0.1,
    future: true,
    terminals: [t("s", "Signal to EM1 pin 4", "")],
    note: "FUTURE — 155 TS-spec sender. Different resistance curve from Nord; calibration done in K6+ ECU + dash gauge (may need a calibration resistor). Single-wire — case-grounded via the engine block, same as the Nord snd-temp (refactor 2026-05-31).",
  },
  {
    id: "snd-oil-155",
    name: "Oil pressure sender (155 TS)",
    kind: "sender",
    zone: "engine-rear",
    loadA: 0.1,
    future: true,
    terminals: [t("s", "Signal to EM1 pin 6 (via ECU pass-through)", ""), t("g", "Ground via block thread", "31")],
    note: "FUTURE — 155 TS-spec sender. The K6+ ECU pass-throughs the signal to the chassis gauge so calibration matches.",
  },
  {
    id: "sw-oillight-155",
    name: "Oil pressure warning switch (155 TS)",
    kind: "sender",
    zone: "engine-rear",
    loadA: 0.1,
    future: true,
    terminals: [t("s", "Signal to EM1 pin 7", ""), t("g", "Ground via block thread", "31")],
    note: "FUTURE — 155 TS-spec warning switch.",
  },
  {
    id: "alternator-155",
    name: "Alternator (155 TS — bolt-on with engine)",
    kind: "alternator",
    zone: "engine-rear",
    future: true,
    terminals: [
      t("B+", "Battery charge output (direct stud-mount cable to battery, NOT via EM1)", "B+"),
      t("D+", "Warning-lamp / excitation (to EM1 pin 8)", "D+"),
      t("g", "Case ground (engine block bond)", "31"),
    ],
    note: "FUTURE — bolts to the 155 TS engine, swaps with the engine. Same chassis interface as the Nord alternator (D+ to EM1 pin 8, B+ direct to battery, case ground via engine block).",
  },
  {
    id: "starter-155",
    name: "Starter motor (155 TS — bolt-on with engine)",
    kind: "motor",
    zone: "engine-rear",
    /** solenoid pull-in only — see `starter` */
    loadA: 15,
    future: true,
    terminals: [
      t("30", "Battery + (heavy stud, NOT via EM1)", "30"),
      t("50", "Solenoid trigger from EM1 pin 9", "50"),
      t("31", "Case ground — cranking return through the 155 block (no wire)", "31"),
    ],
    note: "FUTURE — bolts to the 155 TS engine. Same chassis interface as the Nord starter (50 trigger from EM1 pin 9, 30 direct to battery).",
  },
  {
    id: "em1",
    name: "Engine-management interface (chassis ↔ engine module)",
    kind: "connector",
    zone: "engine-rear",
    terminals: [
      t("pin-1", "+12V ignition supply (HIGH gauge — sized for K6+ peak)", ""),
      t("pin-2", "Engine ground return (HIGH gauge — 155: ECU clean ground ONLY; amps + coil packs ground locally to the block, NOT through this pin — design review H5)", ""),
      t("pin-3", "Tach signal (← Nord coil.1 / ← K6+ tach-out)", ""),
      t("pin-4", "Coolant temp signal", ""),
      t("pin-5", "SPARE (was coolant temp ground until 2026-05-31 — snd-temp is case-grounded via engine block now)", ""),
      t("pin-6", "Oil pressure gauge signal", ""),
      t("pin-7", "Oil pressure warning lamp", ""),
      t("pin-8", "Alternator D+ (charge lamp / excitation)", ""),
      t("pin-9", "Starter solenoid trigger (DIN 50)", ""),
      t("pin-10", "(Nord: unused) / (155: ECU rad-fan trigger — low-side → interposing relay, see H2)", ""),
      t("pin-11", "(Nord: unused) / (155: CTS pass-through)", ""),
      t("pin-12", "Spare (both engines)", ""),
    ],
    note: "The single 12-way Metri-Pack 280 boundary connector between the chassis loom and whatever engine is fitted. Chassis side = MALE pins (permanent, protected from shorts when engine disconnected); engine module side = FEMALE mating half (swappable). Pin functions are FIXED on the chassis side — both engine modules (engine-nord today, engine-155ts future) plug into the same chassis pin assignments. Each engine module wires its mating face to USE, REPURPOSE, or leave OPEN each pin per its needs. Today's Nord engine uses pins 1-9; future K6+ uses pins 1-12. The same chassis loom serves both, swap is unplug-one-plug-the-other. See ARCHITECTURE.md §4 for the canonical pin map.",
  },
  {
    id: "fc",
    name: "Fan-adapter interface (chassis ↔ fan adapter)",
    kind: "connector",
    zone: "engine-rear",
    terminals: [
      t("pin-1", "Gated 12V — from rly-fan.87 (HIGH gauge, ~15 A)", ""),
      t("pin-2", "Ground — chassis return (HIGH gauge, motor return + coil ground)", ""),
      t("pin-3", "HIGH-signal — from sw-heaterfan.high via sw3.pin-7 (signal gauge; absence = LOW mode)", ""),
    ],
    note: "3-pin Metri-Pack 280 boundary between the chassis loom and the fan-adapter module. Chassis side = MALE (permanent, protected); adapter side = FEMALE (swappable for fan variant). Reduced from 4-pin to 3-pin 2026-06-01: the LOW-signal pin (pin-4) was forward-compat for a hypothetical 4-wire smart-fan, but the 3-wire adapter we use derives LOW from the absence of HIGH (SPDT default position), so the LOW signal was redundant. PN PHYSICAL-TODO: confirm an exact 3-way MP 280 / GT 280 PN with high-current terminals + cable seals for pin 1.",
  },
  {
    id: "wa",
    name: "Washer-adapter interface (chassis loom ↔ self-contained washer module)",
    kind: "connector",
    zone: "dash",
    terminals: [
      t("pin-1", "+12V supply (ign-fused via f-ign-4 — own fuse since M2, decoupled from wiper f-ign-5; capable of driving the pump motor ~5 A peak)", ""),
      t("pin-2", "Ground", ""),
      t("pin-3", "Foot-pump trigger OUT — hot only when the foot pump is pressed. Tap to drive an external load (typically the wiper-LOW relay coil for one-cycle-per-press behaviour, but the contract is just \"+12V pulse on press\"). Leave unconnected (or cap with a sealing plug) if you don't want this feature.", ""),
      t("pin-4", "Spare cavity (4-way is the next standard GT 150 size up from 2-way; 3-way isn't stocked)", ""),
    ],
    note: "4-pin GT 150 boundary. pin-1/pin-2 carry the module's own supply + ground (mandatory). pin-3 is an OPTIONAL trigger-out tap that mirrors the foot-pump switch state — bring it out to the dashboard loom if you want the foot pump to also do something external (wiper one-cycle, hazards strobe, anything else); leave it unconnected if not. The internal washer relay + electric pump always work as long as pin-1/2 are connected, regardless of pin-3. Refactor history: 2026-06-01 simplified from 6-pin DPST wiper-interlock (gone), then re-introduced the wiper-trigger leg here as an explicit optional output rather than an in-cluster interlock.",
  },
  // dl connector component DROPPED 2026-05-31 (task #38) — dim-adapter
  // sub-module is gone; instr-pwm is a plain dashboard component with
  // direct wires. Bypass instructions (skip the PWM) live in instr-pwm's
  // note: jumper in→out and leave hi/lo unconnected.
  {
    id: "alternator",
    name: "Alternator (internally regulated)",
    kind: "alternator",
    zone: "engine-rear",
    terminals: [
      t("B+", "Battery charge output", "B+"),
      t("D+", "Warning-lamp / excitation", "D+"),
      t("g", "Case ground", "31"),
    ],
    note: "Replaces the factory dynamo + external voltage regulator (now removed). B+ to battery via mega-fuse; D+ drives the charge warning lamp.",
  },
  {
    id: "starter",
    name: "Starter motor + solenoid",
    kind: "motor",
    zone: "engine-rear",
    /** SOLENOID pull-in only — the cranking current (~150 A) is on the battery-direct B+ cable, which is not part of any fused path */
    loadA: 15,
    terminals: [t("B+", "Heavy battery feed", "30"), t("50", "Solenoid trigger (crank)", "50"), t("31", "Case ground — cranking return through the engine block (no wire)", "31")],
  },
  {
    id: "coil",
    name: "Ignition coil",
    kind: "coil",
    zone: "engine-rear",
    /** full current via ballast bypass while cranking */
    loadA: 4,
    terminals: [t("15", "Coil + (ignition feed)", "15"), t("1", "Coil − (to distributor / tach)", "1")],
  },
  {
    id: "dist",
    name: "Distributor",
    kind: "coil",
    zone: "engine-rear",
    /** draws through the coil — no separate harness load */
    loadA: 0,
    terminals: [t("1", "Points / module to coil −", "1")],
  },
];

// ---------------------------------------------------------------------------
// Ignition switch — 4 positions. Position I (first detent) provides the
// "lights enable" feed the user wants for the headlamps.
// ---------------------------------------------------------------------------
const ignitionSwitch: SwitchComponent = {
  id: "ign-switch",
  name: "Ignition switch",
  kind: "ignition-switch",
  zone: "dash",
  /** ignition switch — heavier contacts than a dash switch; carries only relay-coil triggers after the refactor */
  contactRatingA: 15,
  terminals: [
    t("30", "Constant battery in", "30"),
    t("15", "RUN out — ignition + headlight enable", "15"),
    t("50", "START out — cranking", "50"),
  ],
  positions: [
    { name: "Off", closes: [] },
    { name: "Run", closes: [["30", "15"]], note: "Feeds ignition AND the headlight-enable, so the beams need the key on." },
    {
      name: "Start",
      closes: [
        ["30", "15"],
        ["30", "50"],
      ],
      note: "Spring-returns to Run.",
    },
  ],
};

// ===========================================================================
// HEADLIGHTS & EXTERIOR LAMPS
// ===========================================================================
const lamps: DeviceComponent[] = [
  {
    id: "hl-L",
    name: "Headlight LEFT (H4)",
    kind: "lamp",
    zone: "engine-front",
    /** H4 60/55 W — only ONE filament lit at a time */
    loadA: 5,
    terminals: [t("56b", "Dip/low filament", "56b"), t("56a", "Main/high filament", "56a"), t("g", "Ground", "31")],
  },
  {
    id: "hl-R",
    name: "Headlight RIGHT (H4)",
    kind: "lamp",
    zone: "engine-front",
    /** H4 60/55 W — only ONE filament lit at a time */
    loadA: 5,
    terminals: [t("56b", "Dip/low filament", "56b"), t("56a", "Main/high filament", "56a"), t("g", "Ground", "31")],
  },
  {
    id: "fog-l",
    name: "Front fog lamp LEFT",
    kind: "lamp",
    zone: "engine-front",
    /** ~55 W fog lamp — confirm against the lamps actually fitted */
    loadA: 4.6,
    terminals: [t("in", "Fog feed (from rly-fog via f-front-5)", "58"), t("g", "Ground — case-grounded via the lamp housing to the front-clip sheet metal", "31")],
  },
  {
    id: "fog-r",
    name: "Front fog lamp RIGHT",
    kind: "lamp",
    zone: "engine-front",
    /** ~55 W fog lamp — confirm against the lamps actually fitted */
    loadA: 4.6,
    terminals: [t("in", "Fog feed (jumpered off fog-l.in)", "58"), t("g", "Ground — case-grounded via the lamp housing", "31")],
  },
  {
    id: "park-fl",
    name: "Front position/park LEFT",
    kind: "lamp",
    zone: "engine-front",
    /** ~5 W position lamp */
    loadA: 0.4,
    terminals: [t("58", "Position feed", "58"), t("g", "Ground", "31")],
  },
  {
    id: "park-fr",
    name: "Front position/park RIGHT",
    kind: "lamp",
    zone: "engine-front",
    /** ~5 W position lamp */
    loadA: 0.4,
    terminals: [t("58", "Position feed", "58"), t("g", "Ground", "31")],
  },
  {
    id: "turn-fl",
    name: "Front turn LEFT",
    kind: "lamp",
    zone: "engine-front",
    /** ~21 W indicator */
    loadA: 1.8,
    terminals: [t("L", "Left flash feed", "C2"), t("g", "Ground", "31")],
  },
  {
    id: "turn-fr",
    name: "Front turn RIGHT",
    kind: "lamp",
    zone: "engine-front",
    /** ~21 W indicator */
    loadA: 1.8,
    terminals: [t("R", "Right flash feed", "C3"), t("g", "Ground", "31")],
  },
  {
    id: "side-l",
    name: "Side marker/repeater LEFT (front fender)",
    kind: "lamp",
    zone: "engine-front",
    /** ~4 W side repeater */
    loadA: 0.4,
    terminals: [t("in", "Flash feed (with LH turn)", "C2"), t("g", "Ground", "31")],
    note: "Factory 'Side Signal'. Wired as an EU repeater (flashes with the indicator). For a steady US-style marker, feed from the position circuit instead.",
  },
  {
    id: "side-r",
    name: "Side marker/repeater RIGHT (front fender)",
    kind: "lamp",
    zone: "engine-front",
    /** ~4 W side repeater */
    loadA: 0.4,
    terminals: [t("in", "Flash feed (with RH turn)", "C3"), t("g", "Ground", "31")],
    note: "Factory 'Side Signal'. Repeater wiring — see side-l.",
  },
  {
    id: "tail-rl",
    name: "Tail/position + brake LEFT",
    kind: "lamp",
    zone: "rear",
    /** DUAL filament — tail 5 W (0.4 A) + brake 21 W (1.8 A) can be lit together */
    loadA: 2.2,
    terminals: [t("58", "Tail/position", "58"), t("54", "Brake/stop", "54"), t("g", "Ground", "31")],
  },
  {
    id: "tail-rr",
    name: "Tail/position + brake RIGHT",
    kind: "lamp",
    zone: "rear",
    /** DUAL filament — tail 5 W (0.4 A) + brake 21 W (1.8 A) can be lit together */
    loadA: 2.2,
    terminals: [t("58", "Tail/position", "58"), t("54", "Brake/stop", "54"), t("g", "Ground", "31")],
  },
  {
    id: "turn-rl",
    name: "Rear turn LEFT",
    kind: "lamp",
    zone: "rear",
    /** ~21 W indicator */
    loadA: 1.8,
    terminals: [t("L", "Left flash feed", "C2"), t("g", "Ground", "31")],
  },
  {
    id: "turn-rr",
    name: "Rear turn RIGHT",
    kind: "lamp",
    zone: "rear",
    /** ~21 W indicator */
    loadA: 1.8,
    terminals: [t("R", "Right flash feed", "C3"), t("g", "Ground", "31")],
  },
  {
    id: "plate",
    name: "Number-plate light LEFT",
    kind: "lamp",
    zone: "rear",
    /** ~5 W plate lamp */
    loadA: 0.4,
    terminals: [t("58", "Position feed", "58"), t("g", "Ground", "31")],
  },
  {
    id: "plate-r",
    name: "Number-plate light RIGHT",
    kind: "lamp",
    zone: "rear",
    /** ~5 W plate lamp */
    loadA: 0.4,
    terminals: [t("58", "Position feed", "58"), t("g", "Ground", "31")],
    note: "Factory car has two plate lamps (split across fuses 4 & 5 originally).",
  },
  {
    id: "reverse",
    name: "Reverse light",
    kind: "lamp",
    zone: "rear",
    /** ~21 W reverse lamp */
    loadA: 1.8,
    terminals: [t("in", "Reverse feed", "61"), t("g", "Ground", "31")],
  },
];

// ===========================================================================
// HORNS
// ===========================================================================
const horns: DeviceComponent[] = [
  {
    id: "horn-hi",
    name: "Horn (high tone)",
    kind: "horn",
    zone: "engine-front",
    /** ~50 W horn */
    loadA: 4,
    terminals: [t("in", "Power", "85?"), t("g", "Ground", "31")],
  },
  {
    id: "horn-lo",
    name: "Horn (low tone)",
    kind: "horn",
    zone: "engine-front",
    /** ~50 W horn */
    loadA: 4,
    terminals: [t("in", "Power", "85?"), t("g", "Ground", "31")],
  },
];

// ===========================================================================
// SWITCHES (column, dash) — most now only switch RELAY COILS.
// ===========================================================================
const switches: SwitchComponent[] = [
  {
    id: "sw-headlight",
    name: "Headlight switch (4-pin: dash knob OFF/PARK/HEADLIGHTS + dash lever UP/DOWN for dip/main)",
    kind: "switch",
    zone: "dash",
    /** vintage Bosch dash switch */
    contactRatingA: 5,
    terminals: [
      t("30", "Constant feed in (battery via constant bus)", "30"),
      t("58", "PARK out — key-off parking-light override", "58"),
      t("56b", "LOW out → low-beam relay coil (knob=HEADLIGHTS, lever=UP)", "56b"),
      t("56a", "HIGH out → high-beam relay coil (knob=HEADLIGHTS, lever=DOWN)", "56a"),
    ],
    positions: [
      { name: "Off", closes: [], note: "Nothing energised at the switch contacts." },
      { name: "Park", closes: [["30", "58"]], note: "PARK output hot — key-off parking-light override (trafikkreglene § 17 roadside-parking) OR redundant with auto-ign feed when key on." },
      { name: "Low", closes: [["30", "56b"]], note: "LOW output hot. Bulb lights ONLY when key on (LOW relay common ign-gated via f-ign-6). Daily-driving 'set and forget' position." },
      { name: "High", closes: [["30", "56a"]], note: "HIGH output hot. Mutually exclusive with LOW at the switch contacts (per AlfaBB confirmation 2026-05-28 — see task #17 closing note). Bulb lights regardless of key (HIGH relay common is constant via the front RTMR's constant feed) — works as emergency lighting key-off. The ONLY way both filaments light is to hold the column flash stalk while the dash switch is at LOW; the dash switch itself can never energise both outputs simultaneously." },
    ],
    note: "Period 4-pin dash assembly with mutually-exclusive contacts: only one of PARK / LOW / HIGH outputs can be hot at any time. Confirmed via AlfaBB thread responses (2026-05-28) — three independent enthusiasts (one with the same 1300 Junior 2-headlight, one with general 2-headlight switch knowledge, one with same-vintage Spider experience) all reported the same. The 4-headlight GTV variant has overlapping contacts (LOW stays on when HIGH is selected, so all 4 lamps light at high) — that's a different switch part, not this one. The only path to both H4 filaments lighting on this car is the column flash stalk (sw-flash) momentarily added on top of LOW — by design, like every car with flash-to-pass. All 4 wires signal-level (relay-coil triggers + park OR-input); switch carries no beam current except the PARK leg (~2 A continuous when engaged with key off).",
  },
  {
    id: "sw-flash",
    name: "Column flash-to-pass (column lever, separate from turn contacts)",
    kind: "switch",
    zone: "dash",
    /** column flash-to-pass contact */
    contactRatingA: 5,
    terminals: [
      t("in", "Constant feed in (key-independent)", "15a"),
      t("out", "→ high-beam relay coil (OR'd with HL switch HIGH)", "56a"),
    ],
    positions: [
      { name: "Released", closes: [] },
      { name: "Flash", closes: [["in", "out"]], note: "Spring-loaded — push column lever forward = momentary high beams, regardless of dash switch position or key state." },
    ],
    note: "Physically the same column lever as sw-turn (turn signals), but a separate set of electrical contacts. Modelled as its own component to keep the wire topology honest. OR'd with sw-headlight.56a at the high-beam relay coil — no diode needed because both sources are fed from the same constant bus (f-con-5), so closing either path lands the same +12 V at the same coil terminal with no back-feed to isolate (unlike the hazard/turn case where the two sources are constant vs ign and DO need diodes). DELIBERATE DEVIATION FROM FACTORY: factory 105/115 wiring flashes LOW beams on stalk-push (confirmed via AlfaBB threads + '67 Step nose owner report, 2026-05-28). We flash HIGH instead because: (a) HIGH is more visible as a daylight warning, (b) it integrates cleanly with our asymmetric ign-gating (rly-high common is constant from the front RTMR, rly-low is ign-gated — flash-LOW would force a tradeoff), (c) matches every modern car's stalk expectation. See PHYSICAL-TODO.md for the verification trail.",
  },
  {
    id: "sw-turn",
    name: "Turn-signal switch (column) — WEAK CONTACT",
    kind: "switch",
    zone: "dash",
    /** column stalk */
    contactRatingA: 5,
    terminals: [t("in", "Ignition feed (coil select)", "15"), t("L", "Left → turn-L relay coil", "C2"), t("R", "Right → turn-R relay coil", "C3")],
    positions: [
      { name: "Centre", closes: [] },
      { name: "Left", closes: [["in", "L"]] },
      { name: "Right", closes: [["in", "R"]] },
    ],
    note: "Known poor contact — so it now carries ONLY relay-coil current (≈0.15 A). The flasher feeds the relay COMMONS (flashing); this switch just selects which coil. Ignition-fed, so turns only work key-on.",
  },
  {
    id: "sw-hazard",
    name: "Hazard switch (added — in the old cigar-lighter location)",
    kind: "switch",
    zone: "dash",
    /** vintage Bosch dash switch */
    contactRatingA: 5,
    terminals: [t("30", "Constant feed", "30"), t("L", "→ turn-L relay coil", "C2"), t("R", "→ turn-R relay coil", "C3"), t("tell", "Tell-tale", "")],
    note: "Not in the factory diagram. Fitted where the cigar lighter used to be; the lighter/aux circuit is removed.",
    positions: [
      { name: "Off", closes: [] },
      { name: "On", closes: [["30", "L"], ["30", "R"], ["30", "tell"]], note: "Energises BOTH turn relays via isolating diodes." },
    ],
  },
  {
    id: "sw-wiper",
    name: "Wiper switch (3-position) — DEDICATED, low-current",
    kind: "switch",
    zone: "dash",
    /** vintage Bosch dash switch */
    contactRatingA: 5,
    terminals: [t("in", "Ignition feed (coil supply) — Lucas 31788 terminal 1 (+ piggyback 7)", "15"), t("low", "→ wiper-LOW relay coil — Lucas 31788 terminal 3/4 (first detent, STAYS live at High)", ""), t("high", "→ wiper-HIGH relay coil — Lucas 31788 terminal 8 (second detent only)", "")],
    positions: [
      { name: "Off", closes: [], note: "Both wiper relays de-energised → LOW relay NC contact feeds 53a so the motor self-parks." },
      { name: "Low", closes: [["in", "low"]] },
      { name: "High", closes: [["in", "low"], ["in", "high"]], note: "CUMULATIVE (Lucas 31788): terminal 3/4 (low) STAYS live alongside terminal 8 (high), so BOTH wiper relay coils energise. Exclusivity is restored DOWNSTREAM by the rly-whigh speed-select cascade (rly-wlow = run → feeds rly-whigh.30; rly-whigh diverts NC→53 low / NO→53b high), so at High only motor 53b is fed and the low feed drops. Wired in 2026-07-27 (design review L5) — see PHYSICAL-TODO.md § Wiper exclusivity." },
    ],
    note: "Physical switch: Lucas 31788 (57SA) 3-position toggle, 6.3 mm (250-series) tags, 0.75 mm²/18 AWG signal wire. Terminal map verified on the bench 2026-06-21 (see PHYSICAL-TODO.md § Switch wiring): in=1 (feed; jumper off 7), low=3/4, high=8 (5/6 changeover leg unused). Vintage-style switch — carries only relay-coil current. The wiper-LOW (with self-park) and wiper-HIGH relays carry the Bosch motor (DIN 53/53b/53a/31). NOTE the switch is CUMULATIVE — unlike sw-instr/sw-heaterfan (whose cumulative first-detent contact is itself the OR'd signal — no diode-OR needed), the wiper needs the rly-whigh speed-select cascade to stay exclusive at High — WIRED IN 2026-07-27 (design review L5); see PHYSICAL-TODO.md § Wiper exclusivity.",
  },
  {
    id: "sw-master",
    name: "Battery master disconnect (isolator)",
    kind: "switch",
    zone: "battery",
    /** battery master disconnect — rated for full system + CRANKING current */
    contactRatingA: 500,
    terminals: [t("in", "Battery − in", "31"), t("out", "To hub ground (gnd-eng)", "31")],
    positions: [
      { name: "On", closes: [["in", "out"]], note: "Normal — battery bonded to the chassis/hub ground. Default position." },
      { name: "Off", closes: [], note: "Isolated — breaks the battery−→hub bond, killing ALL current: every parasitic drain, including the H4 low-beam coil drain. Flip when parking/storing." },
    ],
    note: "Heavy-duty battery master disconnect in the battery GROUND lead (design review L4). Sits in series in w-bat-gnd: battery − → sw-master.in, sw-master.out → gnd-eng. Rated for full system + CRANKING current (hundreds of A momentary). Ground-side switching (simpler, less arc risk, whole chassis goes dead). Default On so the model behaves normally; Off in storage eliminates all parasitic drains (closes the H4 drain worry). Star-ground topology unchanged — the disconnect just sits in series in the battery−→hub bond. See PHYSICAL-TODO for switch spec + mount.",
  },
  {
    id: "sw-instr",
    name: "Instrument-light + fog switch (3-position)",
    kind: "switch",
    zone: "dash",
    /** vintage Bosch dash switch */
    contactRatingA: 5,
    terminals: [t("in", "Position-I feed — Lucas 31788 terminal 1 (+ piggyback 7)", "58"), t("dim", "→ instrument lights ON (single fixed brightness) — Lucas 31788 terminal 3/4 (first detent, stays live at the fog detent)", ""), t("fog", "→ fog relay coil trigger — Lucas 31788 terminal 8 (second/top detent only)", "")],
    positions: [
      { name: "Off", closes: [] },
      { name: "Inst", closes: [["in", "dim"]] },
      { name: "Inst+Fog", closes: [["in", "dim"], ["in", "fog"]], note: "Lucas 31788 is CUMULATIVE (Off / On-A / On-A+B): the instrument-lights contact (terminal 3/4) stays closed at the top detent and the fog contact (terminal 8) adds on top — so the panel lights stay ON when fog is on. The instr-ON signal reaches the PWM directly from the first-detent contact at sw3.pin-2 — it's hot in both detents (cumulative), so no diode-OR is needed (removed 2026-07-27, F1); the fog contact taps out separately at sw3.pin-3 to the fog relay coil." },
    ],
    note: "Physical switch: Lucas 31788 (57SA) 3-position toggle, 6.3 mm (250-series) tags, 0.75 mm²/18 AWG signal wire. Terminal map verified on the bench 2026-06-21 (see PHYSICAL-TODO.md § Switch wiring): in=1 (feed; jumper the rail off 7), dim=3/4 (instr lights), fog=8 (5/6 changeover leg unused). Fed from ignition position I so the panel lights come up at the first key detent. REPURPOSED 2026-07-27: previously a two-level dimmer (Dim/Bright presets); the two-level dimming was dropped (PWM now runs a single fixed brightness — keep a trimpot to set the level), freeing the second detent to switch the FRONT FOG LAMPS via the fog relay. First detent = instrument lights on; second detent = instrument lights + fog. The switch is CUMULATIVE, so the instr-lights contact stays closed at the fog detent — panel lights don't drop out when fog comes on.",
  },
  {
    id: "sw-heaterfan",
    name: "Heater-fan switch (3-position) — DEDICATED, low-current",
    kind: "switch",
    zone: "dash",
    /** vintage Bosch dash switch */
    contactRatingA: 5,
    terminals: [t("in", "Ignition feed (coil supply) — Lucas 31788 terminal 1 (+ piggyback 7)", "15"), t("low", "→ gate-relay coil (sw3.pin-6) + RISCALD (sw3.pin-9), direct, no diode — Lucas 31788 terminal 3/4 (first detent, stays live at High, so it gates the fan in both fan positions). F1 2026-07-27 removed the diode-OR; the cumulative first-detent contact is itself the gate signal.", ""), t("high", "→ fc pin 3 (HIGH signal to adapter SPDT, via sw3.pin-7) — Lucas 31788 terminal 8 (second detent only). Selects the HIGH winding; no longer also feeds the gate (the low contact gates in both positions).", "")],
    positions: [
      { name: "Off", closes: [] },
      { name: "Low", closes: [["in", "low"]], note: "Fires the Bussmann rly-fan gate coil directly from the first-detent (low) contact — adapter sees NO HIGH signal → SPDT COM stays on NC → 12V on the fan's LOW winding." },
      { name: "High", closes: [["in", "low"], ["in", "high"]], note: "Lucas 31788 CUMULATIVE: the Low contact (terminal 3/4) stays closed and High (terminal 8) adds on top. Harmless — the fan-adapter SPDT keys ONLY on the HIGH signal (fc pin 3), so HIGH present → COM to NO → 12V on the fan's HIGH winding; the still-live LOW signal just re-fires the same gate coil." },
    ],
    note: "Physical switch: Lucas 31788 (57SA) 3-position toggle, 6.3 mm (250-series) tags, 0.75 mm²/18 AWG signal wire. Terminal map verified on the bench 2026-06-21 (see PHYSICAL-TODO.md § Switch wiring): in=1 (feed; jumper off 7), low=3/4, high=8 (5/6 changeover leg unused). Vintage-style switch — carries only coil-trigger current (~150 mA), never the blower motor (~12–15 A). Architecture: single Bussmann gate relay (rly-fan in rtmr-ign) fires on either non-OFF position directly from the cumulative first-detent (low) contact (F1 2026-07-27 removed the old 2× 1N4007 diode-OR — the low contact is hot in both fan positions, so it IS the gate signal); speed select happens AFTER the gate inside the fan-adapter (SPDT rly-fa, behind the fc 3-pin connector). HIGH-presence-only SPDT decode selects the winding — no OR needed. Mutual exclusion at the windings is mechanical (SPDT COM can only be on one contact).",
  },
  {
    id: "sw-brake",
    name: "Brake-light switch (primary hydraulic pressure switch)",
    kind: "switch",
    zone: "engine-rear",
    /** hydraulic pressure switch */
    contactRatingA: 5,
    terminals: [t("in", "Constant feed", "30"), t("out", "To brake lamps", "54")],
    positions: [
      { name: "Released", closes: [] },
      { name: "Pressed", closes: [["in", "out"]] },
    ],
    note: "Hydraulic pressure switch on the master cylinder. Brake lights kept on constant feed so they work key-off. Factory wiring uses TWO switches in parallel (one per brake circuit) so a single hydraulic-circuit failure doesn't kill the brake lamps — sw-brake-2 is the future-provisioned twin; the harness has the jumper wires pre-run so adding the second switch is plug-in.",
  },
  {
    id: "sw-brake-2",
    name: "Brake-light switch — REAR circuit (future / parallel redundancy)",
    kind: "switch",
    zone: "engine-rear",
    /** second hydraulic pressure switch (redundant pair) */
    contactRatingA: 5,
    future: true,
    terminals: [t("in", "Constant feed (paralleled with sw-brake)", "30"), t("out", "To brake lamps (paralleled with sw-brake)", "54")],
    positions: [
      { name: "Released", closes: [] },
      { name: "Pressed", closes: [["in", "out"]] },
    ],
    note: "Future-provisioned twin to sw-brake. Wired in parallel — same input from f-con-3, same output to the brake-lamp feed. Period-correct safety redundancy: factory 105/115 has BOTH switches so a single hydraulic-circuit failure (front OR rear) still triggers the brake lamps via the surviving circuit. Harness today: jumper wires w-brake-in-2 + w-brake-out-2 are pre-run from sw-brake's spades to where this second switch will sit, terminated with sealed caps. When the second pressure switch is bought (modern hydraulic-pressure switch sized for ~5 bar, two-spade), it plugs in — no harness cuts needed.",
  },
  // sw-brake-diff (master-cylinder differential pressure switch) DROPPED
  // 2026-05-31 — user's original 1969 Giulia GT 1300 Junior dashboard has
  // no brake-failure warning lamp, so the supporting switch isn't needed
  // either. wl-brake also dropped from dashboard. Pre-run wires
  // (w-wlbrake-feed, w-wlbrake-sense, w-brakediff-gnd) deleted from wires.ts.
  {
    id: "sw-reverse",
    name: "Reverse switch (gearbox)",
    kind: "switch",
    zone: "engine-rear",
    /** gearbox switch */
    contactRatingA: 5,
    terminals: [t("in", "Ignition feed", "15"), t("out", "To reverse lamp", "61")],
    positions: [
      { name: "Not reverse", closes: [] },
      { name: "Reverse", closes: [["in", "out"]] },
    ],
  },
  {
    id: "sw-horn",
    name: "Horn button (one-wire, ground-type)",
    kind: "switch",
    zone: "dash",
    /** one-wire ground-type button — carries coil current only */
    contactRatingA: 5,
    terminals: [t("in", "The single horn-button wire — from rly-horn.85 (coil low-side leg)", ""), t("g", "Grounds through the steering column to chassis (→ gnd-dash)", "31")],
    positions: [
      { name: "Released", closes: [] },
      { name: "Pressed", closes: [["in", "g"]], note: "Grounds the horn-relay coil leg (rly-horn.85) through the column — low-side. Switch carries only coil current (~150 mA)." },
    ],
    note: "ONE-WIRE GROUND-TYPE button (Håvard confirmed the original has a single wire, 2026-07-27, design review M3). Reverts the 2026-05-31 high-side experiment: the button grounds its single wire through the steering column when pressed, so it CANNOT source +12V. rly-horn lives in the NON-bussed front RTMR (individual cavities let its coil be low-side, which a bussed RTMR can't) — coil 86 = constant +12V from the front splice, coil 85 → this button → column ground. The `g` terminal is the column-to-chassis bond (modeled to gnd-dash so the sim has the coil-ground return); physically it's the column tube, not a dedicated harness ground wire.",
  },
  // sw-washer (dash push button) DROPPED 2026-05-31 (task #32 washer-adapter
  // refactor): the mechanical foot pump's W/Washer Switch contact assembly
  // (washer-pump-switch in the washer-adapter module) replaces it as the
  // washer trigger. No dash-button equivalent — pressing the foot pedal both
  // pumps washer fluid AND fires the electric pump in parallel (via the wa
  // 4-pin GT 150 connector).
  {
    id: "washer-pump-switch",
    name: "Washer foot-pump switch contact (2-terminal momentary)",
    kind: "switch",
    zone: "dash",
    /** foot-pump momentary contact */
    contactRatingA: 5,
    terminals: [
      t("in", "+12V signal in", ""),
      t("out", "+12V signal out (to rly-washer.85 inside the module)", ""),
    ],
    positions: [
      { name: "Released", closes: [], note: "Foot pump not pressed — contact open, washer + relay idle." },
      { name: "Pressed", closes: [["in", "out"]], note: "Foot pump depressed — contact closes; the mechanical pump pumps washer fluid AND the electrical contact fires rly-washer to drive the electric pump in parallel." },
    ],
    note: "Simplified 2026-06-01: was a 4-terminal DPST interlock that also forced the wipers on (54↔54b override into wiper.53a, 31↔31b ground for the relay coil). Per user request the wiper interlock + override are dropped — foot pump becomes a pure momentary switch firing the in-module washer relay. No more wiper coupling via the foot pump (sw-wiper is now the sole way to start the wipers).",
  },
];

// ===========================================================================
// WIPER / WASHER / HEATER FAN
// ===========================================================================
const motors: DeviceComponent[] = [
  {
    id: "wiper",
    name: "Wiper motor (Bosch-type, 2-speed self-park, DIN 72552 pinout)",
    kind: "motor",
    zone: "engine-rear",
    /** either winding — only one energised at a time */
    loadA: 5,
    terminals: [
      t("53", "Low speed +", "53"),
      t("53b", "High speed +", "53b"),
      t("53a", "Park switch feed", "53a"),
      t("31", "Ground", "31"),
    ],
    note: "Harness wired for the FULL 4-wire DIN-72552 Bosch topology (53/53a/53b/31) — the modern replacement Bosch motors sold for 105/115 cars by Classic Alfa, Alfaholics, Centerline etc. all expose these 4 pins. The SPDT rly-wlow (87 → the speed-select cascade / rly-whigh.30 when energised, 87a → 53a when de-energised) provides the park-return path back to the motor's internal park-cam contact via 87a, giving full self-park; the actual 53 (low) / 53b (high) speed feeds come from rly-whigh's changeover downstream (design review L5 cascade). 3-WIRE compatibility: an original 3-wire Bosch motor (e.g. 0 390 326 002, Alfa PN 105 02 65 052 04, common on the 1960s/early-1970s 105 cars) omits 53a — leave w-wpark-out unconnected at the motor end (cap + heat-shrink) and the other three wires (53/53b/31) still work. CAVEAT: without the 53a return, those motors lose external self-park; they stop wherever the switch was released. Some 3-wire variants self-park internally via a different mechanism — verify against the specific motor's data sheet. If you're sourcing a motor now, the 4-wire variant is the safer choice for full functionality with this harness; see PHYSICAL-TODO.md for the verification checklist.",
  },
  {
    id: "washer-pump",
    name: "Washer pump (electric, deferred — mounted in cabin next to the mechanical foot pump for parallel-redundant pumping)",
    kind: "pump",
    zone: "dash",
    loadA: 5,
    future: true,
    terminals: [t("+", "Power input (from rly-washer.87 inside the washer-adapter module)", ""), t("-", "Ground (to wa.pin-2 inside the module)", "")],
    note: "Lives in the washer-adapter module alongside the foot-pump switch + rly-washer. Runs whenever the foot pump is pressed (foot-pump.in/out closes → rly-washer coil energizes → relay common puts +12V on pump.+). If either pump fails (electric motor dies or foot-pump pedal sticks), the other still works.",
  },
  {
    id: "heater-fan",
    name: "Heater blower fan (2-speed, 3-wire motor)",
    kind: "motor",
    zone: "engine-rear",
    /** blower, either winding — peaks ~12-15 A on startup */
    loadA: 8,
    terminals: [
      t("high", "Power input — HIGH speed winding (from fan-adapter rly-fa-high.87)", "30"),
      t("low", "Power input — LOW speed winding/tap (from fan-adapter rly-fa-low.87)", "30"),
      t("g", "Ground (common return for both windings)", "31"),
    ],
    note: "3-wire motor with two windings (or a tapped winding) — speed is selected by which power leg gets 12V. Both legs carry motor load: HIGH ~12–15 A, LOW ~6–10 A. Only one leg energised at a time (enforced by switch geometry). Ground is permanent. Lives behind the `fc` connector inside the fan-adapter module — 3 active pins (F3 reduced fc from 4; the 4-way GT 280 sealed housing is used with pin-4 capped) — chassis loom never touches the motor leads directly.",
  },
  {
    id: "instr-pwm",
    name: "Instrument-light PWM dimmer module",
    kind: "resistor",
    zone: "dash",
    /** PWM module + the 5-gauge illumination daisy it drives */
    loadA: 0.6,
    terminals: [
      t("on", "ON signal — direct from sw-instr's first-detent (dim) contact, which is hot in both non-off positions (Inst or Inst+Fog) because the Lucas 31788 is cumulative (F1 2026-07-27 removed the old diode-OR). Acts as BOTH supply AND the illumination-on trigger.", "58"),
      t("out", "PWM output to panel illumination — single feed that daisy-chains every gauge's illumination lamp", "58"),
      t("g", "Ground reference", "31"),
    ],
    note: "Small dashboard component (mounts behind the dash). SINGLE-wire input from the sw3 cluster: `on` carries the OR'd illumination-on signal (hot in either active switch position). The two-level DIM/BRIGHT dimming was DROPPED 2026-07-27 — the `brt` input is gone and the PWM now runs a single fixed brightness (set it with the module's trimpot). The freed second detent of sw-instr now switches the front fog lamps instead. PWM output at `out` daisies through every lit gauge bulb. BYPASS OPTION (no PWM, full brightness): jump `on` to `out` — the gauges will be at full brightness whenever the switch is on. Refactor 2026-06-01: dropped the separate `in` supply input + jct-instr-or in the dashboard loom; OR moved inside the sw3 cluster.",
  },
];

// ===========================================================================
// GAUGES / WARNING LAMPS / SENDERS
// ===========================================================================
const instruments: DeviceComponent[] = [
  {
    id: "g-fuel",
    name: "Fuel gauge (Veglia, bi-metal heater)",
    kind: "gauge",
    zone: "dash",
    loadA: 0.1,
    terminals: [
      t("+", "Ignition feed (gauge power)", "15"),
      t("out", "Heater-loop out → snd-fuel.in", ""),
      t("back", "Heater-loop back ← snd-fuel.out", ""),
      t("ill", "Illumination", "58"),
      t("g", "Ground", "31"),
    ],
    note: "ORIGINAL Veglia bi-metal architecture per factory schematic — 5 wires at the gauge, NOT the simplified 4-wire voltage-sensing model. The +I powers the gauge electronics; a separate current loop runs out to the tank sender (variable resistor on the float arm) and back, modulating the bi-metal heater that bends to move the needle. The 'out' and 'back' wires are typically same colour because they're two ends of the same current loop. Refactored 2026-05-31 from 4-terminal +/s/ill/g; see ARCHITECTURE.md § Dash gauge architecture.",
  },
  {
    id: "g-temp",
    name: "Coolant-temp gauge",
    kind: "gauge",
    zone: "dash",
    loadA: 0.1,
    terminals: [t("+", "Ignition feed", "15"), t("s", "Temp sender signal", ""), t("ill", "Illumination", "58"), t("g", "Ground", "31")],
  },
  {
    id: "g-oil",
    mountedIn: "g-tach", // physically inside the Veglia tach housing (multi-function gauge)
    name: "Oil-pressure gauge",
    kind: "gauge",
    zone: "dash",
    loadA: 0.1,
    terminals: [t("+", "Ignition feed", "15"), t("s", "Oil sender signal", ""), t("ill", "Illumination", "58"), t("g", "Ground", "31")],
  },
  {
    id: "g-speedo",
    name: "Speedometer",
    kind: "gauge",
    zone: "dash",
    loadA: 0.1,
    terminals: [t("ill", "Illumination", "58"), t("g", "Ground", "31")],
    note: "Mechanical (cable) — electrically only illumination + tell-tales housed here.",
  },
  {
    id: "g-tach",
    name: "Tachometer (mechanical cable-driven)",
    kind: "gauge",
    zone: "dash",
    loadA: 0.1,
    terminals: [t("+", "Ignition feed (shared housing spade — also feeds the mountedIn wl-oil + g-oil sub-components)", "15"), t("ill", "Illumination spade (shared housing rail)", "58"), t("g", "Ground spade (housing case bond)", "31")],
    note: "Mechanical cable-driven from the cam/distributor today (Nord). The 155 TS swap retains the mechanical tach via a gear adapter on the 155 engine — not a harness concern. EM1 pin 3 reserved as spare in case a future electric-tach gauge is fitted. The Veglia tach housing also holds the oil-pressure gauge (g-oil) and oil-pressure warning lamp (wl-oil) as mountedIn sub-components — they share this housing's +12V, ill, and gnd spades. All loom wiring enters via the g-tach-c 7-pin GT 150 connector (see g-tach-c definition).",
  },
  {
    id: "g-tach-c",
    name: "Tach gauge connector (Veglia multi-function housing)",
    kind: "connector",
    zone: "dash",
    terminals: [
      t("pin-1", "Ground (housing case bond)", ""),
      t("pin-2", "Ins light + (in — from previous gauge's ill daisy)", ""),
      t("pin-3", "Oil pressure signal (from snd-oil)", ""),
      t("pin-4", "+12V (in — from previous gauge's +12V daisy)", ""),
      t("pin-5", "Low oil pressure ground (from sw-oillight; closes to ground when pressure drops)", ""),
      t("pin-6", "Ins light + (out — pass-through to next gauge)", ""),
      t("pin-7", "+12V (out — pass-through to next gauge)", ""),
    ],
    note: "7-pin GT 150 service-break for the Veglia tach housing. Five \"input\" pins land at the housing's spades (or sub-component spades for g-oil + wl-oil per their mountedIn relationship). Two \"pass-through\" output pins (6 + 7) loop the ill + +12V daisies through the gauge so each cavity stays single-wire — the 2-wire piggyback happens INSIDE the housing at the shared ill / +12V spades (vintage spades take 2 wires natively). Same loop-through pattern is intended for the other gauges in the cluster (g-fuel, g-temp, g-speedo) as we work through them one by one.",
  },
  {
    id: "g-speedo-c",
    name: "Speedo gauge connector (Veglia multi-function housing — speedo + GENERAT + RISCALD)",
    kind: "connector",
    zone: "dash",
    terminals: [
      t("pin-1", "Ground (housing case bond, jumpers to gnd-dash cluster rail)", ""),
      t("pin-2", "Ins light + (in — from g-tach-c.pin-6)", ""),
      t("pin-3", "RISCALD signal (from sw3.pin-9 — heater-fan tell-tale, dash-only tap off sw-heaterfan.low)", ""),
      t("pin-4", "GENERAT signal (from em1.pin-8 — alternator D+ ground sensing)", ""),
      t("pin-5", "+12V (in — from g-tach-c.pin-7)", ""),
      t("pin-6", "Ins light + (out — pass-through to g-fuel)", ""),
      t("pin-7", "+12V (out — pass-through to g-fuel; extends the +12V daisy beyond the warning-lamp cluster)", ""),
    ],
    note: "7-pin active in an 8-way GT 150 (8th cavity sealed). Service-break for the Veglia speedo housing. Three \"input\" signals (RISCALD + GENERAT + ill) land on the gauge-housing or sub-component spades via short housing-internal jumpers — wl-charge + wl-heater-fan are mountedIn g-speedo and share the housing +12V spade. The +12V daisy passes through this housing for the first time (tach + speedo are the only gauges that historically needed +12V on this rail — fuel, coolant, AFR now get tapped off the daisy via pin-7 instead of separate fuse runs).",
  },
  {
    id: "g-fuel-c",
    name: "Fuel gauge connector (Veglia bi-metal fuel gauge housing — fuel + wl-fuel)",
    kind: "connector",
    zone: "dash",
    terminals: [
      t("pin-1", "Ground (housing case bond, jumpers to gnd-dash cluster rail)", ""),
      t("pin-2", "Low-fuel signal (in — from snd-fuel.lo via bh3, bh1)", ""),
      t("pin-3", "Ins light + (in — from g-speedo-c.pin-6)", ""),
      t("pin-4", "+12V (in — from g-speedo-c.pin-7)", ""),
      t("pin-5", "Heater loop OUT (gauge → sender, via bh1, bh3 → snd-fuel.in)", ""),
      t("pin-6", "Heater loop BACK (sender → gauge, via bh3, bh1 ← snd-fuel.out)", ""),
      t("pin-7", "+12V (out — pass-through to g-temp +12V supply)", ""),
      t("pin-8", "Ins light + (out — pass-through to g-temp.ill)", ""),
    ],
    note: "8-pin GT 150, all cavities active. Service-break for the Veglia bi-metal fuel gauge housing. Holds g-fuel (the gauge mechanism) + wl-fuel (low-fuel warning lamp) — wl-fuel is mountedIn g-fuel and shares the housing +12V spade. Three sender-related signals: 2 wires for the bi-metal heater loop (pins 5+6) + 1 wire for the low-fuel float-switch contact (pin 2). All three cross bh1 + bh3 to reach the rear-tank-mounted snd-fuel. The +12V + ill daisies pass through (pins 3→8 ill, 4→7 +12V) on their way to the coolant gauge.",
  },
  {
    id: "g-temp-c",
    name: "Coolant gauge connector (Veglia bi-metal temp gauge)",
    kind: "connector",
    zone: "dash",
    terminals: [
      t("pin-1", "Ground (housing case bond, jumpers to gnd-dash cluster rail)", ""),
      t("pin-2", "Ins light + (in — from g-fuel-c.pin-8)", ""),
      t("pin-3", "+12V (in — from g-fuel-c.pin-7)", ""),
      t("pin-4", "Coolant signal (from snd-temp via em1.pin-4 + bh1)", ""),
      t("pin-5", "Ins light + (out — pass-through to g-afr-c.pin-2)", ""),
      t("pin-6", "+12V (out — pass-through to g-afr-c.pin-3, end of cluster +12V daisy at AFR)", ""),
    ],
    note: "6-pin GT 150, all 6 cavities active. Service-break for the Veglia coolant-temp gauge housing. Single gauge (no mountedIn warning lamps). Same loop-through pattern as the other gauge connectors — pins 2+5 share g-temp.ill spade, pins 3+6 share g-temp.+ spade.",
  },
  {
    id: "g-afr-c",
    name: "AFR gauge connector (end of cluster daisy)",
    kind: "connector",
    zone: "dash",
    terminals: [
      t("pin-1", "Ground (housing case bond, jumpers to gnd-dash cluster rail)", ""),
      t("pin-2", "Ins light + (in — from g-temp-c.pin-5, terminus of ill daisy)", ""),
      t("pin-3", "+12V (in — from g-temp-c.pin-6, terminus of +12V daisy)", ""),
      t("pin-4", "O2 signal (from o2-sensor via em1.pin-12 + bh1)", ""),
    ],
    note: "4-pin GT 150, all 4 cavities active. Service-break for the AFR gauge (currently marked future — the gauge isn't installed yet but the harness is provisioned). End of the cluster ill + +12V daisies — no pass-through pins.",
  },
  {
    id: "wl-oil",
    name: "Warning — oil pressure (OLIO)",
    kind: "warning-light",
    zone: "dash",
    loadA: 0.05,
    mountedIn: "g-tach", // OLIO tell-tale physically inside the Veglia tach housing
    terminals: [t("+", "Ignition feed", "15"), t("s", "From oil-pressure switch", "")],
  },
  {
    id: "wl-fuel",
    name: "Warning — low fuel",
    kind: "warning-light",
    zone: "dash",
    loadA: 0.05,
    mountedIn: "g-fuel", // low-fuel tell-tale physically inside the Veglia fuel gauge housing
    terminals: [t("+", "Ignition feed (shared housing +12V spade)", "15"), t("s", "From snd-fuel.lo (closes to ground when fuel low)", "")],
    note: "Restored 2026-06-01 per factory architecture. Was dropped in the 2026-05-31 bi-metal refactor that simplified snd-fuel — the low-fuel float switch + warning lamp are part of the period Veglia fuel system. Lamp +12V side shares the g-fuel housing's +12V spade (same pattern as wl-oil in g-tach, wl-charge in g-speedo).",
  },
  // wl-brake DROPPED 2026-05-31 — user's original 1969 Giulia GT 1300 Junior
  // dashboard has no brake-failure warning lamp. sw-brake-diff also dropped
  // (the engine-side switch that would have driven this lamp).
  {
    id: "wl-charge",
    name: "Warning — charge (GENERAT — alternator)",
    kind: "warning-light",
    zone: "dash",
    loadA: 0.05,
    mountedIn: "g-speedo", // GENERAT tell-tale physically inside the Veglia speedo housing
    terminals: [t("+", "Ignition feed", "15"), t("d", "To alternator D+", "D+")],
    note: "Excites the alternator and lights until it charges.",
  },
  {
    id: "wl-heater-fan",
    name: "Warning — heater fan on (RISCALD)",
    kind: "warning-light",
    zone: "dash",
    loadA: 0.05,
    mountedIn: "g-speedo", // RISCALD tell-tale physically inside the Veglia speedo housing
    terminals: [t("s", "RISCALD signal from sw3.pin-9 (lights when sw-heaterfan at LOW or HIGH)", ""), t("g", "Case ground via speedo housing", "31")],
    note: "Veglia speedometer integrates a RISCALD (riscaldamento = heating) tell-tale that indicates the cabin heater fan is being signalled to run. Taps the RISCALD signal at sw3.pin-9, which comes off sw-heaterfan's cumulative first-detent (low) contact dash-only — so the lamp lights whenever the switch is in LOW or HIGH (the low contact is hot in both positions), regardless of whether the fan-adapter on the other side is the 2-wire or 3-wire variant. F1 2026-07-27: no longer taps rly-fan.86 or any diode-OR (and the gate coil's hot pin is 85, not 86). Lamp grounds via the speedo housing (no dedicated ground wire).",
  },
  {
    id: "wl-main",
    name: "Tell-tale — main beam (blue)",
    kind: "warning-light",
    zone: "dash",
    loadA: 0.05,
    terminals: [t("in", "From high-beam feed", "56a"), t("g", "Ground", "31")],
  },
  {
    id: "wl-turn",
    name: "Tell-tale — turn (green)",
    kind: "warning-light",
    zone: "dash",
    loadA: 0.05,
    terminals: [t("in", "Flash feed (L or R, OR-ed via diodes)", "C2"), t("g", "Ground", "31")],
    note: "ONE lamp fed from BOTH turn outputs through isolation diodes (d-tell-L/R) into a shared node, then grounded — the diodes stop one side back-feeding the other's lamps via this common node.",
  },
  {
    id: "snd-temp",
    name: "Coolant-temp sender",
    kind: "sender",
    zone: "engine-rear",
    loadA: 0.1,
    terminals: [t("s", "Signal", "")],
    note: "Single-wire device — body screws into engine head, case-grounded via the engine block (factory spec). Earlier model had a dedicated ground wire to em1 pin 5 for noise immunity; dropped 2026-05-31 because (a) the engine harness is short enough that em1 + the sender are a few feet apart on the same ground potential, (b) the K6+ ECU's CTS-gnd input is bonded internally to the ECU's main ground at em1 pin 2 so case ground is acceptable there too.",
  },
  {
    id: "snd-oil",
    name: "Oil-pressure gauge sender",
    kind: "sender",
    zone: "engine-rear",
    loadA: 0.1,
    terminals: [t("s", "Signal", ""), t("g", "Ground (block)", "31")],
  },
  {
    id: "sw-oillight",
    name: "Oil-pressure warning switch",
    kind: "sender",
    zone: "engine-rear",
    loadA: 0.1,
    terminals: [t("s", "Switched to ground at low pressure", "")],
  },
  {
    id: "snd-fuel",
    name: "Fuel-tank sender (bi-metal heater loop)",
    kind: "sender",
    zone: "rear",
    /** bi-metal heater loop */
    loadA: 0.1,
    terminals: [
      t("in", "Heater-loop in (from g-fuel.out)", ""),
      t("out", "Heater-loop back (to g-fuel.back)", ""),
      t("lo", "Low-fuel float-switch contact — closes to ground (via tank flange) when fuel drops below threshold. Returns to wl-fuel.s on the dash.", ""),
    ],
    note: "Vintage Italian (Veglia/Jaeger) bi-metal architecture: NOT a modern voltage-sensing thermistor sender. The gauge's bi-metal heater coil current flows OUT to this sender, through its variable resistance (modulated by the float position), and BACK to the gauge — both legs of the loop are wires through the harness. Case-grounded via the tank mounting flange (no dedicated ground wire). The sender ALSO contains a separate float-actuated low-fuel switch (terminal `lo`) that grounds the wl-fuel warning lamp on the dash. Refactored 2026-05-31 from the simplified s/g model; low-fuel switch restored 2026-06-01 per factory architecture.",
  },
];

// ===========================================================================
// COMFORT / MISC
// ===========================================================================
const comfort: (DeviceComponent | SwitchComponent)[] = [
  {
    id: "int-light",
    name: "Interior / courtesy light",
    kind: "lamp",
    zone: "cabin",
    /** ~8 W courtesy lamp */
    loadA: 0.3,
    terminals: [t("+", "Constant feed", "30"), t("sw", "Door-switch ground", "31")],
  },
  {
    id: "usb-charge",
    name: "USB-C charge port (12 V → USB-C PD converter)",
    kind: "socket",
    zone: "dash",
    loadA: 2,
    terminals: [t("in", "12 V feed (ignition-switched)", "15"), t("g", "Ground", "31")],
    note: "Modern USB-C fast-charge converter on the dash — the electrical replacement for the deleted cigar lighter. On the shared Stereo/USB accessory circuit, IGNITION-switched (f-ign-3) so it only powers key-on — no key-off battery drain.",
  },
  {
    id: "stereo",
    name: "Stereo (Bluetooth amplifier + USB jack)",
    kind: "audio",
    zone: "dash",
    loadA: 5,
    terminals: [t("+B", "12 V (ignition-switched)", "15"), t("g", "Ground", "31")],
    note: "A BT amplifier with a USB jack — no constant/memory lead needed, so it's simply IGNITION-on (on/off with the key). Jumpers off the USB accessory feed at the dash (one feed across the firewall). Speakers are outside harness scope.",
  },
  {
    id: "sw-door-l",
    name: "Door switch LEFT",
    kind: "switch",
    zone: "cabin",
    /** door pin switch */
    contactRatingA: 5,
    terminals: [t("in", "From interior light", ""), t("g", "Ground", "31")],
    positions: [
      { name: "Closed", closes: [] },
      { name: "Open", closes: [["in", "g"]] },
    ],
  },
  {
    id: "sw-door-r",
    name: "Door switch RIGHT",
    kind: "switch",
    zone: "cabin",
    /** door pin switch */
    contactRatingA: 5,
    terminals: [t("in", "From interior light", ""), t("g", "Ground", "31")],
    positions: [
      { name: "Closed", closes: [] },
      { name: "Open", closes: [["in", "g"]] },
    ],
  },
  {
    id: "flasher",
    name: "Turn/hazard flasher (electronic, LED, load-independent)",
    kind: "flasher",
    zone: "engine-front",
    /** electronic LED flasher — quiescent draw, constant-fed so hazards work key-off */
    loadA: 0.01,
    mountedIn: "rtmr-const",
    terminals: [t("49", "Feed in", "49"), t("49a", "Flashing out", "49a"), t("31", "Ground", "31")],
    note: "MUST be electronic / load-independent. The harness is sized for INCANDESCENT indicators today with LED retrofits expected later (see PHYSICAL-TODO) — a load-independent flasher is what makes that swap a bulb change rather than a harness change, since a thermal flasher stops flashing once the load drops. (Corrected 2026-07-29: this note previously asserted the indicators ARE LED, which contradicted PHYSICAL-TODO and the 1.8 A/lamp figures the current-draw audit uses. The flasher choice is unchanged — only the reasoning was wrong.) It feeds the turn-relay commons, so it carries the full indicator load: f-con-2 @ 10 A covers the incandescent hazard worst case (4 × 21 W + 2 × 4 W ≈ 7.7 A). Mounts in rtmr-const cavity 5 (ISO-280 socket) using a Bussmann NO-762-LED: drop-in replacement for an ISO-280 relay, so it bypasses w-flasher-in entirely (cavity 30 = +12 bus, cavity 87 = flashing output, cavity 85 = ground via new w-flasher-gnd). The future washer relay was evicted from this cavity — when fitted, it goes external next to the RTMR. The weak column switch is unaffected — it only triggers the relay coils.",
  },
  {
    id: "fuel-pump",
    name: "Electric fuel pump",
    kind: "pump",
    zone: "rear",
    /** low-pressure carb pump */
    loadA: 4,
    terminals: [t("in", "Power — direct from f-ign-8 (rly-fuel deleted M4; pump is ignition-switched)", "30"), t("g", "Ground", "31")],
  },
];

// ===========================================================================
// FUTURE — O2 / AFR
// ===========================================================================
const future: DeviceComponent[] = [
  {
    id: "o2-sensor",
    name: "Narrow-band O2 sensor (future — in exhaust, 1-wire)",
    kind: "sensor",
    zone: "engine-rear",
    /** narrow-band, 1-wire — no heater */
    loadA: 0.1,
    future: true,
    terminals: [t("sig", "Signal to AFR gauge (0-1V swing)", "")],
    note: "Mounted in the EXHAUST manifold / downpipe. The exhaust system stays with the car (it bolts to the chassis, not the engine), so the O2 sensor is a CHASSIS component — not part of either engine module. Single sensor regardless of which engine is fitted. 1-WIRE narrow-band variant per 2026-05-31 simplification: signal output only; sensor BODY grounds via threaded exhaust mount → manifold → engine block → chassis. No dedicated ground wire, no heater (cold-start AFR readings will be inaccurate for the first few seconds until exhaust temp brings the sensor to operating range — typical narrow-band limitation). Wired direct to the AFR gauge via BH1 (gauge.sig). Capped pigtail until fitted.",
  },
  {
    id: "g-afr",
    name: "AFR gauge (future)",
    kind: "gauge",
    zone: "dash",
    loadA: 0.1,
    future: true,
    terminals: [t("+", "Ignition feed", "15"), t("sig", "From O2 controller", ""), t("ill", "Illumination", "58"), t("g", "Ground", "31")],
  },
];

// Junction components — passive splice points where the loom physically
// merges multiple wires into a single cable. Modeled as a node with N
// terminals that are ALL internally connected (see engine.ts staticEdges
// — junction edges). Used wherever Aptiv single-wire-per-cavity rules
// prevent landing two wires at the same pin, so an external heat-shrink
// butt-splice is the only physical option.
const junctions: DeviceComponent[] = [
  {
    id: "jct-turn-tell",
    name: "Turn tell-tale OR-junction (engine-side splice)",
    kind: "junction",
    zone: "engine-front",
    terminals: [
      t("in-L", "From rly-turnL.87 (via d-tell-L)", ""),
      t("in-R", "From rly-turnR.87 (via d-tell-R)", ""),
      t("out", "To wl-turn tell-tale (single firewall crossing via bh2)", ""),
    ],
    note: "Heat-shrink butt-splice in the engine-bay loom near the two turn relays. Each turn relay's pin 87 cavity is single-wire (Aptiv Metri-Pack 280) so the tell-tale OR-join can't happen at the cavity itself — it sits ~5 cm out from the RTMR. Diodes d-tell-L and d-tell-R remain inline on the input legs, preventing one turn relay from back-feeding the other through the tell-tale node. Replaces the previous architecture where both rly-turnL.87 and rly-turnR.87 wires crossed the firewall separately and merged at wl-turn.in's spade — that worked electrically but burned an extra cavity at bh2. Net: -1 firewall wire, +1 in-loom splice. Refactor 2026-05-31, firewall-reduction #6.",
  },
  {
    id: "jct-front-pwr",
    name: "Front-clip constant-feed distribution block",
    kind: "junction",
    zone: "engine-front",
    terminals: [
      t("in", "From battery + via the 40 A MIDI (w-front-main, 6 mm\u00b2)", "30"),
      t("out-low", "To rly-low.30 — low-beam relay common (moved off the ignition bus 2026-11-30)", "30"),
      t("out-high", "To rly-high.30 — high-beam relay common", "30"),
      t("out-fog", "To rly-fog.30 — fog relay common", "30"),
      t("out-horn", "To rly-horn.30 — horn relay common", "30"),
      t("out-horn-coil", "To f-front-7 input blade → (5 A) → rly-horn.86 — horn relay coil +12V (low-side switched)", "86"),
    ],
    note: "The non-bussed 15305-4-0-4 has NO input stud and no bussing of any kind \u2014 it is a grid of terminals. The 40 A MIDI feed therefore has to fan out to four separate cavities (three relay commons + the horn coil), which is 1\u21924. Per this project's own rule in FUSE-RELAY-LAYOUT.md (1:2 fine inline, 1:3 borderline, 1:4+ \u2192 distribution post) that is past the point where a sealed butt-splice is appropriate, so it uses one of the DISTRIBUTION BLOCKS ALREADY OWNED (Håvard, 2026-07-29) rather than a Y-splice. Mounts next to the front RTMR in the LH fender cluster. Added 2026-07-29 when these connections stopped being modelled as invisible static edges. UPDATE 2026-11-30 (audit): a 5th leg feeds rly-low.30 (w-hl-lo-com) — the low-beam common left the ignition bus to unload rly-ignmain; ignition now gates the coil via rly-low-gate. The owned block must have ≥5 output positions (PHYSICAL-TODO).",
  },
  {
    id: "jct-park-front",
    name: "Front parking-lamp OR-junction (engine-side splice)",
    kind: "junction",
    zone: "engine-front",
    terminals: [
      t("in-ign", "From rtmr-ign.f-ign-10 (via d-park-ign-iso) — ign running-light feed", ""),
      t("in-park", "From sw-headlight.58 (via bh2) — key-off PARK override", ""),
      t("out", "To park-fl.58 (single wire across bh4 to the front-clip lamps)", ""),
    ],
    note: "Engine-bay heat-shrink butt-splice that ORs the front position lamp's two sources — the ignition running-light feed and the dash-switch PARK override — at ONE node, so only ONE wire crosses bh4 to the front lamps instead of two. F5 2026-07-27: applies the jct-turn-tell firewall-reduction idiom to the parking-lamp legs. The isolation Schottky d-park-ign-iso stays inline on the in-ign leg (between f-ign-10 and this junction), so the PARK override still can't back-feed the ign bus with the key off. Net vs the old both-legs-to-the-lamp wiring: -1 bh4 cavity, and the override wire shortens to dash→bh2→here instead of running all the way to the lamp.",
  },
  {
    id: "jct-park-rear",
    name: "Rear tail/park OR-junction (engine-side splice)",
    kind: "junction",
    zone: "engine-front",
    terminals: [
      t("in-ign", "From rtmr-ign.f-ign-10 (via d-park-ign-iso-rear) — ign running-light feed", ""),
      t("in-park", "From sw-headlight.58 (via bh2) — key-off PARK override", ""),
      t("out", "To tail-rl.58 (single wire across bh3 to the rear tails)", ""),
    ],
    note: "Companion to jct-park-front for the rear tails. ORs the ign running-light feed and the PARK override at an engine-bay splice so only ONE wire runs the length of the car across bh3, instead of the ign feed AND a full-length dash→boot override wire. F5 2026-07-27. Schottky d-park-ign-iso-rear stays inline on the in-ign leg. Net: -1 bh3 cavity and several metres of the old rear override run removed (the override now stops at the engine bay).",
  },
  {
    id: "jct-pos-ign",
    name: "Position-feed split (engine-side splice behind rtmr-ign)",
    kind: "junction",
    zone: "engine-front",
    terminals: [
      t("in", "From rtmr-ign.f-ign-10 — ign running-light feed (one wire in the fuse cavity)", ""),
      t("out-front", "To jct-park-front.in-ign (via d-park-ign-iso)", ""),
      t("out-rear", "To jct-park-rear.in-ign (via d-park-ign-iso-rear)", ""),
    ],
    note: "One wire per sealed MP-280 cavity (alfa-harness#22, build-readiness audit 2026-12-01): f-ign-10 fed two wires (front and rear position legs) in one sealed cavity. This butt-splice, a few cm behind rtmr-ign, takes the single fuse wire and splits it. Each leg keeps its own isolation diode, so the PARK override still cannot back-feed the ign bus.",
  },
  {
    id: "jct-turn-com",
    name: "Turn-relay common split (splice behind rtmr-const)",
    kind: "junction",
    zone: "engine-front",
    terminals: [
      t("in", "From flasher.49a (rtmr-const cavity 5, 87 pin) — flashing feed", ""),
      t("out-L", "To rly-turnL.30", ""),
      t("out-R", "To rly-turnR.30", ""),
    ],
    note: "One wire per sealed MP-280 cavity (alfa-harness#22, build-readiness audit 2026-12-01): rly-turnL.30 held the flasher wire AND the jumper to rly-turnR.30. The flasher output now goes to this splice, and each relay common gets one wire.",
  },
  {
    id: "jct-turnL-out",
    name: "Turn-L output split (splice behind rtmr-const)",
    kind: "junction",
    zone: "engine-front",
    terminals: [
      t("in", "From rly-turnL.87", ""),
      t("out-front", "To turn-fl.L (via bh4)", ""),
      t("out-rear", "To turn-rl.L (via bh3)", ""),
      t("out-tell", "To jct-turn-tell.in-L (via d-tell-L)", ""),
    ],
    note: "One wire per sealed MP-280 cavity (alfa-harness#22, build-readiness audit 2026-12-01): rly-turnL.87 held 3 wires (front, rear, tell-tale). One wire now leaves the relay cavity to this splice, which fans out to the three loads.",
  },
  {
    id: "jct-turnR-out",
    name: "Turn-R output split (splice behind rtmr-const)",
    kind: "junction",
    zone: "engine-front",
    terminals: [
      t("in", "From rly-turnR.87", ""),
      t("out-front", "To turn-fr.R (via bh4)", ""),
      t("out-rear", "To turn-rr.R (via bh3)", ""),
      t("out-tell", "To jct-turn-tell.in-R (via d-tell-R)", ""),
    ],
    note: "One wire per sealed MP-280 cavity (alfa-harness#22, build-readiness audit 2026-12-01): Same as jct-turnL-out, for the right side.",
  },
  {
    id: "jct-wa-feed",
    name: "Washer-adapter feed split (splice inside the washer bracket)",
    kind: "junction",
    zone: "dash",
    terminals: [
      t("in", "From wa.pin-1 (module side) — +12 V washer feed", ""),
      t("out-sw", "To washer-pump-switch.in", ""),
      t("out-rly", "To rly-washer.30", ""),
    ],
    note: "One wire per sealed MP-280 cavity (alfa-harness#22, build-readiness audit 2026-12-01): the module side of wa.pin-1 held two wires (switch input and relay common). The build sheet said 'Y-splice'; this is that splice, now in the model so its terminal and splice are counted.",
  },
  {
    id: "jct-fa-gnd",
    name: "Fan-adapter ground join (splice inside the fan adapter)",
    kind: "junction",
    zone: "engine-rear",
    terminals: [
      t("in-coil", "From rly-fa.85 — adapter relay coil ground", "31"),
      t("in-fan", "From heater-fan.g — blower ground", "31"),
      t("out", "To fc.pin-2 (module side)", "31"),
    ],
    note: "One wire per sealed MP-280 cavity (alfa-harness#22, build-readiness audit 2026-12-01): the module side of fc.pin-2 held two wires (relay coil ground and blower ground). They join here, and one wire goes to the cavity.",
  },
  // jct-instr-or REMOVED 2026-06-01 — OR moved inside sw3 cluster bracket.
  // jct-sw3-instr-or + jct-sw3-fan-or DELETED 2026-07-27 (simplification F1).
  // Both diode-OR junctions were redundant: the Lucas 31788 cluster switches
  // are CUMULATIVE (bench-verified 2026-06-21), so each switch's first-detent
  // contact (sw-instr.dim / sw-heaterfan.low) is closed in EVERY non-off
  // position and already IS the OR'd "instrument-ON"/"fan-gate" signal. The
  // switch does the OR mechanically; the junctions + their 4 diodes just
  // duplicated it (and both inputs shared the same +12V rail, so there was no
  // back-feed to isolate). Rewired to direct cluster-internal jumpers:
  // sw-instr.dim → sw3.pin-2 (w-sw3-int-2); sw-heaterfan.low → sw3.pin-6 gate
  // (w-sw3-int-6) + sw3.pin-9 RISCALD (w-sw3-int-9). See diodes.ts + wires.ts.
  {
    id: "sw3",
    name: "3-way switch cluster connector (mates dashboard loom ↔ switch bracket)",
    kind: "connector",
    zone: "dash",
    terminals: [
      t("pin-1", "+12V in (from rtmr-ign.f-ign-9 via bh1) — shared supply for sw-wiper, sw-instr, sw-heaterfan via cluster-internal spade jumpers", ""),
      t("pin-2", "Inst ON — direct from sw-instr.dim (first-detent contact, hot in either non-off position since the switch is cumulative) → instr-pwm.on", ""),
      t("pin-3", "Fog trigger (raw from sw-instr.fog direct spade tap, top detent only) → rly-fog.86 coil via bh2", ""),
      t("pin-4", "Wiper LOW → rly-wlow.85 via bh2", ""),
      t("pin-5", "Wiper HIGH → rly-whigh.85 via bh2", ""),
      t("pin-6", "Heater fan gate trigger — direct from sw-heaterfan.low (first-detent contact, hot in either fan position since the switch is cumulative) → rly-fan.85 via bh2", ""),
      t("pin-7", "Heater fan HIGH-only (raw from sw-heaterfan.high direct spade tap) → fc.pin-3 (fan-adapter SPDT mode select)", ""),
      t("pin-8", "+12V out (pass-through to sw-turn.in) — pairs with pin-1 on the shared cluster +12V rail spade. Lets sw-turn share the cluster supply without a dashboard-loom splice or a second firewall crossing.", ""),
      t("pin-9", "RISCALD signal — second direct tap off sw-heaterfan.low (same 'fan on in either position' node as pin-6's gate). Goes dash-only to g-speedo-c.pin-3 → wl-heater-fan.s. Avoids the bh1 firewall round-trip that the previous rly-fan.85-tap had.", ""),
      t("pin-10", "Foot-pump → wiper-LOW trigger merge. The wa.pin-3 trigger signal enters here from the dashboard loom; cluster-internal jumper carries it to sw-wiper.low's vintage spade (which already feeds rly-wlow.85 via sw3.pin-4 + bh2). One bh2 cavity covers both sw-wiper.low and the foot-pump trigger.", ""),
    ],
    note: "10-way GT 150 sealed pair (1.5 mm tab, signal-only, ≤10 A per cavity). All 10 cavities now active. Each pin carries exactly ONE wire on the loom side (and 1 or 2 wires on the cluster side at the switches' vintage spades, which take 2 wires natively). Three-state encoding on both sw-instr and sw-heaterfan: OFF (both pins cold) / first detent (first-detent pin hot, top-detent pin cold) / top detent (both pins hot). The switches are CUMULATIVE (Lucas 31788, bench-verified 2026-06-21), so the first-detent contact (dim/low, terminal 3/4) is hot in BOTH non-off positions — that is itself the OR'd 'ON in either position' signal, so NO diode-OR is needed (removed 2026-07-27, F1). For sw-heaterfan the top-detent pin (pin-7) selects fan HIGH; for sw-instr the top-detent pin (pin-3) drives the FRONT FOG relay. pin-2 (from dim) keeps the instrument lights on in both detents; pin-6/pin-9 (from low) keep the fan gate + RISCALD live in both fan positions. Downstream loads (PWM, fan-adapter SPDT, fog relay) self-decode from the pins without needing a third 'OFF' signal. Refactor 2026-06-01: pin-level model; 2026-07-27 (F1): diode-OR junctions removed as redundant, first-detent contact wired direct.",
  },
];

export const components: DeviceComponent[] = [
  ...power,
  ignitionSwitch,
  ...lamps,
  ...horns,
  ...switches,
  ...motors,
  ...instruments,
  ...comfort,
  ...future,
  ...junctions,
];

export const switchComponents = components.filter(
  (c): c is SwitchComponent => c.kind === "switch" || c.kind === "ignition-switch",
);
