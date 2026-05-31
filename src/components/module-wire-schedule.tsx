/**
 * Per-module printable wire schedule. The circle diagram visualises
 * routing; this table is what you take to the bench — every wire that
 * belongs to this module's build, with the data you need WITHOUT
 * having to hover (hover doesn't survive print, and a paper schedule
 * is what stays clipped to the workbench).
 *
 * Columns picked for the crimp-and-cut workflow: Dymo label, where it
 * goes, gauge to buy, cut length, insulation colour, and the via
 * connector (so you know which housing the wire passes through). The
 * footer aggregates total cut-length per gauge so you can compare
 * against the wire reels you have in hand before starting.
 */
import { resolvedWires } from "@/data/harness";
import { modulesForWire } from "@/data/harness/modules";
import { logicalBulkheads, connectorGroups } from "@/data/harness/connectors";
import { diodes } from "@/data/harness/diodes";
import { allNodes } from "@/data/harness";
import { parseWireColor, swatchBackground } from "@/data/harness/wire-colors";

const nodeName = new Map(allNodes.map((n) => [n.id, n.name]));
const bulkheadName = new Map(logicalBulkheads.map((b) => [b.id, b.name]));
const diodeWireIds = new Set(diodes.map((d) => d.onWire));
const mountedIn = new Map(allNodes.filter((n) => n.mountedIn).map((n) => [n.id, n.mountedIn!]));
// When the user selects a connector GROUP id (e.g. "firewall") in the
// diagram, expand it to its member bulkheads so wires whose via lists
// reference the individual bulkheads also count as "touching" the group.
const groupMembers = new Map(connectorGroups.map((g) => [g.id, g.memberIds]));

const endLabel = (comp: string, term: string) => {
  const name = nodeName.get(comp);
  return name ? `${name} · ${term}` : `${comp} · ${term}`;
};

// Does this wire physically involve one of the selected box ids? A wire
// "touches" a selection if either endpoint matches (directly OR via the
// component's mountedIn block — selecting PDM should highlight wires to
// any relay mountedIn PDM), or the wire's via list contains the box id
// (selecting bh1 should highlight every wire that crosses it).
function wireTouchesSelection(
  w: (typeof resolvedWires)[number],
  selection: Set<string>,
): boolean {
  if (selection.size === 0) return false;
  // Expand group selections to their member bulkheads — a wire crossing
  // bh1 (which is part of the "firewall" group) should count as touching
  // when the user selected "firewall" in the diagram.
  const expanded = new Set(selection);
  for (const id of selection) {
    const members = groupMembers.get(id);
    if (members) for (const m of members) expanded.add(m);
  }
  for (const ep of [w.from.component, w.to.component]) {
    if (expanded.has(ep)) return true;
    const host = mountedIn.get(ep);
    if (host && expanded.has(host)) return true;
  }
  for (const v of w.via ?? []) {
    if (expanded.has(v)) return true;
  }
  return false;
}

