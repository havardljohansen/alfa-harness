// =============================================================================
// Every wire END → exactly one termination, sized by the wire's build gauge.
// -----------------------------------------------------------------------------
// WHY (alfa-harness#4, 2026-11-30): the old tally in index.ts counted every end
// that was not a block, relay, battery or ground as a "spade" — including the
// GT 150 gauge connectors, EM1 and SW3 — and never split spades by wire gauge.
// The owned 6.3 / 4.8 mm receptacles only take 22–18 AWG (0.5–0.75 mm²), so the
// 1.5 mm² and 2.5 mm² spade ends had nothing to crimp onto and the shopping
// page could not show it.
//
// Rules (first match wins), per END of each ACTIVE (non-future) wire:
//   stud    — battery posts, ground blocks/hub, engine block, master switch,
//             the distribution block, bussed-RTMR BUS / RELAY-BUS studs,
//             starter B+, alternator B+ and case ground → ring terminal
//   mp280   — any other cavity on an RTMR, or a relay/flasher mounted in one
//             → Metri-Pack 280 sealed female + seal
//   gt280 / gt150 — an end AT a boundary connector component (em1, fc, g-*-c,
//             sw3, wa) → that family's terminal + seal
//   splice  — an in-loom junction (jct-park-*, jct-turn-tell) → butt splice
//   spade48 — gauges, senders, warning lamps (small 4.8 mm tabs)
//   spade63 — everything else: lamps, switches, horns, motors, coil, relay
//             bases outside a block, sockets → 6.3 mm faston receptacle
// Plus, per bulkhead CROSSING (`via`): one male + one female terminal and two
// seals of the via connector's family.
//
// The tab sizes of the 1960s lamp holders, switches and senders are ASSUMED
// (PHYSICAL-TODO: check each device's tab width before ordering).
// =============================================================================
import { resolvedWires, nodesById, BUILD_GAUGE_MM2 } from "./index";
import { relays } from "./relays";
import { components } from "./components";
import { terminalGenderAt } from "./pin-lock";
import { logicalBulkheads, cavityPlugsNeeded } from "./connectors";

export type TermKind = "ring" | "mp280" | "gt280" | "gt150" | "splice" | "spade48" | "spade63" | "piggy48" | "piggy63";

export const TERM_LABEL: Record<TermKind, string> = {
  ring: "Ring terminal (stud)",
  mp280: "Metri-Pack 280 sealed female (RTMR / relay cavity)",
  gt280: "GT 280 terminal (boundary connector)",
  gt150: "GT 150 terminal (boundary connector)",
  splice: "Butt splice (in-loom junction)",
  spade48: "4.8 mm faston receptacle (gauge / sender / tell-tale tab)",
  spade63: "6.3 mm faston receptacle (lamp / switch / horn / motor tab)",
  piggy48: "4.8 mm PIGGYBACK faston (2nd/3rd wire on one tab)",
  piggy63: "6.3 mm PIGGYBACK faston (2nd/3rd wire on one tab)",
};

/** AWG band a crimp barrel must cover for a given build gauge. */
export function awgBand(mm2: number): string {
  if (mm2 <= 0.5) return "22-20 AWG (0.5 mm²)";
  if (mm2 <= 0.75) return "18 AWG (0.75 mm²)";
  if (mm2 <= 1.5) return "16-14 AWG (1.5 mm²)";
  if (mm2 <= 2.5) return "14-12 AWG (2.5 mm²)";
  if (mm2 <= 6) return "10 AWG (6 mm²)";
  // Battery and starter cables. Without these, a 25 mm² band read "25 mm²"
  // and the Mouser search text took the first word as the AWG ("25 AWG").
  if (mm2 <= 10) return "8 AWG (10 mm²)";
  if (mm2 <= 16) return "6 AWG (16 mm²)";
  if (mm2 <= 25) return "4 AWG (25 mm²)";
  if (mm2 <= 35) return "2 AWG (35 mm²)";
  return `${mm2} mm²`;
}

