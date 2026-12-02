import { harnessModules } from "@/data/harness/modules";
import { ModuleSectionBody } from "@/components/module-section-body";
import { ModuleBuildSteps } from "@/components/module-build-steps";
import { ModuleBomTable } from "@/components/module-bom-table";
import { resolvedWires, allNodes } from "@/data/harness";
import { modulesForWire } from "@/data/harness/modules";
import { bomGaps } from "@/data/harness/parts";
import { DIAGRAM_HIDDEN_MODULES } from "@/data/harness/module-diagram";
import { moduleBlockers, type ModuleBlockers } from "@/data/harness/readiness";

const futureNode = new Set(allNodes.filter((n) => n.future).map((n) => n.id));

// Readiness (alfa-harness#26). "Future" wires + components = work parked for
// later; all-future is a documentation-only module. Otherwise a module is
// ready only with zero blockers: open PHYSICAL-TODO items that name it,
// unmeasured critical runs, and piece ends with no terminal part chosen
// (readiness.ts). Before 2026-12-01 green meant only "no future wires".
function moduleReadiness(moduleId: string) {
  const mod = harnessModules.find((m) => m.id === moduleId)!;
  const futureComponents = mod.componentIds.filter((id) => futureNode.has(id));
  const wires = resolvedWires.filter((w) => modulesForWire(w).includes(moduleId));
  const futureWires = wires.filter((w) => w.future);
  const total = mod.componentIds.length + wires.length;
  const futureCount = futureComponents.length + futureWires.length;
  const blockers = moduleBlockers(moduleId);
  if (futureCount === total) return { label: "Future — documentation only", tone: "future" as const, futureCount, total, blockers };
  if (blockers.total > 0) return { label: `Not ready — ${blockers.total} open`, tone: "blocked" as const, futureCount, total, blockers };
  if (futureCount === 0) return { label: "Ready to build", tone: "ready" as const, futureCount, total, blockers };
  return { label: `Partial — ${futureCount} future provisions`, tone: "partial" as const, futureCount, total, blockers };
}

const tones = {
  ready: "bg-green-500/15 text-green-300 border-green-500/30",
  partial: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  blocked: "bg-red-500/15 text-red-300 border-red-500/30",
  future: "bg-zinc-500/15 text-zinc-300 border-zinc-500/30",
};

function BlockerList({ b }: { b: ModuleBlockers }) {
  const unpicked = Object.entries(b.unpicked);
  return (
    <details className="px-3 py-2 border-b text-xs" data-testid="blockers">
      <summary className="cursor-pointer text-muted">What blocks this module ({b.total})</summary>
      <ul className="mt-1.5 space-y-0.5 list-disc pl-5">
        {b.todo.map((t) => (
          <li key={t.line}>
            {t.title} <span className="text-muted">— PHYSICAL-TODO.md line {t.line}</span>
          </li>
        ))}
        {b.unmeasuredCritical > 0 && (
          <li>
            {b.unmeasuredCritical} critical run{b.unmeasuredCritical === 1 ? "" : "s"} not measured <span className="text-muted">— MEASURE-CHECKLIST.md</span>
          </li>
        )}
        {unpicked.map(([kind, n]) => (
          <li key={kind}>
            {n} {kind} end{n === 1 ? "" : "s"} with no part chosen <span className="text-muted">— pick lines on /shopping</span>
          </li>
        ))}
      </ul>
    </details>
  );
}

const tools = bomGaps.filter((g) => g.category === "tool");

