# Fuse & relay placement — visual reference

Printable bench reference for how the three distribution centres are populated.

**The tables below are GENERATED from `src/data/harness/{fuses,relays,wires}.ts`.**
Don't hand-edit them — run `npx tsx scripts/gen-fuse-relay-layout.ts`. A test in
`harness.test.ts` fails if they go stale, so what you print always matches what
you'd build. (This file spent 2026-05-31 → 2026-07-29 badly out of date — still
showing the Littelfuse PDM two months after it was replaced, a deleted relay,
and six fuse positions at the wrong rating. Hence the generator.)

All three centres mount in the **LH front fender** cluster, side-by-side with
the battery + ground hub. Plugs face the firewall.

---

<!-- generated:start — npx tsx scripts/gen-fuse-relay-layout.ts -->

<!-- Everything in this block is DERIVED from src/data/harness/{fuses,relays,wires}.ts.
     Do not hand-edit — run the generator. harness.test.ts fails if it goes stale. -->

## Distribution centres

### Front-clip power centre (RTMR, NON-bussed)

`15305-4-0-4` · **NON-bussed** · 10 MINI fuse ways · 5 ISO-280 relay ways

| Pos | Rating | Id | Circuit | Feeds |
|---|---|---|---|---|
| F1 | 15 A | `f-front-1` | `c-headlights` | Low beam (both) |
| F2 | — | `f-front-2` | `c-future-spare` | _spare_ |
| F3 | 15 A | `f-front-3` | `c-headlights` | High beam (both) |
| F4 | — | `f-front-4` | `c-future-spare` | _spare_ |
| F5 | 15 A | `f-front-5` | `c-fog` | Front fog lamps |
| F6 | 15 A | `f-front-6` | `c-horn` | Horns |
| F7 | 5 A | `f-front-7` | `c-horn` | Horn relay coil |
| F8 | — | `f-front-8` | `c-future-spare` | _spare_ |
| F9 | — | `f-front-9` | `c-future-spare` | _spare_ |
| F10 | — | `f-front-10` | `c-future-spare` | _spare_ |

| Cavity | Occupant | Coil hot (86) | Coil gnd (85) | Switches |
|---|---|---|---|---|
| SPST | `rly-low` | rly-low-gate.87 | gnd-eng.g | Both low beams (HL.LO.OUT.L / .R) |
| SPST | `rly-low-gate` _(future)_ | rtmr-ign.f-ign-6 | gnd-eng.g | rly-low coil 86 (HL.LO.GATE.OUT) |
| SPST | `rly-high` | sw-headlight.56a | gnd-eng.g | Both high beams (HL.HI.OUT.L / .R) + main-beam tell-tale |
| SPST | `rly-fog` | sw3.pin-3 | gnd-eng.g | Front fog lamps (FOG.OUT) |
| SPST | `rly-horn` | rtmr-front.f-front-7 | sw-horn.in | Both horns (HORN.OUT) |
| _0 free_ | | | | |

### Cabin IGNITION bus (RTMR, bussed)

`15306-2-2-4` · dual-bussed · 10 MINI fuse ways · 5 ISO-280 relay ways

| Pos | Rating | Id | Circuit | Feeds |
|---|---|---|---|---|
| F1 | 10 A | `f-ign-1` | `c-ignition` | Ignition coil |
| F2 | 7.5 A | `f-ign-2` | `c-instruments` | Instruments (gauges + warning lamps) |
| F3 | 10 A | `f-ign-3` | `c-accessory` | Stereo / USB accessory |
| F4 | 7.5 A | `f-ign-4` | `c-wipers` | Washer feed |
| F5 | 10 A | `f-ign-5` | `c-wipers` | Wipers |
| F6 | 5 A | `f-ign-6` | `c-headlights` | Low-beam gate relay coil (ign-gate) |
| F7 | 7.5 A | `f-ign-7` | `c-reverse` | Reverse light |
| F8 | 10 A | `f-ign-8` | `c-fuel` | Fuel pump |
| F9 | 7.5 A | `f-ign-9` | `c-instruments` | 3-way switch cluster + panel dimmer |
| F10 | 7.5 A | `f-ign-10` | `c-position` | Position/tail running lights |

