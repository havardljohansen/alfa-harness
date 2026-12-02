// alfa-harness#33: /build starts with the two pilot modules.
import { test, expect } from "@playwright/test";

test("/build names fan-adapter as pilot step 1 and switch-cluster as step 2", async ({ page }) => {
  await page.goto("/build");
  const first = page.locator("section").first().locator(".rounded-lg").first();
  await expect(first).toContainText("Pilot modules");
  await expect(first).toContainText("Step 1 — build fan-adapter");
  await expect(first).toContainText("Step 2 — build switch-cluster");
  await expect(first).toContainText("After each pilot — Crimp table");
});
