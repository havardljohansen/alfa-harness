// =============================================================================
// Piece lengths (alfa-harness#28, #52) — the length of each physical piece of
// a wire, with no dependency on index.ts. cut-list.ts uses it for the rows,
// derive.ts for the wire totals per size, so the meters on the order are the
// sum of the pieces you cut (before #52 the totals used one band length per
// wire: 28 wires were short, and the 8 busbar links were counted).
// =============================================================================
import type { ResolvedWire } from "./types";
import { lengthBands } from "./zones";
import { legMm, END_ALLOWANCE_MM } from "./runs";

const bandCutMm = new Map(lengthBands.map((b) => [b.id, b.cutMm]));
const bandCutOf = (w: ResolvedWire) => bandCutMm.get(w.lengthBandId) ?? w.lengthMm;
export const round50 = (mm: number) => Math.ceil(mm / 50) * 50;

/** A piece with both ends in ONE measuring point (a cluster jumper, e.g.
 *  rtmr-front → bh4): members sit within ~150 mm of the point's centre, so up
 *  to 300 mm apart, plus the end allowance. An estimate — never cut from it. */
export const JUMPER_MM = round50(300 + END_ALLOWANCE_MM);

/** Cut length of a WHOLE wire: the band cut, or — until it is measured — the
 *  longer of the band cut and the top-view path (alfa-harness#21). */
export const wireCutMm = (w: ResolvedWire) => (w.lengthSource !== "measured" ? Math.max(bandCutOf(w), w.suggestedMm ?? 0) : bandCutOf(w));

/** RTMR busbar links: a factory busbar, nothing to cut. */
const isBusbarLink = (w: { label: string }) => w.label === "(internal)";

/** Length of each piece of a wire, in order from → to. Empty for a busbar link.
 *  Per piece: the tape run when measured, else its top-view suggestion, else
 *  (both ends in one point) a jumper estimate. Until every piece is measured,
 *  the unmeasured pieces are scaled up so the wire's pieces add up to at least
 *  the whole-wire cut (band floor, alfa-harness#21). */
export function pieceLengths(w: ResolvedWire): { mm: number; measured: boolean }[] {
  if (isBusbarLink(w)) return [];
  const places = [w.from.component, ...(w.via ?? []), w.to.component];
  const of = places.length - 1;
  const whole = wireCutMm(w);
  if (of === 1) return [{ mm: whole, measured: w.lengthSource === "measured" }];
  const legs = places.slice(0, -1).map((p, i) => legMm(p, places[i + 1]));
  const est = legs.map((l) => (l ? l.mm : JUMPER_MM));
  const fixed = est.reduce((s, mm, i) => s + (legs[i]?.measured ? mm : 0), 0);
  const loose = est.reduce((s, mm, i) => s + (legs[i]?.measured ? 0 : mm), 0);
  const need = whole - fixed;
  if (loose > 0 && need > loose) for (let i = 0; i < of; i++) if (!legs[i]?.measured) est[i] = round50((est[i] * need) / loose);
  return est.map((mm, i) => ({ mm, measured: !!legs[i]?.measured }));
}

/** Total cut length of a wire: the sum of its pieces. */
export const wireTotalCutMm = (w: ResolvedWire) => pieceLengths(w).reduce((s, p) => s + p.mm, 0);
