// =============================================================================
// DETACHABLE MODULES — the harness is built as separable sub-assemblies that
// plug together at the bulkhead connectors. Each can be built on the bench and
// dropped in / pulled out as a unit. This drives the per-module build sheets.
// =============================================================================

export interface HarnessModule {
  id: string;
  name: string;
  summary: string;
  /**
   * Architectural role:
   *   - "main" — one of the two trunk looms the entire harness is built around:
   *     the ENGINE LOOM (everything in front of the firewall) and the
   *     DASHBOARD LOOM (everything behind the firewall). The firewall plugs
   *     (bh1 + bh2) are conceptually ONE big connector between them, just
   *     split into multiple physical plugs for ease of handling.
   *   - "sub" — a detachable sub-assembly that connects to ONE of the two
   *     main looms via its own service-break connector. Every sub-module
   *     MUST declare its `parent` main module so ownership is unambiguous.
   *     Sub-modules NEVER cross the firewall themselves — if a sub on the
   *     dash side needs to drive a load in the engine bay (or vice versa),
   *     its parent main loom carries the signal across bh1/bh2.
   * Enforced in harness.test.ts.
   */
  kind: "main" | "sub";
  /**
   * Required when `kind === "sub"`. Names the main module this sub-harness
   * plugs into. The sub's service-break connector mates with the parent's
   * loom; the parent then carries any cross-firewall traffic via bh1/bh2.
   */
  parent?: string;
  /**
   * The model component IDs this module owns — the pinpoint map. Every node in
   * the model belongs to exactly one module (asserted in harness.test.ts), so a
   * change to a wire/component resolves to the module sheet(s) that must be
   * revised. See `modulesForComponents` / `staleModuleSheets`.
   */
  componentIds: string[];
  /** Core components/centres that live in this module. */
  contains: string[];
  /** How it joins the rest of the car — the connectors, power feeds, grounds. */
  interfaces: string[];
  /** Its ground block (or how it grounds). */
  ground: string;
  /** Parts to have on the bench to build this module. */
  parts: string[];
  /** Build steps for this module specifically. */
  steps: string[];
}

/** IDs of the two main looms. Single source of truth — referenced by the
 *  validation tests and the UI badge rendering on /modules. */
export const MAIN_MODULE_IDS = ["main-loom", "dashboard"] as const;
export type MainModuleId = (typeof MAIN_MODULE_IDS)[number];

/** The firewall is conceptually ONE big connector between engine and
 *  dashboard, split across these physical plugs for ergonomics. Any wire
 *  that crosses the firewall passes through exactly one of these. */
export const FIREWALL_CONNECTORS = ["bh1", "bh2"] as const;

