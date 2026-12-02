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

**Blocks:** none — no longer blocks the design
**Status partially resolved by the above** — forum responses are consistent
with the simpler 4-position model (Off / Park / Low / High, mutually
exclusive). Physical confirmation of exact knob/lever geometry still
useful when you're with the car but no longer blocks the design.

**How to check:** rotate the knob + flip the lever through every
combination. Probe the 4 output pins. Confirm the contact map matches
what's now in `sw-headlight.positions`.

### `[ ]` Headlight switch — does the knob have a "press in" flash function?

**Blocks:** none — same end behaviour as the column stalk
**Why:** the Owner's Manual mentions "press on the knob" as a separate
action. We've put flash-to-pass on the column lever (`sw-flash`) — if your
dash knob also has a press-in flash, we'd want to know (though it doesn't
fundamentally change the architecture — same end behaviour as the column
stalk).

**How to check:** with knob at OFF or PARK, try pressing the knob inward
and see if the HIGH output pin energises momentarily.

### `[ ]` Headlight switch — count actual wires + their colours

**Blocks:** none — the build uses one colour and printed labels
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

**Blocks:** none — lengths are gated by the critical-run check (MEASURE-CHECKLIST.md)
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

**Blocks:** front-clip, rear-boot
**Why:** `wires.ts` has `slackMm: 1000` on the L→R jumpers (`w-pos-fr`,
`w-pos-rear-R`, `w-brake-R`) based on the blueprint dimensions (car width 1580,
track 1324). Measure the actual panel-traversal distance you'll route.

**How to measure:** with the front clip or rear panel in hand, route a string
from LH lamp socket to RH lamp socket along your planned wire path.

### `[ ]` Wire route from dash ground block to engine-bay hub (BH1 path)

**Blocks:** main-loom, dashboard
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

**Blocks:** none — only when LEDs are fitted
**Why:** the turn-signal flasher rate is current-sensitive on classic
bi-metallic / thermal flashers — drop the load to LED levels and the flash
rate goes fast/erratic (the "hyperflash" problem signaling a blown bulb on
modern cars). The Tridon/electronic flasher we've specified is rated for
LED loads, but worth verifying when you actually fit the LEDs that the rate
stays compliant (~60-120 flashes/min per ECE R48).

### `[ ]` When LEDs land — confirm no flicker on parking/tail circuits

**Blocks:** none — only when LEDs are fitted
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

### `[x]` Cluster switches = Lucas 31788 (57SA) — terminal map verified on the bench 2026-06-21
**What:** the three 3-way cluster switches (sw-wiper / sw-instr / sw-heaterfan)
are Lucas **31788** (57SA) toggles: 3-position **Off / On-A / On-A+B**
(CUMULATIVE — the first output stays live when the second is added), 10 A,
6.3 mm (250-series) blade tags, 13 mm panel hole.

**Verified map** (ohm'd through each detent, one probe parked on terminal 1):

| Lever | 1 / 7 | 3 / 4 | 5 / 6 | 8 |
|---|---|---|---|---|
| Off   | feed  | –     | ●     | – |
| On-1  | feed  | ●     | ●     | – |
| On-2  | feed  | ●     | –     | ● |

- **1 / 7** = feed pair (two blades on one internal node — feed in on 1,
  jumper the cluster +12 rail switch-to-switch off 7).
- **3 / 4** = make contact → first output, **stays live at On-2** (the "A").
  → wire as `low` / `dim`.
- **8** = second output, On-2 only (the "B"). → wire as `high` / `bright`.
- **5 / 6** = changeover partner of 8 (live Off + On-1) — **unused**.
- No separate illumination lamp on this switch — every probed terminal is a
  switch contact. (The web's "terminal 4 = lamp ground" describes a
  DIFFERENT illuminated 31788 variant; it does NOT match this switch.)

**Wire / terminals:** 0.75 mm²/18 AWG signal wire into 250-series (6.3 mm)
faston receptacles (Mouser 571-170187-2, rated 22–18 AWG — 18 AWG is the top
of the range; 50 owned). NOT the 187/4.8 mm fastons.

**Model:** sw-wiper / sw-instr / sw-heaterfan terminal descriptions + notes
updated 2026-06-21; switch-cluster build sheet updated (10-way SW3 + 250-series
spades). sw-instr + sw-heaterfan positions made cumulative — the cluster
diode-OR absorbs it with no wiring change. Wiper is the exception, below.

### `[ ]` Wiper exclusivity — cumulative switch needs the rly-whigh speed-select cascade

**Blocks:** main-loom, switch-cluster
**Why:** the Lucas 31788 is CUMULATIVE, so at On-2 (High) terminal 3/4 (low)
STAYS live alongside terminal 8 (high). With the model's current
two-independent-coil wiring (sw-wiper.low→rly-wlow, sw-wiper.high→rly-whigh)
that energises BOTH relays at High → motor 53 (low) AND 53b (high) fed
together, which you don't want on a 2-speed Bosch motor. sw-instr +
sw-heaterfan don't have this problem: their downstream loads only need the
first-detent "on in either detent" signal (dim/low → PWM.on / fan gate) plus
a separate top-detent signal (fog / fan-HIGH select), so the cumulative
action is harmless — which is exactly why the F1 simplification (2026-07-27)
could DELETE their diode-OR junctions as redundant. **F1 caveat:** those two
now rely on the switch being CUMULATIVE (the first-detent contact hot in both
positions). If you ever fit a NON-cumulative replacement switch, panel lights
would drop out at the fog detent and the fan gate would drop at HIGH — re-add
a diode-OR (or pick a cumulative switch). The bench-verified Lucas 31788 is
cumulative, so this is a note for a future part swap, not a today problem.

**The fix (no new parts — cascade the two existing SPDT relays):**
- rly-wlow = "wipers running" — coil from sw-wiper.low (3/4, live in both
  detents). 30 ← ign bus, 87 (NO) → rly-whigh.30, 87a (NC) → motor 53a (park).
- rly-whigh = "speed select" — coil from sw-wiper.high (8, On-2 only).
  30 ← rly-wlow.87, 87a (NC) → motor 53 (low run), 87 (NO) → motor 53b (high).

Result: Off → park (53a); On-1 → rly-wlow only → motor 53 (low); On-2 → both
coils → rly-whigh diverts to 53b and low drops → exclusive HIGH. The SWITCH
wiring is unchanged (in→1, low→3/4, high→8); only the engine-bay relay output
wiring + rly-whigh's role change. Both stay SPDT.

**Status:** ✅ RESOLVED 2026-07-27 (design review L5) — the cascade is wired into
the model. `sw-wiper` "High" now closes BOTH low+high (cumulative, matching the
real switch); `rly-wlow.87` → `rly-whigh.30`; `rly-whigh` NC(87a)→53 / NO(87)→53b;
the old `w-whigh-30` feed is deleted, `w-wlow-out` became `w-wlow-to-whigh`, and a
new `w-whigh-nc-low` carries the low run. Scenario `wipers-high` now asserts
EXCLUSIVE high (53b live, 53 dead). Both relays stay SPDT — no inventory change.
Physical check remaining: confirm your Bosch motor's 53/53a/53b terminal
assignment matches the model (see the terminal-colours item below).

### `[ ]` Wiper motor terminal colours at 53 / 53a / 53b

**Blocks:** none — colour only
**Why:** we committed to `w-wpark-out: White/Black` (53a, park) and
`w-whigh-out: Red` (53b, high) based on Bosch convention. Your motor might
differ.

**How to check:** open the wiper motor connector; note which wire colour goes
to which terminal number.

### `[ ]` Flasher cavity 5 — physical clearance under the RTMR cover (added 2026-06-14)

**Blocks:** main-loom
**Why:** the model treats the flasher as a 1:1 drop-in for a standard
ISO-280 micro relay (`components.ts:957`, `modules.ts:113`). The EP29-style
form factor measures ~26.4 mm × 47 mm — width is normal for the ISO-280
family but total height (body + spades) sits at the upper bound of the
standard envelope. The Bussmann NO-762-LED is the same size class
(Bussmann designed it to fit their own RTMR cavities, so it'll clear the
Bussmann cover by definition); the GM EP29 LED equivalent may be slightly
taller.

**How to check:**
1. With cavity 5 populated by the flasher, snap the RTMR cover on. If it
   bottoms against the flasher top or sits proud, clearance is short.
2. If the cover doesn't fit cleanly: either leave it off cavity 5 (notch
   the cover above that one cavity), or fall back to the Bussmann NO-762-LED
   which is guaranteed to fit.
