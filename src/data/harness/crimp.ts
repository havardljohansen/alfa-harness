// =============================================================================
// Crimp table (alfa-harness#27) — strip length, crimp count, crimp height, tool
// and the pull test for every terminal part the model orders.
//
// Sources (research 2026-12-01, docs/crimp-data-2026-12-01.md):
//   Aptiv / Delphi crimp information sheets (Corsa Technic copies) for
//   Metri-Pack 280, GT 280 and GT 150; TE application specs 114-2036,
//   114-2082, 114-5084, 114-5023; USCAR-21 Rev 4 table 4.4.5A for pull-off.
// A `null` value means no source was found — measure or trial-crimp it; do not
// guess. None of the sheets are for silicone wire: trial-crimp before a module.
// =============================================================================

import { orderLines } from "./terminations";

/** USCAR-21 Rev 4 minimum pull-off force (N) by wire size (mm²). */
export const USCAR21_PULL_N: Record<number, number> = { 0.5: 75, 0.75: 90, 1.5: 150, 2.5: 210 };

export interface CrimpSpec {
  family: string;
  /** Strip length in mm, or null when no source gives one. */
  stripMm: number | null;
  /** What the wings close on. */
  crimps: "conductor + seal (seal on before stripping)" | "conductor + insulation";
  /** Conductor crimp height in mm per wire size, from the maker's sheet. */
  cchMm?: Partial<Record<number, string>>;
  /** Which tool. The owned IWISS IWC-1424B is an open-barrel ratchet rated to 14 AWG / 2.0 mm². */
  tool: string;
  source: string;
  note?: string;
}

const IWISS = "IWISS IWC-1424B (die position: try on a scrap first — not in any source)";
const LARGE = "Large open-barrel crimper (e.g. IWISS SN-58B) — the barrel is past the IWC-1424B";

export const CRIMP: Record<string, CrimpSpec> = {
  // --- Metri-Pack 280 sealed female (RTMR cavities) -----------------------
  "12110846": { family: "Metri-Pack 280 sealed", stripMm: 5.0, crimps: "conductor + seal (seal on before stripping)", cchMm: { 0.5: "1.20 ±0.03" }, tool: IWISS, source: "Delphi crimp validation 12110846" },
  "12110847-L": { family: "Metri-Pack 280 sealed", stripMm: 4.6, crimps: "conductor + seal (seal on before stripping)", cchMm: { 0.75: "1.50" }, tool: IWISS, source: "Delphi crimp validation 12110847 (FLRY-B)" },
  "12129409-L": { family: "Metri-Pack 280 sealed", stripMm: null, crimps: "conductor + seal (seal on before stripping)", cchMm: { 1.5: "1.80 (thin wall) / 1.65 (thick wall)" }, tool: IWISS, source: "Aptiv crimp information sheet 12129409" },
  "12110845-L": { family: "Metri-Pack 280 sealed", stripMm: null, crimps: "conductor + seal (seal on before stripping)", cchMm: { 2.5: "2.00 (thin wall) / 1.55 (thick wall)" }, tool: `${IWISS} — 2.5 mm² is above its 2.0 mm² rating: pull-test every crimp, or use the large open-barrel crimper`, source: "Aptiv crimp information sheet 12110845" },
  // --- GT 280 sealed (BH1/BH3/BH4/EM1, fc, SB-FUEL) ------------------------
  "15304730-L": { family: "GT 280 sealed male", stripMm: null, crimps: "conductor + seal (seal on before stripping)", cchMm: { 0.5: "1.10 (SAE) / 1.25 (FLRY)" }, tool: IWISS, source: "Aptiv crimp information sheet 15304730" },
  "15304731-L": { family: "GT 280 sealed male", stripMm: null, crimps: "conductor + seal (seal on before stripping)", cchMm: { 0.75: "1.25" }, tool: IWISS, source: "Aptiv crimp information sheet 15304731" },
  "15304732": { family: "GT 280 sealed male", stripMm: null, crimps: "conductor + seal (seal on before stripping)", cchMm: { 1.5: "1.60", 2.5: "1.90 (thin wall) / 1.85 (thick wall)" }, tool: `${IWISS}; 2.5 mm² is above its rating — pull-test every crimp`, source: "Aptiv crimp information sheet 15304732" },
  "15304718-L": { family: "GT 280 sealed female", stripMm: null, crimps: "conductor + seal (seal on before stripping)", tool: IWISS, source: "no crimp sheet found — use the 15304730 male values as a guide only", note: "UNVERIFIED crimp height" },
  "15304719-L": { family: "GT 280 sealed female", stripMm: null, crimps: "conductor + seal (seal on before stripping)", tool: IWISS, source: "no crimp sheet found — use the 15304731 male values as a guide only", note: "UNVERIFIED crimp height" },
  "15304720-L": { family: "GT 280 sealed female", stripMm: null, crimps: "conductor + seal (seal on before stripping)", tool: `${IWISS}; 2.5 mm² is above its rating — pull-test every crimp`, source: "no crimp sheet found — use the 15304732 male values as a guide only", note: "UNVERIFIED crimp height" },
  // --- GT 150 sealed (BH2, gauges, wa, sw3) ---------------------------------
  "15326266": { family: "GT 150 sealed female", stripMm: null, crimps: "conductor + seal (seal on before stripping)", cchMm: { 0.5: "1.10 (SAE) / 1.25 (FLRY)" }, tool: IWISS, source: "Aptiv crimp information sheet 15326266" },
  "15326267": { family: "GT 150 sealed female", stripMm: null, crimps: "conductor + seal (seal on before stripping)", cchMm: { 0.75: "1.25" }, tool: IWISS, source: "Aptiv crimp information sheet 15326267", note: "no validated row above 1.25 mm²" },
  "15326268": { family: "GT 150 sealed male", stripMm: null, crimps: "conductor + seal (seal on before stripping)", cchMm: { 0.5: "1.10 (SAE) / 1.25 (FLRY)" }, tool: IWISS, source: "Aptiv crimp information sheet 15326268" },
  "15326269": { family: "GT 150 sealed male", stripMm: null, crimps: "conductor + seal (seal on before stripping)", cchMm: { 0.75: "1.25" }, tool: IWISS, source: "Aptiv crimp information sheet 15326269", note: "no validated row above 1.25 mm²" },
  // --- TE FASTON receptacles and piggybacks --------------------------------
  "170187-2": { family: "FASTON 250 receptacle", stripMm: 5.59, crimps: "conductor + insulation", cchMm: { 0.5: "1.30 ±0.05", 0.75: "1.42 ±0.05" }, tool: `${IWISS} (TE names hand tool 90166-1)`, source: "TE 114-5084, 114-2036", note: "insulation wings need ≥ 2.29 mm insulation — thin silicone may not be gripped" },
  "42238-2": { family: "FASTON 250 receptacle", stripMm: null, crimps: "conductor + insulation", tool: `${IWISS} (TE names hand tool 189508-1, insulation 2.2–3.1 mm)`, source: "TE 114-2025 (strip length is on the applicator sheet; 114-2036 gives 5.59 or 6.40 mm for .250 18–14 AWG)" },
  "170224-2": { family: "FASTON 250 receptacle", stripMm: 4.5, crimps: "conductor + insulation", cchMm: { 2.5: "between 1.98 (2.0 mm²) and 2.23 (3.0 mm²)" }, tool: LARGE, source: "TE 114-5023" },
  "62274-1": { family: "FASTON 250 piggyback", stripMm: 5.08, crimps: "conductor + insulation", cchMm: { 0.5: "1.14–1.24", 0.75: "1.27–1.37" }, tool: IWISS, source: "TE 114-2082 (assumed 250 Economy type)" },
  "42806-2": { family: "FASTON 250 piggyback", stripMm: null, crimps: "conductor + insulation", tool: IWISS, source: "TE 114-2082 does not list this part" },
  "62253-2": { family: "FASTON 250 piggyback", stripMm: null, crimps: "conductor + insulation", tool: LARGE, source: "TE 114-2082 (assumed)" },
  "1217084-1": { family: "FASTON 187 receptacle", stripMm: 4.78, crimps: "conductor + insulation", tool: IWISS, source: "TE 114-2036", note: "insulation wings need ≥ 2.29 mm insulation — thin silicone may not be gripped" },
  "62228-1": { family: "FASTON 187 piggyback", stripMm: null, crimps: "conductor + insulation", tool: IWISS, source: "TE 114-2082 (assumed)", note: "range stops at 1.31 mm²; insulation ≥ 2.29 mm" },
};