| Cavity | Occupant | Coil hot (86) | Coil gnd (85) | Switches |
|---|---|---|---|---|
| SPST | `rly-fan` | rtmr-ign.RELAY-BUS | sw3.pin-6 | Heater-fan gate output → fc connector pin 1 (FAN.OUT) |
| SPST | `rly-ignmain` | rtmr-ign.RELAY-BUS | ign-switch.15 | Ignition bus input stud (rtmr-ign) |
| SPDT | `rly-wlow` | rtmr-ign.RELAY-BUS | sw3.pin-4 | Speed-select common feed → rly-whigh.30 (NO — hot whenever wipers run) |
| SPDT | `rly-whigh` | rtmr-ign.RELAY-BUS | sw3.pin-5 | Wiper HIGH feed → motor 53b (NO — energised = high) |
| _1 free_ | | | | |

### CONSTANT (battery) bus (RTMR, bussed)

`15306-2-2-4` · dual-bussed · 10 MINI fuse ways · 5 ISO-280 relay ways

| Pos | Rating | Id | Circuit | Feeds |
|---|---|---|---|---|
| F1 | 5 A | `f-con-1` | `c-hazard` | Hazard flashers |
| F2 | 10 A | `f-con-2` | `c-turn` | Turn/hazard flasher feed |
| F3 | 10 A | `f-con-3` | `c-brake` | Brake lights |
| F4 | 20 A | `f-con-4` | `c-cooling` | Heater blower |
| F5 | 5 A | `f-con-5` | `c-headlights` | Headlight switch + column flash (constant feed) |
| F6 | 5 A | `f-con-6` | `c-interior` | Interior light |
| F7 | 5 A | `f-con-7` | `c-ignition` | Ignition switch feed |
| F8 | 20 A | `f-con-8` | `c-starting` | Starter relay common |
| F9 | 5 A | `f-con-9` | `c-brake` | Brake switch (relay trigger) |
| F10–F10 | — | — | — | _unallocated (no model row)_ |

| Cavity | Occupant | Coil hot (86) | Coil gnd (85) | Switches |
|---|---|---|---|---|
| SPST | `rly-brake` _(future)_ | rtmr-const.RELAY-BUS | sw-brake.out | Both stop lamps (BRK.OUT.L, piggyback to R) |
| SPDT | `rly-turnL` | rtmr-const.RELAY-BUS | sw-turn.L | Left turn lamps F+R + green tell-tale (TURN.L.OUT) |
| SPDT | `rly-turnR` | rtmr-const.RELAY-BUS | sw-turn.R | Right turn lamps F+R + green tell-tale (TURN.R.OUT) |
| SPDT | `rly-starter` | rtmr-const.RELAY-BUS | ign-switch.50 | Starter solenoid (DIN 50) |
| — | `flasher` | _n/a_ | _n/a_ | Turn/hazard flasher (electronic, LED, load-independent) |
| _0 free_ | | | | |

## Inline protection (battery post)

| Fuse | Rating | On wire | Purpose |
|---|---|---|---|
| `f-bat-main` | 80 A | `w-bat-main` | Battery → RTMR-const main feed (MEGA) |
| `f-front-main` | 40 A | `w-front-main` | Battery → front-RTMR main feed (MIDI) |
| `f-alt-b` | 80 A | `w-alt-b` | Alternator B+ → battery charge line (MEGA) |

## Relay cross-reference

