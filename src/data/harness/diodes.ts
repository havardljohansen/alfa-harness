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
    id: "d-turn-feed",
    name: "Turn-stalk feed isolation (hazard back-feed block)",
    purpose:
      "Audit 2026-11-30. With the key out, hazards On and the stalk still latched L or R, the hazard output reached sw-turn.L/R through d-haz-L/R, crossed the closed stalk contact to sw-turn.in, and back-fed the cluster rail → f-ign-9 → the whole ignition bus (coil, fuel pump, gauges, ~12 A) through the 5 A hazard fuse and a 1 A diode. This diode lets the cluster rail feed the stalk and blocks the reverse. Pinned by scenarios hazard-keyoff-stalk-*-no-ign-backfeed.",
    onWire: "w-sw-turn-feed",
    inline: true,
    currentA: 0.15,
    suggestion: "1N4007 — anode at sw3.pin-8 (cluster rail), cathode at sw-turn.in.",
  },
  {
    id: "d-foot-wiper",
    name: "Foot-pump wiper trigger isolation",
    purpose:
      "Audit 2026-11-30. washer-pump-switch.out drives both rly-washer.86 and (via wa.pin-3) the wiper-LOW trigger. Without a diode, wipers Low/High back-fed wa.pin-3 and energised rly-washer, so the pump ran whenever the wipers did. This diode lets the foot pump start the wipers and blocks the reverse. Pinned by scenarios wipers-*-no-washer.",
    onWire: "w-foot-wiper-trg",
    inline: true,
    currentA: 0.15,
    suggestion: "1N4007 — anode at wa.pin-3 (foot-pump side), cathode at sw3.pin-10.",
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
    purpose: "Same OR-isolation as d-park-ign-iso, on the rear-tail feed leg from f-ign-10 to jct-park-rear (F5 merged the PARK override into the position feed engine-side, 2026-07-27). Prevents the dash-switch PARK key-off override from back-feeding the ignition bus via the rear-tail wire.",
    onWire: "w-pos-rear-L",
    inline: true,
    currentA: 2.5, level: "power",
    suggestion: "Schottky as above (1N5822 / SB540). Anode at the rtmr-ign side.",
  },
  // d-fan-hi-or / d-fan-lo-or / d-instr-or-dim / d-instr-or-brt DELETED
  // 2026-07-27 (simplification finding F1). These four diodes formed two
  // diode-OR networks combining each cumulative cluster switch's two detent
  // outputs into one "ON"/"gate" signal — added back when the Lucas 31788
  // switches were believed EXCLUSIVE. The 2026-06-21 bench check established
  // they are CUMULATIVE: the first-detent contact (terminal 3/4 =
  // sw-instr.dim / sw-heaterfan.low) is closed in EVERY non-off position, so
  // it alone already IS the "instrument-ON"/"fan-gate" signal — the switch
  // does the OR mechanically. Both diode inputs also came off the SAME
  // cluster +12V rail, so there was no cross-source back-feed to block
  // (unlike the hazard/turn/park diodes, which genuinely OR different
  // supplies). Removing them also drops a ~0.4 V Schottky forward drop from
  // the ~2 A panel-illumination supply (the d-instr-or-* were 1N5822 power
  // Schottkys precisely because the ON wire carries the lamp current) — the
  // panel lights get slightly brighter. Rewired: sw-instr.dim → sw3.pin-2
  // direct; sw-heaterfan.low → sw3.pin-6 (gate) + sw3.pin-9 (RISCALD) direct
  // (see wires.ts w-sw3-int-2/-6/-9). PHYSICAL-TODO carries the
  // non-cumulative-replacement-switch caveat.
  // d-foot-pump-iso DROPPED 2026-06-01 — washer architecture simplified;
  // foot pump no longer interlocks with the wiper motor's 53a self-park
  // terminal, so the back-feed isolation diode is no longer needed. The
  // wiper override path (54↔54b → wiper.53a) is gone entirely.
];
