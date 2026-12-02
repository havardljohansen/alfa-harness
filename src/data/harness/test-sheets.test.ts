// alfa-harness#29: generated continuity and power-up sheets.
import { describe, it, expect } from "vitest";
import { resolvedWires } from "./index";
import { harnessModules } from "./modules";
import { piecesForModule } from "./cut-list";
import { simulate } from "./engine";
import { fuses } from "./fuses";
import { scenarios } from "./scenarios";
import { activeFuses, CIRCUIT_ORDER, LAST_FUSES, POWER_UP_PREP, continuitySheet, powerUpSheet, meets } from "./test-sheets";
import { diodes } from "./diodes";

describe("power-up sheet (#29)", () => {
  const sheet = powerUpSheet();

  it("every active fuse has a place in the circuit order, and the steps follow it", () => {
    expect(activeFuses.filter((f) => !CIRCUIT_ORDER.includes(f.circuit)).map((f) => f.id)).toEqual([]);
    const idx = sheet.steps.filter((s) => !LAST_FUSES.includes(s.fuse.id)).map((s) => CIRCUIT_ORDER.indexOf(s.fuse.circuit));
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
  // Fable review of #48 — each test fails on the sheet as first written.
  it("the coil and starter fuses come last, after the ignition relay", () => {
    expect(sheet.steps.slice(-LAST_FUSES.length).map((s) => s.fuse.id)).toEqual(LAST_FUSES);
    const ignMain = sheet.steps.findIndex((s) => s.relays.includes("rly-ignmain"));
    expect(ignMain).toBeGreaterThanOrEqual(0);
    expect(ignMain).toBeLessThan(5); // early: the ignition-fed circuits need it
    // No Start scenario before the starter-side fuses.
    sheet.steps.slice(0, -LAST_FUSES.length).forEach((st) => expect(st.scenarios.filter((s) => s.state.ignition === "start").map((s) => s.id), st.fuse.id).toEqual([]));
    expect(POWER_UP_PREP.some((t) => /coil/i.test(t) && /neutral/i.test(t))).toBe(true);
  });

  it("the test lamp is in series with battery −, so the unfused starter cable is covered too", () => {
    const prep = POWER_UP_PREP.join(" ");
    expect(prep).toMatch(/series between the battery − post/);
    expect(prep).toMatch(/w-start-b/);
    expect(prep).toMatch(/sw-master/);
    expect(prep).toMatch(/must light/); // the lamp is proven first
  });

  it("the flasher is fitted again at the first turn or hazard fuse", () => {
    const first = sheet.steps.find((s) => s.fuse.circuit === "c-turn" || s.fuse.circuit === "c-hazard");
    expect(first?.parts).toContain("flasher");
  });

  it("every must-stay-dark check runs again after the last fuse (the isolation diodes)", () => {
    const ids = new Set(sheet.final.map((s) => s.id));
    for (const s of scenarios.filter((x) => x.expect.dead?.length && !x.state.blownFuse && !x.state.brokenWire && (x.state.engine ?? "nord") === "nord"))
      expect(ids.has(s.id), s.id).toBe(true);
    expect([...ids].some((id) => id.startsWith("hazard-keyoff-stalk"))).toBe(true);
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
  it("an inline diode is a diode-mode row, and does not join its two sides", () => {
    for (const d of diodes.filter((x) => x.inline)) {
      const w = resolvedWires.find((x) => x.id === d.onWire);
      if (!w || w.future) continue;
      const rows = harnessModules.flatMap((m) => continuitySheet(m.id).ends).filter((r) => r.a.startsWith(`${w.label}:`));
      expect(rows.length, d.id).toBeGreaterThan(0);
      expect(rows.every((r) => r.expect === "diode"), d.id).toBe(true);
    }
  });
});
