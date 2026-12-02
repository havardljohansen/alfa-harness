import type { PartItem, BomGap } from "./types";

// ---------------------------------------------------------------------------
// Parts already owned — transcribed from the two Mouser orders in /reference.
//   Order 1: Invoice 77657766 (05-FEB-2024, USD)
//   Order 2: Invoice 87705868 (03-DEC-2025, NOK)
// Everything unifies on the Aptiv/Delphi Metri-Pack 280 terminal system, which
// is also what the three Bussmann RTMRs accept at the rear.
// ---------------------------------------------------------------------------
export const ownedParts: PartItem[] = [
  // --- Power distribution -----------------------------------------------------
  {
    mfgPn: "PDM31002ZXM",
    mouserPn: "576-PDM31002ZXM",
    desc: "Littelfuse HWB18 hard-wired PDM — 9 circuit, 100 A, IP67/69K. MINI fuses + 4-pin SPST / 5-pin SPDT relays, Metri-Pack 280 rear terminals.",
    category: "distribution",
    qtyOwned: 1,
    unitPrice: 27.14,
    currency: "USD",
    order: "77657766",
    role: "REMOVED FROM THE DESIGN 2026-07-27 — replaced by the owned non-bussed Bussmann RTMR 15305-4-0-4 (rtmr-front), which does the same headlight job with more relay/fuse headroom (fog + future rad-fan). Keep on the shelf as a spare / for another project. Was: engine-bay headlight power centre holding the low/high-beam relays + four beam fuses.",
  },
  {
    mfgPn: "15305-4-0-4",
    mouserPn: "504-15305-4-0-4",
    desc: "Bussmann/Eaton RTMR mini fuse/relay panel — NON-BUSSED, no input studs. IP66, MINI fuses + ISO-280 relays, Metri-Pack 280 rear terminals, 30 A/terminal.",
    category: "distribution",
    qtyOwned: 1,
    unitPrice: 29.81,
    currency: "USD",
    order: "77657766",
    role: "NOW IN USE as rtmr-front — the front-clip power centre. 2026-07-27 it REPLACED the Littelfuse HWB18 PDM: being non-bussed (independent per-relay commons) it's electrically a bigger PDM, so it preserves the PDM's asymmetric beam gating (rly-low ign-gated via f-ign-6, rly-high constant) with NO extra gating relay, and adds headroom for the front fog relay + a future radiator fan (design review H3). IP66 handles the LH-fender mount (when populated with cover + sealed terminals + cavity plugs). VERIFIED via the Bussmann sourcing check (2026-07-27): 10 fuse ways + up to 5 MICRO-280 relays (30 A/cavity, 35 A relay); do NOT substitute mini-280 relays — they'd cap this block at 3. 5 fuses + 3 relays in use, leaving real headroom. #10-32 English mounting inserts (vs metric M5 on the two 15306-2-2-4 blocks). Was previously logged as surplus; the PDM→RTMR swap put it to work.",
  },
  {
    mfgPn: "15306-2-2-4",
    mouserPn: "504-15306-2-2-4",
    desc: "Bussmann/Eaton RTMR fuse/relay panel — BUSSED (common input stud). IP66, MINI fuses + ISO-280 relays, Metri-Pack 280 rear terminals.",
    category: "distribution",
    qtyOwned: 2,
    unitPrice: 487.43, // NOK incl. VAT (per Order 2, qty 2 = 974.86)
    currency: "NOK",
    order: "87705868",
    role: "Two bussed centres — one CONSTANT (battery) bus, one IGNITION-switched bus (fed by the main ignition relay).",
  },

  // --- Relays -----------------------------------------------------------------
  {
    mfgPn: "301-1C-S-R1-12VDC",
    mouserPn: "893-301-1C-S-R1-12VD",
    desc: "Song Chuan ISO-280 micro relay — SPDT (1 Form C), 12 Vdc, 35 A.",
    category: "relay",
    qtyOwned: 7, // 5 from 77657766 + 1 from 280336112 + 1 from 280539672
    unitPrice: 6.79,
    currency: "USD",
    order: "77657766 + 280336112 + 280539672",
    role: "Change-over relays — 6 in use, ZERO spare: rly-turnL, rly-turnR, rly-wlow, rly-whigh, rly-starter, rly-fa (fan-adapter sub-build). Audit 2026-06-02: owned = used; consider ordering +1 spare next time.",
  },
  {
    mfgPn: "301-1A-C-R1-U03-12VDC",
    mouserPn: "893-3011ACR1U0312VDC",
    desc: "Song Chuan ISO-280 micro relay — SPST (1 Form A), 12 Vdc, 35 A.",
    category: "relay",
    qtyOwned: 8, // 6 from 87705868 + 1 from 280336112 + 1 from 280539672
    unitPrice: 38.98, // NOK incl. VAT
    currency: "NOK",
    order: "87705868 + 280336112 + 280539672",
    role: "On/off load relays — 9 assigned, 7 owned → BUY 2 (rly-low-gate + rly-brake, audit 2026-11-30, see bomGaps relays-audit-2026-11-30). Owned: rly-low, rly-high, rly-horn, rly-fan, rly-ignmain, rly-washer (washer-adapter sub-build), rly-fog (front fog). 2026-07-27 net-neutral swap: rly-fog was added with the PDM→RTMR change AND the redundant rly-fuel was deleted the same day, so the fog relay reuses the freed SPST — no extra purchase.",
  },

  // --- Inter-harness connectors (Metri-Pack 280 GT, sealed) -------------------
  {
    mfgPn: "15326915",
    mouserPn: "829-15326915",
    desc: "Aptiv/Delphi 12-way MALE GT 280 sealed connector.",
    category: "connector-housing",
    qtyOwned: 4, // 3 + 1 from 280539672
    unitPrice: 3.01,
    currency: "USD",
    order: "77657766 + 280539672",
    role: "Male half of the three big bulkhead plugs (dash↔engine, etc.).",
  },
  {
    mfgPn: "15326910",
    mouserPn: "829-15326910",
    desc: "Aptiv/Delphi 12-way FEMALE GT 280 sealed connector.",
    category: "connector-housing",
    qtyOwned: 4, // 3 + 1 from 280539672
    unitPrice: 3.37,
    currency: "USD",
    order: "77657766 + 280539672",
    role: "Female half of the three big bulkhead plugs.",
  },
  {
    mfgPn: "15436200",
    mouserPn: "829-15436200",
    desc: "Aptiv/Delphi 12-way GT 280 secondary lock / TPA (grey).",
    category: "lock",
    qtyOwned: 8, // 6 shipped on 77657766 + 2 BACKORDERED (not shipped on 280336112; 280539672 shows 2 backordered, "In Stock", 2026-12-02). Counted so they are not bought twice — check they arrive.
    unitPrice: 0.832,
    currency: "USD",
    order: "77657766 + 280336112",
    role: "TPA for the 6 × 12-way GT 280 halves (bh2 + bh4 + em1 ×2 sides each), + 2 spares.",
  },
  {
    mfgPn: "15436198",
    mouserPn: "829-15436198",
    desc: "Aptiv/Delphi 6-way GT 280 secondary lock / TPA (grey).",
    category: "lock",
    qtyOwned: 2, // BACKORDERED on order 280336112 (receipt 90598595: shipped 0, pending 2, not billed) — check they arrive.
    unitPrice: 8.08,
    currency: "NOK",
    order: "280336112",
    role: "TPA for the 2 × 6-way GT 280 gauge connectors (speedo + tach).",
  },
  {
    mfgPn: "15430900",
    mouserPn: "829-15430900",
    desc: "Aptiv/Delphi 10-way GT 280 secondary lock / TPA (grey).",
    category: "lock",
    qtyOwned: 2,
    unitPrice: 6.38,
    currency: "NOK",
    order: "280336112",
    role: "TPA for the 2 × 10-way GT 280 halves on bh1 (dash power).",
  },

  // --- 6/8/10-way GT 280 connector housings (order 280336112) ----------------
  {
    mfgPn: "15326640",
    mouserPn: "829-15326640",
    desc: "Aptiv/Delphi 6-way MALE GT 280 sealed connector.",
    category: "connector-housing",
    qtyOwned: 2,
    unitPrice: 37.83,
    currency: "NOK",
    order: "280336112",
    role: "Male half × 2 — speedo + tach gauge plugs (one cavity blanked each).",
  },
  {
    mfgPn: "13521467",
    mouserPn: "829-13521467",
    desc: "Aptiv/Delphi 6-way FEMALE GT 280 sealed connector.",
    category: "connector-housing",
    qtyOwned: 2,
    unitPrice: 38.06,
    currency: "NOK",
    order: "280336112",
    role: "Female half × 2 — speedo + tach gauge plugs.",
  },
  {
    mfgPn: "15326655",
    mouserPn: "829-15326655",
    desc: "Aptiv/Delphi 8-way MALE GT 280 sealed connector.",
    category: "connector-housing",
    qtyOwned: 1,
    unitPrice: 26.78,
    currency: "NOK",
    order: "280336112",
    role: "Male half × 1 — bh3 (rear/boot bulkhead).",
  },
  {
    mfgPn: "15326654",
    mouserPn: "829-15326654",
    desc: "Aptiv/Delphi 8-way FEMALE GT 280 sealed connector.",
    category: "connector-housing",
    qtyOwned: 1,
    unitPrice: 38.95,
    currency: "NOK",
    order: "280336112",
    role: "Female half × 1 — bh3 (rear/boot bulkhead).",
  },
  {
    mfgPn: "15326661",
    mouserPn: "829-15326661",
    desc: "Aptiv/Delphi 10-way MALE GT 280 sealed connector.",
    category: "connector-housing",
    qtyOwned: 2,
    unitPrice: 29.46,
    currency: "NOK",
    order: "280336112",
    role: "Male half × 2 — bh1 dash power (split into two 10-way plugs).",
  },
  {
    mfgPn: "15326660",
    mouserPn: "829-15326660",
    desc: "Aptiv/Delphi 10-way FEMALE GT 280 sealed connector.",
    category: "connector-housing",
    qtyOwned: 2,
    unitPrice: 31.36,
    currency: "NOK",
    order: "280336112",
    role: "Female half × 2 — bh1 dash power.",
  },

  // --- Metri-Pack 280 terminals ----------------------------------------------
  {
    mfgPn: "12110847-L",
    mouserPn: "829-12110847",
    desc: "Aptiv/Delphi Metri-Pack 280 FEMALE terminal, tin.",
    category: "terminal",
    qtyOwned: 50,
    unitPrice: 0.382,
    currency: "USD",
    order: "77657766",
    role: "Metri-Pack 280 female crimp — RTMR rear cavities (all three) + device ends. NOT for the GT 280 bulkhead plugs (those need GT 280 female sockets — see gaps).",
  },
  {
    mfgPn: "12110845-L",
    mouserPn: "829-12110845",
    desc: "Aptiv/Delphi Metri-Pack 280 FEMALE terminal, tin (alt. wire range).",
    category: "terminal",
    qtyOwned: 25,
    unitPrice: 0.461,
    currency: "USD",
    order: "77657766",
    role: "Female crimp terminals (heavier wire range).",
  },
  {
    mfgPn: "12110843-L",
    mouserPn: "829-12110843-L",
    desc: "Aptiv/Delphi Metri-Pack 280 FEMALE terminal, tin.",
    category: "terminal",
    qtyOwned: 50,
    unitPrice: 0.364,
    currency: "USD",
    order: "77657766",
    role: "UNSEALED tangless 0.35–0.50 mm² (Delphi MP 280 catalog, read 2026-12-01) — NOT for the sealed RTMR cavities; the model uses sealed 12110846 there. Keep for any unsealed use or return. Female crimp terminals.",
  },
  {
    mfgPn: "15304724-L",
    mouserPn: "829-15304724",
    desc: "Aptiv/Delphi GT 280 MALE terminal, tin (for the GT 280 bulkhead plug MALE halves).",
    category: "terminal",
    qtyOwned: 25,
    unitPrice: 0.348,
    currency: "USD",
    order: "77657766",
    role: "UNSEALED GT 280 male 1.5–3.0 mm² (not in the catalog's sealed list, 2026-12-01) — NOT for the sealed GT 280 plugs; the model uses sealed 15304732. GT 280 male crimp — for the GT 280 bulkhead plug MALE halves (≈41 male needed; you own ~75).",
  },
  {
    mfgPn: "15304731-L",
    mouserPn: "829-15304731",
    desc: "Aptiv/Delphi GT 280 MALE terminal, tin (for the GT 280 bulkhead plug MALE halves).",
    category: "terminal",
    qtyOwned: 25,
    unitPrice: 0.386,
    currency: "USD",
    order: "77657766",
    role: "GT 280 male crimp — for the GT 280 bulkhead plug MALE halves (≈41 male needed; you own ~75).",
  },
  {
    mfgPn: "15304730-L",
    mouserPn: "829-15304730",
    desc: "Aptiv/Delphi GT 280 MALE sealed terminal, tin, 0.35–0.50 mm² / 22-20 AWG (Aptiv GT 280 catalog, 2026-12-01 — the old '14-12 AWG' text was wrong, #12).",
    category: "terminal",
    qtyOwned: 50, // 25 from order 77657766 + 25 from order 280336112
    unitPrice: 0.389,
    currency: "USD",
    order: "77657766 + 280336112",
    role: "GT 280 male crimp — for the GT 280 bulkhead plug MALE halves (heavy gauge tier).",
  },
  // --- GT 280 FEMALE terminals (order 280336112) — was the audit gap ---------
  {
    mfgPn: "15304718-L",
    mouserPn: "829-15304718",
    desc: "Aptiv/Delphi GT 280 FEMALE terminal, tin (22-20 AWG, cable rng 1.85-1.20 mm).",
    category: "terminal",
    qtyOwned: 60,
    unitPrice: 1.16,
    currency: "NOK",
    order: "280336112",
    role: "GT 280 female crimp — bulkhead-plug female halves at the signal gauge tier (22-20 AWG).",
  },
  {
    mfgPn: "15304719-L",
    mouserPn: "829-15304719",
    desc: "Aptiv/Delphi GT 280 FEMALE terminal, tin (18-16 AWG, cable rng 2.25-1.70 mm).",
    category: "terminal",
    qtyOwned: 25,
    unitPrice: 1.22,
    currency: "NOK",
    order: "280336112",
    role: "GT 280 female crimp — bulkhead-plug female halves at the medium gauge tier (18-16 AWG).",
  },
  {
    mfgPn: "15304720-L",
    mouserPn: "829-15304720",
    desc: "Aptiv/Delphi GT 280 FEMALE terminal, tin (14-12 AWG, cable rng 3.20-2.20 mm).",
    category: "terminal",
    qtyOwned: 35, // 10 from 280336112 + 25 from 280539672
    unitPrice: 2.05,
    currency: "NOK",
    order: "280336112 + 280539672",
    role: "GT 280 female crimp — bulkhead-plug female halves at the heavy gauge tier (14-12 AWG).",
  },
  // --- MP 280 FEMALE 16-14 AWG (order 280336112) — fills the existing MP 280 gap
  {
    mfgPn: "12129409-L",
    mouserPn: "829-12129409",
    desc: "Aptiv/Delphi Metri-Pack 280 FEMALE sealed terminal, tin (16-14 AWG, cable rng 3.05-2.48 mm).",
    category: "terminal",
    qtyOwned: 25,
    unitPrice: 2.40,
    currency: "NOK",
    order: "280336112",
    role: "MP 280 female crimp at the 1.5 mm² (16-14 AWG) tier — block rears + device ends. The owned MP280 female set (12110843/45/847) skipped this gauge.",
  },
  // --- GT 280 cable seals (order 280336112) — was the audit gap --------------
  {
    mfgPn: "15366065",
    mouserPn: "829-15366065",
    desc: "Aptiv/Delphi GT 280 single-wire cable seal — ORANGE (22-20 AWG).",
    category: "seal",
    qtyOwned: 125,
    unitPrice: 0.212,
    currency: "NOK",
    order: "280336112",
    role: "GT 280 cable seal at the signal gauge tier — one per terminated cavity (both halves of every wire).",
  },
  {
    mfgPn: "15366066",
    mouserPn: "829-15366066",
    desc: "Aptiv/Delphi GT 280 single-wire cable seal — YELLOW (18-16 AWG).",
    category: "seal",
    qtyOwned: 50,
    unitPrice: 0.246,
    currency: "NOK",
    order: "280336112",
    role: "GT 280 cable seal at the medium gauge tier.",
  },
  {
    mfgPn: "15366067",
    mouserPn: "829-15366067",
    desc: "Aptiv/Delphi GT 280 single-wire cable seal — TAN (14-12 AWG).",
    category: "seal",
    qtyOwned: 50, // 25 from 280336112 + 25 from 280539672
    unitPrice: 0.246,
    currency: "NOK",
    order: "280336112 + 280539672",
    role: "GT 280 cable seal at the heavy gauge tier.",
  },

  // --- Single-wire seals ------------------------------------------------------
  {
    mfgPn: "15324982",
    mouserPn: "829-15324982",
    desc: "Aptiv/Delphi single-wire seal (cable seal).",
    category: "seal",
    qtyOwned: 100,
    unitPrice: 0.058,
    currency: "USD",
    order: "77657766",
    role: "Metri-Pack 280 single-wire seal — for the MP280 side (block rears / device ends). The GT 280 bulkhead plugs need GT 280 seals (15366065/66/67) — see gaps.",
  },
  {
    mfgPn: "15324981",
    mouserPn: "829-15324981",
    desc: "Aptiv/Delphi single-wire seal (cable seal).",
    category: "seal",
    qtyOwned: 50,
    unitPrice: 0.06,
    currency: "USD",
    order: "77657766",
    role: "Per-wire seal (alt. wire range).",
  },
  {
    mfgPn: "15324985",
    mouserPn: "829-15324985",
    desc: "Aptiv/Delphi Metri-Pack 280 single-wire cable seal — PURPLE, 1.60–2.15 mm OD (Waytek, Mouser and Octopart agree, 2026-12-01; two distributors call it a tan Weather-Pack seal — the colour of the owned bag settles it). Covers the 1.70–2.03 mm gap between 15324983 and 15324982.",
    category: "seal",
    qtyOwned: 100,
    unitPrice: 0.125,
    currency: "USD",
    order: "77657766",
    role: "Per-wire seal.",
  },

  // --- Device-end spade terminals --------------------------------------------
  {
    mfgPn: "1217084-1",
    mouserPn: "571-1217084-1",
    desc: "TE/AMP 187-series (4.8 mm) faston receptacle.",
    category: "spade",
    qtyOwned: 15,
    unitPrice: 0.229,
    currency: "USD",
    order: "77657766",
    role: "Small spade terminations — gauges, senders, small switches.",
  },
  {
    mfgPn: "170187-2",
    mouserPn: "571-170187-2",
    desc: "TE/AMP 250-series (6.3 mm) faston receptacle.",
    category: "spade",
    qtyOwned: 50,
    unitPrice: 0.349,
    currency: "USD",
    order: "77657766",
    role: "Standard spade terminations — lamps, switches, horns, relays' device side. Includes the Lucas 31788 cluster switches (6.3 mm tags; 0.75 mm²/18 AWG sits at the top of this terminal's 22–18 AWG range).",
  },

  // --- Diodes (order 280336112) ----------------------------------------------
  {
    mfgPn: "1N4007G",
    mouserPn: "863-1N4007G",
    desc: "ON Semi 1N4007G rectifier diode (1000 V / 1 A, DO-41).",
    category: "component",
    qtyOwned: 10,
    unitPrice: 1.23,
    currency: "NOK",
    order: "280336112",
    role: "Signal-OR isolation diodes: hazard→turn (d-haz-L/R), turn tell-tale (d-tell-L/R), turn-stalk feed block (d-turn-feed) and foot-pump wiper trigger block (d-foot-wiper), both added by the 2026-11-30 audit — 6 in use + spares. (The fan-gate diode-OR d-fan-hi-or/d-fan-lo-or was removed 2026-07-27 (F1) as redundant — those 2 are now spare.)",
  },
  {
    mfgPn: "1N5822",
    mouserPn: "637-1N5822",
    desc: "Schottky rectifier diode (40 V / 3 A, DO-201).",
    category: "component",
    qtyOwned: 5,
    unitPrice: 4.42,
    currency: "NOK",
    order: "280336112",
    role: "Park-override OR-isolation Schottky on the ign-feed legs of the front/rear parking lights (d-park-ign-iso + d-park-ign-iso-rear) — 2 in use + 3 spares. (The 2 instrument diode-OR Schottkys d-instr-or-dim/-brt were removed 2026-07-27 (F1) as redundant — freed back to spare, so all 3 non-park units are spare now.)",
  },
  // --- Order 280539672 (placed 11 Jun 2026, shipped 15 Jun, invoice 90834370; backorder status read 2026-12-02 from 280539672.pdf) ---
  {
    mfgPn: "00940462Z",
    mouserPn: "576-00940462Z",
    desc: "Littelfuse MINI blade fuse kit (40 pcs, 5 each of 3/5/7.5/10/15/20/25/30 A).",
    category: "fuse",
    qtyOwned: 1,
    currency: "NOK",
    order: "280539672",
    role: "Fuse stock: 5 of each rating. mouserOrder() takes it off the per-rating MINI fuse buy.",
  },
  {
    mfgPn: "0498040.H",
    mouserPn: "576-0498040.H",
    desc: "Littelfuse MIDI fuse 40 A, 32 V.",
    category: "fuse",
    qtyOwned: 1,
    currency: "NOK",
    order: "280539672",
    role: "f-front-main (battery → front RTMR, 40 A MIDI).",
  },
  {
    mfgPn: "0498070.H",
    mouserPn: "576-0498070.H",
    desc: "Littelfuse MIDI fuse 70 A, 32 V.",
    category: "fuse",
    qtyOwned: 1,
    currency: "NOK",
    order: "280539672",
    role: "Bought for f-bat-main when it was 70 A; the model is 80 A MEGA since M6. Spare, or use it if f-bat-main goes back to 70 A.",
  },
  {
    mfgPn: "04981038HXFC",
    mouserPn: "576-04981038HXFC",
    desc: "Littelfuse MIDI bolt-down fuse holder, 58 V.",
    category: "fuse",
    qtyOwned: 2, // 2 BACKORDERED (In Stock, 2026-12-02)
    currency: "NOK",
    order: "280539672",
    role: "Holder for the MIDI main fuses at the battery.",
  },
  {
    mfgPn: "0FHM0001ZXJ",
    mouserPn: "576-0FHM0001ZXJ",
    desc: "Littelfuse MINI inline fuse holder, black wire.",
    category: "fuse",
    qtyOwned: 1,
    currency: "NOK",
    order: "280539672",
    role: "Inline MINI fuse holder (spare / accessory feed).",
  },
  {
    mfgPn: "12065170",
    mouserPn: "829-12065170",
    desc: "Aptiv Metri-Pack 280 1-way female connector, black, sealed.",
    category: "connector-housing",
    qtyOwned: 1,
    currency: "NOK",
    order: "280539672",
    role: "Bought on order 280539672.",
  },
  {
    mfgPn: "12065171",
    mouserPn: "829-12065171",
    desc: "Aptiv Metri-Pack 280 1-way male connector, black, sealed.",
    category: "connector-housing",
    qtyOwned: 1,
    currency: "NOK",
    order: "280539672",
    role: "Bought on order 280539672.",
  },
  {
    mfgPn: "13510085",
    mouserPn: "829-13510085",
    desc: "Aptiv 2-way GT 150 sealed FEMALE housing (MULTI).",
    category: "connector-housing",
    qtyOwned: 3,
    currency: "NOK",
    order: "280539672",
    role: "2-way GT 150 service breaks.",
  },
  {
    mfgPn: "13510099",
    mouserPn: "829-13510099",
    desc: "Aptiv 2-way GT 150 sealed MALE housing (black).",
    category: "connector-housing",
    qtyOwned: 3,
    currency: "NOK",
    order: "280539672",
    role: "2-way GT 150 service breaks.",
  },
  {
    mfgPn: "13511131",
    mouserPn: "829-13511131",
    desc: "Aptiv 3-way GT 150 sealed FEMALE housing (MULTI).",
    category: "connector-housing",
    qtyOwned: 1,
    currency: "NOK",
    order: "280539672",
    role: "Bought on order 280539672.",
  },
  {
    mfgPn: "13519049",
    mouserPn: "829-13519049",
    desc: "Aptiv 3-way GT 150 sealed MALE housing (MULTI).",
    category: "connector-housing",
    qtyOwned: 1,
    currency: "NOK",
    order: "280539672",
    role: "Bought on order 280539672.",
  },
  {
    mfgPn: "13519051",
    mouserPn: "829-13519051",
    desc: "Aptiv 5-way GT 150 sealed FEMALE housing (MULTI).",
    category: "connector-housing",
    qtyOwned: 1,
    currency: "NOK",
    order: "280539672",
    role: "Bought on order 280539672.",
  },
  {
    mfgPn: "13519053",
    mouserPn: "829-13519053",
    desc: "Aptiv 5-way GT 150 sealed MALE housing (MULTI).",
    category: "connector-housing",
    qtyOwned: 1,
    currency: "NOK",
    order: "280539672",
    role: "Bought on order 280539672.",
  },
  {
    mfgPn: "13521459",
    mouserPn: "829-13521459",
    desc: "Aptiv 4-way GT 280 sealed FEMALE housing (MULTI).",
    category: "connector-housing",
    qtyOwned: 1, // 1 BACKORDERED (In Stock, 2026-12-02)
    currency: "NOK",
    order: "280539672",
    role: "fc fan-adapter boundary, female half.",
  },
  {
    mfgPn: "15326633",
    mouserPn: "829-15326633",
    desc: "Aptiv 4-way GT 280 sealed MALE housing (black).",
    category: "connector-housing",
    qtyOwned: 1,
    currency: "NOK",
    order: "280539672",
    role: "fc fan-adapter boundary, male half.",
  },
  {
    mfgPn: "15326677",
    mouserPn: "829-15326677",
    desc: "Aptiv 2-way GT 280 sealed FEMALE housing (black).",
    category: "connector-housing",
    qtyOwned: 1,
    currency: "NOK",
    order: "280539672",
    role: "sb-fuel service break, female half (a valid mate of 15326678).",
  },
  {
    mfgPn: "15326678",
    mouserPn: "829-15326678",
    desc: "Aptiv 2-way GT 280 sealed MALE housing (black).",
    category: "connector-housing",
    qtyOwned: 1,
    currency: "NOK",
    order: "280539672",
    role: "sb-fuel service break, male half.",
  },
  {
    mfgPn: "15326835",
    mouserPn: "829-15326835",
    desc: "Aptiv 8-way GT 150 sealed FEMALE housing.",
    category: "connector-housing",
    qtyOwned: 3,
    currency: "NOK",
    order: "280539672",
    role: "Gauge plugs: tach, speedo, fuel.",
  },
  {
    mfgPn: "15326840",
    mouserPn: "829-15326840",
    desc: "Aptiv 8-way GT 150 sealed MALE housing.",
    category: "connector-housing",
    qtyOwned: 3,
    currency: "NOK",
    order: "280539672",
    role: "Gauge plugs: tach, speedo, fuel.",
  },
  {
    mfgPn: "15326842",
    mouserPn: "829-15326842",
    desc: "Aptiv 10-way GT 150 sealed FEMALE housing (black).",
    category: "connector-housing",
    qtyOwned: 2,
    currency: "NOK",
    order: "280539672",
    role: "sw3 switch cluster + 1 spare.",
  },
  {
    mfgPn: "15326847",
    mouserPn: "829-15326847",
    desc: "Aptiv 10-way GT 150 sealed MALE housing (black).",
    category: "connector-housing",
    qtyOwned: 2,
    currency: "NOK",
    order: "280539672",
    role: "sw3 switch cluster + 1 spare.",
  },
  {
    mfgPn: "15326856",
    mouserPn: "829-15326856",
    desc: "Aptiv 14-way GT 150 sealed FEMALE housing (black).",
    category: "connector-housing",
    qtyOwned: 2, // 2 BACKORDERED (In Stock, 2026-12-02)
    currency: "NOK",
    order: "280539672",
    role: "BH2 firewall signal plugs (2×).",
  },
  {
    mfgPn: "15326861",
    mouserPn: "829-15326861",
    desc: "Aptiv 14-way GT 150 sealed MALE housing (black).",
    category: "connector-housing",
    qtyOwned: 2,
    currency: "NOK",
    order: "280539672",
    role: "BH2 firewall signal plugs (2×).",
  },
  {
    mfgPn: "15397577",
    mouserPn: "829-15397577",
    desc: "Aptiv 6-way GT 150 sealed FEMALE housing (black).",
    category: "connector-housing",
    qtyOwned: 2,
    currency: "NOK",
    order: "280539672",
    role: "Coolant gauge plug + 1 spare.",
  },
  {
    mfgPn: "15397579",
    mouserPn: "829-15397579",
    desc: "Aptiv 6-way GT 150 sealed MALE housing (black).",
    category: "connector-housing",
    qtyOwned: 2,
    currency: "NOK",
    order: "280539672",
    role: "Coolant gauge plug + 1 spare.",
  },
  {
    mfgPn: "15487755",
    mouserPn: "829-15487755",
    desc: "Aptiv 4-way GT 150 sealed MALE housing (MULTI).",
    category: "connector-housing",
    qtyOwned: 2, // 2 BACKORDERED (In Stock, 2026-12-02)
    currency: "NOK",
    order: "280539672",
    role: "AFR gauge plug + wa washer adapter.",
  },
  {
    mfgPn: "15487756",
    mouserPn: "829-15487756",
    desc: "Aptiv 4-way GT 150 sealed FEMALE housing (MULTI).",
    category: "connector-housing",
    qtyOwned: 2, // 2 BACKORDERED (Mouser date 05-Jan-27, production in progress)
    currency: "NOK",
    order: "280539672",
    role: "AFR gauge plug + wa washer adapter.",
  },
  {
    mfgPn: "15317363",
    mouserPn: "829-15317363",
    desc: "Aptiv GT 150 6-way TPA (grey).",
    category: "lock",
    qtyOwned: 2,
    currency: "NOK",
    order: "280539672",
    role: "Coolant gauge plug.",
  },
  {
    mfgPn: "15355128",
    mouserPn: "829-15355128",
    desc: "Aptiv GT 2-way TPA (light grey).",
    category: "lock",
    qtyOwned: 8,
    currency: "NOK",
    order: "280539672",
    role: "2-way GT 150 / GT 280 service breaks.",
  },
  {
    mfgPn: "15418288",
    mouserPn: "829-15418288",
    desc: "Aptiv GT 150 10-way TPA (purple).",
    category: "lock",
    qtyOwned: 2,
    currency: "NOK",
    order: "280539672",
    role: "sw3.",
  },
  {
    mfgPn: "15418415",
    mouserPn: "829-15418415",
    desc: "Aptiv GT 150 8-way TPA (purple).",
    category: "lock",
    qtyOwned: 6,
    currency: "NOK",
    order: "280539672",
    role: "Gauge plugs: tach, speedo, fuel.",
  },
  {
    mfgPn: "15418546",
    mouserPn: "829-15418546",
    desc: "Aptiv GT 150 4-way TPA (purple).",
    category: "lock",
    qtyOwned: 2,
    currency: "NOK",
    order: "280539672",
    role: "AFR / wa 4-way plugs (4 needed).",
  },
  {
    mfgPn: "15418547",
    mouserPn: "829-15418547",
    desc: "Aptiv GT 150 5-way TPA (purple).",
    category: "lock",
    qtyOwned: 2,
    currency: "NOK",
    order: "280539672",
    role: "Bought on order 280539672.",
  },
  {
    mfgPn: "15430898",
    mouserPn: "829-15430898",
    desc: "Aptiv GT 280 4-way TPA (grey).",
    category: "lock",
    qtyOwned: 2,
    currency: "NOK",
    order: "280539672",
    role: "fc 4-way pair.",
  },
  {
    mfgPn: "15430899",
    mouserPn: "829-15430899",
    desc: "Aptiv GT 280 2-way TPA (grey).",
    category: "lock",
    qtyOwned: 2,
    currency: "NOK",
    order: "280539672",
    role: "sb-fuel 2-way pair.",
  },
  {
    mfgPn: "15430904",
    mouserPn: "829-15430904",
    desc: "Aptiv GT 150 14-way TPA (purple).",
    category: "lock",
    qtyOwned: 4, // 4 BACKORDERED (In Stock, 2026-12-02)
    currency: "NOK",
    order: "280539672",
    role: "BH2 14-way plugs.",
  },
  {
    mfgPn: "15305170",
    mouserPn: "829-15305170",
    desc: "Aptiv GT 280 cavity plug (white).",
    category: "seal",
    qtyOwned: 25,
    currency: "NOK",
    order: "280539672",
    role: "Empty GT 280 cavities.",
  },
  {
    mfgPn: "15305171",
    mouserPn: "829-15305171",
    desc: "Aptiv GT 150 cavity plug (green).",
    category: "seal",
    qtyOwned: 25,
    currency: "NOK",
    order: "280539672",
    role: "Empty GT 150 cavities.",
  },
  {
    mfgPn: "15366022",
    mouserPn: "829-15366022",
    desc: "Aptiv GT 150 cable seal, green.",
    category: "seal",
    qtyOwned: 50,
    currency: "NOK",
    order: "280539672",
    role: "GT 150 seals for thin wire (1.4–1.9 mm OD).",
  },
  {
    mfgPn: "15324998",
    mouserPn: "829-15324998",
    desc: "Aptiv cable seal, dark red (1-way cavity).",
    category: "seal",
    qtyOwned: 25,
    currency: "NOK",
    order: "280539672",
    role: "Identify the range before use.",
  },
  {
    mfgPn: "15326266",
    mouserPn: "829-15326266",
    desc: "Aptiv GT 150 sealed FEMALE terminal, 22-20 AWG.",
    category: "terminal",
    qtyOwned: 25,
    currency: "NOK",
    order: "280539672",
    role: "GT 150 female ends, 0.5 mm².",
  },
  {
    mfgPn: "15326267",
    mouserPn: "829-15326267",
    desc: "Aptiv GT 150 sealed FEMALE terminal, 18-16 AWG.",
    category: "terminal",
    qtyOwned: 25,
    currency: "NOK",
    order: "280539672",
    role: "GT 150 female ends, 0.75 mm².",
  },
  {
    mfgPn: "15326268",
    mouserPn: "829-15326268",
    desc: "Aptiv GT 150 sealed MALE terminal, 22-20 AWG.",
    category: "terminal",
    qtyOwned: 25,
    currency: "NOK",
    order: "280539672",
    role: "GT 150 male ends, 0.5 mm².",
  },
  {
    mfgPn: "15326269",
    mouserPn: "829-15326269",
    desc: "Aptiv GT 150 sealed MALE terminal, 18-16 AWG.",
    category: "terminal",
    qtyOwned: 25,
    currency: "NOK",
    order: "280539672",
    role: "GT 150 male ends, 0.75 mm².",
  },
];

