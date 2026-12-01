# Engine-bay architecture — plug-in 155 TS swap via the Alfaholics K6+ kit

Forward-compatible design for swapping the Giulia GT 1300 Junior's Nord
engine for an Alfa Romeo 155 Twin Spark engine running on carburetors, with
the Alfaholics 3D Mapped Ignition Kit (Emerald K6+ rebadged) handling spark.

**Scope:** physical / electrical architecture and the engine-boundary
connector design. Programming + tuning are deferred to a separate document
once the engine is on the bench.

**Status:** designed AND implemented in the harness model — the EM1 connector
is in the chassis loom now, populated for the Nord engine today. Engine swap
requires no chassis-loom modification, only a fuse-blade swap.

---

## TL;DR

```
┌──────────────────────────────┐         ┌───────────────────────────────┐
│  CHASSIS-SIDE LOOM           │   EM1   │  ENGINE-SIDE WIRING           │
│  (stays with the car)        │ 12-way  │  (goes with the engine)       │
│                              │ sealed  │                               │
│  rtmr-ign.f-ign-1 ──────────►┤  ◄══════╪◄── coil.15 (or K6+ power)     │
│  gnd-eng       ◄─────────────┤  ◄══════╪◄── (capped) / K6+ ECU GND     │
│  (pin 3: spare)              ┤  ◄══════╪    (tach is cable-driven)     │
│  g-temp.s      ◄─────────────┤  ◄══════╪◄── snd-temp.s (today or new)  │
│  g-oil.s       ◄─────────────┤  ◄══════╪◄── snd-oil.s (today or new)   │
│  wl-oil.s      ◄─────────────┤  ◄══════╪◄── sw-oillight.s (today/new)  │
│  wl-charge.d   ◄─────────────┤  ◄══════╪◄── alternator.D+              │
│  rly-starter.87 ────────────►┤  ◄══════╪──► starter.50 (solenoid trg)  │
│                              │  ◄══════╪◄── future ECU rad-fan trg     │
│                              │         │    (low-side → interposing rly)│
│                              │  ◄══════╪◄── future CTS/AFR pass-thru   │
│                  sealed ─────┤  ─sealed│ spare                         │
└──────────────────────────────┘         └───────────────────────────────┘
        Stays put when engine                 Lifts out with the engine
        comes out                             as one assembly
```

Engine swap day, harness side = **unplug EM1 + unbolt 2 heavy cables + swap
1 fuse blade**. ~5 minutes work.

---

## 1. What we're targeting

A future swap from the original 1300 Nord engine to an Alfa Romeo 155 Twin
Spark 2.0 engine. The 155 TS:

- Is **distributorless** — crank-trigger-and-coil-pack, no distributor
- Originally ran on Bosch Motronic fuel injection + ignition
- For our use: **carbs** (Webers or Dellortos), so no fuel injection
- Needs an aftermarket ignition controller to fire the coils based on crank
  position, replacing the Motronic ECU

The chosen controller is the **Alfaholics 3D Mapped Ignition Kit for Twin
Spark & Nord** — built around an **Emerald K6+** standalone ECU loaded with
an Alfaholics base map.

---

## 2. What's in the Alfaholics kit

