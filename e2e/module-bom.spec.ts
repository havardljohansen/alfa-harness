import { test, expect } from "@playwright/test";

// alfa-harness#6: each module shows owned vs to-buy, derived from the model.
test("each module shows an owned vs to-buy table with a status on every row", async ({ page }) => {
  await page.goto("/modules");
  const tables = page.getByTestId("module-bom");
  expect(await tables.count()).toBeGreaterThanOrEqual(10);
  const rows = tables.first().locator("tbody tr");
  expect(await rows.count()).toBeGreaterThan(0);
  const statuses = await tables.locator("tbody tr").evaluateAll((trs) => trs.map((t) => t.getAttribute("data-status")));
  expect(statuses.every((s) => s === "owned" || s === "to-buy" || s === "pick")).toBe(true);
  // The SPST relay shortfall (9 needed, 7 owned) shows on the main loom.
  await expect(page.getByTestId("module-bom").locator("tr", { hasText: "301-1A-C-R1-U03-12VDC" }).first()).toContainText("to buy");
});

// alfa-harness#9: crimp counts per terminal type, no time estimate.
test("each module shows its crimp count by terminal type", async ({ page }) => {
  await page.goto("/modules");
  const counts = page.getByTestId("crimp-counts");
  expect(await counts.count()).toBeGreaterThanOrEqual(10);
  await expect(counts.first()).toContainText(/Crimps: \d+ — \d+ /);
});