// ---------------------------------------------------------------------------
// Gaps — what the harness needs that the two orders do NOT cover.
// ---------------------------------------------------------------------------
export const bomGaps: BomGap[] = [
  {
    id: "relays-audit-2026-11-30",
    item: "2× Song Chuan SPST micro-280 relay (same as the 7 owned)",
    qty: "2",
    category: "relay",
    reason:
      "Audit 2026-11-30 added rly-low-gate (front RTMR cavity 5 — lets the low-beam common leave the ignition bus, unloading rly-ignmain by ~10 A) and rly-brake (rtmr-const last cavity — the brake switch stops carrying lamp current). Both are modelled as future: true until bought; drop the flag on arrival and bump qtyOwned to 9.",
    suggestion: "893-3011ACR1U0312VDC × 2 (× 3 if you also want the field spare from recommended-spares).",
  },
  {
    id: "recommended-spares",
    item: "Field-replacement spares — 1× of each relay type + 1× spare pair of each GT 280 housing size + 1× of each smaller TPA",
    qty: "2 relays + 6 housing pairs + 5 TPAs (~17 line items, ~kr 400-500)",
    category: "consumable",
    reason:
      "Both relay families (SPDT + SPST) and every GT 280 housing size are at EXACT build-count today — every owned part is allocated to a specific cavity. Dropping one connector on the garage floor or losing a relay to a roadside fault means stop-the-build (or stop-the-trip). One spare of each, kept in the glovebox / parts drawer, turns those moments into a 5-minute swap. The 2-way and 4-way bumps absorb naturally into the already-needed add-on quantities; the bigger pairs are deliberate +1 line items.",
    suggestion:
      "Relay spares (1× each):\n" +
      "  893-301-1C-S-R1-12VD × 1 (SPDT — was 5 owned; current allocation = 6; this makes 7 = +1 spare)\n" +
      "  893-3011ACR1U0312VDC × 1 (SPST — current = 7 owned, 6 active + 1 future washer; this makes 8 = +1 spare)\n" +
      "\nGT 280 housing spare pairs (1× M + 1× F each size in use):\n" +
      "  2-way GT 280 (fuel-pump break sb-fuel) — order 2 pairs instead of 1 (+1 spare pair); PN pair per the 2-way GT 280 line on /shopping (being verified 2026-12-01). The 1-way MP 280 spare is DROPPED: the engine sensors have no breaks since 2026-07-27, and #32 (2026-12-01) keeps only the fuel-pump break.\n" +
      "  829-15326633 + 829-13521459 (4-way GT 280 sealed) — fc uses 3 of the 4 pins (pin-4 capped, F3 reduced fc to 3 pins); dl was removed 2026-05-31. Order 2 (fc + 1 spare pair)\n" +
      "  6-, 8- and 10-way GT 280: NO order — the owned pairs of these sizes are not used by the build any more (spare-inventory entry), so they ARE the spares (2026-12-01).\n" +
      "  829-15326915 + 829-15326910 (12-way) — order 1 spare pair (you have 3 build-spec)\n" +
      "\nGT 280 TPA spares (1× each smaller size — 12-way already has 2 spares incoming from 280336112):\n" +
      "  829-15430899 (2-way) — order 2 (sb-fuel pair + 1 spare)\n" +
      "  829-15430898 (4-way) — order 3 instead of 2 (+1 spare)\n" +
      "  829-15436198 (6-way) — order 3 instead of 2 (+1 spare)\n" +
      "  829-15430896 (8-way) — order 3 instead of 2 (+1 spare)\n" +
      "  829-15430900 (10-way) — order 3 instead of 2 (+1 spare)\n" +
      "\nSkippable but worth considering for completeness: 1-2 spare faston terminals (1217084-1 and 170187-2) if existing stock is thin — currently 15 × 187-series owned which has ~3 spare.",
  },
  // Silicone wire was ordered separately (2026-05-28) from a non-Mouser
  // supplier; quantities by gauge tier to be transcribed to ownedParts when
  // the order is to hand. Kept off the active gap list to avoid double-buying.
  {
    id: "mini-fuses",
    item: "MINI (ATM) blade fuse assortment kit",
    qty: "1 kit (40 pieces, assorted ratings)",
    category: "fuse",
    reason:
      "The three RTMRs ship empty — without fuses no circuit can come up. Design uses 7 × 5 A, 5 × 7.5 A, 6 × 10 A, 4 × 15 A, 2 × 20 A (24 fuses installed — recounted from fuses.ts 2026-11-30, incl. f-front-7 horn coil). Buying the Littelfuse 'Super Value Pack' 40-piece kit covers every rating used plus a healthy spare of each — one line item, break-even with individual buys, more spares for the glovebox.",
    suggestion:
      "Mouser 576-00940462Z (Littelfuse 00940462Z 'MINI Super Value Pack' — 40 fuses assorted across 5/7.5/10/15/20/25/30 A ratings, ~$25-30). One kit covers the whole car + spares; no per-rating ordering needed. (Per-rating individual buys are an alternative if the kit's mix doesn't match well, but the design ratings overlap nicely with the kit assortment.)",
  },
  {
    id: "alt-charge",
    item: "Alternator B+ charge cable + ring terminals + fusible link / mega-fuse",
    qty: "1",
    category: "charging",
    reason:
      "Modern alternator is fitted; needs a 6 mm²+ B+ run to the battery/junction, protected by a mega-fuse or fusible link near the battery.",
    suggestion: "16 mm² (6 AWG) B+; 60–80 A mega-fuse at the battery.",
  },
  {
    id: "main-fusing",
    item: "MIDI/MEGA fuse holders + fuses at the battery (+ optional master cut-off)",
    qty: "3 holders + 3 fuses + 1-2 spares",
    category: "fuse",
    reason:
      "The battery→constant-bus, battery→front-RTMR, and alternator-B+→battery main feeds are otherwise unfused (fire risk). Three holders: ~60–80 A on the constant feed, ~40 A on the front-RTMR feed, ~60–80 A on the alternator B+. A battery master cut-off is added (design review L4 — see battery-master-disconnect).",
    suggestion:
      "Mouser-orderable Littelfuse MIDI:\n" +
      "  Holders: 576-0FHM0001ZXJ (MIDI bolt-on holder) × 3\n" +
      "  Fuses:   576-0498040.WXNV (40 A MIDI) × 2 (front-RTMR feed + 1 spare)\n" +
      "           576-0498080.WXNV (80 A MIDI) × 4 (constant + alt B+ + 2 spares)\n" +
      "Master cut-off: Littelfuse/Cole Hersee 75921-10 (ON Mouser, specced in the battery-master-disconnect entry, design review L4) — goes in the battery − lead, not these battery+ MIDI holders.",
  },
  {
    id: "front-pwr-distribution-block",
    item: "Distribution block for the front-clip constant feed (jct-front-pwr) — 1 in / 5 out (5th leg rly-low.30 added 2026-11-30)",
    qty: "1 (OWNED — from Håvard's existing stock, confirmed 2026-07-29)",
    category: "distribution",
    reason: "The non-bussed front RTMR (15305-4-0-4) has no input stud and no bussing at all — it is a grid of terminals. The 40 A MIDI feed therefore has to reach four separate cavities (rly-high.30, rly-fog.30, rly-horn.30, rly-horn.86), a 1→4 fanout. FUSE-RELAY-LAYOUT.md's own rule puts 1:4+ past the point where a sealed butt-splice is appropriate, so this uses a distribution block instead. Nothing to buy — noted here so the BOM stops implying the feed just lands on a stud that does not exist.",
    suggestion: "Mount in the LH fender cluster beside the front RTMR. Input 6 mm² from the MIDI; four 2.5 mm² outputs (the heaviest an MP-280 cavity terminal barrel takes).",
  },
{
    id: "ground",
    item: "Ground blocks/busbars (×4) + thick trunk cable + ring terminals + engine-to-body strap",
    qty: "4 ground blocks (hub + front + dash + rear), 3 module trunks, 1 engine strap",
    category: "consumable",
    reason:
      "Each detachable module has its own ground block collecting that section's grounds, with ONE thick (≈6 mm²) trunk back to the engine-bay/battery hub. No body-as-return reliance. Hub→battery − is the heavy main bond.",
    suggestion: "Small brass/tinned busbars or M6 ground studs for the blocks; 6 mm² for the trunks, 16 mm² hub-to-battery.",
  },
  {
    id: "loom",
    item: "Convoluted tubing / grommets / cable ties / cloth loom tape",
    qty: "as needed",
    category: "consumable",
    reason: "Loom protection, bulkhead grommets, and cable ties + cloth loom tape to dress and secure the bundles. (Wire labels + the spade adhesive shrink are their own lines.)",
  },
  {
    id: "dymo-labels",
    item: "Dymo Rhino heat-shrink label cartridges — sized for the silicone wire",
    qty: "2–3× 9 mm (18053) + 2–3× 12 mm (18055); +1× 19 mm (18057) & 1× 24 mm (1805443) if labelling the heavy feeds",
    category: "consumable",
    reason:
      "One wire colour — the printed heat-shrink labels are the identity. Pick the cartridge whose RECOVERED Ø range covers the wire OD so it slides on then shrinks snug. Silicone insulation is fatter than PVC, so size UP one step. Recovered ranges: 6mm 18051 = 1.18–2.33, 9mm 18053 = 1.73–3.73, 12mm 18055 = 2.97–5.13, 19mm 18057 = 4.64–8.70, 24mm 1805443 = 6.00–11.0 mm. Silicone-adjusted mapping: 0.75 mm² → 9mm (18053); 1.5 + 2.5 mm² → 12mm (18055); 6 mm² → 19mm (18057); 25 mm² → 24mm (1805443). MEASURE your actual wire OD and confirm before buying.",
    suggestion:
      "DYMO Rhino 18053 (9 mm) + 18055 (12 mm) cover the signal/power wires; 18057 (19 mm) + 1805443 (24 mm) for the heavy feeds. https://dymo.eu/labels-tapes/rhino-tapes/heat-shrink-tubing.html\n" +
      "QUANTITY is derived on the spreadsheet (one label per piece end, 1.5 m per cartridge — Dymo Rhino labels guide, 2026-12-01). SIZE by measured wire OD (dymo.eu ranges): 6 mm 18051 1.18–2.33 · 9 mm 18053 1.73–3.73 · 12 mm 18055 2.97–5.13 · 19 mm 18057 4.64–8.70 mm. WARNING: 18055 does not grip below 2.97 mm — check the 1.5 mm² silicone OD before buying 12 mm.",
  },
  {
    id: "heatshrink-spade",
    item: "Adhesive-lined heat-shrink (dual-wall, 3:1) for the spade terminations — sized",
    qty: "~3 m of ⌀9 mm + ~1 m of ⌀6 mm (≈133 ends + spares)",
    category: "consumable",
    reason:
      "Adhesive 3:1 shrink over each device-end faston crimp for insulation + strain relief. Size to the terminal series: ⌀9 mm (⅜″) over the 250-series (6.3 mm) fastons — the bulk (lamps/switches/horns/relay device side, 1.0–2.5 mm²); ⌀6 mm (¼″) over the 187-series (4.8 mm) fastons (gauges/small switches, 0.75 mm²). The 3:1 ratio lets it shrink from the wide crimp barrel down onto the thinner wire.",
    suggestion: "Dual-wall adhesive-lined 3:1, ⌀9 mm + ⌀6 mm. (Heavier ring/B+ ends use boots — see battery terminals.)",
  },
  {
    id: "spade-ring-terminal-family",
    item: "Spade (FASTON) + ground-ring terminal family — full gauge coverage (added 2026-07-28)",
    qty: "see breakdown (generous — extras for later)",
    category: "consumable",
    reason:
      "Complete the device-end terminal coverage. The owned female fastons (170187-2 / 187-series) only cover 22-18 AWG; this adds female fastons across ALL gauge bands, PIGGYBACK fastons for daisy points, a few MALE tabs, and crimp-on RING terminals for the ground blocks (gnd-dash/front/rear + the engine-bay hub). Generous quantities — cheap parts, worth having spares. All PNs verified on Mouser 2026-07-28 (live stock/price not machine-readable — Mouser blocks bots; paste into Mouser's BOM tool to confirm at order).",
    suggestion:
      "FEMALE fastons (non-insulated, open-barrel F-crimp — TE FASTON):\n" +
      "  250-series (6.3 mm): 571-170187-2 (22-18, OWNED) · 42238-2 (18-14, ×100 — the lamps/horns/relay-tag workhorse) · 62011-2 (12-10, ×25)\n" +
      "  187-series (4.8 mm): [22-18 owned] · 1217149-1 (18-14, ×50). No 12-10 in 187 — use the 250 62011-2.\n" +
      "PIGGYBACK fastons (receptacle + rear tab, for 2-wire daisy points):\n" +
      "  250: 42806-2 (18-14, ×25) · 62253-2 (14-10, ×10). 62274-1 (22-18, 0.32-0.82 mm²) for 0.5-0.75 mm² doublings — the earlier 'no 22-18 250 piggyback exists' note was wrong (te.com, 2026-11-30).\n" +
      "  187: 62228-1 (20-16, ×25; fits 0.5-0.75 mm². Thin 0.51 mm rear tab — mate with a receptacle that accepts it). (187 18-14 piggyback 1217151-1 is TE-active but NOT on Mouser — DigiKey side-order if ever needed.)\n" +
      "MALE tabs (non-insulated, wire-crimp):\n" +
      "  250: 42475-2 (22-18, ×20) · 42474-2 (18-14, ×20). 187: 42490-3 (22-18, ×1 strip = 100).\n" +
      "GROUND RING terminals (Panduit Pan-Term 'P', non-insulated tinned Cu, CLOSED-barrel):\n" +
      "  P18-8R-C (22-16 / #8) · P18-10R-C (22-16 / #10) · P14-10R-C (18-14 / #10) · P14-14R-C (18-14 / ¼\"=M6) · P10-10R-L (12-10 / #10) · P10-14R-L (12-10 / ¼\"=M6). ~500 rings, ~$60-90. #10 clears the front-RTMR #10-32 inserts + M5 blocks; ¼\" fits the M6 relay-bus studs. CONFIRM the dash/front/rear ground-block stud sizes vs #8/#10/M6 — see PHYSICAL-TODO.\n" +
      "CRIMP TOOLS — the owned IWISS IWC-1424B does NOT cover everything:\n" +
      "  • IWC-1424B (OWNED) crimps the 22-18 + 18-14 fastons/piggybacks/tabs (open-barrel, same form as Metri-Pack, 0.14-2.5 mm²).\n" +
      "  • ADD a large open-barrel crimper to ~6 mm² (e.g. IWISS SN-58B, ~$25-30) for the 12-10 fastons (62011-2, 62253-2) — beyond the 1424B's 2.5 mm² range.\n" +
      "  • ADD an indent/dot NON-insulated-terminal crimper (~$20-30 plier type from a hardware supplier — NOT Mouser's ~$150 service-grade) for the CLOSED-barrel Panduit rings (open-barrel dies fold their wings).\n" +
      "Alternates if any PN is short at order time: 60006-2 (250 male 18-14), 5-160491-2 (187 female 18-14), 61944-2 (250 piggyback 18-14 tin); Waytek/Del City for generic non-insulated rings/piggybacks as last resort.",
  },
  {
    id: "battery-terminals",
    item: "Battery terminal clamps + heavy cable lugs/boots",
    qty: "2 posts + lugs",
    category: "consumable",
    reason: "The battery + (to PDM + constant bus + starter) and battery − (to the ground hub) need proper post clamps and heavy ring lugs with insulating boots — distinct from the in-harness MP280 terminals.",
    suggestion: "Brass/lead post clamps to suit the battery; 16–25 mm² ring lugs + red/black boots.",
  },
  {
    id: "service-break-connectors",
    item: "Service break — fuel pump only (2-way GT 280 sealed pair)",
    qty: "1 pair — derived from the sb-fuel bulkhead (connectors.ts), so it is in the GT 280 housing lines, not here",
    category: "connector-housing",
    reason:
      "Owner decision 2026-12-01 (alfa-harness#32): the fuel pump is the only inline service break. The brake switch, reverse switch and front turn lamps connect with spade terminals, so they unplug at their own terminals. The earlier plan (2× 2-way GT 280 + 3× 2-way GT 150 + 2× 1-way MP 280) was never in the model and disagreed with connectors.ts; the 1-way MP 280 for the turn lamps was also wrong after the lamps got ground wires. Now sb-fuel is a modelled connector: FUEL.FEED and FUEL.GND pass through it, so its housings, 4 GT 280 terminals (2.5 mm²), seals and pin numbers are derived.",
    suggestion:
      "Housing pair (derived, connectors.ts GT280_PN[2]): 829-15326678 male + 829-13518845 female, both black, sealed — Aptiv catalog lists them as mates (2026-12-01). 15326677 is also a valid female but is a factory special order on Mouser. TPA 15430899 (one PN for both halves; may come fitted). Terminals: the GT 280 14-12 AWG lines on /shopping (female is sealed; for the male see #12 — the owned male may be the unsealed version). Seals: by wire OD (cable-seal-assortment).",
  },
  {
    id: "per-gauge-connectors",
    // Housings + TPAs owned (280539672). 4-way TPA: AFR + wa need 4, 2 owned → buy 2.
    mouser: [{ pn: "829-15418546", qty: 2 }],
    item: "Per-gauge GT 150 service-break connectors — 5 connector pairs (task #39 refactor)",
    qty: "5 connector pairs (kits, include terminals + seals)",
    category: "connector-housing",
    reason: "After task #39 (2026-06-01) each of the 5 gauges has its own GT 150 service-break at the back of the housing. Bumps the gauge connector count from 1 (the old fuel-only) to 5, but adds clean unpluggability + pin-level model for every gauge in the cluster.\n\nFuel: 8-pin (Veglia bi-metal heater loop = 2 wires + low-fuel signal + ill/+12V in/out daisies + ground = 8 active).\nTach: 8-way (7 active + 1 spare): gnd, ill in, oil-pressure signal, +12V in, oil-warn ground, ill out, +12V out.\nSpeedo: 8-way (7 active + 1 spare): gnd, ill in, RISCALD, GENERAT, +12V in, ill out, +12V out.\nCoolant: 6-way (all 6 active): gnd, ill in, +12V in, coolant signal, ill out, +12V out.\nAFR: 4-way (all 4 active, end of daisy): gnd, ill in, +12V in, O2 signal.",
    suggestion:
      "Verified PNs (2026-06-01; 8-way female re-verified 2026-06-02):\n" +
      "  829-15326840 × 3 (Aptiv 15326840, 8-way GT 150 sealed MALE — tach + speedo + fuel)\n" +
      "  829-15326835 × 3 (Aptiv 15326835, 8-way GT 150 sealed FEMALE — pairs with 15326840 male; source: Waytek lists 15326835 as the 8-way GT 150 sealed female mate for 15326840. Corrected 2026-06-02 from 15326836, which was PN-gap inference, not a verified mate)\n" +
      "  829-15418415 × 6 (Aptiv 15418415, 8-way GT 150 TPA — universal M+F)\n" +
      "  829-15397579 × 1 (Aptiv 15397579, 6-way GT 150 sealed MALE — coolant; supersedes legacy 15326833)\n" +
      "  829-15397577 × 1 (Aptiv 15397577, 6-way GT 150 sealed FEMALE — pairs with 15397579; supersedes legacy 15326828)\n" +
      "  829-15317363 × 2 (Aptiv 15317363, 6-way GT 150 TPA — universal M+F)\n" +
      "  829-15487755 × 1 (Aptiv 15487755, 4-way GT 150 sealed MALE — AFR; supersedes legacy 15326820. NOTE: order 2 here if washer-adapter-connector consolidates into this line)\n" +
      "  829-15487756 × 1 (Aptiv 15487756, 4-way GT 150 sealed FEMALE — pairs with 15487755; supersedes legacy 15326815. Same NOTE about consolidating with wa)\n" +
      "  829-15418546 × 4 (Aptiv 15418546, 4-way GT 150 TPA — universal M+F; 2 each for AFR + wa)\n" +
      "Terminals + seals: housings are bare — terminals NOT included unless kit-bought. Add to gt150-family-kit consolidated entry.\n" +
      "Cavity plugs: 829-15305171 × 4 needed (1 spare cavity each at tach + speedo, none at fuel).",
  },
  {
    id: "washer-adapter-connector",
    item: "Washer-adapter (wa) connector — 4-pin GT 150 sealed kit (simplified 2026-06-01)",
    qty: "1 connector pair (kit, includes terminals + seals)",
    category: "connector-housing",
    reason: "After the 2026-06-01 washer simplification + foot-pump trigger addition: wa is 4-pin GT 150 with 3 active pins + 1 spare cavity. pin-1 = +12V supply (ign-fused via f-ign-4 — own fuse since design review M2, decoupled from the wiper fuse f-ign-5), pin-2 = ground, pin-3 = optional foot-pump trigger OUT (drives wiper-LOW relay for one-cycle behavior), pin-4 = spare. 3-pin isn't a standard GT 150 size; 4-way is the next size up. The optional pin-3 lets you wire the foot pump to also kick a wiper cycle without bumping the connector size for a feature that may not always be installed.",
    suggestion:
      "Verified PNs (2026-06-02):\n" +
      "  829-15487755 × 1 (Aptiv 15487755, 4-way GT 150 sealed MALE — supersedes legacy 15326820. Same kit as the AFR connector above; consolidate order to 2 total)\n" +
      "  829-15487756 × 1 (Aptiv 15487756, 4-way GT 150 sealed FEMALE — supersedes legacy 15326815)\n" +
      "  2× Aptiv 15418546 (4-way GT 150 TPA — universal M+F, one per housing half)\n" +
      "  829-15305171 × 1 (GT 150 cavity sealing plug — for the spare pin-4)\n" +
      "Bare housings — terminals + seals NOT included; draw from gt150-family-kit consolidated entry.",
  },
  {
    id: "inline-midi-fuses",
    // inline-fuses.ts: 2× MEGA 80 A + 1× MIDI 40 A. Owned (280539672): MIDI 40 A 0498040.H, MIDI 70 A 0498070.H, 2× MIDI holder (backordered).
    // Buy the 2 MEGA 80 A + 1 spare; the MEGA holder stays a pick (no verified PN).
    mouser: [{ pn: "576-0298080.ZXEH", qty: 3 }],
    item: "Inline MIDI/MEGA fuse holders + fuses (battery-side main feed protection)",
    qty: "3 inline holders + 3 fuses",
    category: "component",
    reason: "The heavy battery → RTMR-const feed, the battery → front-RTMR feed, AND the alternator-B+ → battery charge cable are otherwise unfused. Per inline-fuses.ts all three need MIDI/MEGA protection at the battery + terminal — the alternator fuse (f-alt-b) was added by design review M6 (previously only a wire-note, so any BOM from inlineFuses under-counted the third holder). A short on any of these heavy feeds could melt the harness or start a fire.",
    suggestion:
      "Verified PNs (matches inline-fuses.ts):\n" +
      "  1× Littelfuse 0298080.ZXEH (MEGA 80 A) — f-bat-main (battery → RTMR-const; reconciled 70→80 A per M6 to match the 80 A constant feed in the main-loom sheet).\n" +
      "  1× Littelfuse 0997040.WXN (MIDI 40 A) — f-front-main (battery → front RTMR, the non-bussed unit that replaced the PDM).\n" +
      "  1× Littelfuse 0298080.ZXEH (MEGA 80 A) — f-alt-b (alternator B+ → battery charge line, added M6).\n" +
      "  3× inline bolt-down holders on one battery-post bracket (MEGA holder for the two 80 A feeds, MIDI holder for the 40 A; e.g. Littelfuse MIDI-Flex 04981038HXFC + a MEGA equivalent). M5 studs; crimp 4-6 AWG ring terminals to your battery feeds.\n" +
      "Source: Mouser stocks the 298/997 series; alternatives Waytek or any 12V battery accessory supplier.",
  },
  {
    id: "battery-master-disconnect",
    mouser: [{ pn: "576-75921-10", qty: 1 }],
    item: "Battery master disconnect / isolator switch (design review L4) — Littelfuse/Cole Hersee 75921-10",
    qty: "1 switch",
    category: "component",
    reason: "sw-master sits in series in the battery GROUND lead (battery − → gnd-eng). Kills all power with one flip — storage (eliminates every parasitic drain incl. the H4 low-beam coil drain), fire/crash safety, anti-theft. Ground-side switching (simpler, less arc risk).",
    suggestion:
      "Verified on Mouser (2026-07-27 sourcing check):\n" +
      "  • CHOSEN — Littelfuse/Cole Hersee 75921-10 (heavy-duty rotary master disconnect): 400 A continuous @ 12 V; intermittent 1000 A (90 s) / 1500 A (60 s) / 2000 A (30 s) / 3000 A (15 s) — huge headroom over the ~200-400 A cranking spike; IP67/68 sealed; M10 stainless studs (take metric ring lugs on the 16 mm²/6 AWG ground cable direct); red rotary knob with integrated lockout hasp (padlock it for storage / anti-theft). Listed on Mouser as a current Littelfuse line — confirm live price/stock in the cart (Mouser blocks automated price fetch).\n" +
      "  • Period alternative — Cole Hersee 2484-06 (diecast lever): 175 A continuous / 1000 A intermittent, two 3/8\" studs, unsealed. The period-classic look (the switch on countless '50s-'70s cars), still comfortably cranking-rated — pick this if you want a visible vintage detail over max sealing/headroom.\n" +
      "  • NOTE: Mouser has no true removable-key FIA isolator in this class; a period key-pull master is a Waytek/Del City/motorsport-supplier buy, not Mouser.\n" +
      "Mount in the battery − lead, accessible (engine-bay or reachable from the seat). Torque the M10 stud nuts to the datasheet (8-10 Nm) — a loose high-current ground stud is a fire-starter, exactly what this switch guards against. Ground-side switching kills the whole chassis: fine on this carb car (no ECU/clock/radio memory to keep).",
  },
  {
    id: "rtmr-front-population",
    // 20 open cavities on this block + the empty cavities of the two bussed blocks + spares (order check 2026-12-02).
    mouser: [{ pn: "829-12010300", qty: 40 }],
    item: "Front-RTMR (15305-4-0-4) population + cable seals + mounting hardware",
    qty: "30 MP-280 cable seals (sized by measured cable OD) + ~40 cavity plugs 12010300 (20 for this block) + mounting screws",
    category: "consumable",
    reason: "The non-bussed 15305-4-0-4 is OWNED (no purchase for the block). Its rear cavities take standard Metri-Pack 280 tangless sealed terminals — already covered by the owned terminalByGauge stock (22-20 F 12110843-L, 18-16 F 12110847-L, 16-14 F 12129409-L, 14-12 F 12110845-L), so NO new terminals needed. But two consumables ARE new demand: (1) the per-wire CABLE SEALS — in Metri-Pack 280 the silicone cable seal is a SEPARATE part from the terminal (one per wire entering a cavity, or that cavity isn't IP66), and the front RTMR is NEW MP-280 seal demand — the Littelfuse PDM it replaced used a different terminal system and drew ZERO of these seals, so the owned 15324980/81/83 stock (order 280336112, sized for the GT-280 bulkheads) must be TOPPED UP for this block's ~15 populated cavities; and (2) sealing plugs for the unused cavities. IP66 only holds if every USED cavity has a cable seal AND every UNUSED cavity is plugged — this block has 4 spare fuse ways + 1 spare relay cavity to plug (after the horn relay moved in 2026-07-29), plus the constant-feed Y-splice pigtails.",
    suggestion:
      "Verified (2026-07-27 Bussmann sourcing check):\n" +
      "  • MP-280 CABLE SEALS (separate from terminals — one per populated cavity, 28 wires into this block: 16× 2.5 mm² + 12× 0.5 mm²). CORRECTED 2026-11-30 (audit): seals go by CABLE OUTER DIAMETER, not AWG — Prolec 9004 p.4: 15324983 dark red 1.29–1.70 mm, 15324982 green 2.03–2.85 mm, 15324980 grey 2.81–3.49 mm, 15324981 blue 3.45–4.30 mm. The old text here had 15324983/15324980 swapped. Measure the real wire OD with calipers first: 2.5 mm² is likely grey 15324980 (or blue 15324981, 50 owned, if the insulation is thick); 0.5 mm² is dark red 15324983 only if OD ≤ 1.70 mm. Owned: 100× 15324982 green, 50× 15324981 blue, 100× 15324985 (range unknown — identify before use). Match the seal colour to each wire's gauge; a cavity with a terminal but NO cable seal is not IP66.\n" +
      "  • Cavity sealing plugs — Aptiv/Delphi 12010300 (MP-280 sealed cavity plug): plug ALL unused rear cavities or the block is NOT IP66. CORRECTED 2026-11-30: the rear is 50 cavities, 30 populated → 20 plugs for THIS block (10 spare-fuse + 5 relay 87a + 5 open relay holes; f-front-7 took 2 cavities for the horn coil fuse), plus whatever the two bussed blocks leave empty. Order ~40. None owned.\n" +
      "  • MOUNT TERMINALS-DOWN — the deep relay cover has NO Gore vent, so orient it so condensation drains and doesn't pool on the terminals.\n" +
      "  • Mounting screws: #10-32 ENGLISH inserts (this 15305 base) — NOT the metric M5 used on the two 15306-2-2-4 blocks. Don't grab an M5 for it.\n" +
      "  • Relays: MICRO-280 only (5 fit). Do NOT fit mini-280 — the block caps at 3 of those. The Song Chuan 301s are micro-280, so they're correct.\n" +
      "Ref: NOTE for `terminalByGauge` — the front RTMR draws from the SAME MP-280 sealed terminals already inventoried; no separate terminal order.",
  },
  {
    id: "firewall-gt150-pair",
    item: "Firewall signal-side — 2× 14-way GT 150 sealed pair (NEW per 2026-06-01 firewall refactor)",
    qty: "2 connector pairs (kits, include terminals + seals)",
    category: "connector-housing",
    reason: "The 2026-06-01 firewall refactor split bh1 + bh2 by gauge family: bh1 keeps GT 280 for the 8 medium/high gauge wires; bh2 switched to GT 150 for the 25 signal/low gauge wires (lighter, cheaper, smaller). bh2 = 2× 14-way GT 150 pairs (28 cavities, 25 used, 3 spare). Net effect: 1 fewer 12-way GT 280 pair to buy (was 2× bh1 + 2× bh2 + bh3 + bh4 = 6 GT 280 pairs; now bh1 + bh3 + bh4 = 3 GT 280 pairs we already own), trade for 2 new GT 150 pairs.",
    suggestion:
      "Mouser order (verified PNs 2026-06-01):\n" +
      "  829-15326861 × 2 (Aptiv 15326861, 14-way GT 150 sealed MALE) — verified active on Mouser EU\n" +
      "  829-15326856 × 2 (Aptiv 15326856, 14-way GT 150 sealed FEMALE) — Mouser EU flags 'Factory Special Order' (longer lead time + quote). Newer Aptiv supersession PN is 13544615; verify which Mouser stocks regularly.\n" +
      "  829-15430904 × 4 (Aptiv 15430904, 14-way GT 150 TPA — universal for M+F; one per housing half × 4 housings)\n" +
      "  829-15305171 × 8 (Aptiv 15305171, GT 150 sealed cavity plug — green, universal across way counts; ~6 needed for 3 spare cavities per side + 2 spare. Older alt PN: 12059168)\n" +
      "Terminals: bare housings — terminals NOT included unless you order via a Custom Connector Kits / Corsa Technic kit. Add 14× male + 14× female 22-20 AWG GT 150 terminals per pair to the gt150-family-kit consolidated entry (28 each total for 2 pairs).\n" +
      "Female stock workaround: if Mouser FSO lead time is too long, Waytek + EFI Connection + Custom Connector Kits all carry 15326856 in regular stock.",
  },
  {
    id: "gt280-12way-topup",
    item: "Additional 12-way GT 280 sealed pair — 4 needed, 3 owned (em1 / bh3 / bh4 / bh1)",
    qty: "1 extra pair (was sized for BH3 only; 2026-06-01 firewall refactor revealed em1 / bh4 also share this PN pool)",
    category: "connector-housing",
    reason: "After the 2026-06-01 firewall refactor, bh1 went from 2 pairs to 1 pair of 12-way GT 280 (bh2 switched to GT 150 entirely). Total 12-way GT 280 need is now bh1 (1) + bh3 (1) + bh4 (1) + em1 (1) = 4 pairs. We own 3 12-way GT 280 pairs, so still need 1 MORE 12-way GT 280 pair — but it's for em1 / bh3 / bh4 (any), not exclusively for bh3 anymore.",
    suggestion:
      "  829-15326915 × 1 (12-way GT 280 sealed MALE — matches the 3 owned)\n" +
      "  829-15326910 × 1 (12-way GT 280 sealed FEMALE)\n" +
      "  829-15436200 × 1 (12-way GT 280 TPA grey — 1 extra; the 2-spare TPAs from order 280336112 are committed to other slots)\n" +
      "Terminals + seals: existing GT 280 stock covers (signal + medium gauge — already in ongoing terminal top-up).",
  },
  {
    id: "gt280-terminals-topup",
    item: "GT 280 14-12 AWG FEMALE terminal top-up — the only deficit after the 2026-06-01 firewall refactor",
    qty: "+15 of 15304720-L (loose piece)",
    category: "terminal",
    reason:
      "After the 2026-06-01 audit (task #43) + firewall GT 150 refactor, the only GT 280 terminal/seal where supply is short is 14-12 AWG female (own 10, need ~23 with margin). All other tiers (22-20 M/F, 18-16 M/F, 14-12 M, all seal colours) have comfortable surplus. The 14-12 female deficit is driven by em1 + bh4 + fc carrying ~19 high-gauge wires (headlight feeds, fan power, ignition main feed) — each needs a female terminal at the chassis-loom end. The earlier 'AWG ambiguity / order both 15304730 + 15304724' note was wrong: 15304724 is 16-14 AWG UNSEALED (per Custom Connector Kits + Waytek datasheets), NOT a 22-20 alternate. Our 15304730 owned stock IS the correct sealed 22-20 AWG male, no double-order needed.",
    suggestion:
      "Mouser order:\n" +
      "  829-15304720 × 15 (GT 280 14-12 AWG sealed FEMALE loose, Aptiv 15304720-L) — ~kr 3-5 each\n" +
      "Alternative suppliers: Custom Connector Kits, Waytek, Prowire (all in stock at ~$0.35-0.40 USD each).\n" +
      "All other GT 280 terminal + seal tiers are in surplus per the 2026-06-01 audit — no top-up needed.",
  },
  {
    id: "service-break-strain-relief",
    item: "Heat-shrink for the 11 service-break pigtail strain reliefs",
    qty: "~1.5 m of ⌀6 mm + ~1 m of ⌀9 mm (3:1 adhesive-lined)",
    category: "consumable",
    reason:
      "Each service-break connector has a short (~5-15 cm) device-side pigtail that needs strain relief + moisture barrier at the connector body. Adhesive-lined 3:1 heat-shrink slipped over the wire bundle before the connector is crimped, then shrunk over the connector backshell + first few cm of wire. ~10-15 cm of shrink per pigtail × 11 = ~1.5 m total. Sizes match the existing heatshrink-spade order: ⌀6 mm for the 22-20 / 18-16 single-wire devices, ⌀9 mm for the 14-12 fuel-pump pigtail.",
    suggestion:
      "Already covered by the heatshrink-spade BOM line if you ordered generous quantities (the ~3 m of ⌀9 + ~1 m of ⌀6 noted there). If you ordered thin (just enough for spades), add another ~1.5 m of ⌀6 + ~1 m of ⌀9 dual-wall 3:1 adhesive-lined shrink — generic / non-Mouser.",
  },
  {
    id: "instr-pwm-module",
    item: "Instrument-light PWM dimmer module + small enclosure",
    qty: "1 module",
    category: "component",
    reason:
      "Aftermarket 12V low-current PWM dimmer drives the dash gauge illumination daisy. Plain dashboard component with 2 wires (single `on` input from sw3.pin-2 + `out` to the gauge ill daisy) — single fixed brightness since 2026-07-27. The `on` input comes DIRECTLY from sw-instr.dim via sw3.pin-2: F1 (2026-07-27) removed the diode-OR that used to combine the two detents, since the cumulative switch already keeps `dim` hot in both non-off positions.",
    suggestion:
      "Non-Mouser:\n" +
      "  PWM dimmer module — aftermarket 12V low-current dimmer, single enable input (lit when `on` is hot). Easiest: pick a generic 12V PWM dimmer (~$8-15 on Amazon / eBay / icstation), set a fixed brightness on its trimpot. Custom build also fine. NO input diodes needed (F1 2026-07-27 removed the diode-OR).\n" +
      "  Small sealed plastic enclosure for the dimmer PCB (Amazon / local, ~$5). Mount behind the dash near sw3 cluster.",
  },
  {
    id: "fan-adapter-sub-build",
    item: "Fan-adapter module sub-build — items NOT covered by order 280336112",
    qty: "1 sub-harness",
    category: "component",
    reason: "PARTIAL: order 280336112 covered the +1 SPDT (301-1C-S-R1). NOTE the 2× 1N4007 fan-gate diodes that order also bought are now SPARE — the fan-gate diode-OR was removed 2026-07-27 (F1) as redundant (the cumulative switch does the OR). STILL MISSING: the fc GT 280 sealed housing — fc is now 3-PIN (F3), so use the 4-way pair (male 15326633 + female 13521459) with pin-4 CAPPED; no verified 3-way GT 280 sealed PN was sourced. Plus 4-way GT 280 TPA grey 15430898, ISO-280 5-pin relay socket, and a small sealed enclosure. PN correction 2026-06-01: the earlier parts.ts said male = 13521461, but that PN is actually a 2-way GT 280 male per Custom Connector Kits + Mouser flagged it 'Obsolete' — confirmed via Waytek listing that the correct 4-way GT 280 male is 15326633. NB: fc STAYS GT 280 sealed (pin 1 carries ~15 A from the gated fan relay — above GT 150's per-cavity rating). Mouser EU stock fluctuates on the 4-way sealed pair; if out of stock, source from Custom Connector Kits / EFI Connection / Waytek; do not substitute the unsealed ASM variant 15326890/15326886 for fc (heat + condensation in the heater-box area wants the sealed pair).",
    suggestion: "Next order (color-keying note 2026-06-02):\n" +
      "  1× 829-15326633 (Aptiv, 4-way GT 280 sealed MALE, BLK) — confirmed.\n" +
      "  1× 829-13521459 (Aptiv, 4-way GT 280 sealed FEMALE, MULTI) — only 4-way GT 280 SLD female actively stocked on Mouser. No BLK 4-way GT 280 SLD female PN surfaces in Aptiv catalog searches (Waytek, Custom Connector Kits, EFI Connection, Mouser); Aptiv appears to have made 4-way GT 280 sealed asymmetrically (BLK male only, MULTI female only), so the MULTI-coded 13521459 is the intended mate to the BLK male despite the apparent color mismatch.\n" +
      "  1× 15430898 (4-way grey TPA, optional, vibration insurance).\n" +
      "  PHYSICAL-TODO check: dry-fit 15326633 + 13521459 BEFORE crimping any wires — if the keying doesn't latch, fallback is to try 15326632 (consecutive-PN BLK female candidate, Octopart-listed but no Mouser stock). Source separately: 1× ISO-280 5-pin relay socket + small sealed enclosure (Amazon / local). GT 280 terminals (4 per side) + seals already covered from order 280336112. Best sources: Waytek, Custom Connector Kits, EFI Connection.",
  },
  {
    id: "sw3-cluster",
    item: "SW3 3-way switch cluster connector",
    qty: "1 pair (10-way GT 150 sealed)",
    category: "component",
    reason: "The 3-way switch cluster (wipers / instr lights / heater fan) plugs into the main loom via SW3. Wires through SW3 are all signal-gauge (≤0.5 A) — too light for GT 280, perfectly suited to GT 150. Locked to GT 150 sealed pair on 2026-05-30 (was generic 'cluster TBD' until then). All 10 pins active (pin-9 RISCALD + pin-10 foot-pump merge added in the 2026-06-01 OR-inside-cluster refactor). Switch tags are Lucas 31788 (57SA) 6.3 mm — device side uses 250-series fastons, not the SW3 GT 150 terminals.",
    suggestion:
      "Sub-build-specific items (housings + TPA — terminals + seals + plugs are consolidated in 'gt150-family-kit' below):\n" +
      "  1× 10-way GT 150 sealed male — candidate Aptiv 15326847 (Waytek, 2026-06-02; VERIFY mate + availability before locking) (loom-side half)\n" +
      "  1× 10-way GT 150 sealed female — candidate Aptiv 15326842 (Waytek, pairs with 15326847; VERIFY before locking) (cluster-side half)\n" +
      "  2× Aptiv 15418288 (10-way GT 150 TPA — universal M+F, optional vibration insurance)",
  },
  {
    id: "cable-seal-assortment",
    mouser: [{ pn: "829-15366021", qty: 60 }, { pn: "829-15366060", qty: 160 }, { pn: "829-15305351", qty: 160 }, { pn: "829-15502631", qty: 20 }, { pn: "829-12191235", qty: 35 }, { pn: "829-15324980", qty: 50 }],
    item: "Cable seal assortment — every size silicone wire might need, per connector family (added 2026-12-01)",
    qty: "GT 150: 60× 15366021 + 160× 15366060 + 160× 15305351 · GT 280: 20× 15502631 + 35× 12191235 · MP-280: 50× 15324980",
    category: "seal",
    reason:
      "Seals cost about kr 1 each, and the wire is silicone, whose outside diameter (OD) is larger than PVC and is not measured yet. Typical silicone OD (Lapp SiF / BNTECHGO / Helukabel): 0.5 mm² 1.8–2.1 mm · 0.75 mm² 2.3–2.4 · 1.5 mm² 2.8–3.0 · 2.5 mm² 3.4–3.5. Stocking the neighbouring sizes means the right seal is on the shelf whatever the calipers say. Ranges from Aptiv drawing 12191225 (GT 150 / GT 280, read 2026-12-01) and Waytek/Swe-Check/RS (Metri-Pack 280). Mouser NO showed every part in stock, minimum 1, ~kr 1 each (2026-12-01).",
    suggestion:
      "GT 150 — two seal families by CAVITY SHAPE; buy both until the housing is checked:\n" +
      "  round 4.0 mm cavity: 829-15366021 WHITE 1.2–1.9 mm ×60 · 829-15366060 BLUE 1.86–2.4 mm ×160 (silicone 0.5 / 0.75 mm²)\n" +
      "  oval 4.0 × 3.2 mm cavity: 829-15305351 YELLOW 1.7–2.1 mm ×160 (silicone 0.5 mm²). 15366022 GREEN 1.4–1.9 is the PVC size of this family.\n" +
      "  WARNING: no oval-cavity seal on Mouser goes above 2.1 mm (15473821 2.0–2.2 is not sold there) — if the housings are oval, 0.75 mm² silicone may not seal. Check the cavity first.\n" +
      "GT 280 (5.8 mm cavity, the owned family): 829-15502631 BLUE 2.7–3.4 mm ×20 · 829-12191235 VIOLET 3.4–3.9 mm ×20. 2.5 mm² silicone (~3.4–3.5) is above the owned TAN 15366067 (2.5–3.2). Nothing in this family seals 2.4–2.5 mm.\n" +
      "Metri-Pack 280 (owned 15324982 ×100, 15324981 ×50, 15324985 ×100): add 829-15324980 2.81–3.49 mm ×50 (1.5 / 2.5 mm² silicone) · 829-15324983 1.29–1.70 mm ×30 (thin PVC 0.5 mm²). The family then runs 1.29–4.30 mm with no gap.\n" +
      "After the spools are measured (PHYSICAL-TODO, alfa-harness#23), note which size each wire uses in this entry.",
  },
  {
    id: "gt150-family-kit",
    item: "GT 150 family — terminals + seals + cavity plugs (consolidated for dl + sw3)",
    qty: "see breakdown below",
    category: "consumable",
    reason: "GT 150 needs its OWN terminals + seals — not interchangeable with the GT 280 stock (different 1.5 mm tab width, smaller crimp). Consolidated 2026-06-01 to cover the much-expanded GT 150 footprint: sw3 (10-way) + wa (4-way) + 5 per-gauge connectors (3× 8-way, 1× 6-way, 1× 4-way) + the 2× 14-way bh2 firewall pairs + 3× 2-way service-breaks (brake/reverse/spare). Most connector KITS ship with their own terminals + seals (cavity count = contact count), so the bulk draw is already covered — this entry tops up the consumables that DON'T ship in kits (loose terminals for any non-kit pair, spare cavity plugs, and a safety margin). All GT 150 connectors in the build are 22-20 AWG (signal) except the 3 firewall low-gauge wires (w-int-feed, w-park-override-fr/rear), which are 20 AWG TXL and crimp cleaner on the 18-16 AWG barrel (15326269/67) — see the suggestion. NOTE (design review L2): GT-150 signal circuits use 0.5 mm²/20 AWG design-gauge wire (the `signal` gaugeClass) to fit these 22-20 barrels — NOT the 0.75 mm²/18 AWG spade-tier (tier S); see the tier-S carve-out in zones.ts.",
    suggestion:
      "Mouser top-up items (GT 150 family — kits cover most of the per-connector counts; this covers loose stock + spares + the low-gauge variants):\n" +
      "  20× Aptiv 15326268 (GT 150 22-20 AWG MALE sealed terminal, tin) — top-up + 20% margin\n" +
      "  20× Aptiv 15326266 (GT 150 22-20 AWG FEMALE sealed terminal, tin)\n" +
      "  6× Aptiv 15326269 (GT 150 18-16 AWG MALE sealed terminal — for the 3 low-gauge firewall wires + 3 spare; sub w-int-feed / w-park-override-fr/rear which are 20 AWG but crimp cleaner on the 18-16 barrel)\n" +
      "  6× Aptiv 15326267 (GT 150 18-16 AWG FEMALE sealed terminal)\n" +
      "  40× Aptiv 15366022 (GT 150 GREEN cable seal, seals wire OD 1.40-1.90 mm — confirm against actual wire OD; switch to a smaller-range seal, e.g. 15366021, if your wire is thinner). Also covers the 3 low-gauge firewall wires (w-int-feed, w-park-override-fr/rear) which are 20 AWG TXL — OD ~1.8 mm lands at the TOP EDGE of green's 1.40-1.90 mm range, so it still seals but with little margin; a fatter-OD wire (>1.9 mm) would need the NEXT SIZE UP seal, not green.\n" +
      "  10× Aptiv 15305171 (GT 150 cavity plug — covers spares across all 7 GT 150 connectors with 2 spare; same PN already used in per-gauge entries above)\n" +
      "TOOL NOTE: the IWISS IWC-1424B crimper on the bench covers GT 150 22-20 + 18-16 AWG (Metri-Pack 150) AND GT 280 22-20 + 18-16 + 14-12 (Metri-Pack 280). No new crimper needed.",
  },
  // gauge-connectors (OLD 6-way GT 280) — SUPERSEDED 2026-06-01 by the per-gauge
  // GT 150 connector refactor (task #39). The 2× 6-way GT 280 pairs from order
  // 280336112 (15326640 + 13521467) are NOW SPARES — see `spare-inventory` at the
  // bottom of bomGaps. New gauge connectors are GT 150 (3× 8-way + 1× 6-way +
  // 1× 4-way) per the `per-gauge-connectors` entry above.
  // relay-base-extra — RESOLVED via order 280336112 (1× extra 301-1A-C-R1
  // SPST). The 7 SPST now owned cover all current allocations including the
  // deferred washer relay (rly-washer moved into washer-adapter module 2026-06-01
  // but still uses the same SPST).
  // instr-dimmer — superseded by the `instr-pwm-module` entry above (the
  // dim-adapter sub-module + dl connector were dropped in the 2026-05-31 PWM
  // refactor, then the OR-junction moved inside the sw3 cluster 2026-06-01).
  {
    id: "washer",
    item: "Electric washer pump + period-correct dash push button (DEFERRED install)",
    qty: "1 pump + 1 button",
    category: "component",
    reason:
      "The factory foot pump is retired; the rebuild fits a modern electric washer pump, relay-driven (see the +1 SPST above) so the visible dash button stays period-correct and carries no load. Provisioned + capped in the harness now; fit the pump + button later (plug-in). The pump is ~2–4 A on the wiper/washer fuse.",
    suggestion: "Any 12 V universal washer pump (~$8); a period-correct momentary push button to match the dash. Not Mouser — restoration/accessory supplier.",
  },
  {
    id: "accessory",
    item: "USB-C PD fast-charge converter + Bluetooth-amp stereo",
    qty: "1 each",
    category: "component",
    reason:
      "Dash accessory circuit (ignition-switched, f-ign-3): a 12 V → USB-C PD converter for fast charging, plus a Bluetooth amplifier/head unit (no memory lead — it's key-on). Both user-supplied; the harness gives one ign-switched 12 V feed + ground at the dash, and the stereo jumpers off the USB feed.",
    suggestion: "Any 12 V USB-C PD converter (~20–60 W); a compact 12 V Bluetooth amplifier with USB jack. Not Mouser — general / automotive accessory supplier.",
  },
  // (led-flasher entry removed 2026-05-28 — superseded by flasher-iso280 below.
  // The flasher moved from external mount into rtmr-const cavity 5; the Bussmann
  // NO-762-LED is the chosen socket-mount part.)
  // --- Specialty tools (one-time; not consumed in the harness) ---------------
  {
    id: "tool-mp280-crimp",
    item: "Metri-Pack 280 crimp tool (open-barrel, double-crimp: wire + seal)",
    qty: "1",
    category: "tool",
    reason:
      "The whole car is on MP280 terminals — every connector/block/relay end needs a proper open-barrel crimp (core + seal). A generic insulated-terminal crimper won't do it right.",
    suggestion: "An open-barrel ratchet crimper sized for MP280 (≈0.3–3 mm² / 22–12 AWG), e.g. an IWISS/Engineer PA-style with open-barrel dies.",
  },
  {
    id: "tool-term-release",
    mouser: [{ pn: "829-12094429", qty: 1 }],
    item: "Terminal release (extraction) tool — Metri-Pack 280, GT 280 and GT 150",
    qty: "1 (+1 GT-specific only if the first does not release the GT terminals)",
    category: "tool",
    reason: "To back terminals out of GT 150 / GT 280 / MP280 cavities cleanly when fixing a mis-pin or re-pinning the bulkheads — you will need this. Until 2026-12-01 only a 2.8 mm tool was named, so GT 150 had none (audit N11, #31).",
    suggestion: "829-12094429 Aptiv 12094429 — sold for Metri-Pack 150/280, GT 150 and GT 280 (fit list from two resellers, not an Aptiv document); Mouser NO 4 430 in stock, ~kr 103 (2026-12-01). Fallback: 829-15315247 Aptiv GT-series tool, ~kr 504 (189 in stock), or the Rennsteig 680-15315247 equivalent (~USD 32, Waytek). Do NOT buy 15381651 (Micro 064 terminals).",
  },
  {
    id: "tool-lug-crimp",
    item: "Heavy-lug crimper (hex / hydraulic) for ring terminals",
    qty: "1",
    category: "tool",
    reason: "The battery/starter/ground-hub rings are 6–25 mm² — too big for the MP280 crimper. Needs a proper lug crimper.",
    suggestion: "Hex or hydraulic lug crimper covering 6–25 mm² (10–4 AWG).",
  },
  {
    id: "tool-indent-crimp",
    item: "Indent / dot crimper for CLOSED-barrel non-insulated rings and butt splices (≈0.5–6 mm²)",
    qty: "1",
    category: "tool",
    reason:
      "The ring terminals (≤6 mm²) and the butt splices in the terminations list are closed-barrel. The open-barrel IWC-1424B folds wings; it cannot crimp a closed barrel. Split out of the spade-ring-terminal-family line 2026-11-30, when that line left the spreadsheet (its quantities are now derived per wire end in terminations.ts).",
    suggestion: "A plier-type indent crimper for non-insulated terminals (~$20–30, hardware/auto-electrical supplier).",
  },
  {
    id: "tool-open-barrel-large",
    item: "Large open-barrel crimper (to ~6 mm²) for the 12-10 AWG fastons",
    qty: "1",
    category: "tool",
    reason:
      "170224-2 (15-10 AWG, the 2.5 mm² 6.3 mm receptacle) and 62253-2 (14-10 piggyback) have barrels sized past the IWC-1424B die. Use this tool, or pull-test each 2.5 mm² crimp made with the 1424B. Split out of spade-ring-terminal-family 2026-11-30.",
    suggestion: "e.g. IWISS SN-58B (~$25–30) or another open-barrel ratchet with a 4–6 mm² die.",
  },
  {
    id: "tool-label",
    item: "Dymo Rhino label printer (heat-shrink cartridges)",
    qty: "1",
    category: "tool",
    reason: "One wire colour throughout — the printed heat-shrink labels ARE the wire identity. The printer is the tool; the cartridges are the consumable (in the loom line).",
    suggestion: "Dymo Rhino 4200/5200/6000 with IND heat-shrink tube cartridges in the gauges you use.",
  },
  {
    id: "tool-heatgun",
    item: "Heat gun + automotive wire strippers + a multimeter / test light",
    qty: "1 each",
    category: "tool",
    reason: "Heat gun for the Dymo shrink labels + adhesive heat-shrink; strippers for clean cuts; a meter/test light to verify each circuit against its build sheet as you bring it up.",
    suggestion: "Any decent heat gun; auto-stripper; a basic DMM or a 12 V test light.",
  },
  // diodes-signal — RESOLVED via order 280336112 (10× 1N4007G). Covers the 6
  // in-use signal diodes (hazard→turn ×2, turn tell-tale ×2, fan-gate ×2) + 4
  // spares.
  // diodes-park-iso — RESOLVED via order 280336112 (5× 1N5822 Schottky).
  // Covers the 2 in-use park-override Schottky diodes + 3 spares.
  {
    id: "flasher-iso280",
    item: "Bussmann NO-762-LED electronic flasher (ISO-280 socket mount)",
    qty: "2 (1 fitted in rtmr-const cavity 5 + 1 glovebox spare) — ~£20",
    category: "component",
    reason:
      "Committed 2026-05-28: the LED flasher moves OFF the external bracket and INTO rtmr-const cavity 5. Drop-in for an ISO-280 relay socket — same 4 pins, 2.8 mm spades. Buy 2: one fitted, one identical spare in the glovebox so a roadside failure is a 30-second swap (the same socket that takes any other ISO-280 relay). Pick the -LED variant unconditionally even with current incandescent indicators — it's load-independent so it'll flash either way, and forward-compatibility with an eventual LED-indicator swap costs nothing extra.",
    suggestion: "Mouser doesn't list the -LED variant in normal search (2026-05-28 — would need a special-order call). Direct alternates: Crimp Supply (US, crimpsupply.com), ozautoelectrics (AU). The plain NO.762 IS at Mouser BUT MUST NOT be substituted here: it sees only relay-coil current (~150-600 mA) in our setup, and the non-LED variant's minimum-current threshold is sized for incandescent bulb loads — risk of no-flash or hyperflash. Spec: 4-pin 2.8 mm ISO-280, 8-14 VDC operating, 162 W max (12.6 A), electronic / load-independent.",
  },
  // term-16-14 — RESOLVED via order 280336112 (12129409-L × 25, MP280 sealed
  // female at the 1.5 mm² / 16-14 AWG tier).
  // gt280-female-terms — RESOLVED via order 280336112: 15304718-L × 60 (22-20),
  // 15304719-L × 25 (18-16), 15304720-L × 10 (14-12) — covers all three tiers
  // of GT 280 female terminals for the bulkhead-plug female halves.
  // gt280-seals — RESOLVED via order 280336112: 15366065 × 125 (orange 22-20),
  // 15366066 × 50 (yellow 18-16), 15366067 × 25 (tan 14-12).
  // gt280-tpa — PARTIALLY RESOLVED via order 280336112 for 6-way (15436198 × 2),
  // 10-way (15430900 × 2), and 12-way spares (15436200 × 2 added to the 6 in
  // stock = 8). 8-way TPA entry SUPERSEDED 2026-06-02: bh3 was upgraded from 8-way
  // → 12-way during the 2026-05-31 firewall/bulkhead refactor, so no 8-way TPA is
  // needed anywhere in the current design. The owned 8-way pair (15326655/54) is
  // now glovebox spare — see spare-inventory.
  // --- Future brake-redundancy + brake-failure warning parts (provisioned in harness; buy when fitted) ---
  {
    id: "brake-switch-2",
    item: "Second hydraulic brake-light pressure switch (parallel redundancy — FUTURE)",
    qty: "1",
    category: "component",
    reason:
      "Period-correct safety redundancy: factory 105/115 wires TWO hydraulic pressure switches in parallel on the master cylinder so a single brake-circuit failure doesn't kill the brake lamps. Harness is pre-provisioned (jumper wires w-brake-in-2 + w-brake-out-2 already routed, sealed-capped at the future switch end). When the master cylinder is rebuilt / refitted, buy this switch and plug it in — no harness mods needed.",
    suggestion: "Standard automotive hydraulic pressure switch — Mecatecno / FAE / Hella ~5 bar, 2-spade. Confirm thread + pressure rating against your master cylinder's spare port.",
  },
  {
    id: "brake-failure-warning",
    item: "Brake-failure warning lamp + master-cylinder differential pressure switch (FUTURE)",
    qty: "1 + 1",
    category: "component",
    reason:
      "Period-correct brake-failure warning. A differential pressure switch in the master cylinder closes when one of the two hydraulic circuits loses pressure, lighting a red warning lamp on the dash. Harness pre-provisions all three new wires (w-wlbrake-feed daisy off wl-charge, w-wlbrake-sense across bh1, w-brakediff-gnd to engine ground). Bh1 is now at its 20-wire budget — adding more here would push it to a third plug.",
    suggestion: "Lamp: Veglia 24 mm red lens (period-correct) or modern LED equivalent matching the existing dash bezel. Diff switch: matches the brake-master-cylinder port — confirm part number when the master cylinder is in hand.",
  },
  {
    id: "spare-inventory",
    item: "SPARES — owned parts NOT allocated to the current build (after 2026-06-01 audit)",
    qty: "see breakdown",
    category: "component",
    reason:
      "Audit 2026-06-01 (task #43) identified these items as surplus to current build needs. They came in from earlier orders for designs that later got refactored away (gauge connectors switched GT 280 → GT 150 per task #39; bh1 went 2× 10-way → 2× 12-way → 1× 12-way per the 2026-06-01 firewall refactor; bh3 was upgraded from 8-way → 12-way). Not dead weight — most have field-replacement / future-expansion value. Knowing what's surplus prevents accidentally re-ordering items we already have.",
    suggestion:
      "HOUSINGS (full pairs sitting idle):\n" +
      "  1 pair × 10-way GT 280 sealed (15326661 male + 15326660 female) — leftover from the 2026-05-31 bh1 upgrade to 12-way; could become a spare front- or rear-clip pair if topology ever shifts that way\n" +
      "  1 pair × 8-way GT 280 sealed (15326655 male + 15326654 female) — leftover from the 2026-05-31 bh3 upgrade to 12-way after the Veglia bi-metal added the 2nd fuel-loop wire\n" +
      "  2 pairs × 6-way GT 280 sealed (15326640 male + 13521467 female) — leftover from the per-gauge GT 280 architecture (speedo + tach used to be 6-way GT 280; now both are 8-way GT 150 per task #39). FUTURE USE: could become device-side connectors at any 5-6 wire device.\n" +
      "\nTPAs:\n" +
      "  2× 10-way GT 280 TPA (15430900) — match the spare 10-way pair\n" +
      "  2× 6-way GT 280 TPA (15436198) — match the spare 6-way pairs\n" +
      "\nTERMINALS (surplus over current build + 20% margin):\n" +
      "  ~12× GT 280 18-16 AWG male — only 13 needed for build, have 25\n" +
      "  ~44× GT 280 14-12 AWG male — only 6 needed, have 50 (the 15304730-L 'either-or' order doubled this tier)\n" +
      "  ~19× GT 280 22-20 AWG female — only 41 needed, have 60\n" +
      "  ~12× GT 280 18-16 AWG female — only 13 needed, have 25\n" +
      "  ~4× GT 280 14-12 AWG female — only 6 needed, have 10\n" +
      "\nSEALS (surplus):\n" +
      "  ~43× orange 22-20 GT 280 cable seal (have 125, need 82)\n" +
      "  ~24× yellow 18-16 GT 280 cable seal (have 50, need 26)\n" +
      "  ~13× tan 14-12 GT 280 cable seal (have 25, need 12)\n" +
      "\nALL OF THE ABOVE: keep as glovebox / build spares. Not in the active shopping list because no purchase is needed.",
  },
];

