# Build-readiness audit — alfa-harness, 2026-12-01

> Dispositions (2026-12-01): N1 → #21, N2 → #22, N3 → #23, N4 → #24, N5 → #25, N6 → #26, N7 → #27, N8 → #28, N9 → #29, N10 → #30, N11 → #31, N12 → #32, N13 → #3, N14 → #33. N13 was added to #3. #7 was closed as replaced by #28. The scope notes for #6, #8, #9–#14 are comments on those issues.

Scope: what can still cause a mistake or a surprise at the bench or in the car.
Verified against `origin` working tree at `524ce67` (clean) and the live site (`/modules/`, fetched 2026-12-01).
The repo was read only. Numbers come from a script that imports the model (222 active wires, 264 total).
Findings of `docs/audit-2026-11-30.md` are not repeated.
Paths are relative to `/Users/havardjohansen/Dev/alfa-harness.dev/`.

Rank = (cost of the mistake × likelihood) ÷ effort. Effort: XS < 1 h, S = some hours, M = 1–2 days.

## Summary

The electrical model is well guarded. The bench documents are not.
The wire schedule on `/modules` is the sheet that goes to the bench, and today it gives a wrong cut length for more than half of the wires, a wire size that does not agree with the terminals, no terminal part per wire end, and no split at the connectors.
Four relay/fuse cavities need two or three wires each, and this is known only to a test allowlist.
There is no crimp table, no continuity test plan and no first power-up procedure.

**Do not cut wire from the current `/modules` schedule.**

---

## Part 1 — New findings, ranked

### N1. The "Cut to" column is too short for 97 of 174 wires — rank 1
- **Evidence.** `derive.ts:61-71` uses the zone estimate until every run of a wire is measured. `measurements.ts:22-24` is empty, so 0 of 222 wires are measured. 163 of 222 active wires get the flat 350 mm (`zones.ts:77`) because both ends are in the same zone. `module-wire-schedule.tsx:68-69` then prints the band ceiling (0.50 m) as "Cut to".
- The project already has a better figure: `runs.ts:114-119` (top-view path × 1.1 + 200 mm). For 97 of the 174 wires that have positions, "Cut to" is shorter than that figure.
- Examples (cut to / suggested): `HL.GND.R` 0.50 / 1.55 m. `EM1.GND` 0.50 / 2.10 m. `TURN.R.OUT.F` 0.50 / 1.55 m. `FUEL.GND` 0.50 / 1.65 m. `INT.DOOR.L` 0.50 / 1.45 m. `TEMP.SIG` 1.60 / 2.50 m. `TURN.R.OUT.R` 4.20 / 5.45 m.
- Live check: `/modules/` shows `HL.GND.R … 0.50 m est 0.35`.
- Three wires go the other way: `BAT.+B`, `FRONT.+B`, `MSTR.GND` cut 1.60 m, suggested 0.60 m (25 mm² and 6 mm² cable).
- After a measurement, the schedule still rounds up to the band ceiling (measured 2.45 m becomes 3.40 m), and only one 200 mm end allowance is added for the full wire, also when the wire has three segments (`runs.ts:53`, `derive.ts:70`).
- **Mistake.** Wires cut too short. Found only when the module is in the car. Cost: cut, label and crimp again, for most of a module.
- **Likelihood.** Certain if the sheet is used as it is.
- **Change.** (a) XS: when `lengthSource` is "estimate", print the run-based suggested length and the text "ESTIMATE — do not cut". (b) S: for a measured wire, cut = measured + end allowance per segment, no band rounding. (c) Add a test: no wire has a "cut to" below its run-based length.
- **Done when.** `/modules` shows no cut length that comes from the 350 mm zone hop. Each row shows "measured" or "estimate". A test fails if a row marked ready to cut has an unmeasured critical run. This also sharpens the "done when" of issue #3.