const STUD_COMPONENT_KINDS = new Set(["battery", "ground"]);
const STUD_COMPONENTS = new Set(["sw-master", "jct-front-pwr"]);
const STUD_TERMINALS = new Set(["BUS", "RELAY-BUS", "starter.B+", "alternator.B+", "alternator.g", "alternator-155.B+", "alternator-155.g", "starter-155.30"]);
// Every junction component is an in-loom butt splice (jct-park-*, jct-turn-*,
// jct-pos-ign, jct-wa-feed, jct-fa-gnd — #22). Derived from the kind, so a new
// junction is counted without a list edit.
const SPLICES = new Set(components.filter((c) => c.kind === "junction").map((c) => c.id));
const SMALL_TAB_KINDS = new Set(["gauge", "sender", "warning-light"]);

const relayHost = new Map(relays.map((r) => [r.id, r.mountedIn]));
const connectorFamily = new Map(logicalBulkheads.map((c) => [c.id, c.family ?? "gt280"]));

export function classifyEnd(component: string, terminal: string): TermKind {
  const node = nodesById.get(component);
  const kind = node?.kind ?? "";
  if (STUD_COMPONENT_KINDS.has(kind) || STUD_COMPONENTS.has(component)) return "ring";
  if (STUD_TERMINALS.has(terminal) || STUD_TERMINALS.has(`${component}.${terminal}`)) return "ring";
  if (kind === "fuse-block") return "mp280";
  const host = relayHost.get(component) ?? (node as { mountedIn?: string } | undefined)?.mountedIn;
  if (host && nodesById.get(host)?.kind === "fuse-block") return "mp280";
  if (kind === "connector") return connectorFamily.get(component) === "gt150" ? "gt150" : "gt280";
  if (SPLICES.has(component)) return "splice";
  if (SMALL_TAB_KINDS.has(kind)) return "spade48";
  return "spade63";
}

export interface TermLine {
  kind: TermKind;
  mm2: number;
  band: string;
  /** For connector terminals: "male" / "female" / "either" (end at a connector component — the half you crimp decides). */
  gender?: "male" | "female" | "either";
  count: number;
  seals: number;
  wireIds: string[];
}

/** An RTMR busbar link (RELAY-BUS → relay 86): a connection inside the block,
 *  not a wire. No piece to cut, no terminal to crimp (alfa-harness#28). */
export const isInternalLink = (w: { label: string }) => w.label === "(internal)";

/** A wire somebody cuts and crimps: active and not a busbar link. */
export const isBuiltWire = (w: { future?: boolean; label: string }) => !w.future && !isInternalLink(w);

/** Terminal kind of a built wire END.
 *  Device tabs that take more than one wire: the thickest wire gets the
 *  receptacle, every other wire on that tab a PIGGYBACK faston. */
let endKinds: Map<string, TermKind> | undefined;
/** Lazy: index.ts imports this module, so nothing here may read resolvedWires at load time. */
export function endKind(wireId: string, side: "from" | "to"): TermKind | undefined {
  endKinds ??= buildEndKinds();
  return endKinds.get(`${wireId}:${side}`);
}
function buildEndKinds(): Map<string, TermKind> {
  const m = new Map<string, TermKind>();
  const tabs = new Map<string, Array<{ key: string; mm2: number; kind: TermKind }>>();
  for (const w of resolvedWires) {
    if (!isBuiltWire(w)) continue;
    const mm2 = BUILD_GAUGE_MM2[w.gaugeClass];
    for (const [side, end] of [["from", w.from], ["to", w.to]] as const) {
      const key = `${w.id}:${side}`;
      const k = classifyEnd(end.component, end.terminal);
      m.set(key, k);
      if (k === "spade48" || k === "spade63") {
        const tab = `${end.component}.${end.terminal}`;
        tabs.set(tab, [...(tabs.get(tab) ?? []), { key, mm2, kind: k }]);
      }
    }
  }
  for (const ends of tabs.values()) {
    ends.sort((a, b) => b.mm2 - a.mm2);
    ends.forEach((e, i) => { if (i > 0) m.set(e.key, e.kind === "spade48" ? "piggy48" : "piggy63"); });
  }
  return m;
}

