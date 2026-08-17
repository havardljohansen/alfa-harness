"use client";
/**
 * Build-step checklist with persistent state. Bench builds often span
 * multiple sessions — "where did I leave off?" is the question this
 * answers. Each step gets a checkbox; ticking it persists to
 * localStorage keyed by (moduleId, hash of the step TEXT) — see hashStep
 * below for why not the index. A counter at the top shows
 * progress at a glance, and a reset button clears the module's progress
 * when you start over.
 *
 * Pure-client component (localStorage). Falls back gracefully to plain
 * unchecked boxes if storage isn't available (e.g. private browsing,
 * SSR first paint).
 */
import { useEffect, useState } from "react";

const STORAGE_PREFIX = "alfa-harness.build-step";

/**
 * Progress is keyed by a hash of the STEP TEXT, not by its array index.
 *
 * Index keying was silently corrupting progress. AGENTS.md *mandates* revising a
 * module's build steps in the same change as any model change, and the git
 * history shows steps being inserted and reworded constantly — this session
 * alone added two. Insert a step and every tick below it shifts onto the wrong
 * step, with no warning. "Where did I leave off?" is the entire purpose of this
 * component, and it was answering wrongly, at the bench, mid-build.
 *
 * Text hashing makes reordering and insertion safe. Rewording a step resets that
 * one step — which is the behaviour you want: if the instruction changed, the
 * fact that you completed the old wording doesn't mean you've done the new one.
 *
 * FNV-1a, base36. Not cryptographic — it only has to be stable across sessions
 * and collision-free across the handful of steps within one module.
 */
function hashStep(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(36);
}
const keyOf = (moduleId: string, step: string) => `${STORAGE_PREFIX}.${moduleId}.s${hashStep(step)}`;
const legacyKeyOf = (moduleId: string, idx: number) => `${STORAGE_PREFIX}.${moduleId}.${idx}`;
const migratedKey = (moduleId: string) => `${STORAGE_PREFIX}.${moduleId}.__migrated-to-text-keys`;

/**
 * One-shot carry-over from the old index-keyed storage. Applying index i to
 * whatever step now sits at index i is exactly the old semantics — no worse than
 * the status quo — so it preserves progress for anyone whose steps haven't moved,
 * and after the marker is set the index keys are never read again. From then on
 * insertions and reorderings are safe.
 */
function migrateLegacyKeys(moduleId: string, steps: string[]) {
  if (localStorage.getItem(migratedKey(moduleId))) return;
  steps.forEach((step, i) => {
    const legacy = localStorage.getItem(legacyKeyOf(moduleId, i));
    if (legacy !== null && localStorage.getItem(keyOf(moduleId, step)) === null) {
      localStorage.setItem(keyOf(moduleId, step), legacy);
    }
  });
  localStorage.setItem(migratedKey(moduleId), "1");
}

export function ModuleBuildSteps({ moduleId, steps }: { moduleId: string; steps: string[] }) {
  const [checked, setChecked] = useState<boolean[]>(() => steps.map(() => false));
  const [hydrated, setHydrated] = useState(false);

  // Hydrate from localStorage AFTER first paint to avoid a server/client markup
  // mismatch during SSR (storage isn't available on the server). Both setStates
  // are deferred to a microtask so this doesn't synchronously re-render from
  // inside the effect (react-hooks/set-state-in-effect); `cancelled` drops the
  // update if the module changed before it lands.
  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      try {
        migrateLegacyKeys(moduleId, steps);
        setChecked(steps.map((step) => localStorage.getItem(keyOf(moduleId, step)) === "1"));
      } catch {}
      setHydrated(true);
    });
    return () => {
      cancelled = true;
    };
  }, [moduleId, steps]);

  const toggle = (i: number) => {
    setChecked((c) => {
      const next = c.slice();
      next[i] = !next[i];
      try {
        localStorage.setItem(keyOf(moduleId, steps[i]), next[i] ? "1" : "0");
      } catch {}
      return next;
    });
  };

  const reset = () => {
    try {
      for (const step of steps) localStorage.removeItem(keyOf(moduleId, step));
      // Also clear the legacy index keys + the marker, so a reset genuinely
      // starts over rather than resurrecting pre-migration ticks next load.
      for (let i = 0; i < steps.length; i++) localStorage.removeItem(legacyKeyOf(moduleId, i));
      localStorage.removeItem(migratedKey(moduleId));
    } catch {}
    setChecked(steps.map(() => false));
  };

  const done = checked.filter(Boolean).length;
  const total = steps.length;

  return (
    <div>
      <div className="text-[11px] uppercase tracking-wide text-muted mb-1 flex items-baseline justify-between gap-2">
        <span>Build steps</span>
        <span className="normal-case">
          <span className={done === total ? "text-green-300" : "text-muted"}>{done}/{total} done</span>
          {hydrated && done > 0 && (
            <button onClick={reset} className="ml-2 text-accent underline no-print">reset</button>
          )}
        </span>
      </div>
      <ol className="space-y-1.5 text-sm">
        {steps.map((s, i) => (
          <li key={i} className="flex gap-2 items-start">
            <input
              type="checkbox"
              checked={checked[i] ?? false}
              onChange={() => toggle(i)}
              className="mt-1 shrink-0 cursor-pointer"
              aria-label={`Step ${i + 1}`}
            />
            <span className={checked[i] ? "text-muted line-through" : ""}>
              <span className="text-muted mr-1.5">{i + 1}.</span>
              {s}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
