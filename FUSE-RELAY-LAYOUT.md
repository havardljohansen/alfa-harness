# Fuse & relay placement — visual reference

Snapshot of how the three distribution centres are populated as of the
2026-05-31 RTMR coil-architecture refactor (commit `200bdcc`). This is a
human-readable companion to the live model in `src/data/harness/{fuses,
relays}.ts`; if it disagrees with the code, the code wins.

All three centres mount in the **LH front fender** cluster, side-by-side
with the battery + ground hub. Plugs face the firewall.

---

## RTMR-CONST — constant (battery) bus

**Bussmann 15306-2-2-4 dual-bussed** · IP66 · 10 MINI fuses + 5 ISO-280 relays
· Fed direct from battery + via 80 A MIDI on the fuse-bus stud · Relay-bus
stud tied to GND via short ground strap (`w-rly-bus-const-gnd`)

```
+-----+ FUSE-BUS stud (M6) → battery + via 80 A MIDI
| F1  | 5A  · f-con-1 · Hazard flashers
| F2  | 15A · f-con-2 · Horns
| F3  | 10A · f-con-3 · Brake lights
| F4  | 20A · f-con-4 · Heater blower
| F5  | 5A  · f-con-5 · Headlight switch + column flash (constant feed)
| F6  | 5A  · f-con-6 · Interior light
| F7  | --  · f-con-7 · SPARE (was cigar lighter)
| F8  | --  · f-con-8 · SPARE (was flasher feed)
| F9  | --  · (unallocated)
| F10 | --  · (unallocated)
+-----+
+-----+ RELAY-BUS stud (M6) → gnd-eng via short ground strap
| R1  | rly-turnL   · turn-signal LEFT  · trigger pin 85 from sw-turn.L / sw-hazard.L
| R2  | rly-turnR   · turn-signal RIGHT · trigger pin 85 from sw-turn.R / sw-hazard.R
| R3  | rly-horn    · horn driver       · trigger pin 85 from sw-horn (high-side per refactor)
| R4  | rly-starter · starter solenoid  · trigger pin 85 from ign-switch.50 (Start)
| R5  | flasher     · Bussmann NO-762-LED ISO-280 electronic flasher (occupies a relay socket)
+-----+
```

**Coil convention (after refactor):** every relay's pin 86 is internally
hardwired to the RELAY-BUS stud = GND. Pin 85 is the switched +12V side
(trigger wires come from the dash switches).

**Note on the flasher in cavity 5:** the Bussmann NO-762-LED is a drop-in
ISO-280-socket electronic flasher. Pin 30 of the cavity carries the
constant-bus feed (its "49" input); pin 87 carries the pulsed output (its
"49a") jumpered across to rly-turnL.30 + rly-turnR.30.

---

## RTMR-IGN — ignition (switched) bus

**Bussmann 15306-2-2-4 dual-bussed** · IP66 · 10 MINI fuses + 5 ISO-280 relays
· Fed by `rly-ignmain.87` (closes when key is in Run) · Relay-bus stud tied
to GND via short ground strap (`w-rly-bus-ign-gnd`)

```
+-----+ FUSE-BUS stud (M6) → rly-ignmain.87 (switched +12V, key in Run)
| F1  | 10A  · f-ign-1  · Ignition coil
| F2  | 7.5A · f-ign-2  · Instruments (gauges + warning lamps)
| F3  | 10A  · f-ign-3  · Stereo / USB accessory
| F4  | 5A   · f-ign-4  · Turn-signal coil select
| F5  | 10A  · f-ign-5  · Wipers + washer  ⚠ 1-to-4 fanout — needs external distribution post
| F6  | 20A  · f-ign-6  · Low-beam relay common (ign-gate)
| F7  | 7.5A · f-ign-7  · Reverse light
| F8  | 10A  · f-ign-8  · Fuel pump
| F9  | 7.5A · f-ign-9  · 3-way switch cluster + panel dimmer
| F10 | 7.5A · f-ign-10 · Position/tail running lights  · 1-to-2 fanout
+-----+
+-----+ RELAY-BUS stud (M6) → gnd-eng via short ground strap
| R1  | rly-ignmain · ignition main      · trigger pin 85 from ign-switch.15 (Run)
| R2  | rly-fuel    · fuel pump          · trigger pin 85 from f-ign-8 (key-on)
| R3  | rly-fan     · heater fan gate    · trigger pin 85 from sw-heaterfan.high/low via diode-OR
| R4  | rly-wlow    · wiper LOW          · trigger pin 85 from sw-wiper.low
| R5  | rly-whigh   · wiper HIGH         · trigger pin 85 from sw-wiper.high
+-----+
```