/** GT 280 cable seal PN by wire size; GT 150 is picked by cavity shape. */
export function gtSealPn(kind: "gt280" | "gt150", mm2: number): string {
  if (kind === "gt150") return "15366022";
  return mm2 <= 0.5 ? "15366065" : mm2 <= 1.5 ? "15366066" : "15366067";
}

/** Count of every termination the built harness needs, by kind × gauge (× gender for connectors). */
export function terminationsNeeded(): TermLine[] {
  const lines = new Map<string, TermLine>();
  const add = (kind: TermKind, mm2: number, wireId: string, gender?: TermLine["gender"], n = 1) => {
    const key = `${kind}|${mm2}|${gender ?? ""}`;
    const l = lines.get(key) ?? { kind, mm2, band: awgBand(mm2), gender, count: 0, seals: 0, wireIds: [] };
    l.count += n;
    if (kind === "mp280" || kind === "gt280" || kind === "gt150") l.seals += n;
    if (!l.wireIds.includes(wireId)) l.wireIds.push(wireId);
    lines.set(key, l);
  };
  // Every wire end at a junction meets the others in ONE butt splice. Counting
  // per end made a 4-wire join read as 4 splices (alfa-harness#22).
  const joins = new Map<string, Array<{ wireId: string; mm2: number }>>();
  for (const w of resolvedWires) {
    if (!isBuiltWire(w)) continue;
    const mm2 = BUILD_GAUGE_MM2[w.gaugeClass];
    for (const [side, end] of [["from", w.from], ["to", w.to]] as const) {
      const k = endKind(w.id, side)!;
      if (k === "splice") {
        joins.set(end.component, [...(joins.get(end.component) ?? []), { wireId: w.id, mm2 }]);
        continue;
      }
      // An end at a connector component (em1, fc, wa, sw3, gauge plugs): the
      // half it lands on decides the gender (pin-lock.ts, #24). Until then it
      // was "either", split half male / half female.
      add(k, mm2, w.id, k === "gt280" || k === "gt150" ? (terminalGenderAt(w, end.component, "") ?? "either") : undefined);
    }
    for (const v of w.via ?? []) {
      const fam = connectorFamily.get(v) === "gt150" ? "gt150" : "gt280";
      add(fam, mm2, w.id, "male");
      add(fam, mm2, w.id, "female");
    }
  }
  for (const ends of joins.values()) {
    if (ends.length < 2) continue;
    // A butt splice has two barrels, and each barrel takes the SUM of the
    // wires put into it. Split the ends between the two barrels (heaviest
    // first, each to the lighter barrel) and size the splice by the fuller
    // barrel. Sizing by the thickest single wire bought 16-14 splices for
    // 3 × 1.5 mm² joins (order check 2026-12-02).
    const barrels = [0, 0];
    for (const e of [...ends].sort((a, b) => b.mm2 - a.mm2)) barrels[barrels[0] <= barrels[1] ? 0 : 1] += e.mm2;
    const thickest = ends.reduce((a, b) => (b.mm2 > a.mm2 ? b : a));
    add("splice", Math.max(...barrels), thickest.wireId);
  }
  const order: TermKind[] = ["spade63", "piggy63", "spade48", "piggy48", "ring", "mp280", "gt280", "gt150", "splice"];
  return [...lines.values()].sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind) || a.mm2 - b.mm2 || (a.gender ?? "").localeCompare(b.gender ?? ""));
}

// =============================================================================
// Order list — need (+20 % crimp spares) vs owned → buy, per part number.
// =============================================================================
import { ownedParts } from "./parts";

export interface OrderLine {
  what: string;
  band: string;
  /** Manufacturer PN when one is chosen; empty = pick on Mouser (see `search`). */
  mfgPn: string;
  mouserPn: string;
  need: number;
  needWithSpares: number;
  owned: number;
  buy: number;
  /** Mouser search text when no PN is chosen yet. */
  search?: string;
  note?: string;
}

const SPARES = 1.2;

/** Extra parts bought as insurance for a model assumption no one has checked
 *  on the car yet. Added on top of need + 20 %. Remove the entry when the
 *  check is done. */
