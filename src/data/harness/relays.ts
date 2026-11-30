import type { RelayAssignment, FuseBlock } from "./types";

const SPST = "301-1A-C-R1-U03-12VDC"; // 7 owned (6 from 87705868 + 1 washer from 280336112); 9 assigned since 2026-11-30 → BUY 2 (rly-low-gate, rly-brake). History: rly-fog (2026-07-27) reuses the SPST freed by deleting the redundant rly-fuel the same day. No beam-master relay (the owned non-bussed front RTMR preserves the PDM's per-relay common split).
const SPDT = "301-1C-S-R1-12VDC"; // 6 owned (5 from 77657766 + 1 fan-adapter from 280336112)

// ===========================================================================
// Fuse / relay centres — all mounted in the engine bay per the build.
// ===========================================================================
export const fuseBlocks: FuseBlock[] = [
  {
    id: "rtmr-front",
    name: "Front-clip power centre (RTMR, NON-bussed)",
    model: "Bussmann/Eaton RTMR 15305-4-0-4 — NON-bussed (owned; IP66 when populated, 30 A/terminal, 35 A micro-280 relay). VERIFIED against the datasheet: 10 fuse ways + up to 5 MICRO-280 relays (mini-280 would cap at 3). #10-32 English mounting inserts (the other two RTMRs are 15306-2-2-4, metric M5).",
    partRef: "15305-4-0-4",
    bussed: false,
    zone: "engine-front",
    fuseWays: 10,
    relayWays: 5,
    grid: { fuseCols: 5, relayCols: 5 },
    note: "Third Bussmann RTMR — the NON-BUSSED unit Håvard already OWNS. REPLACED the Littelfuse HWB18 PDM on 2026-07-27 as a DROP-IN, in the SAME weather-protected LH front-fender cluster the PDM occupied (alongside the two other RTMRs), and serves the front clip via bh4 exactly as the PDM did — beam/fog OUTPUTS still cross bh4 to the lamps, triggers cross bh2. (Kept in the fender rather than moved to the exposed front clip: simpler, and the front clip is wetter — see the sourcing note on sealing.) Electrically it's just a BIGGER PDM: because it's NON-bussed, each relay common + coil ground is wired INDIVIDUALLY (conventional 85=ground / 86=switched trigger) — which is exactly what preserves the PDM's asymmetric gating: rly-low's common is ignition-gated via f-ign-6 while rly-high's common stays on the block's constant input. So NO beam-master relay and NO Option B compromise — key-off flash-to-pass / emergency HIGH are PRESERVED, unchanged from the PDM. Holds rly-low + rly-high + rly-fog + rly-horn (the horn came in 2026-07-29 — non-bussed, so it can do the low-side ground-type button the RTMRs can't); 1 relay cavity + 4 fuse ways stay spare = headroom for a future radiator-fan relay (design review H3 — the front RTMR is now that fan's home). 10 fuse / 5 relay ways vs the PDM's 5/2 — that headroom is the whole reason for the swap. WHY bussed:false in the model: the beam/fog OUTPUT fuses (f-front-1..5) sit DOWNSTREAM of the relays (per-filament night-safety fusing — a blown fuse drops one lamp, not both), so the generic 'bus feeds every fuse' rule must NOT apply; the internal common + output-fuse edges are modeled explicitly in engine.ts, exactly as the PDM was. NB: the ~150 mA low-beam coil parking drain (design review H4) is UNCHANGED — the coil is still constant-fed — still tracked in the H4 task. PN 15305-4-0-4 confirmed via the Bussmann sourcing check (2026-07-27): non-bussed -4, no input studs, 10 fuse / 5 micro-280 relay ways, IP66 when populated — do NOT substitute mini-280 relays (they'd cap this block at 3).",
  },
  {
    id: "rtmr-ign",
    name: "Cabin IGNITION bus (RTMR, bussed)",
    model: "Bussmann RTMR 15306-2-2-4 (bussed)",
    partRef: "15306-2-2-4",
    bussed: true,
    zone: "engine-front",
    fuseWays: 10,
    relayWays: 5,
    grid: { fuseCols: 5, relayCols: 5 },
    note: "Input stud fed by the ignition main relay. All positions hot only in RUN.",
  },
  {
    id: "rtmr-const",
    name: "CONSTANT (battery) bus (RTMR, bussed)",
    model: "Bussmann RTMR 15306-2-2-4 (bussed)",
    partRef: "15306-2-2-4",
    bussed: true,
    zone: "engine-front",
    fuseWays: 10,
    relayWays: 5,
    grid: { fuseCols: 5, relayCols: 5 },
    note: "Input stud fed direct from the battery. Hot at all times (hazard, horn, brake, tail/position, interior). Cavity allocation: 1=turn-L, 2=turn-R, 3=SPARE (horn relay moved to the non-bussed front RTMR — first external after M3 2026-07-27, then into rtmr-front 2026-07-29; a bussed RTMR can't ground-switch the low-side coil a one-wire ground-type horn button needs, but the non-bussed front block can), 4=starter, 5=flasher (Bussmann NO-762-LED, ISO-280-socket flasher — see components.ts/flasher and engine.ts cavity bus edge). 3 relay cavities occupied + the flasher in cavity 5; cavity 3 now free. The future washer relay was evicted 2026-05-28 and relocated into the washer-adapter module 2026-06-01.",
  },
];

