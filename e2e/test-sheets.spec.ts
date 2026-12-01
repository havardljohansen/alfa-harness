// alfa-harness#29: the test sheets render and /build links to them.
import { test, expect } from "@playwright/test";

test("/tests has the power-up steps and a continuity sheet per module", async ({ page }) => {
  await page.goto("/build");
  await page.getByRole("link", { name: "Test sheets" }).click();
  await expect(page).toHaveURL(/\/tests\/?$/);
  const power = page.getByTestId("power-up");
  await expect(power).toContainText("test lamp");
  await expect(power.locator("[data-fuse=f-con-8]")).toContainText("rly-starter");
  const fc = page.getByTestId("continuity-front-clip");
  await expect(fc.getByTestId("neighbours")).toContainText("BH4 1");
});
