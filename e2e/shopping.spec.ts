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

test("the Power centres & relays table lists what the build needs, not the removed PDM", async ({ page }) => {
  await page.goto("/shopping");
  const section = page.locator("section", { has: page.getByRole("heading", { name: "Power centres & relays" }) });
  const table = section.locator("table");
  await expect(table.locator("tbody tr").first()).toBeVisible();
  await expect(table).not.toContainText("HWB18");
  const spst = table.locator("tr", { hasText: "301-1A-C-R1-U03-12VDC" });
  await expect(spst.locator("td").nth(1)).toHaveText("9");
});

test("the Mouser BOM button downloads a PN + quantity file", async ({ page }) => {
  await page.goto("/shopping");
  const box = page.getByTestId("mouser-bom");
  await expect(box).toBeVisible();
  const [download] = await Promise.all([page.waitForEvent("download"), box.getByRole("button", { name: /Download Mouser BOM/ }).click()]);
  expect(download.suggestedFilename()).toBe("alfa-gt-harness-mouser-bom.csv");
  const fs = await import("node:fs");
  const text = fs.readFileSync((await download.path())!, "utf8");
  expect(text.split("\n")[0]).toBe("Mouser Part Number,Quantity,Customer Part Number");
  expect(text).toContain("893-3011ACR1U0312VDC,2,");
});

test("the build page has the crimp table with the trial-crimp steps", async ({ page }) => {
  await page.goto("/build");
  const box = page.getByTestId("crimp-table");
  await expect(box).toBeVisible();
  await expect(box.locator("tbody tr")).not.toHaveCount(0);
  await expect(box).toContainText("12110846");
  await expect(box).toContainText("Pull-test");
});