### N2. Four sealed cavities in the bussed blocks need 2 or 3 wires each — rank 2
- **Evidence.** `harness.test.ts:549-563` allows these as "known existing pigtails that should be resolved … BEFORE production": `rtmr-ign.f-ign-10` (2 wires: `POS.OUT.F` + `POS.REAR.L`), `rly-turnL.30` (2: `TURN.L.COM` + `TURN.COM.JMP`), `rly-turnL.87` (3: 1.5 + 1.5 + 0.5 mm²), `rly-turnR.87` (3). The comment points to "FUSE-RELAY-LAYOUT.md § Future cleanup". That section does not exist.
- The audit of 2026-11-30 added the one-wire test only for the front block (`harness.test.ts:1544-1560`).
- `terminations.ts:98-128` counts one MP-280 terminal and one seal for each of these wire ends. So the shopping list buys 10 terminals for 4 cavities and no splices for them.
- The same applies to the adapter side of `wa.pin-1` (2 wires), `wa.pin-2`, and `fc.pin-2` (2 wires). The build sheets say "Y-splice" (`modules.ts:634`) but the splice is not a part in the model.
- **Mistake.** At the back of rtmr-const there is no way to put three wires in one MP-280 cavity. The builder must design a splice on the spot.
- **Likelihood.** Certain. **Effort.** S (same pattern as `jct-park-front`).
- **Done when.** Each of the seven points is a junction (or a second fuse way) in the model, the allowlist entries are gone, and the one-wire test covers all three blocks.

### N3. The schedule says 0.75 mm² for 119 signal wires; the terminals are bought for 0.5 mm² — rank 3
- **Evidence.** The schedule prints `w.recMm2` (`module-wire-schedule.tsx:199`), which is the purchase tier: signal → tier S = 0.75 mm² (`zones.ts:142,150-152` (tier S, `classToTier`)). The terminals use `BUILD_GAUGE_MM2`: signal = 0.5 mm² (`index.ts:307-314`, `terminations.ts:114`). 119 active wires differ. 80 of them end in or pass through a GT 150 connector.
- The tier note itself says: "Do NOT crimp 0.75/18 tier-S wire into a 22-20 GT-150 terminal; it won't seat" (`zones.ts:142`).
- `/lengths` and `/shopping` total the wire to buy by tier, so all signal wire is bought as 0.75 mm². The "ground vs non-ground" table on `/shopping` says 0.5 mm² (`index.ts:391-398`). Two answers on one page.
- The wire that was really bought is silicone wire, and its sizes are not in the repo (`parts.ts:467-469`). The seal ranges, the ampacity (`zones.ts:86-97`, FLRY) and the Dymo sizes all depend on it. UNVERIFIED: which sizes and outside diameters are on the shelf.
- **Mistake.** 0.75 mm² wire cut for 119 wires, then it does not go into the 22-20 AWG terminals (GT 150 ×125, MP-280 ×36, GT 280 ×17). Or the seal does not fit the silicone insulation.
- **Likelihood.** High. **Effort.** S.
- **Done when.** One build size per wire, from one table, is used by the schedule, the wire totals and the terminals. The spools in hand are in `parts.ts` with size, type and measured OD. A test fails if the schedule size and the termination size differ.

### N4. Connector cavity numbers are not fixed, and the terminal gender per side is not defined — rank 4
- **Evidence (numbers).** BH1–BH4 pins are `pin: i + 1` in the order the wires appear in `wires.ts` (`connectors.ts:256-257`). No test locks the result. A new or moved wire renumbers every cavity after it, also after one half is already crimped. A future wire takes a number too (`BH2-2·12 O2.SIG`).
- **Evidence (gender).** No file says which module holds the male housing of BH1–BH4, SW3, WA or the gauge plugs. `ARCHITECTURE.md:111`: "chassis-side female / engine-side male (or vice-versa — pick…)". For an end at a connector component the order list splits the count half male, half female (`terminations.ts:235-236`), not by side.
- `layout-grids.tsx:4-6,75` draws a 2-row grid with the note "confirm orientation/keying against the part's datasheet". It does not say from which side it is seen.
- **Mistake.** Male terminals crimped on the wrong half (all wires of a plug to redo), or live pins exposed on the supply side when unplugged, or the two halves pinned as mirror images.
- **Likelihood.** Medium to high. **Effort.** S.
- **Done when.** Each connector has an explicit pin map in data with a lock test. Each connector declares `maleHousingOn: <module>` (rule: the supply side gets the female terminals). The schedule row shows "BH4·3 — female 15304720 + seal 15366067". Then do issue #8 on top of it.

