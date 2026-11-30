// =============================================================================
// Tape measurements taken IN THE CAR — one entry per physical run.
// -----------------------------------------------------------------------------
// Key = the run key from MEASURE-CHECKLIST.md (two place ids, sorted, "~").
// mm  = the loom path length as measured along where the bundle will actually
//       lie (follow the rails and clips, not a straight line), WITHOUT end
//       allowance — the termination allowance is the build sheet's job.
// on  = the date measured (YYYY-MM-DD).
//
// When every run a wire follows has an entry here, that wire's cut length
// comes from these numbers instead of the zone estimate (derive.ts).
// After adding entries, regenerate the checklist:
//   npx tsx scripts/gen-measure-checklist.ts
// =============================================================================

export interface Measurement {
  mm: number;
  on: string;
  note?: string;
}

export const measurements: Record<string, Measurement> = {
  // e.g. "bh3~tail-rl": { mm: 2650, on: "2026-12-05", note: "under the LH sill, through the boot grommet" },
};
