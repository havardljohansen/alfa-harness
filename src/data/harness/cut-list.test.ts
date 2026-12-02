// alfa-harness#28: the schedule is a cut list — one row per physical piece.
import { describe, it, expect } from "vitest";
import { resolvedWires } from "./index";
import { harnessModules } from "./modules";
import { allPieces, piecesOf, wireCutMm, JUMPER_MM } from "./cut-list";
import { isBuiltWire, orderLines, terminationsNeeded } from "./terminations";
import { INLINE_BREAKS } from "./pin-lock";

const built = resolvedWires.filter(isBuiltWire);
const pieces = allPieces.filter((p) => !p.wire.future);

describe("cut list: one row per physical piece (#28)", () => {
  it("every built wire gives 1 + (connectors crossed) pieces, and every piece has a module", () => {
    const ids = new Set(harnessModules.map((m) => m.id));
    for (const w of built) expect(piecesOf(w).length, w.label).toBe(1 + (w.via?.length ?? 0));
    expect(pieces.filter((p) => !ids.has(p.module)).map((p) => `${p.wire.label} ${p.n}/${p.of}`)).toEqual([]);
  });

  it("the pieces the old schedule lost are on a sheet (CHG.L dashboard, FUEL.LOOP.OUT main loom)", () => {
    const mods = (label: string) => pieces.filter((p) => p.wire.label === label).map((p) => p.module);
    expect(mods("CHG.L")).toEqual(["main-loom", "dashboard"]);
    expect(mods("FUEL.LOOP.OUT")).toEqual(["dashboard", "main-loom", "rear-boot"]);
    expect(mods("LOW.FUEL.SIG")).toEqual(["rear-boot", "main-loom", "dashboard"]);
  });

  it("RTMR busbar links are not pieces and are not in the order", () => {
    const internal = resolvedWires.filter((w) => w.label === "(internal)");
    expect(internal.length).toBeGreaterThan(0);
    expect(allPieces.some((p) => p.wire.label === "(internal)")).toBe(false);
    const ordered = new Set(terminationsNeeded().flatMap((l) => l.wireIds));
    expect(internal.filter((w) => ordered.has(w.id)).map((w) => w.id)).toEqual([]);
  });

  it("at each connector crossed, the two pieces meet in the same cavity with opposite genders, in different modules", () => {
    for (const w of built) {
      const ps = piecesOf(w);
      for (let i = 0; i < ps.length - 1; i++) {
        const [x, y] = [ps[i].b, ps[i + 1].a];
        expect(x.at, w.label).toBe(y.at);
        expect(x.cavity, `${w.label} at ${x.at}`).toBeTruthy();
        expect(x.cavity).toBe(y.cavity);
        expect(new Set([x.gender, y.gender]), `${w.label} at ${x.at}`).toEqual(new Set(["male", "female"]));
        if (!INLINE_BREAKS[x.at]) expect(ps[i].module, `${w.label} at ${x.at}`).not.toBe(ps[i + 1].module);
      }
    }
  });

  it("the cut list and the order list agree: each terminal PN is needed once per piece end that uses it", () => {
    const ends = new Map<string, number>();
    for (const p of pieces) for (const e of [p.a, p.b]) if (e.pn) ends.set(e.pn, (ends.get(e.pn) ?? 0) + 1);
    const terminalLines = orderLines().filter((o) => o.mfgPn && !/cable seal|cavity plug/i.test(o.what));
    expect(terminalLines.length).toBeGreaterThan(10);
    for (const o of terminalLines) expect(ends.get(o.mfgPn) ?? 0, o.mfgPn).toBe(o.need);
    for (const pn of ends.keys()) expect(terminalLines.some((o) => o.mfgPn === pn), pn).toBe(true);
  });

  it("every piece has a length, and an unmeasured single-piece wire is not marked measured", () => {
    for (const p of pieces) {
      expect(p.mm, `${p.wire.label} ${p.n}`).toBeGreaterThan(0);
      if (p.wire.lengthSource !== "measured" && p.of === 1) expect(p.measured).toBe(false);
    }
  });
  it("piece lengths: a cluster jumper is a jumper, and the pieces cover the whole wire", () => {
    for (const w of resolvedWires) {
      const ps = piecesOf(w);
      if (ps.length < 2 || ps.some((p) => p.measured)) continue;
      const sum = ps.reduce((s, p) => s + p.mm, 0);
      expect(sum, w.label).toBeGreaterThanOrEqual(wireCutMm(w));
    }
    // Fable review of #46: rtmr-front → bh4 is a jumper inside the front cluster, not half the wire.
    const lo = piecesOf(resolvedWires.find((w) => w.id === "w-hl-lo-L")!);
    expect(lo[0].mm).toBe(JUMPER_MM);
    expect(lo[1].mm).toBeGreaterThan(lo[0].mm);
  });
});

describe("cut list follow-ups from the #46 review (alfa-harness#52)", () => {
  it("findings 1, 3, 4: the wire meters per size are the sum of the pieces you cut, busbar links left out", async () => {
    const { tierTotals } = await import("./index");
    // Independent of isBuiltWire: every piece in the cut list, by its wire's size.
    const byTier = new Map<string, number>();
    for (const p of allPieces) byTier.set(p.wire.tierId, (byTier.get(p.wire.tierId) ?? 0) + p.mm);
    for (const t of tierTotals) expect(t.cutMm, t.tier.id).toBe(byTier.get(t.tier.id) ?? 0);
    expect(tierTotals.reduce((n, t) => n + t.count, 0)).toBe(resolvedWires.filter((w) => w.label !== "(internal)").length);
  });

  it("finding 2: ends with no part number (rings, picks) agree with the order list by kind and size", async () => {
    const { BUILD_GAUGE_MM2 } = await import("./index");
    const { awgBand, TERM_LABEL } = await import("./terminations");
    const ends = new Map<string, number>();
    for (const p of pieces)
      for (const e of [p.a, p.b]) {
        if (e.pn || e.kind === "splice") continue; // splices are counted per join, not per end (#22)
        const key = `${TERM_LABEL[e.kind]}|${awgBand(BUILD_GAUGE_MM2[p.wire.gaugeClass])}`;
        ends.set(key, (ends.get(key) ?? 0) + 1);
      }
    expect(ends.size).toBeGreaterThan(0);
    const lines = orderLines().filter((o) => !o.mfgPn && !/splice|cable seal|cavity plug/i.test(o.what));
    for (const o of lines) expect(ends.get(`${o.what}|${o.band}`) ?? 0, `${o.what} ${o.band}`).toBe(o.need);
    for (const k of ends.keys()) expect(lines.some((o) => `${o.what}|${o.band}` === k), k).toBe(true);
  });

  it("finding 5 (checked, not a defect): a single-piece wire at a connector component is on the side the connector rule gives", async () => {
    const { DEVICE_SIDE, FEMALE_TERMINALS_ON } = await import("./pin-lock");
    const { moduleOf } = await import("./modules");
    let checked = 0;
    for (const w of built) {
      const ps = piecesOf(w);
      if (ps.length !== 1) continue;
      for (const end of [w.from.component, w.to.component]) {
        if (!DEVICE_SIDE[end]) continue;
        const other = end === w.from.component ? w.to.component : w.from.component;
        const otherModule = w.module ?? moduleOf(other);
        const want = otherModule && DEVICE_SIDE[end].includes(otherModule) ? otherModule : FEMALE_TERMINALS_ON[end];
        expect(ps[0].module, `${w.label} at ${end}`).toBe(want);
        checked++;
      }
    }
    expect(checked).toBeGreaterThan(10);
  });
});
