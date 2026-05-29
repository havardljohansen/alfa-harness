"use client";

import { useMemo, useState } from "react";
import { CAR_DIMENSIONS } from "@/data/harness/car-dimensions";
import { componentPositions } from "@/data/harness/positions";
import { harness, resolvedWires } from "@/data/harness";
import { moduleOf } from "@/data/harness/modules";
import { logicalBulkheads } from "@/data/harness/connectors";

/**
 * Top-down 2D layout of the car with positioned components and the wires
 * that connect them. Driver's side (-X) on the LEFT of the page, front of
 * car at the TOP.
 */

const SCALE = 0.18; // px per mm — gives a ~285 × 735 px car body
const PAD = 60; // padding in px around the car outline
const HALF_W = CAR_DIMENSIONS.halfWidth;
const LEN = CAR_DIMENSIONS.length;

// Car-frame (mm) → SVG px
function toX(carX: number) {
  return PAD + (carX + HALF_W) * SCALE;
}
function toY(carY: number) {
  return PAD + carY * SCALE;
}
const SVG_W = PAD * 2 + CAR_DIMENSIONS.width * SCALE;
const SVG_H = PAD * 2 + LEN * SCALE;

// Module-colour palette (matches the visual language used elsewhere)
const moduleColours: Record<string, string> = {
  "main-loom": "#7dd3fc", // sky-300
  "front-clip": "#fde047", // yellow-300
  "dashboard": "#86efac", // green-300
  "rear-boot": "#fca5a5", // red-300
  "engine-nord": "#fdba74", // orange-300
  "engine-155ts": "#c4b5fd", // violet-300
  "fan-adapter": "#f9a8d4", // pink-300
  "dim-adapter": "#67e8f9", // cyan-300
  "switch-cluster": "#a3e635", // lime-400
};
function colourFor(componentId: string) {
  const m = moduleOf(componentId);
  return (m && moduleColours[m]) ?? "#94a3b8"; // slate-400 fallback
}

