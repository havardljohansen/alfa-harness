// Pure topology derivation for the module circle diagram. Extracted from
// `src/components/circle-module-diagram.tsx` so the same derivation drives
// both the renderer and the snapshot test (harness.test.ts) — if the
// renderer's box list silently drifts from what the model implies, the
// snapshot test fails before it ships.

import { resolvedWires, allNodes } from "./index";
import { harnessModules, moduleConnectors } from "./modules";
import { relays } from "./relays";
import { logicalBulkheads, connectorGroups, groupOf } from "./connectors";

const node = new Map(allNodes.map((n) => [n.id, n]));
const relayBlock = new Map(relays.map((r) => [r.id, r.mountedIn]));
const componentBlock = new Map(
  [...node.entries()].flatMap(([id, n]) =>
    n.mountedIn ? [[id, n.mountedIn] as const] : [],
  ),
);
const connSet = new Set(logicalBulkheads.map((b) => b.id));
const groupSet = new Set(connectorGroups.map((g) => g.id));

export const displayId = (comp: string) =>
  relayBlock.get(comp) ?? componentBlock.get(comp) ?? comp;
// A "connector" in the diagram is either an individual logical bulkhead
// (bh1, bh2, sw3, etc.) OR a connector-group id ("firewall") that represents
// multiple bulkheads collapsed for visualization.
export const isConnector = (id: string) => connSet.has(id) || groupSet.has(id);
// Collapse an owned-connector reference to its visualization id: if the
// connector belongs to a group, use the group; otherwise the connector id
// itself.
const toVisual = (connId: string) => groupOf(connId);
export const isBlock = (id: string) => {
  const k = node.get(id)?.kind;
  return k === "fuse-block" || k === "distribution";
};
export const isGround = (id: string) => node.get(id)?.kind === "ground";

export type TopologyBox = {
  id: string;
  role: "connector" | "block" | "device";
  external: boolean;
  kind: string;
  // For role=connector boxes: TRUE when the connector is NOT owned by this
  // module (the wire just transits through a foreign-owned connector on its
  // way somewhere else). False = the connector IS owned by this module
  // (a real service-break point at this module's boundary).
  transit?: boolean;
};

export type TopologyPair = {
  a: string;
  b: string;
  wireIds: string[];
};

export interface ModuleTopology {
  moduleId: string;
  boxes: TopologyBox[];
  grounds: string[];
  pairs: TopologyPair[];
}

// Derive the box/connection topology that the circle diagram would render
// for a given module. Resolution rules (in order):
//   1. Endpoint in this module → use it as-is (collapsed through `mountedIn`).
//   2. Endpoint reached via a connector THIS module owns → use that connector.
//   3. Endpoint IS a connector THIS module owns → use it.
//   4. Endpoint reached via ANY connector in the wire's via → use that
//      connector (transits through a foreign-owned service-break).
//   5. Otherwise → show the external component, marked external.
export function deriveModuleTopology(moduleId: string): ModuleTopology {
  const mod = harnessModules.find((m) => m.id === moduleId);
  if (!mod) return { moduleId, boxes: [], grounds: [], pairs: [] };
  const inModule = new Set(mod.componentIds);
  const ownedConn = new Set(moduleConnectors[moduleId] ?? []);
  const resolve = (
    comp: string,
    w: { from: { component: string }; to: { component: string }; via?: string[] },
  ): string => {
    if (inModule.has(comp)) return displayId(comp);
    // PREFER a connector THIS module owns — collapsed to its group if the
    // connector is part of one (e.g. bh1 and bh2 both → "firewall" so the
    // diagram shows ONE box for the conceptually-single firewall connection
    // even though it's split into multiple physical plug pairs).
    const fromVia = (w.via ?? []).find((v) => ownedConn.has(v));
    if (fromVia) return toVisual(fromVia);
    const other =
      w.from.component === comp ? w.to.component : w.from.component;
    if (ownedConn.has(other)) return toVisual(other);
    // FALLBACK: any connector in via, even foreign-owned. Same group collapse.
    const anyVia = (w.via ?? []).find((v) => isConnector(v));
    if (anyVia) return toVisual(anyVia);
    return displayId(comp);
  };

  // A connector counts as "transit" from this module's perspective when
  // THIS module doesn't own it (or a member of its group) — a wire just
  // passes through someone else's service-break on its way somewhere else.
  // Owned connectors (incl. group members like firewall = {bh1, bh2}) are
  // the module's actual boundary points.
  const ownedExpanded = new Set<string>(ownedConn);
  for (const c of ownedConn) {
    for (const g of connectorGroups) {
      if (g.id === c || g.memberIds.includes(c)) {
        ownedExpanded.add(g.id);
        for (const m of g.memberIds) ownedExpanded.add(m);
      }
    }
  }
  const boxesById = new Map<string, TopologyBox>();
  const addBox = (id: string) => {
    if (!boxesById.has(id)) {
      const role = isConnector(id) ? "connector" : isBlock(id) ? "block" : "device";
      boxesById.set(id, {
        id,
        role,
        external: !isConnector(id) && !inModule.has(id),
        kind: node.get(id)?.kind ?? "",
        ...(role === "connector" ? { transit: !ownedExpanded.has(id) } : {}),
      });
    }
  };

  const pairMap = new Map<string, TopologyPair>();
  const grounds = new Set<string>();
  for (const w of resolvedWires) {
    if (!(inModule.has(w.from.component) || inModule.has(w.to.component))) continue;
    // Explicit ownership override: heavy cross-module stud cables (alt B+,
    // starter B+) build with the engine pigtail and detach with the engine,
    // even though they terminate at a main-loom component. Skip them in
    // other modules' views so main-loom doesn't drag engine-side boxes in.
    if (w.module && w.module !== moduleId) continue;
    const s = resolve(w.from.component, w);
    const t = resolve(w.to.component, w);
    if (s === t) continue;
    if (isGround(s)) { grounds.add(s); continue; }
    if (isGround(t)) { grounds.add(t); continue; }
    addBox(s);
    addBox(t);
    const [a, b] = s < t ? [s, t] : [t, s];
    const key = `${a}|${b}`;
    let pair = pairMap.get(key);
    if (!pair) {
      pair = { a, b, wireIds: [] };
      pairMap.set(key, pair);
    }
    pair.wireIds.push(w.id);
  }

  return {
    moduleId,
    boxes: [...boxesById.values()].sort((x, y) => x.id.localeCompare(y.id)),
    grounds: [...grounds].sort(),
    pairs: [...pairMap.values()].sort((p, q) =>
      p.a === q.a ? p.b.localeCompare(q.b) : p.a.localeCompare(q.a),
    ),
  };
}

/**
 * Modules whose circle diagram is deliberately NOT rendered on /modules.
 *
 * The per-gauge connector modules are visually trivial after the 2026-06-01
 * connector refactor (task #39): one connector + one gauge, with the ~8
 * housing-internal wires collapsing to a single edge. The header, readiness
 * badge, build steps and interfaces still render — only the diagram is
 * suppressed.
 *
 * Lives HERE, next to `deriveModuleTopology`, rather than in the page,
 * because both the page and the e2e spec must agree on it. They didn't: the
 * e2e used "topology has zero boxes" as its skip condition, which stopped
 * being equivalent the moment the refactor gave these modules two boxes each
 * — so the suite ran 5 tests red from then until the 2026-07-29 audit.
 */
export const DIAGRAM_HIDDEN_MODULES = new Set([
  "g-tach-module",
  "g-speedo-module",
  "g-fuel-module",
  "g-temp-module",
  "g-afr-module",
]);
