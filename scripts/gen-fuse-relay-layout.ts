// =============================================================================
// Regenerates the derived tables in FUSE-RELAY-LAYOUT.md from the model.
//
// WHY: that doc drifted two months out of date (audit 2026-07-29) — it still
// showed the Littelfuse PDM that was replaced on 2026-07-27, a deleted relay,
// and six fuse positions at the wrong rating. It is the PRINTABLE bench
// reference, so a stale copy is worse than no copy. The prose sections are
// hand-written and stay hand-written; everything between the generated markers
// comes from fuses.ts / relays.ts and is asserted fresh by harness.test.ts.
//
//   npx tsx scripts/gen-fuse-relay-layout.ts          # write
//   npx tsx scripts/gen-fuse-relay-layout.ts --check  # exit 1 if stale
// =============================================================================
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fuses } from "../src/data/harness/fuses";
import { relays, fuseBlocks } from "../src/data/harness/relays";
import { inlineFuses } from "../src/data/harness/inline-fuses";
import { wires } from "../src/data/harness/wires";
import { components } from "../src/data/harness/components";

const DOC = join(import.meta.dirname, "..", "FUSE-RELAY-LAYOUT.md");
export const START = "<!-- generated:start — npx tsx scripts/gen-fuse-relay-layout.ts -->";
export const END = "<!-- generated:end -->";

const pad = (s: string, n: number) => s.padEnd(n);

/** What lands on a relay's coil pins — read off the wires, not hand-copied. */
function coilSources(relayId: string): { hot: string; gnd: string } {
  const at = (term: string) =>
    wires
      .filter(
        (w) =>
          (w.to.component === relayId && w.to.terminal === term) ||
          (w.from.component === relayId && w.from.terminal === term),
      )
      .map((w) => {
        const other = w.to.component === relayId && w.to.terminal === term ? w.from : w.to;
        return `${other.component}.${other.terminal}`;
      });
  // A pin with no wire on it is fed by a block-internal edge (engine.ts
  // staticEdges) — today that's rly-horn.86 off the front RTMR's constant
  // splice. Say so rather than rendering a bare dash, which reads as "unwired".
  const fmt = (v: string[]) => (v.length ? v.join(" + ") : "_block-internal_");
  return { hot: fmt(at("86")), gnd: fmt(at("85")) };
}

/** Non-relay occupants of a block's relay cavities (today: the flasher). */
const cavityDevices = components.filter((c) => c.mountedIn && fuseBlocks.some((b) => b.id === c.mountedIn));

function blockSection(blockId: string): string {
  const b = fuseBlocks.find((x) => x.id === blockId)!;
  const bf = fuses.filter((f) => f.block === blockId).sort((x, y) => x.position - y.position);
  const br = relays.filter((r) => r.mountedIn === blockId);
  const bd = cavityDevices.filter((c) => c.mountedIn === blockId);

  const out: string[] = [];
  out.push(`### ${b.name}`);
  out.push("");
  out.push(`\`${b.partRef}\` · ${b.bussed ? "dual-bussed" : "**NON-bussed**"} · ${b.fuseWays} MINI fuse ways · ${b.relayWays} ISO-280 relay ways`);
  out.push("");
  out.push("| Pos | Rating | Id | Circuit | Feeds |");
  out.push("|---|---|---|---|---|");
  for (const f of bf) {
    const rating = f.ratingA > 0 ? `${f.ratingA} A` : "—";
    out.push(`| F${f.position} | ${rating} | \`${f.id}\` | \`${f.circuit}\` | ${f.ratingA > 0 ? f.name : "_spare_"} |`);
  }
  const usedWays = bf.length;
  if (usedWays < b.fuseWays) {
    out.push(`| F${usedWays + 1}–F${b.fuseWays} | — | — | — | _unallocated (no model row)_ |`);
  }
  out.push("");
  out.push("| Cavity | Occupant | Coil hot (86) | Coil gnd (85) | Switches |");
  out.push("|---|---|---|---|---|");
  for (const r of br) {
    const { hot, gnd } = coilSources(r.id);
    out.push(`| ${r.type} | \`${r.id}\`${r.future ? " _(future)_" : ""} | ${hot} | ${gnd} | ${r.out87} |`);
  }
  for (const d of bd) out.push(`| — | \`${d.id}\` | _n/a_ | _n/a_ | ${d.name} |`);
  const filled = br.length + bd.length;
  out.push(`| _${b.relayWays - filled} free_ | | | | |`);
  out.push("");
  return out.join("\n");
}

