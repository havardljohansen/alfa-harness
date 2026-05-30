/**
 * Generates a focused HTML page listing only the Mouser ADD-ON items
 * (bomGaps) — what to add to the next order. Clickable PN links to
 * Mouser. Output goes to stdout; pipe to a file then convert with
 * Chrome headless to PDF.
 *
 * Run: npx tsx scripts/gen-mouser-addon-html.ts > /tmp/mouser-addon.html
 *
 * Then: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
 *   --headless --disable-gpu --no-pdf-header-footer \
 *   --print-to-pdf=reference/MOUSER_add-on_shopping_list_YYYY-MM-DD.pdf \
 *   --no-margins file:///tmp/mouser-addon.html
 */
import { bomGaps } from "../src/data/harness/parts";

// PN prefix → Mouser search URL (Mouser PNs typically take the "MFG PN" part).
// Examples we want to linkify:
//   829-15326640      (Aptiv, prefix 829-)
//   893-301-1C-S-R1-12VD  (Song Chuan, prefix 893-)
//   576-PDM31002ZXM   (Littelfuse, prefix 576-)
//   637-1N5822        (Vishay, prefix 637-)
//   863-1N4007G       (Vishay, prefix 863-)
//   571-1217084-1     (TE Connectivity, prefix 571-)
//   504-15306-2-2-4   (Bussmann, prefix 504-)
const PN_RE = /\b(829|893|576|637|863|571|504|863)-[A-Z0-9-]+/g;

function linkifyPNs(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(PN_RE, (pn) => {
      const mouserUrl = `https://www.mouser.com/ProductDetail/${pn}`;
      return `<a href="${mouserUrl}">${pn}</a>`;
    });
}

const ts = new Date().toISOString().slice(0, 10);

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Mouser add-on shopping list — ${ts}</title>
<style>
  @page { size: A4; margin: 14mm; }
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif;
         font-size: 10.5pt; line-height: 1.4; color: #111; max-width: 180mm; margin: 0; }
  h1 { font-size: 18pt; margin: 0 0 4pt 0; }
  h2 { font-size: 12pt; margin: 16pt 0 4pt 0; padding-top: 8pt; border-top: 1px solid #ccc; }
  .meta { color: #555; font-size: 9pt; margin-bottom: 12pt; }
  .reason { color: #444; font-size: 9.5pt; margin: 2pt 0 6pt 0; }
  pre { background: #f6f7f8; padding: 8pt; border-radius: 4pt; font-size: 9pt; line-height: 1.35;
        white-space: pre-wrap; word-wrap: break-word; margin: 4pt 0; }
  a { color: #0b5cad; text-decoration: none; }
  a:hover { text-decoration: underline; }
  .qty { font-size: 9pt; color: #666; font-style: italic; }
  .category { display: inline-block; font-size: 8pt; background: #eef; color: #336;
              padding: 1pt 5pt; border-radius: 3pt; margin-left: 6pt; vertical-align: middle; }
  .header-note { background: #fffbe6; border: 1px solid #f0d76b; padding: 6pt 10pt;
                 border-radius: 4pt; font-size: 9.5pt; margin: 8pt 0 14pt 0; }
</style>
</head>
<body>
  <h1>Alfa GT 1300 Junior — Mouser add-on shopping list</h1>
  <div class="meta">Generated ${ts}. Items to add to the next Mouser order. PNs are clickable to Mouser.</div>
  <div class="header-note">
    <strong>Free-shipping note:</strong> Per chat agreement with Mouser CS rep Anoop on 2026-05-29,
    add-on items can be appended to <strong>sales order 280336112</strong> after that order ships,
    without a fresh shipping charge. Save this list, then place via chat or web update.
  </div>
${bomGaps
  .map(
    (g) => `
  <section>
    <h2>${g.item}<span class="category">${g.category}</span></h2>
    <div class="qty">Qty: ${g.qty}</div>
    <div class="reason">${linkifyPNs(g.reason)}</div>
    ${g.suggestion ? `<pre>${linkifyPNs(g.suggestion)}</pre>` : ""}
  </section>`,
  )
  .join("")}
</body>
</html>`;

process.stdout.write(html);