### N5. The build sheets disagree with the model in at least 12 places — rank 5
`/build` (`build-order.ts`):
- Line 104: "Plug the 11 block-mounted relays (4 in rtmr-front … 3 in the constant RTMR)". Model: 13 (5 + 4 + 4). Same line: plugs for "4 spare fuse ways + 1 spare relay cavity". Model: 20 plugs, no spare relay cavity.
- Line 40: "GT 280 12-way connector pairs ×5". Model: 4 (BH2 is GT 150).
- Line 87: "Signal diodes ×4". `modules.ts:244`: 6 + 2 Schottky.
- Line 115: flasher "mounted external". Line 105 and the model: rtmr-const cavity 5.
- Line 84: "Metri-Pack 280 terminals (male + female)". The crossings use GT 280 and GT 150 terminals.

`/modules` (`modules.ts`):
- 591: speedo "6 wires from the GT 280 connector". Model: 8-way GT 150, 7 active.
- 635-636: washer relay "switch.out → 85, 86 → ground". `wires.ts:470-471`: switch.out → 86, 85 → ground. This matters if the relay has a diode across the coil (open item, audit 2026-11-30 "relay coil suppression type").
- 319, 330, 334: EM1 is "Metri-Pack 280", "7 active pins" (the list has 8 names, with "tach"), "8 wires". `connectors.ts:331` and `terminations.ts:70` treat EM1 as GT 280. The model has 6 engine-side wires. `ARCHITECTURE.md:103,109` also says Metri-Pack 280. These are two different terminal families.
- fc has three answers: "3-pin Metri-Pack 280" (105), "3-way GT 280, PN TBD" (`connectors.ts:332`, so `/shopping` shows "TBD"), and "use the 4-way pair 15326633 + 13521459, pin 4 capped" (`parts.ts:743`).
- 226: dashboard contains "Washer push button". The button was dropped (comment at 192-193).
- 105, 112, 124: main-loom lists fc, SW3 and the PWM dimmer. All three are dashboard parts (`modules.ts:669`).
- 437, 476, 502, 528, 553-560, 582-588: "PNs TBD". `parts.ts:601-617` and `677-687` have verified part numbers for the gauge and BH2 housings.
- **Mistake.** Wrong count, wrong terminal family, wrong coil pin. Each costs minutes to an hour and trust in the sheet.
- **Likelihood.** Certain. **Effort.** S.
- **Done when.** The 12 items are fixed. Counts in step text come from the model (relay count, plug count, diode count), with a test.

### N6. "Ready to build" means only "no future parts" — rank 6
- **Evidence.** `modules/page.tsx:14-23` sets the green badge when a module has no `future` wire or component. front-clip, rear-boot, switch-cluster, engine-nord, fan-adapter and four gauge modules are green.
- `PHYSICAL-TODO.md` has 24 open headings. None says which module it blocks. Examples that block a green module: H4 lamp termination, spade or moulded 3-pin (line 828). Device tab and stud sizes (901). Ground stud locations (494). Grommet locations (483). Distribution block outputs (760). Flasher clearance and pinout (350, 374). Fan-adapter checks (517).
- **Mistake.** A module is built, then a car-in-hand check changes a terminal, a length or a connector.
- **Likelihood.** High. **Effort.** S.
- **Done when.** Each open PHYSICAL-TODO item has `blocks: [module ids]`. The badge is green only with zero open blockers, all critical runs measured, and all terminal parts chosen. The page lists the blockers per module.

