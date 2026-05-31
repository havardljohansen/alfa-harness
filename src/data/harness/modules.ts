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
      "rtmr-ign", "rtmr-const", "pdm", "battery", "flasher", "em1", "dl",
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
      "rly-wlow", "rly-whigh", "rly-low", "rly-high", "rly-starter", "rly-washer", "gnd-eng",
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
      // park-fl + park-fr moved to parking-lamps module 2026-05-31
      "turn-fl", "turn-fr", "side-l", "side-r", "horn-hi", "horn-lo", "gnd-front",
    ],
    contains: [
      "Headlights L/R (H4)",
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
      "g-afr",  // AFR gauge stays — different sourcing path (modern aftermarket, not a Veglia bi-metal multi-function gauge)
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
  {
    id: "dim-adapter",
    name: "Dashboard-illumination adapter module (PWM today, passthrough optional)",
    kind: "sub",
    parent: "dashboard",
    summary:
      "Tiny detachable sub-harness behind the dl 4-pin connector that controls the dashboard gauge / panel illumination. Today: PWM variant — a small dimmer module (instr-pwm) driven by the switch's DIM / BRIGHT preset signals. Swap-in compatible with a PASSTHROUGH variant (no PWM, switch positions both = full brightness via dl pin 1). Controls DASHBOARD ILLUMINATION ONLY — gauge faces, warning-lamp legends, panel symbols. The interior dome light is a completely separate circuit (constant-bus + door-switch ground); this connector and module have no relation to it.",
    componentIds: ["instr-pwm"],
    contains: [
      "PWM dimmer module (instr-pwm) — small low-current dimmer driven by the preset inputs (.lo / .hi). Outputs one daisy-chained PWM feed to every gauge illumination bulb.",
      "dl female half + adapter-side pigtails (~50–100 mm)",
      "Small inline plastic enclosure or heat-shrink bundle behind the dashboard",
    ],
    interfaces: [
      "dl — 4-pin GT 280 sealed pair to the chassis side. Pin 1 = gated 12V from the diode-OR (PASSTHROUGH path — unused in PWM variant), pin 2 = ground (local gnd-dash), pin 3 = BRIGHT signal → instr-pwm.hi, pin 4 = DIM signal → instr-pwm.lo. PWM output is a separate daisy-chain wire (w-ill-out) from instr-pwm.out into the gauge cluster.",
    ],
    ground: "Local gnd-dash via dl pin 2. The dim adapter sits on the dash side so no firewall crossing is needed for the ground return.",
    parts: [
      "PWM dimmer module — aftermarket low-current 12 V dimmer with two preset inputs (DIM + BRIGHT) and a single PWM output (Amazon / eBay / icstation, ~$8–15). NOT Mouser.",
      "dl connector — 4-way GT 150 sealed pair (PNs TBD — confirm at order time per PHYSICAL-TODO). Chassis-side male, adapter-side female. GT 150 family (1.5 mm tab, signal-only) chosen over GT 280 on 2026-05-30: dl carries no load currents (max ~2 A) and the GT 280 sealed 4-way is stocked out at Mouser. GT 150 terminals + cable seals at 22-20 AWG; do NOT use the GT 280 terminals on hand (different tab width).",
      "~50–100 mm of signal-gauge wire (4 conductors, mostly 22-20 AWG) for the adapter pigtails.",
      "Small sealed plastic enclosure or large heat-shrink bundle for the dimmer PCB.",
      "1 × cavity plug 15305170 if pin 1 unused on the adapter-side female (PWM variant).",
    ],
    steps: [
      "Bench-build the adapter on a small PCB or in a sealed plastic box: mount the dimmer module, run pigtails to the dl female half on one side (pins 2/3/4) and to a single daisy-chain output wire on the other (instr-pwm.out → first gauge.ill).",
      "Wire: dl pin 2 → dimmer GND, pin 3 → dimmer BRIGHT preset (.hi input), pin 4 → dimmer DIM preset (.lo input), dimmer OUT → daisy-chained gauge .ill terminals. Pin 1 LEAVE UNCONNECTED on the adapter side (cavity plug it).",
      "Install behind the dashboard, accessible without removing the gauges. Mate dl; route the daisy-chain output to the first gauge, then jumper across to the rest.",
      "Bench-test: 12V on pin 3 (BRIGHT) should give a bright PWM output to the bulbs; 12V on pin 4 (DIM) should give a dimmer PWM output. Both signals dead → output dead.",
      "FOR THE PASSTHROUGH VARIANT (no PWM, simpler build): skip the dimmer module. Wire dl pin 1 → first gauge .ill (daisy-chain). Cap pins 3 + 4 on the adapter side. Result: switch DIM and BRIGHT both give full brightness; switch OFF kills the lamps.",
    ],
  },
  {
    id: "switch-cluster",
    name: "3-way switch cluster (mates with dashboard loom)",
    kind: "sub",
    parent: "dashboard",
    summary:
      "The three vintage 3-way switches (wipers / instrument-lights / heater-fan) as a small detachable cluster on the dashboard. sw3 connector mates with the dashboard loom; signals continue across bh1/bh2 to reach main-loom relays.",
    componentIds: ["sw-wiper", "sw-instr", "sw-heaterfan"],
    contains: ["Wiper switch", "Instrument-light switch", "Heater-fan switch"],
    interfaces: [
      "SW3 — one connector: a single piggybacked signal+ feed in, plus six low-current outputs (wiper low/high, dimmer dim/bright, fan high + low-enable)",
      "No ground (the switches are pass-through; not illuminated)",
    ],
    ground: "None — the switches only pass the +supply to relay coils / PWM select lines, which ground themselves.",
    parts: [
      "SW3 connector — 10-way GT 150 sealed pair (PNs TBD — confirm at order time per PHYSICAL-TODO). Locked to GT 150 family on 2026-05-30 (was generic 'small low-current 9-12 way' until then). GT 150 terminals + cable seals at 22-20 AWG (all wires through SW3 are signal-gauge).",
      "Two short jumper leads for the piggyback feed",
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
      "The Veglia fuel gauge as a detachable unit with its own 5-pin GT 150 sealed connector. Bi-metal heater architecture per the original factory schematic — see ARCHITECTURE.md § Dash gauge architecture. The connector kit (Aptiv 13519053/13519051) includes 5 pin/socket contacts + 5 seals so no separate terminal order needed.",
    componentIds: ["g-fuel"],
    contains: ["Veglia fuel gauge (bi-metal heater, 5 wires: +I, heater-loop out, heater-loop back, ill, ground)"],
    interfaces: [
      "5-pin GT 150 sealed pair (Aptiv 13519053 male / 13519051 female) — kits include their own terminals + seals",
      "Daisy-chained illumination + ground at the back of the gauge cluster (jumpers internal to the dash bezel, not separate harness wires)",
    ],
    ground: "Case ground via dash mounting (gnd-dash) — pin 5 of the gauge connector",
    parts: [
      "Aptiv 13519053 + 13519051 (5-pin GT 150 sealed kit pair, +1 spare pair recommended)",
      "Aptiv 15418547 5-pin GT 150 TPA × 2 (one per kit)",
    ],
    steps: [
      "Bench-build the gauge pigtail: 5 wires from the GT 150 connector to the gauge terminals (+I, out, back, ill, g).",
      "Pin 1 (+I) jumpers to neighbouring gauges' +I terminals inside the cluster bezel.",
      "Pin 4 (ill) jumpers to neighbouring gauges' ill terminals.",
      "Pin 5 (g) jumpers to the cluster's ground stud (gnd-dash).",
      "Pins 2 + 3 (out + back) are the heater current loop — wired with same-coloured signal wire (per factory convention, both ends carry the same modulated current).",
      "Plug in and bench-test against varying tank-float resistance — needle should deflect smoothly.",
    ],
  },
  {
    id: "g-temp-module",
    name: "Temp gauge (Veglia)",
    kind: "sub",
    parent: "dashboard",
    summary:
      "The Veglia coolant temperature gauge as a detachable unit with its own 4-pin GT 150 sealed connector. Simple resistance-sense (vs the fuel gauge's bi-metal heater loop) — sender resistance varies with temperature, gauge reads it.",
    componentIds: ["g-temp"],
    contains: ["Veglia temp gauge (4 wires: +I, sender signal, ill, ground)"],
    interfaces: [
      "4-pin GT 150 sealed pair (Aptiv 15487755 male / 15487756 female) — kits include their own terminals + seals",
      "Jumpered into the cluster's +I / ill / g rails inside the bezel",
    ],
    ground: "Case ground via dash mounting (gnd-dash)",
    parts: [
      "Aptiv 15487755 + 15487756 (4-pin GT 150 sealed kit pair, +1 spare pair recommended)",
      "Aptiv 15418546 4-pin GT 150 TPA × 2",
    ],
    steps: [
      "Bench-build the gauge pigtail: 4 wires from the GT 150 connector to the gauge terminals.",
      "Daisy-chain the +I / ill / g rails at the cluster bezel.",
      "Plug in and bench-test against varying coolant-temp-sender resistance.",
    ],
  },
  {
    id: "g-tach-module",
    name: "Tach gauge (Veglia multi-function: tach + oil pressure + oil warning)",
    kind: "sub",
    parent: "dashboard",
    summary:
      "The Veglia tachometer is a multi-function gauge housing: tach mechanism + oil-pressure gauge (g-oil) + low-oil-pressure tell-tale (wl-oil). All three live inside the same bezel — g-oil and wl-oil are modelled as separate components but mountedIn: 'g-tach'. 6-way GT 280 sealed connector at the back (existing in BOM from order 280336112).",
    componentIds: ["g-tach", "g-oil", "wl-oil"],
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
      "The Veglia speedometer is a multi-function gauge housing: speedo + odometer mechanism + GENERAT (alternator charge warning) + RISCALD (heater-fan-on indicator). wl-charge and wl-heater-fan are modelled as separate components but mountedIn: 'g-speedo'. 6-way GT 280 sealed connector at the back (existing in BOM).",
    componentIds: ["g-speedo", "wl-charge", "wl-heater-fan"],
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
  {
    id: "parking-lamps",
    name: "Front parking lamps (L + R)",
    kind: "sub",
    parent: "main-loom",
    summary:
      "The two front parking/position lamps as a detachable sub-unit. Wires through a single 4-pin GT 150 sealed connector — feed (with PARK override OR'd in), L lamp signal, R lamp signal (jumpered off L per factory piggyback), ground. Moved out of the front-clip module 2026-05-31 to give the parking lamps their own service-break.",
    componentIds: ["park-fl", "park-fr"],
    contains: [
      "Front LEFT parking lamp (park-fl)",
      "Front RIGHT parking lamp (park-fr) — fed by jumper from the LEFT lamp's 58 terminal",
    ],
    interfaces: [
      "4-pin GT 150 sealed pair (Aptiv 15487755 male / 15487756 female) — kit form",
      "Aptiv 15418546 4-pin GT 150 TPA × 2",
    ],
    ground: "Case ground via headlight-housing bond at the front-clip ground hub (gnd-front)",
    parts: [
      "Aptiv 15487755 + 15487756 (4-pin GT 150 sealed kit pair)",
      "Aptiv 15418546 4-pin GT 150 TPA × 2",
      "Two short jumper leads at the front for L→R piggyback",
    ],
    steps: [
      "Wire pin 1 to park-fl.58 (feed in — combines the ign-bus running-light + PARK key-off override via diode-OR upstream).",
      "Wire pin 2 to park-fl.31 (ground — back to gnd-front).",
      "Pins 3, 4 = spare (could carry separate L+R feeds in the future if the L→R jumper is dropped).",
      "Bench-test: lamp lights when running-light feed is +12V (key on) OR when sw-headlight is at PARK (key off).",
    ],
  },
  {
    id: "washer-adapter",
    name: "Washer-adapter module (mechanical foot pump + electric pump in parallel)",
    kind: "sub",
    parent: "dashboard",
    summary:
      "Detachable foot-pump assembly that unplugs from the chassis loom behind a single 6-pin GT 150 connector (wa). Contains both the period-correct mechanical foot pump (whose built-in W/Washer Switch contact assembly fires the wiper-park self-cycle and triggers the electric pump) and the modern electric pump installed in parallel for redundancy — if either fails, swap the fluid tubes between them and the other carries the duty. The mechanical pump's pedal is the ONLY driver; there is no separate dash washer button after the 2026-05-31 refactor.",
    componentIds: ["washer-pump-switch", "washer-pump"],
    contains: [
      "Mechanical foot pump with built-in 4-terminal W/Washer Switch (washer-pump-switch — DIN 31 / 31b / 54 / 54b DPST contact assembly)",
      "Electric washer pump (washer-pump — deferred install, plug-in)",
      "Local dash-ground stud bond and the wa connector boundary",
    ],
    interfaces: [
      "wa 6-pin GT 150 sealed connector pair — chassis loom side ↔ foot-pump assembly side. Bumped from 4-pin to 6-pin 2026-05-31 to fit the electric pump's power + ground in addition to the 4 W/Washer Switch contacts.",
      "Pin 1 (wa.1): chassis ground reference — washer-pump-switch.31 ↔ gnd-dash",
      "Pin 2 (wa.2): switched ground out — washer-pump-switch.31b ↔ rly-washer.85 (electric-pump trigger)",
      "Pin 3 (wa.3): ignition-supply tap in — washer-pump-switch.54 ← sw-wiper.in",
      "Pin 4 (wa.4): wiper self-park override out — washer-pump-switch.54b → wiper.53a (via back-feed-isolation diode d-foot-pump-iso)",
      "Pin 5 (wa.5): electric-pump power in — washer-pump.53c ← rly-washer.87",
      "Pin 6 (wa.6): electric-pump ground out — washer-pump.31 → gnd-dash",
    ],
    ground: "gnd-dash (the foot pump and electric pump both ground locally on the cabin side; no separate engine-bay ground needed)",
    parts: [
      "6-pin GT 150 sealed kit pair (PNs TBD at order time — 6-pin is a standard GT 150 size; e.g. Aptiv 13510152 male + 13510153 female or current equivalent — verify before ordering)",
      "Aptiv 6-pin GT 150 TPA × 2 (matching the 6-pin housing PN)",
      "Mechanical foot-pump assembly (period-correct Veglia/Bosch — separate sourcing per PHYSICAL-TODO.md)",
      "12 V electric washer pump (deferred install — universal small in-line motor, ~5 A inrush)",
      "1× back-feed isolation diode (1N5822 Schottky on the 54b → wiper.53a leg — see diodes.ts d-foot-pump-iso)",
    ],
    steps: [
      "Mount the foot pump pedal under the dash near the brake pedal (factory location). Mount the electric pump on a bracket immediately adjacent so the two share fluid lines — short tubes minimise air gaps.",
      "Bench-build the 4-wire pigtail from the foot-pump's W/Washer Switch terminals (31, 31b, 54, 54b) to the wa female connector half. ~30 cm of signal-gauge wire each.",
      "Install d-foot-pump-iso inline on the 54b leg (anode toward washer-pump-switch.54b, cathode toward wiper.53a). Heat-shrink the diode body since this sits in the cabin (no Raychem needed here — dry zone).",
      "Plug the wa male half into the chassis-loom side (sw-wiper.in / wiper.53a / rly-washer.85 / gnd-dash all reach this connector).",
      "Plug the electric washer-pump's 2-wire pigtail into the rly-washer.87 → washer-pump.53c chassis wire (w-wash-out) and ground at the dash bond (w-wash-gnd).",
      "Bench-test BEFORE running fluid: key on, press foot pedal → wiper does one park cycle, electric pump motor whirrs, all stops on release. Verify NO wiper relays click — the bypass goes direct to 53a.",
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
  "main-loom": ["bh1", "bh2", "bh3", "bh4", "em1", "dl"],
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
  "dim-adapter": ["dl"],
  // New sub-modules (2026-05-31) — parking-lamps shares bh4 with front-clip
  // (the parking lamp feed comes through bh4 from main-loom). Gauge modules
  // have no logical bulkheads (their own connectors aren't tracked in
  // logicalBulkheads — they're per-gauge service-breaks listed in parts.ts).
  "parking-lamps": ["bh4"],
  "washer-adapter": ["wa"],
  "g-fuel-module": [],
  "g-temp-module": [],
  "g-tach-module": [],
  "g-speedo-module": [],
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
