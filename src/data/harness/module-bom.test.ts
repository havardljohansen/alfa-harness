import { describe, it, expect } from "vitest";
import { moduleBoms, moduleBom } from "./module-bom";
import { ownedParts, bomGaps } from "./parts";
import { orderLines } from "./terminations";
import { harnessModules } from "./modules";
import { relays } from "./relays";

describe("owned vs to-buy per module (alfa-harness#6)", () => {
  it("every part number a module names is in parts.ts or the order list", () => {
    const owned = new Set(ownedParts.map((p) => p.mfgPn));
    const ordered = new Set(orderLines().map((o) => o.mfgPn).filter(Boolean));
    const gapText = bomGaps.map((g) => `${g.item} ${g.suggestion ?? ""} ${(g.mouser ?? []).map((m) => m.pn).join(" ")}`).join("\n");
    const unknown: string[] = [];
    for (const [m, lines] of moduleBoms())
      for (const l of lines) if (l.pn && !owned.has(l.pn) && !ordered.has(l.pn) && !gapText.includes(l.pn)) unknown.push(`${m}: ${l.pn} (${l.what})`);
    expect(unknown).toEqual([]);
  });

  it("each built module has a parts list with a status on every line", () => {
    for (const m of harnessModules) {
      if (m.id === "engine-155ts") continue; // documented-only swap kit
      const lines = moduleBom(m.id);
      expect(lines.length, m.id).toBeGreaterThan(0);
      for (const l of lines) expect(["owned", "to-buy", "pick"]).toContain(l.status);
    }
  });

  it("terminal counts per module add up to the order list need", () => {
    const sum = new Map<string, number>();
    for (const lines of moduleBoms().values()) for (const l of lines) if (l.what.startsWith("Terminal") && l.pn) sum.set(l.pn, (sum.get(l.pn) ?? 0) + l.qty);
    for (const o of orderLines()) if (o.mfgPn && sum.has(o.mfgPn)) expect(sum.get(o.mfgPn), o.mfgPn).toBe(o.need);
  });

  it("relays pool across modules: every relay is counted once, and the SPST shortfall shows", () => {
    let n = 0;
    for (const lines of moduleBoms().values()) for (const l of lines) if (l.what.startsWith("Relay")) n += l.qty;
    expect(n).toBe(relays.length);
    const spst = moduleBom("main-loom").find((l) => l.pn === "301-1A-C-R1-U03-12VDC")!;
    expect(spst.status).toBe("to-buy");
    expect(spst.poolBuy).toBe(spst.poolNeed! - spst.poolOwned!);
  });

  it("a housing pair splits: female half on the loom side, male half on the device side", () => {
    expect(moduleBom("main-loom").some((l) => l.what.includes("female half") && l.what.includes("bh4"))).toBe(true);
    expect(moduleBom("front-clip").some((l) => l.what.includes("male half") && l.what.includes("bh4"))).toBe(true);
  });
});

describe("crimp counts per module (alfa-harness#9)", () => {
  it("add up to two crimps per built piece over all modules", async () => {
    const { allPieces } = await import("./cut-list");
    const { crimpCounts } = await import("./module-bom");
    const built = allPieces.filter((p) => !p.wire.future && p.module !== "unassigned");
    let total = 0;
    for (const m of harnessModules) total += crimpCounts(m.id).reduce((s, c) => s + c.n, 0);
    expect(total).toBe(built.length * 2);
  });
});
