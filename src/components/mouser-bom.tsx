"use client";

// Mouser BOM upload file: one row per Mouser part number with the quantity to
// BUY. Upload it in Mouser's BOM tool (My Mouser → BOM Tool → Upload), which
// shows stock, minimum order, multiples and lifecycle for every line before
// anything goes into the cart. Lines with no Mouser PN are listed for manual
// ordering so nothing is lost.
import { useState } from "react";
import type { MouserLine } from "@/data/harness";

const cell = (s: string) => (/[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);

export function MouserBom({ lines, byHand }: { lines: MouserLine[]; byHand: string[] }) {
  const [copied, setCopied] = useState(false);
  const csv = ["Mouser Part Number,Quantity,Customer Part Number", ...lines.map((l) => [l.mouserPn, String(l.qty), l.what.slice(0, 60)].map(cell).join(","))].join("\n");
  const download = () => {
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "alfa-gt-harness-mouser-bom.csv";
    a.click();
    URL.revokeObjectURL(url);
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(lines.map((l) => `${l.mouserPn}|${l.qty}`).join("\n"));
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard blocked — ignore */
    }
  };
  return (
    <div className="space-y-2" data-testid="mouser-bom">
      <div className="flex gap-2 flex-wrap">
        <button onClick={download} className="text-xs px-2.5 py-1 rounded bg-accent text-white font-medium hover:opacity-90">
          Download Mouser BOM ({lines.length} lines)
        </button>
        <button onClick={copy} className="text-xs px-2.5 py-1 rounded border hover:bg-panel-2" title="PN|qty lines, for Mouser's paste box">
          {copied ? "Copied ✓" : "Copy as PN|qty"}
        </button>
      </div>
      <p className="text-xs text-muted">
        Quantities are what to <b>buy</b> (need + spares − owned). Upload the file in Mouser&apos;s BOM tool, or paste the PN|qty lines
        into its paste box. Check every line it flags (no stock, minimum order, end of life) before you add the BOM to the cart.
      </p>
      {byHand.length > 0 && (
        <details className="text-xs">
          <summary className="cursor-pointer text-muted">Not in the file — order or choose by hand ({byHand.length})</summary>
          <ul className="list-disc pl-5 mt-1 space-y-0.5">
            {byHand.map((b) => (
              <li key={b}>{b}</li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