/** The trial-crimp step done before the first module (#27, #33). */
export const TRIAL_CRIMP_STEPS = [
  "For EACH terminal part in the crimp table: crimp 5 on scrap pieces of the real wire, with the real seal where the table says so.",
  "Measure the conductor crimp height with a caliper (1 mm from the end of the barrel) and compare with the table.",
  "Look at each crimp: a small bellmouth at the wire end, conductor strands just visible past the barrel (brush), insulation or seal inside the rear wings, no strands outside the barrel.",
  "Pull-test each one to the USCAR-21 minimum for the wire size (0.5 mm² 75 N · 0.75 mm² 90 N · 1.5 mm² 150 N · 2.5 mm² 210 N) — a luggage scale is enough. A crimp that pulls out fails.",
  "Insert one into a real housing cavity: a too-wide seal crimp will not enter, or the TPA will not close.",
  "Write the die position and strip length that passed into this table, then start the pilot module (#33).",
];

export interface CrimpRow {
  pn: string;
  mm2: number;
  ends: number;
  spec?: CrimpSpec;
  pullN?: number;
  cch?: string;
}

/** One row per terminal part × wire size the model needs, joined with CRIMP. */
export function crimpRows(): CrimpRow[] {
  const rows: CrimpRow[] = [];
  for (const o of orderLines()) {
    // Skip seals and plugs (not crimped). Not /seal/: "Metri-Pack 280 SEALed female" is a terminal.
    if (!o.mfgPn || !o.need || /cable seal|cavity plug/i.test(o.what)) continue;
    const sizes = [...o.band.matchAll(/\(([\d.]+) mm²\)/g)].map((m) => Number(m[1]));
    for (const mm2 of sizes.length ? sizes : [NaN]) {
      const spec = CRIMP[o.mfgPn];
      rows.push({ pn: o.mfgPn, mm2, ends: sizes.length > 1 ? NaN : o.need, spec, pullN: USCAR21_PULL_N[mm2], cch: spec && spec.cchMm ? spec.cchMm[mm2] : undefined });
    }
  }
  return rows;
}