export function ModuleWireSchedule({
  moduleId,
  selectedBoxIds,
}: {
  moduleId: string;
  // Box IDs currently selected in the diagram above (component ids /
  // connector ids / mountedIn block ids). Wires that touch any of these
  // sort to the TOP and render at full opacity; the rest stay in their
  // original order but get dimmed. Empty/undefined = no highlighting.
  selectedBoxIds?: Set<string>;
}) {
  const wires = resolvedWires.filter((w) => modulesForWire(w).includes(moduleId));
  if (wires.length === 0) return null;
  const selection = selectedBoxIds ?? new Set<string>();
  const hasSelection = selection.size > 0;
  // Stable sort that keeps original order WITHIN each group but pulls
  // selection-matching wires to the top.
  const displayWires = hasSelection
    ? [...wires].sort((a, b) => {
        const ta = wireTouchesSelection(a, selection) ? 0 : 1;
        const tb = wireTouchesSelection(b, selection) ? 0 : 1;
        return ta - tb;
      })
    : wires;

  // Aggregate cut-length per buy-tier gauge for the materials summary.
  const byTier = new Map<string, { mm2: number; mm: number; count: number }>();
  for (const w of wires) {
    if (w.future) continue; // exclude future wires from material totals (not built yet)
    const cur = byTier.get(w.tierId) ?? { mm2: w.recMm2, mm: 0, count: 0 };
    cur.mm += w.lengthMm;
    cur.count += 1;
    byTier.set(w.tierId, cur);
  }
  const tiers = [...byTier.entries()].sort((a, b) => b[1].mm2 - a[1].mm2);

  return (
    <details className="mt-4 group">
      <summary className="cursor-pointer select-none flex items-baseline justify-between gap-2 flex-wrap list-none [&::-webkit-details-marker]:hidden hover:text-fg">
        <div className="text-[11px] uppercase tracking-wide text-muted flex items-center gap-1.5">
          <span className="inline-block transition-transform group-open:rotate-90 text-accent">▸</span>
          Wire schedule — every wire to crimp / cut for this module
        </div>
        <div className="text-[11px] text-muted">{wires.length} wires{wires.some((w) => w.future) && ` (${wires.filter((w) => w.future).length} future)`}</div>
      </summary>
      <div className="overflow-auto border rounded mt-1.5">
        <table className="w-full text-xs">
          <thead className="bg-panel-2 text-muted">
            <tr>
              <th className="text-left px-2 py-1 font-medium">Label</th>
              <th className="text-left px-2 py-1 font-medium">From</th>
              <th className="text-left px-2 py-1 font-medium">To</th>
              <th className="text-left px-2 py-1 font-medium">Via</th>
              <th className="text-left px-2 py-1 font-medium">Gauge</th>
              <th className="text-right px-2 py-1 font-medium">Cut</th>
              <th className="text-left px-2 py-1 font-medium">Colour</th>
              <th className="text-left px-2 py-1 font-medium">Notes</th>
            </tr>
          </thead>
          <tbody>
            {displayWires.map((w) => {
              const colour = parseWireColor(w.color);
              const bg = w.color ? swatchBackground(w.color) : undefined;
              const via = (w.via ?? []).map((v) => bulkheadName.get(v) ?? v).join(", ");
              const touches = hasSelection && wireTouchesSelection(w, selection);
              // Two dimming sources compose: future wires are always
              // 0.55-dimmed; non-matching wires (when a selection is active)
              // get an EXTRA 0.4× dim on top.
              const opacity =
                hasSelection && !touches
                  ? (w.future ? 0.55 * 0.45 : 0.35)
                  : w.future
                    ? 0.55
                    : undefined;
              return (
                <tr key={w.id} className="border-t" style={opacity !== undefined ? { opacity } : undefined}>
                  <td className="px-2 py-1 font-mono whitespace-nowrap">{w.label}</td>
                  <td className="px-2 py-1 text-muted">{endLabel(w.from.component, w.from.terminal)}</td>
                  <td className="px-2 py-1 text-muted">{endLabel(w.to.component, w.to.terminal)}</td>
                  <td className="px-2 py-1 text-muted">{via}</td>
                  <td className="px-2 py-1 font-mono whitespace-nowrap"><span className="px-1 rounded bg-panel-2">{w.tierId}</span> {w.recMm2}<span className="text-muted">mm²</span></td>
                  <td className="px-2 py-1 font-mono text-right whitespace-nowrap">{(w.lengthMm / 1000).toFixed(2)}m</td>
                  <td className="px-2 py-1 whitespace-nowrap">
                    {bg && <span className="inline-block w-3 h-3 rounded-sm border align-middle mr-1" style={{ background: bg }} />}
                    <span className="text-muted">{colour ? (colour.stripeName ? `${colour.baseName}/${colour.stripeName}` : colour.baseName) : (w.color ?? "—")}</span>
                  </td>
                  <td className="px-2 py-1 text-muted whitespace-nowrap">
                    {w.future && <span title="future / not yet built">⊘ future</span>}
                    {diodeWireIds.has(w.id) && <span title="signal diode inline" className="text-accent-2 ml-1">⬩ diode</span>}
                    {w.module && w.module !== moduleId && <span title={`owned by ${w.module}`} className="ml-1">↗ {w.module}</span>}
                  </td>
                </tr>
              );
            })}
          </tbody>
          {tiers.length > 0 && (
            <tfoot>
              <tr className="bg-panel-2 text-xs">
                <td colSpan={5} className="px-2 py-1 text-right font-medium text-muted">Active-build cut totals per gauge:</td>
                <td colSpan={3} className="px-2 py-1 font-mono">
                  {tiers.map(([tierId, t]) => (
                    <span key={tierId} className="mr-3 whitespace-nowrap">
                      <span className="px-1 rounded bg-panel-3 border">{tierId}</span> {t.mm2}mm² · {(t.mm / 1000).toFixed(2)}m ({t.count} wire{t.count === 1 ? "" : "s"})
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