export const harnessModules: HarnessModule[] = [
  {
    id: "main-loom",
    name: "Engine loom (main — everything in front of the firewall)",
    kind: "main",
    summary:
      "MAIN loom — one of the two trunk harnesses the whole car is built around. Carries everything in front of the firewall: THREE Bussmann RTMRs (constant bus + ignition bus + the front-clip power centre that replaced the PDM 2026-07-27), every relay, and the engine-mounted devices fed directly from the bus (the single instrument PWM dimmer is a dashboard-side component). The whole power-distribution cluster (battery + 3 RTMRs) mounts on the LEFT side of the engine bay near the front cross-member, so the firewall plugs land on the left and the front-clip umbilical (bh4) carries the load wires forward to the lamps + horns. Mates with the dashboard loom across the firewall via bh1 + bh2 (conceptually one connector, physically split for handling).",
    componentIds: [
      "rtmr-ign", "rtmr-const", "rtmr-front", "battery", "sw-master", "flasher", "em1",
      // dl removed 2026-05-31 (task #38) — connector dropped when instr-pwm
      // became a plain dashboard component (no dim-adapter sub-module).
      // fc removed 2026-05-31 — moved with the fc relocation to dashboard
      // (heater fan is cabin-side, fc mates with the dashboard loom). See
      // dashboard.componentIds below.
      // wiper MOVED to dashboard 2026-05-31 — sits on the cabin side of the
      // firewall, very close to the dash loom; short wires + matches physical install.
      "sw-brake", "sw-brake-2", "sw-reverse", "o2-sensor",
      // washer-pump MOVED 2026-05-31 to the washer-adapter module — now lives
      // in the cabin next to the mechanical foot pump for parallel-redundant
      // pumping.
      "rly-horn", "rly-fan", "rly-ignmain", "rly-turnL", "rly-turnR",
      "rly-wlow", "rly-whigh", "rly-low", "rly-low-gate", "rly-high", "rly-fog", "rly-starter", "rly-brake", "gnd-eng", "body",
      // rly-washer relocated 2026-06-01 — now mountedIn washer-adapter
      // module (was external-engine-front, listed here in main-loom).
      // Engine-side splice point added 2026-05-31 (firewall-reduction #6):
      // OR-junction for the turn tell-tale (rly-turnL.87 + rly-turnR.87 →
      // wl-turn.in) so only one wire crosses bh2 instead of two.
      "jct-turn-tell",
      // Parking-lamp OR-junctions added 2026-07-27 (F5): merge the ign
      // running-light feed + the PARK override at an engine-bay splice so
      // one wire (not two) crosses bh4/bh3 to the front/rear lamps.
      "jct-park-front", "jct-park-rear",
      // One-wire-per-cavity splices behind rtmr-ign / rtmr-const (alfa-harness#22).
      "jct-pos-ign", "jct-turn-com", "jct-turnL-out", "jct-turnR-out",
      // Front-clip constant-feed distribution block (2026-07-29) — the owned
      // distribution block that fans the 40 A MIDI feed out to the three front
      // relay commons + the horn coil fuse (f-front-7). Needed because the non-bussed front RTMR
      // has no bussing at all, making that a 1→4 fanout.
      "jct-front-pwr",
    ],
    contains: [
      "RTMR constant bus + RTMR ignition bus",
      "Front-clip power centre — the owned NON-bussed Bussmann RTMR that REPLACED the Littelfuse HWB18 PDM 2026-07-27; physically clustered with the two bussed RTMRs in the LH front-fender area",
      "Relays: ignition-main, starter, horn, turn L/R, wiper low/high, low-beam, high-beam, front-fog (fuel-pump relay DELETED 2026-07-27 — pump feeds direct off f-ign-8; washer relay is NOT here — relocated into the washer-adapter module 2026-06-01)",
      "Beam + fog relays (rly-low + rly-low-gate + rly-high + rly-fog) in the front RTMR (non-bussed, so per-relay common wiring — all three load commons on the constant input; LOW is ignition-gated on the COIL side by rly-low-gate, coil from f-ign-6, since 2026-11-30)",
      "Loom-side devices (engine-mounted devices are in the engine-nord module, plugged in via EM1; the heater blower lives in the fan-adapter module, plugged in via fc; the front lamps + horns live in the front-clip module, plugged in via BH4)",
    ],
    interfaces: [
      "BH1 + BH2 → dashboard module",
      "BH3 → rear/boot module",
      "BH4 → front-clip module (carries front-RTMR beam outputs + fog output + turn-relay outputs + horn-relay output + position-feed forward to the front lamps + horns)",
      "Battery + (via MIDI 80 A) → constant-bus stud; ignition-main relay feeds the ignition-bus stud; SEPARATE Battery + (via MIDI 40 A) → front-RTMR feed. The non-bussed 15305-4-0-4 has NO stud — that feed lands on the jct-front-pwr distribution block, which fans out 5 legs (rly-low.30, rly-high.30, rly-fog.30, rly-horn.30, and f-front-7 (5 A) for the rly-horn.86 coil feed)",
      "Hub ground block (battery − + engine strap)",
    ],
    ground: "Engine-bay HUB block (gnd-eng) — battery − and engine strap land here; the other modules' trunks return to it.",
    parts: [
      "Bussmann RTMR ×3 (2 bussed: rtmr-const + rtmr-ign; 1 NON-bussed: rtmr-front, the owned unit that replaced the PDM 2026-07-27)",
      "Front-clip power centre — owned NON-bussed Bussmann RTMR 15305-4-0-4 (replaced the Littelfuse HWB18 PDM 2026-07-27; lives in the same LH front-fender cluster as the two bussed RTMRs). 10 fuse / 5 MICRO-280 relay ways — holds rly-low, rly-low-gate, rly-high, rly-fog, rly-horn (relays FULL since 2026-11-30); 5 fuse ways spare (f-front-2, -4, -8..-10; f-front-7 = horn coil 5 A since 2026-11-30). Rear face is a 5×10 grid = 50 cavities: 30 populated, 20 need a 12010300 cavity plug (10 spare-fuse cavities + 5 relay 87a + 5 open relay holes) — see the audit 2026-11-30.",
      "Front-RTMR population: MP-280 sealed terminals from existing stock (no new terminal order); Aptiv 12010300 cavity plugs for EVERY unused cavity (IP66 requirement); mount TERMINALS-DOWN (deep cover, no vent → condensation); #10-32 English mounting screws (NOT the metric M5 of the other two RTMRs) — see the rtmr-front-population BOM gap",
      "ISO-280 relays ×13 here: 5 (rly-low + rly-low-gate + rly-high + rly-fog + rly-horn) in the front RTMR — block FULL + 8 in the two Bussmanns (rtmr-ign: 4 relays + 1 FREE cavity after rly-fuel was deleted 2026-07-27; rtmr-const: 4 relays (turnL/turnR/starter/brake) + the NO-762-LED flasher in cavity 5 — block FULL). rly-low-gate and rly-brake were added 2026-11-30 (audit) and are NOT bought yet — see bomGaps relays-audit-2026-11-30. rly-horn moved INTO the non-bussed front RTMR 2026-07-29 (was an external base after M3) — the one-wire ground-type button needs low-side switching, which the bussed RTMRs can't do (pin 86 = ground bus) but the non-bussed front block can. The washer SPST is NOT in this module — it lives in the washer-adapter module since 2026-06-01 (flasher took the rtmr-const cavity 5 it once held).",
      "Bussmann NO-762-LED ISO-280 electronic flasher in rtmr-const cavity 5 (drop-in for an ISO-280 relay). Its 49 feed pin is NOT bussed to the constant stud — it takes an explicit jumper from f-con-2 @ 10 A (w-flasher-feed), which is the ONLY overcurrent protection on the entire turn/hazard load path. See the build step below.",
      "MINI/ATM fuses (assorted) + spares",
      "MIDI/MEGA holders ×3 for the bus feeds (constant 80 A, front-RTMR 40 A, alternator-charge 80 A)",
      "Terminals per wire end as counted on /shopping: Metri-Pack 280 + cable seals for the RTMR cavities, GT 280 / GT 150 for the BH1–BH4 and EM1 loom-side halves (female), rings for the studs; 16 mm² hub cable",
    ],
    steps: [
      "Mount the three RTMRs together in the LH front-fender cluster; set the hub ground block; bond battery − and the engine block to the hub.",
      "Run the 3 fused battery feeds: 80 A MIDI → rtmr-const input stud, 40 A MIDI → rtmr-front feed (NO stud on the non-bussed 15305-4-0-4 — land it on the jct-front-pwr distribution block, 5 legs out), 80 A MIDI on the alternator-B+ → battery + charging path. Three MIDI holders on a single bracket next to the battery + post.",
      "Wire the ignition-main relay so it feeds the ignition-bus stud (rtmr-ign input).",
      "Terminate the bus outputs and relay-coil triggers into the BH1/BH2/BH3/BH4/SW3 connector halves on the loom side. The front-RTMR beam outputs (rly-low.87 + rly-high.87) + fog output (rly-fog.87) feed across BH4 to the headlights + fog lamps. Each beam relay output feeds ONE fuse input (rly-low.87 → f-front-1, rly-high.87 → f-front-3; single fuse per beam since 2026-07-29, L→R piggyback at the lamp) — no Y-splices at the block.",
      "Plug in the 13 block-mounted relays (5 in the front RTMR: low/low-gate/high/fog/horn; 4 in the ignition RTMR; 4 in the constant RTMR: turnL/turnR/starter/brake — rly-low-gate + rly-brake not bought yet) plus the NO-762-LED flasher in rtmr-const cavity 5, and fit the MINI fuses to the ratings on the Fuses page. (rly-horn sits in the non-bussed front RTMR, wired low-side for the one-wire ground-type button — M3.)",
      "Wire the front RTMR's INTERNALS — it is a grid of terminals with NO bussing of any kind, so every one of these is a jumper you crimp: (a) the 40 A MIDI feed lands on the jct-front-pwr DISTRIBUTION BLOCK (from owned stock), which fans out FIVE legs — rly-low.30, rly-high.30, rly-fog.30, rly-horn.30 and the f-front-7 INPUT blade (the horn is low-side switched, so its coil needs constant +12V; since 2026-11-30 that feed goes through f-front-7 @ 5 A, and w-horn-coil-feed (0.5 mm²) runs f-front-7 → rly-horn.86 — the coil leg goes on to the dash button, so it must not sit on the 40 A MIDI); (b) four cavity-to-cavity jumpers from each relay's 87 output to its fuse's INPUT blade (rly-low→f-front-1, rly-high→f-front-3, rly-fog→f-front-5, rly-horn→f-front-6); (c) the LOW ignition gate (2026-11-30): f-ign-6 (5 A) → rly-low-gate.86 (w-hl-lo-gate-coil), rly-low-gate.85 → ground, the dash LOW trigger (w-hl-lo-trg) lands on rly-low-gate.30, and a jumper rly-low-gate.87 → rly-low.86 (w-hl-lo-gate-out). That is what makes low beams die with the key while high beam stays key-independent — and it keeps the ~10 A low-beam load off rly-ignmain. 2.5 mm² throughout (the heaviest an MP-280 cavity barrel accepts).",
      "DON'T SKIP: run the flasher feed jumper (w-flasher-feed) across the rtmr-const back panel — f-con-2's output cavity → cavity 5's 30-pin. Fit the 10 A blade in f-con-2. This one jumper is the ONLY fuse on the turn/hazard load path: flasher → both turn-relay commons → four indicators + two side repeaters, on 1 mm² wire out to the front clip and the boot. It is easy to leave out because the cavity looks like it should already be bussed to the constant stud (it isn't — same as every other cavity-30 pin in this block, which all take their own wire). Verify by pulling f-con-2 with the hazards on: every indicator must go dark. Added at the 2026-07-29 audit, which found this path unfused.",
      "ONE WIRE PER CAVITY — build the four splices behind the blocks (alfa-harness#22, 2026-12-01). A sealed MP-280 cavity takes one terminal with one wire, so each fan-out is a heat-shrink butt splice a few cm behind its block, with ONE wire into the cavity: (a) rtmr-ign f-ign-10 → POS.IGN → jct-pos-ign → POS.OUT.F (front, via d-park-ign-iso) + POS.REAR.L (rear, via d-park-ign-iso-rear); (b) flasher 49a (cavity 5, 87 pin) → TURN.FLASH → jct-turn-com → TURN.L.COM to rly-turnL.30 + TURN.R.COM to rly-turnR.30; (c) rly-turnL.87 → TURN.L.OUT → jct-turnL-out → TURN.L.OUT.F (bh4) + TURN.L.OUT.R (bh3) + TURN.TELL.L (via d-tell-L); (d) the same on the right with jct-turnR-out. Label each splice; seal it with adhesive heat-shrink before the loom is wrapped.",
      "rtmr-const back-panel jumpers added 2026-11-30 (audit): (a) f-con-8 (20 A) output cavity → rly-starter.30 (w-starter-30) — replaces the old UNFUSED wire from the battery post; (b) f-con-3 (10 A) output cavity → rly-brake.30 (w-brake-com); the brake switch now takes f-con-9 (5 A) and only drives rly-brake coil 85 (w-brake-trg), and the stop-lamp wire leaves from rly-brake.87.",
      "The single instrument PWM dimmer (instr-pwm) is a dashboard-side component — land the switch-cluster select lines + the dimmer output on the dash side.",
    ],
  },
  {
    id: "front-clip",
    name: "Front-clip module (front harness / front loom — lamps + horns only)",
    kind: "sub",
    parent: "main-loom",
    summary:
      "Everything ahead of the LH front-fender power-distribution cluster as one pull-out unit: the headlights, front fog lamps, front position lamps, front turn signals + side repeaters, and the horns. The beam + fog relays live in main-loom's front-clip power centre (the owned non-bussed RTMR that replaced the PDM 2026-07-27) — physically co-located with the other two RTMRs and the battery in the LH front-fender cluster, NOT at the headlight bracket. BH4 carries the front-RTMR beam outputs + fog output + turn-relay outputs + horn-relay output + position-feed forward to the front of the car.",
    componentIds: [
      "hl-L", "hl-R", "fog-l", "fog-r",
      // park-fl + park-fr moved BACK to front-clip 2026-05-31 (rev): the
      // parking-lamps module was over-engineered. The parking lamps share
      // bh4 with the rest of the front clip (no separate physical service
      // break) so splitting them into their own module was a model artifact
      // without physical justification. Now grouped with all other
      // front-of-car lights for one-stop visualization.
      "park-fl", "park-fr",
      "turn-fl", "turn-fr", "side-l", "side-r", "horn-hi", "horn-lo", "gnd-front",
    ],
    contains: [
      "Headlights L/R (H4 — low + high beam filaments)",
      "Front fog lamps L/R (R fed via jumper from L, same piggyback pattern as the parking lamps) — switched by the instrument-light switch's top detent via rly-fog",
      "Front parking / position lamps L/R (R fed via jumper from L per factory piggyback) — these are the third light category alongside low + high beams, on with the key as ignition running lights OR via the PARK detent on the headlight switch (key-off)",
      "Front turn signals L/R + side repeaters L/R",
      "Twin horns",
    ],
    interfaces: [
      "BH4 — the one signal+load plug carrying everything from the main-loom hub forward: beam outputs (rly-low.87 + rly-high.87) + fog output (rly-fog.87, RH jumpers off LH) + ONE front-position feed (the PARK override is merged in engine-side at jct-park-front — F5) + front turn outputs ×2 + horn output. The main-beam tell-tale does NOT cross here (re-routed dash-side 2026-06-01). The side repeaters jumper off the front indicators and the RH parking + fog lamps jumper off the LH — no separate BH4 pins (piggyback).",
      "Front-clip ground trunk → battery hub — a separate heavy cable (not through BH4)",
    ],
    ground: "Front-clip ground block (gnd-front) — all front lamps/horns land here; one thick trunk back to the hub.",
    parts: [
      "GT 280 12-way pair (BH4) — or a 24-way if consolidating",
      "Front-clip ground block (≥12 positions — 11 grounds + trunk) + 6 mm² trunk",
      "H4 headlight sockets, fog-lamp connectors, lamp connectors, horn spade terminals",
      "GT 280 terminals + seals for the BH4 device-side half (male), fastons for the lamps and horns — counts on /shopping",
    ],
    steps: [
      "Build the front-lamp bundle: BH4 outputs (beam LO, beam HI, fog feed, position feed, turn L/R, horn — 7 cavities) → headlight sockets (ONE low wire + ONE high wire to the LH lamp, each jumpered L→R with a piggyback spade at the H4 socket — changed 2026-07-29 from per-side feeds; this is the same pattern the fog and parking lamps already used and it took bh4 from 9 cavities to 7), fog lamps (jumper L→R at the lamp), parking lamps (jumper L→R at the lamp), front turn signals (with side repeaters jumpered off them), horns. NOTE: the side-repeater jumpers (w-side-L / w-side-R) are 1 mm² / tier M, not the 0.75 mm² their ~0.33 A draw would suggest — they sit downstream of f-con-2 @ 10 A and 0.75 mm² would be the one wire on the turn circuit below its own fuse (2026-07-29 audit).",
      "Land every front ground on the front-clip block — 11 lamp/horn grounds (headlights ×2, side markers ×2, park ×2, front turn ×2, fog ×2, hi horn) + the trunk = 12 ring terminations, so the block needs ≥12 positions. Park, front turn and fog got their own ground wires 2026-11-30 (audit S8) instead of relying on the painted housings. Only the low-tone horn still grounds via its bracket. Run the thick trunk back toward the hub.",
      "Terminate the BH4 connector half on the front-clip side. The heavy battery feed to the front RTMR stays in main-loom (the RTMR is in the LH front-fender cluster, not the front clip).",
      "Bench-test: with BH4 mated and main-loom live, confirm low/high/flash, fog, position, indicators + repeaters, and horns.",
    ],
  },
  {
    id: "dashboard",
    name: "Dashboard loom (main — everything behind the firewall)",
    kind: "main",
    summary:
      "MAIN loom — the cabin-side counterpart to the engine loom. Carries instruments, tell-tales, the column/dash switches, the ignition switch, the interior-light feed, the wiper motor, and every sub-harness that lives behind the firewall (gauge modules, switch cluster, fan adapter, washer adapter, dim adapter). Mates with the engine loom across the firewall via bh1 + bh2 (conceptually one connector, physically split for handling).",
    componentIds: [
      "ign-switch", "sw-headlight", "sw-flash", "sw-turn", "sw-hazard", "sw-horn",
      "sw-door-l", "sw-door-r",
      // sw-washer dropped 2026-05-31 (task #32) — replaced by the foot-pump
      // assembly in the washer-adapter module.
      // The 5 gauges + 3 mountedIn warning lamps moved to their own modules
      // 2026-05-31 (g-fuel, g-temp, g-tach with g-oil + wl-oil, g-speedo with
      // wl-charge + wl-heater-fan).
      // g-afr moved 2026-06-01 to its own g-afr-module (consistent with the
      // other per-gauge connector refactor).
      "wl-main", "wl-turn",  // standalone tell-tales on the dash (not inside any gauge housing)
      "int-light", "usb-charge", "stereo", "gnd-dash",
      // MOVED 2026-05-31 from main-loom — wiper motor sits on the cabin side
      // of the firewall, close to the dash loom.
      "wiper",
      // washer-pump-switch + washer-pump moved to the washer-adapter module
      // 2026-05-31 (task #32 complete) — they form a detachable foot-pump
      // assembly behind the wa 6-pin GT 150 connector.
      // fc moved to dashboard 2026-05-31 — the heater fan + adapter live on
      // the cabin side of the firewall (heater box is mounted to the
      // firewall from the inside), so fc mates with the dashboard loom.
      // Fan-power feed crosses bh2 to reach fc from rly-fan in the engine bay.
      "fc",
      // instr-pwm moved 2026-05-31 — the dim-adapter module was dropped;
      // the PWM dimmer is just a small dashboard component now. Task #38
      // closed the wire-level work: dl connector dropped, direct dash
      // wires from sw-instr to instr-pwm, ill daisy through every gauge.
      "instr-pwm",
      // The PWM has a single `on` input (from sw3.pin-2), fed direct off
      // sw-instr.dim — F1 2026-07-27 removed the sw3 diode-OR junction as
      // redundant (the cumulative switch keeps dim hot in both detents).
    ],
    contains: [
      "Ignition switch",
      "Headlight switch (period 4-pin: dash knob OFF/PARK/HEADLIGHTS + dash lever UP=dipped/DOWN=main)",
      "Column lever — turn signals (sw-turn) AND flash-to-pass (sw-flash) on the same physical lever, separate electrical contacts",
      "Hazard switch (in old cigar-lighter location), horn button",
      "(Washer push button DROPPED — the foot pump switch in the washer-adapter drives the pump; see washer-adapter)",
      "Gauges (fuel, temp, oil, speedo, tach) + tell-tales (oil, charge, main-beam, turn)",
      "Headlight switch is on the CONSTANT bus (period-correct) — HIGH beams + PARK override work key-off; LOW is gated downstream by rly-low-gate (coil from ign-bus f-ign-6) since 2026-11-30",
      "Position/tail lamps: auto-on with ignition via f-ign-10 (running lights) OR'd with the PARK detent override at the lamp node (key-off compliance for trafikkreglene § 17)",
      "USB-C fast-charge port + Bluetooth-amp stereo on one ignition-switched accessory feed",
      "Interior light feed",
    ],
    interfaces: [
      "BH1 — power & instruments (ignition + constant feeds, sender signals, dash power, dimmer output in, HL switch constant input, flash constant input)",
      "BH2 — lighting & signal triggers (beam/turn/horn low-current lines, flash output)",
      "Dash ground block → hub (the BH1 ground trunk)",
    ],
    ground: "Dash ground block (gnd-dash) — gauges/tell-tales/switches; one thick trunk to the hub through BH1.",
    parts: [
      "GT 280 12-way pairs ×2 each for BH1 + BH2 (4 plugs today) — or one 24-way per bulkhead",
      "5-pin GT 150 sealed kit pair (Aptiv 13519053 + 13519051) for the Veglia bi-metal fuel-gauge service-break — kits include their own terminals + seals; see ARCHITECTURE.md § Dash gauge architecture. Added 2026-05-31.",
      "Dash ground block + trunk",
      "187/250 spade terminals for gauges/switches",
      "Signal diodes ×6 (turn tell-tale OR-ing ×2, hazard isolation ×2, turn-stalk feed block d-turn-feed on w-sw-turn-feed + foot-pump wiper-trigger block d-foot-wiper on w-foot-wiper-trg — both added 2026-11-30 audit — 1N4007 or 1N4148) + 2 Schottky for park-light ign-feed OR-isolation (d-park-ign-iso front + rear, 1N5822 or SB540)",
      "Period-correct washer push button (low-current trigger; pump install deferred)",
    ],
    steps: [
      "BEFORE you wire the dash switch: verify the period 4-pin assembly geometry (knob notch count + lever direction + whether knob has a 'press in' flash) against the physical switch in your hand. See task #17 and PHYSICAL-TODO.md — the model commits to a specific interpretation that needs empirical confirmation, and the wrong interpretation means re-wiring the dash.",
      "Build the cluster harness on the bench: gauge feeds, sender signals, tell-tales (warning-lamp feed jumpers daisy-chain g-fuel.+ → wl-oil.+ → wl-charge.+ at the dash), illumination output from the dimmer.",
      "Wire the headlight switch as a 4-pin period dash assembly: terminal 30 = constant feed in (from f-con-5 via BH1), terminal 58 = PARK output (carries actual parking-lamp current ~2 A continuous when engaged), terminal 56b = LOW relay coil trigger (~0.15 A), terminal 56a = HIGH relay coil trigger. The PARK leg is the only one carrying real current; the beam legs carry coil current only.",
      "Feed the ignition switch (ign-switch.30) from the constant bus across BH1 — now FUSED via f-con-7 @ 5 A (design review H1, 2026-07-27), not tapped off the raw rtmr-const bus stud. The switch outputs only coil triggers (15 → ign-main coil, 50 → starter coil), so the feed carries ~0.3 A; the fuse protects the ~2 m cabin run against a chafe short.",
      "Wire the column lever as two separate electrical sub-switches sharing one physical body: sw-turn (turn signals to flasher → relay coils) and sw-flash (constant feed via f-con-5 → high-beam relay coil for flash-to-pass).",
      "Wire all OTHER switches as low-current only — they trigger relay coils / select lines, never carry loads (washer button → rly-washer in the engine bay, etc.).",
      "Land all dash grounds on the dash block; route its trunk to BH1.",
      "Terminate into the BH1 + BH2 connector halves; fit the isolation diodes on the signal side. The two Schottky park-iso diodes live engine-side (at the rtmr-ign output) so they don't take dash-side space.",
      "Bench-test against the dash plugs before refitting the dash. Step through the truth table: key off / on × dash off / park / low / high × flash off / on (24 states total, see harness.test.ts).",
    ],
  },
  {
    id: "rear-boot",
    name: "Rear / boot module",
    kind: "sub",
    parent: "main-loom",
    summary:
      "The tail of the car on one plug: rear tail/brake/turn lamps, plate lights, reverse lamp, the electric fuel pump and the tank sender.",
    componentIds: [
      "tail-rl", "tail-rr", "turn-rl", "turn-rr", "plate", "plate-r", "reverse",
      "fuel-pump", "snd-fuel", "gnd-rear",
    ],
    contains: [
      "Rear tail/brake lamps L/R + rear turn signals L/R",
      "Number-plate lights ×2",
      "Reverse lamp",
      "Electric fuel pump",
      "Fuel-tank sender",
    ],
    interfaces: [
      "BH3 — rear loom: ignition running-light tail (on with the key), brake (constant, key-off), rear turn L/R, reverse, fuel-pump feed, tank-sender BI-METAL LOOP (2 wires — out + back per the 2026-05-31 Veglia refactor)",
      "Rear ground trunk → battery hub — direct, NOT daisy-chained through the dash",
    ],
    ground: "Rear/boot ground block (gnd-rear) — all rear lamps + pump; one thick trunk straight to the hub.",
    parts: [
      "GT 280 12-way pair (BH3 — bumped from 8-way to 12-way 2026-05-31 to fit the second fuel-loop wire; 9/12 cavities used, 3 spare)",
      "Rear ground block + 6 mm² trunk (full-length run)",
      "Lamp connectors; fuel-pump service break SB-FUEL (2-way GT 280 sealed: pin 1 FUEL.FEED, pin 2 FUEL.GND — the only service break, #32)",
      "Tank sender: 2-wire bi-metal loop (in + out — case-grounded via tank flange) per Veglia architecture — see ARCHITECTURE.md § Dash gauge architecture",
      "Fastons / rings for the device ends; GT 280 terminals + seals for the BH3 device-side half (male) and the SB-FUEL break — counts on /shopping",
    ],
    steps: [
      "Build the rear bundle: tail/turn to each cluster, plate lights, reverse, fuel-pump feed (+ground) through the SB-FUEL break (loom half female, pump half male; pin 1 feed, pin 2 ground — about 150 mm from the pump), tank-sender bi-metal LOOP (out → sender → back, two wires through BH3). The brake feed (from rly-brake.87 since 2026-11-30 — the pressure switch only triggers the relay now) and the position feed each jumper L→R at the rear — one wire apiece through BH3.",
      "Land every rear ground on the boot block; run its thick trunk the length of the car to the hub.",
      "Terminate into the BH3 12-way connector half.",
      "Bench-test: position/brake/indicators per side, reverse, plate lights, pump runs on its feed. Fuel-gauge bench-test needs the tank float in known positions — verify needle deflection across the heater loop.",
    ],
  },
  {
    id: "engine-nord",
    name: "Engine module — OPTION A: original 1300 Nord (today's build)",
    kind: "sub",
    parent: "main-loom",
    summary:
      "Everything physically on the original Nord engine, behind the EM1 connector. Detaches with the engine as one assembly. Today's active configuration.",
    componentIds: [
      "coil", "dist", "alternator", "starter", "snd-temp", "snd-oil", "sw-oillight",
      // Audit 2026-11-30 (S7): the block itself, as the case-ground node.
      "engine-block",
    ],
    contains: [
      "Ignition coil (single, distributor-fed) + distributor with mechanical advance",
      "Generator-era alternator with built-in voltage regulator (B+, D+, ground)",
      "Starter motor with integral solenoid (B+ stud, DIN 50 trigger)",
      "Coolant-temperature sender (1-wire, screws into the head — case-grounded via block thread per 2026-05-31 refactor; no dedicated ground wire)",
      "Oil-pressure sender (1-wire, gauge feed — case-grounded via block thread)",
      "Oil-pressure switch (1-wire warning lamp, factory-original — case-grounded via block thread)",
      "Future O2 sensor location — currently capped at the connector",
      "NO inline service-break connectors at any engine sensor — the whole engine pigtail unplugs at em1 (refactor 2026-05-31).",
    ],
    interfaces: [
      "EM1 — single 12-way GT 280 connector to the chassis loom. 7 active pins after the 2026-05-31 temp-ground refactor: ignition +12V, ground, tach, temp signal, oil signal, oil warning, alt D+, starter solenoid trigger. EM1 pin 5 is now SPARE (was temp-sender ground).",
      "Direct stud-mount heavy cables (NOT via EM1): battery + → starter B+; alternator B+ → battery; alternator case → engine block ground bond",
    ],
    ground: "Local engine-block grounds (coil mount, sender threads, starter case) collect on the `engine-block` node; the braided strap w-eng-strap (block → gnd-eng) is the ONLY path back to the hub and carries the whole cranking return. The alternator case has its own wire (w-alt-gnd). Modelled 2026-11-30 (audit S7): a broken strap = relay clicks, no crank (scenario crank-engine-strap-broken-clicks-no-crank).",
    parts: [
      "Original Nord coil (+ amplifier if Bosch CDI; bare coil otherwise) + distributor with mechanical advance + plug leads (4 cylinders)",
      "Modern alternator (Bosch-pattern, 55-65 A) replacing the original generator",
      "Modern starter motor (Bosch-pattern, gear-reduction preferred for hot starting)",
      "Temperature sender (period thread, period curve to match the gauge)",
      "Oil-pressure sender (1-wire, modern add for the gauge)",
      "Oil-pressure switch (period, 1-wire, factory-style)",
      "12-way GT 280 male/female pair for EM1 (15326915 / 15326910; engine side male, chassis side female)",
      "~30 cm engine-side pigtails, 6 wires (ALT.D+, STRT.50, EM1.COIL, TEMP.S, OIL.S, OIL.SW — the count is in the wire schedule)",
    ],
    steps: [
      "Bench-build the engine-side pigtail bundle: 6 wires from the EM1 male connector half terminating at the coil + senders + alternator D+ + starter solenoid trigger. Wire gauges per the EM1 pin map (high for ignition + ground + starter; signal for the rest).",
      "Install the bundle on the engine with appropriate clipping/anti-vibration; route to where EM1 will mate on the firewall bracket.",
      "Land the 2 heavy cables (alt B+, starter B+) and the engine ground strap directly to their stud terminations — NOT through EM1.",
      "With engine in: mate EM1, bolt heavy cables, bolt ground strap. Bench-test: charge lamp on at key-on, engine cranks, tach reads, gauges respond.",
    ],
  },
  {
    id: "engine-155ts",
    name: "Engine module — OPTION B: 155 Twin Spark on carbs (future swap)",
    kind: "sub",
    parent: "main-loom",
    summary:
      "Documented-only — the future replacement engine and its Alfaholics 3D Mapped Ignition Kit (Emerald K6+). The kit ships with its own pre-fitted loom; for the BASE swap our chassis harness needs zero modification — plug the kit loom into the existing EM1 and bump f-ign-1's blade from 10 A to 20 A. The ONE exception is ECU radiator-fan control, and even that is engine-side: EM1 pin 10 carries the ECU's low-side rad-fan trigger, but per the 2026-07-27 decision the fan + its relay + its fused power feed are added ENGINE-SIDE at swap — NOT provisioned in the chassis (rly-fan is the cabin blower, not a rad fan). rtmr-front's spare cavities (1 relay + 4 fuse ways after the horn moved in) stay available as a mounting home for the relay IF wanted, but nothing is wired now — see ARCHITECTURE.md §4 H2/H3. See ARCHITECTURE.md for the full design.",
    componentIds: [
      "k6plus-ecu", "k6plus-amp-1", "k6plus-amp-2", "k6plus-coil-1", "k6plus-coil-2",
      "k6plus-cps", "k6plus-tps", "engine-block-155",
      "snd-temp-155", "snd-oil-155", "sw-oillight-155",
      "alternator-155", "starter-155",
    ],
    contains: [
      "Alfaholics 3D Mapped Ignition Kit (Emerald K6+ ECU + 2 coil packs + 2 ignition amplifiers + crank position sensor + throttle position sensor + pre-fitted universal kit loom + programming kit)",
      "Alfa Romeo 155 Twin Spark 2.0 engine block with carburetors (Webers or Dellortos)",
      "All sensors and coils live BEHIND EM1 — the chassis loom doesn't see them individually",
    ],
    interfaces: [
      "EM1 — same 12-way connector used by engine-nord; the kit loom terminates in the mating half. 7 pins active at swap (same purposes as engine-nord after the 2026-05-31 temp-ground refactor); EM1 pin 5 is SPARE (was temp-sender ground; K6+ ECU's CTS-gnd is bonded internally to its main ground at em1 pin 2). Pin 10 optionally carries the ECU's LOW-SIDE rad-fan trigger to a chassis-side interposing relay (NOT rly-fan — see ARCHITECTURE.md §4 H2); pin 11 CTS pass-through; pin 12 spare.",
      "Same 2 direct stud-mount heavy cables (alt B+, starter B+) — unchanged from engine-nord. Same engine-block ground strap.",
      "f-ign-1 blade bumped from 10 A → 20 A in the rtmr-ign block (same slot, blade swap only).",
    ],
    ground: "ECU CLEAN GROUND returned through EM1 pin 2 to gnd-eng. The ignition amps + coil packs ground LOCALLY to the engine block (already bonded to gnd-eng via the strap) — NOT through pin 2 — so the spiky coil-primary di/dt stays off the ECU's logic/sensor reference (design review H5; Emerald 3D-ignition best practice). See ARCHITECTURE.md §4.",
    parts: [
      "Alfaholics 3D Mapped Ignition Kit — Twin Spark variant (single SKU includes everything engine-side)",
      "12-way GT 280 female half (mates with engine-nord's male half; carry-over from chassis loom)",
      "20 A MINI blade fuse to replace the 10 A in f-ign-1 at swap day",
      "PENDING VERIFICATION (see PHYSICAL-TODO.md task #17 + the K6+ section): confirm the kit's ECU is actually an Emerald K6+, confirm the amplifier + coil pack part numbers, confirm the 155 TS sensor connector compatibility with our EM1 pinout (may need adapter pigtails inside the kit loom).",
    ],
    steps: [
      "BEFORE physical swap: read ARCHITECTURE.md sections 6-10 to understand the swap-day sequence and pending verifications.",
      "Pre-install the Alfaholics kit on the 155 TS engine on the bench: ECU mounted, kit loom routed, coil packs + amps installed, CPS + TPS fitted, plug leads to 8 plugs. Verify the kit loom terminates at the EM1 mating connector with the correct pinout.",
      "Pull the old Nord engine: unplug EM1, unbolt the 2 heavy cables, unbolt the engine ground strap, hoist out.",
      "Drop in the 155 TS with kit fitted: lower, mount, plug EM1, bolt 2 heavy cables, bolt ground strap.",
      "Swap f-ign-1's blade fuse: 10 A → 20 A in the rtmr-ign block (same slot).",
      "OPTIONAL: if using ECU radiator-fan control, wire EM1 pin 10 to coil 85 of a DEDICATED interposing rad-fan relay mounted outside the RTMRs (86 ← ign +12V; the ECU pulls pin 10 to ground to switch on). That relay + a fused rad-fan feed + a manual override must be added to the chassis first — do NOT jumper to rly-fan.86 (that terminal is hardwired to the grounded relay-bus and rly-fan is the cabin blower, not a rad fan). See ARCHITECTURE.md §4 H2/H3.",
      "Power on: ECU LED boots, tach reads on cranking, spark on all 8 plugs, engine starts on the Alfaholics base map.",
      "Document the swap in the car's service log (manufacturer + map ID per veteran-vehicle compliance — see compliance notes).",
    ],
  },
  {
    id: "fan-adapter",
    name: "Fan adapter module (3-wire heater fan)",
    kind: "sub",
    parent: "dashboard",
    summary:
      "Detachable sub-harness behind the fc 3-pin connector that adapts the chassis loom's universal 3-pin (12V / GND / HIGH-sig) to whichever fan is fitted. Today: 3-wire fan (GND + HIGH winding + LOW winding) with a single SPDT relay doing speed select (LOW = the SPDT's default position, absence of the HIGH signal — so no LOW-signal pin is needed). Swap-in compatible with a 2-wire fan (use pins 1+2 only, cap pin 3). Reduced from 4-pin 2026-06-01; def/BOM reconciled to 3-way 2026-07-27 (F3).",
    componentIds: ["heater-fan", "rly-fa", "jct-fa-gnd"],
    contains: [
      "3-wire 2-speed heater blower motor (GND + HIGH winding ~15 A + LOW winding ~10 A)",
      "Single SPDT speed-select relay (rly-fa) — NC defaults to LOW winding, NO routes to HIGH winding when fc pin 3 (HIGH signal) is hot",
      "fc female half + adapter-side pigtails (~150 mm)",
      "Small sealed box / heat-shrink bundle clipped near the heater housing",
    ],
    interfaces: [
      "fc — 4-way GT 280 to the chassis loom (pin 4 plugged). Pin 1 = gated 12V (high current), pin 2 = ground (motor return + coil ground), pin 3 = HIGH signal (drives SPDT coil). LOW is the SPDT's default (absence of pin-3 HIGH) — no LOW-signal pin.",
      "GATE-RELAY PLACEMENT (design review M9, CONSIDERED + DEFERRED): the heater-fan makes a firewall round-trip today — the trigger goes dash→bh2→rly-fan (gate relay in rtmr-ign, engine bay) and the gated power returns engine-bay→bh1→fc (dash). Moving the gate relay (rly-fan) INTO this adapter would collapse that round-trip and free one bh2 cavity + one rtmr-ign relay cavity — BUT it would require a constant-hot fused ~20 A feed run into the cabin loom to the adapter, which is the worse tradeoff (a heavy always-live cabin wire vs a firewall round-trip of thinner wires). Kept in the engine bay.",
    ],
    ground: "All adapter ground returns (motor + SPDT coil) tie at the jct-fa-gnd splice inside the adapter, then ONE wire to fc pin 2, going back through one heavy ground wire to gnd-eng in the main loom.",
    parts: [
      "Song Chuan 301-1C-S-R1 SPDT relay (same as the rest of the harness; spare from prior orders) + 5-pin ISO-280 relay socket with crimp pins",
      "fc connector — 4-way GT 280 sealed pair: 829-15326633 (male, BLK) + 829-13521459 (female, MULTI); dry-fit before crimping (PHYSICAL-TODO). GT 280 14-12 AWG terminals + seals for the ~15 A pin 1; a 15305170 cavity plug in pin 4 on both halves",
      "~150 mm of HIGH-gauge wire (motor leads + relay common) and signal-gauge wire (coil trigger + ground)",
      "Small sealed enclosure or large heat-shrink bundle for weatherproofing near the heater box",
    ],
    steps: [
      "Bench-build the adapter on a small board or in a sealed box: mount the SPDT in its socket, run pigtails to the fc female half on one side and to the fan motor's HIGH / LOW / GND leads on the other.",
      "Wire SPDT pin 30 ← fc pin 1; pin 86 ← fc pin 3; pin 85 → jct-fa-gnd (FA.COIL.GND); pin 87 → fan HIGH; pin 87a → fan LOW; fan GND → jct-fa-gnd (FAN.GND.M). Splice the two grounds at jct-fa-gnd and run ONE wire (FA.GND) to fc pin 2 — the sealed cavity takes one wire (alfa-harness#22).",
      "Install: clip the adapter near the heater housing so it's accessible without removing the heater. Connect fc and route the pigtails to the fan body.",
      "Bench-test: with 12V on fc pin 1, GND on pin 2, signal on pin 3 should pull the SPDT and route 12V to the HIGH wire; signal removed reverts to LOW. Both windings cold when fc pin 1 is dead (OFF).",
      "FOR A 2-WIRE FAN SWAP: build a simpler variant skipping the SPDT — connect fc pin 1 directly to the fan's +12V wire and fc pin 2 to the fan's ground wire. Pin 3 stays capped on the adapter side. Dash switch LOW and HIGH both run the fan at full single speed.",
    ],
  },
  // dim-adapter module DROPPED 2026-05-31 (rev): the PWM module (instr-pwm)
  // is now a plain dashboard component. Its dl service-break connector +
  // internal wiring are tracked in task #35 for follow-up simplification
  // (probably drop dl entirely, run direct wires from sw-instr to
  // instr-pwm, model the gauge ill daisy chain explicitly). Skipping
  // those wire-level changes for now per "deal with how the module works
  // later" — this commit just removes the module-level abstraction.
  {
    id: "switch-cluster",
    name: "3-way switch cluster (mates with dashboard loom)",
    kind: "sub",
    parent: "dashboard",
    summary:
      "The three vintage 3-way switches (wipers / instrument-lights / heater-fan) as a small detachable cluster on the dashboard. sw3 connector mates with the dashboard loom; signals continue across bh1/bh2 to reach main-loom relays.",
    componentIds: ["sw-wiper", "sw-instr", "sw-heaterfan", "sw3"],
    contains: ["Wiper switch", "Instrument-light switch", "Heater-fan switch"],
    interfaces: [
      "SW3 — one 10-way GT 150 connector: pin-1 +12V in, pin-2 Inst ON (direct from sw-instr.dim), pin-3 Fog trigger (sw-instr top detent → rly-fog coil), pin-4 Wiper LOW, pin-5 Wiper HIGH, pin-6 Heater fan gate (direct from sw-heaterfan.low), pin-7 Heater HIGH-only, pin-8 +12V out to sw-turn (through d-turn-feed in the dashboard loom — blocks hazard back-feed into the rail), pin-9 RISCALD (dash-only), pin-10 foot-pump → wiper-LOW merge (in; through d-foot-wiper in the dashboard loom — stops the wipers energising the washer relay)",
      "The three switches are Lucas 31788 (57SA) cumulative Off/On-A/On-A+B toggles — verified terminal map (bench 2026-06-21): in=terminal 1 (feed; jumper the rail off 7), low/dim=terminal 3/4, high/bright=terminal 8, 5/6 changeover leg unused. See PHYSICAL-TODO.md § Switch wiring.",
      "No ground (the switches are pass-through; not illuminated)",
    ],
    ground: "None — the switches only pass the +supply to relay coils / PWM select lines, which ground themselves.",
    parts: [
      "SW3 connector — 10-way GT 150 sealed pair (candidates 15326847 male / 15326842 female from Waytek — verify the mate before ordering). All 10 cavities active (pin-9 RISCALD + pin-10 foot-pump merge were added in the 2026-06-01 OR-inside-cluster refactor). Matches the sw3 component + parts.ts sw3-cluster (both 10-way).",
      "Cluster-internal jumper leads for the +12V rail (sw-wiper.in → sw-instr.in → sw-heaterfan.in) + the direct first-detent output jumpers (sw-instr.dim → sw3.pin-2; sw-heaterfan.low → sw3.pin-6 gate + pin-9 RISCALD)",
      "NO diodes / OR-junctions in the cluster (F1 2026-07-27): the diode-OR that combined each cumulative switch's two detents was removed as redundant — the first-detent contact is hot in both non-off positions and already IS the OR'd signal",
      "250-series (6.3 mm) faston receptacles for the Lucas 31788 switch tags (Mouser 571-170187-2, rated 22–18 AWG; 0.75 mm²/18 AWG wire sits at the top of the range; 50 owned). NOT 187/4.8 mm — the 31788 has 6.3 mm blades.",
    ],
    steps: [
      "Switches are Lucas 31788 (57SA) cumulative 3-position toggles. Verified terminal map (bench 2026-06-21, see PHYSICAL-TODO.md): terminal 1 = feed in, 7 = feed piggyback, 3/4 = first output (low/dim — stays live in the second detent), 8 = second output (high/bright — second detent only), 5/6 = changeover partner, unused.",
      "Wire each switch the same: in→1, low/dim→3/4, high/bright→8, using 0.75 mm²/18 AWG signal wire into 250-series (6.3 mm) faston receptacles.",
      "Bring one fused signal+ feed into the cluster on sw-wiper terminal 1; jumper the +12 rail across all three switch commons via the terminal-7 piggybacks (sw-wiper.7 → sw-instr.1 → sw-heaterfan.1).",
      "Run the outputs out: wiper LOW(3/4)/HIGH(8); instr ON(3/4)/fog(8) — the first detent (3/4) is the instrument-ON signal to sw3.pin-2, the top detent (8) drives the fog relay; fan gate(3/4)/HIGH(8) — the first detent (3/4) gates the fan to sw3.pin-6 AND feeds RISCALD to sw3.pin-9 (two wires off the one spade), the top detent (8) selects fan HIGH. NO diodes/junctions — F1 2026-07-27 removed them as redundant.",
      "Terminate the loom-side wires into the 10-way SW3 connector half — no ground pin (the switches aren't illuminated; the 5/6 changeover leg is left unused).",
      "Bench-test: each switch position pulls the right select line / coil; nothing carries load current. For sw-instr + sw-heaterfan the cumulative first-detent contact IS the OR'd 'on in either detent' signal (no diode needed). For sw-wiper, the cumulative action needs the rly-whigh speed-select cascade (PHYSICAL-TODO.md § Wiper exclusivity) to stay exclusive at High — not yet wired into the model.",
    ],
  },
  // -------------------------------------------------------------------------
  // Per-gauge modules — each Veglia gauge is its own detachable unit with its
  // own service-break connector. Added 2026-05-31 alongside the wl-brake drop
  // + mountedIn refactor. Each module's componentIds includes the gauge plus
  // any tell-tales that physically live inside that gauge housing.
  // -------------------------------------------------------------------------
  {
    id: "g-fuel-module",
    name: "Fuel gauge (Veglia bi-metal)",
    kind: "sub",
    parent: "dashboard",
    summary:
      "The Veglia fuel gauge housing as a detachable unit. Holds g-fuel (bi-metal heater mechanism) + wl-fuel (low-fuel warning lamp, mountedIn g-fuel). Service-break via g-fuel-c (8-pin GT 150) at the back of the housing — same loop-through pattern as g-tach-c and g-speedo-c. Factory architecture per ARCHITECTURE.md § Dash gauge architecture.",
    componentIds: ["g-fuel", "wl-fuel", "g-fuel-c"],
    contains: [
      "Veglia bi-metal fuel gauge mechanism (heater coil + needle)",
      "Low-fuel warning lamp (wl-fuel) — fed by the housing +12V spade, grounded by snd-fuel.lo float-switch when fuel low",
    ],
    interfaces: [
      "g-fuel-c — 8-pin GT 150 sealed pair, all cavities active",
      "Sender side: 3 wires to snd-fuel across bh1 + bh3 (heater-loop OUT, heater-loop BACK, low-fuel signal)",
      "Cluster daisy: pins 3+4 in, pins 7+8 out (ill + +12V pass through to g-temp)",
    ],
    ground: "Case ground via dash mounting (gnd-dash) — g-fuel-c.pin-1",
    parts: [
      "Aptiv 8-way GT 150 sealed pair: 829-15326840 male + 829-15326835 female, TPA 829-15418415 (parts.ts per-gauge-connectors)",
      "8× GT 150 terminals + seals (signal-gauge, 22-20 AWG)",
    ],
    steps: [
      "Bench-build the gauge pigtail: 8 wires from g-fuel-c to the gauge sub-components — pin-1 to g-fuel.g (housing ground), pin-2 to wl-fuel.s (low-fuel signal), pin-3 to g-fuel.ill (ill in), pin-4 to wl-fuel.+ (shared +12V spade), pin-5 to g-fuel.out (heater OUT), pin-6 to g-fuel.back (heater BACK), pin-7 to wl-fuel.+ (same spade as pin-4 — vintage spade holds 2 wires), pin-8 to g-fuel.ill (same spade as pin-3).",
      "Plug into the dashboard loom: pin-3 mates with the ill daisy from g-speedo-c.pin-6, pin-4 with the +12V daisy from g-speedo-c.pin-7, pin-7 + pin-8 continue the daisies out to g-temp.",
      "Sender side wires (pins 5/6/2) route through bh1 + bh3 to snd-fuel.in / snd-fuel.out / snd-fuel.lo.",
      "Bench-test: vary the tank-float resistance — gauge needle should deflect smoothly. Pull the low-fuel float switch to ground — wl-fuel should light.",
    ],
  },
  {
    id: "g-temp-module",
    name: "Temp gauge (Veglia)",
    kind: "sub",
    parent: "dashboard",
    summary:
      "The Veglia coolant-temp gauge housing. Service-break via g-temp-c (6-pin GT 150). Simple resistance-sense (vs the fuel gauge's bi-metal heater loop) — sender resistance varies with temperature, gauge reads it. Same loop-through pattern as the other gauge connectors.",
    componentIds: ["g-temp", "g-temp-c"],
    contains: ["Veglia coolant-temp gauge mechanism"],
    interfaces: [
      "g-temp-c — 6-pin GT 150 sealed pair (15397579 male / 15397577 female)",
      "Sender side: 1 wire to em1.pin-4 across bh1 (snd-temp is case-grounded on the engine block — no return wire)",
      "Cluster daisy: pins 2+3 in, pins 5+6 out (ill + +12V pass through to g-afr)",
    ],
    ground: "Case ground via dash mounting (gnd-dash) — g-temp-c.pin-1",
    parts: [
      "Aptiv 6-way GT 150 sealed pair: 829-15397579 male + 829-15397577 female, TPA 829-15317363",
      "6× GT 150 terminals + seals (signal-gauge, 22-20 AWG)",
    ],
    steps: [
      "Bench-build the gauge pigtail: 6 wires from g-temp-c to g-temp — pin-1 to g-temp.g, pin-2 to g-temp.ill (in leg), pin-3 to g-temp.+ (shared +12V spade), pin-4 to g-temp.s, pin-5 to g-temp.ill (same spade as pin-2 — vintage spade), pin-6 to g-temp.+ (same spade as pin-3).",
      "Plug into the dashboard loom: pin-2 mates with the ill daisy from g-fuel-c.pin-8, pin-3 with the +12V daisy from g-fuel-c.pin-7, pin-5 + pin-6 continue the daisies out to g-afr.",
      "Sender side: pin-4 routes through bh1 to em1.pin-4 → snd-temp on the engine block.",
      "Bench-test: vary the sender resistance — gauge needle should deflect smoothly.",
    ],
  },
  {
    id: "g-afr-module",
    name: "AFR gauge (modern wideband, future install)",
    kind: "sub",
    parent: "dashboard",
    summary:
      "Modern aftermarket AFR (air/fuel ratio) gauge as a detachable unit. Service-break via g-afr-c (4-pin GT 150). End of the cluster ill + +12V daisy. O2 signal sourced from a narrow-band exhaust sensor via em1.pin-12 (the engine boundary). Marked future — gauge isn't installed yet, but the harness is provisioned.",
    componentIds: ["g-afr", "g-afr-c"],
    contains: ["Modern aftermarket AFR gauge (future install)"],
    interfaces: [
      "g-afr-c — 4-pin GT 150 sealed pair (15487755 male / 15487756 female)",
      "Sender side: 1 wire to em1.pin-12 across bh1 (o2-sensor is case-grounded via exhaust manifold)",
      "Cluster daisy: pins 2+3 receive ill + +12V from g-temp-c.pin-5 + .pin-6 — terminus of both daisies",
    ],
    ground: "Case ground via dash mounting (gnd-dash) — g-afr-c.pin-1",
    parts: [
      "Aptiv 4-way GT 150 sealed pair: 829-15487755 male + 829-15487756 female (female on backorder at Mouser until 2027-01 — check Waytek), TPA 829-15418546",
      "4× GT 150 terminals + seals (signal-gauge, 22-20 AWG)",
      "AFR gauge itself (deferred install — pick a brand later)",
    ],
    steps: [
      "Bench-build the gauge pigtail: 4 wires from g-afr-c to g-afr — pin-1 to g-afr.g, pin-2 to g-afr.ill, pin-3 to g-afr.+, pin-4 to g-afr.sig.",
      "Plug into the dashboard loom: pin-2 mates with the ill daisy from g-temp-c.pin-5, pin-3 with the +12V daisy from g-temp-c.pin-6.",
      "Sender side: pin-4 routes through bh1 to em1.pin-12 → o2-sensor in the exhaust.",
      "Bench-test deferred until the gauge + sensor are sourced.",
    ],
  },
  {
    id: "g-tach-module",
    name: "Tach gauge (Veglia multi-function: tach + oil pressure + oil warning)",
    kind: "sub",
    parent: "dashboard",
    summary:
      "The Veglia tachometer is a multi-function gauge housing: tach mechanism + oil-pressure gauge (g-oil) + low-oil-pressure tell-tale (wl-oil). All three live inside the same bezel — g-oil and wl-oil are modelled as separate components but mountedIn: 'g-tach'. Service-break via g-tach-c (7-pin active + 1 spare GT 150) at the back of the housing — pins per the user spec 2026-06-01.",
    componentIds: ["g-tach", "g-oil", "wl-oil", "g-tach-c"],
    contains: [
      "Veglia tachometer mechanism (cable-driven from camshaft — no electrical tach signal)",
      "Oil pressure gauge (g-oil) — fed from sender on engine block via EM1 pin 6",
      "OLIO low-oil-pressure warning lamp (wl-oil) — fed from oil pressure switch via EM1 pin 7",
    ],
    interfaces: [
      "8-way GT 150 sealed pair (g-tach-c, 7 active + 1 spare; 15326840 / 15326835). This gauge went GT 150 in the task #39 per-gauge refactor (2026-06-01) — the old 6-way GT 280 pair (15326640/13521467) from order 280336112 is now a SPARE, not this connector.",
      "7 active cavities: pin 1 = ground (case bond), pin 2 = ill in (from prev gauge daisy), pin 3 = oil-pressure signal (snd-oil), pin 4 = +12V in (daisy), pin 5 = low-oil-pressure ground (sw-oillight), pin 6 = ill out (daisy → speedo), pin 7 = +12V out (daisy → speedo). Pins 4/6 + 2/7 are the loop-through in/out legs — the daisies pass through the housing so each cavity stays single-wire; the 2-wire piggyback happens INSIDE the housing at the shared spades.",
      "INSTRUMENT VOLTAGE STABILISER (design review M7): the +12V gauge-feed daisy (w-wl-i ← f-ign-2) enters the cluster here at pin 1 (+I) and feeds the BI-METAL fuel + temp gauges raw ~13.8–14.4 V charging voltage. Bi-metal (thermal) gauges are supply-proportional and over-read ~15–20% without a working ~10 V stabiliser (IVR). The model ASSUMES the Veglia gauges self-regulate (or the original in-gauge stabiliser works) — BENCH-VERIFY before freezing the dash loom (PHYSICAL-TODO); if absent, add a modern 10 V solid-state IVR at this daisy entry.",
    ],
    ground: "Case ground via dash mounting (gnd-dash)",
    parts: [
      "g-tach-c — 8-way GT 150 sealed pair (7 active + 1 spare; 15326840 male / 15326835 female). NOT the 6-way GT 280 pair (that's now a spare — see the interfaces note).",
      "GT 150 8-way TPA 829-15418415",
    ],
    steps: [
      "Bench-build the gauge pigtail: 7 wires from the GT 150 connector to the gauge terminals (gauge supports oil pressure + warning lamp).",
      "Cable from camshaft drives the tach mechanically (separate, not part of harness).",
      "Plug in and bench-test against varying oil pressure (gauge needle) and a grounded oil-warning input (lamp lights).",
    ],
  },
  {
    id: "g-speedo-module",
    kind: "sub",
    parent: "dashboard",
    name: "Speedo gauge (Veglia multi-function: speedo + GENERAT + RISCALD)",
    summary:
      "The Veglia speedometer is a multi-function gauge housing: speedo + odometer mechanism + GENERAT (alternator charge warning) + RISCALD (heater-fan-on indicator). wl-charge and wl-heater-fan are modelled as separate components but mountedIn: 'g-speedo'. Service-break via g-speedo-c (7-pin active + 1 spare GT 150) at the back of the housing — same loop-through pattern as g-tach-c.",
    componentIds: ["g-speedo", "wl-charge", "wl-heater-fan", "g-speedo-c"],
    contains: [
      "Veglia speedometer + odometer mechanism (cable-driven from gearbox — no electrical speedo signal)",
      "GENERAT alternator charge warning (wl-charge) — fed from alternator D+ via EM1 pin 8",
      "RISCALD heater-fan-on tell-tale (wl-heater-fan) — fed dash-only from sw3.pin-9, which taps sw-heaterfan.low (the cumulative switch's first-detent contact, hot at LOW or HIGH), so the lamp lights whenever the fan is on",
    ],
    interfaces: [
      "8-way GT 150 sealed pair (g-speedo-c, 7 active + 1 spare; 15326840 / 15326835). GT 150 since the task #39 per-gauge refactor — the old 6-way GT 280 pair (15326640/13521467) from order 280336112 is now a SPARE, not this connector.",
      "7 active cavities: pin 1 = ground (case bond → gnd-dash), pin 2 = ill in (from g-tach-c.pin-6), pin 3 = RISCALD signal (heater-fan tell-tale, from sw3.pin-9 dash-only), pin 4 = GENERAT signal (alternator D+ via em1.pin-8), pin 5 = +12V in (from g-tach-c.pin-7), pin 6 = ill out (daisy → g-fuel), pin 7 = +12V out (daisy → g-fuel). Pins are loop-through for the ill + +12V daisies (single-wire cavities; 2-wire piggyback inside the housing).",
    ],
    ground: "Case ground via dash mounting (gnd-dash)",
    parts: [
      "g-speedo-c — 8-way GT 150 sealed pair (7 active + 1 spare; 15326840 male / 15326835 female). NOT the 6-way GT 280 pair (now a spare).",
      "GT 150 8-way TPA 829-15418415",
    ],
    steps: [
      "Bench-build the gauge pigtail: 7 wires from the 8-way GT 150 connector g-speedo-c (pin 8 plugged).",
      "Cable from gearbox drives the speedo mechanically.",
      "Plug in and bench-test: alternator D+ floats with key off (lamp dark when self-excited), goes to ground at key-on pre-running (lamp lit), goes to +12V when alternator charges (lamp dark). RISCALD lights when heater-fan switch is at LOW or HIGH.",
    ],
  },
  // parking-lamps module DROPPED 2026-05-31 (rev): the parking lamps share
  // bh4 with the rest of the front clip (no separate service-break
  // connector), so splitting them into their own module was a model artifact
  // without physical justification. park-fl + park-fr now live in
  // front-clip alongside hl-L/R + turn-fl/fr + side-l/r + horns.
  {
    id: "washer-adapter",
    name: "Washer-adapter module (mechanical foot pump + electric pump in parallel)",
    kind: "sub",
    parent: "dashboard",
    summary:
      "Self-contained washer module that unplugs from the chassis loom behind a 4-pin GT 150 connector (wa: 3 active + 1 spare). Simplified 2026-06-01 from the 6-pin DPST wiper-interlock architecture. Foot pump becomes a pure momentary switch; the relay + electric pump are inside the module; only +12V, ground, and an OPTIONAL foot-pump trigger cross the boundary. No more hard wiper coupling — sw-wiper alone runs the wipers (the optional pin-3 trigger can still kick a single wiper cycle if wired).",
    componentIds: ["washer-pump-switch", "washer-pump", "rly-washer", "wa", "jct-wa-feed"],
    contains: [
      "Mechanical foot pump with built-in 2-terminal momentary switch (washer-pump-switch — in/out)",
      "Washer-pump relay (rly-washer — mounted inside the module bracket near the foot pump)",
      "Electric washer pump (washer-pump — deferred install, in parallel with the mechanical pump)",
      "Local dash-ground stud bond and the wa 4-pin connector",
    ],
    interfaces: [
      "wa — 4-pin GT 150 sealed connector pair (3 active + 1 spare)",
      "pin-1: +12V in (ign-fused via f-ign-4, capable of driving ~5 A peak)",
      "pin-2: ground return to gnd-dash",
      "pin-3 (OPTIONAL): foot-pump trigger OUT — hot when the foot pump is pressed. Connect to sw3.pin-10 if you want the foot pump to also kick the wiper-LOW relay (one-cycle behavior via the motor's self-park). That link MUST carry d-foot-wiper (anode at wa.pin-3): without it, wipers Low/High back-feed pin-3 and run the washer pump (audit 2026-11-30). Cap with a sealing plug if you don't.",
      "pin-4: spare cavity (4-way is the smallest standard GT 150 size that fits 3 active pins; 3-way doesn't exist)",
    ],
    ground: "gnd-dash (the foot pump, relay, and electric pump all ground locally via wa.pin-2; no separate engine-bay ground needed)",
    parts: [
      "4-way GT 150 sealed housing pair (Aptiv 15487755 male / 15487756 female — verified 2026-06-02; 4-way is the smallest standard GT 150 that fits the 3 active pins)",
      "Aptiv 15418546 4-way GT 150 TPA × 2 (one per housing half)",
      "Aptiv 15305171 GT 150 cavity sealing plug × 1 (caps the spare pin-4)",
      "Mechanical foot-pump assembly (period-correct Veglia/Bosch — separate sourcing)",
      "12 V SPST relay (rly-washer — the period-replacement pump relay; mounts on a small bracket inside the module)",
      "12 V electric washer pump (deferred — universal small in-line motor, ~5 A inrush)",
    ],
    steps: [
      "Mount the foot pump pedal under the dash near the brake pedal (factory location). Bracket the rly-washer + electric pump immediately adjacent — keep tubing short between pumps so they share fluid lines.",
      "Bench-build the module internals:",
      "  - wa.pin-1 → ONE wire (WA.INT.FEED) → jct-wa-feed splice → 2 short jumpers (one to washer-pump-switch.in, one to rly-washer.30). The sealed cavity takes one wire (alfa-harness#22).",
      "  - washer-pump-switch.out → rly-washer.86 (coil trigger, hot side — matches wires.ts WA.INT.SW.OUT)",
      "  - rly-washer.85 → wa.pin-2 (coil ground reference — WA.INT.RLY.85). Was written 85/86 the other way round until 2026-12-01 (audit N5, #25).",
      "  - rly-washer.87 → washer-pump.+ (pump motor supply)",
      "  - washer-pump.- → wa.pin-2 (pump ground)",
      "Plug the 4-pin wa half into the chassis-loom side (rtmr-ign.f-ign-4 → wa.pin-1 — own fuse since design review M2, decoupled from the wiper fuse f-ign-5; wa.pin-2 → gnd-dash; wa.pin-3 → sw3.pin-10 only if the optional foot-pump→wiper kick is wanted, else cap; wa.pin-4 spare, plugged).",
      "Bench-test BEFORE running fluid: key on, press foot pedal → relay clicks + electric pump whirrs. Release → both immediately stop. Verify NO wiper activity — the wiper interlock is gone (sw-wiper alone controls wipers).",
    ],
  },
];