export const UNCONFIRMED_SPARES: Record<string, { qty: number; why: string }> = {
  // Owner's decision 2026-12-02: the blocks cannot be checked until late
  // December, and the order goes now.
  "12110846": {
    qty: 8,
    why: "+8 in case pin 86 on the bussed RTMRs (15306-2-2-4) has a rear cavity — the model says a factory busbar (PHYSICAL-TODO, alfa-harness#30)",
  },
};
const ownedQty = (pn: string) => ownedParts.find((p) => p.mfgPn === pn)?.qtyOwned ?? 0;
const TE_PNS = new Set(["42238-2", "1217149-1", "42806-2", "62253-2", "62228-1", "170224-2", "62274-1"]);
const mouserOf = (pn: string) =>
  ownedParts.find((p) => p.mfgPn === pn)?.mouserPn ?? (TE_PNS.has(pn) ? `571-${pn}` : /^\d/.test(pn) ? `829-${pn.replace(/-L$/, "")}` : "");

/** Candidate rings per wire size, by stud (pick ONE family once the studs are
 *  measured): the Panduit Pan-Term family already planned in parts.ts, or TE
 *  SOLISTRAND, which also has M8 holes and 25 mm² lugs. TE figures from the
 *  2026-11-30 shortlist (te.com); Mouser stock confirmed only for the 22-16 AWG
 *  TE group. Rings need tool-indent-crimp (25 mm²: tool-lug-crimp). */
function RING_SHORTLIST(mm2: number): string {
  if (mm2 <= 0.75) return "Shortlist: Panduit P18-10R-C (#10/M5) · P18-8R-C (#8) from the parts.ts ring family, or TE 34109 (M5) · 34113 (M6) · 2-34114-2 (M8), in stock on Mouser 2026-11-30.";
  if (mm2 <= 1.5) return "Shortlist: Panduit P14-10R-C (#10/M5) · P14-14R-C (M6), or TE 34123 (M5) · 34124 (M6) · 34125 (M8); TE Mouser stock unchecked.";
  if (mm2 <= 2.5) return "2.5 mm² is above the 18-14 AWG ring barrels (to 2.08 mm²) and below 12-10. TE 34123/34124/34125 and Panduit P14 are 16-14 / 18-14 — confirm 2.5 mm² fits, or use a 12-10 ring and pull-test.";
  if (mm2 <= 6) return "Shortlist: Panduit P10-10R-L (#10/M5) · P10-14R-L (M6), or TE 322455 (M5) · 33458 (M6) · 33459 (M8); TE Mouser stock unchecked.";
  return "Shortlist (TE lug, 4 AWG, Mouser stock unchecked): M6 33469 · M8 33115 · M10 33471. Needs a hex lug crimper with a 25 mm² die.";
}

/** Catalog wire range (mm²) of every SEALED connector terminal the model
 *  orders. Sources: Delphi Metri-Pack 280 catalog (280 tangless female
 *  terminals SEALED) and Aptiv GT 280 catalog (GT 280 male/female terminals
 *  sealed), read 2026-12-01. A test checks every wire end against it. */
export const SEALED_RANGE_MM2: Record<string, [number, number]> = {
  "12110846": [0.35, 0.5], "12110847-L": [0.75, 1.0] /* catalog 0.80-1.00; the Delphi crimp sheet validates 0.75 mm² FLRY-B */, "12129409-L": [1.0, 2.0], "12110845-L": [2.0, 3.0],
  "15304718-L": [0.35, 0.5], "15304719-L": [0.75, 1.0], "15304720-L": [1.5, 3.0],
  "15304730-L": [0.35, 0.5], "15304731-L": [0.75, 1.0], "15304732": [1.5, 3.0],
};

