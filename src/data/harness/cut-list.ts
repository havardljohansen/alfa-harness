// =============================================================================
// Cut list (alfa-harness#28) — one row per PHYSICAL PIECE of wire.
// -----------------------------------------------------------------------------
// A wire that crosses a connector (`via`) is two or three pieces at the bench,
// each with its own length, its own module and its own terminal at each end.
// The old schedule showed one row per wire, put it only in the modules of its
// two END components, and so left 20 pieces (the dashboard part of CHG.L, the
// main-loom part of FUEL.LOOP.OUT, …) in no schedule at all.
//
// Rules:
//   - A piece runs between two consecutive places: from → each via → to.
//   - Its module: an end at a plain component → that component's module. An
//     end at a connector component (em1, fc, sw3, gauge plugs) → the device
//     module when the wire's other end is in it, else the loom half
//     (FEMALE_TERMINALS_ON). A piece between two bulkheads → the module on the
//     far side of the bulkhead it enters through.
//   - Each end has the terminal part, seal and cavity from the same functions
//     the order list uses (terminations.ts), so the two cannot disagree.
//   - RTMR busbar links ("(internal)") are not pieces: nothing to cut.
// =============================================================================
import { resolvedWires, nodesById, BUILD_GAUGE_MM2 } from "./index";
import { lengthBands } from "./zones";
import { moduleOf } from "./modules";
import { connectors, logicalBulkheads } from "./connectors";
import { FEMALE_TERMINALS_ON, DEVICE_SIDE, INLINE_BREAKS, terminalGenderAt } from "./pin-lock";
import { endKind, isInternalLink, partFor, gtSealPn, classifyEnd, type TermKind } from "./terminations";
import { legMm, END_ALLOWANCE_MM } from "./runs";

type Wire = (typeof resolvedWires)[number];

export interface PieceEnd {
  /** Component or connector id this end lands on. */
  at: string;
  /** Human name: "Horn L · 86" or "BH4". */
  name: string;
  kind: TermKind;
  gender?: "male" | "female";
  /** Terminal part number; empty when it is a "pick" line on the shopping list. */
  pn: string;
  seal?: string;
  /** "BH4-1·3" for a bulkhead cavity, "pin-3" at a connector component. */
  cavity?: string;
}

export interface Piece {
  wire: Wire;
  /** 1-based position along the wire, and how many pieces it has. */
  n: number;
  of: number;
  module: string;
  mm: number;
  /** True only when the length comes from a tape measurement. */
  measured: boolean;
  a: PieceEnd;
  b: PieceEnd;
}

const bandCutMm = new Map(lengthBands.map((b) => [b.id, b.cutMm]));
const bandCutOf = (w: Wire) => bandCutMm.get(w.lengthBandId) ?? w.lengthMm;
const round50 = (mm: number) => Math.ceil(mm / 50) * 50;
/** A piece with both ends in ONE measuring point (a cluster jumper, e.g.
 *  rtmr-front → bh4): members sit within ~150 mm of the point's centre, so up
 *  to 300 mm apart, plus the end allowance. An estimate — never cut from it. */
export const JUMPER_MM = round50(300 + END_ALLOWANCE_MM);

/** Cut length of a WHOLE wire: the band cut, or — until it is measured — the
 *  longer of the band cut and the top-view path (alfa-harness#21). */
export const wireCutMm = (w: Wire) => (w.lengthSource !== "measured" ? Math.max(bandCutOf(w), w.suggestedMm ?? 0) : bandCutOf(w));

const viaIds = new Set(logicalBulkheads.map((b) => b.id));
// Physical plug + cavity per (logical connector, wire label).
const cavityOf = new Map<string, string>();
for (const lb of logicalBulkheads)
  for (const c of connectors.filter((x) => x.id === lb.id || x.id.startsWith(`${lb.id}-`)))
    for (const p of c.pins) if (p.wireLabel) cavityOf.set(`${lb.id}|${p.wireLabel}`, `${c.id.toUpperCase()}·${p.pin}`);

/** The module on the far side of bulkhead `v`, entered from `from`. */
function acrossModule(v: string, from: string, next: string | undefined): string | undefined {
  const female = FEMALE_TERMINALS_ON[v];
  if (INLINE_BREAKS[v]) return from; // both halves in one module
  if (from !== female) return female;
  // Entered from the female (main-loom) side: the far side is the module the
  // next connector or component belongs to.
  if (next && viaIds.has(next)) return FEMALE_TERMINALS_ON[next] !== female ? FEMALE_TERMINALS_ON[next] : undefined;
  return next ? moduleOf(next) : undefined;
}