**Cavity pigtail watch:** `f-ign-5` outputs to FOUR downstream loads
(wiper-LOW relay common + wiper-HIGH relay common + washer relay common +
washer relay coil +12V). One cavity = one wire. The single 14 AWG out of the
cavity should land on a small M6 distribution post mounted next to the
Bussmann; the four loads stack as ring terminals on the post. Industry
consensus is 1:2 fine inline, 1:3 borderline, **1:4+ → distribution post**.
(The set of 4 loads changed 2026-05-31 with the foot-pump refactor — sw-washer
dropped, but rly-washer's coil now needs an explicit +12V feed, so the count
stays at 4.)

---

## PDM — headlight power centre

**Littelfuse HWB18 (Power Distribution Module)** · IP69K · 5 fuses + 2 relays
· **NOT dual-bussed** — pin 86 of each relay is independently wired
· Fed direct from battery + via 40 A MIDI

```
+-----+ Input stud → battery + via 40 A MIDI
| F1  | 10A · f-pdm-1 · Low beam LEFT
| F2  | 10A · f-pdm-2 · Low beam RIGHT
| F3  | 10A · f-pdm-3 · High beam LEFT
| F4  | 10A · f-pdm-4 · High beam RIGHT
| F5  | --  · f-pdm-5 · SPARE / front fog (future)
+-----+
+-----+
| R1  | rly-low  · low-beam relay  · trigger pin 86 from sw-headlight LOW
| R2  | rly-high · high-beam relay · trigger pin 86 from sw-headlight HIGH + sw-flash
+-----+
```

**Coil convention:** PDM uses conventional ISO-280 wiring — pin 86 = trigger
(switched +12V), pin 85 = ground. NOT the dual-bussed convention used in the
two RTMRs above. PDM-mounted relays use `w-rly-low-gnd` + `w-rly-high-gnd`
as explicit pin-85-to-ground wires.

**Why the PDM exists:** the two Bussmanns are at/near relay capacity (5/5 +
4/5+flasher) and the headlights' 2 relays + 4 fuses don't fit. The PDM
offloads the whole headlight section AND keeps the heavy beam outputs
forward-routed instead of dragging them across the engine bay.

---

## Quick cross-reference

| Relay         | Block       | Cavity | Trigger source              | Coil hot pin | Coil gnd pin |
|---------------|-------------|--------|-----------------------------|--------------|--------------|
| rly-turnL     | rtmr-const  | R1     | sw-turn.L / sw-hazard.L     | 85           | 86 (bus)     |
| rly-turnR     | rtmr-const  | R2     | sw-turn.R / sw-hazard.R     | 85           | 86 (bus)     |
| rly-horn      | rtmr-const  | R3     | sw-horn (high-side)         | 85           | 86 (bus)     |
| rly-starter   | rtmr-const  | R4     | ign-switch.50 (Start)       | 85           | 86 (bus)     |
| flasher       | rtmr-const  | R5     | (constant bus via cavity 30)| —            | —            |
| rly-ignmain   | rtmr-ign    | R1     | ign-switch.15 (Run)         | 85           | 86 (bus)     |
| rly-fuel      | rtmr-ign    | R2     | f-ign-8 (key-on)            | 85           | 86 (bus)     |
| rly-fan       | rtmr-ign    | R3     | sw-heaterfan via diode-OR   | 85           | 86 (bus)     |
| rly-wlow      | rtmr-ign    | R4     | sw-wiper.low                | 85           | 86 (bus)     |
| rly-whigh     | rtmr-ign    | R5     | sw-wiper.high               | 85           | 86 (bus)     |
| rly-low       | pdm         | R1     | sw-headlight LOW            | 86           | 85 (gnd)     |
| rly-high      | pdm         | R2     | sw-headlight HIGH + sw-flash| 86           | 85 (gnd)     |
| rly-washer    | external    | —      | washer-pump-switch (foot)   | 86 (+12V)    | 85 (sw-gnd)  |

---

## Pattern note — connector pins as splice points

Two patterns we don't use today but worth knowing for future overflow
situations (each cavity is still single-wire-per-cavity per Aptiv MP280):

- **Connector-as-junction-block.** A single feed enters cavity X; on the
  other side of the connector, the signal jumpers to multiple loads via a
  small distribution post or stacked ring terminals. The connector becomes a
  service-accessible splice point, easier to maintain than a buried in-loom
  Y-splice. *(This is just the M6 distribution-post recommendation above,
  re-framed.)*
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
  stud → gnd-eng. These are the cheapest wires in the build and the most
  important — without them every RTMR relay has no coil-return path.
- **External M6 distribution post** next to `f-ign-5` cavity for the 1-to-4
  wiper+washer fanout. Pigtailing inside loom tape doesn't fit Aptiv
  Metri-Pack 280's single-wire-per-cavity constraint.
- **Cavity plugs** in every unused fuse / relay cavity to maintain IP66.
  Two spare cavities currently on rtmr-const (F7, F8); none on rtmr-ign
  (all 10 fuses + 5 relays used); one spare on PDM (F5).
