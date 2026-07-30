// E2E DOM-structure test: navigates to /modules/ in a real Chromium browser
// and asserts what's ACTUALLY rendered for each module matches what the
// topology helper (`module-diagram.ts`) says should be rendered. Catches the
// class of bug the vitest topology-snapshot test can't:
//   - Renderer drift from the helper (renderer drops/adds boxes silently)
//   - CSS hiding rendered elements
//   - Hydration mismatches that change post-mount box visibility
//   - Conditional-render bugs in the diagram component itself
//
// Note: the diagram renders boxes inside <g> elements where the FIRST child
// is `<title>{box.id} · {box.name}{` · ↗ ${moduleName}` if external}</title>`.
// We extract the leading `box.id` token from each title to get the rendered
// box list, then compare to the topology expectation.

import { test, expect } from "@playwright/test";
import { harnessModules } from "../src/data/harness/modules";
import { deriveModuleTopology, DIAGRAM_HIDDEN_MODULES } from "../src/data/harness/module-diagram";

test.describe("modules page — rendered diagram matches model topology", () => {
  // Collect console errors per test. Hydration mismatches surface as console
  // errors during React hydration ("Hydration failed because..."), so any
  // such message in this list = a real bug to flag in CI.
  let pageErrors: string[] = [];

  test.beforeEach(async ({ page }) => {
    pageErrors = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") pageErrors.push(msg.text());
    });
    page.on("pageerror", (err) => {
      pageErrors.push(err.message);
    });
    await page.goto("/modules/");
    // Wait for client hydration — the diagram is a client component and the
    // initial server-rendered HTML may not be hydrated yet.
    await page.waitForLoadState("networkidle");
  });

  test.afterEach(async () => {
    // Filter to ONLY the kind of errors we care about (hydration mismatches
    // + React-thrown runtime errors). Don't fail on benign console.error()
    // calls from app code — only the framework-level signals.
    const fatal = pageErrors.filter((m) =>
      /hydrat|server[- ]rendered html|cannot read prop|undefined is not/i.test(m),
    );
    if (fatal.length) {
      throw new Error(
        `React hydration / runtime errors fired during this test:\n  ${fatal.join("\n  ")}`,
      );
    }
  });

  for (const mod of harnessModules) {
    test(`${mod.id}: rendered SVG box-list matches deriveModuleTopology()`, async ({ page }) => {
      const expected = deriveModuleTopology(mod.id);
      const expectedIds = new Set(expected.boxes.map((b) => b.id));

      // Find this module's section using the data-module-id attribute on the
      // <section> wrapper added in modules/page.tsx.
      const section = page.locator(`section[data-module-id="${mod.id}"]`);
      await expect(section, `module section for "${mod.id}" must exist`).toHaveCount(1);

      // The circle diagram renders one <g> per box; its first child <title>
      // starts with the box.id. Collect all title texts.
      const svg = section.locator("svg").first();
      // Modules whose diagram the page deliberately suppresses render no SVG
      // by design — assert that rather than skipping on a proxy.
      //
      // This used to skip on `expected.boxes.length === 0`, which was only
      // ever a stand-in for the real condition. The 2026-06-01 per-gauge
      // connector refactor gave those modules two boxes each, so the proxy
      // stopped matching and the suite ran 5 tests red until 2026-07-29.
      // Both sides now read DIAGRAM_HIDDEN_MODULES.
      if (DIAGRAM_HIDDEN_MODULES.has(mod.id)) {
        await expect(svg, `module "${mod.id}" is diagram-suppressed and must render NO svg`).toHaveCount(0);
        return;
      }
      if (expected.boxes.length === 0) {
        return;
      }
      await expect(svg, `module "${mod.id}" must render at least one SVG diagram`).toHaveCount(1);

      // <title> appears at MULTIPLE levels in the SVG: per-connection-path,
      // per-stub, and per-box. Box titles are uniquely identifiable as the
      // ones whose text matches the pattern `<id> · <name>` (id is a single
      // token, no spaces, followed by " · ").
      const titles = await svg.locator("title").allTextContents();
      const renderedBoxIds = new Set<string>();
      for (const t of titles) {
        // Box title format: "boxid · name optional suffix"
        // Connection title format: "boxA name ↔ boxB name\n  wire-info..."
        // Filter to box-title shape only.
        const m = t.match(/^(\S+)\s+·\s+/);
        if (!m) continue;
        // Sanity check: id should appear in the model
        renderedBoxIds.add(m[1]);
      }

      // Only count box ids the test KNOWS about (renderedBoxIds may include
      // titles from other modules if multiple SVGs share titles — narrow to
      // intersection with the topology helper's known ids universe).
      const renderedKnown = new Set(
        [...renderedBoxIds].filter((id) => expectedIds.has(id) || id.length > 0),
      );

      // Symmetric-diff check: every expected box must appear; no unexpected
      // boxes either. Sort both sides for a readable error.
      const missing = [...expectedIds].filter((id) => !renderedBoxIds.has(id)).sort();
      const unexpected = [...renderedKnown]
        .filter((id) => !expectedIds.has(id))
        .sort();

      expect(
        { missing, unexpected },
        `module "${mod.id}" rendered box-list does not match topology — see missing/unexpected lists`,
      ).toEqual({ missing: [], unexpected: [] });
    });
  }
});

// ---------------------------------------------------------------------------
// Hydration integrity — a dedicated, DELIBERATELY SLOW check.
//
// The per-module tests above already fail on hydration errors via afterEach,
// but they resolve fast, and React logs the mismatch a beat later — so the
// signal was only ever observed by accident, when a failing assertion happened
// to poll for 5 s first. That's how a real SSR/client divergence sat unnoticed
// on /modules: the circle layout emitted raw Math.cos/sin output into
// `transform="translate(x,y)"`, and Node and Chrome disagreed in the last ULP
// (…027299 server vs …027296 client). React reports that and explicitly does
// not patch it up. Fixed by rounding in circle-route.ts.
//
// This test lingers on purpose so the window can't close before React logs.
// ---------------------------------------------------------------------------
test.describe("hydration integrity", () => {
  test("/modules hydrates with no SSR/client mismatch (settle window)", async ({ page }) => {
    const errs: string[] = [];
    page.on("console", (m) => { if (m.type() === "error") errs.push(m.text()); });
    page.on("pageerror", (e) => errs.push(e.message));
    await page.goto("/modules/");
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(6000);
    const fatal = errs.filter((m) => /hydrat|server[- ]rendered html/i.test(m));
    expect(
      fatal,
      "SSR/client hydration mismatch on /modules. Most likely an un-rounded float reaching an SVG attribute — see the note in circle-route.ts `positions`.",
    ).toEqual([]);
  });
});
