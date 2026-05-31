# Physical TODO — things to verify with the car / loom in hand

Items that can't be resolved in code — they need physical access to the car, the
loom, the actual switch in your hand, a multimeter, a tape measure. Each item
flags what we're assuming in the model today, so when you check, you know what
"matches" vs "needs a model update."

When you verify something, leave the result inline (date + finding) so the next
session has the trail. Don't delete items — strike them through `~~like this~~`
so the history is preserved.

---

## Verified components — online sweep 2026-05-28

Comprehensive online verification of original 105/115 component behaviour
vs our model. Deep dive with sources lives in `VERIFIED-COMPONENTS.md`;
this is the summary.

| System | Status | Notes |
|---|---|---|
| Ignition switch | ✅ match | DIN 30/15/50; terminal 16 (ballast bypass) N/A — no ballast |
| Charging system | ✅ match | B+/D+/case-gnd; w-wl-charge handles self-excitation correctly |
| Coil + ballast | ⚠ **DECISION NEEDED** | Modern coil = current model OK. Original Marelli = need to add ballast + ign-switch terminal 16 bypass |
| Starter | ✅ match | rly-starter SPDT → solenoid S; R terminal correctly omitted |
| Brake light switch | ✅ provisioned (2026-05-28) | Second switch sw-brake-2 + parallel jumper wires added as future; today's harness pre-routes them so adding the second switch later is plug-in |
| Brake-failure warning lamp | ✅ provisioned (2026-05-28) | wl-brake + sw-brake-diff + 3 wires added as future; bh1 sense wire pre-routed |
| Reverse light switch | ✅ match | 2-wire switched +12 V in gearbox |
| Senders (fuel/oil/temp) | ✅ topology match | Resistance curves documented for part sourcing |
| Hazard switch | ✅ functional | Period switch has internal flashing lamp; we use the green turn tell-tale instead |
| H4 bulbs both filaments | ✅ match | Confirmed normal-by-design (momentary); recommend Philips/Osram |

**Decisions taken 2026-05-28:**
1. **Coil**: stick with modern 3 Ω (no ballast). Model unchanged.
2. **Brake redundancy**: PROVISIONED as future — `sw-brake-2` + parallel jumper wires (w-brake-in-2, w-brake-out-2) present in the model as `future: true`. Today's build runs the jumpers + caps them; future install = plug in the second pressure switch.
3. **Brake-failure warning lamp**: PROVISIONED as future — `wl-brake` + `sw-brake-diff` + 3 wires (w-wlbrake-feed, w-wlbrake-sense, w-brakediff-gnd) present as `future: true`. Bh1 absorbs the sense wire (now at 20/20 pin budget). 4 new test scenarios exercise the future architecture so we know it'll work when fitted.

See `VERIFIED-COMPONENTS.md` for the full rationale + source quotes + AlfaBB
thread links.

---

---

## Headlight switching — RESOLVED via AlfaBB 2026-05-28

### `[x]` Headlight switch — does LOW + HIGH simultaneous output exist?
**RESOLVED 2026-05-28 via AlfaBB forum thread** — three independent
responders converged on the same answer: on the 2-headlight Junior switch,
**LOW and HIGH are mutually exclusive at the contacts**. The 4-headlight
GTV variant has overlapping contacts (its design intent: keep outers on
when high is selected so all 4 lamps light), but that's a different switch
part. The 2-headlight Junior switch never produces both outputs hot
simultaneously from the dash. The ONLY path to both H4 filaments lighting
on this car is the column flash stalk (sw-flash) held while the dash is at
LOW — by design + matches every car with flash-to-pass.

**Action taken**: collapsed `sw-headlight` from the 6 compound positions
(interpretation 1) to 4 mutually-exclusive positions (Off / Park / Low /
High). Dropped the `low-plus-high-run` and `park-plus-high-key-off`
scenarios; added `flash-while-low` to assert the only legitimate both-on
path. Removed the "both-on wear" UX concern. No interlock relay needed.

**Sources**: AlfaBB responders BaselJ (1300 Junior 2-headlight S1),
quadrifolio (general 2- vs 4-headlight switch knowledge), Neil Martin
(Spider experience). Thread reference recorded in task #17 closure.