### N7. No crimp table — rank 7
- **Evidence.** No strip length, die position or pull-test value anywhere (`grep -ri strip` finds only "one strip = 100"). The tools are in `parts.ts:813-870` as free text.
- The repo disagrees on what the owned IWISS IWC-1424B (24–14 AWG) can do. `parts.ts:776`: it covers GT 280 14-12. `terminations.ts:204,213`: the 2.5 mm² faston barrels are "past the IWC-1424B die". 2.5 mm² is about 13 AWG. The build has 2.5 mm² ends on 29 MP-280, 23 GT 280 and 28 faston terminals. UNVERIFIED: if the 14 AWG die makes a good crimp on these.
- Rings: no part number is chosen for any of the 75 ring ends (`terminations.ts:216-217`). They wait for stud sizes. 2.5 mm² rings have no clean barrel size (`terminations.ts:171`). 6 mm² into an MP-280 cavity is still open (2 ends).
- **Mistake.** Loose or over-crimped terminals, found later as intermittent faults. Or a stop on day 1 because the tool does not fit.
- **Likelihood.** Medium. **Cost.** Very high (an intermittent fault in a wrapped loom). **Effort.** S–M.
- **Done when.** One table, shown on `/modules` before the first module: terminal PN → wire size → tool → die → strip length → seal PN and OD range → pull-test value → "trial crimp done" tick. Sources are datasheets. Five trial crimps per terminal type are a build step before any module.

### N8. The schedule is not a cut list: no segments, no terminal per end — rank 8
- **Evidence.** A wire that crosses a connector is one row with one length (`module-wire-schedule.tsx:116`). In the build it is two or three pieces, each with its own length, labels and terminals. 46 active wires cross one connector, 3 cross two.
- 20 segments are in no schedule at all, because `modulesForWire` (`modules.ts:716-719`) uses only the two end modules. Examples: the dashboard part of `TEMP.SIG`, `OILP.SIG`, `OIL.WL`, `WL.+I`, `CHG.L`, `FOG.TRG`, `SW3.+I`, `WIPE.LO.TRG`, `WIPE.HI.TRG`, `FAN.TRG`, `WA.+B`. The main-loom and dashboard parts of `FUEL.LOOP.OUT`, `FUEL.LOOP.BACK`, `LOW.FUEL.SIG` (g-fuel-c → BH2 → BH3 → tank).
- The row shows the device and terminal name, not the crimp part. `classifyEnd` and `partFor` (`terminations.ts:72,177`) already know it.
- 8 "(internal)" busbar links are listed as wires to cut (16 rows on the live page), and are counted as 8 ring + 8 MP-280 terminals in the order list.
- There is a "Colour" column with about 30 colours (`module-wire-schedule.tsx:170,204-207`). The build uses one colour and labels (`build-order.ts:25`).
- **Mistake.** Missing wires found when the plug is populated. Wrong terminal on an end. Wire bought or sorted by a colour that is not used.
- **Likelihood.** High. **Effort.** M.
- **Done when.** Per module, one row per physical piece: label, size, length (N1), end A (terminal PN, seal, cavity), end B (same), tick boxes for cut / labelled / A / B / tested. No "(internal)" rows. The colour column is removed or named "factory reference". This replaces the scope of issue #7.

### N9. No continuity test plan and no first power-up procedure — rank 9
- **Evidence.** No file has one (`grep -ri "continuity\|power-up\|fuses out"` finds only PHYSICAL-TODO device checks). The module bench tests need the other modules live: "with BH4 mated and main-loom live" (`modules.ts:180`). `build-order.ts:121-122` gives a circuit order but no safe start.
- The model can generate it: every piece has two known ends, and `scenarios.ts` has the expected result per switch state.
- **Mistake.** A mis-pin or a short is found with the battery connected. Cost: a fuse at best, a relay, the flasher or a bi-metal gauge at worst.
- **Likelihood.** Medium (about 520 crimped ends; some mis-pins are normal). **Effort.** M.
- **Done when.** (a) Per module a generated sheet: cavity → far end, expect a beep; each supply cavity to the module ground, expect open; adjacent cavities, expect open. (b) One power-up sheet: all blade fuses and relays out, MIDI fuses out, a 5 A fuse or a test lamp in place of the 80 A MIDI, battery − last, then one fuse at a time in the `/build` order, each with the scenario that must pass and the lamps that must stay dark.