3. Check wire bend at the flasher spades — cavity 30, 87, 85 wires need
   slack at the back of the RTMR to come off the pins without strain. A
   taller flasher pushes the spade-to-wire transition lower into the loom.

If the cover ends up notched, document the modification so future-you
remembers the cavity-5 relay can't be a standard ISO-280 swap-in for the
flasher without choosing a flasher that fits the unmodified cover.

### `[ ]` Flasher unit pinout (49 / 49a / 31 / C) — Bussmann NO-762-LED label decode + cavity orientation

**Blocks:** main-loom
**Why:** the model assumes 49=input from constant, 49a=flashed output, 31=ground,
C=tell-tale. The Bussmann NO-762-LED uses the DIN 72552 short labels
(confirmed via product photo 2026-06-14):

| Bussmann label | DIN | Our cavity 5 wire |
|---|---|---|
| **+** | 49 | cavity 30 = +12 constant bus |
| **L** | 49a | cavity 87 = output to turn-relay commons |
| **−** | 31 | cavity 85 = ground via `w-flasher-gnd` |
| **S** | C / 31b | **unused** (pilot/tell-tale; dash green arrows are tapped off the turn-relay outputs instead) |

The label layout on the body is asymmetric — first row: lone center "−";
second row: "+", "S", "L". Pin pattern is one-pin-then-three, not the
symmetric 4-pin grid of a standard ISO-280 relay.

**How to check (before powering up):** dry-fit the flasher into rtmr-const
cavity 5 and verify by eye that the "−" pin lands in the cavity-85 position
and "+" lands in cavity-30. The body keying should only allow one
orientation, but the rtmr-const cavity layout follows ISO-280 micro-relay
convention (85/86/30/87 in a fixed quadrant pattern) and the flasher's
asymmetric pin pattern is forced by its body shape — so check that the two
align. If they don't, the flasher must NOT be jammed in: rotate 180° and
re-check, or reseat in a different cavity if cavity 5's keying is wrong.
Powering up with "+12" on the ground pin will destroy the flasher
immediately.

### `[ ]` Horn relay common colour (factory)

**Blocks:** none — colour only
**Why:** `w-horn-30` is set to Violet to match the heavy horn wire convention,
but the factory horn-relay COMMON might be a different colour (probably Black
or Red, fed direct from the battery feed). Flagged as a best-guess.

### `[ ]` Interior light feed colour

**Blocks:** none — colour only
**Why:** `w-int-feed` is set to Black based on the factory schematic showing
Black for the interior light circuit. Some `105`-series cars used Red for the
constant feed and Black only for the door-switch returns. Confirm against the
diagram or the actual loom remnant.

---

### `[ ]` Starter solenoid pull-in + hold current (added 2026-11-30)

**Blocks:** main-loom

**Model assumes:** rly-starter.30 now comes off `f-con-8` @ 20 A (audit 2026-11-30; it was an unfused wire from the battery post). The solenoid is modelled at 15 A.
**Check:** clamp meter on the EM1 pin-9 wire (or the solenoid trigger lead) while cranking. Note the peak (pull-in, first ~50 ms) and the steady hold current. If the steady current is above ~15 A, or the 20 A blade blows during a long crank, the wire and fuse both need to go up a size — tell the model, don't just fit a bigger blade.

### `[ ]` Brake relay + low-beam gate relay fit (added 2026-11-30)

**Blocks:** main-loom

**Model assumes:** two more Song Chuan SPST relays (not bought yet): `rly-low-gate` in front RTMR cavity 5 and `rly-brake` in the last free rtmr-const cavity. Both blocks are then full.
**Check:** after the relays arrive, seat both and confirm the covers close. Bench-test: key off + LOW → no click from either low-beam relay; key on + LOW → both click. Brake pedal → rly-brake clicks, both stops light; pull `f-con-3` → relay still clicks, stops dark.

### `[ ]` Front RTMR (15305-4-0-4) rear face + seals + distribution block (added 2026-11-30)

**Blocks:** main-loom

