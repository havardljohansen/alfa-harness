import { tierTotals, fuseShoppingList, completeBom, recommendedSpares, wireGroundSplit, mouserOrder } from "@/data/harness";
import { MouserBom } from "@/components/mouser-bom";
import { orderLines } from "@/data/harness/terminations";
import { bomGaps } from "@/data/harness/parts";
import { connectorBom } from "@/data/harness/connectors";
import { externalSuggestions } from "@/data/harness/external-suppliers";
import { BomCsv } from "@/components/bom-csv";

const mouser = (q: string) => `https://www.mouser.com/c/?q=${encodeURIComponent(q)}`;
// Same lines as the spreadsheet: what the build needs, removed parts left out
// (reading ownedParts here listed the removed HWB18 PDM and owned relay counts).
const coreParts = completeBom().filter((l) => l.category === "power/relay");

export default function ShoppingPage() {
  const orders = orderLines();
  const wireSplit = wireGroundSplit();
  const wsGround = wireSplit.reduce((s, r) => s + r.groundM, 0);
  const wsNon = wireSplit.reduce((s, r) => s + r.nonGroundM, 0);
  return (
    <div className="space-y-7">
      <div>
        <h1 className="text-xl font-bold">Shopping list</h1>
        <p className="text-muted text-sm mt-0.5 max-w-3xl">
          A <strong>complete build-from-scratch list</strong> — every part with a Mouser link, assuming you own
          nothing. (Mouser is the single supplier that carries the whole BOM incl. the Bussmann RTMR and ships to
          Norway — see notes at the bottom.) Connectors are matched <strong>male + female</strong> pairs so the
          gender can&apos;t be ordered wrong; terminal/seal figures are estimates from the wire schedule.
        </p>
      </div>

      {/* Mouser order — what to BUY, as a BOM-tool upload */}
      <section>
        <h2 className="text-lg font-semibold mb-2">Mouser order — upload to the BOM tool</h2>
        <MouserBom {...mouserOrder()} />
      </section>

      {/* Spreadsheet / CSV */}
      <section>
        <div className="flex items-center justify-between flex-wrap gap-2 mb-2">
          <h2 className="text-lg font-semibold">Spreadsheet — every line with quantity</h2>
          <BomCsv rows={completeBom()} />
        </div>
        <p className="text-muted text-xs mb-2">
          One flat orderable list. Discrete parts (centres, relays, connectors, fuses) are exact; terminals/seals/spades
          carry ~20% spares; wire is metres incl. waste. CSV columns: Qty, Mouser PN, MFG PN, Description, Category —
          importable to a Mouser BOM or a spreadsheet.
        </p>
        <div className="overflow-auto border rounded-lg max-h-[28rem]">
          <table className="wtable">
            <thead>
              <tr><th className="w-16">Qty</th><th>Part</th><th>Mouser PN</th><th>MFG PN</th></tr>
            </thead>
            <tbody>
              {completeBom().map((r, i) => (
                <tr key={i}>
                  {/* Some quantities are prose ("30 MP-280 cable seals … + mounting screws").
                      A short count stays bold on one line; a long one wraps, or it
                      forces the column to ~900 px and pushes the rest off a phone screen. */}
                  <td className={String(r.qty).length <= 12 ? "font-mono font-semibold whitespace-nowrap" : "text-xs min-w-[7rem] max-w-[14rem]"}>{r.qty}</td>
                  <td className="text-xs">{r.desc}</td>
                  <td className="text-xs">
                    {r.mouserPn ? (
                      <a href={mouser(r.mouserPn)} target="_blank" rel="noreferrer" className="text-accent underline font-mono">{r.mouserPn}</a>
                    ) : (
                      <span className="text-muted">—</span>
                    )}
                  </td>
                  <td className="font-mono text-xs text-muted">{r.mfgPn || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Core parts */}
      <section>
        <h2 className="text-lg font-semibold mb-2">Power centres & relays</h2>
        <div className="overflow-auto border rounded-lg">
          <table className="wtable">
            <thead>
              <tr><th>Part</th><th>Qty</th><th>MFG PN</th><th>Mouser</th></tr>
            </thead>
            <tbody>
              {coreParts.map((p) => (
                <tr key={p.mfgPn}>
                  <td className="text-xs">{p.desc}</td>
                  <td className="font-mono">{p.qty}</td>
                  <td className="font-mono text-xs">{p.mfgPn}</td>
                  <td className="text-xs">
                    <a href={mouser(p.mouserPn || p.mfgPn)} target="_blank" rel="noreferrer" className="text-accent underline font-mono">
                      {p.mouserPn || p.mfgPn}
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2 className="text-lg font-semibold mb-2">Recommended spares — keep in the car</h2>
        <p className="text-xs text-muted mb-2 max-w-3xl">
          Every relay is one of two interchangeable 35&nbsp;A parts, so one of each turns ANY relay failure into a
          30-second roadside plug-swap — the ignition-main relay especially is a single point of failure for the
          whole car. Plus a couple of each fuse rating that&apos;s actually fitted.
        </p>
        <div className="overflow-auto border rounded-lg">
          <table className="wtable">
            <thead>
              <tr><th>Spare</th><th>Qty</th><th>Covers</th><th>MFG PN</th></tr>
            </thead>
            <tbody>
              {recommendedSpares().map((s, i) => (
                <tr key={i}>
                  <td className="text-xs">{s.label}</td>
                  <td className="font-mono">{s.qty}</td>
                  <td className="text-xs text-muted">{s.covers}</td>
                  <td className="text-xs">
                    {s.mfgPn ? (
                      <a href={mouser(s.mouserPn ?? s.mfgPn)} target="_blank" rel="noreferrer" className="text-accent underline font-mono">{s.mfgPn}</a>
                    ) : <span className="text-muted">—</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Connectors */}
      <section>
        <h2 className="text-lg font-semibold mb-2">Connectors (GT 280) — buy as male + female pairs</h2>
        <div className="overflow-auto border rounded-lg">
          <table className="wtable">
            <thead>
              <tr>
                <th>Size</th>
                <th>Used for</th>
                <th>Need</th>
                <th>Own</th>
                <th>Buy</th>
                <th>Male PN</th>
                <th>Female PN</th>
              </tr>
            </thead>
            <tbody>
              {connectorBom.map((c) => (
                <tr key={c.ways}>
                  <td className="font-mono font-semibold whitespace-nowrap">{c.ways}-way</td>
                  <td className="text-xs text-muted">{c.use}</td>
                  <td className="font-mono">{c.pairsNeeded}</td>
                  <td className="font-mono">{c.pairsOwned}</td>
                  <td className="font-mono font-semibold" style={{ color: c.pairsToBuy ? "var(--warn)" : "var(--ok)" }}>
                    {c.pairsToBuy ? `+${c.pairsToBuy}` : "✓"}
                  </td>
                  <td className="text-xs">
                    <a href={c.male.url} target="_blank" rel="noreferrer" className="text-accent underline font-mono">
                      {c.male.mfgPn}
                    </a>
                  </td>
                  <td className="text-xs">
                    <a href={c.female.url} target="_blank" rel="noreferrer" className="text-accent underline font-mono">
                      {c.female.mfgPn}
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-muted mt-1.5">
          Links go to Mouser (search by Aptiv PN; Mouser PN = <span className="font-mono">829-&lt;PN&gt;</span>).
          Each pair = one male + one female housing — and they take <strong>GT 280 terminals + GT 280 seals</strong>
          (not Metri-Pack 280). Exact terminal/seal counts below.
        </p>
      </section>

      {/* Buy now: wire + fuses */}
      <section>
        <h2 className="text-lg font-semibold mb-2">Wire & fuses</h2>
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <div className="text-xs uppercase tracking-wide text-muted mb-1.5">Wire (by gauge tier)</div>
            <table className="wtable">
              <thead>
                <tr>
                  <th>Gauge</th>
                  <th>Use</th>
                  <th>Order</th>
                </tr>
              </thead>
              <tbody>
                {tierTotals.map((t) => (
                  <tr key={t.tier.id}>
                    <td className="font-mono whitespace-nowrap">
                      {t.tier.mm2} mm²<span className="text-muted"> / {t.tier.awg}</span>
                    </td>
                    <td className="text-xs text-muted">{t.tier.label.split("—")[1]}</td>
                    <td className="font-mono font-semibold whitespace-nowrap">{t.withWasteM} m</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div>
            <div className="text-xs uppercase tracking-wide text-muted mb-1.5">MINI / ATM fuses</div>
            <table className="wtable">
              <thead>
                <tr>
                  <th>Rating</th>
                  <th>Buy (incl. spares)</th>
                </tr>
              </thead>
              <tbody>
                {fuseShoppingList().map((f) => (
                  <tr key={f.ratingA}>
                    <td className="font-mono font-semibold">{f.ratingA} A</td>
                    <td className="font-mono">{f.buy}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Wire — ground vs non-ground */}
      <section>
        <h2 className="text-lg font-semibold mb-2">Wire — ground vs non-ground</h2>
        <div className="overflow-auto border rounded-lg">
          <table className="wtable">
            <thead>
              <tr><th>Class</th><th>Gauge</th><th>Ground (m)</th><th>Non-ground (m)</th><th>Total (m)</th></tr>
            </thead>
            <tbody>
              {wireSplit.map((r) => (
                <tr key={r.gaugeClass}>
                  <td>{r.gaugeClass}</td>
                  <td className="font-mono text-xs whitespace-nowrap">{r.gauge}</td>
                  <td className="font-mono">{r.groundM}</td>
                  <td className="font-mono">{r.nonGroundM}</td>
                  <td className="font-mono font-semibold">{r.totalM}</td>
                </tr>
              ))}
              <tr className="font-semibold">
                <td colSpan={2}>Totals</td>
                <td className="font-mono">{wsGround}</td>
                <td className="font-mono">{wsNon}</td>
                <td className="font-mono">{wsGround + wsNon}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="text-xs text-muted mt-1.5">
          Ground = any wire landing on a module ground block or the battery −. The ground side is dominated by the
          heavy feed/medium runs (the module trunks + lamp/device earths); the bulk of the harness is non-ground
          signal. Lengths include 15% waste; future/capped wires (O2, PWM low-speed) are excluded.
        </p>
      </section>

      {/* Terminals — derived from every wire end */}
      <section>
        <h2 className="text-lg font-semibold mb-2">Terminals, seals, spades &amp; rings — every wire end</h2>
        <p className="text-xs text-muted mb-2 max-w-3xl">
          Derived from the wire schedule (active wires only): each wire end is classified once — ring on a stud,
          Metri-Pack 280 in an RTMR cavity, GT 280 / GT 150 at a boundary connector, butt splice, or a 4.8 / 6.3 mm
          faston at the device — and sized by its build gauge. Each bulkhead crossing adds one male + one female and
          two seals. Need includes +20% crimp spares; Own comes from the parts list. Lines without a part number are
          yours to pick on Mouser (search link).
        </p>
        <div className="overflow-auto border rounded-lg">
          <table className="wtable">
            <thead>
              <tr><th>Termination</th><th>Wire</th><th>Part</th><th>Need</th><th>Own</th><th>Buy</th><th>Note</th></tr>
            </thead>
            <tbody>
              {orders.map((r, i) => (
                <tr key={i}>
                  <td className="text-xs">{r.what}</td>
                  <td className="text-xs text-muted">{r.band}</td>
                  <td className="font-mono text-xs">
                    {r.mfgPn ? (
                      r.mouserPn ? <a href={mouser(r.mouserPn)} target="_blank" rel="noreferrer" className="text-accent underline">{r.mfgPn}</a> : r.mfgPn
                    ) : r.search ? (
                      <a href={mouser(r.search)} target="_blank" rel="noreferrer" className="text-accent underline">pick on Mouser</a>
                    ) : (
                      <span className="text-muted">—</span>
                    )}
                  </td>
                  <td className="font-mono">{r.needWithSpares}</td>
                  <td className="font-mono">{r.owned}</td>
                  <td className="font-mono font-semibold" style={{ color: r.buy ? "var(--warn)" : "var(--ok)" }}>{r.buy ? `+${r.buy}` : "✓"}</td>
                  <td className="text-xs text-muted">{r.note ?? ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-muted mt-1.5">
          Device tab sizes (4.8 vs 6.3 mm) and stud sizes are assumed from the part type — check each lamp holder,
          switch and stud before ordering (PHYSICAL-TODO). GT 150 connector kits often include terminals and seals:
          subtract what the kits bring.
        </p>
      </section>

      {/* Gap items */}
      <section>
        <h2 className="text-lg font-semibold mb-2">Wire, fuses, grounds & the rest (commodity — buy by category)</h2>
        <ul className="space-y-1.5">
          {bomGaps.map((g) => (
            <li key={g.id} className="flex gap-3 text-sm">
              <span className="text-accent-2 font-mono text-xs whitespace-nowrap pt-0.5 w-28 shrink-0">{g.qty}</span>
              <span>
                <span className="font-medium">{g.item}</span>
                <span className="text-muted"> — {g.reason}</span>
                {g.suggestion && (
                  <>
                    {" "}
                    <a href={mouser(g.suggestion.split(/[;(]/)[0])} target="_blank" rel="noreferrer" className="text-accent underline">
                      search Mouser
                    </a>
                  </>
                )}
              </span>
            </li>
          ))}
        </ul>
      </section>

      {/* Not at Mouser — suggested sources */}
      <section>
        <h2 className="text-lg font-semibold mb-2">Not at Mouser — suggested sources + specs</h2>
        <p className="text-muted text-xs mb-3">
          Finished aftermarket parts Mouser doesn&apos;t stock. External links (may drift) — find EU/Norway-local
          equivalents where it&apos;s cheaper. Match the <strong>specs</strong> so you don&apos;t get the wrong variant.
        </p>
        <div className="space-y-3">
          {externalSuggestions.map((e) => (
            <div key={e.id} className="rounded-lg border bg-panel p-3">
              <div className="font-semibold text-sm">{e.item}</div>
              <div className="text-xs text-muted italic mt-0.5">{e.why}</div>
              <div className="text-xs mt-1.5">
                <span className="uppercase tracking-wide text-[10px] text-accent-2">Specs</span>{" "}
                <span className="text-fg">{e.specs}</span>
              </div>
              <div className="flex flex-wrap gap-x-3 gap-y-1 mt-2">
                {e.options.map((o) => (
                  <a key={o.url} href={o.url} target="_blank" rel="noreferrer" className="text-xs text-accent underline">
                    {o.name}
                    {o.note && <span className="text-muted no-underline"> · {o.note}</span>}
                  </a>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Supplier note */}
      <section className="rounded-lg border bg-panel p-3 text-sm">
        <h2 className="font-semibold mb-1">Where to buy</h2>
        <p className="text-muted">
          <strong className="text-fg">Mouser</strong> is the single supplier that covers the whole BOM and ships to
          Norway (<span className="font-mono">no.mouser.com</span>) — and it&apos;s the only major electronics
          distributor that stocks the <strong className="text-fg">Bussmann/Eaton RTMR</strong> (the constraint part).
          DigiKey still doesn&apos;t carry the RTMR; RS-Europe and Farnell don&apos;t list the RTMR/PDM line either.
          Norway&apos;s 25 % import VAT applies whatever the origin (no EU advantage), so consolidating into one
          Mouser order keeps customs handling to a single event. Optional split: source <strong className="text-fg">bulk
          TXL/GXL wire + loom</strong> locally (heavy, cheap, avoids transatlantic freight + VAT on copper) — that&apos;s
          the one category a specialist (e.g. Waytek) or a Norwegian auto-electrical supplier does better.
        </p>
      </section>
    </div>
  );
}
