// =============================================================================
// Module readiness (alfa-harness#26) — "Ready to build" means nothing open
// that could change a terminal, a length or a connector once it is built.
// -----------------------------------------------------------------------------
// Until 2026-12-01 the green badge meant only "no future wires". A module is now
// ready only when ALL of these are zero:
//   1. open PHYSICAL-TODO.md items whose `**Blocks:**` line names it (or "all");
//   2. critical runs (MEASURE-CHECKLIST.md) its pieces follow that are not measured;
//   3. piece ends in it with no terminal part chosen (rings, splices, …).
// An open PHYSICAL-TODO item is a heading marked `[ ]`, or a `##` section whose
// own text has a `- [ ]` bullet. Every open item must carry a Blocks line — a
// test fails otherwise, so a new item cannot be added without saying what it blocks.
// Server-side only (reads the markdown file at build time).
// =============================================================================
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { harnessModules } from "./modules";
import { piecesForModule } from "./cut-list";
import { runByKey, placeOf } from "./runs";

export interface TodoItem {
  title: string;
  /** 1-based line of the heading in PHYSICAL-TODO.md. */
  line: number;
  /** Module ids it blocks; "all" is expanded. Empty = blocks nothing. */
  blocks: string[];
  /** The raw Blocks value, or undefined when the item has no Blocks line. */
  raw?: string;
}

const MODULE_IDS = harnessModules.map((m) => m.id);

export function parsePhysicalTodo(md: string): TodoItem[] {
  const lines = md.split("\n");
  const items: TodoItem[] = [];
  for (let i = 0; i < lines.length; i++) {
    const h = /^(#{2,3}) (.*)$/.exec(lines[i]);
    if (!h) continue;
    let end = i + 1;
    while (end < lines.length && !/^#{2,3} /.test(lines[end])) end++;
    const body = lines.slice(i + 1, end);
    const marked = h[2].includes("`[ ]`");
    const openBullets = h[1] === "##" && body.some((l) => /^\s*- \[ \]/.test(l));
    if (!marked && !openBullets) continue;
    const b = body.map((l) => /^\*\*Blocks:\*\* (.*)$/.exec(l)).find(Boolean);
    const raw = b?.[1].trim();
    const ids = !raw || /^none\b/.test(raw) ? [] : raw === "all" ? MODULE_IDS : raw.split(",").map((s) => s.trim());
    items.push({ title: h[2].replace(/`\[ \]`\s*/, "").replace(/`/g, "").trim(), line: i + 1, blocks: ids, raw });
  }
  return items;
}

export const physicalTodo: TodoItem[] = parsePhysicalTodo(readFileSync(join(process.cwd(), "PHYSICAL-TODO.md"), "utf8"));

export interface ModuleBlockers {
  todo: TodoItem[];
  /** Critical runs this module's pieces follow that have no tape measurement. */
  unmeasuredCritical: number;
  /** Piece ends with no terminal part chosen, by terminal kind. */
  unpicked: Record<string, number>;
  total: number;
}

export function moduleBlockers(moduleId: string): ModuleBlockers {
  const todo = physicalTodo.filter((t) => t.blocks.includes(moduleId));
  const pieces = piecesForModule(moduleId).filter((p) => !p.wire.future);
  // The run each PIECE follows (a wire's other pieces are on other sheets).
  const open = new Set<string>();
  for (const p of pieces) {
    const [a, b] = [placeOf(p.a.at), placeOf(p.b.at)];
    if (!a || !b || a === b) continue;
    const r = runByKey.get([a, b].sort().join("~"));
    if (r && r.importance === "critical" && r.measuredMm === undefined) open.add(r.key);
  }
  const unmeasuredCritical = open.size;
  const unpicked: Record<string, number> = {};
  for (const p of pieces) for (const e of [p.a, p.b]) if (!e.pn) unpicked[e.kind] = (unpicked[e.kind] ?? 0) + 1;
  const total = todo.length + unmeasuredCritical + Object.values(unpicked).reduce((n, k) => n + k, 0);
  return { todo, unmeasuredCritical, unpicked, total };
}
