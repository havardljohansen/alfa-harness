// alfa-harness#26: the badge is not green while checks are open, and the page lists them.
import { test, expect } from "@playwright/test";

test("front-clip shows 'Not ready' and lists the H4 termination check", async ({ page }) => {
  await page.goto("/modules");
  const section = page.locator("section[data-module-id=front-clip]");
  await expect(section.getByTestId("readiness")).toHaveText(/^Not ready — \d+ open$/);
  const blockers = section.getByTestId("blockers");
  await blockers.locator("summary").click();
  await expect(blockers).toContainText("H4 headlights");
  await expect(blockers).toContainText("critical run");
});
