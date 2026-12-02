// alfa-harness#28: the module schedule is a cut list — one row per piece.
import { test, expect } from "@playwright/test";

test("a wire cut at a connector shows each piece, with its terminal PN, and busbar links are not listed", async ({ page }) => {
  await page.goto("/modules");
  const lists = page.getByTestId("cut-list");
  await expect(lists.first()).toBeVisible();
  // CHG.L: em1 → BH2 → speedo plug. Its dashboard piece was on no sheet before.
  const rows = lists.locator("tr", { has: page.locator("td", { hasText: /^CHG\.L$/ }) });
  await expect(rows).toHaveCount(2);
  await expect(rows.filter({ hasText: "piece 2/2" })).toContainText("15326268"); // GT 150 male at BH2, dashboard side
  await expect(lists.locator("td", { hasText: /^\(internal\)$/ })).toHaveCount(0);
  await expect(lists.locator("th", { hasText: /^Colour$/ })).toHaveCount(0);
});
