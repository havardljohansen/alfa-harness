// alfa-harness#21: the wire schedule must not show a cut length below the
// top-view path, and an unmeasured length must say "do not cut".
import { test, expect } from "@playwright/test";
import { resolvedWires } from "../src/data/harness/index";

test("unmeasured wires show the top-view length and 'do not cut' (HL.GND.R)", async ({ page }) => {
  const w = resolvedWires.find((x) => x.label === "HL.GND.R")!;
  expect(w.lengthSource).toBe("estimate");
  expect(w.suggestedMm).toBeGreaterThan(1000); // the case the audit found: 0.50 m vs 1.55 m
  await page.goto("/modules");
  const row = page.locator("tr", { has: page.locator("td", { hasText: /^HL\.GND\.R$/ }) }).first();
  await expect(row).toBeVisible();
  const cutText = await row.locator("td.text-right div").first().innerText();
  expect(parseFloat(cutText) * 1000).toBeGreaterThanOrEqual(w.suggestedMm!);
  await expect(row.locator("[data-length=estimate]")).toHaveText(/do not cut/);
});
