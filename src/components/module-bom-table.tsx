/**
 * Owned vs to-buy for one module (alfa-harness#6). The rows are derived from
 * the model (module-bom.ts), not from the free-text parts list. The status is
 * for the whole build: stock is one pool shared by all modules.
 */
import { moduleBom, crimpCounts, CRIMP_SHORT, type BomStatus } from "@/data/harness/module-bom";

const STATUS: Record<BomStatus, { text: string; cls: string }> = {
  owned: { text: "owned", cls: "text-ok" },
  "to-buy": { text: "to buy", cls: "text-warn font-semibold" },
  pick: { text: "pick a part", cls: "text-warn" },
};

export function ModuleBomTable({ moduleId }: { moduleId: string }) {
  const rows = moduleBom(moduleId);
  if (rows.length === 0) return null;
  const toBuy = rows.filter((r) => r.status !== "owned").length;
  const crimps = crimpCounts(moduleId);
  const totalCrimps = crimps.reduce((s, c) => s + c.n, 0);
  return (
    <div className="mt-2">
      {totalCrimps > 0 && (
        <div className="text-xs mb-1" data-testid="crimp-counts" title="One crimp per end of each built piece in this module (future wires left out)">
          <span className="text-muted">Crimps:</span> <span className="font-mono">{totalCrimps}</span>
          <span className="text-muted"> — {crimps.map((c) => `${c.n} ${CRIMP_SHORT[c.kind]}`).join(" · ")}</span>
        </div>
      )}
      <div className="text-[11px] uppercase tracking-wide text-muted mb-1">
        Owned vs to buy — {rows.length} lines, {toBuy} not covered by stock
      </div>
      <div className="overflow-auto border rounded">
        <table className="w-full text-xs" data-testid="module-bom">
          <thead className="bg-panel-2 text-muted">
            <tr>
              <th className="text-left px-2 py-1 font-medium">Part</th>
              <th className="text-left px-2 py-1 font-medium">PN</th>
              <th className="text-right px-2 py-1 font-medium" title="Quantity this module uses">Qty</th>
              <th className="text-left px-2 py-1 font-medium">Status</th>
              <th className="text-left px-2 py-1 font-medium" title="All modules together: need (terminals include the 20 % spare) / owned / to buy">Whole build</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={`${r.pn}-${i}`} className="border-t" data-status={r.status}>
                <td className="px-2 py-1">{r.what}</td>
                <td className="px-2 py-1 font-mono whitespace-nowrap">{r.pn || "—"}</td>
                <td className="px-2 py-1 font-mono text-right">{r.qty}</td>
                <td className={`px-2 py-1 whitespace-nowrap ${STATUS[r.status].cls}`}>{STATUS[r.status].text}</td>
                <td className="px-2 py-1 font-mono whitespace-nowrap text-muted">
                  {r.poolNeed !== undefined ? `need ${r.poolNeed} · own ${r.poolOwned} · buy ${r.poolBuy}` : "see /shopping"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
