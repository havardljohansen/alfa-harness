# Crimp table — alfa-harness bench sheet

> Source research for `src/data/harness/crimp.ts` (#27). Findings F1–F3 and F5 were checked against the Delphi Metri-Pack 280 and Aptiv GT 280 catalogs and fixed in #44 (sealed terminals by catalog range). Values marked UNVERIFIED stay "measure" in the crimp table.

Research date: 2026-12-01. Parts and wire sizes are from `src/data/harness/terminations.ts` (`partFor`, `orderLines`).
Nothing in the repo was changed. mouser.com was not opened.

## Read this first

1. **No source gives data for silicone wire.** All Aptiv crimp heights below are from Delphi/Aptiv crimp sheets for PVC/XLPE automotive cable (FLRY, SAE TXL/GXL types). Silicone wire has finer strands and a thicker, softer insulation. Use the heights as a start value. The pull test decides.
2. **Aptiv numbers are for an applicator press with a given die width.** The IWISS hand tool has a fixed die. You cannot set crimp height on it. You can only measure the result and compare.
3. **Measure the outer diameter (OD) of each silicone wire size first.** Seal choice, and the FASTON insulation-barrel fit, depend on OD. Several FASTON parts need an insulation OD of 2.3 mm or more (see flags).
4. Abbreviations: CCH = conductor (core) crimp height. CCW = conductor crimp width. ICH / ICW = insulation (seal) crimp height / width. Tolerances from the Aptiv sheets: CCH ±0.05, CCW ±0.10, ICH ±0.10, ICW ±0.10 mm.

## Findings that change the parts list (check before you crimp)

| # | Finding | Source |
|---|---|---|
| F1 | **12110843 is listed as an UNSEALED tangless terminal** (0.35–0.50 mm²). The sealed tangless 0.35–0.50 mm² part is **12110846**. `partFor` uses 12110843-L for sealed RTMR cavities. | Delphi Metri-Pack 280 catalog (RS copy) [S3]; Corsa Technic item page [S4] |
| F2 | **15304730 is 0.35–0.50 mm²** (crimp sheet also has a 0.75 mm² thin-wall row). The parts.ts text "14-12 AWG" is wrong. The plan to use it for 0.5 mm² is correct. | Aptiv crimp sheet 15304730 [S5]; GT 280 catalog [S6] |
| F3 | **15304724 is an UNSEALED male, 1.50–3.00 mm².** The sealed male for 1.5–3.0 mm² is **15304732**. | Web search result of GT 280 datasheet and TTI listing [S7]; GT 280 catalog lists 15304732 as the sealed male [S6] |
| F4 | **GT 150 has no validated row above 1.25 mm².** `partFor` gives 15326267 / 15326269 for 1.5 mm². The sheets stop at 1.0 mm² (ISO/SAE) and 1.25 mm² (JIS AVSS). Catalog range is 0.75–1.0 mm². | Aptiv crimp sheets 15326267, 15326269 [S5] |
| F5 | **15304731 with 1.5 mm²:** catalog range is 0.75–1.00 mm². The crimp sheet has one 1.5 mm² row (thin-wall FLRY, OD 2.20 mm, seal 15366066). A silicone 1.5 mm² wire with a larger OD is outside that row. 15304732 (1.5–3.0 mm²) is the catalog part for 1.5 mm². | [S5], [S6] |
| F6 | **62228-1 is 20–16 AWG (0.51–1.31 mm²).** 1.5 mm² is above its range. | te.com product page [S10] |
| F7 | **Insulation-barrel OD ranges (te.com):** 170187-2: 2.3–3.3 mm. 1217084-1: 2.29–3.3 mm. 62228-1: 2.29–3.3 mm. 62274-1: 1.52–2.54 mm. 42238-2: 3.1–4.1 mm. 42806-2: 3.1–4.3 mm. 1217149-1: 2.79–4.06 mm. 170224-2: 3.0–5.0 mm. 62253-2: 3.81–5.08 mm. The repo says silicone 0.5 mm² is about 1.8–2.1 mm OD. That is below the 2.3 mm minimum of 170187-2, 1217084-1 and 62228-1. The insulation wings will then not grip. Measure the wire. | te.com product pages [S10] |

## Pull-off force — which table

| Wire | USCAR-21 Rev 4, Table 4.4.5A (x̄ − 3s) [S1] | TE FASTON specs 114-2036 / 114-2082 / 114-2025, by AWG [S8][S9][S11] |
|---|---|---|
| 0.5 mm² | 75 N | 57.8 N (20 AWG, 0.52 mm²) |
| 0.75 mm² | 90 N | 89.0 N (18 AWG, 0.82 mm²) |
| 1.5 mm² | 150 N | 133.4 N (16 AWG, 1.30 mm²). 222.4 N is the 14 AWG (2.10 mm²) value |
| 2.5 mm² | 210 N | 222.4 N (14 AWG, 2.10 mm²). 311.4 N is the 12 AWG (3.30 mm²) value |

- USCAR-21 is the automotive table. Use it as the bench minimum for all rows.
- The TE table is for a pull at 25.4 mm/min, force held 1 minute.
- Aptiv sheets give a "tear-out force" for each validated cable. It is in the rows below. It is often higher than USCAR-21.
- IEC 60352-2: not sourced. UNVERIFIED. Not used here.

## Tool — what is sourced and what is not

- **IWISS IWC-1424B die positions: UNVERIFIED.** The IWISS and iCrimp pages returned HTTP 429. A search summary of a seller page says five cavities: 150-series seal, about 20–18 AWG wire, 480/630 seal, about 16–14 AWG wire, Weather Pack / 280 seal. No source maps a specific Aptiv or TE part number to a cavity. IWISS states only: AWG 24–14 (0.35–2.0 mm²), Metri-Pack 150/280 and Weather Pack [S12].
- 2.5 mm² is above the tool's stated 2.0 mm² limit. Every 2.5 mm² row below is "outside stated tool range".
- The tools that the manufacturers name are in the rows (Aptiv applicator dies, TE hand tools). The owner does not have them.

## Table A — Aptiv Metri-Pack 280 sealed female (RTMR / relay cavities)

All: open barrel. **Two crimps: conductor wings + seal wings.** Put the cable seal on the wire **before** you strip. Seal sits with its small end toward the terminal; seal wings close on the seal neck.

| Part | Wire | Strip | CCH / CCW | ICH / ICW (on seal) | Seal on the sheet | Tear-out (Aptiv) | USCAR-21 min | Source |
|---|---|---|---|---|---|---|---|---|
| 12110843 (see F1) | 0.5 | UNVERIFIED | UNVERIFIED — no sheet found | — | — | — | 75 N | — |
| 12110846 (sealed, for reference) | 0.5 | **5.00 mm** | 1.20 ±0.03 / 1.90 | 4.85 / 4.35 | 15324983 | 80 N | 75 N | Delphi crimp validation 12110846 [S4] |
| 12110847 | 0.75 | **4.60 mm** | 1.50 / 1.95 | 4.70 / 5.10 | 15324985 (OD 1.70–2.10) | 120 N | 90 N | Delphi crimp validation 12110847, FLRY-B [S4] |
| 12129409 | 1.5 | UNVERIFIED (sheet has no strip length) | 1.80 / 2.55 (FLRY thin wall, OD 2.20). 1.65 / 2.95 (FLR2X, OD 2.40; and thick wall OD 3.03) | 4.60 / 4.70. 4.80–4.90 / 4.50 | 15324982 or 15324984. 15324980 for OD 3.03 | 200 N. 160 N | 150 N | Aptiv Crimp Information Sheet 12129409 [S4] |
| 12110845 | 2.5 | UNVERIFIED | 2.00 / 2.60 (FLRY thin wall, OD 2.80). 1.55 / 3.25 (FLY thick wall, OD 3.45) | 4.90 / 5.25. 5.10 / 5.10 | 15324980. 15324982 | 250 N. 225 N | 210 N | Aptiv Crimp Information Sheet 12110845 [S4] |

- Two CCH/CCW pairs = two different die widths on the sheet. Measure the width your tool makes, then compare with the pair that has the nearest width.
- 12110847 drawing: conductor wings for 0.8–1.0 mm² cable; insulation wings for 1.96–2.64 mm insulation diameter [S4].
- Tool: Aptiv dies named on the sheets. Corsa Technic sells Rennsteig PEW 12 die sets for these, and lists a generic "economy open barrel F crimper" as the low-cost option [S4]. IWISS cavity: UNVERIFIED. 12110845 with 2.5 mm²: outside stated tool range.

## Table B — Aptiv GT 280 (boundary connectors)

All sealed parts: open barrel, **two crimps (conductor + seal), seal on before strip.** Strip length: **UNVERIFIED for all GT 280 parts** (the crimp sheets and the 15304726 drawing give none). The drawing gives a seal-to-wing gap of 0.75 ±0.75 mm and total length 23.1 max with seal [S6].

| Part | Wire | CCH / CCW | ICH / ICW (on seal) | Seal on the sheet | Tear-out (Aptiv) | USCAR-21 min | Source |
|---|---|---|---|---|---|---|---|
| 15304730 male | 0.5 | 1.10 / 1.80 (SAE thin wall OD 1.74, and OD 2.15–2.45). 1.25 / 1.65 (FLRY OD 1.50) | 4.50–4.60 / 4.80–4.90. 4.15 / 4.60 | 15366065 (OD ≤1.85). 15366066 (OD 2.0–2.6) | 80 N | 75 N | Crimp Information Sheet 15304730 [S5] |
| 15304731 male | 0.75 | 1.25 / 2.10 (FLRY OD 1.75). 1.25 / 2.05 (SAE 0.80, OD 2.03–2.78) | 4.60 / 4.60. 4.30–4.40 / 4.90–5.10 | 15366065. 15366066 or 15366067 | 120 N. 90 N | 90 N | Crimp Information Sheet 15304731 [S5] |
| 15304731 male (see F5) | 1.5 | 1.55 / 2.10 (FLRY OD 2.20 only) | 4.70 / 5.00 | 15366066 | 150 N | 150 N | same |
| 15304732 male | 1.5 | 1.60 / 2.60 (FLRY OD 2.20) | 4.45–4.70 / 4.90–5.00 | 15366066 or 15366067 | 200 N | 150 N | Crimp Information Sheet 15304732 [S5] |
| 15304732 male | 2.5 | 1.90 / 2.60 (FLRY OD 2.80). 1.85 / 2.65 (FLY OD 3.45) | 4.70–4.80 / 5.00–5.10. 4.40 / 5.00 | 15366067. 12191235 | 250 N. 210 N | 210 N | same |
| 15304724 male (see F3) | 2.5 | UNVERIFIED — no sheet found | unsealed: wings grip insulation, no seal | — | — | 210 N | — |
| 15304718 female | 0.5 | UNVERIFIED — no sheet found | — | — | — | 75 N | catalog range 0.35–0.50 [S6] |
| 15304719 female | 0.75 (and 1.5 in `partFor`) | UNVERIFIED — no sheet found | — | — | — | 90 N / 150 N | catalog range 0.75–1.00 [S6] |
| 15304720 female | 2.5 | UNVERIFIED — no sheet found | — | — | — | 210 N | catalog range 1.50–3.00 [S6] |

- The male sheets of the same wire band are the nearest reference for the females. They are not a source for them.
- 15304719 for 1.5 mm²: catalog range stops at 1.00 mm². 15304720 (1.5–3.0) is the catalog part for 1.5 mm².
- GT 280 seals (catalog): 15366065 orange, OD 1.20–1.85. 15366066 yellow, OD 1.86–2.25. 15366067 tan, OD 2.50–3.20 [S6]. The catalog text extraction is jumbled for these rows; check against the bag label.
- Catalog note: "Due to rigid tolerances of connector cavities, it is critical to meet all crimp dimensions as specified." A wide or tall seal crimp will not enter the cavity.
- Tool: IWISS cavity UNVERIFIED. 2.5 mm²: outside stated tool range.

## Table C — Aptiv GT 150 (gauge connectors, SW3)

All: open barrel, **two crimps (conductor + seal), seal on before strip.** Strip length: **UNVERIFIED** (not on the sheets).

| Part | Wire | CCH / CCW | ICH / ICW (on seal) | Seal on the sheet | Tear-out (Aptiv) | USCAR-21 min | Source |
|---|---|---|---|---|---|---|---|
| 15326266 female | 0.5 | 1.10 / 1.80 (SAE, OD 1.74 or OD 2.15). 1.25 / 1.65 (FLRY OD 1.50) | 2.90 / 3.00 (OD 1.74). 3.50 / 3.00 (OD 2.15). 3.10 / 3.00 | 15366022 (OD 1.45–1.88). 15305351 (OD 2.00–2.30) | 80 N | 75 N | Crimp Information Sheet 15326266 [S5] |
| 15326267 female | 0.75 | 1.25 / 2.05 | 3.10 / 3.05 (FLRY OD 1.75). 3.20–3.40 / 3.00 (SAE 0.80, OD 2.03). 3.30 / 3.00 (OD 2.33) | 15305351, 15344324, 15366060 | 120 N (FLRY). 90 N (SAE) | 90 N | Crimp Information Sheet 15326267 [S5] |
| 15326268 male | 0.5 | 1.10 / 1.80 (SAE). 1.25 / 1.70 (FLRY OD 1.50) | 3.50 / 3.40. 3.40 / 3.50 | 15366021 (OD ≤1.88). 15366060 (OD 2.00–2.35) | 80 N | 75 N | Crimp Information Sheet 15326268 [S5] |
| 15326269 male | 0.75 | 1.25 / 2.10 (FLRY OD 1.75). 1.25 / 2.05 (SAE 0.80) | 3.55 / 3.55. 3.30–3.60 / 3.50 | 15366021. 15366060 | 120 N. 90 N | 90 N | Crimp Information Sheet 15326269 [S5] |
| 15326267 / 15326269 | 1.5 (see F4) | No row. Highest validated: 1.25 mm² AVSS, CCH 1.40 / CCW 2.10, tear-out 135 N | — | — | — | 150 N | same |

- Tool: Corsa Technic lists a Rennsteig PEW 12 die set for GT 150 and the generic open-barrel F crimper [S4]. IWISS cavity UNVERIFIED.

## Table D — TE FASTON receptacles (open barrel F-crimp, with insulation support)

All: **two crimps: conductor wings + insulation wings.** No seal. Strip after you cut to length.

| Part | Tab | Wire | Strip | Conductor crimp height / width | Insulation crimp width | TE tool named | Pull-off min | Source |
|---|---|---|---|---|---|---|---|---|
| 170187-2 | 6.3 | 0.5 | 5.59 ±0.38 mm (.250 series, 22–18 AWG, 114-2036). | 1.30 ±0.05 / 2.29 | 3.30 | Hand tool 90166-1 | 75 N USCAR. 57.8 N TE | 114-5084 Rev F (strip form 170183-2 = loose 170187-2) [S13]; 114-2036 [S8] |
| 170187-2 | 6.3 | 0.75 | 5.59 ±0.38 mm | 1.42 ±0.05 / 2.29 | 3.30 | 90166-1 | 90 N USCAR. 89 N TE | same |
| 42238-2 (FASTIN-FASTON receptacle, 18–14 AWG) | 6.3 | 1.5 | UNVERIFIED. 114-2025 says "strip length is given in the applicator sheet". 114-2036 gives 5.59 or 6.40 mm for .250 series 18–14 (two barrel lengths). | UNVERIFIED (114-2025 gives none) | UNVERIFIED | Hand tool 189508-1 (18–14 AWG, insulation 2.2–3.1 mm) | 150 N USCAR. 133.4 N (16 AWG) TE | 114-2025 Rev G2 [S11]; drawing 42238 [S10] |
| 170224-2 (15–10 AWG) | 6.3 | 2.5 | **4.5 ±0.5 mm** (rows for 2.0 and 3.0 mm²) | 2.0 mm²: 1.98 ±0.05. 3.0 mm²: 2.23 ±0.05. No 2.5 mm² row. Width 3.81 | 5.59. Insulation crimp height max 5.6 | Mini applicator 722713-2. No hand tool named. | 210 N USCAR. TE sheet: 28 kg (≈275 N) at 2.0 mm², 30 kg (≈294 N) at 3.0 mm² | 114-5023 Rev B [S14] |
| 1217084-1 (22–18 AWG) | 4.8 | 0.5, 0.75 | 4.78 ±0.38 mm (.187 series, 22–18 AWG) | UNVERIFIED ("see applicator logs") | UNVERIFIED | none named | 75 / 90 N USCAR. 57.8 / 89 N TE | 114-2036 Rev F4 [S8] |
| 1217149-1 (18–14 AWG, 0.75–2.5 mm²) | 4.8 | 1.5, 2.5 | UNVERIFIED for this part. 114-2036 gives 5.59 mm for .187 series 18–14 AWG. te.com lists 114-35000, not 114-2036, for this part. | UNVERIFIED | UNVERIFIED | none named | 150 / 210 N USCAR | te.com page [S10]; 114-2036 [S8] |

- **Tool:** 170187-2, 1217084-1 (22–18 AWG): inside the IWISS wire range; cavity UNVERIFIED. 42238-2 at 1.5 mm²: inside range. **170224-2: needs a larger open-barrel die.** Its crimp width is 3.81 mm and its barrel is for 15–10 AWG. The IWISS is rated to 14 AWG / 2.0 mm². 1217149-1 at 2.5 mm²: outside stated tool range.
- 114-5084: measure crimp height 1.0 mm from the end of the barrel.

## Table E — TE FASTON piggybacks (open barrel, with insulation support)

Two crimps (conductor + insulation). Source for all: 114-2082 Rev H2 [S9]. te.com does not say if these parts are the "250 Series Economy" type of that spec; that match is **assumed**. te.com does not list 114-2082 for 42806-2.

| Part | Tab | Wire | Strip | Conductor crimp height range / width (ref) | Insulation crimp width (ref) | Pull-off min |
|---|---|---|---|---|---|---|
| 62274-1 (22–18 AWG) | 6.3 | 0.5 | 5.08 mm | 1.14–1.24 (0.6 mm² / 20 AWG) / 2.29 | 3.05 | 75 N USCAR. 57.8 N TE |
| 62274-1 | 6.3 | 0.75 | 5.08 mm | 1.27–1.37 (0.8 mm² / 18 AWG) / 2.29 | 3.05 | 90 N USCAR. 89 N TE |
| 42806-2 (18–14 AWG) | 6.3 | 1.5 | 5.08 mm | 1.55–1.65 (1.4 mm² / 16 AWG). 1.78–1.88 (2.0 mm² / 14 AWG). Width 2.79 | 4.57 | 150 N USCAR. 133.4 N (16 AWG) TE |
| 62253-2 (14–10 AWG) | 6.3 | 2.5 | 5.08 mm | 1.96–2.06 (2.0 mm² / 14 AWG). 2.26–2.36 (3.3 mm² / 12 AWG). Width 3.30 | 5.59 | 210 N USCAR. 222.4 N (14 AWG) TE |
| 62228-1 (187 commercial straight, 20–16 AWG) | 4.8 | 0.5 | 4.32 mm | 1.19–1.30 (0.6 mm²) / 2.29 | 3.56 | 75 N USCAR. 57.8 N TE |
| 62228-1 | 4.8 | 0.75 | 4.32 mm | 1.30–1.40 (0.8 mm²) / 2.29 | 3.56 | 90 N USCAR. 89 N TE |
| 62228-1 (see F6) | 4.8 | 1.5 | 4.32 mm | 1.50–1.60 is the 1.3 mm² / 16 AWG row. 1.5 mm² is above the part's range. | 3.56 | 150 N USCAR |

- The crimp-height table rows were read from a text extraction of a merged-cell table. Check against page 6–7 of the PDF before you use them as a reject limit.
- TE hand tool for 22–18 AWG piggybacks: 90166-1. For 18–14 AWG: 90165-1. For 14–10 AWG: none named.
- **Tool:** 62274-1, 42806-2, 62228-1: inside the IWISS wire range; cavity UNVERIFIED. **62253-2 (crimp width 3.30 mm, 14–10 AWG barrel): needs a larger open-barrel die.**

## Table F — Closed-barrel rings and butt splices

One crimp on the conductor only. No insulation crimp. **The IWISS IWC-1424B cannot do these. Use an indent (or TE "W"-form) crimper for closed barrels.** 25 mm² lugs: hex crimper with a 25 mm² die.

| Part | Wire | Strip | Crimp data | Tool named by maker | Pull-off min | Source |
|---|---|---|---|---|---|---|
| Panduit P18-xxR (22–18 AWG) | 0.5, 0.75 | UNVERIFIED for P18 | UNVERIFIED | UNVERIFIED | 75 / 90 N USCAR | — |
| Panduit P14-10R / P14-14R (18–14 AWG) | 1.5 | 9/32 in (7.1 mm) | UNVERIFIED | CT-100A, CT-200, CT-600-A, CT-1570, CT-2500 | 150 N USCAR | Steiner Electric listing P14-10R-C / -M (search result, page not opened) [S15] |
| Panduit P10-xxR (14–10 AWG) | 2.5, 6 | 9/32 in (7.1 mm) | UNVERIFIED | CT-100 | 210 N (2.5), 320 N (6) USCAR | panduit.com P10-14R-L (search result, page not opened) [S15] |
| TE SOLISTRAND rings 34109 / 34113 / 2-34114-2, 34123 / 34124 / 34125, 322455 / 33458 / 33459 | 0.5–6 | UNVERIFIED | UNVERIFIED | "Use Type W tooling" (SOLISTRAND W-crimp dies) | USCAR by size | TE instruction sheet 408-2049 Rev P [S16] |
| TE 31818 butt splice (22–16 AWG, 0.26–1.65 mm², closed barrel) | 0.5–1.5 | UNVERIFIED | UNVERIFIED | Type W tooling | USCAR by size | te.com product page [S10]; 408-2049 [S16] |
| Butt splice for 2.5 mm² | 2.5 | UNVERIFIED | UNVERIFIED | no part chosen | 210 N USCAR | — |
| 25 mm² lugs (TE 33469 / 33115 / 33471) | 25 | UNVERIFIED | UNVERIFIED | hex lug crimper, 25 mm² die (repo note; no maker source found) | 600 N USCAR (>10 mm², minimum only) | USCAR-21 [S1] |

- 2.5 mm² in an 18–14 / 16–14 AWG ring (to 2.08 mm²): not sourced as a fit. Open question in `RING_SHORTLIST` stays open.
- TE 114-2157 is the PIDG (pre-insulated) spec, not SOLISTRAND. It was not used.

## Bench procedure — trial crimps and pull test (5 per terminal type, before the first module)

Do this for each terminal part × wire size that the first module uses.

1. Measure the insulation OD of the wire with a caliper. Write it down. Select the seal by OD.
2. Cut 5 pieces, 150 mm or longer.
3. Sealed terminals only: push the seal on the wire now. Small end toward the wire end.
4. Strip to the length in the table. Where it is UNVERIFIED, hold the wire on the terminal: the conductor must fill the conductor wings and show 0 to about 0.5 mm in front. The insulation (or seal neck) must sit in the rear wings. Mark that length on the stripper.
5. Do not twist the strands. Do not nick them. A nicked strand: cut and strip again.
6. Crimp the conductor wings. Then crimp the insulation or seal wings (one stroke if the tool does both).
7. Do the visual check below.
8. Measure CCH with a point micrometer or caliper blade at the middle of the conductor crimp, off the bellmouth. TE: 1.0 mm from the barrel end. Measure CCW across the crimp. Write both down.
9. Compare with the table. A hand tool will not match exactly. Record the difference.
10. Pull test, conductor crimp only: on at least 2 of the 5, open or cut the insulation / seal wings first. USCAR-21 tests the conductor crimp; the insulation grip must not help. (USCAR-21 Rev 4 method detail was not read; this step is standard practice, UNVERIFIED against the text.)
11. Hold the terminal in a vise by the mating end, not by the crimp. Pull the wire straight, in line, slowly (TE: 25 mm per minute). Use a luggage / fish scale or a hung weight. 10 N is about 1.02 kg.
12. Pass: each of the 5 holds more than the table minimum (75 / 90 / 150 / 210 N). Record the force and how it failed. Wire breaks outside the crimp = good. Wire pulls out of the barrel = crimp too loose. Strands cut at the barrel edge = crimp too tight or no rear bellmouth.
13. Sealed terminals: push one crimped sample into a spare housing. It must seat and lock with a click, and the seal must enter the cavity without a fold.
14. If one sample fails: change the cavity or the tool. Do 5 new samples. Do not build with a terminal type that did not pass.
15. Write the result in `PHYSICAL-TODO.md` (date, part, wire, cavity used, CCH/CCW measured, pull force).

## How to tell a good open-barrel crimp by eye

Limits are from TE 114-2036 [S8], 114-2082 [S9], 114-5084 [S13], 114-5023 [S14]. Aptiv limits for bellmouth and brush were not found (UNVERIFIED); use the TE values as a guide.

- **Rear bellmouth (wire side of the conductor crimp): must be there.** A small flare, 0.13–0.64 mm (114-2082); 0.25–0.64 mm for thin wire (114-2036). No rear bellmouth = sharp edge that cuts strands.
- **Front bellmouth:** small or none. Max about 0.5–0.64 mm.
- **Conductor brush (strand ends in front of the conductor crimp):** visible, flush to 0.38 mm (114-2036 / 114-2082). 114-5084 allows 0–2 mm; 114-5023 allows up to 0.7 mm. Strands must not go into the mating area. No strands visible = wire too short in the barrel.
- **Window between the two crimps:** you must see both conductor and insulation there. Only insulation = strip too short (insulation under the conductor crimp). Only conductor = strip too long.
- **Insulation crimp position:** wings close on insulation only, and grip it firmly. They must not cut through it. No strands under the insulation wings. Sealed terminals: wings close on the seal neck, seal not cut, seal not pushed forward into the window.
- **Barrel seam:** closed, B-shape, both wing tips rolled down into the strands. No strand outside the seam. Wing tips must not touch the barrel floor.
- **No flash** at the bottom edges more than about 0.13 mm.
- **Straightness:** terminal not bent up or down more than 3–5 degrees, not twisted more than 5 degrees, not rolled more than 10 degrees. A banana-shaped sealed terminal will not go into its cavity.
- **Mating end:** no damage, box or rolls not squeezed.
- **Cut-off tab** (if the terminal came from a strip): 0.5 mm max.

## Sources

- [S1] SAE/USCAR-21 Rev 4, change letter #3 (2021-12-07, updated 2024-01-05), Table 4.4.5A/B pull-out force: https://uscar.org/wp-content/uploads/wpfd/preview_files/Rev21-4-3(51ff210a6efc641a4a5722c7b311deac).pdf — PDF read.
- [S3] Delphi Metri-Pack 280 catalog section (RS copy): https://docs.rs-online.com/f570/A700000006694115.pdf — PDF read.
- [S4] Corsa Technic, Metri-Pack 280 tangless sealed socket (item 1478): https://www.corsa-technic.com/item.php?item_id=1478 — PDFs read: `item_docs/12110846-CS.pdf`, `12110847-CS.pdf`, `12129409-CS.pdf`, `12110845-CS.pdf`, drawing `12110847.pdf`.
- [S5] Corsa Technic, Aptiv Crimp Information Sheets — PDFs read: https://www.corsa-technic.com/item_docs/15304730-CS.pdf , `15304731-CS.pdf`, `15304732-CS.pdf`, `15326266-CS.pdf`, `15326267-CS.pdf`, `15326268-CS.pdf`, `15326269-CS.pdf`. No sheet exists there for 15304718 / 19 / 20 / 24 or 12110843 (URL returns HTML).
- [S6] Delphi GT 280 catalog: https://www.corsa-technic.com/item_docs/GT280-CAT.pdf ; drawing 15304726: https://www.corsa-technic.com/item_dwg/15304726_16.pdf — both read.
- [S7] 15304724: web search summary of https://cdn.shopify.com/s/files/1/1381/0993/files/GT280.pdf and a TTI listing. Pages not opened.
- [S8] TE 114-2036 Rev F4 (2025-11-06), FASTON Straight Receptacles with F-Crimp: https://www.te.com/commerce/DocumentDelivery/DDEController?Action=srchrtrv&DocNm=114-2036&DocType=SS&DocLang=EN — PDF read.
- [S9] TE 114-2082 Rev H2 (2023-10-06), FASTON Piggyback Receptacles: same URL form, DocNm=114-2082 — PDF read.
- [S10] te.com product pages (read through a fetch summary): product-170187-2, -42238-2, -170224-2, -1217084-1, -1217149-1, -62274-1, -42806-2, -62253-2, -62228-1, -31818 (`https://www.te.com/usa-en/product-<PN>.html`). Customer drawing 42238 read.
- [S11] TE 114-2025 Rev G2 (2021-06-04), FASTIN-FASTON Housings and Contacts — PDF read.
- [S12] IWISS IWC-1424B: https://www.iwiss.com/products/weather-pack-terminal-crimping-tool-wire-crimper-for-14-22awg — search summary only; page returned HTTP 429.
- [S13] TE 114-5084 Rev F (2016-10-17), Crimping of FASTON Receptacles (TE Japan) — PDF read.
- [S14] AMP Japan 114-5023 Rev B, Crimping of .250 Series FASTON Receptacle (170224-1/-2) — scanned PDF read by eye.
- [S15] Panduit strip length: search summaries of steinerelectric.com (P14-10R-C, P14-10R-M) and panduit.com (P10-14R-L). Pages not opened.
- [S16] TE 408-2049 Rev P (2024-01-25), SOLISTRAND terminals and splices instruction sheet — PDF read (no strip length or crimp data for small sizes in the part read).