**Model assumes** (from the Eaton 1530X drawing + Prolec datasheet 9004, not the block in hand): rear face is a 5×10 grid (columns AA, A = fuses; B, C, D = relays), 50 cavities. Per relay position: odd row B=30, C=open hole, D=86; even row B=85, C=87a, D=87. No internal links. 30 cavities populated, 20 need a 12010300 plug (was 28 / 22 until f-front-7 became the horn coil fuse, 2026-11-30).
**Check:**
1. Turn the block over, confirm the grid and labels, and that the five C-odd holes are open (need plugs), not moulded shut.
2. Seat a relay and buzz each pin to its rear cavity to confirm the pin map above.
3. Calipers on the real 0.5 mm² and 2.5 mm² wire insulation → pick seals by OD (15324983 1.29–1.70, 15324982 2.03–2.85, 15324980 2.81–3.49, 15324981 3.45–4.30 mm). Identify what the owned 15324985 fits.
4. Confirm the owned distribution block (jct-front-pwr) has ≥5 outputs, a cover, and ring/stud sizes you can terminate (the IWISS does not crimp rings).
5. ~~Confirm the 22–20 AWG terminal: parts.ts has 12110843-L, Prolec lists 12110846 for 0.35–0.5 mm².~~ **Resolved 2026-12-01:** the Delphi Metri-Pack 280 catalog lists 12110843 under "280 tangless female terminals UNSEALED" and 12110846 under SEALED (0.35–0.50 mm²). The model now orders 12110846 for the sealed cavities; the 50 owned 12110843-L are not for these cavities.
6. Dress the 5 wire-side jumpers (model allows ~150 mm) + 18 exiting wires on the bracket; check the deep cover closes with 5 relays.

## Mounting / fit-up

### Battery location (DECIDED)
**Front of engine compartment, driver (LEFT) side, close to the radiator.**
Drives the 3-RTMR mounting cluster decisions below.

### `[ ]` Bussed RTMRs (15306-2-2-4): is pin 86 on the busbar, with no rear cavity? (added 2026-12-02)

**Blocks:** main-loom
**Model assumes** (`wires.ts`, the 8 `RELAY-BUS → 86` links on `rtmr-const` and `rtmr-ign`): a factory busbar joins every relay's pin 86 inside the block, so there is nothing to crimp. The order counts no terminal for these 8 ends (alfa-harness#28).
**Insurance:** 8 extra 12110846 are on the order (`UNCONFIRMED_SPARES` in `terminations.ts`), the owner's decision 2026-12-02, because the blocks cannot be checked before the order.
**Check:** turn each bussed block over. Pin-86 positions with no rear cavity (or a closed one) = the model is right: delete the `UNCONFIRMED_SPARES` entry. An open pin-86 cavity = each needs a 0.5 mm² wire to the bus: add 8 wires to the model and keep the spares.

### `[ ]` Front RTMR (15305-4-0-4) mount + population — within the front-left cluster

**Blocks:** main-loom
**Why:** the owned NON-bussed 15305-4-0-4 REPLACED the PDM 2026-07-27 and
lives in the SAME front-left cluster (co-located with the two bussed RTMRs,
user-confirmed) — NOT at the exposed front clip. It feeds the front lamps via
BH4 exactly as the PDM did (beam/fog outputs cross BH4; the RH headlight keeps
its ~1 m cross-front run via `w-hl-lo-R` / `w-hl-hi-R`).

**Build detail to honour (from the 2026-07-27 sourcing check):**
- The `-4` has NO input stud — land the 40 A MIDI constant feed as a sealed
  Y-splice feeding rly-high.30 + rly-fog.30 pigtails; each beam relay output
  also needs a short Y-splice (rly-low.87 → f-front-1 + f-front-2, etc.).
  **SUPERSEDED 2026-07-29 / 2026-11-30:** no Y-splices. The feed lands on the
  `jct-front-pwr` distribution block (5 legs: rly-low.30, rly-high.30,
  rly-fog.30, rly-horn.30, f-front-7 → horn coil), and each beam relay feeds
  ONE fuse (single fuse per beam, L→R piggyback at the lamp). See the main-loom
  build sheet and "Front RTMR rear face + seals + distribution block" below.
- Populate cavities with existing MP-280 sealed terminal stock (no new order);
  **plug EVERY unused cavity** (Aptiv 12010300) — IP66 depends on it (4 spare
  fuse ways + 1 spare relay cavity to plug, after the horn relay moved in).
  **CORRECTED 2026-11-30:** the rear face is 50 cavities; 20 need a plug (see
  the front RTMR audit section).
- **Mount TERMINALS-DOWN** — deep relay cover has no Gore vent → condensation.
- **#10-32 English mounting screws** — NOT the metric M5 of the other two.

**How to check:** identify a flat inner-fender/cross-member patch close to the
battery + reachable from BH4, room for all three blocks. Photograph candidates.

### `[ ]` RTMR mounting — all THREE blocks on the left of the engine bay

**Blocks:** main-loom
**Why:** each RTMR is ~100 × 100 × 60 mm. Mounting all three alongside the
battery keeps the heavy feeds short:
- `rtmr-const` input stud → battery + (~30 cm)
- `rtmr-ign` input stud → ign-main relay output → battery + via constant side
- `rtmr-front` 40 A feed → battery + (~30 cm; no stud — lands on the `jct-front-pwr` distribution block, not a Y-splice since 2026-07-29)
- `gnd-eng` (battery − hub) → engine-bay ground block (~30 cm)

Commit `0b884be` recorded the LEFT side decision; this confirms the specific
area (front-left, alongside battery) now holds THREE blocks, not two + a PDM.