/** Part per (termination, gauge, gender). Gauges map onto crimp-barrel bands. */
export function partFor(kind: TermKind, mm2: number, gender?: "male" | "female"): { pn: string; search?: string; note?: string } {
  const thin = mm2 <= 0.5;
  switch (kind) {
    case "mp280":
      // Sealed tangless female, by the Delphi Metri-Pack 280 catalog (see
      // SEALED_RANGE_MM2). 12110843 is the UNSEALED 0.35-0.50 part — it was
      // used here until 2026-12-01; the sealed one is 12110846.
      if (mm2 <= 0.5) return { pn: "12110846" };
      if (mm2 <= 0.75) return { pn: "12110847-L" };
      if (mm2 <= 1.5) return { pn: "12129409-L" };
      if (mm2 <= 2.5) return { pn: "12110845-L" };
      return { pn: "", note: "6 mm² does not fit an MP-280 cavity — audit S3 (rly-ignmain), see PHYSICAL-TODO" };
    case "gt280":
      // Sealed GT 280 terminals by the Aptiv GT 280 catalog (SEALED_RANGE_MM2):
      // 0.35-0.50 / 0.75-1.00 / 1.50-3.00 mm². Until 2026-12-01 1.5 mm² wires were
      // on the 0.75-1.00 parts and the 1.5-3.0 male was 15304724 (UNSEALED).
      if (gender === "male") return { pn: thin ? "15304730-L" : mm2 <= 1.0 ? "15304731-L" : "15304732" };
      return { pn: thin ? "15304718-L" : mm2 <= 1.0 ? "15304719-L" : "15304720-L" };
    case "gt150":
      if (mm2 > 1.5) return { pn: "", note: "GT 150 tops out at 18-16 AWG" };
      if (gender === "male") return { pn: thin ? "15326268" : "15326269" };
      return { pn: thin ? "15326266" : "15326267" };
    // PNs below for the thicker fastons and the piggybacks come from the
    // parts.ts `spade-ring-terminal-family` entry (verified on Mouser 2026-07-28).
    case "spade63":
      if (mm2 <= 0.75) return { pn: "170187-2" };
      if (mm2 <= 1.5) return { pn: "42238-2" };
      // 42238-2 stops at 2.08 mm² (TE). 170224-2 is 15-10 AWG, 1.65-5.26 mm²
      // (te.com, checked 2026-11-30); Mouser stock seen 2026-11-30.
      return { pn: "170224-2", note: "barrel is past the IWC-1424B die — use tool-open-barrel-large, or pull-test each crimp" };
    case "spade48":
      if (mm2 <= 0.75) return { pn: "1217084-1" };
      return { pn: "1217149-1" };
    case "piggy63":
      // TE 62274-1: 6.35 mm piggyback, 22-18 AWG, 0.32-0.82 mm² (te.com,
      // checked 2026-11-30). The old "no thin piggyback exists" note was wrong.
      if (mm2 <= 0.75) return { pn: "62274-1" };
      if (mm2 <= 1.5) return { pn: "42806-2" };
      return { pn: "62253-2", note: "14-10 AWG barrel, past the IWC-1424B die — use tool-open-barrel-large, or pull-test each crimp" };
    case "piggy48":
      return { pn: "62228-1", note: "20-16 AWG; thin 0.51 mm rear tab — mate with a receptacle that accepts it" };
    case "ring":
      return { pn: "", search: `ring terminal non-insulated ${awgBand(mm2).split(" ")[0]} AWG`, note: `stud size per device — measure each stud first. ${RING_SHORTLIST(mm2)}` };
    case "splice":
      return { pn: "", search: `butt splice non-insulated ${awgBand(mm2).split(" ")[0]} AWG`, note: mm2 <= 1.5 ? "under adhesive heat-shrink. Shortlist: TE 31818 (22-16 AWG, 0.26-1.65 mm², verified at TE; Mouser stock unchecked); needs tool-indent-crimp" : "under adhesive heat-shrink" };
  }
}