export default function ModulesPage() {
  return (
    <div className="space-y-8">
      <div className="no-print">
        <h1 className="text-xl font-bold">Detachable modules — diagram & build</h1>
        <p className="text-muted text-sm mt-0.5 max-w-3xl">
          Each module as a circular routing diagram: every box is a part, placed around the ring in the order that
          minimises total connection length (so neighbours on the ring are closely wired). Toggle a connection above
          the diagram, or click a box to isolate one component — its pin/relay layout (tinted with its wire colours)
          drops in right below. The wire schedule under each diagram is what you take to the bench. Print
          (Cmd/Ctrl-P) for the garage.
        </p>
      </div>

      {/* MODULE INDEX. 14 sections on one route, previously with no anchors and
          no way in — reaching washer-adapter meant scrolling past ~200 table rows
          and two full-size SVGs, which is the whole interaction on a phone at the
          car. Sticky so it survives that scroll, and every entry is a real anchor
          so /modules#washer-adapter is a shareable, resumable deep link.
          Screen-only: on paper you just turn the page. */}
      <nav aria-label="Jump to module" className="no-print sticky top-0 z-20 -mx-2 px-2 py-2 bg-bg/90 backdrop-blur border-b">
        <div className="flex flex-wrap gap-1">
          {harnessModules.map((m) => {
            const r = moduleReadiness(m.id);
            const dot = r.tone === "ready" ? "bg-green-400" : r.tone === "partial" ? "bg-amber-400" : r.tone === "blocked" ? "bg-red-400" : "bg-zinc-500";
            return (
              <a key={m.id} href={`#${m.id}`} title={`${m.name} — ${r.label}`}
                className="inline-flex items-center gap-1.5 text-[11px] px-2 py-1 rounded border bg-panel hover:bg-panel-2 whitespace-nowrap">
                <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dot}`} />
                {m.id}
              </a>
            );
          })}
        </div>
      </nav>

      {/* Bench setup — what you need at the workbench BEFORE picking up the first wire.
          Same set for every module (the harness uses one terminal family throughout). */}
      <section className="rounded-lg border bg-panel print-keep">
        <div className="px-3 py-2 border-b">
          <h2 className="font-semibold">Before you start — tools at the bench</h2>
          <p className="text-xs text-muted mt-0.5">These cover every module (one terminal family throughout). Skip the lug crimper if you&apos;re not on the heavy battery / starter cables today.</p>
        </div>
        <ul className="p-3 text-sm space-y-1.5">
          {tools.map((t) => (
            <li key={t.id} className="flex gap-2">
              <span className="text-muted shrink-0">▢</span>
              <div>
                <div className="font-medium">{t.item}</div>
                {t.suggestion && <div className="text-xs text-muted">{t.suggestion}</div>}
              </div>
            </li>
          ))}
        </ul>
      </section>

      {harnessModules.map((m) => (
        <section key={m.id} id={m.id} data-module-id={m.id} className="rounded-lg border bg-panel print-module scroll-mt-16">
          <div className="px-3 py-2 border-b flex items-baseline justify-between gap-2 flex-wrap">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-semibold">{m.name}</h2>
                {m.kind === "main" ? (
                  <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded border bg-accent-2/15 text-accent-2 border-accent-2/40 whitespace-nowrap">main loom</span>
                ) : (
                  <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded border bg-panel-2 text-muted border-zinc-700 whitespace-nowrap" title={`Sub-harness of ${m.parent}`}>
                    sub → {harnessModules.find((x) => x.id === m.parent)?.name ?? m.parent}
                  </span>
                )}
              </div>
              <p className="text-xs text-muted mt-0.5">{m.summary}</p>
            </div>
            {(() => {
              const r = moduleReadiness(m.id);
              return <span className={`text-[11px] px-2 py-0.5 rounded border whitespace-nowrap shrink-0 ${tones[r.tone]}`} data-testid="readiness">{r.label}</span>;
            })()}
          </div>
          {(() => {
            const r = moduleReadiness(m.id);
            return r.tone !== "future" && r.blockers.total > 0 ? <BlockerList b={r.blockers} /> : null;
          })()}

          {/* Circular routing diagram + toggles + per-component detail.
              Selecting a box in the diagram highlights its wires in the
              schedule below (see ModuleSectionBody). Per-gauge connector
              modules skip this — the diagram would be just connector +
              gauge with one edge, no useful signal. */}
          {!DIAGRAM_HIDDEN_MODULES.has(m.id) && (
            <div className="p-3 border-b">
              <ModuleSectionBody moduleId={m.id} />
            </div>
          )}

          {/* Build */}
          <div className="p-3 grid lg:grid-cols-2 gap-3">
            <ModuleBuildSteps moduleId={m.id} steps={m.steps} />
            <div>
              <div className="text-[11px] uppercase tracking-wide text-muted mb-1">Interfaces</div>
              <ul className="text-xs list-disc list-inside text-muted mb-2">
                {m.interfaces.map((x, i) => <li key={i}>{x}</li>)}
              </ul>
              <div className="text-xs"><span className="text-muted">Ground:</span> {m.ground}</div>
              <div className="mt-2 text-[11px] uppercase tracking-wide text-muted mb-1">Parts — notes</div>
              <div className="flex flex-wrap gap-1">
                {m.parts.map((p, i) => (
                  <span key={i} className="text-[11px] px-1.5 py-0.5 rounded bg-panel-2">{p}</span>
                ))}
              </div>
              <ModuleBomTable moduleId={m.id} />
            </div>
          </div>
        </section>
      ))}
    </div>
  );
}