**How to check:** confirm room for three blocks side-by-side or stacked, studs
+ the front-RTMR feed splice accessible. Remember the mixed screw sizes
(#10-32 on rtmr-front, M5 on the other two).

### `[ ]` BH1 / BH2 / BH3 / BH4 bulkhead grommet locations

**Blocks:** main-loom, dashboard, front-clip, rear-boot
**Why:** the factory had specific firewall pass-throughs. Modern Metri-Pack /
GT 280 connectors need either re-using those or drilling new grommets.
Bulkhead positions should be reachable from the front-left RTMR cluster
without crossing over the engine.

**How to check:** locate the existing firewall holes; measure their diameter;
confirm they'll fit the chosen connectors with appropriate grommets. If
re-drilling, place near the LEFT side of the firewall for shortest dash-side
runs from the engine-bay cluster.

### `[ ]` Ground stud locations

**Blocks:** main-loom, front-clip, dashboard, rear-boot
**Why:** every detachable module's ground block needs a chassis-side stud to
land its trunk. Four spots:
- **`gnd-eng`** (engine-bay hub): front-left, near battery − (decided)
- **`gnd-front`** (front-clip block): front cross-member, near the headlights
- **`gnd-dash`** (dash block): under-dash sheet metal, central
- **`gnd-rear`** (rear panel block): inside the boot, on the rear panel

**How to check:** identify or drill mounting points for ring-terminal-grade
M6 / M8 studs at each location. Clean to bare metal where the ring lands;
seal/protect afterward.

**Ring stud-size confirmation (added 2026-07-28):** the ordered ground rings
(Panduit Pan-Term family, see `parts.ts` `spade-ring-terminal-family`) come in
**#8 / #10 / ¼"(M6)** hole sizes — `#10` clears the front-RTMR #10-32 inserts
and M5 studs, `¼"` fits M6. Confirm the actual stud size at each of the four
ground blocks (esp. dash + rear, which are undecided between #8/M4 and M6) so
the ring holes match. If any block uses a smaller #8/M4 screw, the `P18-8R-C`
(#8) rings cover it. Note: these Panduit rings are CLOSED-barrel — they need
the indent/dot crimper on that BOM line, NOT the open-barrel IWISS.

---

## Fan-adapter module — verify when adapter is built (added 2026-05-29)

**Blocks:** fan-adapter, dashboard

**Context:** The 3-wire heater fan (GND + HIGH winding + LOW winding) plugs into the chassis loom via a new 4-pin connector `fc`. Behind `fc`, a tiny detachable `fan-adapter` sub-harness houses 1× SPDT relay (`rly-fa`) and the motor itself. The chassis loom carries a single gate relay (`rly-fan` in `rtmr-ign`) and a 2-diode OR (1N4007 × 2) for the gate-coil trigger.

- [x] **fc connector exact PN — RESOLVED 2026-05-29, AMENDED 2026-06-02.** Aptiv 4-way GT 280 sealed pair: male **15326633** (BLK, replaces earlier-misidentified 13521461 which is actually a 2-way) + female **13521459** (MULTI — only 4-way GT 280 SLD female stocked) + optional grey 4-way TPA **15430898**. Same terminal/seal family as the 12-way bulkhead plugs (uses 15304718/19/20-L female, 15304724/30/31-L male, seals 15366065/66/67).
- [ ] **fc 4-way dry-fit before crimping (added 2026-06-02).** 15326633 is BLK-coded MALE; 13521459 is MULTI-coded FEMALE. Searches found no BLK 4-way GT 280 SLD female in Aptiv's catalog (Waytek, Custom Connector Kits, EFI Connection, Mouser all show 13521459 as the only stocked 4-way GT 280 SLD female), so the BLK/MULTI asymmetry is likely Aptiv's intent — but the keying must latch in practice. Verify in hand: 15326633 male + 13521459 female should click together with the orange secondary lock engaging. If they don't mate, fallback is to try **15326632** (consecutive-PN BLK female candidate, Octopart-listed but no Mouser stock) and update this entry with the result.
- [ ] **Confirm fan-motor wire labelling.** Measure resistance between each pair on the 3-wire fan to confirm HIGH and LOW windings:
  - HIGH↔GND should read lower resistance (~0.5–1 Ω, draws ~15 A)
  - LOW↔GND should read higher resistance (~1–2 Ω, draws ~6–10 A)
  - HIGH↔LOW should NOT be a direct short — these are separate windings sharing only the chassis-side ground
  - Note the wire colours / any labels supplied with the fan, update `heater-fan` component note
- [ ] **Measure actual HIGH + LOW current draws.** Inline DC ammeter on each winding's lead at 12 V. Update `f-con-4` rating if either draws > 15 A continuous (we have 20 A there with 5 A headroom).
- [ ] **Pick the adapter enclosure.** Small sealed plastic box clipped near the heater housing is the current plan. Confirm fit — easier to do once the fan is mounted and the heater box is in place.
- [ ] **Order the +1 SPDT** (Song Chuan 301-1C-S-R1 — same PN as existing chassis relays) when the next Mouser order goes out. Already noted in the fan-adapter sub-build BOM.

## Top-view positions — refine against the body shop manual (added 2026-05-29)

**Blocks:** none — lengths are gated by the critical-run check (MEASURE-CHECKLIST.md)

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

**Blocks:** switch-cluster, dashboard

**Context:** On 2026-05-30 the model switched two connectors from GT 280 to
GT 150: `dl` (4-way, dim-adapter boundary) and `sw3` (10-way, 3-way switch
cluster). Both carry signal-gauge wires only; GT 150 is the right size for
the load. Triggered by GT 280 4-way sealed (13521461 / 13521459) being
stocked out at Mouser, leaving only the unsealed ASM variant.

`fc` STAYS GT 280 sealed — pin 1 carries ~15 A from the gated fan relay,
above GT 150's ~10 A per-cavity rating. `bh1`–`bh4` STAY GT 280 — the
main-harness bulkheads stay on the family the existing 12-way stock matches.

- [x] **4-way GT 150 sealed pair PNs (for `dl`) — MOOT (2026-05-31).** The
      `dl` connector was removed entirely in task #38: the dim-adapter
      sub-module was dropped and the PWM dimmer became a plain dashboard
      component (3 wires straight off sw3, no service-break). No 4-way GT 150
      pair is needed for `dl`. (The only remaining 4-way GT 150 in the build
      is `wa` — verified 15487755 M / 15487756 F on 2026-06-02, and the AFR
      per-gauge connector, same PNs.)
- [ ] **Confirm 10-way GT 150 sealed pair PNs** (for `sw3`). STILL OPEN.
      Candidates found 2026-06-02 (Waytek): 15326847 (10-way GT 150 sealed
      MALE) / 15326842 (FEMALE). VERIFY the mate + availability against the
      usual sources (Mouser EU, Custom Connector Kits) before locking, then
      replace the "Aptiv PN TBD" lines in `parts.ts` (`sw3-cluster`) and
      document in `connectors.ts` (sw3 entry). TPA already locked: 15418288.
- [x] **GT 150 terminal PNs at 22-20 AWG — VERIFIED (2026-06-01/-06-02).**
      15326268 (MALE) / 15326266 (FEMALE) at 22-20 AWG, plus 15326269/15326267
      at 18-16 AWG for the 3 low-gauge firewall wires. Documented in
      `parts.ts` (`gt150-family-kit`). Not interchangeable with GT 280 stock
      (different tab width) — confirmed.
- [x] **GT 150 cavity-plug PN — VERIFIED (2026-06-01).** 15305171 (green,
      universal across way counts). Documented in `gt150-family-kit` + the
      per-gauge entries. Note: the old "dl pin-1" and "sw3 10th-cavity spare"
      needs are both gone — `dl` was removed, and all 10 sw3 cavities are now
      active (pin-9 RISCALD + pin-10 foot-pump merge, 2026-06-01). 15305171 is
      still stocked for the genuine spare cavities at tach + speedo + wa.pin-4.

If the family confirms compatibility with the existing IWISS / Engineer
PA-style open-barrel crimper, no new tool needed — same die size class.
Verify before crimping.

## Veglia dash gauges — verify wiring against the gauges on hand (added 2026-05-31)

**Blocks:** g-fuel-module, g-temp-module, g-tach-module, g-speedo-module, dashboard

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

## Separate-supplier orders — not at Mouser (added 2026-06-02)

**Blocks:** main-loom

The bulk of the build is consolidated into the Mouser order(s). A few items
are NOT stocked at Mouser and need a separate order from a specialty
supplier. Track them here so they don't fall off the radar between Mouser
deliveries arriving and "wait, the car still can't flash".

- [ ] **Bussmann NO-762-LED electronic flasher × 2** — ISO-280 socket-mount,
      drops into `rtmr-const` cavity 5 (replaces a standard relay). Order 2
      = 1 fitted + 1 glovebox spare for roadside swap. Required, not
      optional — the car cannot signal without it.
      **Why not Mouser:** the -LED variant is not in Mouser's normal
      catalog (would need special-order call). The plain NO.762 IS on
      Mouser but **must not be substituted** — its minimum-current
      threshold is sized for incandescent loads and may hyperflash or
      no-flash on our relay-coil-only current (~150-600 mA).
      **Sources:** Crimp Supply (US, crimpsupply.com) or ozautoelectrics
      (AU). Around £20 each.
      **Cheaper drop-in equivalent (added 2026-06-14):** the GM EP29/EP29N
      4-pin electronic LED flasher (OEM on 1999-2002 GMT800: Silverado,
      Tahoe, Suburban, Sierra, Yukon C1500) is the same form factor + same
      DIN pin labels (+, −, L, S). LED variants sold on Amazon / eBay by
      iJDMtoy, Diode Dynamics, and generic brands for **$15-20** —
      typically labeled "LED Turn Signal Flasher Relay Fix Hyper Flash
      02 Chevy Silverado Tahoe C1500 GMC". Verify body dimensions match
      (~26 mm × ~47 mm rectangular block) and the pin pattern is the
      asymmetric one-pin-then-three before ordering. Same DIN pinout means
      it lands in cavity 5 identically.
      **Spec:** 4-pin 2.8 mm ISO-280, 8-14 VDC, electronic / load-independent,
      162 W max (12.6 A).
      Cross-ref: `parts.ts` `flasher-iso280` entry; `flasher` component in
      `components.ts`.

## Design review 2026-07-27 — HIGH-impact items needing a real-world decision

**Blocks:** main-loom, front-clip

These came out of the Fable design-improvement pass. The documentation/model
side is already committed; the items below are the parts that need YOU +
the car (a policy call, a bench measurement, or a future-swap decision).

- [ ] **Low-beam coil parking drain (design review H4).**
      **Assumes today:** ACCEPTED POLICY — rotate the headlight knob to OFF
      when parking. **Why:** `rly-low`'s coil takes a constant feed, so leaving
      the rotary at LOW key-off holds the coil at ~150 mA (~3.6 Ah/day → flat
      battery in ~1.5–2 weeks of storage). The audible tell is the coil-click
      at LOW key-off. **How to resolve properly (optional):** if you later
      order a spare SPST, interpose a relay so the LOW coil trigger is AND-ed
      with ignition — kills the drain entirely. Also pairs well with a battery
      master disconnect (design review L4). Confirm the real-world coil draw
      with a multimeter once the loom is live. Cross-ref: `relays.ts` `rly-low`.
      **UPDATE 2026-07-27:** the battery master disconnect (L4, below) now
      largely closes this — flip it when parking and the whole car is dead, drain
      and all. The interpose-relay fix stays the option if you want LOW-off
      automatic without touching the master.

- [ ] **Battery master disconnect — MOUNT (part chosen; design review L4).**
      **In the model + committed to the build:** `sw-master`, a heavy isolator in
      series in the battery − lead (`w-bat-gnd` → `sw-master` → `w-master-gnd` →
      gnd-eng), default On. **Part = Littelfuse/Cole Hersee 75921-10** (400 A cont.,
      IP67/68, M10 studs, lockable rotary — see `parts.ts` `battery-master-disconnect`).
      **Physical to settle (only):** pick an accessible mount (engine-bay or near
      the battery) and torque the M10 stud nuts to spec (8–10 Nm — a loose
      high-current ground stud is a fire risk). **Payoff:** one flip kills every
      parasitic drain in storage (incl. the H4 low-beam coil drain), plus
      fire/crash safety + anti-theft. Cross-ref: `components.ts` `sw-master`.

- [x] **Radiator cooling-fan — EM1 boundary already supports it; NO chassis provision (design review H3, decided 2026-07-27).**
      Håvard's call: do NOT build a chassis-side rad-fan circuit. The rad fan is a
      FUTURE (155-swap) need, and the only chassis requirement is that the
      interchangeable engine connector can carry its control — which it ALREADY
      does: **EM1 pin 10** is reserved as the low-side ECU rad-fan trigger (see
      `ARCHITECTURE.md` §4). At swap day the fan + its relay + its heavy power feed
      are added ENGINE-SIDE (the engine's kit loom / a bracket), driven through
      EM1 pin 10 (via the H2 interposing relay) or a thermostatic switch —
      automatic control, no dash switch. The front-RTMR headroom (1 spare relay
      cavity + 4 fuse ways, after the horn relay moved in) stays available as a
      convenient home for that relay IF wanted, but nothing is provisioned in the chassis now. Nothing to wire
      before taping — the EM1 pin-10 reservation is the whole chassis-side story.

- [ ] **Front fog lamp mounting + aim — LAMPS OWNED (Håvard has them; added 2026-07-27, rating spec'd for BOTH types).**
      **Owned — no purchase.** **Spec'd for both:** `f-front-5` is 15 A on a `high`-gauge fog output
      (~20 A wire ampacity) — deliberately sized to cover the WHOLE range with
      no circuit change: LED fog pair (~2–3 A) through a halogen 2×55 W pair
      (~9 A) both sit comfortably under the 15 A fuse (the fuse protects the
      wire, not the lamp). So LED or ≤55 W halogen both fine.
      **Only revisit** if the owned lamps are HIGH-wattage (>~10 A/pair, i.e. >~120 W
      total) — then bump the fuse + wire. **Still to do physically:** read the
      wattage off the owned lamps to confirm the 15 A `f-front-5` stays right,
      then mounting + aim. The fog lamps case-ground
      via their housings to the front-clip sheet metal (no separate ground
      wire modelled).

- [x] **Fog on the Lucas 31788 top detent — NO new switch verification needed (2026-07-27).**
      The instrument-light switch was repurposed to OFF / Inst / Inst+Fog — the
      second detent (terminal 8) now triggers `rly-fog` instead of a PWM bright
      preset. But the 31788 is ALREADY fully bench-verified (2026-06-21, § Switch
      wiring: in=1, dim=3/4, top=8, cumulative) — terminal 8's top-detent contact
      is confirmed. The fog repurpose just re-uses that verified contact, so
      there's nothing new to check on the SWITCH; it's a wiring choice, not a
      switch-behaviour question. Build note only: the PWM now runs a single fixed
      brightness — set it with the module's trimpot.

## Design review 2026-07-27 — MEDIUM-batch physical checks

**Blocks:** g-fuel-module, g-temp-module, dashboard

- [x] **Horn button — CONFIRMED one-wire GROUND-TYPE; model rewired low-side external (design review M3, resolved 2026-07-27).**
      Håvard confirmed the original horn button has just ONE wire → it's
      ground-type (grounds through the steering column when pressed). The old
      high-side-in-RTMR wiring couldn't work with it, and the RTMR can't switch
      low-side (pin 86 is bus-grounded). RESOLUTION: `rly-horn` was first put on
      an external base (M3, 2026-07-27), then — 2026-07-29 — HOMED IN THE NON-BUSSED
      FRONT RTMR (15305-4-0-4), which CAN do low-side (individual cavities, no
      relay bus): coil pin 86 = constant +12V from the front constant splice
      (rtmr-front.BUS), coil pin 85 → the one-wire button → grounds through the
      column (`w-horn-trg`), common 30 ← the same front splice, load 87 → f-front-6
      (15 A) → horns via bh4. Button pressed → grounds the coil → horn sounds
      (works key-off, constant). Dropped the external base + socket (the RTMR is
      the socket) and freed rtmr-const's f-con-2 + f-con-8. Only physical
      left at build: ohm the button pressed/released to confirm the single contact
      grounds cleanly through the column.

- [ ] **Instrument voltage stabiliser — do the Veglia gauges self-regulate? (design review M7).**
      **Model assumes:** the bi-metal fuel + temp gauges tolerate raw
      ~13.8–14.4 V charging voltage (either a working internal stabiliser, or
      calibrated for it). **Why it matters:** bi-metal (thermal) gauges are
      supply-proportional and over-read ~15–20% if fed raw battery voltage with
      no ~10 V stabiliser — the tank reads full, the temp reads hot. **How to
      check:** on the bench, feed a gauge a known input and a stable ~10 V vs
      ~14 V and watch the needle; or open the gauge and look for the in-gauge
      voltage-stabiliser (bi-metal or solid-state). If absent/dead, add a modern
      10 V solid-state IVR at the gauge-daisy entry (the tach-connector +I pin,
      g-tach-c pin 1) BEFORE freezing the dash loom. Cross-ref: modules.ts
      g-tach-module interfaces note.

### `[ ]` Pick + spec the front-clip distribution block (`jct-front-pwr`)

**Blocks:** main-loom

Added 2026-07-29 (audit). Håvard confirmed he already OWNS suitable distribution
blocks, so nothing to buy — this is a "choose which one and where it mounts" item.

**Why:** the non-bussed front RTMR (15305-4-0-4) is a grid of terminals with no
bussing whatsoever, so the 40 A MIDI feed has to reach FOUR separate cavities
(`rly-high.30`, `rly-fog.30`, `rly-horn.30`, `rly-horn.86`). At 1→4 that is past
the point where a sealed butt-splice is appropriate — hence a distribution block.
This was invisible in the model until 2026-07-29 (the connections were engine.ts
static edges, so they appeared in no BOM and no build sheet).

**How to settle:**
- Confirm the chosen block is rated ≥ 40 A continuous on the input.
- Input takes 6 mm² (10 AWG) ring or lug; the four outputs take 2.5 mm² — the
  heaviest an MP-280 cavity terminal barrel accepts, so don't plan on heavier.
- Mounting: LH fender cluster beside the front RTMR, inside the same weather
  protection. Note the actual position + fastener once fitted.
- Check whether it has a cover / is sealed. It carries constant battery +12 V
  with no fuse between it and the MIDI, so an exposed stud stack in the fender
  is a short risk — the whole reason `w-front-pwr-*` sit in `PROTECTION_EXEMPT`
  is that the legs are short and enclosed. If the block ends up exposed, revisit
  that exemption.

### `[ ]` Does the non-bussed RTMR (15305-4-0-4) accept a cavity link / segmented busbar?

**Blocks:** none — only needed if the H4 item below fails

Raised 2026-07-30. **This decides whether per-side headlight fusing is available
without breaking IP66.**

**Priority dropped 2026-07-30:** only needed if the beam piggyback turns out NOT
to be viable. Håvard recalls the H4 has three separate male spades (see that item
below), which would make the piggyback clean and leave per-side fusing an
optional refinement worth ~1 fewer common-mode fault out of 19 — not worth
chasing a part for. Revisit only if the H4 termination forces a splice.

**Why it matters:** per-side beam fusing needs TWO conductors leaving `rly-low.87`
(and `rly-high.87`), but a cavity holds ONE sealed wire. The jumper itself is not
the problem — an in-block jumper is fully sealed at both ends and is already how
`w-hl-lo-fuse` works. The problem is the fan-out at the source cavity.

**What to look for on the Eaton/Bussmann datasheet or by inspecting the block:**
- Any insertable **link / shorting bar / partial busbar** that commons two
  adjacent FUSE-INPUT cavities. If one exists: `rly-low.87` → one sealed jumper
  → `f-front-1-in`, link commons `f-front-1-in` ↔ `f-front-2-in` → per-side
  OUTPUT fusing, one wire out of the relay cavity, IP66 intact. This is the
  clean outcome.
- Careful: a FULL busbar (as fitted to the bussed `15306-2-2-4`) would common
  ALL ten fuse inputs and destroy the downstream-of-relay architecture. Only a
  SEGMENTED / 2-way link is useful here.
- Note the `-4-0-4` suffix means no bussing *fitted*; confirm whether it also
  means none is *possible* in that shell.

**If no such link exists**, the options are (in order of preference):
1. Keep the current piggyback (single fuse per beam, L→R jumper at the H4
   socket). High beam is an independent relay + fuse with a constant common, so
   a blown low-beam fuse still leaves a limp-home. This is what the model does
   today.
2. A second small enclosed distribution block downstream of the relay output,
   inside the same fender weather protection. Fully sealed; costs an extra
   block, one more cavity penetration, and takes bh4 back from 7 to 9 cavities.
3. Do NOT double-crimp two wires into one MP-280 barrel to get the fan-out. The
   current is fine (5 A per leg) but the single-wire seal is moulded for one
   wire OD and cannot close on two — it reads as sealed and isn't.

**Coupling to remember:** per-side fusing implies per-side wires to the lamps
(two fuses feeding one lamp node are just in parallel), so choosing it also
gives back the 2 bh4 cavities the piggyback freed.

### `[ ]` How do the H4 headlights terminate — spade tabs or moulded 3-pin?

**Blocks:** front-clip

Raised 2026-07-30. **2026-07-30 (recollection, NOT yet verified):** Håvard
recalls the H4 presents THREE SEPARATE MALE SPADE CONNECTORS. If that holds when
the lamp is in hand, the beam piggyback is clean — individual female spades with
a piggyback (double) terminal at `hl-L.56a` / `hl-L.56b`, no splice, no cavity
link, and the current model needs no change. Left OPEN rather than ticked because
it is memory, not a measurement, and two sub-questions ride on it (blade size +
heat, below). Confirm by eye before ordering terminals.

Raised 2026-07-30. **This decides whether the beam piggyback is clean or needs a
splice in the wet front clip**, and it feeds directly into the per-side-fusing
decision above.

**Why it matters:** the model currently piggybacks both beams at the LEFT lamp —
`hl-L.56b` carries `w-hl-lo-L` in + `w-hl-lo-R` out, and `hl-L.56a` the same for
high. That is the pattern the fog, parking, tail, brake and side-repeater lamps
already use, and at those lamps it is trivial because they have individual 6.3 mm
spade tabs that a piggyback terminal stacks onto. An H4 headlight is usually a
MOULDED 3-pin connector (56a / 56b / 31), where there is no tab to stack on.

**How to check:** look at the back of the fitted headlight.
- **Individual spade tabs** → piggyback terminals, done. The current model is
  accurate as-is and the piggyback is straightforwardly better than per-side
  fusing.
- **Moulded 3-pin H4 plug** → decide between (a) an H4 socket with flying leads
  plus an adhesive-lined heat-shrink butt-splice behind the lamp, (b) a
  purpose-made H4 splitter/piggyback adapter, or (c) two wires crimped into one
  socket terminal. Note (a) puts a splice in the front clip, which is the WETTER
  area (see the rtmr-front sourcing note on why the power centre stayed in the
  fender). If it comes to that, re-read the per-side-fusing item above: its two
  joins are cavity links INSIDE the IP66 block, which is a better environment
  than two splices behind the headlights. The fault arithmetic barely moves
  (19 → 18 common-mode faults) but the environment argument does.

**Also record:** whether the H4 sockets are ceramic or plastic-bodied, and
whether they come with pigtails long enough to reach the loom without a join at
all — that would settle this the easy way.

**If it IS three separate male spades, two things still need measuring before
ordering terminals:**
- **Blade width.** H4 (P43t base) blades are not necessarily standard 6.3 mm
  Faston. Measure them, then confirm a PIGGYBACK (double) female terminal exists
  in that size — the whole plan depends on that part being available. If it isn't,
  the options collapse back to a splice behind the lamp or per-side fusing via a
  cavity link.
- **Temperature rating.** 55/60 W immediately behind the terminals. The tier-L
  2.5 mm\u00b2 wire is GXL/TXL-class (125 \u00b0C) and fine, but the terminals and
  sleeving must be high-temp too, and a piggyback stacks extra bulk exactly where
  it is hottest. Ceramic-bodied sockets if available.

## Notes for future entries

Add new items here as we discover them. Format: `[ ]` (or `[x]` if done, or
`~~strikethrough~~` if cancelled), short title, **Why** + **How**.

Every open item also needs a `**Blocks:** <module ids>` line (or `all`, or `none — <why>`) under its heading. The /modules badge stays "Not ready" for each module it names, and a test (`readiness.test.ts`) fails when an open item has no Blocks line (alfa-harness#26).

## `[ ]` 0.5 mm² signal wire — confirm the current rating of the wire you buy (added 2026-11-30)

**Blocks:** all

**Model assumes:** `signal` class (0.5 mm²) = 7.5 A continuous, bundled. Derived from FLRY 0.5 mm² datasheets (12 A, single wire, 40 °C ambient, 105 °C conductor — e.g. Eland Cables FLRY-A, DIN 72551-6) × ~0.63, the same bundling factor the other gauge classes use. The protection audit now checks every signal wire against it. Three turn tell-tale wires (`w-tell-L/R/out`) sit on f-con-2 @ 10 A and are exempt only because 10 A < the 12 A single-wire figure.

**Confirm:** when the 0.5 mm² spool is bought, read its datasheet. If its single-wire rating is below 12 A (thin-wall PVC, non-FLRY, or a 20 AWG GPT rather than TXL/GXL), lower `gaugeSpecs.signal.ampacity` in `zones.ts` and re-run `npm test` — the protection audit will list every fuse that must drop.

**The same purchase settles the gauge table:** `zones.ts` pairs mm² with AWG sizes that are not equal (1.0 mm² vs 16 AWG = 1.31 mm²; 2.5 mm² vs 14 AWG = 2.08 mm²), and `BUILD_GAUGE_MM2.medium` says 1.5 mm² while `gaugeSpecs.medium` says 1.0 mm². When the spools are chosen (metric FLRY or AWG TXL/GXL), set one size per class with its datasheet-based ampacity.

## `[ ]` Engine strap and body bond — measure the return paths (added 2026-11-30, audit S7)

**Blocks:** main-loom, engine-nord

**Model assumes:** the starter case returns through the engine block and ONE braided strap (`w-eng-strap`, block → gnd-eng hub). The body shell is bonded to the hub where the gnd-eng stud bolts through the inner wing (static link `body ↔ gnd-eng`, not a wire). Door pin switches ground through the body.

**Confirm:**
1. Cranking: volt drop from the starter case to battery − while cranking < 0.3 V. More means a bad strap or a painted joint.
2. Body bond: resistance from a door pillar bare spot to battery − (master On) < 0.1 Ω after paint. If the gnd-eng stud does NOT bolt to bare body metal, add a real body-bond wire to the model (`body.g → gnd-eng.g`) and remove the static link in `engine.ts` `CASE_GROUNDS`.
3. Door switches: with the door open, continuity from the switch terminal to body.

## `[ ]` Device tab and stud sizes — confirm before the terminal order (added 2026-11-30, alfa-harness#4)

**Blocks:** all

**Model assumes** (`src/data/harness/terminations.ts`): gauges, senders and tell-tales have 4.8 mm tabs; lamps, switches, horns, motors and the coil have 6.3 mm tabs; ring terminals go on the battery posts, ground blocks, engine block, master switch, distribution block, bussed-RTMR studs and the starter/alternator B+ studs. 30 device tabs take 2–3 wires and get piggyback fastons.

**Confirm:** for each device, check the tab width (4.8 or 6.3 mm) and whether it is a tab at all (bullet connectors are common on 1960s lamp holders). For each stud, note the thread (M5 / M6 / M8 / #10). Fix the classifier rules if a device differs — the shopping page recounts from them.

## `[ ]` Wire spools and terminal bags in hand — read them before the order (added 2026-12-01, alfa-harness#23, #12)

**Blocks:** all

**Model assumes** (`zones.ts` `wireTiers`, one table for buy size, schedule size and terminal size since #23): signal wires 0.5 mm² (tier XS), light loads 0.75, power 1.5, headlights 2.5, feeds 6, battery/starter 25 mm². The silicone wire ordered 2026-05-28 from a non-Mouser supplier is not in `parts.ts` (`ownedParts`), so the model does not know which sizes are on the shelf or their outer diameter (OD).

**Confirm, at the shelf (about 15 minutes):**
1. Each wire spool: size (mm² or AWG), insulation type (silicone / FLRY / TXL), length left, and the OD measured with calipers. If there is no 0.5 mm² spool, say so — the signal tier then needs a purchase, or a decision to run signals at 0.75 mm² with the 18-16 AWG GT 150 terminals (15326269 / 15326267) instead of 22-20.
2. The bag of GT 280 male `15304730-L`: the AWG range on the label (#12).
3. Write the spools into `ownedParts` (`parts.ts`) with size, type and OD. Then check each OD against the seal ranges (GT 150 15366022, GT 280 15366065-67, MP-280 seals) — silicone insulation is often thicker than PVC, and a seal that is too small will not slide on.

## `[ ]` GT 150 housings — round or oval cavity? (added 2026-12-01)

**Blocks:** main-loom, dashboard, switch-cluster, washer-adapter, g-fuel-module, g-temp-module, g-afr-module, g-tach-module, g-speedo-module

**Model assumes:** nothing. Aptiv makes two GT 150 seal families by cavity shape (drawing 12191225): round 4.0 mm (15366021 white 1.2–1.9 mm, 15366060 blue 1.86–2.4 mm) and oval 4.0 × 3.2 mm (15366022 green 1.4–1.9 mm, 15305351 yellow 1.7–2.1 mm). The `cable-seal-assortment` line in `parts.ts` stocks both until this is known.

**Confirm:** look into a cavity of each owned GT 150 housing (BH2 14-way, the gauge plugs, wa, sw3), or read its Aptiv drawing, and note round or oval. Then measure the wire OD (the spool item above) and pick the seal. If the cavities are OVAL and the 0.75 mm² silicone is above 2.1 mm OD, no Mouser seal fits — use PVC/FLRY wire for those circuits, or source 15473821 (2.0–2.2 mm) elsewhere.
## `[ ]` Connector housings — which Aptiv body takes which terminal gender (added 2026-12-01, alfa-harness#24)

**Blocks:** all

**Model assumes** (`src/data/harness/pin-lock.ts`): the side nearer the battery crimps FEMALE terminals on every connector — main-loom side of BH1–BH4 and EM1; the loom side of fc, wa, sw3 and the five gauge plugs. The wire schedule on `/modules` shows "female" or "male" per row. Cavity numbers of BH1–BH4 are locked in `PIN_LOCK`.

**Confirm before ordering housings:** in the Aptiv drawing of each housing pair (for example GT 280 12-way 15326915 / 15326910), check which body holds the female terminals. Aptiv names a body "male" or "female" by its shell, not always by the terminal inside. Then check that `parts.ts` orders the housing that takes the terminal gender above, for each side.

## `[ ]` Connector face numbering — which row is cavity 1? (added 2026-12-01)

**Blocks:** all

**Model assumes** (`src/data/harness/pin-lock.ts`, `scripts/gen-pin-lock.ts`): cavity numbers run in wire-direction order, so consecutive numbers hold wires that leave the plug toward the same place. That only keeps the bundle tidy if consecutive numbers are physically next to each other.

**Confirm before crimping:** on the Aptiv drawing (or the moulded numbers on the housing), check how cavities are numbered on each GT 280 12-way, GT 150 14-way and the 2-way: along a row (1–6 top, 7–12 bottom) or zig-zag between rows. If zig-zag, tell the model so the generator can fill row by row. When a plug is crimped, add it to `FROZEN_PLUGS`.

## Mouser backorders still open (read 2026-12-02 from the order 280539672 status page)

The model counts these as owned, so the next order does not buy them again. Check each one when it arrives, and when all have arrived, record the date here.

**Blocks:** none — a late part only delays the plug it belongs to

- [ ] 2× 576-04981038HXFC MIDI bolt-down fuse holder — "In Stock"
- [ ] 1× 829-13521459 4-way GT 280 female (fc) — "In Stock"
- [ ] 2× 829-15326856 14-way GT 150 female (BH2) — "In Stock"
- [ ] 4× 829-15430904 14-way GT 150 TPA (BH2) — "In Stock"
- [ ] 2× 829-15436200 12-way GT 280 TPA — "In Stock". Order 280336112 also showed 2 pending for this part; the model assumes these are the same 2.
- [ ] 2× 829-15487755 4-way GT 150 male (AFR, wa) — "In Stock"
- [ ] 2× 829-15487756 4-way GT 150 female (AFR, wa) — Mouser date 05-Jan-27, "Production in Progress"
- [ ] 2× 829-15436198 6-way GT 280 TPA (order 280336112, pending 2) — spares only
