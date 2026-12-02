// =============================================================================
// Owned vs to-buy, per module (alfa-harness#6).
// -----------------------------------------------------------------------------
// `module.parts` in modules.ts is free text, so it cannot be matched to the
// owned stock. This file DERIVES each module's hardware from the model:
//   - fuse/relay blocks   → fuseBlocks[].partRef
//   - relays              → relays[].partRef
//   - inline diodes       → 1N5822 (Schottky) or 1N4007G, from the suggestion
//   - plug housings       → logical bulkheads: the FEMALE half goes to the
//                           module in FEMALE_TERMINALS_ON, the MALE half to
//                           the other module(s) that plug through it
//   - terminals and seals → the ends of this module's cut-list pieces
//
// Status is for the WHOLE build, not for one module: stock is one pool. A part
// is "owned" when the owned quantity covers the need of all modules together,
// else "to buy". Terminals and seals use the order list (need + 20 % + spares),
// so this page and /shopping cannot disagree.
// =============================================================================
import { fuseBlocks, relays } from "./relays";
import { diodes } from "./diodes";
import { ownedParts } from "./parts";
import { harnessModules, moduleConnectors } from "./modules";
import { logicalBulkheads, connectors, GT280_PN, OWNED_PAIRS } from "./connectors";
import { FEMALE_TERMINALS_ON } from "./pin-lock";
import { piecesForModule } from "./cut-list";
import { orderLines, type TermKind } from "./terminations";

export type BomStatus = "owned" | "to-buy" | "pick";

export interface ModuleBomLine {
  /** Manufacturer part number; empty when the part is still a pick on /shopping. */
  pn: string;
  what: string;
  /** Quantity this module needs. */
  qty: number;
  status: BomStatus;
  /** Whole-build pool: what all modules need and what is owned. */
  poolNeed?: number;
  poolOwned?: number;
  /** Quantity to buy for the whole build (from the order list for terminals). */
  poolBuy?: number;
}

/** Documented-only modules: the swap kit brings its own loom and parts. */
const DOC_ONLY = new Set(["engine-155ts"]);

const GT150_PN: Record<number, { m: string; f: string }> = {
  14: { m: "15326861", f: "15326856" },
  10: { m: "15326847", f: "15326842" },
  8: { m: "15326840", f: "15326835" },
  6: { m: "15397579", f: "15397577" },
  4: { m: "15487755", f: "15487756" },
};

const ownedQty = (pn: string) => ownedParts.filter((p) => p.mfgPn === pn).reduce((n, p) => n + p.qtyOwned, 0);

const diodePn = (suggestion?: string) => (/schottky|1N5822/i.test(suggestion ?? "") ? "1N5822" : "1N4007G");

interface Raw {
  module: string;
  pn: string;
  what: string;
  qty: number;
  /** Pool key for owned stock that is not counted per part number (housing pairs). */
  pool?: "terminal";
}

function hardware(): Raw[] {
  const out: Raw[] = [];
  const modOfBlock = new Map<string, string>();
  for (const m of harnessModules) for (const c of m.componentIds) modOfBlock.set(c, m.id);

  for (const b of fuseBlocks) {
    const m = modOfBlock.get(b.id);
    if (m) out.push({ module: m, pn: b.partRef, what: `Fuse/relay block (${b.id})`, qty: 1 });
  }
  for (const r of relays) {
    const m = modOfBlock.get(r.id) ?? (r.mountedIn ? modOfBlock.get(r.mountedIn) : undefined);
    if (m) out.push({ module: m, pn: r.partRef, what: `Relay (${r.id})`, qty: 1 });
  }
  for (const d of diodes) {
    const piece = piecesForModuleOfWire(d.onWire);
    if (piece) out.push({ module: piece, pn: diodePn(d.suggestion), what: `Diode (${d.id})`, qty: 1 });
  }
  for (const lb of logicalBulkheads) {
    const fam = lb.family ?? "gt280";
    const ways = lb.ways ?? 12;
    const table = fam === "gt280" ? GT280_PN : fam === "gt150" ? GT150_PN : undefined;
    const pns = table?.[ways];
    const plugs = Math.max(1, connectors.filter((c) => c.id === lb.id || c.id.startsWith(`${lb.id}-`)).length);
    const label = `${ways}-way ${fam === "gt280" ? "GT 280" : "GT 150"} housing`;
    const female = FEMALE_TERMINALS_ON[lb.id];
    const maleMods = Object.entries(moduleConnectors)
      .filter(([m, ids]) => ids.includes(lb.id) && m !== female && !DOC_ONLY.has(m))
      .map(([m]) => m);
    // An in-module break (sb-fuel) has both halves in the one module.
    if (maleMods.length === 0 && female) maleMods.push(female);
    if (female) out.push({ module: female, pn: pns?.f ?? "", what: `${label}, female half (${lb.id})`, qty: plugs });
    for (const m of maleMods) out.push({ module: m, pn: pns?.m ?? "", what: `${label}, male half (${lb.id})`, qty: plugs });
  }
  return out;
}