| Relay | Type | Block | Coil hot (86) | Coil gnd (85) |
|---|---|---|---|---|
| `rly-low` | SPST | rtmr-front | rly-low-gate.87 | gnd-eng.g |
| `rly-low-gate` | SPST | rtmr-front | rtmr-ign.f-ign-6 | gnd-eng.g |
| `rly-high` | SPST | rtmr-front | sw-headlight.56a | gnd-eng.g |
| `rly-fog` | SPST | rtmr-front | sw3.pin-3 | gnd-eng.g |
| `rly-horn` | SPST | rtmr-front | rtmr-front.f-front-7 | sw-horn.in |
| `rly-fa` | SPDT | fan-adapter | fc.pin-3 | jct-fa-gnd.in-coil |
| `rly-fan` | SPST | rtmr-ign | rtmr-ign.RELAY-BUS | sw3.pin-6 |
| `rly-ignmain` | SPST | rtmr-ign | rtmr-ign.RELAY-BUS | ign-switch.15 |
| `rly-washer` | SPST | _external_ | washer-pump-switch.out | wa.pin-2 |
| `rly-brake` | SPST | rtmr-const | rtmr-const.RELAY-BUS | sw-brake.out |
| `rly-turnL` | SPDT | rtmr-const | rtmr-const.RELAY-BUS | sw-turn.L |
| `rly-turnR` | SPDT | rtmr-const | rtmr-const.RELAY-BUS | sw-turn.R |
| `rly-wlow` | SPDT | rtmr-ign | rtmr-ign.RELAY-BUS | sw3.pin-4 |
| `rly-whigh` | SPDT | rtmr-ign | rtmr-ign.RELAY-BUS | sw3.pin-5 |
| `rly-starter` | SPDT | rtmr-const | rtmr-const.RELAY-BUS | ign-switch.50 |

## Spare capacity

