// alfa-harness#24: the wire schedule shows the terminal gender per side.
import { test, expect } from "@playwright/test";

test("the schedule shows female on the battery side and male on the far side (IGN.30.+B at BH1)", async ({ page }) => {
  await page.goto("/modules");
  const rows = page.locator("tr", { has: page.locator("td", { hasText: /^IGN\.30\.\+B$/ }) });
  const texts = await rows.locator("[data-gender]").allInnerTexts();
  expect(texts.some((t) => /BH1 female/.test(t))).toBe(true); // main-loom schedule
  expect(texts.some((t) => /BH1 male/.test(t))).toBe(true); // dashboard schedule
});
