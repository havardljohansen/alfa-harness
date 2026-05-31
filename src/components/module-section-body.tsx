"use client";

// Per-module client wrapper that owns the cross-component selection state.
// Lives between the (server) ModulesPage and the two (client) children:
//   - CircleModuleDiagram emits `onSelectionChange` when the user clicks a
//     box or toggles a chip.
//   - ModuleWireSchedule receives `selectedBoxIds` and (a) moves matching
//     rows to the top, (b) dims non-matching rows.
//
// Keeping the state HERE (per module) means each module section is
// independent — selecting a box in main-loom doesn't affect dashboard's
// schedule. The ModulesPage stays a server component (no hook usage).

import { useCallback, useState } from "react";
import { CircleModuleDiagram } from "@/components/circle-module-diagram";
import { ModuleWireSchedule } from "@/components/module-wire-schedule";

export function ModuleSectionBody({ moduleId }: { moduleId: string }) {
  const [selection, setSelection] = useState<Set<string>>(new Set());
  // Stable identity for the callback so the diagram's useEffect doesn't
  // re-fire on every parent render.
  const onSelectionChange = useCallback((ids: Set<string>) => {
    setSelection(ids);
  }, []);
  return (
    <>
      <CircleModuleDiagram moduleId={moduleId} onSelectionChange={onSelectionChange} />
      <ModuleWireSchedule moduleId={moduleId} selectedBoxIds={selection} />
    </>
  );
}
