// alfa-harness#29: generated continuity and power-up sheets.
import { describe, it, expect } from "vitest";
import { resolvedWires } from "./index";
import { harnessModules } from "./modules";
import { piecesForModule } from "./cut-list";
import { simulate } from "./engine";
import { fuses } from "./fuses";
import { scenarios } from "./scenarios";
import { activeFuses, CIRCUIT_ORDER, continuitySheet, powerUpSheet, meets } from "./test-sheets";

describe("power-up sheet (#29)", () => {
  const sheet = powerUpSheet();

  it("every active fuse has a place in the circuit order, and the steps follow it", () => {
    expect(activeFuses.filter((f) => !CIRCUIT_ORDER.includes(f.circuit)).map((f) => f.id)).toEqual([]);
    const idx = sheet.steps.map((s) => CIRCUIT_ORDER.indexOf(s.fuse.circuit));
    expect(idx).toEqual([...idx].sort((a, b) => a - b));
    expect(sheet.steps.length).toBe(fuses.filter((f) => !f.future && f.ratingA > 0).length);
  });

  it("every running-harness scenario is reached once all fuses are in", () => {
    expect(sheet.never.map((s) => s.id)).toEqual([]);
  });

  it("a scenario is listed at the first fuse that makes it pass, not before", () => {
    const ids = activeFuses.map((f) => f.id);
    sheet.steps.forEach((st, i) => {
      for (const s of st.scenarios) {
        expect(meets(simulate({ ...s.state, blownFuses: ids.slice(i + 1) }), s.expect), s.id).toBe(true);
        expect(meets(simulate({ ...s.state, blownFuses: ids.slice(i) }), s.expect), s.id).toBe(false);
      }
    });
    const starter = sheet.steps.find((st) => st.scenarios.some((s) => s.id === "starter-relay"));
    expect(starter?.fuse.circuit).toBe("c-starting");
  });

  it("blownFuses with one id is the same as blownFuse", () => {
    const s = scenarios.find((x) => x.id === "starter-relay")!;
    const a = simulate({ ...s.state, blownFuse: "f-con-8" });
    const b = simulate({ ...s.state, blownFuses: ["f-con-8"] });
    expect([...a.live].sort()).toEqual([...b.live].sort());
  });
});

describe("continuity sheet (#29)", () => {
  it("every built piece of a module has an end-to-end beep row", () => {
    for (const m of harnessModules) {
      const pieces = piecesForModule(m.id).filter((p) => !p.wire.future);
      expect(continuitySheet(m.id).ends.length, m.id).toBe(pieces.length);
    }
  });

  it("a ground wire is never in the 'open to ground' list; a supply wire is", () => {
    const fc = continuitySheet("front-clip");
    const gndLabels = resolvedWires.filter((w) => !w.future && (w.from.component === "gnd-front" || w.to.component === "gnd-front")).map((w) => w.label);
    expect(gndLabels.length).toBeGreaterThan(0);
    for (const l of gndLabels) expect(fc.toGround.some((r) => r.a.startsWith(`${l}:`)), l).toBe(false);
    expect(fc.toGround.some((r) => r.a.startsWith("HL.LO.OUT.L:"))).toBe(true);
  });

  it("neighbour checks cover each plug the module crimps into", () => {
    const fc = continuitySheet("front-clip");
    expect(fc.neighbours.some((r) => r.a.startsWith("BH4 1") && r.b.startsWith("BH4 2"))).toBe(true);
    expect(fc.neighbours.every((r) => r.expect === "open" || r.note)).toBe(true);
  });
});