// ===========================================================================
// Relay allocation — 13 owned total: 7 SPST + 6 SPDT, ALL 13 assigned (zero to
// buy). 11 are in use NOW; 2 are bought-but-install-deferred (order 280336112):
// rly-fa (fan-adapter SPDT) and rly-washer (washer-adapter SPST). Both are
// `future: true` because their sub-builds are sourced/fitted separately from the
// chassis loom — but they ARE on the shelf, so they count as owned.
// 2026-07-27 net-neutral swap: rly-fog (front fog, new) took the SPST + cavity
// freed by deleting the redundant rly-fuel the same day — so fog added zero net
// relays: 7 SPST assigned = 7 owned, ZERO to buy. No beam-master relay: the
// owned NON-bussed front RTMR preserves the PDM's per-relay common split, so the
// beams need no extra gating relay.
// ISO-280 pinout: 85/86 coil, 30 common, 87 NO, 87a NC (SPDT only).
// "as much as possible on relays" — every meaningful load is relay-driven and
// every tired switch carries only coil current.
// ===========================================================================
export const relays: RelayAssignment[] = [
  // --- SPST (6 in use + 1 future washer) ------------------------------------
  {
    id: "rly-low",
    name: "Low-beam relay",
    type: "SPST",
    fn: "Feeds both H4 low filaments. Coil is fed by sw-headlight LOW output (constant feed via dash switch — so the coil energises in any rotary position with lever UP at the headlights notch, key or no key). Common is gated by IGNITION via a separate wire from f-ign-6 (rtmr-ign), bypassing the front RTMR's main constant input. Effect: with key off + dash at LOW, the coil clicks but the bulbs don't light because the common is dead. This is what makes 'set LOW and forget' work — low beams die with the key. NB: the BULBS draw nothing key-off, but the COIL is constant-fed, so parking with the rotary left at LOW holds the coil energised — a real ~150 mA parasitic drain (see note + PHYSICAL-TODO 'Low-beam coil parking drain').",
    mountedIn: "rtmr-front",
    partRef: SPST,
    coilFrom: "switched",
    coilTriggerLabel: "HL.LO.TRG",
    commonFrom: "switched",
    out87: "Both low beams (HL.LO.OUT.L / .R)",
    note: "The NON-bussed front RTMR supports per-relay-common external wiring (commons aren't bussed internally) — this is what allows rly-low to take its common from ign-bus (f-ign-6) while rly-high stays on the block's main constant input. Same asymmetric ign-gating the PDM gave, carried over unchanged when the PDM was replaced by the owned non-bussed RTMR 2026-07-27. NB: the propagation engine (engine.ts staticEdges) deliberately omits the rtmr-front.BUS → rly-low.30 internal edge that it has for rly-high — search 'rtmr-front.*rly-high.*30' to find the asymmetry. Don't add the rly-low edge back without changing this architecture. PARKING DRAIN (design review H4, 2026-07-27): because the coil takes a CONSTANT feed, leaving the rotary at LOW with the key off holds the coil energised at ~150 mA (~3.6 Ah/day → a flat battery in ~1.5–2 weeks of storage). ACCEPTED POLICY for now: rotate the headlight knob to OFF when parking; the coil-click at LOW key-off is the audible tell. CLEAN HARDWARE FIX if a relay is later ordered: interpose a small relay so the LOW coil trigger is AND-ed with ignition. See PHYSICAL-TODO 'Low-beam coil parking drain'.",
  },
  {
    id: "rly-low-gate",
    name: "Low-beam ignition gate relay",
    type: "SPST",
    fn: "Passes the dash LOW signal to rly-low's coil only when the key is on. Signal-level contacts.",
    mountedIn: "rtmr-front",
    partRef: SPST,
    coilFrom: "ign-run",
    future: true, // NOT bought yet — see bomGaps "relays-audit-2026-11-30". Remove this flag when they arrive.
    coilTriggerLabel: "HL.LO.GATE.+I",
    commonFrom: "switched",
    out87: "rly-low coil 86 (HL.LO.GATE.OUT)",
    note: "Added 2026-11-30 (audit): lets rly-low take its common from the front constant feed, which unloads rly-ignmain by ~10 A. Fills the front RTMR's 5th relay cavity. Conventional coil (86 = f-ign-6, 85 = ground). NOT owned yet — +1 SPST to buy.",
  },
  {
    id: "rly-high",
    name: "High-beam relay",
    type: "SPST",
    fn: "Feeds both H4 high filaments + blue tell-tale. Coil from the headlight switch (High) or the flash stalk, both on constant f-con-5 — key-independent by design.",
    mountedIn: "rtmr-front",
    partRef: SPST,
    coilFrom: "switched", // was "ign-pos1" — stale since high beam went key-independent (audit 2026-11-30)
    coilTriggerLabel: "HL.HI.TRG",
    commonFrom: "battery",
    out87: "Both high beams (HL.HI.OUT.L / .R) + main-beam tell-tale",
    note: "Moved from the PDM into the owned non-bussed front RTMR 2026-07-27 with rly-low — wiring unchanged. Conventional coil (86=switched trigger, 85=ground). Its common takes the block's constant input (rtmr-front.BUS, staticEdge), so HIGH beam + flash-to-pass keep working key-off — the non-bussed block preserves the per-relay split (LOW ign-gated via f-ign-6, HIGH constant) that the PDM had.",
  },
  {
    id: "rly-fog",
    name: "Front fog-lamp relay",
    type: "SPST",
    fn: "Carries the front fog lamps; the instrument-light switch's top detent (sw-instr fog contact, via sw3.pin-3) only triggers the coil. Conventional coil (86=switched trigger, 85=ground via w-rly-fog-gnd). Common (30) from the front RTMR's constant input (rtmr-front.BUS). Fog is key-on only because its coil trigger supply (sw3 cluster, f-ign-9) is ignition-fed — no key-off fog drain. Independent of the beams — fog runs on its own when the instrument switch is at Inst+Fog.",
    mountedIn: "rtmr-front",
    partRef: SPST,
    coilFrom: "switched",
    coilTriggerLabel: "FOG.TRG",
    commonFrom: "battery",
    out87: "Front fog lamps (FOG.OUT)",
    note: "Added 2026-07-27 with the front RTMR + instrument-switch fog repurpose. The switch's second detent — freed by dropping the PWM dim/bright two-level dimming — now drives this coil instead of the PWM BRIGHT input. Conventional coil wiring like the beam relays in this non-bussed block. Reuses the SPST freed by deleting the redundant rly-fuel (M4) the same day — ZERO net new relay to buy.",
  },
  {
    id: "rly-horn",
    name: "Horn relay",
    type: "SPST",
    fn: "Carries the horn load; the ONE-WIRE ground-type horn button grounds the coil (low-side).",
    mountedIn: "rtmr-front",
    partRef: SPST,
    coilFrom: "battery",
    coilTriggerLabel: "HORN.BTN",
    commonFrom: "battery",
    out87: "Both horns (HORN.OUT)",
    note: "Homed in the NON-bussed front RTMR (15305-4-0-4), wired conventionally LOW-side for the one-wire GROUND-TYPE horn button (Håvard confirmed the button has ONE wire → it grounds through the steering column when pressed, can't source +12V). A BUSSED RTMR can't host this (pin 86 = fixed ground bus), but the non-bussed front block has individual cavities so it can: coil 86 = constant +12V from the front constant splice (rtmr-front.BUS), coil 85 → the one-wire button → grounds via the column. Load: common 30 ← the same front constant splice, output 87 → f-front-6 (15 A) → horns via bh4 (downstream-of-relay fusing, same pattern as the beams). Moved here 2026-07-29 — was an external base after M3 (2026-07-27); the RTMR is now the socket, dropping the external base + bracket. This freed rtmr-const's f-con-2 (horn load) + f-con-8 (coil feed) back to spare. rtmr-front now holds 4 relays (low/high/fog/horn), 1 spare cavity.",
  },
  {
    id: "rly-fa",
    name: "Fan-adapter speed-select relay (SPDT)",
    type: "SPDT",
    fn: "Lives INSIDE the fan-adapter module (behind the fc 3-pin connector) — not on the chassis loom. Single SPDT replaces what would otherwise be two SPSTs: COM (30) sees gated 12V from fc pin 1, NC (87a) defaults to LOW winding, NO (87) routes to HIGH winding when the coil is energised by fc pin 3 (HIGH signal from the dash switch). Mutual exclusion is mechanical — the COM can only be on one contact at a time, so both windings can never see 12V simultaneously. Failure mode: if the coil burns out, relay defaults to NC = LOW winding still works (graceful degradation, fan keeps running on slow).",
    mountedIn: "fan-adapter",
    partRef: SPDT,
    future: true,
    coilFrom: "switched",
    coilTriggerLabel: "FAN.HI.SIG",
    commonFrom: "switched",
    out87: "Heater-fan HIGH winding (FAN.HI.OUT)",
    out87a: "Heater-fan LOW winding (FAN.LO.OUT — default position, no coil power)",
    note: "Provisioned: marked future because the fan-adapter sub-build is sourced/fitted separately from the chassis loom (same way rly-washer is). This was the +1 SPDT beyond the original 5 — bought via order 280336112 (alongside the fc connector and the 1N4007 diode pair), so it now counts among the 6 owned SPDTs. Same Song Chuan 301-1C-S-R1 SPDT as the rest of the harness, OR a small PCB-mount automotive SPDT rated for 15 A if the adapter is built on a board.",
  },
  {
    id: "rly-fan",
    name: "Heater-fan gate relay",
    type: "SPST",
    fn: "Single relay in the Bussmann that gates 12V to the fan-adapter module via the `fc` 3-pin connector. Coil triggered from sw-heaterfan.low (the cumulative switch's first-detent contact, hot in either non-OFF position) via sw3.pin-6 → bh2. The fan-adapter behind fc handles speed selection (its own internal SPDT for the 3-wire fan variant; pass-through for a 2-wire fan). Common fed from the CONSTANT bus so the ~15 A motor doesn't pass through the ignition-main relay; coil is implicitly ignition-gated by the switch supply.",
    mountedIn: "rtmr-ign",
    partRef: SPST,
    coilFrom: "switched",
    coilTriggerLabel: "FAN.TRG",
    commonFrom: "battery",
    out87: "Heater-fan gate output → fc connector pin 1 (FAN.OUT)",
  },
  // rly-fuel DELETED 2026-07-27 (design review M4): it was redundant — a relay
  // in series with rly-ignmain (the pump already switches on/off with the key
  // via f-ign-8), so it added no logic. The pump now feeds DIRECTLY from f-ign-8
  // (see wires.ts w-fuel-feed). Freed one rtmr-ign relay cavity + one owned SPST,
  // which the new rly-fog takes — so adding fog cost ZERO net new SPST.
  // M5 (crash/inertia cut-off) considered and DECLINED — see compliance.ts
  // fuel-pump-cutoff + the fuel-pump component note.
  {
    id: "rly-ignmain",
    name: "Ignition main relay",
    type: "SPST",
    fn: "Offloads the worn ignition switch — switch only triggers the coil; relay feeds the whole ignition bus.",
    mountedIn: "rtmr-ign",
    partRef: SPST,
    coilFrom: "ign-run",
    coilTriggerLabel: "IGN.MAIN.TRG",
    commonFrom: "battery",
    out87: "Ignition bus input stud (rtmr-ign)",
  },
  {
    id: "rly-washer",
    name: "Washer-pump relay (mounts on a small bracket inside the washer-adapter module)",
    type: "SPST",
    fn: "Keeps the foot-pump switch a low-current TRIGGER — the relay carries the electric pump current. Relocated 2026-06-01: was 'external-engine-front' next to the RTMR; now mounts inside the washer-adapter module on its own bracket so the module exposes only +12V + ground at the wa connector.",
    // mountedIn intentionally omitted: the relay sits on a small bracket
    // inside the module bracket but isn't a fuse-block / PDM occupant. Set
    // to a real Component ID (e.g. "rtmr-ign") in the future if we add a
    // washer-bracket component; leaving it unset means the diagram shows
    // the relay as itself rather than collapsing it to a non-component
    // host name.
    partRef: SPST,
    future: true,
    coilFrom: "switched",
    coilTriggerLabel: "WASH.TRG",
    commonFrom: "bus",
    out87: "Electric washer pump (WASH.OUT)",
    note: "Provisioned + BOUGHT via order 280336112 (the +1 SPST to fit with the deferred electric pump — now on the shelf, counted among the 7 owned; install still deferred, hence future:true). EVICTED from rtmr-const cavity 5 on 2026-05-28 when the Bussmann NO-762-LED flasher took that cavity, then RELOCATED 2026-06-01 out of the engine bay entirely — it now mounts on a bracket inside the washer-adapter module, not external to the RTMR. Vintage-look dash controls stay triggers; the modern pump hides behind this relay.",
  },

  // --- SPDT (5) -------------------------------------------------------------
  {
    id: "rly-brake",
    name: "Brake-light relay",
    type: "SPST",
    fn: "Carries the stop lamps; the hydraulic pressure switch(es) only trigger the coil.",
    mountedIn: "rtmr-const",
    partRef: SPST,
    coilFrom: "switched",
    future: true, // NOT bought yet — see bomGaps "relays-audit-2026-11-30". Remove this flag when they arrive.
    coilTriggerLabel: "BRK.TRG",
    commonFrom: "battery",
    out87: "Both stop lamps (BRK.OUT.L, piggyback to R)",
    note: "Added 2026-11-30 (audit): the brake switch carried the full stop-lamp load, against the trigger-only principle. Takes rtmr-const's last free relay cavity. Bussed block: 86 on RELAY-BUS (ground), switch supplies +12 V on 85. NOT owned yet — +1 SPST to buy.",
  },
  {
    id: "rly-turnL",
    name: "Turn-signal LEFT relay",
    type: "SPDT",
    fn: "Carries left indicator bulbs; weak column switch only triggers the coil. Hazard also triggers via diode.",
    mountedIn: "rtmr-const",
    partRef: SPDT,
    coilFrom: "switched",
    coilTriggerLabel: "TURN.L.TRG",
    commonFrom: "switched", // flasher output
    out87: "Left turn lamps F+R + green tell-tale (TURN.L.OUT)",
  },
  {
    id: "rly-turnR",
    name: "Turn-signal RIGHT relay",
    type: "SPDT",
    fn: "Carries right indicator bulbs; weak column switch only triggers the coil. Hazard also triggers via diode.",
    mountedIn: "rtmr-const",
    partRef: SPDT,
    coilFrom: "switched",
    coilTriggerLabel: "TURN.R.TRG",
    commonFrom: "switched",
    out87: "Right turn lamps F+R + green tell-tale (TURN.R.OUT)",
  },
  {
    id: "rly-wlow",
    name: "Wiper LOW + self-park relay",
    type: "SPDT",
    fn: "\"Wipers running\" relay (rly-whigh speed-select cascade, design review L5). Coil from sw-wiper.low (live in BOTH detents, cumulative switch). Energised → 87 (NO) feeds rly-whigh.30 (the speed-select common) — rly-whigh then routes to 53 or 53b. De-energised (switch Off) → 87a (NC) feeds motor 53a so the Bosch motor self-parks. Switch carries only coil current.",
    mountedIn: "rtmr-ign",
    partRef: SPDT,
    coilFrom: "switched",
    coilTriggerLabel: "WIPE.LO.TRG",
    commonFrom: "bus",
    out87: "Speed-select common feed → rly-whigh.30 (NO — hot whenever wipers run)",
    out87a: "Wiper park feed → motor 53a (NC — self-park when Off)",
  },
  {
    id: "rly-whigh",
    name: "Wiper HIGH relay",
    type: "SPDT",
    fn: "SPEED SELECT (rly-whigh speed-select cascade, design review L5). Common (30) is fed from rly-wlow.87 — so it's only live when the wipers are running. De-energised (LOW selected) → 87a (NC) → motor 53 (low). Energised (HIGH selected — cumulative switch closes both coils) → 87 (NO) → motor 53b (high) AND the low feed drops → HIGH is EXCLUSIVE. Switch carries only coil current.",
    mountedIn: "rtmr-ign",
    partRef: SPDT,
    coilFrom: "switched",
    coilTriggerLabel: "WIPE.HI.TRG",
    commonFrom: "switched",
    out87: "Wiper HIGH feed → motor 53b (NO — energised = high)",
    out87a: "Wiper LOW run feed → motor 53 (NC — de-energised = low)",
  },
  {
    id: "rly-starter",
    name: "Starter relay",
    type: "SPDT",
    fn: "Offloads the ignition switch — the worn switch only triggers the coil (DIN 50); the relay passes battery to the starter solenoid. Solenoid pull-in (~10–20 A) is well within the 35 A relay.",
    mountedIn: "rtmr-const",
    partRef: SPDT,
    coilFrom: "ign-start",
    coilTriggerLabel: "STRT.TRG",
    commonFrom: "battery",
    out87: "Starter solenoid (DIN 50)",
  },
];