/** The module of the piece that carries an inline diode: its first piece. */
function piecesForModuleOfWire(wireId: string): string | undefined {
  for (const m of harnessModules) if (piecesForModule(m.id).some((p) => p.wire.id === wireId)) return m.id;
  return undefined;
}

function terminals(): Raw[] {
  const out: Raw[] = [];
  for (const m of harnessModules) {
    if (DOC_ONLY.has(m.id)) continue;
    const count = new Map<string, { what: string; n: number }>();
    const add = (pn: string, what: string) => {
      const c = count.get(pn) ?? { what, n: 0 };
      c.n += 1;
      count.set(pn, c);
    };
    for (const p of piecesForModule(m.id)) {
      if (p.wire.future) continue;
      for (const e of [p.a, p.b]) {
        add(e.pn, e.pn ? `Terminal ${e.kind}${e.gender ? ` ${e.gender}` : ""}` : `Terminal ${e.kind} (pick)`);
        if (e.seal && /^\d/.test(e.seal)) add(e.seal, "Cable seal");
      }
    }
    for (const [pn, c] of count) out.push({ module: m.id, pn: pn.startsWith("Terminal") ? "" : pn, what: c.what, qty: c.n, pool: "terminal" });
  }
  return out;
}

let cache: Map<string, ModuleBomLine[]> | undefined;

/** Every module's derived parts list, with whole-build owned/to-buy status. */
export function moduleBoms(): Map<string, ModuleBomLine[]> {
  if (cache) return cache;
  const raw = [...hardware(), ...terminals()];
  const order = new Map(orderLines().filter((o) => o.mfgPn).map((o) => [o.mfgPn, o]));
  const poolNeed = new Map<string, number>();
  for (const r of raw) if (r.pn) poolNeed.set(r.pn, (poolNeed.get(r.pn) ?? 0) + r.qty);
  const housingOwned = (pn: string) => {
    for (const [ways, p] of Object.entries(GT280_PN)) if (p.m === pn || p.f === pn) return OWNED_PAIRS[Number(ways)] ?? 0;
    return undefined;
  };

  cache = new Map();
  for (const m of harnessModules) cache.set(m.id, []);
  for (const r of raw) {
    let line: ModuleBomLine;
    if (!r.pn) {
      line = { pn: "", what: r.what, qty: r.qty, status: "pick" };
    } else if (r.pool === "terminal" && order.has(r.pn)) {
      const o = order.get(r.pn)!;
      line = { pn: r.pn, what: r.what, qty: r.qty, status: o.buy > 0 ? "to-buy" : "owned", poolNeed: o.needWithSpares, poolOwned: o.owned, poolBuy: o.buy };
    } else {
      const need = poolNeed.get(r.pn) ?? r.qty;
      const owned = housingOwned(r.pn) ?? ownedQty(r.pn);
      line = { pn: r.pn, what: r.what, qty: r.qty, status: owned >= need ? "owned" : "to-buy", poolNeed: need, poolOwned: owned, poolBuy: Math.max(0, need - owned) };
    }
    // Merge same-pn lines in one module (several relays of one type).
    const list = cache.get(r.module)!;
    const same = line.pn ? list.find((l) => l.pn === line.pn) : list.find((l) => !l.pn && l.what === line.what);
    if (same) {
      same.qty += line.qty;
      if (same.what !== line.what) same.what = mergeWhat(same.what, line.what);
    } else list.push(line);
  }
  return cache;
}

/** "Relay (rly-a)" + "Relay (rly-b)" → "Relay (rly-a, rly-b)". */
function mergeWhat(a: string, b: string): string {
  const ma = /^(.*) \((.*)\)$/.exec(a);
  const mb = /^(.*) \((.*)\)$/.exec(b);
  if (ma && mb && ma[1] === mb[1]) return `${ma[1]} (${ma[2]}, ${mb[2]})`;
  return a;
}

export const moduleBom = (moduleId: string) => moduleBoms().get(moduleId) ?? [];

// ---------------------------------------------------------------------------
// Crimp counts per module (alfa-harness#9). The owner's decision on #9
// (2026-12-01): keep the counts, drop the time estimate.
// Formula: one crimp per END of each built cut-list piece in the module
// (future wires are left out), grouped by terminal type. A butt splice
// counts once per wire end that goes into it.
// ---------------------------------------------------------------------------
export const CRIMP_SHORT: Record<TermKind, string> = {
  gt150: "GT 150",
  gt280: "GT 280",
  mp280: "MP 280",
  spade63: "6.3 faston",
  piggy63: "6.3 piggyback",
  spade48: "4.8 faston",
  piggy48: "4.8 piggyback",
  ring: "ring",
  splice: "splice",
};

export function crimpCounts(moduleId: string): { kind: TermKind; n: number }[] {
  const n = new Map<TermKind, number>();
  for (const p of piecesForModule(moduleId)) {
    if (p.wire.future) continue;
    for (const e of [p.a, p.b]) n.set(e.kind, (n.get(e.kind) ?? 0) + 1);
  }
  return [...n.entries()].map(([kind, c]) => ({ kind, n: c })).sort((a, b) => b.n - a.n);
}
