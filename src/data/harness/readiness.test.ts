// alfa-harness#26: "Ready to build" needs zero open blockers, not only zero future parts.
import { describe, it, expect } from "vitest";
import { harnessModules } from "./modules";
import { physicalTodo, parsePhysicalTodo, moduleBlockers } from "./readiness";

const ids = new Set(harnessModules.map((m) => m.id));

describe("module readiness (#26)", () => {
  it("every open PHYSICAL-TODO item has a Blocks line naming real modules, 'all' or 'none'", () => {
    expect(physicalTodo.length).toBeGreaterThan(20);
    expect(physicalTodo.filter((t) => !t.raw).map((t) => `line ${t.line}: ${t.title}`)).toEqual([]);
    for (const t of physicalTodo) for (const m of t.blocks) expect(ids.has(m), `${t.title}: ${m}`).toBe(true);
  });

  it("an open item is a [ ] heading or a ## section with an open bullet; [x] headings are not items", () => {
    const md = [
      "## Section with bullets", "- [x] done", "- [ ] open one", "**Blocks:** front-clip",
      "### `[x]` Resolved", "text",
      "### `[ ]` Open heading", "no blocks line here",
      "## Context only", "Format: `[ ]` in prose is not an item",
    ].join("\n");
    const items = parsePhysicalTodo(md);
    expect(items.map((t) => t.title)).toEqual(["Section with bullets", "Open heading"]);
    expect(items[0].blocks).toEqual(["front-clip"]);
    expect(items[1].raw).toBeUndefined();
  });

  it("front-clip is not ready while the H4 termination is open, and battery rings with no part block main-loom", () => {
    const fc = moduleBlockers("front-clip");
    expect(fc.todo.some((t) => /H4 headlights/.test(t.title))).toBe(true);
    expect(fc.total).toBeGreaterThan(0);
    expect(moduleBlockers("main-loom").unpicked.ring).toBeGreaterThan(0);
  });

  it("'none' blocks nothing and 'all' blocks every module", () => {
    const md = ["### `[ ]` A", "**Blocks:** none — colour only", "### `[ ]` B", "**Blocks:** all"].join("\n");
    const [a, b] = parsePhysicalTodo(md);
    expect(a.blocks).toEqual([]);
    expect(new Set(b.blocks)).toEqual(ids);
  });
});