export function orderLines(): OrderLine[] {
  const acc = new Map<string, OrderLine>();
  const push = (what: string, band: string, p: { pn: string; search?: string; note?: string }, n: number) => {
    const key = p.pn || `${what}|${band}`;
    const l = acc.get(key) ?? { what, band, mfgPn: p.pn, mouserPn: p.pn ? mouserOf(p.pn) : "", need: 0, needWithSpares: 0, owned: p.pn ? ownedQty(p.pn) : 0, buy: 0, search: p.search, note: p.note };
    l.need += n;
    if (band && !l.band.split(" + ").includes(band)) l.band = l.band ? `${l.band} + ${band}` : band;
    acc.set(key, l);
  };
  let mpSeals = 0;
  const gtSeals = new Map<string, number>();
  for (const t of terminationsNeeded()) {
    const genders: Array<["male" | "female" | undefined, number]> =
      t.gender === "either" ? [["male", Math.ceil(t.count / 2)], ["female", Math.floor(t.count / 2)]] : [[t.gender as "male" | "female" | undefined, t.count]];
    for (const [g, n] of genders) {
      if (!n) continue;
      const label = `${TERM_LABEL[t.kind]}${g ? ` — ${g.toUpperCase()}` : ""}`;
      push(label, t.band, partFor(t.kind, t.mm2, g), n);
    }
    if (t.kind === "mp280") mpSeals += t.seals;
    if (t.kind === "gt280" || t.kind === "gt150") {
      const pn = gtSealPn(t.kind, t.mm2);
      gtSeals.set(pn, (gtSeals.get(pn) ?? 0) + t.seals);
    }
  }
  for (const [pn, n] of gtSeals) {
    if (pn === "15366022") {
      // GT 150 seals come in two families by CAVITY SHAPE (Aptiv drawing
      // 12191225): round 4.0 mm (15366021 white 1.2-1.9, 15366060 blue
      // 1.86-2.4) and oval 4.0 x 3.2 mm (15366022 green 1.4-1.9, 15305351
      // yellow 1.7-2.1). Which one the owned housings have is not known, and
      // silicone 0.5 mm² is ~1.8-2.1 mm OD. So no blind buy of 160 green
      // seals: the cable-seal-assortment line stocks both families.
      push("GT 150 cable seal", "", { pn: "", note: "pick by cavity shape and wire OD — stocked by the cable-seal-assortment line (parts.ts)" }, n);
      continue;
    }
    push("GT 280 cable seal", "", { pn }, n);
  }
  const mpOwned = ["15324982", "15324981", "15324985"].reduce((s, pn) => s + ownedQty(pn), 0);
  const mp = { what: "Metri-Pack 280 cable seal (block cavities)", band: "sized by measured wire OD", mfgPn: "15324983 / 82 / 80 / 81", mouserPn: "", need: mpSeals, needWithSpares: 0, owned: mpOwned, buy: 0, note: "pick each size by measured wire OD: 15324983 1.29-1.70 · 15324985 1.60-2.15 · 15324982 2.03-2.85 · 15324980 2.81-3.49 · 15324981 3.45-4.30 mm; owned total is across sizes; the cable-seal-assortment line adds the missing sizes" };
  // Cavity sealing plugs for the empty GT cavities (#31). The MP-280 block
  // plugs (12010300) are counted by the front-RTMR population line.
  const plugs = cavityPlugsNeeded();
  const list = (r: Record<string, number>) => Object.entries(r).map(([k, v]) => `${k} ${v}`).join(", ");
  push("GT 280 cavity plug (empty cavities, both halves)", "", { pn: "15305170", note: `per connector: ${list(plugs.gt280.byConnector)}. White silicone, 5.8 mm cavity — Aptiv GT 280 catalog table; Mouser NO 43 107 in stock 2026-12-01` }, plugs.gt280.cavities);
  push("GT 150 cavity plug (empty cavities, both halves)", "", { pn: "15305171", note: `per connector: ${list(plugs.gt150.byConnector)}. Green; the GT 150 catalog gives a 4.0 mm round cavity — no source confirms it seals the OVAL cavity, so check the owned housings (PHYSICAL-TODO)` }, plugs.gt150.cavities);
  const lines = [...acc.values(), mp];
  for (const l of lines) {
    const extra = UNCONFIRMED_SPARES[l.mfgPn];
    l.needWithSpares = Math.ceil(l.need * SPARES) + (extra?.qty ?? 0);
    l.buy = Math.max(0, l.needWithSpares - l.owned);
    if (extra) l.note = l.note ? `${l.note}; ${extra.why}` : extra.why;
  }
  return lines;
}
