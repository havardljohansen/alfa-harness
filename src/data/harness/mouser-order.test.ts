import { describe, it, expect } from "vitest";
import { mouserOrder, resolvedWires, BUILD_GAUGE_MM2 } from "./index";
import { orderLines } from "./terminations";
import { connectorBom } from "./connectors";
import { ownedParts } from "./parts";

const owned = (pn: string) => ownedParts.filter((p) => p.mfgPn === pn).reduce((n, p) => n + p.qtyOwned, 0);

// Order check 2026-12-02: the upload left out parts that no one owns, so the
// build would arrive with terminals and nothing to put them in.
describe("Mouser upload covers the build (order check 2026-12-02)", () => {
  const { lines, byHand } = mouserOrder();
  const qty = (pn: string) => lines.find((l) => l.mouserPn === pn)?.qty ?? 0;

  it("every GT 150 plug that gets terminals has both housing halves, owned or on the upload", () => {
    // 8-way ×3 (tach, speedo, fuel), 6-way (coolant), 4-way ×2 (AFR, wa), 10-way (sw3), 14-way ×2 (bh2).
    const need: Record<string, number> = { "15326840": 3, "15326835": 3, "15397579": 1, "15397577": 1, "15487755": 2, "15487756": 2, "15326847": 1, "15326842": 1, "15326861": 2, "15326856": 2 };
    for (const [pn, n] of Object.entries(need)) expect(owned(pn) + qty(`829-${pn}`), pn).toBeGreaterThanOrEqual(n);
  });

  it("order 280539672 (11 Jun 2026) is owned stock, so the upload does not buy it again", () => {
    expect(owned("15326840")).toBe(3);
    expect(qty("829-15326840")).toBe(0);
    expect(qty("829-15326861")).toBe(0);
    expect(qty("829-15430898")).toBe(0);
  });

  it("RTMR cavity plugs, small GT 280 TPAs, main fuses and the master switch are on the upload", () => {
    expect(qty("829-12010300")).toBeGreaterThanOrEqual(20);
    expect(owned("15430898") + qty("829-15430898")).toBeGreaterThanOrEqual(2);
    expect(owned("15430899") + qty("829-15430899")).toBeGreaterThanOrEqual(2);
    expect(qty("576-0298080.ZXEH")).toBeGreaterThanOrEqual(2);
    expect(owned("0498040.H")).toBe(1); // the 40 A MIDI for f-front-main
    expect(qty("576-75921-10")).toBe(1);
  });

  it("MINI blade fuses go in the upload with a PN, not by hand", () => {
    expect(byHand.filter((b) => /MINI blade fuse/.test(b))).toEqual([]);
    // 7 × 5 A fitted + 4 spare = 11; the owned kit gives 5 → buy 6.
    expect(qty("576-0297005.WXNV")).toBe(6);
  });

  it("a by-hand line with no PN and no search text says why", () => {
    const noPn = orderLines().filter((o) => o.buy > 0 && !o.mouserPn && !o.search && o.note && o.what !== "GT 150 cable seal"); // GT 150 seals: bought through the assortment
    for (const o of noPn) expect(byHand.some((b) => b.includes(o.note!)), o.what).toBe(true);
  });

  it("the thin-PVC MP-280 seal is not bought: the wire is silicone", () => {
    expect(qty("829-15324983")).toBe(0);
  });

  it("pins the neighbour: GT 280 housing pairs still come from connectorBom", () => {
    // 4 × 12-way needed, 4 owned since 280539672: nothing to buy.
    expect(connectorBom.find((c) => c.ways === 12)?.pairsToBuy).toBe(0);
    expect(qty("829-15326915")).toBe(0);
  });
});

describe("butt splices are sized by the wires in one barrel", () => {
  it("a 3 × 1.5 mm² join needs a splice above the 16-14 AWG band", () => {
    const splices = orderLines().filter((o) => /Butt splice/.test(o.what));
    // jct-turn-com joins 3 × 1.5 mm²: 2 wires (3.0 mm²) share one barrel.
    const turnCom = resolvedWires.filter((w) => w.from.component === "jct-turn-com" || w.to.component === "jct-turn-com");
    expect(turnCom.map((w) => BUILD_GAUGE_MM2[w.gaugeClass]).sort()).toEqual([1.5, 1.5, 1.5]);
    expect(splices.some((o) => /10 AWG/.test(o.band))).toBe(true);
    expect(splices.find((o) => /16-14/.test(o.band))?.need ?? 0).toBeLessThan(8);
  });
});
