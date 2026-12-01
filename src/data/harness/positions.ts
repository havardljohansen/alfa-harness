/**
 * Approximate top-view positions of harness components, in car-reference
 * millimetres.
 *
 * Coordinate system (see `car-dimensions.ts`):
 *   Origin = front bumper centreline.
 *   +X     = passenger side (right of car, LHD convention).
 *   -X     = driver side (left).
 *   +Y     = aft (toward rear).
 *
 * STATUS: All positions are APPROXIMATIONS based on general 105-series
 * layout knowledge. They are good enough for the top-view diagram and for
 * sanity-checking wire-routing length bands, but they are NOT
 * survey-accurate. When physically measuring the car, refine these against
 * Alfa Body Shop Manual #1570 (1970), pages 13-14 — the canonical chassis
 * dimensions diagram with ~40-50 measured datum points.
 *
 * Future-only components (e.g. `k6plus-*`, `*-155`, `o2-sensor`) share the
 * physical envelope of their nord-engine counterparts and are not separately
 * positioned; the top-view falls back to the active component's position.
 */
export const componentPositions: Record<string, { x: number; y: number }> = {
  // ----- Front lighting cluster (Y ≈ 100-400) ------------------------------
  "hl-L":     { x: -650, y: 200 },  // headlight, driver side (front corner)
  "hl-R":     { x:  650, y: 200 },  // headlight, passenger side
  "park-fl":  { x: -540, y: 150 },  // parking lamp, integrated with headlight
  "park-fr":  { x:  540, y: 150 },
  "turn-fl":  { x: -420, y: 230 },  // front turn, below headlights
  "turn-fr":  { x:  420, y: 230 },
  "horn-hi":  { x: -200, y: 300 },  // horns behind grille, side-by-side
  "horn-lo":  { x:  200, y: 300 },

  // ----- Front fenders (side repeaters, Y ≈ 700) ---------------------------
  "side-l":   { x: -780, y: 700 },  // fender-mounted side repeater
  "side-r":   { x:  780, y: 700 },

  // ----- LH front power-distribution cluster (Y ≈ 400-700) ----------------
  // The Bussmann RTMRs, Littelfuse PDM, battery, and the front grounding hub
  // all live tightly together on the LH inner-fender / front cross-member
  // area — the modern "power-distribution corner" of the engine bay. Heavy
  // cables stay short here; only the relay outputs and triggers fan out.
  "battery":     { x: -580, y: 450 },  // LH front-fender well
  "rtmr-front":  { x: -340, y: 550 },  // Front-clip power centre (non-bussed RTMR — replaced the PDM 2026-07-27), slightly inboard
  "rtmr-const":  { x: -470, y: 560 },  // Bussmann constant-bus RTMR
  "rtmr-ign":    { x: -470, y: 660 },  // Bussmann ignition-bus RTMR (below rtmr-const)
  "gnd-eng":     { x: -400, y: 720 },  // engine-bay HUB ground (on the RTMR plate's M-stud)
  "rly-horn":    { x: -560, y: 600 },  // in the non-bussed front RTMR (M3 low-side, one-wire ground-type button — a bussed RTMR can't ground-switch it); homed there 2026-07-29 (was an external base after M3 2026-07-27)
  "sw-master":   { x: -560, y: 500 },  // battery master disconnect in the battery − lead (L4) — between the battery and the hub ground
  "jct-turn-tell": { x: -420, y: 600 },
  // #22 one-wire-per-cavity splices, a few cm behind their blocks.
  "jct-pos-ign":   { x: -380, y: 620 },
  "jct-turn-com":  { x: -430, y: 590 },
  "jct-turnL-out": { x: -440, y: 600 },
  "jct-turnR-out": { x: -440, y: 610 },
  "jct-wa-feed":   { x: -440, y: 2105 },
  "jct-fa-gnd":    { x:   40, y: 1820 },  // heat-shrink butt-splice in the loom, ~5 cm from the two turn relays in rtmr-const
  "jct-park-front": { x: -360, y: 640 }, // F5: front parking-lamp OR splice in the engine-bay loom
  "jct-park-rear":  { x: -360, y: 680 }, // F5: rear tail/park OR splice in the engine-bay loom
  "gnd-front":   { x: -280, y: 480 },  // front-clip chassis ground stud, adjacent

  // ----- Engine bay (Y ≈ 800-1700) -----------------------------------------
  // Engine itself sits roughly centred along X but slightly tilted in the 105.
  "alternator": { x: -200, y: 1050 }, // front-LH of engine block
  "starter":    { x:  300, y: 1450 }, // rear-RH (bell-housing side)
  "coil":       { x:   50, y: 1100 },
  "dist":       { x:  -50, y: 1150 }, // beside coil on the head
  "snd-temp":   { x:    0, y: 1200 }, // coolant temp sender, head
  "snd-oil":    { x:  120, y: 1300 }, // oil pressure sender, block (gauge)
  "sw-oillight":{ x:  150, y: 1330 }, // oil pressure switch, block (warning)

  // ----- Main-loom firewall connector bracket (MEASURED 2026-05-29) -------
  // All the connectors that lead "backwards" out of the main loom cluster on
  // a bracket at (-480, 1700) — engine-bay-side, just ahead of the firewall.
  // Wires plug into these connectors and then dive through the SAME firewall
  // hole at (-460, 1745) to reach dash / rear / switches:
  //   bh1 — power & instruments (2× 10-way GT 280)
  //   bh2 — lighting & signal triggers (1× 12-way GT 280)
  //   bh3 — rear loom (8-way; continues under-floor to the boot)
  //   sw3 — 3-way switch-cluster connector (low-current)
  // All four are positioned at the bracket with small X-jitter so they're
  // visible separately on the diagram.
  "bh1":      { x: -490, y: 1700 },
  "bh2":      { x: -480, y: 1700 },
  "bh3":      { x: -470, y: 1700 },
  "sw3":      { x: -460, y: 1700 },
  // bh4 (front-clip handoff): the front-clip module unplugs at the same
  // RTMR/PDM cluster — the front-clip pigtail terminates here, on the
  // main-loom side. Pinned to the cluster area for now (USER 2026-05-29);
  // a few mm offset from PDM/RTMRs so it's visually separable.
  "bh4":      { x: -400, y: 620 },

  // ----- Firewall (Y ≈ 1700-1800) ------------------------------------------
  // Boundary connectors mounted on the firewall
  "em1":      { x:  200, y: 1720 }, // 12-way engine-management boundary
  "fc":       { x:  350, y: 1720 }, // 4-way fan-adapter boundary
  // Master-cylinder area (LH firewall, brake switches sit on / near it)
  "sw-brake":     { x: -480, y: 1730 }, // primary brake-light switch
  "sw-brake-2":   { x: -460, y: 1745 }, // back-up brake-light switch (parallel)
  "sw-brake-diff":{ x: -400, y: 1700 }, // brake-pressure diff valve, near master cyl

  // Wiper motor (firewall LH-centre)
  "wiper":       { x: -200, y: 1830 },
  // Washer pump (typical 105 is firewall-mounted, LH)
  // washer-pump moved 2026-05-31 to the foot-pump cluster — see line below.
  // Heater fan motor (in heater box, centred on firewall — MEASURED 2026-05-29)
  "heater-fan":  { x:    0, y: 1850 },

  // ----- Dashboard (Y ≈ 1900-2150) -----------------------------------------
  // dl connector dropped 2026-05-31 (task #38) — instr-pwm wires direct now
  "instr-pwm":   { x:  -80, y: 1990 }, // small PWM module mounted behind the dash
  // jct-sw3-instr-or + jct-sw3-fan-or REMOVED 2026-07-27 (F1) — the diode-OR
  // junctions were redundant (cumulative switch already does the OR).
  "gnd-dash":    { x: -450, y: 1960 }, // dash ground hub (steering column boss)

  // Instrument cluster — gauges arranged centre-of-dash
  "g-fuel":   { x: -280, y: 1970 },
  "g-fuel-c": { x: -210, y: 2040 }, // service-break GT 150 connector at back of fuel housing
  "wl-fuel":  { x: -310, y: 1955 }, // low-fuel warning lamp mountedIn g-fuel housing
  "g-temp":   { x:  280, y: 1970 },
  "g-temp-c": { x:  350, y: 2040 }, // service-break GT 150 connector at back of coolant housing
  "g-speedo": { x: -150, y: 1980 },
  "g-speedo-c": { x: -80, y: 2040 }, // service-break GT 150 connector at back of speedo housing
  "g-tach":   { x:  150, y: 1980 },
  "g-tach-c": { x:  220, y: 2040 }, // service-break GT 150 connector at back of tach housing
  "g-oil":    { x:  340, y: 1970 },
  "g-afr":    { x: -340, y: 1970 }, // permanently-fitted wideband AFR (EM1.12)
  "g-afr-c":  { x: -380, y: 2040 }, // service-break GT 150 connector at back of AFR housing
  "wl-main":  { x:    0, y: 1950 },
  "wl-charge":{ x:  -30, y: 1955 },
  "wl-oil":   { x:   30, y: 1955 },
  "wl-brake": { x:  -60, y: 1955 },
  "wl-turn":  { x:   60, y: 1955 },

  // Dash switches — clustered to the LH of the steering column
  "sw-headlight":{ x: -380, y: 2030 },
  "sw-hazard":   { x: -300, y: 2030 },
  "washer-pump-switch": { x: -440, y: 2080 },  // foot pump under the dash — replaced sw-washer 2026-05-31
  "washer-pump":  { x: -480, y: 2080 },  // electric pump mounted next to the foot pump in the cabin
  "wa":           { x: -420, y: 2100 },  // 2-pin GT 150 service-break for the washer module
  "rly-washer":   { x: -460, y: 2110 },  // small SPST relay inside the washer module bracket

  // The 3-way switch cluster (wiper / instr-lights / heater-fan) is mounted
  // as a small detachable sub-assembly at (-450, 1060) — MEASURED 2026-05-29.
  // The switches sit forward, on a sub-panel in the engine-bay area; their
  // sw3 connector lives at the firewall bracket (-460, 1700) above.
  "sw-wiper":    { x: -460, y: 1050 },
  "sw-instr":    { x: -460, y: 1070 },
  "sw-heaterfan":{ x: -440, y: 1060 },
  // Stalk switches on the column
  "sw-flash":    { x: -500, y: 2080 },
  "sw-turn":     { x: -510, y: 2090 },
  "sw-horn":     { x: -450, y: 2100 }, // horn ring / centre boss

  // Accessory loads on the dash
  "usb-charge": { x: -100, y: 2120 },
  "stereo":     { x:  100, y: 2120 },

  // ----- Cabin (Y ≈ 2150-2900) ---------------------------------------------
  "sw-reverse": { x:   30, y: 2350 }, // gearbox top, mid-cabin
  "sw-door-l":  { x: -730, y: 2300 }, // door A-pillar / jamb switch
  "sw-door-r":  { x:  730, y: 2300 },
  "int-light":  { x:    0, y: 2700 }, // centre of roof, above rear-seat ish

  // ----- Boot / rear loom (Y ≈ 3300-4080) ----------------------------------
  "snd-fuel":  { x:    0, y: 3550 }, // tank-top sender
  "fuel-pump": { x:    0, y: 3000 }, // MEASURED 2026-05-29 — centreline, fwd of tank
  "sb-fuel":   { x:    0, y: 2850 }, // fuel-pump service break (#32), on the pump pigtail ~150 mm forward of the pump
  "gnd-rear":  { x: -350, y: 3950 }, // rear ground hub, under boot floor LH

  "tail-rl":   { x: -560, y: 4030 },
  "tail-rr":   { x:  560, y: 4030 },
  "turn-rl":   { x: -560, y: 4045 }, // integrated with tail housing
  "turn-rr":   { x:  560, y: 4045 },
  "plate":     { x: -180, y: 4060 }, // licence plate lamp, LH
  "plate-r":   { x:  180, y: 4060 }, // licence plate lamp, RH
  "reverse":   { x:    0, y: 4055 }, // reverse light, centre-rear

  // ----- Placed 2026-11-30 for the run-length checklist (ESTIMATES) -------
  // These had wires but no position. Rough placements — the in-car tape
  // session (MEASURE-CHECKLIST.md) is what confirms the runs that matter.
  "jct-front-pwr": { x: -320, y: 590 },  // distribution block next to rtmr-front
  "ign-switch":    { x: -420, y: 2070 }, // column / dash, LH of the wheel
  "fog-l":         { x: -450, y: 120 },  // under-bumper fog lamp, driver side
  "fog-r":         { x:  450, y: 120 },
  "engine-block":  { x:    0, y: 1250 }, // strap lug on the block (strap runs to gnd-eng)
  "rly-fa":        { x:   20, y: 1830 }, // inside the fan adapter at the heater box

  // flasher lives inside rtmr-const (not separately positioned)
  // o2-sensor (future) under car at the manifold, would be (50, 2000)
};