function generate(): string {
  const out: string[] = [START, ""];
  out.push("<!-- Everything in this block is DERIVED from src/data/harness/{fuses,relays,wires}.ts.");
  out.push("     Do not hand-edit — run the generator. harness.test.ts fails if it goes stale. -->");
  out.push("");
  out.push("## Distribution centres");
  out.push("");
  for (const b of fuseBlocks) out.push(blockSection(b.id));

  out.push("## Inline protection (battery post)");
  out.push("");
  out.push("| Fuse | Rating | On wire | Purpose |");
  out.push("|---|---|---|---|");
  for (const f of inlineFuses) out.push(`| \`${f.id}\` | ${f.ratingA} A | \`${f.onWire}\` | ${f.name} |`);
  out.push("");

  out.push("## Relay cross-reference");
  out.push("");
  out.push("| Relay | Type | Block | Coil hot (86) | Coil gnd (85) |");
  out.push("|---|---|---|---|---|");
  for (const r of relays) {
    const { hot, gnd } = coilSources(r.id);
    out.push(`| \`${r.id}\` | ${r.type} | ${r.mountedIn ?? "_external_"} | ${hot} | ${gnd} |`);
  }
  out.push("");

  const spareF = fuseBlocks.map((b) => {
    const rows = fuses.filter((f) => f.block === b.id);
    const spare = rows.filter((f) => f.ratingA === 0).length + (b.fuseWays - rows.length);
    return `${b.id}: ${spare}`;
  });
  const spareR = fuseBlocks.map((b) => {
    const filled = relays.filter((r) => r.mountedIn === b.id).length + cavityDevices.filter((c) => c.mountedIn === b.id).length;
    return `${b.id}: ${b.relayWays - filled}`;
  });
  out.push("## Spare capacity");
  out.push("");
  out.push(`- **Fuse ways free** — ${spareF.join(" · ")}`);
  out.push(`- **Relay cavities free** — ${spareR.join(" · ")}`);
  out.push(`- Fit an Aptiv 12010300 cavity plug in EVERY unused cavity to keep the block's IP66 rating.`);
  // Rear-face cavity count, derived (audit 2026-11-30, R5). Only for the
  // NON-bussed block, whose grid is known: each fuse way = 2 cavities (input +
  // output), each relay position = 6 (30, 85, 86, 87, 87a + one open hole).
  // A cavity is populated when a wire lands on it. The bussed 15306 blocks'
  // rear grid is not modelled, so their plug count stays a bench check.
  for (const b of fuseBlocks.filter((x) => !x.bussed)) {
    const total = b.fuseWays * 2 + b.relayWays * 6;
    const hosts = new Set([b.id, ...relays.filter((r) => r.mountedIn === b.id).map((r) => r.id)]);
    const landed = new Set<string>();
    for (const w of wires)
      for (const e of [w.from, w.to]) if (hosts.has(e.component)) landed.add(`${e.component}.${e.terminal}`);
    out.push(`- **${b.id} rear face** — ${total} cavities, ${landed.size} with a wire → **${total - landed.size} cavity plugs** (derived; includes every relay's unused 87a + open hole).`);
  }
  out.push("");
  out.push(END);
  void pad;
  return out.join("\n");
}

export function currentDoc(): string {
  return readFileSync(DOC, "utf8");
}

export function withGenerated(doc: string, block: string): string {
  const s = doc.indexOf(START);
  const e = doc.indexOf(END);
  if (s === -1 || e === -1) throw new Error(`FUSE-RELAY-LAYOUT.md is missing the generated markers (${START} … ${END})`);
  return doc.slice(0, s) + block + doc.slice(e + END.length);
}

export function expectedDoc(): string {
  return withGenerated(currentDoc(), generate());
}

if (process.argv[1] === import.meta.filename) {
  const next = expectedDoc();
  if (process.argv.includes("--check")) {
    if (next !== currentDoc()) {
      console.error("FUSE-RELAY-LAYOUT.md is STALE — run: npx tsx scripts/gen-fuse-relay-layout.ts");
      process.exit(1);
    }
    console.log("FUSE-RELAY-LAYOUT.md is up to date.");
  } else {
    writeFileSync(DOC, next);
    console.log("FUSE-RELAY-LAYOUT.md regenerated.");
  }
}
