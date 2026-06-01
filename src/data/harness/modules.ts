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
      "MAIN loom — one of the two trunk harnesses the whole car is built around. Carries everything in front of the firewall: the two bussed RTMRs (constant + ignition bus), the headlight PDM, every relay, both PWM modules, and the engine-mounted devices fed directly from the bus. The whole power-distribution cluster (battery + 2 RTMRs + PDM) mounts on the LEFT side of the engine bay near the front cross-member, so the firewall plugs land on the left and the front-clip umbilical (bh4) carries only the load wires forward to the lamps + horns. Mates with the dashboard loom across the firewall via bh1 + bh2 (conceptually one connector, physically split for handling).",
    componentIds: [
      "rtmr-ign", "rtmr-const", "pdm", "battery", "flasher", "em1",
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
      "rly-horn", "rly-fan", "rly-fuel", "rly-ignmain", "rly-turnL", "rly-turnR",
      "rly-wlow", "rly-whigh", "rly-low", "rly-high", "rly-starter", "gnd-eng",
      // rly-washer relocated 2026-06-01 — now mountedIn washer-adapter
      // module (was external-engine-front, listed here in main-loom).
      // Engine-side splice point added 2026-05-31 (firewall-reduction #6):
      // OR-junction for the turn tell-tale (rly-turnL.87 + rly-turnR.87 →
      // wl-turn.in) so only one wire crosses bh2 instead of two.
      "jct-turn-tell",
    ],
    contains: [
      "RTMR constant bus + RTMR ignition bus",
      "Littelfuse HWB18 PDM (headlight power centre) — moved into main-loom 2026-05-31; physically clustered with the two RTMRs in the LH front-fender area",
      "Relays: ignition-main, starter, fuel, horn, turn L/R, wiper low/high, low-beam, high-beam, washer (future, external)",
      "Beam relays (rly-low + rly-high) inside the PDM cavity",
      "Instrument-light PWM dimmer (loom-side, behind dl connector — see dim-adapter)",
      "fc 4-pin Metri-Pack 280 boundary connector to the fan-adapter module",
      "Loom-side devices (engine-mounted devices are in the engine-nord module, plugged in via EM1; the heater blower lives in the fan-adapter module, plugged in via fc; the front lamps + horns live in the front-clip module, plugged in via BH4)",
    ],
    interfaces: [
      "BH1 + BH2 → dashboard module",
      "BH3 → rear/boot module",
      "BH4 → front-clip module (carries PDM beam outputs + turn-relay outputs + horn-relay output + position-feed forward to the front lamps + horns)",
      "SW3 → 3-way switch cluster",
      "Battery + (via MIDI 80 A) → constant-bus stud; ignition-main relay feeds the ignition-bus stud; SEPARATE Battery + (via MIDI 40 A) → PDM input stud",
      "Hub ground block (battery − + engine strap)",
    ],
    ground: "Engine-bay HUB block (gnd-eng) — battery − and engine strap land here; the other modules' trunks return to it.",
    parts: [
      "Bussmann RTMR ×2 (bussed)",
      "Littelfuse HWB18 PDM (headlight power centre — was front-clip until 2026-05-31; now lives in the same LH front-fender cluster as the RTMRs)",
      "ISO-280 relays ×13 in use (rly-low + rly-high inside PDM cavities; 11 in the two Bussmanns) — future washer SPST goes EXTERNAL next to the RTMRs (flasher took rtmr-const cavity 5)",
      "Bussmann NO-762-LED ISO-280 electronic flasher in rtmr-const cavity 5 (drop-in for an ISO-280 relay)",
      "MINI/ATM fuses (assorted) + spares",
      "Instrument PWM dimmer module (heater fan is now its own pluggable adapter module — see fan-adapter)",
      "2× 1N4007 diodes inline near rly-fan socket for the gate diode-OR",
      "MIDI/MEGA holders ×3 for the bus feeds (constant 80 A, PDM 40 A, alternator-charge 80 A)",
      "Metri-Pack 280 terminals/seals; 16 mm² hub cable",
    ],
    steps: [
      "Mount the two RTMRs + the PDM together in the LH front-fender cluster; set the hub ground block; bond battery − and the engine block to the hub.",
      "Run the 3 fused battery feeds: 80 A MIDI → rtmr-const input stud, 40 A MIDI → pdm input stud, 80 A MIDI on the alternator-B+ → battery + charging path. Three MIDI holders on a single bracket next to the battery + post.",
      "Wire the ignition-main relay so it feeds the ignition-bus stud (rtmr-ign input).",
      "Terminate the bus outputs and relay-coil triggers into the BH1/BH2/BH3/BH4/SW3 connector halves on the loom side. The PDM beam outputs (rly-low.87 + rly-high.87) feed across BH4 to the headlights.",
      "Plug in the 13 relays (11 Bussmann + 2 PDM beam relays) and the MINI fuses to the ratings on the Fuses page.",
      "Mount the two PWM modules loom-side (by the firewall) and land the switch-cluster select lines + the dimmer output toward the dash.",
    ],
  },
  {
    id: "front-clip",
    name: "Front-clip module (front harness / front loom — lamps + horns only)",
    kind: "sub",
    parent: "main-loom",
    summary:
      "Everything ahead of the LH front-fender power-distribution cluster as one pull-out unit: the headlights, front position lamps, front turn signals + side repeaters, and the horns. The PDM + beam relays were moved into main-loom on 2026-05-31 — they're physically co-located with the RTMRs and battery in the LH front-fender cluster, NOT at the headlight bracket. BH4 now carries PDM beam outputs + turn-relay outputs + horn-relay output + position-feed forward to the front of the car.",
    componentIds: [
      "hl-L", "hl-R",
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
      "Front parking / position lamps L/R (R fed via jumper from L per factory piggyback) — these are the third light category alongside low + high beams, on with the key as ignition running lights OR via the PARK detent on the headlight switch (key-off)",
      "Front turn signals L/R + side repeaters L/R",
      "Twin horns",
    ],
    interfaces: [
      "BH4 — the one signal+load plug carrying everything from the main-loom hub forward: beam outputs (rly-low.87 + rly-high.87) + main-beam tell-tale return + ONE front-position feed + front turn outputs ×2 + horn output. The side repeaters jumper off the front indicators and the RH parking lamp jumpers off the LH — no separate BH4 pins (piggyback).",
      "Front-clip ground trunk → battery hub — a separate heavy cable (not through BH4)",
    ],
    ground: "Front-clip ground block (gnd-front) — all front lamps/horns land here; one thick trunk back to the hub.",
    parts: [
      "GT 280 12-way pair (BH4) — or a 24-way if consolidating",
      "Front-clip ground block + 6 mm² trunk",
      "H4 headlight sockets, lamp connectors, horn spade terminals",
      "Metri-Pack 280 terminals/seals",
    ],
    steps: [
      "Build the front-lamp bundle: BH4 outputs (beam HI/LO L/R, position feed, turn L/R, horn) → headlight sockets, parking lamps (jumper L→R at the lamp), front turn signals (with side repeaters jumpered off them), horns.",
      "Land every front ground on the front-clip block; run its thick trunk back toward the hub.",
      "Terminate the BH4 connector half on the front-clip side. The PDM heavy battery feed stays in main-loom (PDM is now in the LH front-fender cluster, not the front clip).",
      "Bench-test: with BH4 mated and main-loom live, confirm low/high/flash, position, indicators + repeaters, and horns.",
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
      // jct-instr-or REMOVED 2026-06-01 — OR moved inside sw3 cluster bracket
      // (jct-sw3-instr-or). The PWM is now self-OR-ing on its `on` input.
    ],
    contains: [
      "Ignition switch",
      "Headlight switch (period 4-pin: dash knob OFF/PARK/HEADLIGHTS + dash lever UP=dipped/DOWN=main)",
      "Column lever — turn signals (sw-turn) AND flash-to-pass (sw-flash) on the same physical lever, separate electrical contacts",
      "Hazard switch (in old cigar-lighter location), horn button",
      "Washer push button (drives the electric washer pump — pump install deferred)",
      "Gauges (fuel, temp, oil, speedo, tach) + tell-tales (oil, charge, main-beam, turn)",
      "Headlight switch is on the CONSTANT bus (period-correct) — HIGH beams + PARK override work key-off; LOW is gated downstream at the relay common (rly-low.30 from ign-bus f-ign-6)",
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
      "Signal diodes ×4 (turn tell-tale OR-ing ×2, hazard isolation ×2 — 1N4007 or 1N4148) + 2 Schottky for park-light ign-feed OR-isolation (d-park-ign-iso front + rear, 1N5822 or SB540)",
      "Period-correct washer push button (low-current trigger; pump install deferred)",
    ],
    steps: [
      "BEFORE you wire the dash switch: verify the period 4-pin assembly geometry (knob notch count + lever direction + whether knob has a 'press in' flash) against the physical switch in your hand. See task #17 and PHYSICAL-TODO.md — the model commits to a specific interpretation that needs empirical confirmation, and the wrong interpretation means re-wiring the dash.",
      "Build the cluster harness on the bench: gauge feeds, sender signals, tell-tales (warning-lamp feed jumpers daisy-chain g-fuel.+ → wl-oil.+ → wl-charge.+ at the dash), illumination output from the dimmer.",
      "Wire the headlight switch as a 4-pin period dash assembly: terminal 30 = constant feed in (from f-con-5 via BH1), terminal 58 = PARK output (carries actual parking-lamp current ~2 A continuous when engaged), terminal 56b = LOW relay coil trigger (~0.15 A), terminal 56a = HIGH relay coil trigger. The PARK leg is the only one carrying real current; the beam legs carry coil current only.",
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
      "Lamp connectors; fuel-pump connector (2-way GT 280 sealed for the 5 A pump + ground)",
      "Tank sender: 2-wire bi-metal loop (in + out — case-grounded via tank flange) per Veglia architecture — see ARCHITECTURE.md § Dash gauge architecture",
      "Metri-Pack 280 terminals/seals for the engine-end terminations; GT 280 terminals/seals for the bulkhead crossing",
    ],
    steps: [
      "Build the rear bundle: tail/turn to each cluster, plate lights, reverse, fuel-pump feed (+ground), tank-sender bi-metal LOOP (out → sender → back, two wires through BH3). The brake feed and the position feed each jumper L→R at the rear — one wire apiece through BH3.",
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
      "EM1 — single 12-way Metri-Pack 280 connector to the chassis loom. 7 active pins after the 2026-05-31 temp-ground refactor: ignition +12V, ground, tach, temp signal, oil signal, oil warning, alt D+, starter solenoid trigger. EM1 pin 5 is now SPARE (was temp-sender ground).",
      "Direct stud-mount heavy cables (NOT via EM1): battery + → starter B+; alternator B+ → battery; alternator case → engine block ground bond",
    ],
    ground: "Local engine-block grounds (coil mount, sender threads, alternator case); the heavy engine-block-to-chassis strap bonds to gnd-eng in the main loom.",
    parts: [
      "Original Nord coil (+ amplifier if Bosch CDI; bare coil otherwise) + distributor with mechanical advance + plug leads (4 cylinders)",
      "Modern alternator (Bosch-pattern, 55-65 A) replacing the original generator",
      "Modern starter motor (Bosch-pattern, gear-reduction preferred for hot starting)",
      "Temperature sender (period thread, period curve to match the gauge)",
      "Oil-pressure sender (1-wire, modern add for the gauge)",
      "Oil-pressure switch (period, 1-wire, factory-style)",
      "12-way Metri-Pack 280 male/female pair for EM1 (engine side mates with chassis side)",
      "~30 cm engine-side pigtails per active EM1 pin (8 wires)",
    ],
    steps: [
      "Bench-build the engine-side pigtail bundle: 8 wires from the EM1 male connector half terminating at the coil + senders + alternator D+ + starter solenoid trigger. Wire gauges per the EM1 pin map (high for ignition + ground + starter; signal for the rest).",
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
      "Documented-only — the future replacement engine and its Alfaholics 3D Mapped Ignition Kit (Emerald K6+). The kit ships with its own pre-fitted loom; our chassis harness needs zero modification at swap day, just plug the kit loom into the existing EM1 and bump f-ign-1's blade from 10 A to 20 A. See ARCHITECTURE.md for the full design.",
    componentIds: [
      "k6plus-ecu", "k6plus-amp-1", "k6plus-amp-2", "k6plus-coil-1", "k6plus-coil-2",
      "k6plus-cps", "k6plus-tps",
      "snd-temp-155", "snd-oil-155", "sw-oillight-155",
      "alternator-155", "starter-155",
    ],
    contains: [
      "Alfaholics 3D Mapped Ignition Kit (Emerald K6+ ECU + 2 coil packs + 2 ignition amplifiers + crank position sensor + throttle position sensor + pre-fitted universal kit loom + programming kit)",
      "Alfa Romeo 155 Twin Spark 2.0 engine block with carburetors (Webers or Dellortos)",
      "All sensors and coils live BEHIND EM1 — the chassis loom doesn't see them individually",
    ],
    interfaces: [
      "EM1 — same 12-way connector used by engine-nord; the kit loom terminates in the mating half. 7 pins active at swap (same purposes as engine-nord after the 2026-05-31 temp-ground refactor); EM1 pin 5 is SPARE (was temp-sender ground; K6+ ECU's CTS-gnd is bonded internally to its main ground at em1 pin 2). Pins 10-12 optionally lit up for ECU fan control / CTS pass-through / spare.",
      "Same 2 direct stud-mount heavy cables (alt B+, starter B+) — unchanged from engine-nord. Same engine-block ground strap.",
      "f-ign-1 blade bumped from 10 A → 20 A in the rtmr-ign block (same slot, blade swap only).",
    ],
    ground: "All ECU + amp + coil grounds returned through EM1 pin 2 to gnd-eng. No new ground architecture required.",
    parts: [
      "Alfaholics 3D Mapped Ignition Kit — Twin Spark variant (single SKU includes everything engine-side)",
      "12-way Metri-Pack 280 female-half (mates with engine-nord's male-half; carry-over from chassis loom)",
      "20 A MINI blade fuse to replace the 10 A in f-ign-1 at swap day",
      "PENDING VERIFICATION (see PHYSICAL-TODO.md task #17 + the K6+ section): confirm the kit's ECU is actually an Emerald K6+, confirm the amplifier + coil pack part numbers, confirm the 155 TS sensor connector compatibility with our EM1 pinout (may need adapter pigtails inside the kit loom).",
    ],
    steps: [
      "BEFORE physical swap: read ARCHITECTURE.md sections 6-10 to understand the swap-day sequence and pending verifications.",
      "Pre-install the Alfaholics kit on the 155 TS engine on the bench: ECU mounted, kit loom routed, coil packs + amps installed, CPS + TPS fitted, plug leads to 8 plugs. Verify the kit loom terminates at the EM1 mating connector with the correct pinout.",
      "Pull the old Nord engine: unplug EM1, unbolt the 2 heavy cables, unbolt the engine ground strap, hoist out.",
      "Drop in the 155 TS with kit fitted: lower, mount, plug EM1, bolt 2 heavy cables, bolt ground strap.",
      "Swap f-ign-1's blade fuse: 10 A → 20 A in the rtmr-ign block (same slot).",
      "OPTIONAL: if using ECU fan control, add a chassis-side jumper from EM1 pin 10 to rly-fan.86 (diode-OR'd with existing sw-heaterfan trigger).",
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
      "Detachable sub-harness behind the fc 4-pin connector that adapts the chassis loom's universal 4-pin (12V / GND / HIGH-sig / LOW-sig) to whichever fan is fitted. Today: 3-wire fan (GND + HIGH winding + LOW winding) with a single SPDT relay doing speed select. Swap-in compatible with: a 2-wire fan (use pins 1+2 only, cap 3+4), or a future 4-wire smart fan (pass all 4 through to the fan's matching connector).",
    componentIds: ["heater-fan", "rly-fa"],
    contains: [
      "3-wire 2-speed heater blower motor (GND + HIGH winding ~15 A + LOW winding ~10 A)",
      "Single SPDT speed-select relay (rly-fa) — NC defaults to LOW winding, NO routes to HIGH winding when fc pin 3 (HIGH signal) is hot",
      "fc female half + adapter-side pigtails (~150 mm)",
      "Small sealed box / heat-shrink bundle clipped near the heater housing",
    ],
    interfaces: [
      "fc — 4-pin Metri-Pack 280 to the chassis loom. Pin 1 = gated 12V (high current), pin 2 = ground (motor return + coil ground), pin 3 = HIGH signal (drives SPDT coil), pin 4 = LOW signal (unused in this variant — capped or absent on the adapter side)",
    ],
    ground: "All adapter ground returns (motor + SPDT coil) tie at fc pin 2 inside the adapter, going back through one heavy ground wire to gnd-eng in the main loom.",
    parts: [
      "Song Chuan 301-1C-S-R1 SPDT relay (same as the rest of the harness; spare from prior orders) + 5-pin ISO-280 relay socket with crimp pins",
      "fc connector — sealed 4-way Metri-Pack 280 (Aptiv) — PN PHYSICAL-TODO; needs MP 280 / GT 280-family pin terminals + cable seals for the ~15 A pin 1",
      "~150 mm of HIGH-gauge wire (motor leads + relay common) and signal-gauge wire (coil trigger + ground)",
      "Small sealed enclosure or large heat-shrink bundle for weatherproofing near the heater box",
    ],
    steps: [
      "Bench-build the adapter on a small board or in a sealed box: mount the SPDT in its socket, run pigtails to the fc female half on one side and to the fan motor's HIGH / LOW / GND leads on the other.",
      "Wire SPDT pin 30 ← fc pin 1; pin 86 ← fc pin 3; pin 85 → fc pin 2 (coil ground); pin 87 → fan HIGH; pin 87a → fan LOW; fan GND → fc pin 2.",
      "Install: clip the adapter near the heater housing so it's accessible without removing the heater. Connect fc and route the pigtails to the fan body.",
      "Bench-test: with 12V on fc pin 1, GND on pin 2, signal on pin 3 should pull the SPDT and route 12V to the HIGH wire; signal removed reverts to LOW. Both windings cold when fc pin 1 is dead (OFF).",
      "FOR A 2-WIRE FAN SWAP: build a simpler variant skipping the SPDT — connect fc pin 1 directly to the fan's +12V wire and fc pin 2 to the fan's ground wire. Pins 3 + 4 stay capped on the adapter side. Dash switch LOW and HIGH both run the fan at full single speed.",
      "FOR A 4-WIRE SMART FAN SWAP: build a pass-through variant carrying all four fc pins straight to the smart fan's matching 4-pin connector. The smart fan's internal controller interprets the signals.",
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
    componentIds: ["sw-wiper", "sw-instr", "sw-heaterfan", "sw3", "jct-sw3-instr-or", "jct-sw3-fan-or"],
    contains: ["Wiper switch", "Instrument-light switch", "Heater-fan switch", "2× diode-OR junction (sw-instr + sw-heaterfan)"],
    interfaces: [
      "SW3 — one 8-pin GT 150 connector: pin-1 +12V in, pin-2 Inst ON (OR'd), pin-3 Inst BRIGHT-only, pin-4 Wiper LOW, pin-5 Wiper HIGH, pin-6 Heater OR'd (gate), pin-7 Heater HIGH-only, pin-8 +12V out to sw-turn",
      "No ground (the switches are pass-through; not illuminated)",
    ],
    ground: "None — the switches only pass the +supply to relay coils / PWM select lines, which ground themselves.",
    parts: [
      "SW3 connector — 8-way GT 150 sealed pair (PNs TBD — confirm at order time per PHYSICAL-TODO). All 8 cavities active, no spare. Refactor 2026-06-01 reduced from 10-way + dual-use loom wires to 8-way + OR-inside-cluster.",
      "4× signal diodes inside the bracket — d-instr-or-dim, d-instr-or-brt (1N5822 Schottky), d-fan-hi-or, d-fan-lo-or (1N4007)",
      "2× heat-shrink butt-splice junctions (the OR-nodes for sw-instr + sw-heaterfan)",
      "Cluster-internal jumper leads for the +12V rail (sw-wiper.in → sw-instr.in → sw-heaterfan.in)",
      "187 spade terminals for the switch tags",
    ],
    steps: [
      "Bring one fused signal+ feed into the cluster; jumper it across all three switch commons (piggyback).",
      "Run the six outputs out: wiper LOW/HIGH, dimmer DIM/BRIGHT, fan HIGH + fan LOW-enable.",
      "Terminate the seven wires into the SW3 connector half — no ground pin needed.",
      "Bench-test: each switch position pulls the right select line / coil; nothing carries load current.",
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
      "Aptiv 8-way GT 150 sealed pair (PNs TBD — confirm at order time per PHYSICAL-TODO)",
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
      "g-temp-c — 6-pin GT 150 sealed pair (PNs TBD per PHYSICAL-TODO)",
      "Sender side: 1 wire to em1.pin-4 across bh1 (snd-temp is case-grounded on the engine block — no return wire)",
      "Cluster daisy: pins 2+3 in, pins 5+6 out (ill + +12V pass through to g-afr)",
    ],
    ground: "Case ground via dash mounting (gnd-dash) — g-temp-c.pin-1",
    parts: [
      "Aptiv 6-way GT 150 sealed pair (PNs TBD per PHYSICAL-TODO)",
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
      "g-afr-c — 4-pin GT 150 sealed pair (PNs TBD per PHYSICAL-TODO)",
      "Sender side: 1 wire to em1.pin-12 across bh1 (o2-sensor is case-grounded via exhaust manifold)",
      "Cluster daisy: pins 2+3 receive ill + +12V from g-temp-c.pin-5 + .pin-6 — terminus of both daisies",
    ],
    ground: "Case ground via dash mounting (gnd-dash) — g-afr-c.pin-1",
    parts: [
      "Aptiv 4-way GT 150 sealed pair (PNs TBD per PHYSICAL-TODO)",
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
      "6-way GT 280 sealed pair (Aptiv 15326640 male / 13521467 female) — already in BOM",
      "6 cavities fully used: pin 1 = +I, pin 2 = ill, pin 3 = ground, pin 4 = oil pressure signal in, pin 5 = oil warning signal in, pin 6 = (was tach electrical signal — unused since tach is mechanical, kept as spare)",
    ],
    ground: "Case ground via dash mounting (gnd-dash)",
    parts: [
      "Existing 6-way GT 280 pair from order 280336112",
      "Aptiv 15436198 6-way TPA grey (already in BOM)",
    ],
    steps: [
      "Bench-build the gauge pigtail: 6 wires from the GT 280 connector to the gauge terminals (gauge supports oil pressure + warning lamp).",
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
      "RISCALD heater-fan-on tell-tale (wl-heater-fan) — taps the gate-relay coil node (rly-fan.86) so the lamp lights whenever sw-heaterfan is at LOW or HIGH",
    ],
    interfaces: [
      "6-way GT 280 sealed pair (Aptiv 15326640 male / 13521467 female) — already in BOM",
      "6 cavities fully used: pin 1 = +I, pin 2 = ill, pin 3 = ground, pin 4 = D+ from alternator (charge lamp signal), pin 5 = RISCALD tap from rly-fan.86, pin 6 = spare",
    ],
    ground: "Case ground via dash mounting (gnd-dash)",
    parts: [
      "Existing 6-way GT 280 pair from order 280336112",
      "Aptiv 15436198 6-way TPA grey (already in BOM)",
    ],
    steps: [
      "Bench-build the gauge pigtail: 6 wires from the GT 280 connector.",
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
      "Self-contained washer module that unplugs from the chassis loom behind a 2-pin GT 150 connector (wa). Simplified 2026-06-01 from the 6-pin DPST wiper-interlock architecture. Foot pump becomes a pure momentary switch; the relay + electric pump are inside the module; only +12V + ground cross the boundary. No more wiper coupling — sw-wiper alone runs the wipers.",
    componentIds: ["washer-pump-switch", "washer-pump", "rly-washer", "wa"],
    contains: [
      "Mechanical foot pump with built-in 2-terminal momentary switch (washer-pump-switch — in/out)",
      "Washer-pump relay (rly-washer — mounted inside the module bracket near the foot pump)",
      "Electric washer pump (washer-pump — deferred install, in parallel with the mechanical pump)",
      "Local dash-ground stud bond and the wa 2-pin connector",
    ],
    interfaces: [
      "wa — 4-pin GT 150 sealed connector pair (3 active + 1 spare)",
      "pin-1: +12V in (ign-fused via f-ign-5, capable of driving ~5 A peak)",
      "pin-2: ground return to gnd-dash",
      "pin-3 (OPTIONAL): foot-pump trigger OUT — hot when the foot pump is pressed. Connect to sw3.pin-10 if you want the foot pump to also kick the wiper-LOW relay (one-cycle behavior via the motor's self-park). Cap with a sealing plug if you don't.",
      "pin-4: spare cavity (4-way is the smallest standard GT 150 size that fits 3 active pins; 3-way doesn't exist)",
    ],
    ground: "gnd-dash (the foot pump, relay, and electric pump all ground locally via wa.pin-2; no separate engine-bay ground needed)",
    parts: [
      "2-pin GT 150 sealed kit pair (smallest GT 150 size — PNs TBD per PHYSICAL-TODO)",
      "Aptiv 2-pin GT 150 TPA × 2",
      "Mechanical foot-pump assembly (period-correct Veglia/Bosch — separate sourcing)",
      "12 V SPST relay (rly-washer — the period-replacement pump relay; mounts on a small bracket inside the module)",
      "12 V electric washer pump (deferred — universal small in-line motor, ~5 A inrush)",
    ],
    steps: [
      "Mount the foot pump pedal under the dash near the brake pedal (factory location). Bracket the rly-washer + electric pump immediately adjacent — keep tubing short between pumps so they share fluid lines.",
      "Bench-build the module internals:",
      "  - 1× Y-splice at wa.pin-1 → 2 short jumpers (one to washer-pump-switch.in, one to rly-washer.30)",
      "  - washer-pump-switch.out → rly-washer.85 (coil trigger)",
      "  - rly-washer.86 → wa.pin-2 (coil ground reference)",
      "  - rly-washer.87 → washer-pump.+ (pump motor supply)",
      "  - washer-pump.- → wa.pin-2 (pump ground)",
      "Plug the 2-pin wa half into the chassis-loom side (rtmr-ign.f-ign-5 → wa.pin-1; wa.pin-2 → gnd-dash).",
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