// ---------------------------------------------------------------------------
// Terminal-by-gauge — the IDEAL MP280 terminal range for each recommended wire
// gauge, mirroring the wire-tier approach (ideal size, consolidated per gauge).
// Heavy feeds (6 / 25 mm²) don't go in a connector — they're rings on studs.
// ---------------------------------------------------------------------------
export interface TerminalSpec {
  mm2: number;
  awg: string;
  femalePn?: string;
  malePn?: string;
  owned: boolean;
  ownedF?: number; // owned female count (from the invoices)
  ownedM?: number; // owned male count
  isRing?: boolean;
  note?: string;
}

export const terminalByGauge: TerminalSpec[] = [
  { mm2: 0.5, awg: "22-20", femalePn: "12110846" /* sealed; the owned 12110843-L is UNSEALED (2026-12-01) */, malePn: "15304730-L", owned: true, ownedF: 50, ownedM: 50, note: "Signal wires (20 AWG / 0.5 mm²) — 22-20 AWG terminal covers them. Male bumped to 50 in order 280336112." },
  { mm2: 0.75, awg: "18-16", femalePn: "12110847-L", malePn: "15304731-L", owned: true, ownedF: 50, ownedM: 25 },
  { mm2: 1.5, awg: "16-14", femalePn: "12129409-L", malePn: "16-14 male (confirm)", owned: true, ownedF: 25, ownedM: 0, note: "Female 12129409-L now in stock (25 from order 280336112). Male side at this gauge still TBD — confirm need based on final pin assignments." },
  { mm2: 2.5, awg: "14-12", femalePn: "12110845-L", malePn: "15304732" /* sealed; the owned 15304724-L is UNSEALED (2026-12-01) */, owned: true, ownedF: 25, ownedM: 0 },
  { mm2: 6, awg: "—", owned: false, isRing: true, note: "Ring terminal on a stud — not a connector terminal." },
  { mm2: 25, awg: "—", owned: false, isRing: true, note: "Ring terminal on a stud (battery/starter/ground hub)." },
];
