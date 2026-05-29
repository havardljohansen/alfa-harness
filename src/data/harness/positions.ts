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

  // ----- Front grounding hub -----------------------------------------------
  "gnd-front": { x: -350, y: 450 }, // bolted to front cross-member, LH

  // ----- Engine bay (Y ≈ 800-1700) -----------------------------------------
  // Engine itself sits roughly centred along X but slightly tilted in the 105.
  "alternator": { x: -200, y: 1050 }, // front-LH of engine block
  "starter":    { x:  300, y: 1450 }, // rear-RH (bell-housing side)
  "coil":       { x:   50, y: 1100 },
  "dist":       { x:  -50, y: 1150 }, // beside coil on the head
  "snd-temp":   { x:    0, y: 1200 }, // coolant temp sender, head
  "snd-oil":    { x:  120, y: 1300 }, // oil pressure sender, block (gauge)
  "sw-oillight":{ x:  150, y: 1330 }, // oil pressure switch, block (warning)

  // Battery — typically LH front-fender well on the 105 GT
  "battery": { x: -550, y: 950 },

  // ----- Firewall + RTMR plate (Y ≈ 1700-1800) -----------------------------
  // Engine-bay grounding star (RTMR plate's M5 boss, engine side of firewall)
  "gnd-eng":  { x: -450, y: 1750 },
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
  "washer-pump": { x: -350, y: 1820 },
  // Heater fan motor (in heater box, RH-centre of firewall)
  "heater-fan":  { x:  250, y: 1850 },

  // ----- Dashboard (Y ≈ 1900-2150) -----------------------------------------
  "dl":          { x:    0, y: 1980 }, // dim-adapter boundary, centre dash
  "instr-pwm":   { x:  -80, y: 1990 }, // dim adapter module (behind dl)
  "gnd-dash":    { x: -450, y: 1960 }, // dash ground hub (steering column boss)

  // Instrument cluster — gauges arranged centre-of-dash
  "g-fuel":   { x: -280, y: 1970 },
  "g-temp":   { x:  280, y: 1970 },
  "g-speedo": { x: -150, y: 1980 },
  "g-tach":   { x:  150, y: 1980 },
  "g-oil":    { x:  340, y: 1970 },
  "g-afr":    { x: -340, y: 1970 }, // permanently-fitted wideband AFR (EM1.12)
  "wl-main":  { x:    0, y: 1950 },
  "wl-charge":{ x:  -30, y: 1955 },
  "wl-oil":   { x:   30, y: 1955 },
  "wl-brake": { x:  -60, y: 1955 },
  "wl-turn":  { x:   60, y: 1955 },

  // Dash switches — clustered to the LH of the steering column
  "sw-headlight":{ x: -380, y: 2030 },
  "sw-hazard":   { x: -300, y: 2030 },
  "sw-wiper":    { x: -440, y: 2050 },
  "sw-washer":   { x: -440, y: 2080 },
  "sw-instr":    { x: -440, y: 2020 },
  "sw-heaterfan":{ x:  300, y: 2050 }, // RH side of dash, near heater controls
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
  "fuel-pump": { x: -300, y: 3500 }, // beside tank, LH (typical Carter location)
  "gnd-rear":  { x: -350, y: 3950 }, // rear ground hub, under boot floor LH

  "tail-rl":   { x: -560, y: 4030 },
  "tail-rr":   { x:  560, y: 4030 },
  "turn-rl":   { x: -560, y: 4045 }, // integrated with tail housing
  "turn-rr":   { x:  560, y: 4045 },
  "plate":     { x: -180, y: 4060 }, // licence plate lamp, LH
  "plate-r":   { x:  180, y: 4060 }, // licence plate lamp, RH
  "reverse":   { x:    0, y: 4055 }, // reverse light, centre-rear

  // flasher lives inside rtmr-const (not separately positioned)
  // o2-sensor (future) under car at the manifold, would be (50, 2000)
};