export function TopViewDiagram() {
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [showWires, setShowWires] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [moduleFilter, setModuleFilter] = useState<string | null>(null);

  // Lookup tables ---------------------------------------------------------
  // Treat fuseBlocks (pdm, rtmr-ign, rtmr-const) and logical bulkheads
  // (bh1-bh4) as renderable nodes too — they're physical boxes / pass-through
  // points you can point at on the car even though the data model keeps them
  // separate from `components`. Squares = fuseBlocks/PDM, diamonds = bulkheads,
  // circles = ordinary components.
  type NodeKind = "component" | "fuseBlock" | "bulkhead";
  type NodeForView = {
    id: string;
    name: string;
    kind: NodeKind;
    future: boolean;
  };
  const allNodesForView: NodeForView[] = useMemo(() => {
    // em1, fc, dl appear in BOTH harness.components (kind: "connector") and
    // logicalBulkheads — dedupe by skipping logicalBulkheads whose id is
    // already a component. Components with kind "connector" render as
    // diamonds (same shape as bulkheads), since they're boundary connectors
    // rather than active components.
    const fromComponents: NodeForView[] = harness.components.map((c) => ({
      id: c.id,
      name: c.name,
      kind: c.kind === "connector" ? ("bulkhead" as const) : ("component" as const),
      future: !!c.future,
    }));
    const componentIds = new Set(fromComponents.map((n) => n.id));
    const fromFuseBlocks: NodeForView[] = harness.fuseBlocks.map((f) => ({
      id: f.id,
      name: f.name,
      kind: "fuseBlock" as const,
      future: false,
    }));
    const fromBulkheads: NodeForView[] = logicalBulkheads
      .filter((b) => !componentIds.has(b.id))
      .map((b) => ({
        id: b.id,
        name: b.name,
        kind: "bulkhead" as const,
        future: false,
      }));
    return [...fromComponents, ...fromFuseBlocks, ...fromBulkheads];
  }, []);
  const componentsById = useMemo(
    () => new Map(allNodesForView.map((n) => [n.id, n])),
    [allNodesForView],
  );

  // Wire polylines. Each wire is routed from its `from` component, through
  // any positioned waypoints in its `via` array (bulkheads, boundary
  // connectors, sw3 cluster, em1/fc/dl, etc.), to its `to` component. This
  // makes the diagram show the real-world routing — wires that cross the
  // firewall visually bundle at bh1/bh2 instead of leaping the firewall at
  // arbitrary angles.
  const wireLines = useMemo(() => {
    const lines: {
      key: string;
      points: string; // "x1,y1 x2,y2 ..."
      future: boolean;
      gaugeClass: string;
      moduleHit: boolean;
    }[] = [];
    for (const w of resolvedWires) {
      const a = componentPositions[w.from.component];
      const b = componentPositions[w.to.component];
      if (!a || !b) continue;
      const pts: { x: number; y: number }[] = [{ x: toX(a.x), y: toY(a.y) }];
      for (const v of w.via ?? []) {
        const p = componentPositions[v];
        if (p) pts.push({ x: toX(p.x), y: toY(p.y) });
      }
      pts.push({ x: toX(b.x), y: toY(b.y) });
      const mods = new Set<string>();
      const mA = moduleOf(w.from.component);
      const mB = moduleOf(w.to.component);
      if (mA) mods.add(mA);
      if (mB) mods.add(mB);
      const moduleHit = moduleFilter ? mods.has(moduleFilter) : true;
      lines.push({
        key: w.id,
        points: pts.map((p) => `${p.x},${p.y}`).join(" "),
        future: !!w.future,
        gaugeClass: w.gaugeClass,
        moduleHit,
      });
    }
    return lines;
  }, [moduleFilter]);

  // All nodes (components, fuseBlocks, bulkheads) that have a position
  const dots = useMemo(() => {
    return allNodesForView
      .filter((n) => componentPositions[n.id])
      .map((n) => {
        const p = componentPositions[n.id]!;
        const mod = moduleOf(n.id);
        const inFilter = moduleFilter ? mod === moduleFilter : true;
        return {
          id: n.id,
          name: n.name,
          x: toX(p.x),
          y: toY(p.y),
          carX: p.x,
          carY: p.y,
          future: n.future,
          kind: n.kind,
          colour: colourFor(n.id),
          mod,
          inFilter,
        };
      });
  }, [moduleFilter, allNodesForView]);

  const modulesInUse = useMemo(() => {
    const s = new Set<string>();
    for (const n of allNodesForView) {
      if (!componentPositions[n.id]) continue;
      const m = moduleOf(n.id);
      if (m) s.add(m);
    }
    return [...s].sort();
  }, [allNodesForView]);

  const positionedCount = dots.length;
  const totalCount = allNodesForView.length;
  const wireRendered = wireLines.length;
  const wireTotal = resolvedWires.length;

  return (
    <div className="space-y-3">
      {/* Controls */}
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <label className="inline-flex items-center gap-1.5">
          <input
            type="checkbox"
            checked={showWires}
            onChange={(e) => setShowWires(e.target.checked)}
          />
          Show wires
        </label>
        <label className="inline-flex items-center gap-1.5">
          <input
            type="checkbox"
            checked={showLabels}
            onChange={(e) => setShowLabels(e.target.checked)}
          />
          Show labels
        </label>
        <div className="flex items-center gap-1.5">
          <span className="text-muted">Module:</span>
          <select
            className="bg-panel border rounded px-1.5 py-0.5"
            value={moduleFilter ?? ""}
            onChange={(e) => setModuleFilter(e.target.value || null)}
          >
            <option value="">(all)</option>
            {modulesInUse.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>
        <div className="ml-auto text-muted text-xs">
          {positionedCount}/{totalCount} components positioned ·{" "}
          {wireRendered}/{wireTotal} wires rendered
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        {/* SVG diagram */}
        <div className="rounded-lg border bg-panel p-2 overflow-auto">
          <svg
            width={SVG_W}
            height={SVG_H}
            viewBox={`0 0 ${SVG_W} ${SVG_H}`}
            style={{ display: "block" }}
          >
            {/* Compass: front-of-car marker */}
            <text
              x={toX(0)}
              y={PAD - 18}
              textAnchor="middle"
              fontSize="11"
              fill="#94a3b8"
            >
              ↑ front of car
            </text>

            {/* Car body outline */}
            <rect
              x={toX(-HALF_W)}
              y={toY(0)}
              width={CAR_DIMENSIONS.width * SCALE}
              height={LEN * SCALE}
              rx={28 * SCALE}
              ry={28 * SCALE}
              fill="#0b0e13"
              stroke="#3f3f46"
              strokeWidth={1.2}
            />

            {/* Front axle */}
            <line
              x1={toX(-CAR_DIMENSIONS.trackFront / 2)}
              y1={toY(CAR_DIMENSIONS.frontAxleY)}
              x2={toX(CAR_DIMENSIONS.trackFront / 2)}
              y2={toY(CAR_DIMENSIONS.frontAxleY)}
              stroke="#52525b"
              strokeWidth={3}
              strokeLinecap="round"
            />
            {/* Front wheels */}
            <rect
              x={toX(-CAR_DIMENSIONS.trackFront / 2 - 90)}
              y={toY(CAR_DIMENSIONS.frontAxleY - 200)}
              width={50 * SCALE}
              height={400 * SCALE}
              fill="#1e293b"
              stroke="#475569"
              strokeWidth={0.8}
            />
            <rect
              x={toX(CAR_DIMENSIONS.trackFront / 2 + 40)}
              y={toY(CAR_DIMENSIONS.frontAxleY - 200)}
              width={50 * SCALE}
              height={400 * SCALE}
              fill="#1e293b"
              stroke="#475569"
              strokeWidth={0.8}
            />
            {/* Rear axle */}
            <line
              x1={toX(-CAR_DIMENSIONS.trackRear / 2)}
              y1={toY(CAR_DIMENSIONS.rearAxleY)}
              x2={toX(CAR_DIMENSIONS.trackRear / 2)}
              y2={toY(CAR_DIMENSIONS.rearAxleY)}
              stroke="#52525b"
              strokeWidth={3}
              strokeLinecap="round"
            />
            {/* Rear wheels */}
            <rect
              x={toX(-CAR_DIMENSIONS.trackRear / 2 - 90)}
              y={toY(CAR_DIMENSIONS.rearAxleY - 200)}
              width={50 * SCALE}
              height={400 * SCALE}
              fill="#1e293b"
              stroke="#475569"
              strokeWidth={0.8}
            />
            <rect
              x={toX(CAR_DIMENSIONS.trackRear / 2 + 40)}
              y={toY(CAR_DIMENSIONS.rearAxleY - 200)}
              width={50 * SCALE}
              height={400 * SCALE}
              fill="#1e293b"
              stroke="#475569"
              strokeWidth={0.8}
            />

            {/* Firewall — Y=1745 measured at main pass-through hole */}
            <line
              x1={toX(-HALF_W + 30)}
              y1={toY(1745)}
              x2={toX(HALF_W - 30)}
              y2={toY(1745)}
              stroke="#3f3f46"
              strokeDasharray="4 4"
              strokeWidth={0.8}
            />
            <text
              x={toX(HALF_W) - 4}
              y={toY(1745) - 3}
              fontSize="9"
              fill="#71717a"
              textAnchor="end"
            >
              firewall
            </text>

            {/* Wires — polyline routed through positioned waypoints in `via` */}
            {showWires &&
              wireLines.map((w) => (
                <polyline
                  key={w.key}
                  points={w.points}
                  fill="none"
                  stroke={w.moduleHit ? "#fb923c" : "#3f3f46"}
                  strokeOpacity={w.moduleHit ? (w.future ? 0.3 : 0.55) : 0.15}
                  strokeWidth={w.gaugeClass === "high" || w.gaugeClass === "feed" || w.gaugeClass === "main" ? 1.6 : 0.7}
                  strokeDasharray={w.future ? "3 3" : undefined}
                  strokeLinejoin="round"
                />
              ))}

            {/* Components (circles) + fuseBlocks (squares) + bulkheads (diamonds) */}
            {dots.map((d) => {
              const big = hoverId === d.id;
              const opacity = d.inFilter ? 1 : 0.25;
              const tooltip = (
                <title>
                  {d.id} — {d.name}
                  {"\n"}({d.carX} mm, {d.carY} mm){d.mod ? `\nmodule: ${d.mod}` : ""}
                </title>
              );
              const onMouseEnter = () => setHoverId(d.id);
              const onMouseLeave = () => setHoverId(null);
              const cursorStyle = { cursor: "pointer" };
              let shape;
              if (d.kind === "fuseBlock") {
                const s = big ? 14 : 10;
                shape = (
                  <rect
                    x={d.x - s / 2}
                    y={d.y - s / 2}
                    width={s}
                    height={s}
                    fill={d.colour}
                    fillOpacity={0.95}
                    stroke="#0b0e13"
                    strokeWidth={1.5}
                    onMouseEnter={onMouseEnter}
                    onMouseLeave={onMouseLeave}
                    style={cursorStyle}
                  >
                    {tooltip}
                  </rect>
                );
              } else if (d.kind === "bulkhead") {
                const r = big ? 7 : 5;
                shape = (
                  <polygon
                    points={`${d.x},${d.y - r} ${d.x + r},${d.y} ${d.x},${d.y + r} ${d.x - r},${d.y}`}
                    fill={d.colour}
                    fillOpacity={0.95}
                    stroke="#0b0e13"
                    strokeWidth={1.5}
                    onMouseEnter={onMouseEnter}
                    onMouseLeave={onMouseLeave}
                    style={cursorStyle}
                  >
                    {tooltip}
                  </polygon>
                );
              } else {
                shape = (
                  <circle
                    cx={d.x}
                    cy={d.y}
                    r={big ? 6 : 4}
                    fill={d.colour}
                    fillOpacity={d.future ? 0.4 : 0.95}
                    stroke="#0b0e13"
                    strokeWidth={1}
                    onMouseEnter={onMouseEnter}
                    onMouseLeave={onMouseLeave}
                    style={cursorStyle}
                  >
                    {tooltip}
                  </circle>
                );
              }
              return (
                <g key={d.id} opacity={opacity}>
                  {shape}
                  {showLabels && (
                    <text
                      x={d.x + 8}
                      y={d.y + 3}
                      fontSize="9"
                      fill="#cbd5e1"
                      style={{ pointerEvents: "none" }}
                    >
                      {d.id}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>

        {/* Legend + hover info */}
        <div className="flex-1 min-w-[220px] space-y-3">
          <div className="rounded-lg border bg-panel p-3 text-sm">
            <div className="font-semibold mb-1.5">Modules</div>
            <ul className="space-y-1">
              {modulesInUse.map((m) => (
                <li key={m} className="flex items-center gap-2 text-xs">
                  <span
                    className="inline-block w-3 h-3 rounded-full"
                    style={{ background: moduleColours[m] ?? "#94a3b8" }}
                  />
                  <code>{m}</code>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-lg border bg-panel p-3 text-sm">
            <div className="font-semibold mb-1.5">Shapes</div>
            <ul className="space-y-1 text-xs">
              <li className="flex items-center gap-2">
                <svg width="14" height="14"><circle cx="7" cy="7" r="4" fill="#94a3b8" stroke="#0b0e13" /></svg>
                <span>component</span>
              </li>
              <li className="flex items-center gap-2">
                <svg width="14" height="14"><rect x="2" y="2" width="10" height="10" fill="#94a3b8" stroke="#0b0e13" /></svg>
                <span>fuseBlock (RTMR, PDM)</span>
              </li>
              <li className="flex items-center gap-2">
                <svg width="14" height="14"><polygon points="7,2 12,7 7,12 2,7" fill="#94a3b8" stroke="#0b0e13" /></svg>
                <span>bulkhead (bh1-bh4)</span>
              </li>
            </ul>
          </div>

          <div className="rounded-lg border bg-panel p-3 text-sm">
            <div className="font-semibold mb-1">Hovered</div>
            {hoverId ? (
              <div className="text-xs space-y-0.5">
                <div>
                  <code>{hoverId}</code>
                </div>
                <div className="text-muted">
                  {componentsById.get(hoverId)?.name}
                </div>
                <div className="text-muted">
                  ({componentPositions[hoverId]?.x ?? "?"},{" "}
                  {componentPositions[hoverId]?.y ?? "?"}) mm
                </div>
                <div className="text-muted">
                  module: <code>{moduleOf(hoverId) ?? "—"}</code>
                </div>
              </div>
            ) : (
              <div className="text-muted text-xs">
                Hover a component to see its position.
              </div>
            )}
          </div>

          <div className="rounded-lg border bg-panel p-3 text-xs text-muted">
            Origin = front bumper centreline. +X = passenger side (right),
            +Y = rear. All positions are approximations and should be refined
            against Alfa Body Shop Manual #1570 (1970) and direct measurement.
          </div>
        </div>
      </div>
    </div>
  );
}