### N10. No rear-face cavity map for the three RTMR blocks — rank 10
- **Evidence.** The front block map exists only as prose in `PHYSICAL-TODO.md:426` ("odd row B=30, C=open hole, D=86; even row B=85, C=87a, D=87"), and is not confirmed on the block. The bussed blocks' rear grid is not modelled (`scripts/gen-fuse-relay-layout.ts:126-130`). `/fuses` shows the top face only (`layout-grids.tsx:4-6`).
- About 92 MP-280 terminals go into these three blocks from the rear, mirror-reversed from the top view.
- **Mistake.** A terminal in the wrong cavity (for example 87 and 87a, or 85 and 86 on the bussed blocks, where 86 is ground). Found at power-up.
- **Likelihood.** Medium. **Effort.** M (needs the block in hand once).
- **Done when.** Each block has a rear-view drawing (seen from the wire side, with the latch or a marked corner as the reference), each cavity shows the wire label or "plug". Issue #8 should include this.

### N11. Shopping list gaps — rank 11
- **GT 280 cavity plugs.** No part for the spare cavities of BH1 (4), BH3 (3), BH4 (5), EM1 (5), fc (1): about 18 per half, 36 in total. `parts.ts` has plugs only for MP-280 (12010300) and GT 150 (15305171). UNVERIFIED: the GT 280 plug part number.
- **Dymo cartridges.** `parts.ts:530` lists 4–6 cartridges. There are about 263 physical pieces (214 real wires + 49 extra segments), so about 526 labels. At 30–40 mm per label that is 16–21 m. A Rhino heat-shrink cartridge is 1.5 m (UNVERIFIED today), so about 11–14 cartridges.
- **6-way GT 280.** `connectors.ts:330` still counts 2 "gauge 6-ways". The gauges are GT 150 now.
- **GT 150 release tool.** `parts.ts:822-827` names only the 2.8 mm tool.
- **Wire.** The silicone wire order is not in `ownedParts` (N3).
- **Likelihood.** Certain. **Cost.** A stop of some days per missing part. **Effort.** S.
- **Done when.** Each item is a line on `/shopping` with a quantity that comes from the model.

### N12. Service-break connectors are not in the model — rank 12
- **Evidence.** `parts.ts:598`: "NOT modeled as wire-graph nodes — … the builder inserts during assembly". So brake switch, reverse switch and fuel pump breaks have no cut point, no terminals and no cavity in any schedule.
- The lists disagree. `connectors.ts:334`: 3× 2-way GT 280 (brake, reverse, pump), PN 13518847 / 13518845 (`connectors.ts:277`). `parts.ts:581-592`: 2× 2-way GT 280, PN 15326678 / 15326677, and 3× 2-way GT 150.
- `parts.ts:594`: 1-way MP 280 for the front turn lamps "case-grounded at the fender". Since 2026-11-30 they have ground wires (`TURN.GND.FL/FR`), so a 1-way plug does not fit.
- **Likelihood.** High. **Cost.** Low to medium. **Effort.** S–M.
- **Done when.** Each break is a connector node, or the break is removed from the BOM. One part number per housing.

### N13. Things that show only in the car — rank 13
- Issue #3 covers lengths. Add to its checklist the items that change parts, not only lengths: thread of every stud (75 ring ends wait for this), grommet hole diameters against the bundle size per crossing, the space behind each RTMR for the wire bend, the position of the firewall bracket.
- `pt-rtmr` folds BH4, the three blocks, the hub ground and three splices into one measuring point (`runs.ts:68-71`). Legs inside it keep the 350 mm estimate. PHYSICAL-TODO line 432 says the model allows about 150 mm for the block jumpers; the schedule says 0.50 m.
- **Done when.** The measuring session has one sheet that includes studs, grommets and the pt-rtmr internal legs.

### N14. Start with a pilot module — rank 14
- The smallest modules are fan-adapter (6 wires) and switch-cluster (22). They use GT 280, GT 150 and fastons, so they prove the crimp table, the labels, the schedule format and the test sheet at low cost.
- **Done when.** `/build` names the pilot module as step 1 and lists what to correct in the sheets after it.

