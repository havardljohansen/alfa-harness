/**
 * Per-module printable CUT LIST (alfa-harness#28). The circle diagram shows
 * routing; this table is what you take to the bench.
 *
 * One row per PHYSICAL PIECE, not per wire: a wire that crosses a bulkhead is
 * two or three pieces, each cut, labelled and crimped on its own, and each on
 * the sheet of the module it lies in (cut-list.ts). Each end names the terminal
 * part, its gender, the seal and the cavity — the same functions the order list
 * uses, so the sheet and the order cannot disagree. Tick boxes for cut /
 * labelled / end A / end B / tested.
 *
 * No colour column: the build uses one wire colour and printed labels
 * (build-order.ts). The factory colours are on /original.
 */
import { connectorGroups } from "@/data/harness/connectors";
import { diodes } from "@/data/harness/diodes";
import { allNodes } from "@/data/harness";
import { piecesForModule, type Piece, type PieceEnd } from "@/data/harness/cut-list";
import { TERM_LABEL } from "@/data/harness/terminations";

const diodeWireIds = new Set(diodes.map((d) => d.onWire));
const mountedIn = new Map(allNodes.filter((n) => n.mountedIn).map((n) => [n.id, n.mountedIn!]));
// When the user selects a connector GROUP id (e.g. "firewall") in the
// diagram, expand it to its member bulkheads so pieces that end at the
// individual bulkheads also count as "touching" the group.
const groupMembers = new Map(connectorGroups.map((g) => [g.id, g.memberIds]));

// Does this piece involve one of the selected box ids? Either end matches
// directly or via the component's mountedIn block (selecting a block
// highlights pieces to any relay in it).
function pieceTouchesSelection(p: Piece, selection: Set<string>): boolean {
  if (selection.size === 0) return false;
  const expanded = new Set(selection);
  for (const id of selection) {
    const members = groupMembers.get(id);
    if (members) for (const m of members) expanded.add(m);
  }
  for (const at of [p.a.at, p.b.at]) {
    if (expanded.has(at)) return true;
    const host = mountedIn.get(at);
    if (host && expanded.has(host)) return true;
  }
  return false;
}

const isConnectorEnd = (e: PieceEnd) => e.kind === "gt280" || e.kind === "gt150";

function EndCell({ e }: { e: PieceEnd }) {
  return (
    <td className="px-2 py-1 align-top">
      <div className="text-muted">{e.name}</div>
      <div className="font-mono text-[11px] leading-tight" title={TERM_LABEL[e.kind]}>
        {e.pn || <span className="text-warn">{e.kind} — pick</span>}
        {e.cavity && <span className="text-muted"> · cav {e.cavity}</span>}
        {e.seal && <span className="text-muted"> · seal {e.seal}</span>}
      </div>
      {isConnectorEnd(e) && e.gender && (
        <div className="text-[10px] leading-tight text-accent-2" data-gender title="Terminal gender to crimp on this end (female = the side nearer the battery)">
          {e.name.length <= 8 ? e.name : e.at.toUpperCase()} {e.gender}
        </div>
      )}
    </td>
  );
}

const TICKS = ["Cut", "Label", "A", "B", "Test"];

