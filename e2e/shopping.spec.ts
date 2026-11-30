// /shopping on a phone: the order spreadsheet must fit, not hide its columns.
import { test, expect } from "@playwright/test";

test.describe("shopping spreadsheet — phone width", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("no column of the order spreadsheet is wider than the screen", async ({ page }) => {
    await page.goto("/shopping");
    const table = page.locator("table.wtable").first();
    await expect(table.locator("thead th").first()).toHaveText("Qty");
    const widths = await table.locator("thead th").evaluateAll((ths) => ths.map((th) => th.getBoundingClientRect().width));
    expect(widths).toHaveLength(4);
    for (const w of widths) expect(w).toBeLessThan(390);
    // The Part column (the description) must be readable, not squeezed.
    expect(widths[1]).toBeGreaterThan(100);
  });
});