---

## Part 2 — The build, step by step

| Step | Needed in hand | In the project? | How an error is caught today |
|---|---|---|---|
| Order parts | Full list with part numbers | Mostly. Open: rings (no PN), fc housing (3 answers), GT 280 plugs, labels, SW3 housing "candidate" (`parts.ts:758-759`), issue #12 | Not caught until the part is needed (N11, N12) |
| Cut wire | Length per piece | No. Lengths are zone estimates, one row per wire (N1, N8) | In the car |
| Label | Label text, cartridge size by OD | Text yes (unique, max 17 characters). Size depends on the unknown wire OD (N3) | At the bench |
| Crimp | Terminal PN, tool, die, strip, seal | No table (N7). Size conflict (N3) | Pull test, if done |
| Populate plugs | Cavity, side, gender, face view | Cavity number yes, not locked. Gender and view no (N4) | At mating, or at power-up |
| Populate RTMRs | Rear-face map | No (N10). Multi-wire cavities (N2) | At the block |
| Assemble module | Steps | Yes, with errors (N5) | By reading |
| Bench test | Continuity sheet | No (N9) | — |
| Fit in car | Routes, grommets, studs | Checklist for lengths only (N13) | In the car |
| Power-up | Safe procedure | No (N9) | By the fuse |

---

## Part 3 — Open issues #6–#15, ranked by build value

| Rank | Issue | Build value | Change to scope or "done when" |
|---|---|---|---|
| 1 | **#12** GT 280 male 15304730-L size | High. 9 crimps in the bulkhead plugs depend on it. Five minutes with the bag. | Do it in the same session as N3 (read every bag and spool). |
| 2 | **#13** terminal and seal fit test | High. It would catch N3, the 1.5 mm² wires into GT 150 at `wa.pin-1`, and seal OD against silicone wire. | Add: OD of the wire in hand (not a catalogue value), the crimper die range as a fit field, and wires per cavity (N2). |
| 3 | **#8** connector face views | High, after N4. A picture of unfixed pin numbers is a risk. | Add: view from the wire side and the mating side, male/female per module, and the RTMR rear faces (N10). |
| 4 | **#6** owned vs to-buy per module | Medium. Prevents a start without parts. | Derive the kit per module from the cut list (terminal PN counts), not only from the free-text parts list. |
| 5 | **#7** Via link | Low as written (navigation). | Replace with N8: one row per segment in each module. |
| 6 | **#14** voltage drop | Medium. A thin long wire is cheap to fix before cutting, costly after. | Run after measured lengths (#3). "Done when" should cover every load, not two scenarios. |
| 7 | **#15** fuse curves | Low for the build. A safety margin; can follow the build. | No change. |
| 8 | **#9** build time estimate | Low. | Keep only the counts (crimps per terminal type per module). They feed #6. |
| 9 | **#11** multi-seed circle route | None. The bench tool is the table. | Defer. |
| 10 | **#10** ring elimination | None. | Defer. |

Issue **#3** (in-car measuring) stays the gate for cutting. Add N1's test to its "done when", and N13's items to its checklist.

---

## Suggested order of work

1. Today, XS: mark the schedule lengths as estimates and show the run-based figure (N1a). Read the bags and spools (#12, N3).
2. Before any order: N2, N3, N4, N11, N12, then #13.
3. Before the first crimp: N5, N7, then the pilot module (N14).
4. Before the first big module: N8, N6, N10 / #8, N9, and the measuring session (#3 + N13).

## Not checked (UNVERIFIED)

- Aptiv convention: which terminal gender goes in the "male" housing 15326915.
- If the IWC-1424B crimps 2.5 mm² well in 14-12 AWG terminals.
- Silicone wire sizes and OD on the shelf.
- Dymo heat-shrink cartridge length (1.5 m from memory) and real label length.
- GT 280 cavity plug part number.
- The real rear grid of the two bussed 15306-2-2-4 blocks.
