import type { Wire } from "./types";

// ===========================================================================
// WIRE SCHEDULE
// ---------------------------------------------------------------------------
// Label scheme (printed on Dymo heat-shrink, both ends). All one wire colour,
// so the label IS the identity:
//
//   <SYSTEM>.<FUNCTION>[.<SIDE>]
//
//   Function suffixes:
//     +B    constant battery feed        TRG   relay-coil trigger (switch→86)
//     +I    ignition (RUN) feed          OUT   relay output → load (87→load)
//     +IL   ignition position-I feed     SW    feed into a manual switch
//     SIG   sender/sensor signal         GND   ground (DIN 31)
//
//   e.g.  HORN.TRG  (button→relay coil)   vs  HORN.OUT (relay→horns)
//         HL.LO.OUT.L                      TEMP.SIG       CHG.B+
//
// `route` lists the zones the wire passes through (drives length deduction).
// `via` lists bulkhead connectors it passes through.
// gaugeClass → mm²/AWG resolved in zones.ts gaugeSpecs.
// ===========================================================================

export const wires: Wire[] = [
  // =========================================================================
  // POWER / GROUNDS
  // =========================================================================
  { id: "w-bat-main", label: "BAT.+B", name: "Battery + to constant bus stud", circuit: "c-power", from: { component: "battery", terminal: "+" }, to: { component: "rtmr-const", terminal: "BUS" }, gaugeClass: "main", route: ["battery", "engine-front"], color: "Red", note: "PROTECT at the battery with a ~60–80 A MIDI/MEGA fuse — this main feed is otherwise unfused." },
  { id: "w-pdm-main", label: "PDM.+B", name: "Battery + to PDM input (headlight power)", circuit: "c-power", from: { component: "battery", terminal: "+" }, to: { component: "pdm", terminal: "BUS" }, gaugeClass: "feed", route: ["battery", "engine-front"], color: "Orange", note: "PROTECT at the battery with a ~40 A MIDI fuse." },
  { id: "w-bat-gnd", label: "BAT.GND", name: "Battery − to engine-bay ground", circuit: "c-power", from: { component: "battery", terminal: "-" }, to: { component: "gnd-eng", terminal: "g" }, gaugeClass: "main", route: ["battery", "engine-front"], color: "Black" },
  { id: "w-ignmain-bus", label: "IGN.BUS.+I", name: "Ignition main relay → ignition bus stud", circuit: "c-ignition", from: { component: "rly-ignmain", terminal: "87" }, to: { component: "rtmr-ign", terminal: "BUS" }, gaugeClass: "feed", route: ["engine-front"], color: "Orange" },
  // Per-module ground trunks: each module's ground block runs ONE thick cable
  // back to the engine-bay/battery hub (gnd-eng). No body-as-return reliance,
  // no daisy-chaining one module's return through another.
  // (A thin parallel backup ground + a chassis-bond backup were both considered
  // 2026-05-27 and declined: a regular-gauge wire can't carry a high-current
  // module's full return if the primary trunk fails — so it's not a true backup —
  // and a chassis bond reintroduces the body-return we're avoiding. The heavy
  // stud trunk + a good ring terminal is the reliable path.)
  { id: "w-gnd-front", label: "GND.FRONT", name: "Front-clip ground block → battery hub", circuit: "c-power", from: { component: "gnd-front", terminal: "g" }, to: { component: "gnd-eng", terminal: "g" }, gaugeClass: "feed", route: ["engine-front"], color: "Black", note: "Detaches with the front clip (heavy ring/stud, not through the BH4 signal plug)." },
  { id: "w-gnd-dash", label: "GND.DASH", name: "Dash ground block → battery hub", circuit: "c-power", from: { component: "gnd-dash", terminal: "g" }, to: { component: "gnd-eng", terminal: "g" }, gaugeClass: "feed", route: ["dash", "engine-rear"], color: "Black", note: "Heavy ring/stud cable to the hub — NOT through BH1 (6 mm² won't fit the MP280 connector terminals, and a ground belongs on a stud, not a signal pin). Matches the front/rear ground trunks." },
  { id: "w-gnd-rear", label: "GND.REAR", name: "Rear ground block → battery hub (direct, not via dash)", circuit: "c-power", from: { component: "gnd-rear", terminal: "g" }, to: { component: "gnd-eng", terminal: "g" }, gaugeClass: "feed", route: ["rear", "cabin", "dash", "engine-rear", "engine-front"], color: "Black" },

  // =========================================================================
  // CHARGING (alternator)
  // =========================================================================
  { id: "w-alt-b", label: "CHG.B+", name: "Alternator B+ to battery (via mega-fuse)", circuit: "c-charging", from: { component: "alternator", terminal: "B+" }, to: { component: "battery", terminal: "+" }, gaugeClass: "main", route: ["engine-rear", "engine-front", "battery"], module: "engine-nord", color: "Red", note: "Protect with a 60–80 A mega-fuse at the battery. (Factory generator era used heavy GREEN here; modern alternator-to-battery is conventionally RED.) Bench-built with the engine pigtail; battery lug pre-terminated. Detaches with the engine." },
  // === EM1 pin 8 — alternator D+ / charge warning lamp ===
  { id: "w-em1-altd-chassis", label: "CHG.L", name: "EM1 pin 8 → charge warning lamp (alt D+ excitation)", circuit: "c-charging", from: { component: "em1", terminal: "pin-8" }, to: { component: "wl-charge", terminal: "d" }, gaugeClass: "signal", route: ["engine-rear", "dash"], via: ["bh1"], color: "Green" },
  { id: "w-em1-altd-engine-nord", label: "ALT.D+", name: "Alternator D+ → EM1 pin 8 (Nord engine module's pigtail)", circuit: "c-charging", from: { component: "alternator", terminal: "D+" }, to: { component: "em1", terminal: "pin-8" }, gaugeClass: "signal", route: ["engine-rear"], color: "Green" },
  { id: "w-alt-gnd", label: "CHG.GND", name: "Alternator case ground", circuit: "c-charging", from: { component: "alternator", terminal: "g" }, to: { component: "gnd-eng", terminal: "g" }, gaugeClass: "feed", route: ["engine-rear", "engine-front"], color: "Black" },

  // =========================================================================
  // STARTING
  // =========================================================================
  { id: "w-start-b", label: "STRT.B+", name: "Battery to starter (heavy)", circuit: "c-starting", from: { component: "battery", terminal: "+" }, to: { component: "starter", terminal: "B+" }, gaugeClass: "main", route: ["battery", "engine-rear"], module: "engine-nord", color: "Red", note: "Bench-built with the engine pigtail; battery lug pre-terminated. Detaches with the engine." },
  { id: "w-start-trg", label: "STRT.TRG", name: "Ignition START → starter relay coil", circuit: "c-starting", from: { component: "ign-switch", terminal: "50" }, to: { component: "rly-starter", terminal: "85" }, gaugeClass: "signal", route: ["dash", "engine-front"], via: ["bh1"], color: "Brown" },
  { id: "w-starter-30", label: "STRT.+B", name: "Battery → starter relay common", circuit: "c-starting", from: { component: "battery", terminal: "+" }, to: { component: "rly-starter", terminal: "30" }, gaugeClass: "high", route: ["battery", "engine-front"], color: "Lime" },
  // === EM1 pin 9 — starter solenoid trigger ===
  { id: "w-em1-strt-chassis", label: "STRT.OUT", name: "Starter relay → EM1 pin 9 (solenoid trigger)", circuit: "c-starting", from: { component: "rly-starter", terminal: "87" }, to: { component: "em1", terminal: "pin-9" }, gaugeClass: "high", route: ["engine-front", "engine-rear"], color: "Lime" },
  { id: "w-em1-strt-engine-nord", label: "STRT.50", name: "EM1 pin 9 → starter solenoid (Nord engine pigtail)", circuit: "c-starting", from: { component: "em1", terminal: "pin-9" }, to: { component: "starter", terminal: "50" }, gaugeClass: "high", route: ["engine-rear"], color: "Lime" },

  // =========================================================================
  // IGNITION
  // =========================================================================
  { id: "w-ign-30", label: "IGN.30.+B", name: "Battery feed to ignition switch", circuit: "c-ignition", from: { component: "rtmr-const", terminal: "BUS" }, to: { component: "ign-switch", terminal: "30" }, gaugeClass: "medium", route: ["engine-front", "dash"], via: ["bh1"], color: "Red" },
  { id: "w-ignmain-trg", label: "IGN.MAIN.TRG", name: "Ignition RUN → main relay coil", circuit: "c-ignition", from: { component: "ign-switch", terminal: "15" }, to: { component: "rly-ignmain", terminal: "85" }, gaugeClass: "signal", route: ["dash", "engine-front"], via: ["bh1"], color: "Orange/Black" },
  { id: "w-ignmain-30", label: "IGN.MAIN.+B", name: "Battery to ignition main relay common", circuit: "c-ignition", from: { component: "rtmr-const", terminal: "BUS" }, to: { component: "rly-ignmain", terminal: "30" }, gaugeClass: "feed", route: ["engine-front"], color: "Orange" },
  // === EM1 pin 1 — +12V ignition supply (chassis side + engine-nord side) ===
  { id: "w-em1-pwr-chassis", label: "EM1.PWR", name: "Ignition bus → EM1 pin 1 (+12V supply to whichever engine is fitted)", circuit: "c-ignition", from: { component: "rtmr-ign", terminal: "f-ign-1" }, to: { component: "em1", terminal: "pin-1" }, gaugeClass: "high", route: ["engine-front", "engine-rear"], color: "Red/Black", note: "Chassis side of the EM1 pin 1 split. Sized for worst-case K6+ load (~15 A) so the wire never needs to change at engine swap; today carries Nord coil's ~0.5 A. The fuse can stay 10 A today and bump to 20 A at swap day — wire ampacity (~25 A) handles either." },
  { id: "w-em1-pwr-engine-nord", label: "EM1.COIL", name: "EM1 pin 1 → coil + (Nord engine module's pigtail)", circuit: "c-ignition", from: { component: "em1", terminal: "pin-1" }, to: { component: "coil", terminal: "15" }, gaugeClass: "high", route: ["engine-rear"], color: "Red/Black", note: "Engine-side of EM1 pin 1, owned by engine-nord module. Detaches with the engine when EM1 is unplugged. The 155 TS variant of this wire (em1.pin-1 → k6plus-ecu.+12V) lives in engine-155ts and is future." },
  { id: "w-coil-dist", label: "COIL.1", name: "Coil − to distributor (engine-internal, doesn't cross EM1)", circuit: "c-ignition", from: { component: "coil", terminal: "1" }, to: { component: "dist", terminal: "1" }, gaugeClass: "signal", route: ["engine-rear"], color: "Green/Black", note: "Entirely within the Nord engine assembly — no chassis-side termination. Deleted from the model at the 155 TS swap (no distributor)." },

  // =========================================================================
  // HEADLIGHTS  (PDM, relay-driven, ignition-gated)
  // =========================================================================
  // Headlight switch constant feed (so HIGH + PARK override work key-off)
  { id: "w-hl-in", label: "HL.+B", name: "Constant bus → headlight switch 30 in (period architecture: dash switch on constant battery)", circuit: "c-headlights", from: { component: "rtmr-const", terminal: "f-con-5" }, to: { component: "sw-headlight", terminal: "30" }, gaugeClass: "medium", route: ["engine-front", "dash"], via: ["bh1"], color: "Red", note: "Period-correct: dash headlight switch lives on the constant bus. HIGH beam selection (lever down at headlights notch) needs no ignition — emergency lighting / 'you forgot' indicator. PARK detent override needs no ignition — roadside parking compliance (trafikkreglene § 17). 'medium' gauge gives headroom for the ~2 A PARK-override lamp current and silences the validator's first-fuse-on-circuit heuristic (the actual protecting fuse is f-con-5 @ 5 A)." },
  // Beam-coil triggers (direct from sw-headlight outputs, no intermediate switch)
  { id: "w-hl-lo-trg", label: "HL.LO.TRG", name: "Headlight switch LOW → low-beam relay coil", circuit: "c-headlights", from: { component: "sw-headlight", terminal: "56b" }, to: { component: "rly-low", terminal: "86" }, gaugeClass: "signal", route: ["dash", "engine-front"], via: ["bh2"], color: "Blue/Black" },
  { id: "w-hl-hi-trg", label: "HL.HI.TRG", name: "Headlight switch HIGH → high-beam relay coil (OR'd with flash at coil)", circuit: "c-headlights", from: { component: "sw-headlight", terminal: "56a" }, to: { component: "rly-high", terminal: "86" }, gaugeClass: "signal", route: ["dash", "engine-front"], via: ["bh2"], color: "Blue" },
  // Low-beam common: ign-gated via dedicated fuse — what makes 'set LOW and forget' work (low dies with key)
  { id: "w-hl-lo-com", label: "HL.LO.COM.+I", name: "Ignition bus → low-beam relay common (PDM external common wire — bypasses PDM main input)", circuit: "c-headlights", from: { component: "rtmr-ign", terminal: "f-ign-6" }, to: { component: "rly-low", terminal: "30" }, gaugeClass: "high", route: ["engine-front"], color: "Blue/Black", note: "Carries the actual low-beam current (~10 A peak). Routes from rtmr-ign (ign-bus) DIRECTLY to rly-low.30 (relay common terminal in the PDM cavity), bypassing the PDM's main constant input. This is what gates LOW by ignition while leaving HIGH (whose common comes off the PDM main input = constant) key-independent. Adds ~10 A peak to the ign-main relay load — well within its 35 A rating but worth noting." },
  // Column flash-to-pass: separate switch, its own constant feed, OR'd into high coil
  { id: "w-flash-in", label: "FLSH.+B", name: "Constant bus → column flash switch (key-independent flash-to-pass)", circuit: "c-headlights", from: { component: "rtmr-const", terminal: "f-con-5" }, to: { component: "sw-flash", terminal: "in" }, gaugeClass: "signal", route: ["engine-front", "dash"], via: ["bh1"], color: "Red", note: "Shares fuse f-con-5 with the HL switch input (same constant-bus + headlights circuit grouping; coil-current-only on this leg)." },
  { id: "w-flash-out", label: "FLSH.OUT", name: "Column flash → high-beam relay coil (OR'd with HL switch HIGH at the coil)", circuit: "c-headlights", from: { component: "sw-flash", terminal: "out" }, to: { component: "rly-high", terminal: "86" }, gaugeClass: "signal", route: ["dash", "engine-front"], via: ["bh2"], color: "Blue", note: "Both sw-flash.out and sw-headlight.56a feed the same high-coil terminal (86). Both sources are constant-fed; whichever switch closes first energises the coil. No diode needed (no back-feed risk since both sources are tied to the same constant bus via separate switch contacts that open cleanly)." },
  // PARK key-off override: parking lights stay on with key removed, OR'd at the lamp node with the ign-auto-feed
  { id: "w-park-override-fr", label: "POS.PARK.OVR.F", name: "HL switch PARK → front position lamp (key-off parking override)", circuit: "c-position", from: { component: "sw-headlight", terminal: "58" }, to: { component: "park-fl", terminal: "58" }, gaugeClass: "low", route: ["dash", "engine-front"], via: ["bh2", "bh4"], color: "Yellow", note: "When the rotary is at PARK (key on or off), this leg energises the front parking lamp directly from the constant bus via sw-headlight. With the key on, the ign-auto-feed (w-pos-front) drives the same lamp node — OR'd. Diode d-park-ign-iso on the ign-feed side prevents the override from back-feeding the ign bus when the key is off. Carries ~2 A continuous (both front parking lamps via the L→R jumper). Crosses bh2 (firewall, low-current OUT side) then bh4 (front-clip plug) — same firewall path as the beam triggers." },
  { id: "w-park-override-rear", label: "POS.PARK.OVR.R", name: "HL switch PARK → rear position lamp (key-off parking override)", circuit: "c-position", from: { component: "sw-headlight", terminal: "58" }, to: { component: "tail-rl", terminal: "58" }, gaugeClass: "low", route: ["dash", "engine-front", "rear"], via: ["bh2", "bh3"], color: "Gray", note: "Companion to w-park-override-fr — feeds rear tails via the L→R jumper. OR'd with w-pos-rear-L at tail-rl.58; diode d-park-ign-iso-rear isolates the ign-feed side. Carries ~2 A continuous (both rear tails). Crosses bh2 (firewall, low-current OUT side) then bh3 (rear-boot plug)." },
  { id: "w-hl-lo-L", label: "HL.LO.OUT.L", name: "Low beam LEFT", circuit: "c-headlights", from: { component: "pdm", terminal: "f-pdm-1" }, to: { component: "hl-L", terminal: "56b" }, gaugeClass: "high", route: ["engine-front"], via: ["bh4"], color: "Blue/Black" },
  { id: "w-hl-lo-R", label: "HL.LO.OUT.R", name: "Low beam RIGHT", circuit: "c-headlights", from: { component: "pdm", terminal: "f-pdm-2" }, to: { component: "hl-R", terminal: "56b" }, gaugeClass: "high", route: ["engine-front"], via: ["bh4"], color: "Blue/Black" },
  { id: "w-hl-hi-L", label: "HL.HI.OUT.L", name: "High beam LEFT", circuit: "c-headlights", from: { component: "pdm", terminal: "f-pdm-3" }, to: { component: "hl-L", terminal: "56a" }, gaugeClass: "high", route: ["engine-front"], via: ["bh4"], color: "Blue" },
  { id: "w-hl-hi-R", label: "HL.HI.OUT.R", name: "High beam RIGHT", circuit: "c-headlights", from: { component: "pdm", terminal: "f-pdm-4" }, to: { component: "hl-R", terminal: "56a" }, gaugeClass: "high", route: ["engine-front"], via: ["bh4"], color: "Blue" },
  { id: "w-hl-tell", label: "HL.HI.TELL", name: "High beam → blue tell-tale", circuit: "c-headlights", from: { component: "rly-high", terminal: "87" }, to: { component: "wl-main", terminal: "in" }, gaugeClass: "signal", route: ["engine-front", "dash"], via: ["bh2"], color: "Blue" },
  { id: "w-hl-L-gnd", label: "HL.GND.L", name: "Headlight LEFT ground", circuit: "c-headlights", from: { component: "hl-L", terminal: "g" }, to: { component: "gnd-front", terminal: "g" }, gaugeClass: "high", route: ["engine-front"], color: "Black" },
  { id: "w-hl-R-gnd", label: "HL.GND.R", name: "Headlight RIGHT ground", circuit: "c-headlights", from: { component: "hl-R", terminal: "g" }, to: { component: "gnd-front", terminal: "g" }, gaugeClass: "high", route: ["engine-front"], color: "Black" },

  // =========================================================================
  // POSITION / TAIL / PLATE (constant bus)
  // =========================================================================
  { id: "w-pos-front", label: "POS.OUT.F", name: "Ign bus → front position (running light; jumpers L→R at the lamp)", circuit: "c-position", from: { component: "rtmr-ign", terminal: "f-ign-10" }, to: { component: "park-fl", terminal: "58" }, gaugeClass: "medium", route: ["engine-front"], via: ["bh4"], color: "Yellow", diodes: ["d-park-ign-iso"], note: "Position lamps run as IGNITION-on running lights (no switch needed). OR'd at park-fl.58 with the PARK-override leg (w-park-override-fr) from sw-headlight.58; the inline Schottky d-park-ign-iso prevents the override from back-feeding the ign bus when the key is off and PARK is engaged." },
  { id: "w-pos-fr", label: "POS.FRONT.JMP", name: "Front position jumper LEFT → RIGHT (piggyback at the lamp)", circuit: "c-position", from: { component: "park-fl", terminal: "58" }, to: { component: "park-fr", terminal: "58" }, gaugeClass: "medium", route: ["engine-front"], slackMm: 1000, color: "Yellow", note: "Same node as the LH lamp — jumper instead of a second parallel feed through the firewall. ~1.3 m across the front panel (car width 1580 / track 1324)." },
  { id: "w-pos-rear-L", label: "POS.REAR.L", name: "Ign bus → rear LEFT tail (running light)", circuit: "c-position", from: { component: "rtmr-ign", terminal: "f-ign-10" }, to: { component: "tail-rl", terminal: "58" }, gaugeClass: "medium", route: ["engine-front", "dash", "rear"], via: ["bh3"], color: "Gray", diodes: ["d-park-ign-iso-rear"], note: "Rear tails on the ignition running-light feed (on with the key). OR'd with the PARK-override leg (w-park-override-rear) at tail-rl.58; inline Schottky d-park-ign-iso-rear blocks back-feed into the ign bus when PARK is engaged key-off." },
  { id: "w-pos-rear-R", label: "POS.REAR.R", name: "Rear LEFT → rear RIGHT tail (jumper)", circuit: "c-position", from: { component: "tail-rl", terminal: "58" }, to: { component: "tail-rr", terminal: "58" }, gaugeClass: "medium", route: ["rear"], slackMm: 1000, color: "Gray", note: "~1.3 m across the rear panel (car width)." },
  { id: "w-plate", label: "PLATE.L", name: "Position → number-plate light LEFT", circuit: "c-position", from: { component: "tail-rl", terminal: "58" }, to: { component: "plate", terminal: "58" }, gaugeClass: "low", route: ["rear"], color: "Yellow" },
  { id: "w-plate-r", label: "PLATE.R", name: "Position → number-plate light RIGHT", circuit: "c-position", from: { component: "tail-rr", terminal: "58" }, to: { component: "plate-r", terminal: "58" }, gaugeClass: "low", route: ["rear"], color: "Yellow" },
  { id: "w-tail-L-gnd", label: "TAIL.GND.L", name: "Rear LEFT lamp ground", circuit: "c-position", from: { component: "tail-rl", terminal: "g" }, to: { component: "gnd-rear", terminal: "g" }, gaugeClass: "medium", route: ["rear"], color: "Black" },
  { id: "w-tail-R-gnd", label: "TAIL.GND.R", name: "Rear RIGHT lamp ground", circuit: "c-position", from: { component: "tail-rr", terminal: "g" }, to: { component: "gnd-rear", terminal: "g" }, gaugeClass: "medium", route: ["rear"], color: "Black" },
  { id: "w-plate-gnd", label: "PLATE.GND.L", name: "Plate light LEFT ground", circuit: "c-position", from: { component: "plate", terminal: "g" }, to: { component: "gnd-rear", terminal: "g" }, gaugeClass: "low", route: ["rear"], color: "Black" },
  { id: "w-plate-r-gnd", label: "PLATE.GND.R", name: "Plate light RIGHT ground", circuit: "c-position", from: { component: "plate-r", terminal: "g" }, to: { component: "gnd-rear", terminal: "g" }, gaugeClass: "low", route: ["rear"], color: "Black" },

  // =========================================================================
  // TURN SIGNALS (relay-driven) + HAZARD
  // =========================================================================
  // Flasher input is no longer a chassis wire — the flasher lives in cavity 5 of
  // rtmr-const (ISO-280 socket, NO-762-LED), so its 49 pin is bussed to the
  // constant input stud internally. Modelled in engine.ts as a static edge
  // (flasher.49 ↔ rtmr-const.BUS). f-con-8 is no longer in the path; freed as
  // a spare fuse slot. See fuses.ts and the cavity note in relays.ts.
  { id: "w-flasher-gnd", label: "FLSH.31", name: "Flasher cavity → engine ground (the cavity 85 pin needs an explicit ground — was case-grounded when external)", circuit: "c-turn", from: { component: "flasher", terminal: "31" }, to: { component: "gnd-eng", terminal: "g" }, gaugeClass: "signal", route: ["engine-front"], color: "Black", note: "Flasher moved from external bracket (where the metal case + dash-mount bracket grounded the unit) into an ISO-280 cavity in rtmr-const. The cavity has no chassis-bond — the ground pin needs a real wire. Run from the cavity's 85 pin to the engine-bay ground stud (same stud as gnd-eng)." },
  { id: "w-turn-sw-feed", label: "TURN.SW.+I", name: "Ignition bus → turn switch (coil select)", circuit: "c-turn", from: { component: "rtmr-ign", terminal: "f-ign-4" }, to: { component: "sw-turn", terminal: "in" }, gaugeClass: "signal", route: ["engine-front", "dash"], via: ["bh1"], color: "Yellow/Black" },
  { id: "w-turnL-trg", label: "TURN.L.TRG", name: "Turn switch LEFT → turn-L relay coil", circuit: "c-turn", from: { component: "sw-turn", terminal: "L" }, to: { component: "rly-turnL", terminal: "85" }, gaugeClass: "signal", route: ["dash", "engine-front"], via: ["bh2"], color: "Black" },
  { id: "w-turnR-trg", label: "TURN.R.TRG", name: "Turn switch RIGHT → turn-R relay coil", circuit: "c-turn", from: { component: "sw-turn", terminal: "R" }, to: { component: "rly-turnR", terminal: "85" }, gaugeClass: "signal", route: ["dash", "engine-front"], via: ["bh2"], color: "Gray/Black" },
  { id: "w-turnL-30", label: "TURN.L.COM", name: "Flasher (flashing) → turn-L relay common", circuit: "c-turn", from: { component: "flasher", terminal: "49a" }, to: { component: "rly-turnL", terminal: "30" }, gaugeClass: "medium", route: ["engine-front"], color: "Yellow/Black", note: "Flasher AND both turn relays all sit in rtmr-const cavities now — this is a short jumper between cavity 5's 87-pin (flasher output) and cavity 1's 30-pin (turn-L common), wired across the RTMR back panel. No bulkhead crossing." },
  { id: "w-turnR-30", label: "TURN.COM.JMP", name: "Turn-L common → turn-R common (piggyback; same flasher node)", circuit: "c-turn", from: { component: "rly-turnL", terminal: "30" }, to: { component: "rly-turnR", terminal: "30" }, gaugeClass: "medium", route: ["engine-front"], color: "Yellow/Black", note: "Both relay commons share the flasher output — one jumper, no parallel run." },
  { id: "w-turnL-fr", label: "TURN.L.OUT.F", name: "Turn-L relay → front LEFT", circuit: "c-turn", from: { component: "rly-turnL", terminal: "87" }, to: { component: "turn-fl", terminal: "L" }, gaugeClass: "medium", route: ["engine-front"], via: ["bh4"], color: "Black" },
  { id: "w-turnL-rr", label: "TURN.L.OUT.R", name: "Turn-L relay → rear LEFT", circuit: "c-turn", from: { component: "rly-turnL", terminal: "87" }, to: { component: "turn-rl", terminal: "L" }, gaugeClass: "medium", route: ["engine-front", "dash", "rear"], via: ["bh3"], color: "Violet" },
  { id: "w-turnR-fr", label: "TURN.R.OUT.F", name: "Turn-R relay → front RIGHT", circuit: "c-turn", from: { component: "rly-turnR", terminal: "87" }, to: { component: "turn-fr", terminal: "R" }, gaugeClass: "medium", route: ["engine-front"], via: ["bh4"], color: "Gray/Black" },
  { id: "w-turnR-rr", label: "TURN.R.OUT.R", name: "Turn-R relay → rear RIGHT", circuit: "c-turn", from: { component: "rly-turnR", terminal: "87" }, to: { component: "turn-rr", terminal: "R" }, gaugeClass: "medium", route: ["engine-front", "dash", "rear"], via: ["bh3"], color: "Blue" },
  { id: "w-side-L", label: "SIDE.L", name: "Front turn LEFT → side repeater LEFT (piggyback at the front)", circuit: "c-turn", from: { component: "turn-fl", terminal: "L" }, to: { component: "side-l", terminal: "in" }, gaugeClass: "low", route: ["engine-front"], color: "Black", note: "Repeater jumps off the front indicator — same node, no separate feed through BH4." },
  { id: "w-side-R", label: "SIDE.R", name: "Front turn RIGHT → side repeater RIGHT (piggyback at the front)", circuit: "c-turn", from: { component: "turn-fr", terminal: "R" }, to: { component: "side-r", terminal: "in" }, gaugeClass: "low", route: ["engine-front"], color: "Gray/Black", note: "Repeater jumps off the front indicator — same node, no separate feed through BH4." },
  { id: "w-side-L-gnd", label: "SIDE.GND.L", name: "Side marker LEFT ground", circuit: "c-turn", from: { component: "side-l", terminal: "g" }, to: { component: "gnd-front", terminal: "g" }, gaugeClass: "low", route: ["engine-front"], color: "Black" },
  { id: "w-side-R-gnd", label: "SIDE.GND.R", name: "Side marker RIGHT ground", circuit: "c-turn", from: { component: "side-r", terminal: "g" }, to: { component: "gnd-front", terminal: "g" }, gaugeClass: "low", route: ["engine-front"], color: "Black" },
  { id: "w-tell-L", label: "TURN.TELL.L", name: "Turn-L output → green tell-tale (via diode)", circuit: "c-turn", from: { component: "rly-turnL", terminal: "87" }, to: { component: "wl-turn", terminal: "in" }, gaugeClass: "signal", route: ["engine-front", "dash"], via: ["bh2"], diodes: ["d-tell-L"], color: "Green" },
  { id: "w-tell-R", label: "TURN.TELL.R", name: "Turn-R output → green tell-tale (via diode)", circuit: "c-turn", from: { component: "rly-turnR", terminal: "87" }, to: { component: "wl-turn", terminal: "in" }, gaugeClass: "signal", route: ["engine-front", "dash"], via: ["bh2"], diodes: ["d-tell-R"], color: "Green" },
  { id: "w-tell-gnd", label: "TURN.TELL.GND", name: "Turn tell-tale ground", circuit: "c-turn", from: { component: "wl-turn", terminal: "g" }, to: { component: "gnd-dash", terminal: "g" }, gaugeClass: "signal", route: ["dash"], color: "Black" },
  // hazard
  { id: "w-haz-in", label: "HAZ.+B", name: "Constant bus → hazard switch (coil supply)", circuit: "c-hazard", from: { component: "rtmr-const", terminal: "f-con-1" }, to: { component: "sw-hazard", terminal: "30" }, gaugeClass: "signal", route: ["engine-front", "dash"], via: ["bh1"], color: "Olive" },
  { id: "w-haz-L-trg", label: "HAZ.L.TRG", name: "Hazard → turn-L relay coil (via diode)", circuit: "c-hazard", from: { component: "sw-hazard", terminal: "L" }, to: { component: "rly-turnL", terminal: "85" }, gaugeClass: "signal", route: ["dash", "engine-front"], via: ["bh2"], diodes: ["d-haz-L"], color: "Olive/Black" },
  { id: "w-haz-R-trg", label: "HAZ.R.TRG", name: "Hazard → turn-R relay coil (via diode)", circuit: "c-hazard", from: { component: "sw-hazard", terminal: "R" }, to: { component: "rly-turnR", terminal: "85" }, gaugeClass: "signal", route: ["dash", "engine-front"], via: ["bh2"], diodes: ["d-haz-R"], color: "Olive/Black" },

  // =========================================================================
  // BRAKE / REVERSE
  // =========================================================================
  { id: "w-brake-in", label: "BRK.+B", name: "Constant bus → brake switch", circuit: "c-brake", from: { component: "rtmr-const", terminal: "f-con-3" }, to: { component: "sw-brake", terminal: "in" }, gaugeClass: "medium", route: ["engine-front", "engine-rear"], color: "White" },
  { id: "w-brake-L", label: "BRK.OUT.L", name: "Brake switch → rear stop LEFT", circuit: "c-brake", from: { component: "sw-brake", terminal: "out" }, to: { component: "tail-rl", terminal: "54" }, gaugeClass: "medium", route: ["engine-rear", "dash", "rear"], via: ["bh3"], color: "White" },
  { id: "w-brake-R", label: "BRK.JMP", name: "Rear stop LEFT → rear stop RIGHT (piggyback at the lamp)", circuit: "c-brake", from: { component: "tail-rl", terminal: "54" }, to: { component: "tail-rr", terminal: "54" }, gaugeClass: "medium", route: ["rear"], slackMm: 1000, color: "White", note: "Both stops share the brake-switch output — jumper at the rear (~1.3 m across the rear panel), one feed through BH3." },
  // --- Future-provisioned brake-switch redundancy + brake-failure lamp ----
  { id: "w-brake-in-2", label: "BRK.+B.JMP", name: "Brake-switch INPUT jumper for the second (parallel) pressure switch", circuit: "c-brake", from: { component: "sw-brake", terminal: "in" }, to: { component: "sw-brake-2", terminal: "in" }, gaugeClass: "medium", route: ["engine-rear"], future: true, color: "White", note: "Short local jumper at the master cylinder — branches the existing brake-switch feed to a second switch in parallel. Pre-run today with a sealed cap at the sw-brake-2 end; plug-in when the second hydraulic pressure switch is fitted." },
  { id: "w-brake-out-2", label: "BRK.OUT.JMP", name: "Brake-switch OUTPUT jumper for the second (parallel) pressure switch", circuit: "c-brake", from: { component: "sw-brake-2", terminal: "out" }, to: { component: "sw-brake", terminal: "out" }, gaugeClass: "medium", route: ["engine-rear"], future: true, color: "White", note: "Short local jumper at the master cylinder — joins the second switch's output back to the existing brake-lamp feed. Pre-run with a sealed cap until sw-brake-2 is fitted." },
  // w-wlbrake-feed / w-wlbrake-sense / w-brakediff-gnd DROPPED 2026-05-31 —
  // the brake-failure warning lamp (wl-brake) + diff switch (sw-brake-diff)
  // were dropped from the model since the user's 1969 Giulia GT 1300 Junior
  // dashboard has no brake-failure warning lamp.
  // Heater-fan tell-tale (RISCALD) signal — taps the gate-relay coil node
  // (rly-fan.86, post-diode-OR) so the lamp lights whenever sw-heaterfan is
  // at LOW or HIGH, regardless of which fan-adapter (2-wire or 3-wire) is
  // fitted downstream. Mounted inside g-speedo per Veglia layout.
  { id: "w-riscald-sig", label: "RISCALD.SIG", name: "Heater-fan relay coil → RISCALD tell-tale (in g-speedo)", circuit: "c-cooling", from: { component: "rly-fan", terminal: "85" }, to: { component: "wl-heater-fan", terminal: "s" }, gaugeClass: "signal", route: ["engine-front", "dash"], via: ["bh1"], color: "Lime/Pink", note: "Taps the gate-relay coil-trigger node (post the 2× diode-OR from sw-heaterfan.high + sw-heaterfan.low) so the speedo's RISCALD tell-tale lights whenever the heater fan is being signalled. Lamp grounds via the speedo housing (no dedicated ground wire)." },
  { id: "w-rev-in", label: "REV.+I", name: "Ignition bus → reverse switch", circuit: "c-reverse", from: { component: "rtmr-ign", terminal: "f-ign-7" }, to: { component: "sw-reverse", terminal: "in" }, gaugeClass: "low", route: ["engine-front", "engine-rear"], color: "White" },
  { id: "w-rev-out", label: "REV.OUT", name: "Reverse switch → reverse lamp", circuit: "c-reverse", from: { component: "sw-reverse", terminal: "out" }, to: { component: "reverse", terminal: "in" }, gaugeClass: "low", route: ["engine-rear", "dash", "rear"], via: ["bh3"], color: "Blue" },

  // =========================================================================
  // INSTRUMENTS / SENDERS / WARNING
  // =========================================================================
  { id: "w-g-fuel-i", label: "GAUGE.+I", name: "Ignition bus → gauges feed", circuit: "c-instruments", from: { component: "rtmr-ign", terminal: "f-ign-2" }, to: { component: "g-fuel", terminal: "+" }, gaugeClass: "signal", route: ["engine-front", "dash"], via: ["bh1"], color: "Pink" },
  // Veglia bi-metal fuel gauge heater loop — TWO wires (out + back) between
  // gauge and sender. PHYSICAL routing: dash → BH1 (firewall) → main-loom
  // transit → BH3 → rear (under-floor). Both connectors annotated in `via`
  // so the connector audit + validator reflect true cavity pressure.
  // Distinct IDs from w-fuel-out (the fuel-relay output to the pump, line
  // ~290 below). See ARCHITECTURE.md § Dash gauge architecture.
  { id: "w-fuel-loop-out", label: "FUEL.LOOP.OUT", name: "Fuel gauge heater-loop OUT → tank sender", circuit: "c-instruments", from: { component: "g-fuel", terminal: "out" }, to: { component: "snd-fuel", terminal: "in" }, gaugeClass: "signal", route: ["dash", "engine-front", "rear"], via: ["bh1", "bh3"], color: "Yellow/Black" },
  { id: "w-fuel-loop-back", label: "FUEL.LOOP.BACK", name: "Tank sender → fuel gauge heater-loop BACK", circuit: "c-instruments", from: { component: "snd-fuel", terminal: "out" }, to: { component: "g-fuel", terminal: "back" }, gaugeClass: "signal", route: ["rear", "engine-front", "dash"], via: ["bh3", "bh1"], color: "Yellow/Black" },
  // === EM1 pin 4 — coolant temp signal ===
  { id: "w-em1-tsig-chassis", label: "TEMP.SIG", name: "EM1 pin 4 → temp gauge", circuit: "c-instruments", from: { component: "em1", terminal: "pin-4" }, to: { component: "g-temp", terminal: "s" }, gaugeClass: "signal", route: ["engine-rear", "dash"], via: ["bh1"], color: "White/Black" },
  { id: "w-em1-tsig-engine-nord", label: "TEMP.S", name: "Nord temp sender → EM1 pin 4", circuit: "c-instruments", from: { component: "snd-temp", terminal: "s" }, to: { component: "em1", terminal: "pin-4" }, gaugeClass: "signal", route: ["engine-rear"], color: "White/Black" },
  // === EM1 pin 6 — oil pressure gauge ===
  { id: "w-em1-osig-chassis", label: "OILP.SIG", name: "EM1 pin 6 → oil-pressure gauge", circuit: "c-instruments", from: { component: "em1", terminal: "pin-6" }, to: { component: "g-oil", terminal: "s" }, gaugeClass: "signal", route: ["engine-rear", "dash"], via: ["bh1"], color: "Pink", note: "Oil-pressure GAUGE is a modern add — factory '69 had only the warning-lamp switch. Pink to sit with the instruments cluster." },
  { id: "w-em1-osig-engine-nord", label: "OIL.S", name: "Nord oil-pressure sender → EM1 pin 6", circuit: "c-instruments", from: { component: "snd-oil", terminal: "s" }, to: { component: "em1", terminal: "pin-6" }, gaugeClass: "signal", route: ["engine-rear"], color: "Pink" },
  // === EM1 pin 7 — oil pressure warning lamp ===
  { id: "w-em1-owl-chassis", label: "OIL.WL", name: "EM1 pin 7 → oil-pressure warning lamp", circuit: "c-instruments", from: { component: "em1", terminal: "pin-7" }, to: { component: "wl-oil", terminal: "s" }, gaugeClass: "signal", route: ["engine-rear", "dash"], via: ["bh1"], color: "Yellow/Black" },
  { id: "w-em1-owl-engine-nord", label: "OIL.SW", name: "Nord oil-pressure switch → EM1 pin 7", circuit: "c-instruments", from: { component: "sw-oillight", terminal: "s" }, to: { component: "em1", terminal: "pin-7" }, gaugeClass: "signal", route: ["engine-rear"], color: "Yellow/Black" },
  // EM1 pin 3 (tach signal): NO WIRE. Tach is mechanical (cable from cam/dist
  // today; gear-adapter on 155 TS at swap day — both engines drive a mechanical
  // tach cable). Pin 3 reserved as spare. See g-tach component note.
  { id: "w-wl-i", label: "WL.+I", name: "Gauges feed → warning lamps (jumper at the dash)", circuit: "c-instruments", from: { component: "g-fuel", terminal: "+" }, to: { component: "wl-oil", terminal: "+" }, gaugeClass: "signal", route: ["dash"], color: "Pink", note: "Warning lamps jumper off the gauges feed at the dash (both on the instruments fuse) — frees an ign slot for the accessory circuit, no parallel run." },
  { id: "w-wl-charge", label: "WL.CHG.+I", name: "Warning-lamp feed jumper: wl-oil → wl-charge (so the charge lamp can light)", circuit: "c-instruments", from: { component: "wl-oil", terminal: "+" }, to: { component: "wl-charge", terminal: "+" }, gaugeClass: "signal", route: ["dash"], color: "Pink", note: "Without this jumper the charge warning lamp has no feed → alternator can't self-excite. Period-correct daisy-chain off the gauges instrument fuse." },
  // === DASH ILLUMINATION via dl boundary connector ===
  // Old direct-to-instr-pwm wiring replaced 2026-05-29. instr-pwm now lives
  // in the dim-adapter module behind dl; chassis loom carries 4-pin universal
  // (12V via diode-OR + GND + 2 signals) to dl. Supports both PWM (today)
  // and passthrough (no-PWM, full brightness in either DIM/BRIGHT position)
  // via adapter swap. DASH GAUGE illumination ONLY — int-light unchanged.
  // Chassis-side wires (dash zone, no bulkhead crossing):
  { id: "w-instr-or-dim", label: "ILL.OR.DIM", name: "Switch DIM → dl pin 1 (diode-OR leg D1)", circuit: "c-instruments", from: { component: "sw-instr", terminal: "dim" }, to: { component: "dl", terminal: "pin-1" }, gaugeClass: "signal", route: ["dash"], diodes: ["d-instr-or-dim"], color: "Tan" },
  { id: "w-instr-or-brt", label: "ILL.OR.BRT", name: "Switch BRIGHT → dl pin 1 (diode-OR leg D2)", circuit: "c-instruments", from: { component: "sw-instr", terminal: "bright" }, to: { component: "dl", terminal: "pin-1" }, gaugeClass: "signal", route: ["dash"], diodes: ["d-instr-or-brt"], color: "Tan" },
  { id: "w-instr-sig-dim", label: "ILL.SIG.DIM", name: "Switch DIM → dl pin 4 (DIM signal direct, no diode)", circuit: "c-instruments", from: { component: "sw-instr", terminal: "dim" }, to: { component: "dl", terminal: "pin-4" }, gaugeClass: "signal", route: ["dash"], color: "Tan" },
  { id: "w-instr-sig-brt", label: "ILL.SIG.BRT", name: "Switch BRIGHT → dl pin 3 (BRIGHT signal direct, no diode)", circuit: "c-instruments", from: { component: "sw-instr", terminal: "bright" }, to: { component: "dl", terminal: "pin-3" }, gaugeClass: "signal", route: ["dash"], color: "Tan" },
  { id: "w-dl-gnd", label: "ILL.GND", name: "Local gnd-dash → dl pin 2 (panel-light ground)", circuit: "c-instruments", from: { component: "gnd-dash", terminal: "g" }, to: { component: "dl", terminal: "pin-2" }, gaugeClass: "signal", route: ["dash"], color: "Black" },
  // Adapter-internal wires (dim-adapter module — behind dl, PWM variant):
  { id: "w-da-gnd", label: "DA.GND", name: "dl pin 2 → instr-pwm ground reference", circuit: "c-instruments", from: { component: "dl", terminal: "pin-2" }, to: { component: "instr-pwm", terminal: "g" }, gaugeClass: "signal", route: ["dash"], module: "dim-adapter", color: "Black" },
  { id: "w-da-hi", label: "DA.HI", name: "dl pin 3 → instr-pwm BRIGHT preset (HI input)", circuit: "c-instruments", from: { component: "dl", terminal: "pin-3" }, to: { component: "instr-pwm", terminal: "hi" }, gaugeClass: "signal", route: ["dash"], module: "dim-adapter", color: "Tan" },
  { id: "w-da-lo", label: "DA.LO", name: "dl pin 4 → instr-pwm DIM preset (LO input)", circuit: "c-instruments", from: { component: "dl", terminal: "pin-4" }, to: { component: "instr-pwm", terminal: "lo" }, gaugeClass: "signal", route: ["dash"], module: "dim-adapter", color: "Tan" },
  { id: "w-ill-out", label: "ILL.OUT", name: "instr-pwm output → panel illumination (single circuit, daisy-chains all gauges)", circuit: "c-instruments", from: { component: "instr-pwm", terminal: "out" }, to: { component: "g-fuel", terminal: "ill" }, gaugeClass: "signal", route: ["dash"], module: "dim-adapter", color: "Tan" },
  { id: "w-g-gnd", label: "GAUGE.GND", name: "Gauges ground", circuit: "c-instruments", from: { component: "g-fuel", terminal: "g" }, to: { component: "gnd-dash", terminal: "g" }, gaugeClass: "signal", route: ["dash"], color: "Black" },
  // === EM1 pin 5 — SPARE (was coolant temp ground until 2026-05-31; snd-temp is now case-grounded via engine block per factory spec) ===
  // === EM1 pin 2 — engine ground return (CHASSIS side always; Nord doesn't use the engine side — coil case-grounds; 155 uses it for ECU clean ground) ===
  { id: "w-em1-egnd-chassis", label: "EM1.GND", name: "EM1 pin 2 → engine-bay ground stud (clean ground for ECU/amps — 155 only; Nord leaves engine-side capped)", circuit: "c-power", from: { component: "em1", terminal: "pin-2" }, to: { component: "gnd-eng", terminal: "g" }, gaugeClass: "high", route: ["engine-front"], color: "Black", note: "Always present on the chassis side. Nord engine module doesn't connect to it (coil case-grounds via its mount); 155 engine module wires ECU/amps grounds to this pin for a clean ground return separate from the noisy engine-block bond." },

  // =========================================================================
  // ENGINE-155TS module internal wires — all FUTURE (only active when fitted)
  // =========================================================================
  // EM1 engine-side (155): each pin to its K6+ kit component
  { id: "w-em1-pwr-engine-155", label: "EM1.ECU+", name: "EM1 pin 1 → K6+ ECU +12V (155 engine module pigtail)", circuit: "c-ignition", from: { component: "em1", terminal: "pin-1" }, to: { component: "k6plus-ecu", terminal: "+12V" }, gaugeClass: "high", route: ["engine-rear"], future: true, color: "Red/Black" },
  { id: "w-em1-egnd-engine-155", label: "EM1.ECUG", name: "EM1 pin 2 → K6+ ECU ground (clean ground return)", circuit: "c-power", from: { component: "em1", terminal: "pin-2" }, to: { component: "k6plus-ecu", terminal: "gnd" }, gaugeClass: "high", route: ["engine-rear"], future: true, color: "Black" },
  // (was w-em1-tach-engine-155 — removed when both engines decided on mechanical
  // tach via cable/gear adapter. ECU has a tach-out terminal but it's unwired
  // in our chassis since the tach is mechanical end-to-end.)
  { id: "w-em1-tsig-engine-155", label: "155.TEMP.S", name: "155 TS temp sender → EM1 pin 4", circuit: "c-instruments", from: { component: "snd-temp-155", terminal: "s" }, to: { component: "em1", terminal: "pin-4" }, gaugeClass: "signal", route: ["engine-rear"], future: true, color: "White/Black" },
  { id: "w-em1-osig-engine-155", label: "155.OIL.S", name: "155 TS oil sender → EM1 pin 6", circuit: "c-instruments", from: { component: "snd-oil-155", terminal: "s" }, to: { component: "em1", terminal: "pin-6" }, gaugeClass: "signal", route: ["engine-rear"], future: true, color: "Pink" },
  { id: "w-em1-owl-engine-155", label: "155.OIL.SW", name: "155 TS oil-pressure switch → EM1 pin 7", circuit: "c-instruments", from: { component: "sw-oillight-155", terminal: "s" }, to: { component: "em1", terminal: "pin-7" }, gaugeClass: "signal", route: ["engine-rear"], future: true, color: "Yellow/Black" },
  { id: "w-em1-altd-engine-155", label: "155.ALT.D+", name: "155 TS alternator D+ → EM1 pin 8", circuit: "c-charging", from: { component: "alternator-155", terminal: "D+" }, to: { component: "em1", terminal: "pin-8" }, gaugeClass: "signal", route: ["engine-rear"], future: true, color: "Green" },
  { id: "w-em1-strt-engine-155", label: "155.STRT.50", name: "EM1 pin 9 → 155 TS starter solenoid trigger", circuit: "c-starting", from: { component: "em1", terminal: "pin-9" }, to: { component: "starter-155", terminal: "50" }, gaugeClass: "high", route: ["engine-rear"], future: true, color: "Lime" },
  { id: "w-em1-fan-engine-155", label: "ECU.FAN", name: "K6+ ECU fan trigger → EM1 pin 10 (optional rly-fan override)", circuit: "c-cooling", from: { component: "k6plus-ecu", terminal: "fan-trg-out" }, to: { component: "em1", terminal: "pin-10" }, gaugeClass: "signal", route: ["engine-rear"], future: true, color: "Lime/White" },
  { id: "w-em1-cts-engine-155", label: "ECU.CTS", name: "K6+ ECU CTS pass-through → EM1 pin 11 (optional secondary temp gauge)", circuit: "c-instruments", from: { component: "k6plus-ecu", terminal: "cts-pass" }, to: { component: "em1", terminal: "pin-11" }, gaugeClass: "signal", route: ["engine-rear"], future: true, color: "White/Yellow" },

  // K6+ kit-internal wires (within engine-155ts module, all FUTURE):
  // ECU drives both ignition amps; amps drive coil packs; sensors feed ECU.
  { id: "w-k6-amp1-pwr", label: "AMP1.+12V", name: "K6+ ECU +12V → amp 1 (kit-internal jumper)", circuit: "c-ignition", from: { component: "k6plus-ecu", terminal: "+12V" }, to: { component: "k6plus-amp-1", terminal: "+12V" }, gaugeClass: "medium", route: ["engine-rear"], future: true, color: "Red" },
  { id: "w-k6-amp2-pwr", label: "AMP2.+12V", name: "K6+ ECU +12V → amp 2 (kit-internal jumper)", circuit: "c-ignition", from: { component: "k6plus-ecu", terminal: "+12V" }, to: { component: "k6plus-amp-2", terminal: "+12V" }, gaugeClass: "medium", route: ["engine-rear"], future: true, color: "Red" },
  { id: "w-k6-amp1-gnd", label: "AMP1.GND", name: "K6+ amp 1 ground → ECU ground (kit-internal)", circuit: "c-ignition", from: { component: "k6plus-amp-1", terminal: "gnd" }, to: { component: "k6plus-ecu", terminal: "gnd" }, gaugeClass: "signal", route: ["engine-rear"], future: true, color: "Black" },
  { id: "w-k6-amp2-gnd", label: "AMP2.GND", name: "K6+ amp 2 ground → ECU ground (kit-internal)", circuit: "c-ignition", from: { component: "k6plus-amp-2", terminal: "gnd" }, to: { component: "k6plus-ecu", terminal: "gnd" }, gaugeClass: "signal", route: ["engine-rear"], future: true, color: "Black" },
  { id: "w-k6-amp1-trg", label: "AMP1.TRG", name: "K6+ ECU coil-1 trigger → amp 1", circuit: "c-ignition", from: { component: "k6plus-ecu", terminal: "coil-1-trg" }, to: { component: "k6plus-amp-1", terminal: "trg-in" }, gaugeClass: "signal", route: ["engine-rear"], future: true, color: "Blue" },
  { id: "w-k6-amp2-trg", label: "AMP2.TRG", name: "K6+ ECU coil-2 trigger → amp 2", circuit: "c-ignition", from: { component: "k6plus-ecu", terminal: "coil-2-trg" }, to: { component: "k6plus-amp-2", terminal: "trg-in" }, gaugeClass: "signal", route: ["engine-rear"], future: true, color: "Violet" },
  { id: "w-k6-coil1-drive", label: "COIL1.DRV", name: "K6+ amp 1 → coil pack 1 +", circuit: "c-ignition", from: { component: "k6plus-amp-1", terminal: "coil-out" }, to: { component: "k6plus-coil-1", terminal: "+" }, gaugeClass: "high", route: ["engine-rear"], future: true, color: "Blue" },
  { id: "w-k6-coil2-drive", label: "COIL2.DRV", name: "K6+ amp 2 → coil pack 2 +", circuit: "c-ignition", from: { component: "k6plus-amp-2", terminal: "coil-out" }, to: { component: "k6plus-coil-2", terminal: "+" }, gaugeClass: "high", route: ["engine-rear"], future: true, color: "Violet" },
  { id: "w-k6-cps-sig", label: "CPS.SIG", name: "Crank position sensor → K6+ ECU", circuit: "c-ignition", from: { component: "k6plus-cps", terminal: "sig" }, to: { component: "k6plus-ecu", terminal: "cps-in" }, gaugeClass: "signal", route: ["engine-rear"], future: true, color: "Grey" },
  { id: "w-k6-cps-5v", label: "CPS.+5V", name: "K6+ ECU 5V ref → CPS", circuit: "c-ignition", from: { component: "k6plus-ecu", terminal: "5V-ref" }, to: { component: "k6plus-cps", terminal: "+5V" }, gaugeClass: "signal", route: ["engine-rear"], future: true, color: "Red/White" },
  { id: "w-k6-cps-gnd", label: "CPS.GND", name: "CPS ground → K6+ ECU ground (kit-internal)", circuit: "c-ignition", from: { component: "k6plus-cps", terminal: "gnd" }, to: { component: "k6plus-ecu", terminal: "gnd" }, gaugeClass: "signal", route: ["engine-rear"], future: true, color: "Black" },
  { id: "w-k6-tps-sig", label: "TPS.SIG", name: "Throttle position sensor → K6+ ECU", circuit: "c-ignition", from: { component: "k6plus-tps", terminal: "sig" }, to: { component: "k6plus-ecu", terminal: "tps-in" }, gaugeClass: "signal", route: ["engine-rear"], future: true, color: "Orange" },
  { id: "w-k6-tps-5v", label: "TPS.+5V", name: "K6+ ECU 5V ref → TPS", circuit: "c-ignition", from: { component: "k6plus-ecu", terminal: "5V-ref" }, to: { component: "k6plus-tps", terminal: "+5V" }, gaugeClass: "signal", route: ["engine-rear"], future: true, color: "Red/White" },
  { id: "w-k6-tps-gnd", label: "TPS.GND", name: "TPS ground → K6+ ECU ground", circuit: "c-ignition", from: { component: "k6plus-tps", terminal: "gnd" }, to: { component: "k6plus-ecu", terminal: "gnd" }, gaugeClass: "signal", route: ["engine-rear"], future: true, color: "Black" },
  { id: "w-k6-oil-ecu", label: "OIL.ECU", name: "155 oil sender → K6+ ECU oil-in (pass-through to dash gauge via pin 6)", circuit: "c-instruments", from: { component: "snd-oil-155", terminal: "s" }, to: { component: "k6plus-ecu", terminal: "oil-in" }, gaugeClass: "signal", route: ["engine-rear"], future: true, color: "Pink" },
  { id: "w-k6-owl-ecu", label: "OWL.ECU", name: "155 oil switch → K6+ ECU oil-warn-in (pass-through to dash lamp via pin 7)", circuit: "c-instruments", from: { component: "sw-oillight-155", terminal: "s" }, to: { component: "k6plus-ecu", terminal: "oil-warn-in" }, gaugeClass: "signal", route: ["engine-rear"], future: true, color: "Yellow/Black" },
  { id: "w-k6-temp-ecu", label: "TEMP.ECU", name: "155 temp sender → K6+ ECU temp-in (kit reads CTS for ignition mapping)", circuit: "c-instruments", from: { component: "snd-temp-155", terminal: "s" }, to: { component: "k6plus-ecu", terminal: "temp-in" }, gaugeClass: "signal", route: ["engine-rear"], future: true, color: "White/Black" },
  // 155 engine HEAVY cables (NOT via EM1 — direct stud-mount, same pattern as Nord)
  { id: "w-alt-155-b", label: "155.CHG.B+", name: "155 alternator B+ → battery (heavy stud cable, NOT via EM1)", circuit: "c-charging", from: { component: "alternator-155", terminal: "B+" }, to: { component: "battery", terminal: "+" }, gaugeClass: "main", route: ["engine-rear", "engine-front", "battery"], module: "engine-155ts", future: true, color: "Red", note: "Bench-built with the 155 TS engine kit loom; battery lug pre-terminated. Detaches with the engine." },
  { id: "w-alt-155-gnd", label: "155.CHG.GND", name: "155 alternator case → engine ground (block bond)", circuit: "c-charging", from: { component: "alternator-155", terminal: "g" }, to: { component: "gnd-eng", terminal: "g" }, gaugeClass: "feed", route: ["engine-rear", "engine-front"], future: true, color: "Black" },
  { id: "w-starter-155-30", label: "155.STRT.30", name: "Battery → 155 starter +30 (heavy stud, NOT via EM1)", circuit: "c-starting", from: { component: "battery", terminal: "+" }, to: { component: "starter-155", terminal: "30" }, gaugeClass: "main", route: ["battery", "engine-front", "engine-rear"], module: "engine-155ts", future: true, color: "Red", note: "Bench-built with the 155 TS engine kit loom; battery lug pre-terminated. Detaches with the engine." },

  // =========================================================================
  // WIPERS / WASHER  (Bosch 2-speed self-park)
  // =========================================================================
  // One signal+ feeds the whole 3-way switch cluster, piggybacked across the three switch commons.
  { id: "w-sw3-feed", label: "SW3.+I", name: "Ignition bus → 3-way switch cluster supply (single feed)", circuit: "c-instruments", from: { component: "rtmr-ign", terminal: "f-ign-9" }, to: { component: "sw-wiper", terminal: "in" }, gaugeClass: "signal", route: ["engine-front", "dash"], via: ["bh1", "sw3"], color: "Pink", note: "Two-hop firewall path: rtmr-ign → bh1 (firewall, power side) → dashboard loom → sw3 (dash loom ↔ cluster). Re-routed 2026-05-31 to mate sw3 with the dashboard loom rather than direct to main-loom." },
  { id: "w-sw3-jmp-wi", label: "SW3.+I.J1", name: "Switch-supply piggyback: wiper → instrument-light", circuit: "c-instruments", from: { component: "sw-wiper", terminal: "in" }, to: { component: "sw-instr", terminal: "in" }, gaugeClass: "signal", route: ["engine-rear"], color: "Pink", note: "Internal cluster jumper — does not leave the switch cluster." },
  { id: "w-sw3-jmp-if", label: "SW3.+I.J2", name: "Switch-supply piggyback: instrument-light → heater-fan", circuit: "c-instruments", from: { component: "sw-instr", terminal: "in" }, to: { component: "sw-heaterfan", terminal: "in" }, gaugeClass: "signal", route: ["engine-rear"], color: "Pink", note: "Internal cluster jumper — does not leave the switch cluster." },
  { id: "w-wlow-trg", label: "WIPE.LO.TRG", name: "Wiper switch LOW → wiper-LOW relay coil", circuit: "c-wipers", from: { component: "sw-wiper", terminal: "low" }, to: { component: "rly-wlow", terminal: "85" }, gaugeClass: "signal", route: ["dash", "engine-front"], via: ["sw3", "bh2"], color: "Green" },
  { id: "w-whigh-trg", label: "WIPE.HI.TRG", name: "Wiper switch HIGH → wiper-HIGH relay coil", circuit: "c-wipers", from: { component: "sw-wiper", terminal: "high" }, to: { component: "rly-whigh", terminal: "85" }, gaugeClass: "signal", route: ["dash", "engine-front"], via: ["sw3", "bh2"], color: "Red" },
  { id: "w-wlow-30", label: "WIPE.LO.+", name: "Ignition bus → wiper-LOW relay common", circuit: "c-wipers", from: { component: "rtmr-ign", terminal: "f-ign-5" }, to: { component: "rly-wlow", terminal: "30" }, gaugeClass: "medium", route: ["engine-front"], color: "Green" },
  { id: "w-whigh-30", label: "WIPE.HI.+", name: "Ignition bus → wiper-HIGH relay common", circuit: "c-wipers", from: { component: "rtmr-ign", terminal: "f-ign-5" }, to: { component: "rly-whigh", terminal: "30" }, gaugeClass: "high", route: ["engine-front"], color: "Red" },
  // Wiper motor moved into dashboard module 2026-05-31 — motor sits on the
  // cabin side of the firewall, very close to the dash loom. Wires from the
  // main-loom wiper relays now cross BH1 to reach it. Ground re-pointed from
  // gnd-eng to gnd-dash (the dashboard ground hub) accordingly.
  { id: "w-wlow-out", label: "WIPE.53", name: "Wiper-LOW relay → motor 53 (run)", circuit: "c-wipers", from: { component: "rly-wlow", terminal: "87" }, to: { component: "wiper", terminal: "53" }, gaugeClass: "medium", route: ["engine-front", "dash"], via: ["bh1"], color: "Green" },
  { id: "w-wpark-out", label: "WIPE.53a", name: "Wiper-LOW relay NC → motor 53a (self-park)", circuit: "c-wipers", from: { component: "rly-wlow", terminal: "87a" }, to: { component: "wiper", terminal: "53a" }, gaugeClass: "medium", route: ["engine-front", "dash"], via: ["bh1"], color: "White/Black", note: "Bosch convention for the park return — confirm against your motor if it differs." },
  { id: "w-whigh-out", label: "WIPE.53b", name: "Wiper-HIGH relay → motor 53b", circuit: "c-wipers", from: { component: "rly-whigh", terminal: "87" }, to: { component: "wiper", terminal: "53b" }, gaugeClass: "high", route: ["engine-front", "dash"], via: ["bh1"], color: "Red", note: "Bosch convention for the high-speed feed — confirm against your motor if it differs." },
  { id: "w-wipe-gnd", label: "WIPE.31", name: "Wiper motor ground (local to dash hub)", circuit: "c-wipers", from: { component: "wiper", terminal: "31" }, to: { component: "gnd-dash", terminal: "g" }, gaugeClass: "medium", route: ["dash"], color: "Black", note: "Re-pointed from gnd-eng to gnd-dash 2026-05-31 along with the wiper move to dashboard module." },
  // -----------------------------------------------------------------------
  // WASHER — foot-pump architecture (task #32 refactor, 2026-05-31)
  // -----------------------------------------------------------------------
  // The mechanical foot pump (washer-pump-switch) lives in the cabin under
  // the dash; its 4-terminal switch contact assembly fires both the wiper
  // motor's self-park (factory original) AND triggers a future electric
  // washer pump (washer-pump) sitting next to it for redundancy. The wa
  // 4-pin GT 150 connector is the service-break between the chassis loom
  // and the foot-pump assembly.
  //
  // sw-washer (the dash button) is GONE — the foot pump replaces it.
  // rly-washer is still on the chassis loom (external relay socket next to
  // the RTMRs); the electric pump install is deferred but provisioned.
  //
  // Coil convention for rly-washer: pin 86 = constant +12V (from f-ign-5),
  // pin 85 = grounded by the foot-pump switch when pressed. NOT in
  // GROUND_TRIGGERED — uses the standard hot=86, gnd=85 default but with
  // the ground path SWITCHED instead of permanent.

  // Relay supply (unchanged from before — pump load on the relay output)
  { id: "w-wash-com", label: "WASH.+B", name: "Wiper/washer fuse → washer-pump relay common", circuit: "c-wipers", from: { component: "rtmr-ign", terminal: "f-ign-5" }, to: { component: "rly-washer", terminal: "30" }, gaugeClass: "medium", route: ["engine-front"], color: "Lime", note: "Relay common (pump feed) on the wiper/washer fuse — key-on." },
  { id: "w-wash-coil-pwr", label: "WASH.COIL.+B", name: "Wiper/washer fuse → washer-pump relay coil pin 86 (+12V)", circuit: "c-wipers", from: { component: "rtmr-ign", terminal: "f-ign-5" }, to: { component: "rly-washer", terminal: "86" }, gaugeClass: "signal", route: ["engine-front"], color: "Red", note: "Coil HOT side. Conventional non-RTMR relay wiring: pin 86 sits at +12V constant when key is on; pin 85 is grounded by the foot-pump switch (via wa connector) when pressed. Pigtails off the same f-ign-5 cavity as w-wash-com — both go to the same relay so a blown fuse drops both the coil AND the pump-feed simultaneously, which is fine." },

  // Relay output → electric pump (deferred install, pump lives next to foot pump in dash zone)
  { id: "w-wash-out", label: "WASH.OUT", name: "Washer relay → electric washer pump", circuit: "c-wipers", from: { component: "rly-washer", terminal: "87" }, to: { component: "washer-pump", terminal: "53c" }, gaugeClass: "medium", route: ["engine-front", "dash"], via: ["bh1", "wa"], future: true, color: "Lime", note: "Capped at the pump connector until the (deferred) electric pump is fitted — then it's plug-in. Pump physically lives in the dash zone NEXT TO the mechanical foot pump for redundancy (swap tubes if one fails). Wire crosses bh1 (firewall) then wa (washer-adapter service-break)." },
  { id: "w-wash-gnd", label: "WASH.31", name: "Washer pump ground (through wa connector → dash hub)", circuit: "c-wipers", from: { component: "washer-pump", terminal: "31" }, to: { component: "gnd-dash", terminal: "g" }, gaugeClass: "medium", route: ["dash"], via: ["wa"], future: true, color: "Black", note: "Ground leaves the washer-adapter assembly via wa and lands on the dash ground stud — short jumper since both ends are on the cabin side of the firewall." },

  // Foot-pump switch contacts → chassis loom (through the wa 4-pin connector)
  { id: "w-foot-pump-31", label: "FOOT.31", name: "Foot-pump switch common (DIN 31) → dash ground", circuit: "c-wipers", from: { component: "washer-pump-switch", terminal: "31" }, to: { component: "gnd-dash", terminal: "g" }, gaugeClass: "signal", route: ["dash"], via: ["wa"], color: "Black", note: "Chassis ground reference. When the foot pump is pressed, the DPST closes 31↔31b — that's what GROUNDS the rly-washer.85 line below (the electric-pump trigger)." },
  { id: "w-foot-pump-31b", label: "FOOT.31b", name: "Foot-pump switched ground (DIN 31b) → rly-washer.85 coil", circuit: "c-wipers", from: { component: "washer-pump-switch", terminal: "31b" }, to: { component: "rly-washer", terminal: "85" }, gaugeClass: "signal", route: ["dash", "engine-front"], via: ["wa", "bh1"], color: "Black/White", note: "Electric-pump trigger path. Foot pump pressed → 31↔31b closes → grounds rly-washer.85 → coil energises (pin 86 already at +12V from w-wash-coil-pwr) → pump runs in parallel with the mechanical pump. Foot pump released → coil de-energises immediately; the electric pump only runs while the pedal is held." },
  { id: "w-foot-pump-54", label: "FOOT.54", name: "Foot-pump switch input (factory wiper-interlock leg) ← sw-wiper.in", circuit: "c-wipers", from: { component: "sw-wiper", terminal: "in" }, to: { component: "washer-pump-switch", terminal: "54" }, gaugeClass: "signal", route: ["engine-rear", "dash"], via: ["wa"], color: "Orange/Black", note: "Taps the wiper switch's ignition supply (f-ign-9 → sw-wiper.in) and routes it to the foot pump's 54 contact. Factory-original interlock: pressing the foot pump bridges 54↔54b, sending the ignition feed to wiper.53a (next wire) for a self-park cycle. DIN-numbered 54 but VENDOR-REPURPOSED on this assembly — not brake-light related." },
  { id: "w-foot-pump-54b", label: "FOOT.54b", name: "Foot-pump switch output (wiper-park override) → wiper.53a", circuit: "c-wipers", from: { component: "washer-pump-switch", terminal: "54b" }, to: { component: "wiper", terminal: "53a" }, gaugeClass: "signal", route: ["dash"], via: ["wa"], diodes: ["d-foot-pump-iso"], color: "Orange", note: "Self-park override. When 54↔54b closes (foot pump pressed), +12V from the wiper-switch ignition supply (via 54) reaches wiper.53a, which kicks the motor's internal park cam into one wipe cycle. Diode d-foot-pump-iso blocks back-feed from 53a → 54b → 54 → sw-wiper.in when the motor's cam transients during a normal wipe cycle would otherwise back-feed onto the switch-cluster bus." },

  // =========================================================================
  // HEATER FAN
  // =========================================================================
  // === Chassis-side: dash switch → Bussmann gate (via diode-OR) ===
  { id: "w-fan-trg-hi", label: "FAN.HI.TRG", name: "Heater-fan switch HIGH → gate relay coil (via D1 diode-OR)", circuit: "c-cooling", from: { component: "sw-heaterfan", terminal: "high" }, to: { component: "rly-fan", terminal: "85" }, gaugeClass: "signal", route: ["dash", "engine-front"], via: ["sw3", "bh2"], diodes: ["d-fan-hi-or"], color: "Lime/Black" },
  { id: "w-fan-trg-lo", label: "FAN.LO.TRG", name: "Heater-fan switch LOW → gate relay coil (via D2 diode-OR)", circuit: "c-cooling", from: { component: "sw-heaterfan", terminal: "low" }, to: { component: "rly-fan", terminal: "85" }, gaugeClass: "signal", route: ["dash", "engine-front"], via: ["sw3", "bh2"], diodes: ["d-fan-lo-or"], color: "Lime/Black" },
  // === Chassis-side: gate relay supply + output to fc pin 1 ===
  { id: "w-fan-30", label: "FAN.+", name: "Constant blower fuse → gate relay common", circuit: "c-cooling", from: { component: "rtmr-const", terminal: "f-con-4" }, to: { component: "rly-fan", terminal: "30" }, gaugeClass: "high", route: ["engine-front"], color: "Lime", note: "Single gate relay (HIGH and LOW paths run through the same fan-adapter SPDT downstream — see rly-fa). Blower power on the constant bus; the gate coil is ignition-gated via the dash switch supply, so the load is key-on only." },
  { id: "w-fan-out", label: "FAN.OUT", name: "Gate relay → fc pin 1 (gated 12V into fan-adapter)", circuit: "c-cooling", from: { component: "rly-fan", terminal: "87" }, to: { component: "fc", terminal: "pin-1" }, gaugeClass: "high", route: ["engine-front", "engine-rear"], color: "Lime" },
  // === Chassis-side: ground + signal lines to fc ===
  { id: "w-fc-gnd", label: "FAN.GND", name: "Chassis ground → fc pin 2", circuit: "c-cooling", from: { component: "gnd-eng", terminal: "g" }, to: { component: "fc", terminal: "pin-2" }, gaugeClass: "high", route: ["engine-front", "engine-rear"], color: "Black", note: "Carries motor return current (HIGH or LOW winding, whichever the SPDT selects)." },
  { id: "w-fc-sig-hi", label: "FAN.HI.SIG", name: "Heater-fan switch HIGH → fc pin 3 (HIGH signal into adapter SPDT coil)", circuit: "c-cooling", from: { component: "sw-heaterfan", terminal: "high" }, to: { component: "fc", terminal: "pin-3" }, gaugeClass: "signal", route: ["dash", "engine-front"], via: ["sw3", "bh2"], color: "Lime/White" },
  { id: "w-fc-sig-lo", label: "FAN.LO.SIG", name: "Heater-fan switch LOW → fc pin 4 (LOW signal — unused in 3-wire adapter, kept for forward-compat)", circuit: "c-cooling", from: { component: "sw-heaterfan", terminal: "low" }, to: { component: "fc", terminal: "pin-4" }, gaugeClass: "signal", route: ["dash", "engine-front"], via: ["sw3", "bh2"], future: true, color: "Lime/White", note: "Provisioned but not used by the current 3-wire fan adapter — capped at the fc adapter half. A future 4-wire smart-fan adapter would consume this signal." },
  // === Adapter-internal wires (fan-adapter module — behind fc) ===
  { id: "w-fa-com", label: "FA.COM", name: "fc pin 1 → adapter SPDT common (gated 12V)", circuit: "c-cooling", from: { component: "fc", terminal: "pin-1" }, to: { component: "rly-fa", terminal: "30" }, gaugeClass: "high", route: ["engine-rear"], module: "fan-adapter", color: "Lime" },
  { id: "w-fa-coil", label: "FA.COIL", name: "fc pin 3 → adapter SPDT coil trigger", circuit: "c-cooling", from: { component: "fc", terminal: "pin-3" }, to: { component: "rly-fa", terminal: "86" }, gaugeClass: "signal", route: ["engine-rear"], module: "fan-adapter", color: "Lime/White" },
  { id: "w-fa-coil-gnd", label: "FA.COIL.GND", name: "Adapter SPDT coil ground → fc pin 2", circuit: "c-cooling", from: { component: "rly-fa", terminal: "85" }, to: { component: "fc", terminal: "pin-2" }, gaugeClass: "signal", route: ["engine-rear"], module: "fan-adapter", color: "Black" },
  { id: "w-fa-hi", label: "FA.HI.OUT", name: "Adapter SPDT NO (87) → heater-fan HIGH winding", circuit: "c-cooling", from: { component: "rly-fa", terminal: "87" }, to: { component: "heater-fan", terminal: "high" }, gaugeClass: "high", route: ["engine-rear"], module: "fan-adapter", color: "Lime" },
  { id: "w-fa-lo", label: "FA.LO.OUT", name: "Adapter SPDT NC (87a) → heater-fan LOW winding", circuit: "c-cooling", from: { component: "rly-fa", terminal: "87a" }, to: { component: "heater-fan", terminal: "low" }, gaugeClass: "high", route: ["engine-rear"], module: "fan-adapter", color: "Lime" },
  { id: "w-fan-gnd", label: "FAN.GND", name: "Heater blower ground → fc pin 2 (adapter-internal)", circuit: "c-cooling", from: { component: "heater-fan", terminal: "g" }, to: { component: "fc", terminal: "pin-2" }, gaugeClass: "high", route: ["engine-rear"], module: "fan-adapter", color: "Black" },

  // =========================================================================
  // FUEL PUMP
  // =========================================================================
  { id: "w-fuel-trg", label: "FUEL.TRG", name: "Ignition → fuel-pump relay coil", circuit: "c-fuel", from: { component: "rtmr-ign", terminal: "f-ign-8" }, to: { component: "rly-fuel", terminal: "85" }, gaugeClass: "signal", route: ["engine-front"], color: "Cyan/Black", note: "Plain ignition-switched — pump runs key-on, stops key-off. (Low-pressure carb pump, so no inertia cut-off; add one in this wire only if you later fit a high-pressure EFI pump.)" },
  { id: "w-fuel-30", label: "FUEL.+", name: "Ignition bus → fuel relay common", circuit: "c-fuel", from: { component: "rtmr-ign", terminal: "f-ign-8" }, to: { component: "rly-fuel", terminal: "30" }, gaugeClass: "high", route: ["engine-front"], color: "Cyan" },
  { id: "w-fuel-out", label: "FUEL.OUT", name: "Fuel relay → pump", circuit: "c-fuel", from: { component: "rly-fuel", terminal: "87" }, to: { component: "fuel-pump", terminal: "in" }, gaugeClass: "high", route: ["engine-front", "dash", "rear"], via: ["bh3"], color: "Cyan" },
  { id: "w-fuel-gnd", label: "FUEL.GND", name: "Fuel pump ground", circuit: "c-fuel", from: { component: "fuel-pump", terminal: "g" }, to: { component: "gnd-rear", terminal: "g" }, gaugeClass: "high", route: ["rear"], color: "Black" },

  // =========================================================================
  // HORN
  // =========================================================================
  { id: "w-horn-30", label: "HORN.+B", name: "Constant bus → horn relay common", circuit: "c-horn", from: { component: "rtmr-const", terminal: "f-con-2" }, to: { component: "rly-horn", terminal: "30" }, gaugeClass: "high", route: ["engine-front"], color: "Violet" },
  { id: "w-horn-out", label: "HORN.OUT", name: "Horn relay → horns", circuit: "c-horn", from: { component: "rly-horn", terminal: "87" }, to: { component: "horn-hi", terminal: "in" }, gaugeClass: "high", route: ["engine-front"], via: ["bh4"], color: "Violet" },
  { id: "w-horn-out2", label: "HORN.OUT2", name: "Horn relay → low-tone horn", circuit: "c-horn", from: { component: "horn-hi", terminal: "in" }, to: { component: "horn-lo", terminal: "in" }, gaugeClass: "high", route: ["engine-front"], color: "Violet" },
  { id: "w-horn-trg", label: "HORN.TRG", name: "Horn button → horn relay coil", circuit: "c-horn", from: { component: "sw-horn", terminal: "out" }, to: { component: "rly-horn", terminal: "85" }, gaugeClass: "signal", route: ["dash", "engine-front"], via: ["bh2"], color: "Brown", note: "High-side trigger: sw-horn sources +12V from the constant-bus tap (w-horn-btn-feed) onto rly-horn coil pin 85 when pressed. Coil's other end (pin 86) is held at GND via the RTMR relay-bus stud (w-rly-bus-const-gnd). Refactored 2026-05-31 from low-side (was: relay→button, button grounded coil when pressed) to high-side to match the dual-bussed RTMR's bus-to-pin-86 hardwire." },
  { id: "w-horn-btn-feed", label: "HORN.BTN.+B", name: "Constant fuse → horn button (+12V supply)", circuit: "c-horn", from: { component: "rtmr-const", terminal: "f-con-2" }, to: { component: "sw-horn", terminal: "in" }, gaugeClass: "signal", route: ["engine-front", "dash"], via: ["bh2"], color: "Red", note: "Constant +12V feed to the horn button — pigtailed off f-con-2 (shared with w-horn-30 which feeds rly-horn.30). Single fuse covers both supply paths; a blown f-con-2 drops the entire horn circuit, which is fine. Refactor 2026-05-31: replaces the old w-horn-btn-gnd ground wire when sw-horn flipped from low-side to high-side." },
  { id: "w-horn-gnd", label: "HORN.GND", name: "Horn ground", circuit: "c-horn", from: { component: "horn-hi", terminal: "g" }, to: { component: "gnd-front", terminal: "g" }, gaugeClass: "high", route: ["engine-front"], color: "Black" },

  // =========================================================================
  // INTERIOR / AUX
  // =========================================================================
  { id: "w-int-feed", label: "INT.+B", name: "Constant bus → interior light", circuit: "c-interior", from: { component: "rtmr-const", terminal: "f-con-6" }, to: { component: "int-light", terminal: "+" }, gaugeClass: "low", route: ["engine-front", "dash", "cabin"], via: ["bh1"], color: "Black" },
  { id: "w-int-door-l", label: "INT.DOOR.L", name: "Interior light → door switch LEFT", circuit: "c-interior", from: { component: "int-light", terminal: "sw" }, to: { component: "sw-door-l", terminal: "in" }, gaugeClass: "low", route: ["cabin"], color: "Black" },
  { id: "w-int-door-r", label: "INT.DOOR.R", name: "Interior light → door switch RIGHT", circuit: "c-interior", from: { component: "int-light", terminal: "sw" }, to: { component: "sw-door-r", terminal: "in" }, gaugeClass: "low", route: ["cabin"], color: "Black" },

  // ACCESSORY — dash USB-C charge port + Bluetooth-amp stereo (ignition-switched)
  { id: "w-acc-feed", label: "ACC.+I", name: "Ignition bus → dash accessory (USB / stereo)", circuit: "c-accessory", from: { component: "rtmr-ign", terminal: "f-ign-3" }, to: { component: "usb-charge", terminal: "in" }, gaugeClass: "medium", route: ["engine-front", "dash"], via: ["bh1"], color: "Purple", note: "One ignition-switched accessory feed across the firewall; the stereo jumpers off it at the dash (piggyback, no parallel run). Key-on only — no parasitic drain." },
  { id: "w-acc-usb-gnd", label: "USB.GND", name: "USB charge port ground", circuit: "c-accessory", from: { component: "usb-charge", terminal: "g" }, to: { component: "gnd-dash", terminal: "g" }, gaugeClass: "medium", route: ["dash"], color: "Black" },
  { id: "w-acc-stereo", label: "ACC.STEREO.JMP", name: "Accessory feed → stereo (jumper at the dash)", circuit: "c-accessory", from: { component: "usb-charge", terminal: "in" }, to: { component: "stereo", terminal: "+B" }, gaugeClass: "medium", route: ["dash"], color: "Purple", note: "Same node as the USB feed — jumper at the dash, no second firewall run." },
  { id: "w-acc-stereo-gnd", label: "STEREO.GND", name: "Stereo ground", circuit: "c-accessory", from: { component: "stereo", terminal: "g" }, to: { component: "gnd-dash", terminal: "g" }, gaugeClass: "medium", route: ["dash"], color: "Black" },

  // =========================================================================
  // FUTURE — O2 / AFR (provisioned, capped)
  // =========================================================================
  { id: "w-o2-feed", label: "O2.+I", name: "Gauges feed → AFR gauge (future; jumper at the dash)", circuit: "c-future-o2", from: { component: "g-fuel", terminal: "+" }, to: { component: "g-afr", terminal: "+" }, gaugeClass: "low", route: ["dash"], future: true, color: "Magenta", note: "Future AFR gauge taps the instruments feed at the dash (its old dedicated ign slot, f-ign-10, was reassigned to the running lights — O2 on a carb is speculative)." },
  // === O2 sensor — chassis component (exhaust stays with the car through engine swaps) ===
  { id: "w-o2-sig", label: "O2.SIG", name: "O2 sensor → AFR gauge (direct chassis path, BH1)", circuit: "c-future-o2", from: { component: "o2-sensor", terminal: "sig" }, to: { component: "g-afr", terminal: "sig" }, gaugeClass: "signal", route: ["engine-rear", "dash"], via: ["bh1"], future: true, color: "Magenta" },
  { id: "w-o2-gnd", label: "O2.GND", name: "O2 sensor ground (chassis ground stud)", circuit: "c-future-o2", from: { component: "o2-sensor", terminal: "g" }, to: { component: "gnd-eng", terminal: "g" }, gaugeClass: "signal", route: ["engine-rear", "engine-front"], future: true, color: "Black" },

  // =========================================================================
  // RELAY COIL POWER / GROUND
  // =========================================================================
  // Each Bussmann RTMR (15306-2-2-4 dual-bussed) hardwires pin 86 of every
  // installed relay to its relay bus stud (per Bodenzord + Eaton datasheet).
  // The relay bus stud is wired to GND externally (one short ground strap per
  // Bussmann), so pin 86 = GND for every RTMR-mounted relay. The switches
  // then SOURCE +12V to pin 85 (high-side switching, uniform).
  //
  // Internal-to-RTMR wires (RELAY-BUS → pin 86) below are zero-length —
  // they represent the factory busbar inside the RTMR housing, NOT physical
  // wire the builder has to crimp. They're explicit so (a) the simulator
  // sees pin 86 grounded and (b) the build sheet documents the topology.
  //
  // PDM-mounted relays (rly-low, rly-high) and the externally-mounted
  // rly-washer follow the conventional 85=ground / 86=switched-+12 pattern —
  // they don't share the RTMR's internal busbar. Their pin-85 ground wires
  // stay below as before.
  // =========================================================================

  // --- Relay-bus stud → GND (external short ground strap, one per Bussmann) -
  { id: "w-rly-bus-const-gnd", label: "RBUS.C.GND", name: "rtmr-const RELAY-BUS stud → gnd-eng (external ground strap)", circuit: "c-power", from: { component: "rtmr-const", terminal: "RELAY-BUS" }, to: { component: "gnd-eng", terminal: "g" }, gaugeClass: "signal", route: ["engine-front"], color: "Black", note: "Physical install: ~30 cm ring-to-ring jumper from the rtmr-const RELAY-BUS stud (one of the two M6 input studs — the one feeding the relay coil bus) to the gnd-eng hub block. Drives pin 86 of all 5 rtmr-const relays to ground via the internal busbar." },
  { id: "w-rly-bus-ign-gnd", label: "RBUS.I.GND", name: "rtmr-ign RELAY-BUS stud → gnd-eng (external ground strap)", circuit: "c-power", from: { component: "rtmr-ign", terminal: "RELAY-BUS" }, to: { component: "gnd-eng", terminal: "g" }, gaugeClass: "signal", route: ["engine-front"], color: "Black", note: "Same as w-rly-bus-const-gnd but for rtmr-ign. ~30 cm ground strap. Drives pin 86 of all 5 rtmr-ign relays to ground." },

  // --- Internal busbar: RELAY-BUS → pin 86 of each installed relay --------
  // (Factory-hardwired inside the RTMR housing — zero physical wire.)
  { id: "w-rly-horn-86bus", label: "(internal)", name: "RTMR internal busbar — rtmr-const RELAY-BUS → rly-horn.86", circuit: "c-horn", from: { component: "rtmr-const", terminal: "RELAY-BUS" }, to: { component: "rly-horn", terminal: "86" }, gaugeClass: "signal", route: ["engine-front"], color: "(internal)", note: "Factory busbar inside the RTMR. Not a physical wire — represents the dual-bussed module's hardwire from its relay bus stud to pin 86 of this relay cavity." },
  { id: "w-rly-turnL-86bus", label: "(internal)", name: "RTMR internal busbar — rtmr-const RELAY-BUS → rly-turnL.86", circuit: "c-turn", from: { component: "rtmr-const", terminal: "RELAY-BUS" }, to: { component: "rly-turnL", terminal: "86" }, gaugeClass: "signal", route: ["engine-front"], color: "(internal)" },
  { id: "w-rly-turnR-86bus", label: "(internal)", name: "RTMR internal busbar — rtmr-const RELAY-BUS → rly-turnR.86", circuit: "c-turn", from: { component: "rtmr-const", terminal: "RELAY-BUS" }, to: { component: "rly-turnR", terminal: "86" }, gaugeClass: "signal", route: ["engine-front"], color: "(internal)" },
  { id: "w-rly-starter-86bus", label: "(internal)", name: "RTMR internal busbar — rtmr-const RELAY-BUS → rly-starter.86", circuit: "c-starting", from: { component: "rtmr-const", terminal: "RELAY-BUS" }, to: { component: "rly-starter", terminal: "86" }, gaugeClass: "signal", route: ["engine-front"], color: "(internal)" },
  { id: "w-rly-fan-86bus", label: "(internal)", name: "RTMR internal busbar — rtmr-ign RELAY-BUS → rly-fan.86", circuit: "c-cooling", from: { component: "rtmr-ign", terminal: "RELAY-BUS" }, to: { component: "rly-fan", terminal: "86" }, gaugeClass: "signal", route: ["engine-front"], color: "(internal)" },
  { id: "w-rly-fuel-86bus", label: "(internal)", name: "RTMR internal busbar — rtmr-ign RELAY-BUS → rly-fuel.86", circuit: "c-fuel", from: { component: "rtmr-ign", terminal: "RELAY-BUS" }, to: { component: "rly-fuel", terminal: "86" }, gaugeClass: "signal", route: ["engine-front"], color: "(internal)" },
  { id: "w-rly-ignmain-86bus", label: "(internal)", name: "RTMR internal busbar — rtmr-ign RELAY-BUS → rly-ignmain.86", circuit: "c-ignition", from: { component: "rtmr-ign", terminal: "RELAY-BUS" }, to: { component: "rly-ignmain", terminal: "86" }, gaugeClass: "signal", route: ["engine-front"], color: "(internal)" },
  { id: "w-rly-wlow-86bus", label: "(internal)", name: "RTMR internal busbar — rtmr-ign RELAY-BUS → rly-wlow.86", circuit: "c-wipers", from: { component: "rtmr-ign", terminal: "RELAY-BUS" }, to: { component: "rly-wlow", terminal: "86" }, gaugeClass: "signal", route: ["engine-front"], color: "(internal)" },
  { id: "w-rly-whigh-86bus", label: "(internal)", name: "RTMR internal busbar — rtmr-ign RELAY-BUS → rly-whigh.86", circuit: "c-wipers", from: { component: "rtmr-ign", terminal: "RELAY-BUS" }, to: { component: "rly-whigh", terminal: "86" }, gaugeClass: "signal", route: ["engine-front"], color: "(internal)" },

  // --- PDM-mounted + external relays — conventional 85=GND wiring (unchanged)
  { id: "w-rly-low-gnd", label: "RLY.LO.85", name: "Low-beam relay coil ground (inside PDM cavity → main-loom hub gnd)", circuit: "c-headlights", from: { component: "rly-low", terminal: "85" }, to: { component: "gnd-eng", terminal: "g" }, gaugeClass: "signal", route: ["engine-front"], color: "Black", note: "PDM does NOT share the RTMR's dual-bussed coil topology — PDM-mounted relays use conventional 85=ground / 86=switched +12V wiring." },
  { id: "w-rly-high-gnd", label: "RLY.HI.85", name: "High-beam relay coil ground (inside PDM cavity → main-loom hub gnd)", circuit: "c-headlights", from: { component: "rly-high", terminal: "85" }, to: { component: "gnd-eng", terminal: "g" }, gaugeClass: "signal", route: ["engine-front"], color: "Black" },
  // w-rly-washer-gnd DROPPED 2026-05-31 (task #32): pin 85 is no longer
  // permanently grounded. The foot-pump switch (w-foot-pump-31b) grounds it
  // only when pressed — that's what makes the electric pump fire only while
  // the pedal is held.
];
