// Site header navigation: a hamburger menu below lg, inline links at lg+.
import { test, expect } from "@playwright/test";

test.describe("header navigation — mobile", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("hamburger opens the menu, a link navigates and closes it, Escape closes it", async ({ page }) => {
    await page.goto("/");
    const button = page.getByRole("button", { name: "Open menu" });
    const menu = page.locator("#mobile-nav");

    await expect(button).toBeVisible();
    await expect(button).toHaveAttribute("aria-expanded", "false");
    await expect(menu).toBeHidden();
    // The inline desktop links are not shown on a phone.
    await expect(page.locator("header nav").first()).toBeHidden();

    await button.click();
    await expect(page.getByRole("button", { name: "Close menu" })).toHaveAttribute("aria-expanded", "true");
    await expect(menu).toBeVisible();
    await expect(menu.getByRole("link")).toHaveCount(12);
    await expect(menu.getByRole("link", { name: "Overview" })).toHaveAttribute("aria-current", "page");

    await menu.getByRole("link", { name: "Shopping list" }).click();
    await expect(page).toHaveURL(/\/shopping\/?$/);
    await expect(menu).toBeHidden();

    await page.getByRole("button", { name: "Open menu" }).click();
    await expect(menu).toBeVisible();
    await expect(menu.getByRole("link", { name: "Shopping list" })).toHaveAttribute("aria-current", "page");
    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
  });

  test("the closed header is one row high (the links do not wrap into many rows)", async ({ page }) => {
    await page.goto("/");
    const header = await page.locator("header").boundingBox();
    expect(header!.height).toBeLessThan(80);
  });
});

test.describe("header navigation — desktop", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("links are inline and there is no hamburger", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("button", { name: "Open menu" })).toBeHidden();
    const inline = page.locator("header nav").first();
    await expect(inline).toBeVisible();
    await expect(inline.getByRole("link")).toHaveCount(12);
  });
});
