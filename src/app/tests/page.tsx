import Link from "next/link";
import { harnessModules } from "@/data/harness/modules";
import { continuitySheet, powerUpSheet, POWER_UP_PREP, type ProbeRow } from "@/data/harness/test-sheets";
import { circuits } from "@/data/harness/circuits";

const circuitName = new Map(circuits.map((c) => [c.id, c.name]));

function ProbeTable({ rows, testId }: { rows: ProbeRow[]; testId: string }) {
  if (rows.length === 0) return <p className="text-xs text-muted">None in this module.</p>;
  return (
    <div className="overflow-auto border rounded">
      <table className="wtable" data-testid={testId}>
        <thead>
          <tr>
            <th>Probe A</th>
            <th>Probe B</th>
            <th className="w-16">Expect</th>
            <th className="w-10">✓</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              <td className="text-xs">{r.a}</td>
              <td className="text-xs">{r.b}{r.note && <div className="text-muted">{r.note}</div>}</td>
              <td className={`text-xs font-semibold ${r.expect === "beep" ? "text-ok" : r.expect === "diode" ? "text-accent-2" : "text-warn"}`}>{r.expect}</td>
              <td className="text-center text-muted">☐</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function TestSheets() {
  const power = powerUpSheet();
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold">Test sheets — continuity and first power-up</h1>
        <p className="text-muted text-sm mt-0.5 max-w-3xl">
          Generated from the model (alfa-harness#29), so they change when the harness changes. Do the continuity sheet of
          each module on the bench before it goes in the car. Do the power-up sheet once, with the whole harness fitted.
          Part of the <Link href="/build" className="underline">build sheets</Link>.
        </p>
      </div>

      <section className="space-y-3" data-testid="power-up">
        <h2 className="text-lg font-semibold">First power-up — one fuse at a time</h2>
        <ol className="list-decimal pl-5 text-sm space-y-1">
          {POWER_UP_PREP.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ol>
        {power.before.length > 0 && (
          <div className="rounded-lg border bg-panel p-3 text-sm">
            <div className="font-semibold">Before the first blade fuse — these must already hold</div>
            <ul className="list-disc pl-5 text-xs mt-1">
              {power.before.map((s) => (
                <li key={s.id}>{s.story}</li>
              ))}
            </ul>
          </div>
        )}
        <div className="space-y-2">
          {power.steps.map((st, i) => (
            <div key={st.fuse.id} className="rounded-lg border bg-panel p-3 break-inside-avoid" data-fuse={st.fuse.id}>
              <div className="flex items-baseline gap-2 flex-wrap">
                <span className="text-muted">☐ {i + 1}.</span>
                <span className="font-semibold">
                  Fit {st.fuse.id} — {st.fuse.ratingA} A
                </span>
                <span className="text-xs text-muted">
                  {st.fuse.name} · {circuitName.get(st.fuse.circuit) ?? st.fuse.circuit}
                </span>
              </div>
              {st.relays.length > 0 && <div className="text-xs mt-1">Fit the relays: {st.relays.join(", ")}</div>}
              {st.parts.length > 0 && <div className="text-xs mt-1" data-testid="fit-parts">Fit: {st.parts.join(", ")}</div>}
              {st.scenarios.some((s) => s.state.ignition === "start") && (
                <div className="text-xs mt-1 text-warn font-semibold" data-testid="crank-warning">
                  Key to Start cranks the engine: gearbox in neutral, handbrake on, coil − lead still off.
                </div>
              )}
              {st.scenarios.length === 0 ? (
                <div className="text-xs text-muted mt-1">
                  No new check yet: this circuit also needs a relay or fuse from a later step. The fuse may have no load now, so a fuse that does not blow proves nothing here — check this circuit again at that step.
                </div>
              ) : (
                <ul className="mt-1 space-y-1 text-xs">
                  {st.scenarios.map((s) => (
                    <li key={s.id}>
                      <div>{s.story}</div>
                      {(s.expect.dead ?? []).length > 0 && (
                        <div className="text-muted">
                          Must stay dark: {(s.expect.dead ?? []).map(([c, t]) => `${c}.${t}`).join(", ")}
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
        {power.final.length > 0 && (
          <div className="rounded-lg border bg-panel p-3 text-sm" data-testid="final-checks">
            <div className="font-semibold">After the last fuse — run every must-stay-dark check again</div>
            <p className="text-xs text-muted mt-0.5">
              With few fuses in, a dark lamp proves nothing. Only now can a reversed or missing isolation diode show.
            </p>
            <ul className="mt-1 space-y-1 text-xs">
              {power.final.map((s) => (
                <li key={s.id}>
                  ☐ {s.story}
                  {(s.expect.dead ?? []).length > 0 && (
                    <div className="text-muted">Must stay dark: {(s.expect.dead ?? []).map(([c, t]) => `${c}.${t}`).join(", ")}</div>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
        {power.never.length > 0 && (
          <p className="text-xs text-warn">Not reached with all fuses fitted: {power.never.map((s) => s.id).join(", ")}</p>
        )}
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Bench continuity — per module</h2>
        <p className="text-sm text-muted max-w-3xl">
          Battery off, devices unplugged, relays out, the module not mated to its neighbours. Meter on beep, except the
          diode rows (diode mode) and the inline-fuse rows (fuse fitted). A
          beep where the sheet says open is a short or a terminal in the wrong cavity; silence where it says beep is an
          open crimp. Neighbour cavity numbers follow the model&apos;s numbering — check the face numbering on the housing first
          (PHYSICAL-TODO).
        </p>
        {harnessModules.map((m) => {
          const sheet = continuitySheet(m.id);
          if (sheet.ends.length === 0) return null;
          return (
            <div key={m.id} className="rounded-lg border bg-panel p-3 space-y-2 break-inside-avoid" data-testid={`continuity-${m.id}`}>
              <h3 className="font-semibold">{m.name}</h3>
              <div className="text-[11px] uppercase tracking-wide text-muted">1 · Each piece, end to end</div>
              <ProbeTable rows={sheet.ends} testId="ends" />
              <div className="text-[11px] uppercase tracking-wide text-muted">
                2 · Supply pieces to module ground{sheet.groundRef ? ` (${sheet.groundRef})` : ""}
              </div>
              {sheet.groundRef ? <ProbeTable rows={sheet.toGround} testId="to-ground" /> : <p className="text-xs text-muted">No ground point in this module — skip.</p>}
              <div className="text-[11px] uppercase tracking-wide text-muted">3 · Neighbouring cavities</div>
              <ProbeTable rows={sheet.neighbours} testId="neighbours" />
            </div>
          );
        })}
      </section>
    </div>
  );
}