### `[ ]` Headlight switch — rotary + lever position count (final detail)
**Status partially resolved by the above** — forum responses are consistent
with the simpler 4-position model (Off / Park / Low / High, mutually
exclusive). Physical confirmation of exact knob/lever geometry still
useful when you're with the car but no longer blocks the design.

**How to check:** rotate the knob + flip the lever through every
combination. Probe the 4 output pins. Confirm the contact map matches
what's now in `sw-headlight.positions`.

### `[ ]` Headlight switch — does the knob have a "press in" flash function?
**Why:** the Owner's Manual mentions "press on the knob" as a separate
action. We've put flash-to-pass on the column lever (`sw-flash`) — if your
dash knob also has a press-in flash, we'd want to know (though it doesn't
fundamentally change the architecture — same end behaviour as the column
stalk).

**How to check:** with knob at OFF or PARK, try pressing the knob inward
and see if the HIGH output pin energises momentarily.

### `[ ]` Headlight switch — count actual wires + their colours
**Why:** confirms the 4-wire architecture. Cross-references which output
terminal carries which colour in the factory loom (informs the wire colour
assignments in `wires.ts`).

**How to check:** count wires at the switch connector; note each colour
and which switch terminal it leaves.

### `[x]` Column stalk push-in — flash LOW or HIGH? RESOLVED via AlfaBB 2026-05-28
**Factory finding:** on **all 105/115 cars (Giulia GT, GTV, Spider, Junior,
including the 2-headlight Step nose)**, pushing the column stalk IN flashes
**LOW beams**, not high. Confirmed by:
- '67 Step nose owner direct report (push stalk → low beams flash; with
  high beams already on, push stalk also flashes low filaments → both
  filaments lit simultaneously, dimmer due to shared bulb load)
- Multiple AlfaBB threads cross-referenced via search summary: *"On all
  105/115 cars, the flash-to-pass function is on the low-beam circuit"*

**Model state (2026-05-28):** we deliberately flash **HIGH** (deviation
from factory). Rationale — period-correct isn't a project priority, and
flash-HIGH is the technically leaner + more functional choice on our
modernized harness:
- HIGH-beam relay common is constant from PDM main → flash-to-pass works
  key-off out of the box
- LOW-beam relay is ign-gated (our asymmetric design) → flash-LOW would
  cost either key-off capability (B1) or the auto-off-key-out benefit (B2)
- HIGH is more visible as a daylight warning (kjørelys-mandate context)
- Modern driver expectation matches (every car since ~1980 flashes high)

**No further action needed.** Note left for the trail because someone
reading the AlfaBB threads later will otherwise assume our flash-HIGH is a
bug. See `components.ts` sw-flash for the in-code note.

---

## Wiper motor — choose 4-wire over 3-wire

### `[x]` Wiper motor topology — Architecture A confirmed 2026-06-01

**Verified:** Bosch 4-wire DIN-72552 motor has TWO separate +12V supply
terminals (53 + 53b) for the two speeds, with a small dropping resistor
bolted to the motor body that creates the LOW-speed voltage drop on one
of the two paths. Both supply terminals carry the FULL motor current
(~5–10 A) when their respective speed is selected. Activation is
mutually exclusive — only one terminal hot at a time.

| Terminal | Function |
|---|---|
| `53` | LOW-speed supply (full current, voltage reduced by external dropping resistor) |
| `53b` | HIGH-speed supply (full current, direct armature feed) |
| `53a` | External park-cam contact (4-wire variant only — internal switch closed during mid-cycle) |
| `31` | Common ground |

The "shunt winding" wording in the DIN-72552 spec refers to the older
internal-shunt-field architecture; modern Bosch motors of this era
implement the same terminal labels via an **external bolted dropping
resistor** between the supply paths. Same behavior, different mechanism.

Sources (task #40):
- doityourself.com forum thread on 4-wire wiper motor wiring: "Two extra
  wires go to a resistor that bolts to the motor to give you the 2 speeds."
- User-recall: ordered 4-wire motor included a small component (resistor)
  to bridge two of the wires — matches the dropping-resistor pattern.

Self-park works via rly-wlow's NC contact (87a → 53a → motor's internal
park-cam contact). A 3-wire motor missing the 53a pin will work but
loses external self-park (motor stops wherever the switch was released).

**Recommendation:** 4-wire replacement motor. The modern aftermarket
options for 105/115 cars (Classic Alfa, Alfaholics, Centerline) all expose
4 pins by default. The 3-wire variant is the period-original Bosch
0 390 326 002 (Alfa PN 105 02 65 052 04) — fine if you specifically want
period-correct, but accept the self-park downgrade with our topology.

