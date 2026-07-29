import type { Fuse } from "./types";

// ===========================================================================
// Fuse schedule. MINI (ATM) blade fuses throughout.
// Ratings sized above the load's steady draw but below the wire ampacity.
// Original factory layout was 10× 8 A fuses (much coarser); this splits loads
// sensibly and fuses everything (the factory left some feeds unfused).
// ===========================================================================
export const fuses: Fuse[] = [
  // --- Front RTMR (rtmr-front): headlights + fog ----------------------------
  // The owned NON-bussed Bussmann 15305-4-0-4 (replaced the Littelfuse HWB18
  // PDM 2026-07-27): 10 fuse ways + 5 micro-280 relay ways, no bussing/studs.
  // The beam + fog OUTPUT fuses (f-front-1..5) sit DOWNSTREAM of their relays
  // (per-filament night-safety fusing — a blown fuse drops one lamp, not both),
  // so they're fed from the relay outputs, NOT a bus. Relay COMMONS are wired
  // individually (rly-low ← f-ign-6 ign-gate; rly-high + rly-fog ← the constant
  // feed splice). 6 fuse ways used (4 beam + fog + horn), 4 spare = rad-fan headroom (design review H3).
  { id: "f-front-1", block: "rtmr-front", position: 1, ratingA: 10, name: "Low beam LEFT", circuit: "c-headlights", source: "relay-out", feeds: "H4 low filament, left" },
  { id: "f-front-2", block: "rtmr-front", position: 2, ratingA: 10, name: "Low beam RIGHT", circuit: "c-headlights", source: "relay-out", feeds: "H4 low filament, right" },
  { id: "f-front-3", block: "rtmr-front", position: 3, ratingA: 10, name: "High beam LEFT", circuit: "c-headlights", source: "relay-out", feeds: "H4 high filament, left + tell-tale" },
  { id: "f-front-4", block: "rtmr-front", position: 4, ratingA: 10, name: "High beam RIGHT", circuit: "c-headlights", source: "relay-out", feeds: "H4 high filament, right" },
  { id: "f-front-5", block: "rtmr-front", position: 5, ratingA: 15, name: "Front fog lamps", circuit: "c-fog", source: "relay-out", feeds: "Both front fog lamps (fog-l + fog-r) via rly-fog. Switched by the instrument-light switch's top detent (sw-instr fog contact). Rating for a ~2×55 W lamp pair (~9 A) — confirm against the fog lamps actually fitted (PHYSICAL-TODO)." },
  // f-front-6..10: the non-bussed RTMR has 10 fuse ways (vs the PDM's 5). Five
  // active (4 beam + 1 fog), five spare — real headroom for the future rad-fan
  // (design review H3) and any other front-clip additions.
  { id: "f-front-6", block: "rtmr-front", position: 6, ratingA: 15, name: "Horns", circuit: "c-horn", source: "relay-out", feeds: "Both horns via rly-horn (30 ← front constant splice, 87 → f-front-6 → horns across bh4). Horn relay moved into the non-bussed front RTMR 2026-07-29 (was external after M3) — downstream-of-relay fusing, same pattern as the beams. Replaces f-con-2." },
  { id: "f-front-7", block: "rtmr-front", position: 7, ratingA: 0, name: "Spare (RTMR headroom)", circuit: "c-future-spare", source: "relay-out", feeds: "Reserved — front RTMR fuse-way headroom", future: true },
  { id: "f-front-8", block: "rtmr-front", position: 8, ratingA: 0, name: "Spare (RTMR headroom)", circuit: "c-future-spare", source: "relay-out", feeds: "Reserved — front RTMR fuse-way headroom", future: true },
  { id: "f-front-9", block: "rtmr-front", position: 9, ratingA: 0, name: "Spare (RTMR headroom)", circuit: "c-future-spare", source: "relay-out", feeds: "Reserved — front RTMR fuse-way headroom", future: true },
  { id: "f-front-10", block: "rtmr-front", position: 10, ratingA: 0, name: "Spare (RTMR headroom)", circuit: "c-future-spare", source: "relay-out", feeds: "Reserved — front RTMR fuse-way headroom", future: true },

  // --- Ignition bus (RTMR, bussed; fed by ignition main relay) --------------
  { id: "f-ign-1", block: "rtmr-ign", position: 1, ratingA: 10, name: "Ignition coil", circuit: "c-ignition", source: "bus", feeds: "Coil + / distributor" },
  { id: "f-ign-2", block: "rtmr-ign", position: 2, ratingA: 7.5, name: "Instruments (gauges + warning lamps)", circuit: "c-instruments", source: "bus", feeds: "Fuel, temp, oil, tach feeds + oil/charge tell-tales (warning lamps jumper off the gauges feed at the dash — both tiny)" },
  { id: "f-ign-3", block: "rtmr-ign", position: 3, ratingA: 10, name: "Stereo / USB accessory", circuit: "c-accessory", source: "bus", feeds: "Ignition-switched dash accessory: USB-C fast-charge port + Bluetooth-amp stereo (freed by folding the warning lamps into the gauges fuse)" },
  { id: "f-ign-4", block: "rtmr-ign", position: 4, ratingA: 7.5, name: "Washer feed", circuit: "c-wipers", source: "bus", feeds: "Washer module +12V (w-wa-feed → wa.pin-1; ~5 A pump peak). MOVED here off f-ign-5 (design review M2, 2026-07-27) so the washer no longer shares a fuse with wiper-LOW — the foot pump fires both together in the rain, and one shared 10 A fuse sat at 100% with combined inrush + a single blow killed wipers AND washer. Own fuse decouples them. (Cavity was the ex-turn-coil-select spare, freed 2026-05-31.)" },
  { id: "f-ign-5", block: "rtmr-ign", position: 5, ratingA: 10, name: "Wipers", circuit: "c-wipers", source: "bus", feeds: "Wiper relays (low/high/park). Washer feed moved to f-ign-4 (design review M2) so a rainy-day wiper+washer concurrency can't nuisance-blow one shared fuse." },
  { id: "f-ign-6", block: "rtmr-ign", position: 6, ratingA: 15, name: "Low-beam relay common (ign-gate)", circuit: "c-headlights", source: "bus", feeds: "Feeds the low-beam relay common (rly-low.30) from the ignition bus — this is what makes low beams die with the key while leaving HIGH (which has constant common) key-independent. ~10 A peak (both filaments). Dropped 20 A → 15 A (design review M1): 20 A sat AT the 2.5 mm² wire's 20 A ampacity; 15 A keeps ~1.5× headroom over the load and clears the fuse-below-ampacity rule." },
  { id: "f-ign-7", block: "rtmr-ign", position: 7, ratingA: 7.5, name: "Reverse light", circuit: "c-reverse", source: "bus", feeds: "Reverse lamp via gearbox switch" },
  { id: "f-ign-8", block: "rtmr-ign", position: 8, ratingA: 10, name: "Fuel pump", circuit: "c-fuel", source: "bus", feeds: "Electric fuel pump — DIRECT ignition-switched feed (~4 A carb pump). rly-fuel deleted 2026-07-27 (M4): it was redundant (in series with rly-ignmain, added no logic)." },
  { id: "f-ign-9", block: "rtmr-ign", position: 9, ratingA: 7.5, name: "3-way switch cluster + panel dimmer", circuit: "c-instruments", source: "bus", feeds: "Single low-current supply piggybacked across all three 3-way switches; also powers the panel dimmer via the instrument-light switch" },
  { id: "f-ign-10", block: "rtmr-ign", position: 10, ratingA: 7.5, name: "Position/tail running lights", circuit: "c-position", source: "bus", feeds: "Front park + rear tail + plate lamps — on with the key (running lights, no switch). Was reserved for a future O2/AFR; reassigned (O2 on this carb is speculative — reallocate a slot if ever fitted)." },

  // --- Constant bus (RTMR, bussed; battery direct) --------------------------
  { id: "f-con-1", block: "rtmr-const", position: 1, ratingA: 5, name: "Hazard flashers", circuit: "c-hazard", source: "bus", feeds: "Hazard switch → both turn relay coils (coil current only)" },
  { id: "f-con-2", block: "rtmr-const", position: 2, ratingA: 0, name: "Spare (was Horns)", circuit: "c-future-spare", source: "bus", feeds: "Freed 2026-07-29 — the horn relay moved into the front RTMR (f-front-6 now carries the horn load).", future: true },
  { id: "f-con-3", block: "rtmr-const", position: 3, ratingA: 10, name: "Brake lights", circuit: "c-brake", source: "bus", feeds: "Brake switch → stop lamps" },
  { id: "f-con-4", block: "rtmr-const", position: 4, ratingA: 20, name: "Heater blower", circuit: "c-cooling", source: "bus", feeds: "Single gate relay (rly-fan) common — gated 12V (~12–15 A peak) routed via fc pin 1 to the fan-adapter module. Adapter's internal SPDT selects HIGH vs LOW winding downstream; the constant-bus fuse sees the same current either way since only one winding is energised at a time. CONSTANT bus + ignition-gated via the switch coil trigger. NOTE (design review M1): 20 A on the 2.5 mm² 'high' run sits AT the conservative-table ampacity (20 A) — ACCEPTED, not rewired: the gauge ampacity table is deliberately conservative and real 2.5 mm² carries >20 A short-term; the blower peaks ~15 A. Build in 4 mm² if you want extra margin." },
  { id: "f-con-5", block: "rtmr-const", position: 5, ratingA: 5, name: "Headlight switch + column flash (constant feed)", circuit: "c-headlights", source: "bus", feeds: "Constant battery into sw-headlight.30 (so the dash switch is alive key-off — high beams + park override work without the key) AND into sw-flash.in (column flash-to-pass works key-off). Peak draw ~2.5 A (PARK lamp current via switch override + coil triggers); steady < 0.3 A." },
  { id: "f-con-6", block: "rtmr-const", position: 6, ratingA: 5, name: "Interior light", circuit: "c-interior", source: "bus", feeds: "Courtesy light + door switches" },
  { id: "f-con-7", block: "rtmr-const", position: 7, ratingA: 5, name: "Ignition switch feed", circuit: "c-ignition", source: "bus", feeds: "Constant battery → ign-switch.30 (w-ign-30). The ignition switch now carries only the ign-main + starter relay-coil triggers (~0.3 A total) after the relay refactor, so 5 A is ample. Was the cigar-lighter spare; ACTIVATED 2026-07-27 (design review H1) so the ~2 m cabin run to the switch is no longer protected only by the 70 A battery MIDI — the harness-fire path this rebuild exists to eliminate." },
  { id: "f-con-8", block: "rtmr-const", position: 8, ratingA: 0, name: "Spare (was horn coil feed)", circuit: "c-future-spare", source: "bus", feeds: "Freed 2026-07-29 — the horn relay moved into the front RTMR; its coil +12V now taps the front constant splice (rtmr-front.BUS), so this rtmr-const feed is no longer needed. Was briefly the M3 horn coil feed (2026-07-27), and the flasher-feed spare before that (2026-05-28).", future: true },
];