/** Module of the piece that touches wire end `comp`. */
function endModule(w: Wire, comp: string): string | undefined {
  if (DEVICE_SIDE[comp]) {
    const other = w.from.component === comp ? w.to.component : w.from.component;
    const otherModule = w.module ?? moduleOf(other);
    return otherModule && DEVICE_SIDE[comp].includes(otherModule) ? otherModule : FEMALE_TERMINALS_ON[comp];
  }
  return w.module ?? moduleOf(comp);
}

function componentEnd(w: Wire, side: "from" | "to"): PieceEnd {
  const end = w[side];
  const mm2 = BUILD_GAUGE_MM2[w.gaugeClass];
  const kind = endKind(w.id, side) ?? classifyEnd(end.component, end.terminal);
  const gender = kind === "gt280" || kind === "gt150" ? terminalGenderAt(w, end.component, "") : undefined;
  const part = partFor(kind, mm2, gender);
  return {
    at: end.component,
    name: `${nodesById.get(end.component)?.name ?? end.component} · ${end.terminal}`,
    kind,
    gender,
    pn: part.pn,
    seal: sealFor(kind, mm2),
    cavity: DEVICE_SIDE[end.component] || FEMALE_TERMINALS_ON[end.component] ? end.terminal : undefined,
  };
}

function viaEnd(w: Wire, v: string, mod: string, otherEnd: string /* the other end of THIS piece */): PieceEnd {
  const mm2 = BUILD_GAUGE_MM2[w.gaugeClass];
  const kind: TermKind = logicalBulkheads.find((b) => b.id === v)?.family === "gt150" ? "gt150" : "gt280";
  // A break inside one module: the piece toward the named device is its male pigtail.
  const gender = INLINE_BREAKS[v] ? (otherEnd === INLINE_BREAKS[v] ? "male" : "female") : FEMALE_TERMINALS_ON[v] === mod ? "female" : "male";
  return { at: v, name: v.toUpperCase(), kind, gender, pn: partFor(kind, mm2, gender).pn, seal: sealFor(kind, mm2), cavity: cavityOf.get(`${v}|${w.label}`) };
}

function sealFor(kind: TermKind, mm2: number): string | undefined {
  if (kind === "mp280") return "MP-280 seal by wire OD";
  if (kind === "gt280") return gtSealPn("gt280", mm2);
  if (kind === "gt150") return "GT 150 seal by cavity shape";
  return undefined;
}

/** Every piece of one wire, in order from → to. Busbar links give none. */
export function piecesOf(w: Wire): Piece[] {
  if (isInternalLink(w)) return [];
  const places = [w.from.component, ...(w.via ?? []), w.to.component];
  const of = places.length - 1;
  const modules: (string | undefined)[] = [];
  modules[0] = endModule(w, w.from.component);
  for (let i = 1; i < of; i++) modules[i] = modules[i - 1] && acrossModule(places[i], modules[i - 1]!, places[i + 1]);
  // The last piece is decided by its own end when that is unambiguous.
  if (of > 1) modules[of - 1] = endModule(w, w.to.component) ?? modules[of - 1];
  const whole = wireCutMm(w);
  // Per-piece length: the tape run when measured, else its top-view
  // suggestion, else (both ends in one point) a jumper estimate. Until every
  // piece is measured, the unmeasured pieces are scaled up so the wire's pieces
  // add up to at least the whole-wire cut (band floor, alfa-harness#21).
  const legs = places.slice(0, -1).map((p, i) => (of > 1 ? legMm(p, places[i + 1]) : undefined));
  const est = legs.map((l) => (l ? l.mm : JUMPER_MM));
  if (of > 1) {
    const fixed = est.reduce((s, mm, i) => s + (legs[i]?.measured ? mm : 0), 0);
    const loose = est.reduce((s, mm, i) => s + (legs[i]?.measured ? 0 : mm), 0);
    const need = whole - fixed;
    if (loose > 0 && need > loose) for (let i = 0; i < of; i++) if (!legs[i]?.measured) est[i] = round50((est[i] * need) / loose);
  }
  return places.slice(0, -1).map((p, i) => {
    const q = places[i + 1];
    const mod = modules[i] ?? "unassigned";
    const leg = legs[i];
    const mm = of === 1 ? whole : est[i];
    const measured = of === 1 ? w.lengthSource === "measured" : !!leg?.measured;
    const a = i === 0 ? componentEnd(w, "from") : viaEnd(w, p, mod, q);
    const b = i === of - 1 ? componentEnd(w, "to") : viaEnd(w, q, mod, p);
    return { wire: w, n: i + 1, of, module: mod, mm, measured, a, b };
  });
}

/** Every piece in the harness (future wires included, flagged by `wire.future`). */
export const allPieces: Piece[] = resolvedWires.flatMap(piecesOf);

export const piecesForModule = (moduleId: string) => allPieces.filter((p) => p.module === moduleId);