**Compatibility table:**

| Motor topology | Plug-in fit | Self-park | Notes |
|---|---|---|---|
| 4-wire Bosch (53/53a/53b/31) | ✅ direct | ✅ full | recommended |
| 3-wire (53/53b/31, internal park) | ✅ leave 53a unconnected | ⚠ degraded — relay's NC output goes nowhere | acceptable |
| 3-wire (+/slow-ctrl/fast-ctrl) | ❌ — different topology | n/a | NOT compatible — would require rewiring rly-wlow & rly-whigh from switched-power to switched-ground |

**How to check the motor:** before connecting, peek at the motor's
nameplate / Bosch part number, or measure terminal continuity (53a should
show internal continuity to park-cam contact when at rest; in a 3-wire
motor there's simply no 53a pin to probe).

**Action when sourcing:** order a 4-wire motor unless period-correct trumps
self-park; record the part number + supplier in the BOM. The wire colours
on aftermarket motors are NOT standardised — confirm wire-to-terminal
mapping against the motor data sheet, don't rely on colour alone.

---

## Wire route lengths — measurements to refine the model

### `[ ]` Measure actual cross-zone routes
**Why:** `zones.ts` `zoneLinks` derives wire lengths from estimated route
distances. Real measurements would let us cut wires more precisely (less
waste). Currently each zone link has a `routeMm` estimate; the deduced lengths
have ±10% slop.

**How to measure:** with a tape measure or string, route a string along the
actual physical path the loom would take between each pair of zones. Record
the measurement.

**Zones to verify** (priorities — most-leveraged first):
- **`engine-front → dash` (currently 1300 mm) — HIGHEST PRIORITY.** With the
  RTMR cluster at front-left near the battery, ~10-12 wires (ign feed, hazard,
  HL switch input, flash input, gauges, accessory, turn switch, interior,
  main-relay trigger, etc.) share this route. A 100 mm error here multiplies
  into ~1.2 m of total wire under/over-spec. Measure: from the RTMR-const
  input stud location → across the inner fender / firewall edge → through
  the BH1 grommet → land at the back of the dash.
- `engine-front → engine-rear` (currently 800 mm) — front cluster to coil /
  distributor / oil + temp senders at the back of the bay. Affects the coil
  feed, tach signal, sender returns.
- `dash → rear` (currently 3000 mm) — BH3 spine to the boot. Affects fuel
  pump, fuel sender, rear tails, brake jumper, reverse.
- `cabin → rear` (1900 mm) — under floor route (less used, mostly the rear
  ground trunk).
- `battery → engine-front` (currently 900 mm) — if battery is RIGHT next to
  the RTMR/PDM cluster, this could drop to ~300-500 mm. Affects PDM main
  feed cable and battery → constant-RTMR input stud.
- `dash → cabin` (600 mm) — interior light to door switches.
- `battery → engine-rear` (currently 700 mm) — likely OBSOLETE with the
  battery-and-RTMR cluster both at the front; this link may have no wires
  actually using it. Confirm and consider removing.

### `[ ]` Confirm cross-car jumper lengths (front + rear panels)
**Why:** `wires.ts` has `slackMm: 1000` on the L→R jumpers (`w-pos-fr`,
`w-pos-rear-R`, `w-brake-R`) based on the blueprint dimensions (car width 1580,
track 1324). Measure the actual panel-traversal distance you'll route.

**How to measure:** with the front clip or rear panel in hand, route a string
from LH lamp socket to RH lamp socket along your planned wire path.

### `[ ]` Wire route from dash ground block to engine-bay hub (BH1 path)
**Why:** the dash ground trunk is heavy (6 mm²) and currently routed dash →
engine-rear. Verify the actual path (might want to go around BH1's connector
position rather than through it).

---

## Bulb / lamp sizing

**Policy:** size wires + fuses for incandescent worst-case load throughout.
LED retrofits (likely to land later on at least some lamps) then become a
transparent upgrade — they draw less through already-correctly-sized wiring,
no harness rework needed. The trade-off: nothing gets downsized for LEDs
upfront, but nothing breaks if you mix-and-match incandescent and LED, or if
you ever revert to incandescent.

### `[ ]` When LEDs land — confirm flasher unit is LED-compatible
**Why:** the turn-signal flasher rate is current-sensitive on classic
bi-metallic / thermal flashers — drop the load to LED levels and the flash
rate goes fast/erratic (the "hyperflash" problem signaling a blown bulb on
modern cars). The Tridon/electronic flasher we've specified is rated for
LED loads, but worth verifying when you actually fit the LEDs that the rate
stays compliant (~60-120 flashes/min per ECE R48).

### `[ ]` When LEDs land — confirm no flicker on parking/tail circuits
**Why:** LEDs on the ignition-on auto-running-light feed (via f-ign-10)
should be steady. Some cheaper LED bulbs flicker on slightly-rippled DC if
the alternator output isn't smooth. Easy bench-check.

### Wattages the model is sized for (incandescent worst case)
- Headlamps: H4 60 W high / 55 W low (~5 A per filament)
- Brake/stop: 21 W per side (~1.8 A each, ~3.5 A both)
- Tail/parking: 5 W per lamp
- Plate: 5 W per lamp
- Turn signals: 21 W per filament (one side flashing = ~1.8 A)
- Reverse: 21 W (~1.8 A)
- Interior: 10 W
- Horn: ~5 A each (×2 = ~10 A peak)
- Heater blower: ~15 A (highest non-headlamp load)

These are the figures fuses + wires are sized against. Anything you replace
with LED draws ~10-20% of these numbers, well within the existing margins.

---

## Switch wiring / pinout verifications

### `[ ]` Wiper motor terminal colours at 53 / 53a / 53b
**Why:** we committed to `w-wpark-out: White/Black` (53a, park) and
`w-whigh-out: Red` (53b, high) based on Bosch convention. Your motor might
differ.

**How to check:** open the wiper motor connector; note which wire colour goes
to which terminal number.

### `[ ]` Flasher unit pinout (49 / 49a / 31 / C)
**Why:** the model assumes 49=input from constant, 49a=flashed output, 31=ground,
C=tell-tale. Confirm against your physical flasher (Italian period flashers
sometimes used non-standard pin labels).

### `[ ]` Horn relay common colour (factory)
**Why:** `w-horn-30` is set to Violet to match the heavy horn wire convention,
but the factory horn-relay COMMON might be a different colour (probably Black
or Red, fed direct from the battery feed). Flagged as a best-guess.

### `[ ]` Interior light feed colour
**Why:** `w-int-feed` is set to Black based on the factory schematic showing
Black for the interior light circuit. Some `105`-series cars used Red for the
constant feed and Black only for the door-switch returns. Confirm against the
diagram or the actual loom remnant.

---

## Mounting / fit-up

### Battery location (DECIDED)
**Front of engine compartment, driver (LEFT) side, close to the radiator.**
Drives the PDM + RTMR mounting cluster decisions below.

### `[ ]` PDM physical mount point — within the front-left cluster
**Why:** PDM is ~150 × 100 × 50 mm, IP69K, 100 A. With battery front-left,
mounting the PDM in the same area keeps the heavy battery → PDM feed cable
short (low voltage drop on headlamp current) AND keeps the beam-output wires
short to the LH headlight. The RH headlight gets ~1 m cross-front run via
the radiator support (already accounted for in `w-hl-lo-R` / `w-hl-hi-R`).

**How to check:** identify a flat patch of inner-fender or front-cross-member
sheet metal close to the battery + reachable from BH4. Photograph candidates.

### `[ ]` RTMR mounting — both blocks on the left of the engine bay
**Why:** each RTMR is ~100 × 100 × 60 mm. Mounting both alongside the
battery and PDM keeps all heavy feeds short:
- `rtmr-const` input stud → battery + (~30 cm)
- `rtmr-ign` input stud → ign-main relay output → battery + via constant side
- `gnd-eng` (battery − hub) → engine-bay ground block (~30 cm)

Commit `0b884be` already recorded the LEFT side decision; this confirms the
specific area (front-left, alongside battery).

**How to check:** confirm there's room for both blocks side-by-side or
stacked, with input studs accessible for ring-terminal-on-stud connections.

### `[ ]` BH1 / BH2 / BH3 / BH4 bulkhead grommet locations
**Why:** the factory had specific firewall pass-throughs. Modern Metri-Pack /
GT 280 connectors need either re-using those or drilling new grommets.
Bulkhead positions should be reachable from the front-left RTMR cluster
without crossing over the engine.

**How to check:** locate the existing firewall holes; measure their diameter;
confirm they'll fit the chosen connectors with appropriate grommets. If
re-drilling, place near the LEFT side of the firewall for shortest dash-side
runs from the engine-bay cluster.

### `[ ]` Ground stud locations
**Why:** every detachable module's ground block needs a chassis-side stud to
land its trunk. Four spots:
- **`gnd-eng`** (engine-bay hub): front-left, near battery − (decided)
- **`gnd-front`** (front-clip block): front cross-member, near the headlights
- **`gnd-dash`** (dash block): under-dash sheet metal, central
- **`gnd-rear`** (rear panel block): inside the boot, on the rear panel

**How to check:** identify or drill mounting points for ring-terminal-grade
M6 / M8 studs at each location. Clean to bare metal where the ring lands;
seal/protect afterward.

---

## Fan-adapter module — verify when adapter is built (added 2026-05-29)

**Context:** The 3-wire heater fan (GND + HIGH winding + LOW winding) plugs into the chassis loom via a new 4-pin connector `fc`. Behind `fc`, a tiny detachable `fan-adapter` sub-harness houses 1× SPDT relay (`rly-fa`) and the motor itself. The chassis loom carries a single gate relay (`rly-fan` in `rtmr-ign`) and a 2-diode OR (1N4007 × 2) for the gate-coil trigger.

- [x] **fc connector exact PN — RESOLVED 2026-05-29.** Aptiv 4-way GT 280 sealed pair: male **13521461** + female **13521459** + optional grey 4-way TPA **15430898**. Same terminal/seal family as the existing 12-way bulkhead plugs (uses 15304718/19/20-L female, 15304724/30/31-L male, seals 15366065/66/67). NOT in either prior Mouser order — need to add to next order. Verified via Custom Connector Kits product page; confirm in-hand before crimping.
- [ ] **Confirm fan-motor wire labelling.** Measure resistance between each pair on the 3-wire fan to confirm HIGH and LOW windings:
  - HIGH↔GND should read lower resistance (~0.5–1 Ω, draws ~15 A)
  - LOW↔GND should read higher resistance (~1–2 Ω, draws ~6–10 A)
  - HIGH↔LOW should NOT be a direct short — these are separate windings sharing only the chassis-side ground
  - Note the wire colours / any labels supplied with the fan, update `heater-fan` component note
- [ ] **Measure actual HIGH + LOW current draws.** Inline DC ammeter on each winding's lead at 12 V. Update `f-con-4` rating if either draws > 15 A continuous (we have 20 A there with 5 A headroom).
- [ ] **Pick the adapter enclosure.** Small sealed plastic box clipped near the heater housing is the current plan. Confirm fit — easier to do once the fan is mounted and the heater box is in place.
- [ ] **Order the +1 SPDT** (Song Chuan 301-1C-S-R1 — same PN as existing chassis relays) when the next Mouser order goes out. Already noted in the fan-adapter sub-build BOM.

## Top-view positions — refine against the body shop manual (added 2026-05-29)

**Context:** `src/data/harness/positions.ts` carries approximate (x, y)
positions in car-frame mm for every spatially-relevant component. The
top-view diagram at `/topview` reads them. Approximations are good enough
for visual sense-making and routing-distance sanity, but not for measuring
real wire lengths.

- [ ] **Pull the canonical chassis-dimensions diagram.** Alfa Romeo Body
      Shop Manual #1570 (1970), pages 13-14 — fold-out diagram with ~40-50
      "main unit attachments" dimensions in mm, 9 of them variant-specific
      across the six 105 sub-models. PDF mirror at
      `duettoinfo.com/alfa_romeo_duetto/shop/1570.pdf` (~page 16 in the
      scan). Save to `/reference/` (gitignored) once obtained.
- [ ] **Tape-measure firewall + dash datum points.** The firewall is the
      cleanest visible reference: measure (a) firewall to front-bumper face
      along the LH frame rail; (b) firewall to dash gauge centre; (c)
      LH-to-RH width at the firewall. These three numbers refine the
      Y-coordinates of everything from the engine bay to the dash.
- [ ] **Measure the engine-bay component cluster.** Battery NW corner,
      RTMR plate, em1 firewall location, alternator and starter centroids,
      master cylinder. All relative to the firewall + LH frame rail. The
      current positions in `positions.ts` are estimates only.
- [ ] **Measure the boot loom.** Fuel sender, fuel pump, gnd-rear, rear
      lamp centroids. Origin: rear bumper face + boot-floor centreline.
- [ ] **Update `positions.ts`** with measured values and remove the
      approximation note from each updated entry.

## GT 150 PN verification — `dl` + `sw3` (added 2026-05-30)

**Context:** On 2026-05-30 the model switched two connectors from GT 280 to
GT 150: `dl` (4-way, dim-adapter boundary) and `sw3` (10-way, 3-way switch
cluster). Both carry signal-gauge wires only; GT 150 is the right size for
the load. Triggered by GT 280 4-way sealed (13521461 / 13521459) being
stocked out at Mouser, leaving only the unsealed ASM variant.

`fc` STAYS GT 280 sealed — pin 1 carries ~15 A from the gated fan relay,
above GT 150's ~10 A per-cavity rating. `bh1`–`bh4` STAY GT 280 — the
main-harness bulkheads stay on the family the existing 12-way stock matches.

- [ ] **Confirm 4-way GT 150 sealed pair PNs** (for `dl`). Aptiv/Delphi
      family, 1.5 mm tab, 3.5 mm pitch, sealed. Likely sources: Mouser
      (search "GT 150 4-way"), Custom Connector Kits, EFI Connection,
      Waytek. Look for matched male + female. Document the PNs in
      `parts.ts` (`dim-adapter-sub-build`) and in `connectors.ts` (dl
      entry) once verified.
- [ ] **Confirm 10-way GT 150 sealed pair PNs** (for `sw3`). Same family,
      10 cavities. Same sources. Document in `parts.ts` (`sw3-cluster`)
      and `connectors.ts` (sw3 entry).
- [ ] **Confirm GT 150 terminal PNs at 22-20 AWG.** Male + female. The GT
      150 series uses its OWN terminals — NOT interchangeable with the GT
      280 terminals already on the shelf (different tab width). Order
      enough for 4 (dl) + 10 (sw3) = 14 per side, plus a 20% top-up
      margin → ~17 male + 17 female. Cable seals matched to the AWG.
- [ ] **Confirm GT 150 cavity-plug PN.** Need 1 (dl, pin 1 unused on
      adapter-side female in PWM variant) + 1 (sw3, the 10th cavity spare
      unless reused for a future shared ground).

If the family confirms compatibility with the existing IWISS / Engineer
PA-style open-barrel crimper, no new tool needed — same die size class.
Verify before crimping.

## Veglia dash gauges — verify wiring against the gauges on hand (added 2026-05-31)

**Context:** The user confirmed original Veglia/Jaeger gauges (not modern
replacements). On 2026-05-31 we refactored `g-fuel` from a 4-wire
voltage-sensing model to the correct 5-wire bi-metal heater architecture
(see ARCHITECTURE.md § Dash gauge architecture). One related question
remains: does the temp gauge get raw ignition or a stabilised voltage
from the fuel gauge?

- [ ] **Verify g-fuel wiring on the bench.** Pull the gauge off the
      cluster, identify the 5 terminals: `+I`, `out` (heater loop to
      sender), `back` (heater loop return), `ill`, `g`. Confirm `out` +
      `back` continuity through the gauge's internal heater coil.
      Confirm pinout matches the factory schematic before crimping the
      5-pin GT 150 connector.
- [ ] **Verify g-temp architecture.** Two possibilities:
      (a) Simple resistance-sense (model assumes this — `+I`, `s`, `ill`, `g`).
      (b) Stabilised-voltage input from `g-fuel` (Italian convention — some
          fuel gauges integrate a ~10V regulator that feeds the temp gauge
          too). If (b), the model needs a `stab` terminal added to both
          `g-fuel` (out) and `g-temp` (in), plus a wire between them.
- [ ] **Confirm snd-fuel terminals.** The vintage Veglia tank sender
      should be a 2-wire device (heater-loop in + out, case-grounded via
      the tank flange). Some replacement senders are 1-wire (signal +
      chassis ground) — if that's what's on hand, the model + harness
      need to revert to the simpler architecture.

## Notes for future entries

Add new items here as we discover them. Format: `[ ]` (or `[x]` if done, or
`~~strikethrough~~` if cancelled), short title, **Why** + **How**.