| Item | Detail |
|---|---|
| ECU | Emerald K6+ standalone ECU, pre-loaded with Alfaholics base map |
| Coil packs | 2 × dual-output coil packs (4 outputs total for the 4 cylinders, Twin Spark fires both plugs in each cylinder via the coil pack's wasted-spark Y-arrangement) |
| Amplifiers | 2 × external ignition amps to drive the coils (K6+ provides the trigger; amps sink the coil current) |
| Crank sensor | Bosch VR sensor at the existing front-cover trigger wheel |
| Throttle sensor | TPS on the front carb spindle (3D mapping = RPM × throttle position) |
| Kit loom | Self-contained engine-side loom; terminates at the EM1 mating connector |
| Programming | USB/serial + Emerald software (one-time setup) |

**Optional:** coolant temp sensor (for cold-start advance), a fan-relay
output (a **low-side / switch-to-ground** driver intended for a **radiator
cooling fan** — NOT our heater blower `rly-fan`, which is a cabin device on
the constant bus; see the "ECU fan control + grounding" note in §4),
AFR/lambda input.

---

## 3. The K6+ ECU itself

| Spec | Value |
|---|---|
| Manufacturer | Emerald M3D (UK) |
| Model | K6+ |
| Case | ~140 × 110 × 35 mm aluminium |
| Connector | 36-way Tyco/AMP Superseal (sealed) — on the kit-loom side |
| Ignition drivers | 6 (4 used for Twin Spark wasted-spark) |
| Injection drivers | 6 (unused on a carb car) |
| Trigger inputs | 3 speed triggers, digital or inductive (1 for crank) |
| Programming | Serial over USB, free Emerald software, optional CAN logging |
| Logic power | ~0.5 A (drivers + amps + coils are the real current) |

See manufacturer docs linked at the bottom for full pinout + manuals.

---

## 4. EM1 boundary connector — heart of the plug-in design

A **12-way GT 280 sealed connector** at the engine-bay boundary
carries every light-signal engine-related wire. Same pin assignment serves
both engines.

### Connector physical spec

- **Family:** GT 280 (Aptiv 15326915 / 15326910 — the same 12-way pair as BH1, BH3 and BH4). Corrected 2026-12-01 (#25): this said Metri-Pack 280, but the model and the owned stock are GT 280.
- **Ways:** 12 (7 used today + 5 sealed-cavity spares reserved for the swap)
- **Gender:** chassis-side female / engine-side male. Decided 2026-12-01
  (alfa-harness#24, `src/data/harness/pin-lock.ts`): the side nearer the
  battery takes the female (socket) terminals on every connector, and the
  chassis side stays put through the swap.
- **Sealing:** unused cavities get sealing plugs; connector stays IP-rated
  regardless of which pins are populated
- **Mounting:** chassis-side bracketed to the firewall (upper-driver-side,
  near the original coil mount); engine-side on a ~30 cm flying lead from
  the engine

### Pin map (same connector both engines)

| Pin | Signal (purpose) | Today (Nord) | Future (155 TS + K6+) | Gauge |
|----:|---|---|---|---|
| 1 | Ignition +12V supply | → coil terminal 15 | → ECU + amps + coil power | **high** (2.5 mm²) |
| 2 | Engine ground | chassis side wired to gnd-eng; Nord leaves the engine side capped (coil case-grounds) | ← **ECU clean ground ONLY** (amps + coils ground locally to the block — see §4 note) | **high** (2.5 mm²) |
| 3 | *sealed spare* (was tach signal) | — tach is mechanical (cable from the cam/dist) | — mechanical too (gear adapter) | — |
| 4 | Coolant temp signal | ← Nord temp sender | ← 155 TS temp sender | signal |
| 5 | *sealed spare* | — (Nord temp sender case-grounds via block thread) | — (155 TS CTS-gnd bonded internally to ECU gnd at pin 2) | — |
| 6 | Oil pressure (gauge) | ← Nord oil sender | ← 155 TS oil sender | signal |
| 7 | Oil pressure (warning lamp) | ← Nord oil switch | ← 155 TS oil switch | signal |
| 8 | Alternator D+ (charge lamp) | ← Nord alt D+ | ← 155 alt D+ | signal |
| 9 | Starter solenoid trigger | → Nord starter 50 | → 155 starter 50 | high (2.5 mm²) |
| 10 | *sealed spare* | — | ECU rad-fan trigger (opt., **low-side** → drives an interposing relay, NOT `rly-fan`; see §4 note) | signal |
| 11 | *sealed spare* | — | CTS pass-through to gauge (opt.) | — |
| 12 | *sealed spare* | — | spare | — |

### Wire-sizing rationale (pin 1 + pin 2)

Pin 1 carries ~0.5 A today (Nord coil) but ~15 A peak at swap day (K6+ +
amps + coils). The wire is sized for the FUTURE worst case (**high gauge,
2.5 mm² / 14 AWG** in the model) so it never needs to change. The fuse can stay at 10 A
today and bump to 20 A at swap day. **Build the chassis-side wire in 4 mm²**
(design review M1, see the `w-em1-pwr-chassis` note): the model's `high` class
is 2.5 mm² / 20 A, which would put the swap-day 20 A blade AT ampacity; 4 mm²
(~30 A) clears it with margin. *(Corrected 2026-11-30 audit: this section
used to claim a 25 A ampacity for the 2.5 mm² wire.)*

Pin 2 is the engine-management ground return — same logic, sized **high
gauge** to handle the same 15 A peak.

Pin 9 (starter solenoid trigger) is `high` gauge already in our model
because of starter solenoid pull-in current (~10 A) — no change.

The other active pins (4, 6-8, 10-11) are signal-level and stay `signal` gauge; 3, 5 and 12 are sealed spares.

### ECU fan control + grounding (design review 2026-07-27)

Three corrections from the design review that must be in place *before* any
155 TS / K6+ engine-bay work — all documentation today, all physical rework
if left until swap day:

**Grounding (H5) — split the ECU ground from the coil/amp power return.**
Coil-primary current is the spikiest, fastest-`di/dt` current on the car.
Emerald's install guidance (and good ignition practice generally) is to keep
that return OFF the ECU's logic/sensor reference, or the 3D-mapped timing
picks up trigger noise. So EM1 pin 2 is the **ECU clean ground only**; the
**ignition amps + coil packs ground LOCALLY to the engine block** inside the
kit loom. The block is already bonded to `gnd-eng` via the engine strap
(sized for starter current, so 15 A of coil return is trivial). The rest of
the car's star grounding is already excellent — this keeps the one noisy
return from undoing it.

**ECU fan trigger (H2) — pin 10 needs an interposing relay, it CANNOT land
on an RTMR coil.** The Emerald K6+ auxiliary outputs are **low-side**
(switch-to-ground) drivers. Every relay mounted in the two bussed RTMRs has
its coil `86` terminal hardwired to the grounded relay-bus busbar and is
triggered by +12 V on `85` — the *opposite* polarity. So an EM1-pin-10
jumper to `rly-fan.86` (as earlier drafts said) lands on a permanently
grounded node and can never energise anything. The correct pattern: pin 10
drives the **coil of a small interposing relay mounted OUTSIDE the RTMRs**
(on a bracket, washer-adapter style): coil `86` ← ignition +12 V, coil `85`
← EM1 pin 10 (the ECU pulls it to ground to switch on). That relay's output
then drives the radiator fan below.

**Radiator fan (H3) — it does not exist in the model yet, but it now has a
home.** The `rly-fan`/CTS language elsewhere conflates two different fans:
`rly-fan` is the **cabin heater blower**; ECU-CTS fan control only makes sense
for a **radiator cooling fan**, which a 155 TS in a 105 bay will almost
certainly need (~15–20 A). The relay-headroom problem this finding flagged was
**resolved 2026-07-27**: the Littelfuse PDM was replaced by the owned
NON-bussed Bussmann RTMR (`rtmr-front`, 10 fuse / 5 relay ways), which leaves
**1 relay cavity + 4 fuse ways spare in the front-clip cluster** (after the horn relay moved into the front RTMR 2026-07-29). DECISION
2026-07-27: **NO chassis-side rad-fan circuit is provisioned.** The rad fan is
a future (155-swap) need, and the only chassis requirement is that the
interchangeable EM1 connector can *carry* its control — which it already does
(pin 10, low-side trigger). At swap day the **fan + its relay + its heavy
power feed are added ENGINE-SIDE** (the engine's kit loom / a bracket), driven
through EM1 pin 10 (via the interposing relay below) or a thermostatic switch
— automatic control, no manual dash override. The `rtmr-front` spare cavities +
fuse ways stay **available as a convenient home for that relay IF wanted at
swap**, but nothing is wired in the chassis now.

### Wires that DON'T go through EM1

The two heaviest cables can't physically fit in any 12-way sealed connector
— they remain **direct stud-mount**:

- **Battery + → Starter B+** (25 mm² / 4 AWG) — heavy cable, ring terminal
  on starter stud
- **Alternator B+ → Battery** (25 mm² / 4 AWG) — heavy cable, ring terminal
  on alternator stud
- **Alternator case ground → engine block** (6 mm² / 10 AWG) — local bond

These are 2-3 ring nuts to crack at engine swap, separate from EM1.

---

## 5. Power budget at swap day

| Load (K6+ running) | Steady (A) | Peak (A) |
|---|---:|---:|
| K6+ ECU logic | 0.3 | 0.5 |
| Ignition amplifiers (2×) | 0.5 | 6 |
| Coil packs (2×) | 4 | 10 |
| **Total** | **~5** | **~15** |

Current fuse f-ign-1 is 10 A; swap day = bump to 20 A blade in the same RTMR
slot. No wire change required **if the chassis-side pin-1 wire was built in 4 mm²** as the wire note says (2.5 mm² would sit at ampacity under a 20 A blade).

This budget covers only what crosses EM1 pin 1. A **radiator cooling fan**
(~15–20 A, see §4 H3) is NOT in this total and NOT on EM1 — and per the
2026-07-27 decision it is NOT provisioned in the chassis: its fan + relay +
fused power feed are added ENGINE-SIDE at swap, with only the low-side trigger
crossing EM1 pin 10 (via the interposing relay). Budget it separately, engine-
side, when the cooling package is chosen.

---

## 6. Engine swap day — what physically happens

1. **Disconnect EM1** at the firewall (single connector unlatch)
2. **Unbolt the 2 heavy cables**: alternator B+ ring, starter B+ ring
3. **Unbolt the engine ground strap** (engine block ↔ gnd-eng stud)
4. **Hoist the old Nord engine out** as a complete assembly (coil,
   distributor, plug leads, all sensors come with it — they were on the
   engine-side pigtail)
5. **Drop the 155 TS in** with the Alfaholics kit pre-installed (kit loom
   routed, coil packs + amps mounted, CPS + TPS fitted)
6. **Plug EM1** chassis-side ↔ engine-side, single connector mate
7. **Bolt** the 2 heavy cables + ground strap to the 155 TS terminals
8. **Swap f-ign-1's blade fuse** from 10 A to 20 A (same slot)
9. **Optional**: if using ECU radiator-fan control, wire EM1 pin 10 (the ECU's
   low-side rad-fan output) to the coil of the rad-fan relay. Per the 2026-07-27
   decision the fan + its relay + its fused power feed are added **ENGINE-SIDE**
   at swap — NOT staged in the chassis; only the low-side trigger crosses EM1
   pin 10. If you'd rather mount the relay up front, `rtmr-front`'s spare
   cavities can host it (non-bussed, so a spare cavity wires conventionally with
   no coil-polarity conflict) — a mounting convenience, not a chassis provision.
   Control is automatic (ECU or a thermostatic switch); no manual dash override.

Harness-side total time: ~15 minutes. The rest is mechanical (mounts,
exhaust, cooling, throttle linkage, etc.).

---

## 7. What you DON'T need to think about

The Alfaholics kit handles everything inside its sealed package:
- Crank trigger conditioning (VR → ECU)
- TPS signal (analog 0–5 V → ECU)
- Coil-pack firing sequence (wasted-spark 1-3-4-2)
- Ignition advance map (pre-loaded, tunable)
- Coil dwell + rev limiter

No wires for any of those need to cross our chassis loom.

---

## 8. Compliance (Norwegian veteran-vehicle)

The ignition-system change is **permitted as a modernisation** under
kjøretøyforskriften § 1-9 + Statens vegvesen's bevaringsverdig kjøretøy
provisions. Veteran status retained as long as:

- All factory-mandated lighting/signalling still works (handled by our
  harness, untouched by this swap)
- The ECU manufacturer + map version are documented (Alfaholics ECU has
  a serial sticker; map ID readable via Emerald software)
- No emissions equipment removed (1969 Junior was never fitted with any)

Document the change in the car's service log for the next inspection;
no re-certification required.

---

## 9. Open questions

These don't affect the EM1 architecture, but want verifying before the
actual swap:

- **Confirm ECU is Emerald K6+** — strong consensus from form factor + kit
  composition; verify by reading the serial sticker when the kit arrives
- **Amplifier part number** — likely Bosch BIM057-class; matters for spares
- **Coil pack part number** — likely Bosch 0221503407-class; matters for
  spares + plug-lead sourcing
- **155 TS sensor connector compatibility** — Nord senders use one connector
  style, 155 TS uses another. Choice at swap day: source sensors with
  Nord-compatible connectors OR adapter pigtails on the engine side (inside
  the EM1 boundary, transparent to the chassis loom)
- **ECU radiator-fan control decision** — whether to add a rad-fan circuit at
  all (relay + fused feed + interposing relay on EM1 pin 10, per §4 H2/H3),
  or run a thermostatic-switch fan independent of the ECU. Either way this is
  a *radiator* fan and is unrelated to the cabin heater blower (`rly-fan`) or
  its `sw-heaterfan` switch — the old note conflated them.

---

## 10. Implementation in the model

This architecture is **implemented today** in the harness model. The Nord
engine plugs into EM1; the 155 TS swap is a documented future variant.

| Module | Status | Components |
|---|---|---|
| `engine-nord` | ACTIVE today | coil, dist, alternator, starter, senders (snd-temp / snd-oil / sw-oillight) — everything physically on the engine |
| `engine-155ts` | DOCUMENTED future | (no components in the model — kit loom + sensors + coils all hide behind EM1 when fitted) |
| `main-loom` | Unchanged | RTMRs + relays + the chassis-side wiring up to EM1 |

The EM1 connector is declared in `connectors.ts` as a 12-way Metri-Pack
280 with `expectedPlugs: 1`. The 8 active wires that touch the engine all
carry `via: ["em1"]` so the connector auto-populates with the right pins.

---

## Related documents

- `PHYSICAL-TODO.md` — physical verifications (EM1 mounting, K6+ pinout
  confirmation, kit teardown)
- `src/data/harness/wires.ts` — the wires routed through EM1
- `src/data/harness/connectors.ts` — EM1 connector definition
- `src/data/harness/modules.ts` — engine-nord + engine-155ts module
  definitions
- `src/data/original/factory.ts` — factory architecture reference

---

# Dash gauge architecture — original Veglia/Jaeger bi-metal

(Documented 2026-05-31 after we discovered the model had been simplified to
a modern 4-wire voltage-sensing pattern; the original Alfa Giulia GT 1300
Junior fuel gauge is actually a **5-wire bi-metal heater design**.)

## Vintage Italian gauge architecture (1960s/70s)

Veglia and Jaeger gauges used in Alfas, Fiats, Lancias of this era are
**bi-metal heater gauges**, not modern voltage-sensing meters. The needle
position is set by physical thermal bending of a bi-metal strip, which is
heated by an internal coil. Sender position modulates the heater current.

This affects wire counts at the gauge:

| Gauge | Original wires | Architecture |
|-------|----------------|--------------|
| **`g-fuel`** | **5 wires** | Bi-metal heater loop: `+I`, `out` (heater current to sender), `back` (current returning from sender), `ill`, `g`. The `out` + `back` wires form a current loop through the variable resistance of the tank-float sender — sender position modulates current → heater bends bi-metal → needle moves. `out` and `back` are typically same colour because they're two ends of the same loop. |
| **`g-temp`** | 4 wires (?) | Simpler resistance-sense (`+I`, `s`, `ill`, `g`) per the user's read of the original schematic. The temp sender appears to be a 1-wire device (case-grounded), with the gauge reading the sender's resistance directly rather than running a heater loop. Less critical to verify than the fuel gauge — but worth re-checking if any temp-reading flakiness appears at build time. |
| `g-tach` | **Multi-function gauge** | Houses 3 internal devices: the tach mechanism + the oil-pressure gauge + the OLIO (low-oil-pressure warning) tell-tale. `g-oil` and `wl-oil` are modelled as separate components but marked `mountedIn: "g-tach"` — they share the gauge housing, the +I feed, the illumination, and the case ground. The 6-way GT 280 connector at the back of the tach is fully populated (6 of 6 used): +I, tach signal, oil-pressure signal, oil-warning signal, ill, ground. |
| `g-speedo` | **Multi-function gauge** | Houses 4 internal devices: speedo + odometer mechanism + GENERAT (charge warning) tell-tale + RISCALD (heater-fan-on) tell-tale. `wl-charge` and the new `wl-heater-fan` are separate components but marked `mountedIn: "g-speedo"`. RISCALD signal is dash-only from sw-heaterfan.low via sw3.pin-9 (the cumulative Lucas 31788 low contact is hot at both fan speeds, so the lamp lights whenever sw-heaterfan is at LOW or HIGH). No diode-OR — F1 (2026-07-27) removed the sw3 diode-ORs; the gate coil's hot pin is 85, not 86. |
| `g-oil` | (inside g-tach) | DIN signal in to a thermal/bi-metal pressure gauge inside the tach housing. |

## Why this matters for the harness

- **Two wires across BH3** instead of one for the fuel sender (loop `out` +
  `back` vs the modern single signal). After the 2026-05-31 refactor, BH3
  went from 8-way (fully populated) to 12-way (9 of 12 used) to absorb
  the extra wire. The owned 8-way GT 280 pair (15326655/54) became a spare.
- **Sender is a 2-wire device** (`in`, `out` — current-loop ends) plus
  case ground via the tank flange. Was modelled as a single-signal sender
  before.
- **Fuel-gauge connector at the dash is 5-pin**, not 4 — the 5-pin GT 150
  sealed pair (Aptiv 13519053 male / 13519051 female, kits with terminals
  + seals included) is the right size.

## What's still in our model as simplified

- **`g-temp` is 4-terminal in the model** (`+, s, ill, g`) matching the
  resistance-sense architecture per the user's read. If physical
  verification at build time reveals the temp gauge also has a stabilised
  voltage in from `g-fuel`, the model needs another small fix (one more
  wire from `g-fuel.stab-out` → `g-temp.+`). Flagged but not refactored
  pending verification of the actual gauges on hand.
- **Voltage stabiliser pass-through** — many Italian fuel gauges from this
  era include a built-in voltage stabiliser that feeds the temp gauge.
  Our model currently doesn't represent this (temp gets raw ignition feed
  via `w-g-fuel-i` daisied internally). Verify against the gauges on hand
  before committing the wire schedule for the dashboard module.

## Files this architecture affects

- `src/data/harness/components.ts` — `g-fuel` and `snd-fuel` definitions
- `src/data/harness/wires.ts` — `w-fuel-out` + `w-fuel-back` (the heater
  loop pair); `w-fuel-sig` removed in the refactor
- `src/data/harness/connectors.ts` — bh3 bumped from 8-way to 12-way
- `PHYSICAL-TODO.md` — verify temp-gauge stabiliser-feed architecture
  on the bench before final assembly

---

## External references

- [Alfaholics 3D Mapped Ignition Kit (product page)](https://www.alfaholics.com/race-parts/105-series/engine-2/full-3-dimensional-ignition-map-for-twin-spark/)
- [Alfaholics installation guide](https://www.alfaholics.com/guides/alfaholics-3-d-mapped-ignition-kit-for-twinspark/)
- [Emerald K6+ Generic ECU (manufacturer)](https://www.emeraldm3d.com/engine-management-ecu-ems-conversion-kits/emerald-k6-ecu-generic.html)
- [Emerald K6 Configuration Guide PDF](https://www.emeraldm3d.com/media/software-manuals/Emerald%20K6%20ECU%20Configuration%20Guide%20Rev3.pdf)
- [Emerald K6 36-way connector pinout PDF](https://www.emeraldm3d.com/media/ppw/FL-D_crank_and_I_cam.pdf)
- [Emerald K6 Relay Connections PDF](https://www.emeraldm3d.com/media/ppw/Relay_Connections-K6.pdf)
