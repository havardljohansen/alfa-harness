import type { Diode } from "./types";

// ===========================================================================
// Signal diodes — all on coil/signal wires (≤0.2 A), never in a load path,
// per the build history ("keep the diodes to the signal wires where possible").
// ===========================================================================
export const diodes: Diode[] = [
  {
    id: "d-haz-L",
    name: "Hazard → turn-L isolation",
    purpose:
      "Lets the hazard switch energise the LEFT turn relay coil without back-feeding the column turn switch (and vice-versa).",
    onWire: "w-haz-L-trg",
    inline: true,
    currentA: 0.15,
    suggestion: "1N4007 (or any 1 A signal diode) — anode at hazard switch.",
  },
  {
    id: "d-haz-R",
    name: "Hazard → turn-R isolation",
    purpose: "As d-haz-L, for the RIGHT turn relay coil.",
    onWire: "w-haz-R-trg",
    inline: true,
    currentA: 0.15,
    suggestion: "1N4007 — anode at hazard switch.",
  },
  {
    id: "d-tell-L",
    name: "Turn tell-tale OR-ing, left",
    purpose:
      "Feeds the single green tell-tale from the LEFT turn output without joining the left and right circuits.",
    onWire: "w-tell-L",
    inline: true,
    currentA: 0.05,
    suggestion: "1N4148/1N4007 — anode at the left turn output.",
  },
  {
    id: "d-tell-R",
    name: "Turn tell-tale OR-ing, right",
    purpose: "As d-tell-L, from the RIGHT turn output.",
    onWire: "w-tell-R",
    inline: true,
    currentA: 0.05,
    suggestion: "1N4148/1N4007 — anode at the right turn output.",
  },
  // Coil-flyback diodes for fuel + ignition-main relays were previously
  // modelled here but removed: the Song Chuan 301-1A-C-R1 (SPST) and
  // 301-1C-S-R1 (SPDT) relays we use both carry an integral 1 kΩ coil-
  // suppression resistor (the "R1" suffix). That resistor provides ~70-80%
  // of what a flyback diode would, and the switches driving these coils are
  // mechanical (vintage dash buttons + ignition contacts) — tolerant of the
  // residual spike. Belt-and-braces was overkill given the relay choice.
  {
    id: "d-park-ign-iso",
    name: "Parking-light ign-feed isolation",
    purpose: "The parking-light feed node has two sources OR'd at park-fl.58: the auto-on running-light feed from f-ign-10 (key-on) AND the dash-switch PARK override from sw-headlight.58 (key-off). This diode sits on the ign-feed leg so when PARK is engaged with the key off, the override current doesn't back-feed into the ignition bus (which would phantom-power gauges, coil, etc.). Anode at f-ign-10 side, cathode at the lamp side. No diode needed on the PARK leg because that switch contact opens cleanly when the rotary moves away from PARK.",
    onWire: "w-pos-front",
    inline: true,
    currentA: 2.5, level: "power",
    suggestion: "Schottky (e.g. 1N5822 or SB540, 3 A / 40 V) — lower forward drop than 1N400x at the ~2 A continuous parking-light load. Anode at the rtmr-ign side.",
  },
  {
    id: "d-park-ign-iso-rear",
    name: "Parking-light ign-feed isolation (rear leg)",
    purpose: "Same OR-isolation as d-park-ign-iso, on the rear-tail feed leg from f-ign-10 to tail-rl.58. Prevents the dash-switch PARK key-off override from back-feeding the ignition bus via the rear-tail wire.",
    onWire: "w-pos-rear-L",
    inline: true,
    currentA: 2.5, level: "power",
    suggestion: "Schottky as above (1N5822 / SB540). Anode at the rtmr-ign side.",
  },
  {
    id: "d-fan-hi-or",
    name: "Fan-gate diode-OR (HIGH leg)",
    purpose: "Lets the dash switch HIGH position energise the heater-fan gate without back-feeding the LOW signal line. Paired with d-fan-lo-or. Without these two diodes, back-feed at the OR-junction node would put 12V on the LOW spade whenever HIGH is closed (and vice versa). Anode at sw-heaterfan.high, cathode at jct-sw3-fan-or.in-hi. Refactor 2026-06-01 (task #39, sw3): diode moved INSIDE the sw3 cluster bracket — previously inline on w-fan-trg-hi between the switch and rly-fan.85 in the engine bay.",
    onWire: "w-sw3-or-fan-hi",
    inline: true,
    currentA: 0.15,
    suggestion: "1N4007 (1 A / 1000 V) — generic black-stripe diode, every parts drawer has them. 1N4148 also fine at this current. Mounted inline near the rly-fan socket where the two legs join.",
  },
  {
    id: "d-fan-lo-or",
    name: "Fan-gate diode-OR (LOW leg)",
    purpose: "Mirror of d-fan-hi-or for the LOW switch position. Together the two diodes form a classic diode-OR at jct-sw3-fan-or: gate relay coil + RISCALD lamp both see +12V if EITHER switch position is closed, but neither switch leg back-feeds the other. Anode at sw-heaterfan.low, cathode at jct-sw3-fan-or.in-lo. Refactor 2026-06-01: moved inside sw3 cluster bracket.",
    onWire: "w-sw3-or-fan-lo",
    inline: true,
    currentA: 0.15,
    suggestion: "1N4007 — pair with d-fan-hi-or. Anode at sw-heaterfan.low.",
  },
  {
    id: "d-instr-or-dim",
    name: "Dash-light gate diode-OR (DIM leg)",
    purpose: "Isolates sw-instr.dim's output so the BRIGHT output doesn't back-feed into the DIM contact when the switch is in BRIGHT position. Together with d-instr-or-brt forms the diode-OR feeding jct-sw3-instr-or — the cluster-internal OR-node whose output exits sw3.pin-2 to drive instr-pwm.on. Anode at sw-instr.dim, cathode at jct-sw3-instr-or.in-dim. Refactor 2026-06-01 (task #39): moved INSIDE the sw3 cluster bracket from the dashboard loom.",
    onWire: "w-sw3-or-instr-dim",
    inline: true,
    currentA: 2.0, level: "power",
    suggestion: "1N5822 (3 A / 40 V Schottky — already in BOM for park-iso). Anode at sw-instr.dim. 3 of 5 currently spare in stock, 2 used here.",
  },
  {
    id: "d-instr-or-brt",
    name: "Dash-light gate diode-OR (BRIGHT leg)",
    purpose: "Mirror of d-instr-or-dim for the BRIGHT switch position. Anode at sw-instr.bright, cathode at jct-sw3-instr-or.in-brt. Refactor 2026-06-01: moved inside sw3 cluster bracket.",
    onWire: "w-sw3-or-instr-brt",
    inline: true,
    currentA: 2.0, level: "power",
    suggestion: "1N5822 (3 A / 40 V Schottky). Anode at sw-instr.bright.",
  },
  {
    id: "d-foot-pump-iso",
    name: "Foot-pump 54b → wiper.53a back-feed isolation",
    purpose: "Stops the wiper motor's internal park cam from back-feeding +12V onto the foot-pump switch's 54b contact during a normal (non-foot-pump-triggered) wipe cycle. Without this diode, any time the wiper park cam transients ~12V through 53a, that voltage would reach washer-pump-switch.54b — and with the foot-pump-switch released the 54↔54b contact is open so no immediate harm — BUT if the foot pump is pressed while wipers are running normally, the back-fed +12V from 53a could oppose the intentional feed from sw-wiper.in (via 54) and confuse the self-park sequencing. Anode at washer-pump-switch.54b, cathode at wiper.53a (current flows from foot pump TO motor only).",
    onWire: "w-foot-pump-54b",
    inline: true,
    currentA: 1.0, level: "power",
    suggestion: "1N5822 (3 A / 40 V Schottky — already in BOM for park-iso, instr-OR). Dry cabin install — no Raychem needed; heat-shrink the body. Anode at washer-pump-switch.54b.",
  },
];