- **Fuse ways free** — rtmr-front: 5 · rtmr-ign: 0 · rtmr-const: 1
- **Relay cavities free** — rtmr-front: 0 · rtmr-ign: 1 · rtmr-const: 0
- Fit an Aptiv 12010300 cavity plug in EVERY unused cavity to keep the block's IP66 rating.
- **rtmr-front rear face** — 50 cavities, 30 with a wire → **20 cavity plugs** (derived; includes every relay's unused 87a + open hole).

<!-- generated:end -->

---

## Coil conventions — read this before wiring a relay

Two different conventions live in this harness. Getting them backwards means a
relay that never energises (or one that's always on).

**Bussed RTMRs (`rtmr-const`, `rtmr-ign`)** — the dual-bussed 15306-2-2-4 has a
SECOND input stud that feeds pin 86 of every cavity through an internal busbar.
That stud is strapped to ground (`w-rly-bus-const-gnd` / `w-rly-bus-ign-gnd`),
so **pin 86 = GND, pin 85 = the switched +12 V trigger**. This is inverted from
the ISO-280 norm. It's a consequence of the block, not a choice.

**Non-bussed front RTMR (`rtmr-front`)** — the 15305-4-0-4 has no studs and no
bussing at all; every cavity is wired individually. So it uses the
**conventional pinout: pin 86 = switched trigger, pin 85 = ground**. This is
exactly why the horn relay lives here — a one-wire ground-type horn button has
to switch the LOW side of the coil, which a bussed block physically cannot do
(its pin 86 is hardwired to the ground bus).

The generated cross-reference table above shows what actually lands on each
coil pin, straight from `wires.ts` — trust it over any prose.

## Cavity-30 pins are NOT bussed

On both bussed RTMRs the fuse-bus stud feeds the **fuse** inputs only. Relay
cavity **30** pins are individual cavities that each take their own wire —
`rly-ignmain`, `rly-starter` and both turn relays all do.

This bit the model: the flasher in `rtmr-const` cavity 5 was modelled as if its
30-pin (the flasher's `49` input) were internally bonded to the constant stud.
It isn't — and that assumption left the **entire turn/hazard load path**
(flasher → both turn-relay commons → four indicators + two side repeaters, on
1 mm² wire out to the front clip and the boot) with no protection nearer than
the 80 A battery MEGA. It was the only load circuit in the car without a blade
fuse. Fixed 2026-07-29: `f-con-2` @ 10 A → `w-flasher-feed` → the cavity's
30-pin, like every other cavity-30 pin in the block.

**Build check:** pull `f-con-2` with the hazards switched on. Every indicator
must go dark. If they keep flashing, an unfused feed path still exists.

## Fusing topology — where the fuse sits relative to the relay

Two patterns, deliberately different:

- **Bussed blocks** — fuse first, then relay. The bus stud feeds the fuse; the
  fuse feeds the load or the relay common.
- **Front RTMR (non-bussed)** — relay first, then fuse. `f-front-1..6` sit
  *downstream* of their relays, one per lamp filament. That's per-filament
  night-safety fusing: a blown fuse drops one headlight, not both. The relay
  commons are fed individually — `rly-low` from `f-ign-6` (which is what makes
  low beams die with the key) while `rly-high` and `rly-fog` take the block's
  constant feed splice, so flash-to-pass still works key-off.

`protection.ts` derives which fuse protects which wire from this topology
rather than from circuit labels, and `harness.test.ts` asserts no wire is left
over-fused or unprotected.

---

## Pattern note — connector pins as splice points

Two patterns we don't use today but worth knowing for future overflow
situations (each cavity is still single-wire-per-cavity per Aptiv MP280):

- **Connector-as-junction-block.** A single feed enters cavity X; on the
  other side of the connector, the signal jumpers to multiple loads via a
  small distribution post or stacked ring terminals. The connector becomes a
  service-accessible splice point, easier to maintain than a buried in-loom
  Y-splice.
- **Pin-to-pin loopback.** A signal enters cavity X, exits the connector,
  passes through a load, and a return wire re-enters cavity Y of the SAME
  connector. Now pins X and Y on the chassis side both carry that signal,
  giving two independent taps without overcrowding a single cavity. Useful
  if a particular firewall connector is at its pin budget and you need a
  second tap on its other side without bumping the connector to a bigger
  housing.

Trade-off in both cases: more crimps + more diagnostic surprise ("why does
that wire loop back into the connector?"). Use only when the alternative is
a bigger or extra connector pair.

---

## Future upgrade path — single round firewall connector

The current `bh1 + bh2` GT 280 split (two physical 12-way plug pairs) was
chosen for ease of crimping with the GT 280 family we already own. A
cleaner upgrade exists when re-building the firewall pass-through:

**Amphenol DuraMate AHDM 24-47** — single round bayonet-coupled connector
with 47 cavities (5× size-16 power + 42× size-20 signal). 42 mm panel hole
through the firewall (one drill), 1/3-turn bayonet (fastest service), IP68
mated, ~$160 all-in (kit + clone crimper). A Deutsch HD30 clone, mechanically
and electrically identical to the TE/Deutsch original but ~half the price.

Sources:
- [Amphenol DuraMate AHDM product page](https://www.amphenol-sine.com/duramate-ahdm)
- [Ballenger Motorsports kit (47-pin pair, $74)](https://www.bmotorsports.com/shop/product_info.php/products_id/5126)
- [TE/Deutsch HD30 series overview](https://www.te.com/en/products/connectors/automotive-connectors/intersection/deutsch-hd30-connectors.html)

Today's `bh1` (24 wires) + `bh2` (19 wires) = 43 active + 4 spare. The
47-pin DuraMate fits the current load with 4 spare cavities to grow. Zero
circuit-logic changes in `src/data/harness/` — same wires, different
connector. The `firewall` connector-group abstraction in `connectors.ts`
means the visualization already shows ONE box for the firewall connection,
which is what the physical reality becomes after this swap.

When to do it: at next major harness disassembly (engine swap, or any
event that requires unplugging the dash from the engine bay anyway). Not
worth a standalone disassembly project.

---

## Build-side reminders

- **Two short ground straps** at install time, one per Bussmann RELAY-BUS
  stud → `gnd-eng`. These are the cheapest wires in the build and the most
  important — without them every bussed-RTMR relay has no coil-return path.
- **The flasher feed jumper** (`w-flasher-feed`, `f-con-2` → cavity 5's
  30-pin). Easy to omit because the cavity looks like it should already be
  live. See the cavity-30 section above.
- **Cavity plugs** (Aptiv 12010300) in every unused fuse / relay cavity to
  maintain IP66. Counts in the generated Spare capacity table above.
- **Front RTMR mounting** uses #10-32 English inserts — NOT the metric M5 of
  the two bussed RTMRs. Mount it terminals-down (deep cover, no vent, so
  condensation drains).