// ---------------------------------------------------------------------------
// REVISION RULE (enforced in part by harness.test.ts):
// Whenever the harness model changes, the build sheet of the AFFECTED MODULE(S)
// must be revised — not the whole set. Use the helpers below to resolve which
// module(s) a changed component or wire touches, and update only those.
//
//   • Every model node belongs to exactly one module (the test fails if a new
//     component is added without assigning it here — that failure IS the
//     reminder to write/revise that module's sheet).
//   • A wire change → look up both endpoints' modules; if it crosses a bulkhead
//     it touches two module sheets (e.g. a BH4 wire = main-loom + front-clip).
// ---------------------------------------------------------------------------

/** The bulkhead/cluster connector(s) each module plugs through — its boundary
 *  in a per-module diagram (wires to other modules terminate here). */
export const moduleConnectors: Record<string, string[]> = {
  "main-loom": ["bh1", "bh2", "bh3", "bh4", "em1"],
  "front-clip": ["bh4"],
  // sw3 + fc moved to dashboard ownership 2026-05-31: the 3-way switch
  // cluster sits ON the dashboard, and the heater-fan / fan-adapter sits
  // on the cabin side of the firewall (heater box is mounted to the
  // firewall from the inside). Both connectors mate with the dash loom;
  // any cross-firewall traffic (e.g. fan-power feed from rly-fan in the
  // engine bay) rides bh1/bh2 between the engine loom and the dash loom.
  dashboard: ["bh1", "bh2", "sw3", "fc"],
  "rear-boot": ["bh3"],
  "switch-cluster": ["sw3"],
  "engine-nord": ["em1"],
  "engine-155ts": ["em1"],
  "fan-adapter": ["fc"],
  // dim-adapter module dropped 2026-05-31 (rev) — dl now lives as a generic
  // service-break inside dashboard (instr-pwm is a regular dashboard
  // component). Wire-level re-architecture queued in task #38.
  // Gauge modules have no logical bulkheads (their own connectors aren't
  // tracked in logicalBulkheads — they're per-gauge service-breaks listed
  // in parts.ts). parking-lamps was merged back into front-clip on
  // 2026-05-31 (rev) — see front-clip componentIds.
  "washer-adapter": ["wa"], // wa is now a true Component with pin-1 + pin-2 terminals
  // Per-gauge GT 150 connectors added 2026-06-01.
  "g-fuel-module": ["g-fuel-c"],
  "g-temp-module": ["g-temp-c"],
  "g-tach-module": ["g-tach-c"],
  "g-speedo-module": ["g-speedo-c"],
  "g-afr-module": ["g-afr-c"],
};

const componentToModule: Map<string, string> = (() => {
  const m = new Map<string, string>();
  for (const mod of harnessModules) for (const c of mod.componentIds) m.set(c, mod.id);
  return m;
})();

/** The module a given component id belongs to (or undefined if unassigned). */
export function moduleOf(componentId: string): string | undefined {
  return componentToModule.get(componentId);
}

/** Distinct modules touched by a set of component ids (e.g. a wire's endpoints). */
export function modulesForComponents(componentIds: string[]): string[] {
  const set = new Set<string>();
  for (const id of componentIds) {
    const mod = componentToModule.get(id);
    if (mod) set.add(mod);
  }
  return [...set];
}

/** Given a changed wire, the module sheet(s) that must be revised. Honors the
 *  wire's explicit `module` override (used for heavy cross-module stud cables
 *  that build with the engine pigtail even though one terminal lugs to a
 *  main-loom component — the cable detaches with the engine). */
export function modulesForWire(wire: { from: { component: string }; to: { component: string }; module?: string }): string[] {
  if (wire.module) return [wire.module];
  return modulesForComponents([wire.from.component, wire.to.component]);
}

export const moduleById = new Map(harnessModules.map((m) => [m.id, m]));