export function ModuleWireSchedule({
  moduleId,
  selectedBoxIds,
}: {
  moduleId: string;
  // Box IDs currently selected in the diagram above (component ids /
  // connector ids / mountedIn block ids). Pieces that touch any of these
  // sort to the TOP and render at full opacity; the rest stay in their
  // original order but get dimmed. Empty/undefined = no highlighting.
  selectedBoxIds?: Set<string>;
}) {
  const pieces = piecesForModule(moduleId);
  if (pieces.length === 0) return null;
  const selection = selectedBoxIds ?? new Set<string>();
  const hasSelection = selection.size > 0;
  const display = hasSelection
    ? [...pieces].sort((a, b) => (pieceTouchesSelection(a, selection) ? 0 : 1) - (pieceTouchesSelection(b, selection) ? 0 : 1))
    : pieces;

  // Cut-length total per buy-tier gauge, for the materials check.
  const byTier = new Map<string, { mm2: number; mm: number; count: number }>();
  for (const p of pieces) {
    if (p.wire.future) continue; // future pieces are not built yet
    const cur = byTier.get(p.wire.tierId) ?? { mm2: p.wire.recMm2, mm: 0, count: 0 };
    cur.mm += p.mm;
    cur.count += 1;
    byTier.set(p.wire.tierId, cur);
  }
  const tiers = [...byTier.entries()].sort((a, b) => b[1].mm2 - a[1].mm2);
  const futureCount = pieces.filter((p) => p.wire.future).length;

  return (
    // OPEN by default (2026-08-02): a closed <details> does not print in
    // Chromium, and the click-a-box highlight is invisible while collapsed.
    <details className="mt-4 group" open>
      <summary className="cursor-pointer select-none flex items-baseline justify-between gap-2 flex-wrap list-none [&::-webkit-details-marker]:hidden hover:text-fg">
        <div className="text-[11px] uppercase tracking-wide text-muted flex items-center gap-1.5">
          <span className="inline-block transition-transform group-open:rotate-90 text-accent">▸</span>
          Cut list — one row per piece of wire to cut and crimp for this module
        </div>
        <div className="text-[11px] text-muted">{pieces.length} pieces{futureCount > 0 && ` (${futureCount} future)`}</div>
      </summary>
      <div className="overflow-auto border rounded mt-1.5">
        <table className="w-full text-xs" data-testid="cut-list">
          <thead className="bg-panel-2 text-muted">
            <tr>
              <th className="text-left px-2 py-1 font-medium w-px whitespace-nowrap">Label</th>
              <th className="text-left px-2 py-1 font-medium w-px whitespace-nowrap">Size</th>
              <th className="text-right px-2 py-1 font-medium w-px whitespace-nowrap" title="Cut to this length once it is measured. Until then the figure is an estimate and is marked do not cut.">Cut to</th>
              <th className="text-left px-2 py-1 font-medium">End A — terminal · cavity · seal</th>
              <th className="text-left px-2 py-1 font-medium">End B — terminal · cavity · seal</th>
              {TICKS.map((t) => (
                <th key={t} className="px-1 py-1 font-medium w-px text-center">{t}</th>
              ))}
              <th className="text-left px-2 py-1 font-medium w-px whitespace-nowrap">Notes</th>
            </tr>
          </thead>
          <tbody>
            {display.map((p) => {
              const w = p.wire;
              const touches = hasSelection && pieceTouchesSelection(p, selection);
              // Future pieces are always dimmed; non-matching pieces get an
              // extra dim while a selection is active.
              const opacity = hasSelection && !touches ? (w.future ? 0.55 * 0.45 : 0.35) : w.future ? 0.55 : undefined;
              return (
                <tr key={`${w.id}-${p.n}`} className="border-t" style={opacity !== undefined ? { opacity } : undefined}>
                  <td className="px-2 py-1 font-mono whitespace-nowrap align-top">{w.label}</td>
                  <td className="px-2 py-1 font-mono whitespace-nowrap align-top"><span className="px-1 rounded bg-panel-2">{w.tierId}</span> {w.recMm2}<span className="text-muted">mm²</span></td>
                  <td className="px-2 py-1 font-mono text-right whitespace-nowrap align-top">
                    <div className="text-sm leading-tight">{(p.mm / 1000).toFixed(2)}m</div>
                    {p.measured ? (
                      <div className="text-ok text-[10px] leading-tight" data-length="measured">measured</div>
                    ) : (
                      <div
                        className="text-warn text-[10px] leading-tight font-semibold"
                        data-length="estimate"
                        title="ESTIMATE — do not cut. Measure the run in the car first (MEASURE-CHECKLIST.md)."
                      >
                        est · do not cut
                      </div>
                    )}
                  </td>
                  <EndCell e={p.a} />
                  <EndCell e={p.b} />
                  {TICKS.map((t) => (
                    <td key={t} className="px-1 py-1 text-center align-top text-muted" aria-label={`${t} done`}>☐</td>
                  ))}
                  <td className="px-2 py-1 text-muted whitespace-nowrap align-top">
                    {p.of > 1 && <span title="This wire is cut at a connector: this row is one of its pieces">piece {p.n}/{p.of}</span>}
                    {w.future && <span title="future / not yet built" className="ml-1">⊘ future</span>}
                    {diodeWireIds.has(w.id) && <span title="signal diode inline" className="text-accent-2 ml-1">⬩ diode</span>}
                  </td>
                </tr>
              );
            })}
          </tbody>
          {tiers.length > 0 && (
            <tfoot>
              <tr className="bg-panel-2 text-xs">
                <td colSpan={3} className="px-2 py-1 text-right font-medium text-muted">Cut totals per size (active pieces):</td>
                <td colSpan={8} className="px-2 py-1 font-mono">
                  {tiers.map(([tierId, t]) => (
                    <span key={tierId} className="mr-3 whitespace-nowrap">
                      <span className="px-1 rounded bg-panel-3 border">{tierId}</span> {t.mm2}mm² · {(t.mm / 1000).toFixed(2)}m ({t.count} piece{t.count === 1 ? "" : "s"})
                    </span>
                  ))}
                </td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </details>
  );
}
