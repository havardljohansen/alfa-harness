// =============================================================================
// Markdown cross-references must not rot (alfa-harness#1).
//
// Checks every root *.md file and docs/*.md:
//   1. [text](path) links to local files resolve;
//   2. backticked repo paths (`src/...`, `scripts/...`, `docs/...`, root *.md)
//      exist, so a rename or a move that leaves a doc behind fails here.
// Code fences are skipped. URLs and anchors are skipped. Paths with glob or
// placeholder characters (*, <, {, $) are skipped: they are patterns, not files.
// =============================================================================
import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join, dirname, normalize } from "node:path";
import { execSync } from "node:child_process";

const ROOT = join(import.meta.dirname, "..", "..");
const mdFiles = [
  ...readdirSync(ROOT).filter((f) => f.endsWith(".md")),
  ...readdirSync(join(ROOT, "docs")).filter((f) => f.endsWith(".md")).map((f) => `docs/${f}`),
];

/** Files a doc proposes but nobody has written yet. Remove the entry when the
 *  file lands (the test below fails if a listed file exists). */
const PLANNED: Record<string, string> = {
  "scripts/analysis/vdrop.ts": "alfa-harness#14 (tools research A1)",
  "scripts/analysis/mutate-model.ts": "tools research A2, not filed",
  "scripts/part-lookup.ts": "alfa-harness#13 (tools research A4)",
};

// "Exists" means tracked by git: a local-only or git-ignored file (for
// example reference/, which holds invoices) is missing on GitHub and in CI.
const tracked = new Set<string>();
for (const f of execSync("git ls-files", { cwd: ROOT, encoding: "utf8" }).split("\n").filter(Boolean)) {
  const parts = f.split("/");
  for (let i = 1; i <= parts.length; i++) tracked.add(parts.slice(0, i).join("/"));
}
const inRepo = (p: string) => tracked.has(normalize(p).replace(/\/$/, ""));

let checked = 0;
const stripFences = (s: string) => s.replace(/^```[\s\S]*?^```/gm, "");
const isPattern = (p: string) => /[*<>{}$|]/.test(p) || p.includes("...");
const REPO_PATH = /`((?:src|scripts|docs|harness|public|e2e)\/[A-Za-z0-9_./-]+|[A-Z][A-Z-]+\.md)(?::\d+(?:-\d+)?)?`/g;

function broken(file: string): string[] {
  const text = stripFences(readFileSync(join(ROOT, file), "utf8"));
  const out: string[] = [];
  for (const m of text.matchAll(/\[[^\]]+\]\(([^)\s]+)\)/g)) {
    let p = m[1];
    if (/^(https?:|mailto:|#|file:)/.test(p) || isPattern(p)) continue;
    p = p.replace(/[#?].*$/, "");
    if (!p) continue;
    checked++;
    if (!inRepo(join(dirname(file), p)) && !inRepo(p)) out.push(`link ${p}`);
  }
  for (const m of text.matchAll(REPO_PATH)) {
    const p = m[1].replace(/\/$/, "");
    if (isPattern(p) || p in PLANNED) continue;
    checked++;
    if (!inRepo(p)) out.push(`path ${p}`);
  }
  return out;
}

describe("markdown cross-references resolve", () => {
  it("finds the markdown files", () => {
    expect(mdFiles).toContain("AGENTS.md");
    expect(mdFiles).toContain("PHYSICAL-TODO.md");
  });
  for (const f of mdFiles) {
    it(f, () => expect(broken(f)).toEqual([]));
  }
  it("checked a real number of references (the scan is not silently empty)", () => {
    expect(checked).toBeGreaterThan(30);
  });
  it("no planned file exists yet — drop its PLANNED entry when it lands", () => {
    expect(Object.keys(PLANNED).filter((p) => existsSync(join(ROOT, p)))).toEqual([]);
  });
});
