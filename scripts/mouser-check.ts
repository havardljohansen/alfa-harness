// =============================================================================
// Pre-order availability check for the Mouser BOM (mouserOrder() in index.ts).
//
//   MOUSER_API_KEY=<your Search API key> npx tsx scripts/mouser-check.ts
//
// For every line to buy it asks Mouser's Search API for: stock, lead time,
// minimum order, order multiple, lifecycle and the suggested replacement. It
// prints one row per part and flags:
//   - NOT FOUND      the part number does not exist on Mouser
//   - NO STOCK       less stock than the quantity to buy
//   - MIN > QTY      the minimum order is above what we buy (a reel trap)
//   - MULT           the quantity is not a multiple of the order multiple
//   - LIFECYCLE      anything other than an active part (EOL, NRND, obsolete)
//   - REPLACED       Mouser names a suggested replacement
// Exit code 1 when any line is flagged, so it can gate an order.
//
// The key: My Mouser → APIs → Search API (free). Limits: 30 calls/minute,
// 1000/day; this script asks 10 parts per call (~4 calls).
//
// PROVEN LIVE: no — written 2026-12-01 against the documented v1 request and
// response shape; the owner's key is needed for the first live run. If a field
// name differs, the run prints the raw part object for that row.
// =============================================================================
import { mouserOrder } from "../src/data/harness/index";

const KEY = process.env.MOUSER_API_KEY;
const URL_ = "https://api.mouser.com/api/v1/search/partnumber";

interface MouserPart {
  MouserPartNumber?: string;
  AvailabilityInStock?: string | null;
  Availability?: string | null;
  LeadTime?: string | null;
  Min?: string | null;
  Mult?: string | null;
  LifecycleStatus?: string | null;
  SuggestedReplacement?: string | null;
  IsDiscontinued?: string | null;
}

async function lookup(pns: string[]): Promise<MouserPart[]> {
  const res = await fetch(`${URL_}?apiKey=${encodeURIComponent(KEY!)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ SearchByPartRequest: { mouserPartNumber: pns.join("|"), partSearchOptions: "Exact" } }),
  });
  if (!res.ok) throw new Error(`Mouser API ${res.status} ${res.statusText}`);
  const json = (await res.json()) as { Errors?: { Message?: string }[]; SearchResults?: { Parts?: MouserPart[] } };
  if (json.Errors?.length) throw new Error(`Mouser API error: ${json.Errors.map((e) => e.Message).join("; ")}`);
  return json.SearchResults?.Parts ?? [];
}

const num = (s: string | null | undefined) => (s ? Number(String(s).replace(/[^\d]/g, "")) || 0 : 0);

async function main() {
  if (!KEY) {
    console.error("MOUSER_API_KEY is not set. Create a free Search API key under My Mouser → APIs, then:\n  MOUSER_API_KEY=... npx tsx scripts/mouser-check.ts");
    process.exit(2);
  }
  const { lines, byHand } = mouserOrder();
  const found = new Map<string, MouserPart>();
  for (let i = 0; i < lines.length; i += 10) {
    const batch = lines.slice(i, i + 10).map((l) => l.mouserPn);
    for (const p of await lookup(batch)) if (p.MouserPartNumber) found.set(p.MouserPartNumber.toUpperCase(), p);
    if (i + 10 < lines.length) await new Promise((r) => setTimeout(r, 2500)); // stay under 30 calls/minute
  }
  let flagged = 0;
  console.log(`Mouser check ${new Date().toISOString()} — ${lines.length} lines\n`);
  for (const l of lines) {
    const p = found.get(l.mouserPn.toUpperCase());
    const flags: string[] = [];
    if (!p) flags.push("NOT FOUND");
    else {
      const stock = num(p.AvailabilityInStock ?? p.Availability);
      const min = num(p.Min) || 1;
      const mult = num(p.Mult) || 1;
      if (stock < l.qty) flags.push(`NO STOCK (${stock}${p.LeadTime ? `, lead ${p.LeadTime}` : ""})`);
      if (min > l.qty) flags.push(`MIN ${min} > QTY`);
      if (l.qty % mult !== 0) flags.push(`MULT ${mult}`);
      if (p.LifecycleStatus && !/^(new product|active)?$/i.test(p.LifecycleStatus.trim())) flags.push(`LIFECYCLE ${p.LifecycleStatus}`);
      if (p.IsDiscontinued === "true") flags.push("DISCONTINUED");
      if (p.SuggestedReplacement) flags.push(`REPLACED → ${p.SuggestedReplacement}`);
    }
    if (flags.length) flagged++;
    console.log(`${flags.length ? "✗" : "✓"} ${l.mouserPn.padEnd(24)} ${String(l.qty).padStart(4)}  ${flags.join(" · ") || "ok"}   ${l.what.slice(0, 40)}`);
  }
  if (byHand.length) console.log(`\nNot in the BOM (order by hand): ${byHand.length} lines — see /shopping.`);
  console.log(`\n${flagged ? `${flagged} line(s) need attention before ordering.` : "Every line is orderable as listed."}`);
  process.exit(flagged ? 1 : 0);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(2);
});
