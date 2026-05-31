// Snapshot test for the module-diagram derivation. Each module's topology
// (boxes + grounds + connection pairs) gets snapshotted; any unintended
// change in what the modules page renders fails CI before it ships.
//
// To update intentionally: `npx vitest --update`. Read the diff carefully
// before committing the new snapshot — the whole point of this test is to
// flag changes you didn't mean to make.

import { describe, it, expect } from "vitest";
import { harnessModules } from "./modules";
import { deriveModuleTopology } from "./module-diagram";

describe("module-diagram topology — per-module snapshots", () => {
  for (const mod of harnessModules) {
    it(`${mod.id}`, () => {
      const topo = deriveModuleTopology(mod.id);
      // Project to the minimum surface that matters for visual correctness:
      //   - which boxes appear (id + role + external)
      //   - which grounds appear
      //   - which pairs of boxes are connected (by id, not array index)
      //   - how many wires per pair (to catch silent wire-count drift)
      const projected = {
        boxes: topo.boxes.map((b) => ({
          id: b.id,
          role: b.role,
          external: b.external,
        })),
        grounds: topo.grounds,
        pairs: topo.pairs.map((p) => ({
          a: p.a,
          b: p.b,
          wireCount: p.wireIds.length,
        })),
      };
      expect(projected).toMatchSnapshot();
    });
  }
});
