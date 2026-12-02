import { describe, it, expect } from "vitest";
import { simulate, wireEdges, CASE_GROUNDS } from "./engine";
import { scenarios } from "./scenarios";
import { validateModel, resolvedWires, allNodes, completeBom } from "./index";
import { relays, fuseBlocks } from "./relays";
import { fuses } from "./fuses";
import { ownedParts } from "./parts";
import { harnessModules, moduleOf, moduleConnectors, MAIN_MODULE_IDS, modulesForWire } from "./modules";
import { switchComponents } from "./components";
import { logicalBulkheads } from "./connectors";
import { wires } from "./wires";
import { protectionFindings, feedersFor, PROTECTION_EXEMPT } from "./protection";

// ---------------------------------------------------------------------------
// Model integrity — the harness data must be internally consistent.
// ---------------------------------------------------------------------------
describe("model integrity", () => {
  const issues = validateModel();
  const errors = issues.filter((i) => i.severity === "error");

  it("has no structural errors (every wire endpoint resolves)", () => {
    expect(errors, errors.map((e) => `${e.where}: ${e.message}`).join("\n")).toEqual([]);
  });

  // Weak consistency check for hand-coded vias: at least ONE of the connector's
  // two zones must be in the wire's route (or be the zone of one of the wire's
  // endpoint components). Catches the egregious "via points to a connector
  // that doesn't touch the wire's path at all" bug (the PDM/Veglia/wiper stale
  // via pattern) without nitpicking the model author's deliberate choice to
  // route a wire through an extra zone via one bulkhead vs another.
  it("via entries reference connectors that touch at least one of the wire's zones", () => {
    // Build zone lookup for each component (incl. fuse-blocks + relays via mountedIn)
    const zoneOf = new Map<string, string>();
    for (const c of allNodes) zoneOf.set(c.id, c.zone);
    for (const fb of fuseBlocks) zoneOf.set(fb.id, fb.zone);
    for (const r of relays) {
      if (!r.mountedIn) continue;
      const z = zoneOf.get(r.mountedIn);
      if (z) zoneOf.set(r.id, z);
    }
    const violations: string[] = [];
    for (const w of resolvedWires) {
      if (!w.via || w.via.length === 0) continue;
      const wireZones = new Set<string>([
        ...w.route,
        ...(zoneOf.get(w.from.component) ? [zoneOf.get(w.from.component)!] : []),
        ...(zoneOf.get(w.to.component) ? [zoneOf.get(w.to.component)!] : []),
      ]);
      for (const viaId of w.via) {
        const conn = logicalBulkheads.find((b) => b.id === viaId);
        if (!conn) {
          violations.push(`${w.id}: via [${viaId}] — unknown connector id`);
          continue;
        }
        const touches = wireZones.has(conn.zoneA) || wireZones.has(conn.zoneB);
        if (!touches) {
          violations.push(
            `${w.id}: via [${viaId}] (bridges ${conn.zoneA}↔${conn.zoneB}) doesn't touch any of the wire's zones [${[...wireZones].join(",")}]`,
          );
        }
      }
    }
    expect(
      violations,
      `vias that reference irrelevant connectors — wire likely had an endpoint move modules/zones and the via wasn't updated:\n  ${violations.join("\n  ")}`,
    ).toEqual([]);
  });

  it("wire IDs are unique (no silent overwrites between wires.ts entries)", () => {
    const seen = new Map<string, number>();
    for (const w of resolvedWires) seen.set(w.id, (seen.get(w.id) ?? 0) + 1);
    const dups = [...seen.entries()].filter(([, n]) => n > 1).map(([id, n]) => `${id} ×${n}`);
    expect(dups, `duplicate wire IDs: ${dups.join(", ")}`).toEqual([]);
  });

  it("uses no more relays than owned (7 SPST + 6 SPDT) — provisioned/future relays excluded", () => {
    // future relays (e.g. the deferred washer pump's) take a slot but aren't bought yet.
    const spdt = relays.filter((r) => r.type === "SPDT" && !r.future).length;
    const spst = relays.filter((r) => r.type === "SPST" && !r.future).length;
    expect(spdt).toBeLessThanOrEqual(ownedParts.find((p) => p.mfgPn === "301-1C-S-R1-12VDC")!.qtyOwned);
    expect(spst).toBeLessThanOrEqual(ownedParts.find((p) => p.mfgPn === "301-1A-C-R1-U03-12VDC")!.qtyOwned);
  });

  it("never specifies a fuse larger than its wire's ampacity", () => {
    // covered by validateModel warnings — assert there are no such warnings
    const ampWarns = validateModel().filter((i) => i.message.includes("exceed wire ampacity"));
    expect(ampWarns, ampWarns.map((w) => `${w.where}: ${w.message}`).join("\n")).toEqual([]);
  });

  it("deduces a positive length for every wire", () => {
    for (const w of resolvedWires) expect(w.lengthMm, w.id).toBeGreaterThan(0);
  });

  // Catches the kind of bug we found with wl-charge.+: a component declared a
  // terminal in components.ts, but no wire actually connected to it. The
  // component would visibly exist in the schedule but be electrically dead.
  // Exceptions: switch internal terminals (handled by switch contacts, not
  // wires), relay coil terminal 85 (engine wires this implicitly to ground or
  // constant), relay output 87a (only used when SPDT and only by some loads),
  // fuse-block 'BUS' input (engine wires implicitly), and pure-output ground
  // terminals (the ground node itself doesn't need an "incoming" wire).
  it("every declared component terminal is reached by a wire (or a documented internal connection)", () => {
    const SWITCH_IDS = new Set(switchComponents.map((s) => s.id));
    const RELAY_IDS = new Set(relays.map((r) => r.id));
    const FUSE_BLOCK_IDS = new Set(fuseBlocks.map((b) => b.id));
    // Known-OK orphans: future/capped components AND case-grounded terminals.
    // Adding to this list requires explaining WHY in the comment — that's the
    // discipline. The point is: NEW orphans (the wl-charge.+ kind of bug) fail
    // this test; documented exceptions don't.
    const ALLOWED_ORPHANS = new Set([
      // Future O2 sensor wideband heater pins — capped at the sensor connector
      // until fitted. The O2 sensor is a CHASSIS component (lives in the
      // exhaust, which stays with the car through engine swaps), not part of
      // any engine module — single sensor regardless of which engine is in.
      "o2-sensor.htr+", "o2-sensor.htr-",
      // Future AFR gauge — illumination + ground will be wired when the gauge
      // is physically fitted (w-o2-feed is the only AFR wire so far, marked future).
      "g-afr.ill", "g-afr.g",
      // wa.pin-4 — spare cavity (wa is 4-way; only 3 active pins. Capped with
      // a sealing plug at build time, like every other spare connector cavity).
      "wa.pin-4",
      // flasher.49 removed 2026-11-30: w-flasher-feed now wires it, so it must
      // stay checked like any other terminal.
      // Spare fuse positions — documented as future / reserved in fuses.ts.
      // Front RTMR: f-front-1..5 active (beams+fog), f-front-6 is now the HORN
      // load (relay moved into the front RTMR 2026-07-29), f-front-7..10 spare.
      "rtmr-front.f-front-7", "rtmr-front.f-front-8",
      "rtmr-front.f-front-9", "rtmr-front.f-front-10",
      // rtmr-const: f-con-2 (was Horns) + f-con-8 (was horn coil feed) FREED
      // 2026-07-29 when the horn relay moved into the front RTMR (load → f-front-6,
      // coil +12V → the front constant splice). Both are spares again.
      "rtmr-const.f-con-8", // f-con-2 removed 2026-11-30: it is the active flasher fuse
      // f-con-7 (H1 ign-switch feed) + f-ign-4 (M2 washer feed) remain ACTIVE
      // — each is reached by a wire, so neither may be an allowed orphan.
      // EM1 spare pins (no engine uses them; reserved for future expansion)
      "em1.pin-3",          // Was tach signal; both engines drive tach mechanically (cable). Pin reserved spare in case of future electric-tach upgrade.
      "em1.pin-12",         // Sealed spare on both engine modules (O2 is chassis-side, doesn't need an EM1 pin).
      // K6+ coil-pack HT outputs — go to spark plugs via HT leads (not modeled as harness wires).
      "k6plus-coil-1.HT-1", "k6plus-coil-1.HT-4",
      "k6plus-coil-2.HT-2", "k6plus-coil-2.HT-3",
      // K6+ ECU tach-out — exists on the ECU but unwired since both engines drive tach mechanically.
      "k6plus-ecu.tach-out",
      // 155 senders/switches — case-grounded via block thread (same pattern as Nord snd-oil.g / sw-oillight)
      "snd-oil-155.g", "sw-oillight-155.g",
      // 155 alternator/starter — wires now present (w-alt-155-b, w-alt-155-gnd, w-starter-155-30)
      // so these need no orphan exceptions; they appear in the orphan list ONLY until those wires are added (now done above).
      // Lamp ground terminals — case-grounded via the lamp socket / housing
      // bonded to chassis sheet metal. The factory did this; we follow suit.
      // (Each lamp HOUSING gets a single ground bond at its mount; the
      // individual lamp grounds inside the housing share it.)
      // park-fl/fr, fog-l/r, turn-fl/fr: WIRED to gnd-front since 2026-11-30 (audit S8) — no longer orphan exceptions.
      "turn-rl.g", "turn-rr.g",       // Rear turn lamps — grounded via housing (shared with tail-r housing, already wired via w-tail-L-gnd / w-tail-R-gnd)
      "reverse.g",                    // Reverse lamp — grounded via its mount in the rear panel (close to gnd-rear stud)
      "horn-lo.g",                    // Low-tone horn — grounded via its mounting bracket to chassis (twin horn typically shares bracket with hi-tone)
      "wl-main.g",                    // Main-beam tell-tale — grounded via its dash bezel mount (gnd-dash chassis)
      // Sender grounds — sender grounds via its threaded fitting into the
      // engine block / tank. No wire needed.
      "snd-oil.g",                    // Oil pressure sender — grounded via thread into block
      // snd-fuel: Veglia bi-metal heater-loop architecture (refactor 2026-05-31) — has no `g` terminal; case-grounded via tank flange
      // EM1 pin 5: was temp-sender ground until 2026-05-31; now SPARE (snd-temp case-grounds via engine block per factory spec)
      "em1.pin-5",
      // K6+ ECU temp-gnd: dropped from harness as part of 2026-05-31 temp refactor; the ECU's CTS-gnd is internally bonded to its main ground at em1 pin 2
      "k6plus-ecu.temp-gnd",
      // Gauge cluster internal daisy-chain — g-fuel has the feed (w-g-fuel-i),
      // illumination (w-ill-out), and ground (w-g-gnd) wires; the other gauges
      // share these via short jumpers INSIDE the gauge cluster (which is one
      // assembly bolted into the dash). The factory did this and so do we.
      // If we ever swap a single gauge in isolation, those internal jumpers
      // become explicit — for now they're inside the cluster.
      "g-temp.+", "g-temp.ill", "g-temp.g",
      "g-oil.+", "g-oil.ill", "g-oil.g",
      "g-speedo.ill", "g-speedo.g",   // (speedo has no +/sender — mechanical cable)
      "g-tach.+", "g-tach.ill", "g-tach.g",
      // wl-heater-fan: RISCALD tell-tale inside the speedo housing. Grounds via case mount, no dedicated wire.
      "wl-heater-fan.g",
    ]);
    const isReservedTerminal = (componentId: string, terminalId: string) => {
      // Switch internals are wired by closing contacts, not by external wires.
      if (SWITCH_IDS.has(componentId)) return true;
      // Relay coil terminals (85/86) and outputs (87/87a) handled by the engine.
      if (RELAY_IDS.has(componentId)) return ["85", "86", "87", "87a", "30"].includes(terminalId);
      // Case grounds (starter body, body shell, door pins) — engine.ts links them.
      if (CASE_GROUNDS.some(([a, b]) => a === `${componentId}.${terminalId}` || b === `${componentId}.${terminalId}`)) return true;
      // Fuse-block BUS stud is the input — engine wires it to its feed source.
      if (FUSE_BLOCK_IDS.has(componentId) && terminalId === "BUS") return true;
      // Unfitted (ratingA 0) fuse positions are spares — neither blade is
      // wired, by definition. Covers both the output terminal and the `-in`
      // input blade that non-bussed blocks declare. Listing each spare
      // individually in ALLOWED_ORPHANS would just be churn every time a
      // position is freed or taken.
      if (FUSE_BLOCK_IDS.has(componentId)) {
        const fuseId = terminalId.endsWith("-in") ? terminalId.slice(0, -3) : terminalId;
        const f = fuses.find((x) => x.id === fuseId && x.block === componentId);
        if (f && f.ratingA === 0) return true;
      }
      return false;
    };
    const touchedTerminals = new Set<string>();
    for (const w of resolvedWires) {
      touchedTerminals.add(`${w.from.component}.${w.from.terminal}`);
      touchedTerminals.add(`${w.to.component}.${w.to.terminal}`);
    }
    const orphans: string[] = [];
    for (const n of allNodes) {
      for (const t of n.terminals ?? []) {
        const key = `${n.id}.${t.id}`;
        if (touchedTerminals.has(key)) continue;
        if (isReservedTerminal(n.id, t.id)) continue;
        if (ALLOWED_ORPHANS.has(key)) continue;
        orphans.push(key);
      }
    }
    expect(orphans, `terminals declared but not wired (and not internally handled): ${orphans.join(", ")}`).toEqual([]);
  });

  // Catches the kind of bug we found during the PDM-into-main-loom refactor
  // 2026-05-31: a wire crosses between two modules but its `via` field
  // doesn't reference a connector either module owns. The circle-module
  // diagram then renders the external endpoint's mounting block as a
  // stranded box — visible without any architectural reason to be there.
  //
  // For each wire that connects two different modules (one endpoint per
  // module), one of these must be true:
  //   (a) the wire's `via` includes a connector owned by EITHER module, OR
  //   (b) one endpoint IS a module-owned connector (em1, fc, dl, sw3)
  //
  // If neither, the wire crosses modules without any bulkhead in between —
  // a model gap that produces a "stranded external box" in the diagram.
  it("cross-module wires reference a module-owned connector via the via field or terminus", () => {
    // Heavy direct cables that intentionally bypass any bulkhead — they're
    // separate ring-terminal heavy cables run alongside the harness, not
    // through any 12-way connector. Each is documented inline below; if a
    // new cable is added, justify it here.
    const ALLOWED_DIRECT_CABLES = new Set([
      "w-bat-main",     // battery + → rtmr-const stud (heavy MIDI-fused main feed)
      "w-front-main",   // battery + → front-RTMR stud (heavy MIDI-fused feed; was w-pdm-main → the PDM)
      "w-bat-gnd",      // battery − → gnd-eng (heavy ground bond)
      "w-gnd-front",    // gnd-front → gnd-eng (heavy ground trunk, separate cable along chassis)
      "w-gnd-dash",     // gnd-dash → gnd-eng (heavy ground trunk through BH1 area but as a separate dedicated cable)
      "w-gnd-rear",     // gnd-rear → gnd-eng (heavy ground trunk full-length under floor)
      "w-alt-b",        // alternator B+ → battery (heavy charging cable, MIDI-fused)
      "w-alt-gnd",      // alternator case → gnd-eng (heavy ground bond)
      "w-start-b",      // battery + → starter B+ (heavy cranking cable)
      "w-alt-155-b",    // 155 TS alternator B+ → battery (future, same as w-alt-b for the K6+ swap)
      "w-alt-155-gnd",  // 155 TS alternator case → gnd-eng (future)
      "w-starter-155-30", // 155 TS starter B+ (future)
      "w-eng-strap",      // engine block → gnd-eng (braided strap, audit S7)
      "w-eng-strap-155",  // 155 TS engine block → gnd-eng (future)
      // Gauge-cluster internal spade jumpers — physical jumpers at the back
      // of the dash bezel between adjacent gauges/tell-tales. Not routed
      // through a 12-way bulkhead; just short spade-to-spade jumpers inside
      // the cluster assembly. After 2026-05-31 per-gauge module split, these
      // cross modules but they remain "cluster-internal" wires.
      "w-wl-i",       // g-fuel.+ → wl-oil.+ (warning-lamp feed daisy chain)
      "w-wl-charge",  // wl-oil.+ → wl-charge.+ (continues the daisy)
      "w-g-gnd",      // g-fuel.g → gnd-dash (cluster ground bond — short jumper)
      "w-o2-feed",    // g-fuel.+ → g-afr.+ (AFR gauge taps the +I daisy at the dash bezel)
      // Illumination daisy + PWM wiring added 2026-05-31 (task #38). All
      // dash-internal jumpers — sw-instr → instr-pwm directly, then PWM
      // output daisies through every gauge .ill terminal.
      "w-instr-on",           // sw3.pin-2 → instr-pwm.on (OR'd ON signal, cluster → dash)
      // sw3 cluster — housing-internal jumpers (2026-06-01)
      "w-sw3-int-1",          // sw3.pin-1 → sw-wiper.in (rail entry)
      "w-sw3-int-3",          // sw3.pin-3 → sw-instr.fog (direct fog-detent tap; 2026-07-27 was the BRIGHT tap)
      "w-sw3-int-4",          // sw3.pin-4 → sw-wiper.low
      "w-sw3-int-5",          // sw3.pin-5 → sw-wiper.high
      "w-sw3-int-7",          // sw3.pin-7 → sw-heaterfan.high (direct HIGH tap)
      "w-sw3-int-8",          // sw3.pin-8 → sw-heaterfan.in (rail exit)
      // sw3 cluster — direct first-detent jumpers (F1 2026-07-27 replaced the
      // diode-OR junctions; the cumulative switch already does the OR)
      "w-sw3-int-2",          // sw3.pin-2 → sw-instr.dim (Inst ON, direct)
      "w-sw3-int-6",          // sw3.pin-6 → sw-heaterfan.low (fan gate, direct)
      "w-sw3-int-9",          // sw3.pin-9 → sw-heaterfan.low (RISCALD, direct)
      "w-foot-wiper-trg",     // wa.pin-3 → sw3.pin-10 (foot-pump → wiper trigger, dashboard loom)
      "w-sw3-int-10",         // sw3.pin-10 → sw-wiper.low (cluster-internal merge)
      "w-ill-out",            // instr-pwm.out → g-tach.ill (PWM output to first gauge — tach is closest to the PWM mount)
      "w-ill-daisy-speedo",   // g-tach.ill → g-speedo.ill (dash-bezel spade jumper)
      "w-ill-daisy-fuel",     // g-speedo.ill → g-fuel.ill (dash-bezel spade jumper)
      "w-ill-daisy-temp",     // g-fuel.ill → g-temp.ill (dash-bezel spade jumper)
      "w-ill-daisy-afr",      // g-temp.ill → g-afr.ill (dash-bezel spade jumper)
      // Tach connector housing-internals (2026-06-01) — 7 short spade jumpers
      // between the GT 150 connector pins and the gauge's vintage spades,
      // inside the tach bezel. Modeled cross-module because g-tach-c lives
      // in g-tach-module but the gauge sub-components (g-tach, g-oil, wl-oil)
      // currently aren't in moduleConnectors. Cluster-internal in reality.
      "w-tach-c-gnd",   // g-tach-c.pin-1 → gnd-dash (cluster ground rail entry)
      "w-tach-c-int-1", // pin-1 → g-tach.g
      "w-tach-c-int-2", // pin-2 → g-tach.ill (ill in leg of the shared spade)
      "w-tach-c-int-3", // pin-3 → g-oil.s
      "w-tach-c-int-4", // pin-4 → wl-oil.+ (shared +12V spade — in leg)
      "w-tach-c-int-5", // pin-5 → wl-oil.s
      "w-tach-c-int-6", // pin-6 → g-tach.ill (ill out leg)
      "w-tach-c-int-7", // pin-7 → wl-oil.+ (shared +12V spade — out leg)
      // Speedo connector housing-internals (2026-06-01) — same pattern as tach.
      "w-speedo-c-gnd",   // g-speedo-c.pin-1 → gnd-dash
      "w-speedo-c-int-1", // pin-1 → g-speedo.g
      "w-speedo-c-int-2", // pin-2 → g-speedo.ill
      "w-speedo-c-int-3", // pin-3 → wl-heater-fan.s
      "w-speedo-c-int-4", // pin-4 → wl-charge.d
      "w-speedo-c-int-5", // pin-5 → wl-charge.+ (shared +12V spade — in leg)
      "w-speedo-c-int-6", // pin-6 → g-speedo.ill (out leg)
      "w-speedo-c-int-7", // pin-7 → wl-charge.+ (shared +12V spade — out leg)
      // +12V daisy continuation past warning-lamp cluster (2026-06-01).
      "w-12v-daisy-fuel", // g-speedo-c.pin-7 → g-fuel-c.pin-4
      "w-12v-daisy-temp", // g-fuel-c.pin-7 → g-temp-c.pin-3
      "w-12v-daisy-afr",  // g-temp-c.pin-6 → g-afr-c.pin-3 (terminus)
      // Fuel connector housing-internals (2026-06-01)
      "w-fuel-c-gnd",         // g-fuel-c.pin-1 → gnd-dash
      "w-fuel-c-int-1",       // pin-1 → g-fuel.g
      "w-fuel-c-int-2",       // pin-2 → wl-fuel.s
      "w-fuel-c-int-3",       // pin-3 → g-fuel.ill (in leg)
      "w-fuel-c-int-4",       // pin-4 → wl-fuel.+ (shared spade in leg)
      "w-fuel-c-int-4-gauge", // wl-fuel.+ → g-fuel.+ (intra-housing spade jumper)
      "w-fuel-c-int-5",       // pin-5 → g-fuel.out
      "w-fuel-c-int-6",       // pin-6 → g-fuel.back
      "w-fuel-c-int-7",       // pin-7 → wl-fuel.+ (shared spade out leg)
      "w-fuel-c-int-8",       // pin-8 → g-fuel.ill (out leg)
      // Coolant connector housing-internals (2026-06-01)
      "w-temp-c-gnd",         // g-temp-c.pin-1 → gnd-dash
      "w-temp-c-int-1",       // pin-1 → g-temp.g
      "w-temp-c-int-2",       // pin-2 → g-temp.ill (in leg)
      "w-temp-c-int-3",       // pin-3 → g-temp.+ (in leg)
      "w-temp-c-int-4",       // pin-4 → g-temp.s
      "w-temp-c-int-5",       // pin-5 → g-temp.ill (out leg)
      "w-temp-c-int-6",       // pin-6 → g-temp.+ (out leg)
      // AFR connector housing-internals (2026-06-01)
      "w-afr-c-gnd",          // g-afr-c.pin-1 → gnd-dash
      "w-afr-c-int-1",        // pin-1 → g-afr.g
      "w-afr-c-int-2",        // pin-2 → g-afr.ill
      "w-afr-c-int-3",        // pin-3 → g-afr.+
      "w-afr-c-int-4",        // pin-4 → g-afr.sig
    ]);
    const orphanWires: string[] = [];
    for (const w of resolvedWires) {
      // Wires with explicit module ownership are intentionally module-internal;
      // the circle-diagram skips them in foreign modules' views.
      if (w.module) continue;
      if (ALLOWED_DIRECT_CABLES.has(w.id)) continue;
      const modA = moduleOf(w.from.component);
      const modB = moduleOf(w.to.component);
      if (!modA || !modB || modA === modB) continue;
      const ownedA = new Set(moduleConnectors[modA] ?? []);
      const ownedB = new Set(moduleConnectors[modB] ?? []);
      const viaOk = (w.via ?? []).some((v) => ownedA.has(v) || ownedB.has(v));
      const termOk = ownedA.has(w.from.component) || ownedA.has(w.to.component)
                  || ownedB.has(w.from.component) || ownedB.has(w.to.component);
      if (!viaOk && !termOk) {
        orphanWires.push(
          `${w.id}: ${w.from.component} (${modA}) → ${w.to.component} (${modB}) — neither endpoint nor via references a bulkhead owned by ${modA} or ${modB}`,
        );
      }
    }
    expect(
      orphanWires,
      `cross-module wires that bypass any owned bulkhead — they'd render as stranded external boxes in the circle-module diagram. Either add a 'via' entry naming the bulkhead the wire crosses, or add to ALLOWED_DIRECT_CABLES if intentional:\n  ${orphanWires.join("\n  ")}`,
    ).toEqual([]);
  });

  // No wire may shortcut from a dashboard component to a lamp physically
  // outside the cabin (front-clip, rear-boot) on a single
  // bulkhead crossing — that would model a wire that magically skips the
  // firewall + the main-loom trunk. Physical reality: dash-origin wires going
  // to an outside lamp MUST cross BOTH (a) a dashboard-side bulkhead (bh1 or
  // bh2 — the firewall plugs) AND (b) the destination-side bulkhead (bh4 for
  // front-clip, bh3 for rear-boot).
  //
  // Architectural intent: dashboard module owns dash switches + tell-tales +
  // gauges only — never a direct hop to an outside-lamp socket. Any wire that
  // appears to make that hop is either missing a bulkhead in `via` (most
  // common bug) or, less often, indicates a circuit that should be re-routed
  // through a main-loom node.
  it("dashboard-to-outside-lamp wires cross BOTH a dashboard-side AND an outside-side bulkhead (no firewall skips)", () => {
    // Dashboard owns bh1 + bh2 — the two firewall plugs. Any wire leaving
    // the cabin to drive an outside lamp must traverse one of them.
    const DASH_BULKHEADS = new Set(moduleConnectors["dashboard"] ?? []);
    const OUTSIDE_LAMP_MODULES = new Set(["front-clip", "rear-boot"]);
    const violations: string[] = [];
    for (const w of resolvedWires) {
      const fromMod = moduleOf(w.from.component);
      const toMod = moduleOf(w.to.component);
      const fromKind = allNodes.find((n) => n.id === w.from.component)?.kind;
      const toKind = allNodes.find((n) => n.id === w.to.component)?.kind;
      let dashEnd: string | null = null;
      let outsideEnd: string | null = null;
      let outsideMod: string | null = null;
      if (fromMod === "dashboard" && toMod && OUTSIDE_LAMP_MODULES.has(toMod) && toKind === "lamp") {
        dashEnd = w.from.component; outsideEnd = w.to.component; outsideMod = toMod;
      } else if (toMod === "dashboard" && fromMod && OUTSIDE_LAMP_MODULES.has(fromMod) && fromKind === "lamp") {
        dashEnd = w.to.component; outsideEnd = w.from.component; outsideMod = fromMod;
      }
      if (!dashEnd || !outsideEnd || !outsideMod) continue;
      const outsideBulkheads = new Set(moduleConnectors[outsideMod] ?? []);
      const vias = new Set(w.via ?? []);
      const hasDashSide = [...vias].some((v) => DASH_BULKHEADS.has(v));
      const hasOutsideSide = [...vias].some((v) => outsideBulkheads.has(v));
      if (!hasDashSide || !hasOutsideSide) {
        violations.push(
          `${w.id}: ${dashEnd} (dashboard) → ${outsideEnd} (${outsideMod}) — via=[${[...vias].join(",")}]; needs at least one of {${[...DASH_BULKHEADS].join(",")}} AND one of {${[...outsideBulkheads].join(",")}}`,
        );
      }
    }
    expect(
      violations,
      `dashboard-to-outside-lamp wires that skip the firewall or the destination bulkhead — physically impossible routing:\n  ${violations.join("\n  ")}`,
    ).toEqual([]);
  });

  // Module-connector cardinality: only the two architectural hubs
  // (`main-loom` and `dashboard`) are allowed to own multiple bulkheads.
  // Every other module is a leaf and owns AT MOST 1 — that's what makes it
  // a single-plug "unplug to detach" service unit. Catches drift where a
  // refactor accidentally adds a second connector to a leaf module (which
  // usually means the module's scope is wrong and the work belongs in a
  // sibling or a new module).
  // Architectural categorization: every harness module is either a MAIN loom
  // (engine or dashboard — the two trunk harnesses the whole car is built
  // around) or a SUB-harness that plugs into exactly one main. This rule
  // makes ownership unambiguous: no module can drift to belonging "kind of
  // to both", which was the source of the sw3 / fc placement confusion.
  it("every module declares kind = main|sub, and sub modules name a valid main parent", () => {
    const mainIds = new Set<string>(MAIN_MODULE_IDS);
    const violations: string[] = [];
    let mainCount = 0;
    for (const m of harnessModules) {
      if (m.kind === "main") {
        mainCount++;
        if (!mainIds.has(m.id)) {
          violations.push(`${m.id}: kind=main but id is not in MAIN_MODULE_IDS [${[...mainIds].join(",")}]`);
        }
        if (m.parent !== undefined) {
          violations.push(`${m.id}: kind=main must NOT have a parent (got "${m.parent}")`);
        }
      } else if (m.kind === "sub") {
        if (!m.parent) {
          violations.push(`${m.id}: kind=sub MUST declare a parent main module`);
        } else if (!mainIds.has(m.parent)) {
          violations.push(`${m.id}: parent "${m.parent}" is not a valid main module — expected one of [${[...mainIds].join(",")}]`);
        }
      } else {
        violations.push(`${m.id}: missing or invalid kind (got ${JSON.stringify((m as { kind?: unknown }).kind)})`);
      }
    }
    if (mainCount !== mainIds.size) {
      violations.push(`expected exactly ${mainIds.size} main modules, found ${mainCount}`);
    }
    expect(violations, `module categorization violations:\n  ${violations.join("\n  ")}`).toEqual([]);
  });

  it("each leaf module owns ≤1 connector (only main-loom + dashboard are hubs)", () => {
    const HUBS_ALLOWED_MANY = new Set(["main-loom", "dashboard"]);
    const violations: string[] = [];
    for (const m of harnessModules) {
      if (HUBS_ALLOWED_MANY.has(m.id)) continue;
      const conns = moduleConnectors[m.id] ?? [];
      if (conns.length > 1) {
        violations.push(`${m.id}: owns ${conns.length} connectors (${conns.join(",")}) — only main-loom + dashboard are allowed >1`);
      }
    }
    expect(
      violations,
      `leaf modules with multiple connectors — either narrow the module's scope or add it to HUBS_ALLOWED_MANY with a written justification:\n  ${violations.join("\n  ")}`,
    ).toEqual([]);
  });

  // No multi-wire pigtails at Aptiv cavities. The physical truth: Aptiv
  // single-wire-per-cavity seals (Metri-Pack 280 / GT 280 / GT 150) can't
  // accommodate a Y-splice at the cavity entry — the weather seal is
  // designed for ONE wire OD. Any multi-wire situation at an Aptiv pin
  // either (a) must be physically resolved via an external splice / junction
  // / distribution post outside the cavity, or (b) is in the allowlist
  // because it's a known model abstraction (e.g. EM1 engine-variant
  // multiplexing, connector pins where chassis-side + device-side wires
  // both terminate at the same logical pin but in different cavities).
  //
  // This rule ONLY validates components that are physically Aptiv (kind =
  // connector/fuse-block/distribution, or relays mountedIn one of those).
  // Spade-terminal components (vintage dash switches, lamps, gauges, etc.)
  // are skipped because old-style spade terminals natively accept 2+ wires.
  it("no multi-wire pigtails at Aptiv-style single-wire cavities", () => {
    // Components that physically use Aptiv single-wire-per-cavity seals.
    // Indirect Aptiv: relays mountedIn a fuse-block / distribution module
    // use the host block's cavities (the relay socket pins map through).
    const kindOf = new Map(allNodes.map((n) => [n.id, n.kind]));
    const mountedInOf = new Map(allNodes.filter((n) => n.mountedIn).map((n) => [n.id, n.mountedIn!]));
    const relayMount = new Map(relays.map((r) => [r.id, r.mountedIn]));
    function isAptivPin(comp: string): boolean {
      const k = kindOf.get(comp);
      if (k === "connector" || k === "fuse-block" || k === "distribution") return true;
      const host = mountedInOf.get(comp) ?? relayMount.get(comp);
      if (host) {
        const hk = kindOf.get(host);
        if (hk === "fuse-block" || hk === "distribution") return true;
      }
      return false;
    }
    // Allowlist — keep tight. Each entry MUST have a comment justifying
    // why the multi-wire count is OK (different physical cavities, mutually
    // exclusive variants, etc.). Pigtails not on this list need to be
    // resolved via junction or distribution-post BEFORE they ship.
    const ALLOWED_APTIV_PIGTAILS = new Set<string>([
      // --- Bus studs (M6 ring-terminal stacks, not single-wire cavities) ---
      "rtmr-const.BUS", "rtmr-const.RELAY-BUS",
      "rtmr-ign.BUS", "rtmr-ign.RELAY-BUS",
      // rtmr-front is the NON-bussed 15305-4-0-4 — it has NO stud. rtmr-front.BUS
      // is a LOGICAL constant-feed splice node: the 40 A MIDI feed lands as a
      // sealed Y-splice into individual cavity pigtails (rly-high.30 + rly-fog.30),
      // so the multi-wire count at this node is the splice, not a stud stack.
      "rtmr-front.BUS",
      // --- Connector pins where chassis-side + device-side both terminate
      //     at the same logical pin but in physically DIFFERENT cavities
      //     (the mating pair has two cavities per pin number) ---
      "em1.pin-1", "em1.pin-2", "em1.pin-4", "em1.pin-6", "em1.pin-7", "em1.pin-8", "em1.pin-9", // engine boundary: 1 chassis-side + 1 engine-side wire per fitted variant (engine-nord OR engine-155 — mutually exclusive)
      "fc.pin-1", "fc.pin-2", "fc.pin-3", // fan-adapter boundary: 1 chassis-side + 1 fan-adapter-internal wire per pin
      // wa boundary (washer-adapter, 2026-06-01 simplification): each pin has
      // 3 wires — 1 loom-side (w-wa-feed / w-wa-gnd) + 2 module-internal
      // (Y-splice inside the bracket since pin-1 feeds both the switch input
      // AND the relay common, and pin-2 is the shared ground for the relay
      // coil + the pump return).
      "wa.pin-1", "wa.pin-2", "wa.pin-3",
      // sw3 cluster service-break (2026-06-01 refactor, task #39): 8-pin
      // GT 150 → 10-way, 9 active pins. Same chassis/device pattern as em1
      // — every pin has 1 loom-side wire + 1 cluster-internal wire (housing
      // jumper or OR-junction leg), in physically different cavities of
      // the mating pair.
      "sw3.pin-1", "sw3.pin-2", "sw3.pin-3", "sw3.pin-4", "sw3.pin-5",
      "sw3.pin-6", "sw3.pin-7", "sw3.pin-8", "sw3.pin-9", "sw3.pin-10",
      // Tach gauge service-break (2026-06-01): GT 150 connector at back of
      // the Veglia housing. Loom-side wire + housing-internal jumper land at
      // each pin number but in physically different cavities (mating pair has
      // two cavities per pin) — exact same pattern as em1 + fc.
      "g-tach-c.pin-1", "g-tach-c.pin-2", "g-tach-c.pin-3", "g-tach-c.pin-4",
      "g-tach-c.pin-5", "g-tach-c.pin-6", "g-tach-c.pin-7",
      // Speedo gauge service-break (2026-06-01).
      "g-speedo-c.pin-1", "g-speedo-c.pin-2", "g-speedo-c.pin-3", "g-speedo-c.pin-4",
      "g-speedo-c.pin-5", "g-speedo-c.pin-6", "g-speedo-c.pin-7",
      // Fuel gauge service-break (2026-06-01).
      "g-fuel-c.pin-1", "g-fuel-c.pin-2", "g-fuel-c.pin-3", "g-fuel-c.pin-4",
      "g-fuel-c.pin-5", "g-fuel-c.pin-6", "g-fuel-c.pin-7", "g-fuel-c.pin-8",
      // Coolant gauge service-break (2026-06-01).
      "g-temp-c.pin-1", "g-temp-c.pin-2", "g-temp-c.pin-3",
      "g-temp-c.pin-4", "g-temp-c.pin-5", "g-temp-c.pin-6",
      // AFR gauge service-break (2026-06-01).
      "g-afr-c.pin-1", "g-afr-c.pin-2", "g-afr-c.pin-3", "g-afr-c.pin-4",
      // --- Known existing pigtails that should be resolved via external
      //     distribution post / junction BEFORE production. Track in
      //     FUSE-RELAY-LAYOUT.md § Future cleanup. These entries unblock
      //     CI today; removing them progressively forces the cleanup. ---
      // rtmr-ign.f-ign-5 removed from the pigtail list 2026-07-27: after L5 the
      // wiper-HIGH common comes from rly-wlow.87 (the cascade), so f-ign-5 feeds
      // a single wire (w-wlow-30) — no longer a fanout. (Washer feed also moved
      // to f-ign-4 per M2.)
      // rtmr-ign.f-ign-8 removed from the pigtail list 2026-07-27 (M4): rly-fuel
      // was deleted, so f-ign-8 now feeds the pump with a single wire (w-fuel-feed)
      // — no longer a fanout.
      // rtmr-ign.f-ign-10 removed 2026-12-01 (#22): one wire to jct-pos-ign.
      // rtmr-const.f-con-2 removed from the pigtail list 2026-07-29: the horn relay
      // moved into the front RTMR, so f-con-2 is now an unwired spare (no fanout).
      // rly-fan.85 removed from the pigtail list 2026-07-27 (F1): the fan
      // diode-OR was deleted, so rly-fan.85 now takes a single wire (w-fan-trg
      // from sw3.pin-6) — no longer a fanout. The 2-wire node is now
      // sw-heaterfan.low's vintage spade (w-sw3-int-6 gate + w-sw3-int-9
      // RISCALD), which natively holds 2 wires.
      // rly-turnL.30 / rly-turnL.87 / rly-turnR.87 removed 2026-12-01 (#22):
      // jct-turn-com and jct-turnL/R-out take the fan-out behind rtmr-const.
    ]);

    const counts = new Map<string, string[]>();
    for (const w of resolvedWires) {
      for (const ep of [w.from, w.to]) {
        const k = `${ep.component}.${ep.terminal}`;
        if (!counts.has(k)) counts.set(k, []);
        counts.get(k)!.push(w.id);
      }
    }
    const violations: string[] = [];
    for (const [pin, wireIds] of [...counts.entries()].sort()) {
      if (wireIds.length < 2) continue;
      const [comp] = pin.split(".");
      if (!isAptivPin(comp)) continue;
      if (ALLOWED_APTIV_PIGTAILS.has(pin)) continue;
      violations.push(`${pin}: ${wireIds.length} wires sharing one Aptiv cavity (${wireIds.join(", ")})`);
    }
    expect(
      violations,
      `multi-wire pigtails at Aptiv cavities — each one breaks the cavity's weather seal. Either resolve via a junction component / external distribution post, or add an entry to ALLOWED_APTIV_PIGTAILS with a written justification:\n  ${violations.join("\n  ")}`,
    ).toEqual([]);
  });

  // Per-gauge GT 150 connector wiring contract (task #39, 2026-06-01).
  //
  // Each gauge module's connector pins are CONTRACTS: the dashboard loom
  // must deliver specific signals at specific pins, and the housing must
  // jumper each pin to a specific sub-component spade inside the bezel.
  //
  // Internal dashboard routing (which wire IDs, what splices, what
  // intermediate junctions) can change freely. But the *endpoint* at the
  // connector pin is locked here — if someone rewires `em1.pin-6` to
  // terminate somewhere other than `g-tach-c.pin-3`, this test fails until
  // either (a) the wire is fixed or (b) the contract is intentionally
  // updated here.
  //
  // Format: each row asserts that at least one wire exists between the
  // two endpoints. Each gauge has two rows per pin — one for the LOOM-side
  // wire's external endpoint, one for the HOUSING-INTERNAL jumper's
  // sub-component spade landing.
  it("gauge module wiring contract — per-pin endpoints locked", () => {
    type PinContract = { at: string; otherEnd: string; role: string };
    const PIN_CONTRACTS: PinContract[] = [
      // ===== g-tach-c (Veglia tach housing: tach + g-oil + wl-oil) =====
      { at: "g-tach-c.pin-1", otherEnd: "gnd-dash.g",       role: "tach pin-1: ground via cluster rail" },
      { at: "g-tach-c.pin-1", otherEnd: "g-tach.g",         role: "tach pin-1: housing ground spade" },
      { at: "g-tach-c.pin-2", otherEnd: "instr-pwm.out",    role: "tach pin-2: ill in from PWM (start of ill daisy)" },
      { at: "g-tach-c.pin-2", otherEnd: "g-tach.ill",       role: "tach pin-2: ill spade landing (in leg)" },
      { at: "g-tach-c.pin-3", otherEnd: "em1.pin-6",        role: "tach pin-3: oil-pressure signal from EM1" },
      { at: "g-tach-c.pin-3", otherEnd: "g-oil.s",          role: "tach pin-3: g-oil sender input" },
      { at: "g-tach-c.pin-4", otherEnd: "rtmr-ign.f-ign-2",  role: "tach pin-4: +12V in (daisy entry from ignition fuse via bh1)" },
      { at: "g-tach-c.pin-4", otherEnd: "wl-oil.+",         role: "tach pin-4: shared +12V spade landing (in leg)" },
      { at: "g-tach-c.pin-5", otherEnd: "em1.pin-7",        role: "tach pin-5: oil-warn ground from EM1" },
      { at: "g-tach-c.pin-5", otherEnd: "wl-oil.s",         role: "tach pin-5: wl-oil ground spade" },
      { at: "g-tach-c.pin-6", otherEnd: "g-speedo-c.pin-2", role: "tach pin-6: ill daisy out to speedo" },
      { at: "g-tach-c.pin-6", otherEnd: "g-tach.ill",       role: "tach pin-6: ill spade landing (out leg — pair with pin-2)" },
      { at: "g-tach-c.pin-7", otherEnd: "g-speedo-c.pin-5", role: "tach pin-7: +12V daisy out to speedo" },
      { at: "g-tach-c.pin-7", otherEnd: "wl-oil.+",         role: "tach pin-7: shared +12V spade landing (out leg — pair with pin-4)" },

      // ===== g-speedo-c (Veglia speedo housing: speedo + wl-charge + wl-heater-fan) =====
      { at: "g-speedo-c.pin-1", otherEnd: "gnd-dash.g",      role: "speedo pin-1: ground via cluster rail" },
      { at: "g-speedo-c.pin-1", otherEnd: "g-speedo.g",      role: "speedo pin-1: housing ground spade" },
      { at: "g-speedo-c.pin-2", otherEnd: "g-tach-c.pin-6",  role: "speedo pin-2: ill in from tach" },
      { at: "g-speedo-c.pin-2", otherEnd: "g-speedo.ill",    role: "speedo pin-2: ill spade landing (in leg)" },
      { at: "g-speedo-c.pin-3", otherEnd: "sw3.pin-9",       role: "speedo pin-3: RISCALD from sw3.pin-9 (dash-only, no firewall round-trip)" },
      { at: "g-speedo-c.pin-3", otherEnd: "wl-heater-fan.s", role: "speedo pin-3: wl-heater-fan signal spade" },
      { at: "g-speedo-c.pin-4", otherEnd: "em1.pin-8",       role: "speedo pin-4: GENERAT from alt D+ via EM1" },
      { at: "g-speedo-c.pin-4", otherEnd: "wl-charge.d",     role: "speedo pin-4: wl-charge D+ spade" },
      { at: "g-speedo-c.pin-5", otherEnd: "g-tach-c.pin-7",  role: "speedo pin-5: +12V in from tach" },
      { at: "g-speedo-c.pin-5", otherEnd: "wl-charge.+",     role: "speedo pin-5: shared +12V spade landing (in leg)" },
      { at: "g-speedo-c.pin-6", otherEnd: "g-fuel-c.pin-3",  role: "speedo pin-6: ill daisy out to fuel" },
      { at: "g-speedo-c.pin-6", otherEnd: "g-speedo.ill",    role: "speedo pin-6: ill spade landing (out leg — pair with pin-2)" },
      { at: "g-speedo-c.pin-7", otherEnd: "g-fuel-c.pin-4",  role: "speedo pin-7: +12V daisy out to fuel" },
      { at: "g-speedo-c.pin-7", otherEnd: "wl-charge.+",     role: "speedo pin-7: shared +12V spade landing (out leg — pair with pin-5)" },

      // ===== g-fuel-c (Veglia bi-metal fuel housing: g-fuel + wl-fuel) =====
      { at: "g-fuel-c.pin-1", otherEnd: "gnd-dash.g",        role: "fuel pin-1: ground via cluster rail" },
      { at: "g-fuel-c.pin-1", otherEnd: "g-fuel.g",          role: "fuel pin-1: housing ground spade" },
      { at: "g-fuel-c.pin-2", otherEnd: "snd-fuel.lo",       role: "fuel pin-2: low-fuel signal from tank float-switch" },
      { at: "g-fuel-c.pin-2", otherEnd: "wl-fuel.s",         role: "fuel pin-2: wl-fuel signal spade" },
      { at: "g-fuel-c.pin-3", otherEnd: "g-speedo-c.pin-6",  role: "fuel pin-3: ill in from speedo" },
      { at: "g-fuel-c.pin-3", otherEnd: "g-fuel.ill",        role: "fuel pin-3: ill spade landing (in leg)" },
      { at: "g-fuel-c.pin-4", otherEnd: "g-speedo-c.pin-7",  role: "fuel pin-4: +12V in from speedo" },
      { at: "g-fuel-c.pin-4", otherEnd: "wl-fuel.+",         role: "fuel pin-4: shared +12V spade landing (in leg)" },
      { at: "g-fuel-c.pin-5", otherEnd: "snd-fuel.in",       role: "fuel pin-5: heater-loop OUT to tank sender" },
      { at: "g-fuel-c.pin-5", otherEnd: "g-fuel.out",        role: "fuel pin-5: housing-internal to gauge heater OUT terminal" },
      { at: "g-fuel-c.pin-6", otherEnd: "snd-fuel.out",      role: "fuel pin-6: heater-loop BACK from tank sender" },
      { at: "g-fuel-c.pin-6", otherEnd: "g-fuel.back",       role: "fuel pin-6: housing-internal to gauge heater BACK terminal" },
      { at: "g-fuel-c.pin-7", otherEnd: "g-temp-c.pin-3",    role: "fuel pin-7: +12V daisy out to coolant" },
      { at: "g-fuel-c.pin-7", otherEnd: "wl-fuel.+",         role: "fuel pin-7: shared +12V spade landing (out leg — pair with pin-4)" },
      { at: "g-fuel-c.pin-8", otherEnd: "g-temp-c.pin-2",    role: "fuel pin-8: ill daisy out to coolant" },
      { at: "g-fuel-c.pin-8", otherEnd: "g-fuel.ill",        role: "fuel pin-8: ill spade landing (out leg — pair with pin-3)" },

      // ===== g-temp-c (Veglia coolant gauge — single gauge, no mountedIn lamps) =====
      { at: "g-temp-c.pin-1", otherEnd: "gnd-dash.g",        role: "temp pin-1: ground via cluster rail" },
      { at: "g-temp-c.pin-1", otherEnd: "g-temp.g",          role: "temp pin-1: housing ground spade" },
      { at: "g-temp-c.pin-2", otherEnd: "g-fuel-c.pin-8",    role: "temp pin-2: ill in from fuel" },
      { at: "g-temp-c.pin-2", otherEnd: "g-temp.ill",        role: "temp pin-2: ill spade landing (in leg)" },
      { at: "g-temp-c.pin-3", otherEnd: "g-fuel-c.pin-7",    role: "temp pin-3: +12V in from fuel" },
      { at: "g-temp-c.pin-3", otherEnd: "g-temp.+",          role: "temp pin-3: +12V spade landing (in leg)" },
      { at: "g-temp-c.pin-4", otherEnd: "em1.pin-4",         role: "temp pin-4: coolant signal from snd-temp via em1" },
      { at: "g-temp-c.pin-4", otherEnd: "g-temp.s",          role: "temp pin-4: housing-internal to gauge sender input" },
      { at: "g-temp-c.pin-5", otherEnd: "g-afr-c.pin-2",     role: "temp pin-5: ill daisy out to AFR (terminus)" },
      { at: "g-temp-c.pin-5", otherEnd: "g-temp.ill",        role: "temp pin-5: ill spade landing (out leg — pair with pin-2)" },
      { at: "g-temp-c.pin-6", otherEnd: "g-afr-c.pin-3",     role: "temp pin-6: +12V daisy out to AFR (terminus)" },
      { at: "g-temp-c.pin-6", otherEnd: "g-temp.+",          role: "temp pin-6: +12V spade landing (out leg — pair with pin-3)" },

      // ===== g-afr-c (modern AFR gauge — end of daisy) =====
      { at: "g-afr-c.pin-1", otherEnd: "gnd-dash.g",         role: "afr pin-1: ground via cluster rail" },
      { at: "g-afr-c.pin-1", otherEnd: "g-afr.g",            role: "afr pin-1: housing ground spade" },
      { at: "g-afr-c.pin-2", otherEnd: "g-temp-c.pin-5",     role: "afr pin-2: ill in from coolant (terminus of ill daisy)" },
      { at: "g-afr-c.pin-2", otherEnd: "g-afr.ill",          role: "afr pin-2: ill spade landing" },
      { at: "g-afr-c.pin-3", otherEnd: "g-temp-c.pin-6",     role: "afr pin-3: +12V in from coolant (terminus of +12V daisy)" },
      { at: "g-afr-c.pin-3", otherEnd: "g-afr.+",            role: "afr pin-3: +12V spade landing" },
      { at: "g-afr-c.pin-4", otherEnd: "o2-sensor.sig",      role: "afr pin-4: O2 signal from exhaust sensor" },
      { at: "g-afr-c.pin-4", otherEnd: "g-afr.sig",          role: "afr pin-4: housing-internal to gauge sender input" },
    ];
    const EXPECTED_WAYS: Record<string, number> = {
      "g-tach-c": 8,
      "g-speedo-c": 8,
      "g-fuel-c": 8,
      "g-temp-c": 6,
      "g-afr-c": 4,
    };

    const violations: string[] = [];

    // 1. Connector ways match contract
    for (const [id, ways] of Object.entries(EXPECTED_WAYS)) {
      const conn = logicalBulkheads.find((lb) => lb.id === id);
      if (!conn) { violations.push(`${id}: missing from logicalBulkheads`); continue; }
      if (conn.ways !== ways) violations.push(`${id}: declared ${conn.ways}-way, contract requires ${ways}-way`);
    }

    // 2. Each pin contract has a wire connecting the two endpoints
    for (const c of PIN_CONTRACTS) {
      const [atComp, atTerm] = c.at.split(".");
      const [otherComp, otherTerm] = c.otherEnd.split(".");
      const found = resolvedWires.some((w) =>
        (w.from.component === atComp && w.from.terminal === atTerm &&
         w.to.component === otherComp && w.to.terminal === otherTerm) ||
        (w.from.component === otherComp && w.from.terminal === otherTerm &&
         w.to.component === atComp && w.to.terminal === atTerm),
      );
      if (!found) {
        violations.push(`missing wire ${c.at} ↔ ${c.otherEnd}  (${c.role})`);
      }
    }

    expect(
      violations,
      `gauge connector wiring contract violated. The pin-level interface of each gauge module is locked here so it can't silently regress. Either fix the wire, or update PIN_CONTRACTS / EXPECTED_WAYS if the change is intentional:\n  ${violations.join("\n  ")}`,
    ).toEqual([]);
  });

  // 3-way switch cluster (sw3) connector wiring contract (task #39, 2026-06-01).
  //
  // Same pattern as the gauge module contract above. Locks the pin-level
  // interface of the sw3 cluster so it can't silently regress. The cluster
  // contains 3 switches (sw-wiper / sw-instr / sw-heaterfan) + 2 cluster-
  // internal OR-junctions (instr + fan) + 4 diodes physically inside the
  // bracket. The dashboard loom can change freely, but every pin's
  // endpoint contract holds.
  it("sw3 cluster wiring contract — per-pin endpoints locked", () => {
    type PinContract = { at: string; otherEnd: string; role: string };
    const PIN_CONTRACTS: PinContract[] = [
      // ===== sw3 (10-way GT 150, 9 active pins) =====
      // pin-1: +12V in from RTMR ignition fuse + jumper to cluster rail
      { at: "sw3.pin-1", otherEnd: "rtmr-ign.f-ign-9",        role: "sw3 pin-1: +12V in from ignition fuse" },
      { at: "sw3.pin-1", otherEnd: "sw-wiper.in",             role: "sw3 pin-1: cluster +12V rail entry (housing jumper)" },

      // pin-2: Inst ON — loom to PWM, cluster direct from sw-instr.dim (F1)
      { at: "sw3.pin-2", otherEnd: "instr-pwm.on",            role: "sw3 pin-2: Inst ON → PWM" },
      { at: "sw3.pin-2", otherEnd: "sw-instr.dim",            role: "sw3 pin-2: direct from sw-instr.dim (first-detent contact, no diode)" },

      // pin-3: Fog trigger (top detent) — loom via bh2 to fog relay coil, cluster direct tap on sw-instr.fog
      { at: "sw3.pin-3", otherEnd: "rly-fog.86",              role: "sw3 pin-3: fog trigger → rly-fog.86 via bh2" },
      { at: "sw3.pin-3", otherEnd: "sw-instr.fog",            role: "sw3 pin-3: direct tap on sw-instr.fog (no diode)" },

      // pin-4: Wiper LOW — loom via bh2 to relay coil, cluster direct from switch
      { at: "sw3.pin-4", otherEnd: "rly-wlow.85",             role: "sw3 pin-4: Wiper LOW → rly-wlow.85 via bh2" },
      { at: "sw3.pin-4", otherEnd: "sw-wiper.low",            role: "sw3 pin-4: direct from sw-wiper.low" },

      // pin-5: Wiper HIGH — loom via bh2 to relay coil, cluster direct from switch
      { at: "sw3.pin-5", otherEnd: "rly-whigh.85",            role: "sw3 pin-5: Wiper HIGH → rly-whigh.85 via bh2" },
      { at: "sw3.pin-5", otherEnd: "sw-wiper.high",           role: "sw3 pin-5: direct from sw-wiper.high" },

      // pin-6: Heater fan gate — loom via bh2 to gate relay coil, cluster direct from sw-heaterfan.low (F1)
      { at: "sw3.pin-6", otherEnd: "rly-fan.85",              role: "sw3 pin-6: gate trigger → rly-fan.85 via bh2" },
      { at: "sw3.pin-6", otherEnd: "sw-heaterfan.low",        role: "sw3 pin-6: direct from sw-heaterfan.low (first-detent contact, no diode)" },

      // pin-7: Heater fan HIGH-only — loom to fc.pin-3 (dash-side), cluster direct from sw-heaterfan.high
      { at: "sw3.pin-7", otherEnd: "fc.pin-3",                role: "sw3 pin-7: HIGH-only → fan-adapter SPDT" },
      { at: "sw3.pin-7", otherEnd: "sw-heaterfan.high",       role: "sw3 pin-7: direct tap on sw-heaterfan.high (no diode)" },

      // pin-8: +12V out to sw-turn (loop-through to column-mounted switch)
      { at: "sw3.pin-8", otherEnd: "sw-turn.in",              role: "sw3 pin-8: +12V out → sw-turn.in (column-mounted)" },
      { at: "sw3.pin-8", otherEnd: "sw-heaterfan.in",         role: "sw3 pin-8: cluster +12V rail exit point" },

      // pin-9: RISCALD signal — loom to speedo (dash-only), cluster direct from sw-heaterfan.low (F1, same node as pin-6 gate)
      { at: "sw3.pin-9", otherEnd: "g-speedo-c.pin-3",        role: "sw3 pin-9: RISCALD → g-speedo-c.pin-3 (dash-only)" },
      { at: "sw3.pin-9", otherEnd: "sw-heaterfan.low",        role: "sw3 pin-9: direct from sw-heaterfan.low (second spade wire, same node as pin-6)" },

      // pin-10: Foot-pump → wiper-LOW trigger merge — loom from wa.pin-3, cluster to sw-wiper.low spade
      { at: "sw3.pin-10", otherEnd: "wa.pin-3",               role: "sw3 pin-10: foot-pump trigger in from washer-adapter module" },
      { at: "sw3.pin-10", otherEnd: "sw-wiper.low",           role: "sw3 pin-10: cluster-internal merge with sw-wiper.low spade (shares wire to rly-wlow.85 via sw3.pin-4 + bh2)" },
    ];

    // Connector ways check
    const sw3Conn = logicalBulkheads.find((lb) => lb.id === "sw3");
    const violations: string[] = [];
    if (!sw3Conn) violations.push("sw3: missing from logicalBulkheads");
    else if (sw3Conn.ways !== 10) violations.push(`sw3: declared ${sw3Conn.ways}-way, contract requires 10-way (all pins active)`);

    // Per-pin endpoint check
    for (const c of PIN_CONTRACTS) {
      const [atComp, atTerm] = c.at.split(".");
      const [otherComp, otherTerm] = c.otherEnd.split(".");
      const found = resolvedWires.some((w) =>
        (w.from.component === atComp && w.from.terminal === atTerm &&
         w.to.component === otherComp && w.to.terminal === otherTerm) ||
        (w.from.component === otherComp && w.from.terminal === otherTerm &&
         w.to.component === atComp && w.to.terminal === atTerm),
      );
      if (!found) {
        violations.push(`missing wire ${c.at} ↔ ${c.otherEnd}  (${c.role})`);
      }
    }

    expect(
      violations,
      `sw3 cluster wiring contract violated. The pin-level interface of the 3-way switch cluster is locked here. Either fix the wire, or update PIN_CONTRACTS if the change is intentional:\n  ${violations.join("\n  ")}`,
    ).toEqual([]);
  });

  // Catches the kind of bug we found during the headlight architecture refactor:
  // new wires got `via: ["bh4"]` without anyone checking BH4 had spare pin
  // capacity. The auto-chunker in connectors.ts silently created a second plug,
  // which defeated the "one plug frees the front clip" design intent. This test
  // asserts every logical bulkhead fits in ONE physical plug. If a refactor
  // adds a wire that overflows a bulkhead, this fails and forces a design
  // decision (bump connector size, or remove a wire, or split into 2 plugs
  // deliberately by raising the budget here).
  it("every logical bulkhead's wire count fits within its declared plug budget", () => {
    const violations: string[] = [];
    for (const lb of logicalBulkheads) {
      const ways = lb.ways ?? 12;
      const budget = lb.expectedPlugs ?? 1;
      const count = wires.filter((w) => w.via?.includes(lb.id)).length;
      const actualPlugs = Math.ceil(count / ways);
      if (actualPlugs > budget) {
        violations.push(`${lb.id}: ${count} wires in a ${ways}-way → ${actualPlugs} plugs, budget was ${budget}. Bump ways, raise expectedPlugs, or remove a wire.`);
      }
    }
    expect(violations, `bulkhead plug-budget overflow:\n  ${violations.join("\n  ")}`).toEqual([]);
  });
});

// ---------------------------------------------------------------------------
// FUSE-RELAY-LAYOUT.md freshness. That doc is the PRINTABLE bench reference —
// it's what you have in your hand at the car, so a stale copy is worse than no
// copy. It sat two months out of date (audit 2026-07-29): still showing the
// Littelfuse PDM after it was replaced, a deleted relay, and six fuse positions
// at the wrong rating. Its tables are now generated; this asserts they're current.
// ---------------------------------------------------------------------------
describe("FUSE-RELAY-LAYOUT.md", () => {
  it("generated tables match the model (run: npx tsx scripts/gen-fuse-relay-layout.ts)", async () => {
    const { currentDoc, expectedDoc } = await import("../../../scripts/gen-fuse-relay-layout");
    expect(
      currentDoc() === expectedDoc(),
      "FUSE-RELAY-LAYOUT.md is stale — the model changed but the doc wasn't regenerated. Run: npx tsx scripts/gen-fuse-relay-layout.ts",
    ).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// Overcurrent protection (audit 2026-07-29) — every load-carrying wire must be
// backed by a fuse it can actually blow.
//
// This replaced a circuit-name heuristic in validateModel() that could not see
// the defect it was meant to catch: `fuses.find(f => f.circuit === w.circuit)`
// returned undefined for a circuit with NO fuse row, so the check silently
// skipped it. c-turn had no fuse at all — the entire turn/hazard load path ran
// on 1 mm² wire to the front clip and the boot with nothing nearer than the
// 80 A battery MEGA, and the suite stayed green for two months.
//
// protection.ts derives the answer from TOPOLOGY instead: from each fuse's
// output, reachability stops at any other fuse, so a wire is attributed to the
// fuse(s) that physically feed it regardless of how it's labelled.
// ---------------------------------------------------------------------------
describe("overcurrent protection", () => {
  it("every load-carrying wire is protected by a fuse below its ampacity", () => {
    const findings = protectionFindings();
    expect(
      findings.map((f) =>
        f.issue === "unprotected"
          ? `${f.wire} (${f.mm2} mm², ${f.ampacity} A): NO fuse feeds it — fault current limited only by wire resistance`
          : `${f.wire} (${f.mm2} mm², ${f.ampacity} A): ${f.worst!.id} @ ${f.worst!.ratingA} A can feed it — won't open before the wire overheats`,
      ),
      "unprotected / over-fused wires. Fit a smaller fuse, build the wire heavier, or add it to PROTECTION_EXEMPT in protection.ts WITH the reasoning:",
    ).toEqual([]);
  });

  it("the turn/hazard load path is fused (regression: the 2026-07-29 audit defect)", () => {
    // Named explicitly because this path has no fuse of its own in the factory
    // architecture and is easy to re-orphan — any refactor that re-bonds the
    // flasher's cavity-30 pin to the constant stud silently removes the ONLY
    // protection on six lamps' worth of wire.
    for (const id of ["w-flasher-feed", "w-flasher-out", "w-turnL-30", "w-turnR-30", "w-turnL-87", "w-turnR-87", "w-turnL-fr",
                      "w-turnL-rr", "w-turnR-fr", "w-turnR-rr", "w-side-L", "w-side-R"]) {
      const w = resolvedWires.find((x) => x.id === id);
      expect(w, `${id} missing from the model`).toBeDefined();
      const fs = feedersFor(w!);
      expect(fs.length, `${id} has no fuse feeding it`).toBeGreaterThan(0);
      for (const f of fs) {
        expect(
          f.ratingA,
          `${id} (${w!.mm2} mm², ${w!.ampacity} A) can be fed by ${f.id} @ ${f.ratingA} A`,
        ).toBeLessThanOrEqual(w!.ampacity);
      }
    }
  });

  it("every PROTECTION_EXEMPT entry still names a real wire", () => {
    // Stops the exemption list from silently outliving the wires it excuses —
    // a stale entry would mask a genuinely new unprotected wire that reuses the id.
    const ids = new Set(wires.map((w) => w.id));
    const stale = Object.keys(PROTECTION_EXEMPT).filter((id) => !ids.has(id));
    expect(stale, `PROTECTION_EXEMPT references wires that no longer exist: ${stale.join(", ")}`).toEqual([]);
  });
});

// ---------------------------------------------------------------------------
// Parasitic drain — sweeping check that with the key OUT and no buttons
// pressed, no load has a live power input. Catches future regressions where
// a new load accidentally gets wired to the constant bus without a switch /
// relay between it and the battery.
//
// "Load" = a component that consumes current when its input is live. Switches,
// connectors, the flasher (intentionally constant-bus-powered so hazards work
// key-off), and the PWM dimmer (control device) are excluded.
// ---------------------------------------------------------------------------
describe("parasitic drain — key out, no buttons pressed", () => {
  // Loads that draw current when their power input is live AND their ground
  // is connected.
  const LOAD_KINDS = new Set([
    "lamp", "warning-light", "motor", "pump", "gauge", "coil",
    "audio", "horn", "sensor", "sender", "ecu",
  ]);
  // Component IDs to skip even though their kind would qualify. These have
  // heavy battery feeds that are permanently +12V but draw zero current
  // key-off — the boolean propagation engine can't model the physical reason
  // (internal diodes, mechanical solenoid contacts) so they need explicit
  // exclusion.
  const NOT_REALLY_LOADS = new Set([
    "alternator", "alternator-155", // internal diodes block reverse current
    "starter", "starter-155",       // solenoid contacts open without DIN-50 trigger
  ]);
  const GROUND_TERMINAL_IDS = new Set(["g", "-", "31"]);
  // Intentional key-off live load inputs — each entry needs a comment.
  const EXPECTED_QUIESCENT = new Set<string>([
    // flasher.49 is constant-bus-fed so the hazard switch can drive it key-off
    // (the LED variant has ~10 mA quiescent — accepted trade for the function).
    "flasher.49",
    // int-light.+ is permanently live; door switches gate the GROUND side
    // (door open → switch closes → light grounds → lit). Period-correct
    // switched-ground topology — no drain with doors closed.
    "int-light.+",
  ]);

  it("no load (lamp/motor/gauge/etc.) has a live input in the all-off state", () => {
    const r = simulate({ ignition: "off", switches: {} });
    const violations: string[] = [];
    for (const node of allNodes) {
      if (!LOAD_KINDS.has(node.kind)) continue;
      if (NOT_REALLY_LOADS.has(node.id)) continue;
      if (node.future) continue; // future loads aren't installed yet — propagation can still mark them live but they don't physically draw
      for (const t of node.terminals) {
        if (GROUND_TERMINAL_IDS.has(t.id)) continue;
        const key = `${node.id}.${t.id}`;
        if (r.live.has(key) && !EXPECTED_QUIESCENT.has(key)) {
          violations.push(`${key}  (${node.name})`);
        }
      }
    }
    expect(violations, `loads with live inputs key-off — possible parasitic drain:\n  ${violations.join("\n  ")}`).toEqual([]);
  });

  it("the documented quiescent drain points ARE live (regression: don't accidentally cut the flasher feed)", () => {
    const r = simulate({ ignition: "off", switches: {} });
    for (const ep of EXPECTED_QUIESCENT) {
      expect(r.live.has(ep), `expected ${ep} to be live key-off (intentional quiescent draw — remove from EXPECTED_QUIESCENT if no longer wanted)`).toBe(true);
    }
  });
});

// ---------------------------------------------------------------------------
// Module coverage — every component belongs to exactly one detachable module.
// This is the forcing function behind the build-sheet revision rule: add a new
// component without assigning it to a module and this fails, reminding you to
// write/revise that module's build sheet (see modules.ts).
// ---------------------------------------------------------------------------
describe("detachable-module coverage", () => {
  it("assigns every model node to exactly one module", () => {
    const unassigned = allNodes.filter((n) => !moduleOf(n.id)).map((n) => n.id);
    expect(unassigned, `unassigned to any module: ${unassigned.join(", ")}`).toEqual([]);

    // No node assigned to two modules.
    const seen = new Map<string, string[]>();
    for (const m of harnessModules) for (const id of m.componentIds) {
      seen.set(id, [...(seen.get(id) ?? []), m.id]);
    }
    const dupes = [...seen.entries()].filter(([, mods]) => mods.length > 1);
    expect(dupes, `assigned to multiple modules: ${dupes.map(([id, mods]) => `${id}→${mods.join("+")}`).join(", ")}`).toEqual([]);
  });

  it("lists only real component ids in each module", () => {
    const real = new Set(allNodes.map((n) => n.id));
    const bogus = harnessModules.flatMap((m) => m.componentIds.filter((id) => !real.has(id)).map((id) => `${m.id}:${id}`));
    expect(bogus, `module references unknown component: ${bogus.join(", ")}`).toEqual([]);
  });
});

// ---------------------------------------------------------------------------
// Flasher-in-cavity refinement (2026-05-28) — structural tests beyond what
// the scenario expectations can express. These catch regressions that wouldn't
// show up in the live/dead boolean simulation (e.g. the wrong fuse being
// load-bearing, the ground wire being dropped, the cavity count getting out
// of sync). Each test names the failure mode it protects against.
// ---------------------------------------------------------------------------
describe("flasher cavity refinement (rtmr-const cavity 5, Bussmann NO-762-LED)", () => {
  it("the flasher feed comes from a FUSE, and there is exactly one of them", () => {
    // Failure mode this guards (the 2026-07-29 audit defect): the flasher's
    // cavity-30 pin modeled as an internal bond to the constant stud, which
    // left the whole turn/hazard LOAD path — both turn-relay commons, four
    // indicators, two side repeaters, on 1 mm² wire out to the front clip and
    // the boot — with no protection nearer than the 80 A battery MEGA. It was
    // the only load circuit in the car without a blade fuse.
    //
    // Also guards the opposite error: restoring a second feed alongside the
    // fused one, which would bypass f-con-2 and put us straight back.
    const feeds = wires.filter((w) => w.to.component === "flasher" && w.to.terminal === "49");
    expect(feeds.map((w) => w.id), "the flasher must have exactly ONE feed wire").toEqual(["w-flasher-feed"]);
    expect(feeds[0].from.component).toBe("rtmr-const");
    expect(feeds[0].from.terminal, "the feed must come off a FUSE position, not the raw BUS stud").toBe("f-con-2");
    const f = fuses.find((x) => x.id === "f-con-2")!;
    expect(f.ratingA, "f-con-2 must be fitted").toBeGreaterThan(0);
    expect(f.ratingA, "f-con-2 must stay under the 12 A ampacity of the 1 mm² turn wires it protects").toBeLessThanOrEqual(12);
    // And no lingering static edge bonding flasher.49 to the constant stud.
    const r = simulate({ ignition: "off", switches: {}, blownFuse: "f-con-2" });
    expect(r.live.has("flasher.49"), "with f-con-2 blown the flasher must go dead — if it stays live, an unfused feed path still exists").toBe(false);
  });

  it("w-flasher-gnd is present (cavity 85 → gnd-eng)", () => {
    // Failure mode: the case-ground assumption silently persists after the
    // move into the cavity, leaving the flasher with no ground.
    const gnd = wires.find((w) => w.id === "w-flasher-gnd");
    expect(gnd, "w-flasher-gnd missing — the cavity has no chassis bond, the flasher needs an explicit ground wire").toBeDefined();
    expect(gnd!.from.component).toBe("flasher");
    expect(gnd!.from.terminal).toBe("31");
    expect(gnd!.to.component).toBe("gnd-eng");
  });

  it("flasher.31 reaches ground in the simulator", () => {
    // Behavioural confirmation that the new ground wire actually closes the
    // circuit. If w-flasher-gnd were misrouted (wrong endpoint), the
    // structural test above would still pass but the simulator's ground set
    // would not include flasher.31.
    const r = simulate({ ignition: "off", switches: {} });
    expect(r.ground.has("flasher.31"), "flasher.31 must be in the ground set — confirms w-flasher-gnd routes to a real ground node").toBe(true);
  });

  it("horn load is on f-front-6 (front RTMR) after the horn moved in 2026-07-29; f-con-2 + f-con-8 reused", () => {
    // The horn relay moved INTO the non-bussed front RTMR 2026-07-29 (was an
    // external base after M3). Its load is now f-front-6 (downstream-of-relay,
    // c-horn — same pattern as the beams); the old rtmr-const horn fuses
    // (f-con-2 load, f-con-8 coil feed) reverted to spare.
    const front6 = fuses.find((x) => x.id === "f-front-6")!;
    expect(front6.circuit, "f-front-6 is the horn load (c-horn)").toBe("c-horn");
    expect(front6.ratingA, "f-front-6 is active (horn load)").toBeGreaterThan(0);
    const con2 = fuses.find((x) => x.id === "f-con-2")!;
    const con8 = fuses.find((x) => x.id === "f-con-8")!;
    // f-con-2 was freed by the horn move, then REUSED 2026-07-29 (audit) as the
    // turn/hazard flasher feed — the fuse that path never had. What matters
    // here is that it's no longer the HORN's fuse.
    expect(con2.circuit, "f-con-2 is no longer the horn load (it's the flasher feed now)").toBe("c-turn");
    // f-con-8 was freed by the horn move, then REUSED 2026-11-30 (audit) as the
    // starter relay common fuse, replacing the unfused battery-direct w-starter-30.
    expect(con8.circuit, "f-con-8 is the starter relay common now").toBe("c-starting");
  });

  it("rtmr-const has exactly 4 in-cavity relays + the flasher = all 5 cavities filled", () => {
    // 4 relays (turnL, turnR, starter, brake — brake added 2026-11-30) + flasher in cavity 5 = 5 filled, 0 free.
    // rly-horn was moved OUT of rtmr-const (M3, 2026-07-27) and — 2026-07-29 —
    // homed in the NON-bussed front RTMR: the one-wire GROUND-TYPE button needs
    // low-side coil switching, impossible in a bussed RTMR (pin 86 = ground bus)
    // but fine in the non-bussed front block. Either way this cavity is freed.
    // Failure mode still guarded: the washer-future relay creeping back in.
    const constMounted = relays.filter((r) => r.mountedIn === "rtmr-const");
    expect(constMounted.length, `rtmr-const should have exactly 4 relay assignments (+ 1 flasher cavity, 0 free), got ${constMounted.length}: ${constMounted.map((r) => r.id).join(", ")}`).toBe(4);
    const ways = fuseBlocks.find((b) => b.id === "rtmr-const")!.relayWays;
    expect(ways).toBe(5); // 4 relays + 1 flasher cavity, block full
    // washer-future MUST be evicted to external mount.
    const washer = relays.find((r) => r.id === "rly-washer")!;
    expect(washer.mountedIn, "rly-washer must be external (flasher took its cavity)").not.toBe("rtmr-const");
    // rly-horn is now in the NON-bussed front RTMR (low-side, ground-type button, M3).
    const horn = relays.find((r) => r.id === "rly-horn")!;
    expect(horn.mountedIn, "rly-horn must be in rtmr-front (non-bussed, low-side ground-type button, M3)").toBe("rtmr-front");
  });

  it("turn-relay 30 (common) reaches BUS ONLY via the flasher pass-through", () => {
    // Failure mode: somewhere in the model a sneak path lets the turn-relay
    // commons get constant +12 V without going through the flasher (e.g.
    // someone wires f-con-8 to turn-relay 30 directly). That would make the
    // indicators light SOLID instead of flashing — a real-world bug we'd
    // miss in the boolean simulator without this assertion.
    //
    // We test this by reading the wires file. Since #22 (2026-12-01) the
    // flasher output goes to the splice jct-turn-com, which feeds each relay
    // common with one wire. So: every wire touching rly-turnL.30 / rly-turnR.30
    // comes from that splice, and the splice touches ONLY flasher.49a and the
    // two commons.
    const touches = (c: string, t: string) =>
      wires.filter((w) => !w.future && ((w.from.component === c && w.from.terminal === t) || (w.to.component === c && w.to.terminal === t)))
        .map((w) => `${w.from.component}.${w.from.terminal}→${w.to.component}.${w.to.terminal}`);
    expect(touches("rly-turnL", "30")).toEqual(["jct-turn-com.out-L→rly-turnL.30"]);
    expect(touches("rly-turnR", "30")).toEqual(["jct-turn-com.out-R→rly-turnR.30"]);
    const splice = wires.filter((w) => !w.future && (w.from.component === "jct-turn-com" || w.to.component === "jct-turn-com"))
      .map((w) => `${w.from.component}.${w.from.terminal}→${w.to.component}.${w.to.terminal}`).sort();
    expect(splice, "jct-turn-com must touch only the flasher output and the two relay commons").toEqual(
      ["flasher.49a→jct-turn-com.in", "jct-turn-com.out-L→rly-turnL.30", "jct-turn-com.out-R→rly-turnR.30"],
    );
  });
});

// ---------------------------------------------------------------------------
// User stories — intended electrical behaviour.
// ---------------------------------------------------------------------------
describe("user stories (power propagation)", () => {
  for (const s of scenarios) {
    it(`${s.id} — ${s.story}`, () => {
      const r = simulate(s.state);

      for (const [c, t] of s.expect.live ?? []) {
        expect(r.live.has(`${c}.${t}`), `expected LIVE: ${c}.${t}`).toBe(true);
      }
      for (const [c, t] of s.expect.dead ?? []) {
        expect(r.live.has(`${c}.${t}`), `expected DEAD: ${c}.${t}`).toBe(false);
      }
      for (const id of s.expect.relaysOn ?? []) {
        expect(r.energizedRelays.has(id), `expected relay ON: ${id}`).toBe(true);
      }
      for (const id of s.expect.relaysOff ?? []) {
        expect(r.energizedRelays.has(id), `expected relay OFF: ${id}`).toBe(false);
      }
      for (const [c, t] of s.expect.grounded ?? []) {
        expect(r.ground.has(`${c}.${t}`), `expected GROUNDED: ${c}.${t}`).toBe(true);
      }
      for (const [c, t] of s.expect.floating ?? []) {
        expect(r.ground.has(`${c}.${t}`), `expected FLOATING: ${c}.${t}`).toBe(false);
      }
    });
  }
});

// =============================================================================
// Current-draw audit (task #41, 2026-06-01)
//
// Flags two failure modes the wire-level model otherwise can't catch:
//   (a) switches asked to carry more current than their contact rating
//       — typically means a relay is missing and the switch will overheat or
//         arc-pit its contacts
//   (b) relays switching tiny loads (<0.3 A) — usually overkill; the switch
//       driving the coil could carry that load directly without a relay
//
// Data is approximate ("within 2× is fine"). Components without a loadA
// entry are treated as 0 A (not flagged) — populate as needed when audit
// coverage matters for a specific area.
//
// KNOWN LIMITATION: PDM-mounted relays (rly-high, rly-low) and circuits
// downstream of the PDM aren't traced — the audit stops at distribution
// boundaries because the PDM's internal relay-to-fuse routing isn't
// modelled as wires. Headlight relays read 0 A computed load but obviously
// switch ~10 A in reality. Acceptable: those relays' need-for-existence
// is uncontroversial (headlights are well over any switch rating).
// =============================================================================
describe("current-draw audit", () => {
  // Load + contact-rating figures come from the MODEL (components.ts
  // `loadA` / `contactRatingA`), not a table in this file.
  //
  // They used to live here as two hardcoded records, and they rotted: by the
  // 2026-07-29 audit the table had SEVEN dead keys (plate-l, reverse-l/r,
  // brake-l/r, heater-fan-motor, fan-motor — all renamed or merged away) and
  // was silently scoring SEVEN real loads at 0 A, including both front fog
  // lamps and the heater blower. A lookup table keyed by id in a test file
  // can't be kept honest; the model can, because the coverage test below
  // fails the moment a load-kind component appears without a `loadA`.
  //
  // `future` components are excluded from the SUM: they aren't fitted, so they
  // draw nothing today, and counting them double-bills mutually-exclusive
  // engine variants (rly-starter drives em1.pin-9, which reaches BOTH `starter`
  // and the future `starter-155` — summing them reads 30 A for a solenoid that
  // is really 15 A whichever engine is in). Same treatment the parasitic-drain
  // test already gives future loads.
  const COMPONENT_LOAD_A: Record<string, number> = Object.fromEntries(
    allNodes.filter((n) => n.loadA != null && !n.future).map((n) => [n.id, n.loadA!]),
  );
  const SWITCH_CONTACT_RATING_A: Record<string, number> = Object.fromEntries(
    switchComponents.filter((s) => s.contactRatingA != null).map((s) => [s.id, s.contactRatingA!]),
  );

  // Kinds that consume current when energised — these MUST carry a loadA.
  const LOAD_BEARING_KINDS = new Set([
    "lamp", "warning-light", "motor", "pump", "gauge", "coil",
    "audio", "horn", "socket", "resistor", "sender", "sensor", "flasher",
  ]);

  it("every load-bearing component declares a loadA (new loads can't score 0 A silently)", () => {
    const missing = allNodes
      .filter((n) => LOAD_BEARING_KINDS.has(n.kind) && n.loadA == null)
      .map((n) => `${n.id} (${n.kind}) — ${n.name}`);
    expect(
      missing,
      `components that draw current but declare no loadA. The current-draw audit treats them as 0 A, which is how both fog lamps and the heater blower went unaudited until 2026-07-29. Add loadA to components.ts:\n  ${missing.join("\n  ")}`,
    ).toEqual([]);
  });

  it("every switch declares a contactRatingA (no silent 5 A default)", () => {
    const missing = switchComponents.filter((s) => s.contactRatingA == null).map((s) => s.id);
    expect(
      missing,
      `switches with no contactRatingA — the overload audit would fall back to a 5 A guess: ${missing.join(", ")}`,
    ).toEqual([]);
  });

  // Walk reachable Component loads from a given starting endpoint, summing
  // loadA. Stops at:
  //   - relay coil pins (85/86) — past the coil is the OTHER side of a relay,
  //     that load is on the relay's contacts, not on this path
  //   - upstream sources (fuse-blocks, distribution, battery) — those are
  //     suppliers, not loads
  //   - ground hubs — return path, not loads
  // `forbiddenStart` lets the caller block specific endpoints (e.g. when
  // starting at switch.out, pass switch.in to avoid walking back through
  // the source switch into the supply side). The starting endpoint itself
  // is not counted as a load.
  function reachableLoadFrom(
    startComp: string,
    startTerm: string,
    opts: { forbiddenStart?: string[]; walkThroughRelays?: boolean } = {},
  ): { loadA: number; reached: Set<string> } {
    const walkThroughRelays = opts.walkThroughRelays ?? true;
    const startKey = `${startComp}.${startTerm}`;
    const seen = new Set<string>([startKey, ...(opts.forbiddenStart ?? [])]);
    const reached = new Set<string>();
    const queue: string[] = [startKey];
    let loadA = 0;

    const kindOf = new Map(allNodes.map((n) => [n.id, n.kind]));
    const STOP_AT_KINDS = new Set(["fuse-block", "distribution", "battery", "ground"]);

    // Build an adjacency from wires (bidirectional) + intra-switch closed
    // contacts. For the audit we treat ALL switch positions as POSSIBLY
    // closed (worst-case bound): per terminal, walk through any other
    // terminal it could close to.
    const switchCloses = new Map<string, string[]>();
    for (const sw of switchComponents) {
      for (const pos of sw.positions) {
        for (const [a, b] of pos.closes) {
          const ka = `${sw.id}.${a}`, kb = `${sw.id}.${b}`;
          if (!switchCloses.has(ka)) switchCloses.set(ka, []);
          if (!switchCloses.has(kb)) switchCloses.set(kb, []);
          switchCloses.get(ka)!.push(kb);
          switchCloses.get(kb)!.push(ka);
        }
      }
    }

    // Relay closed-contact passthrough (common .30 → .87 when closed).
    // We treat relays as closed when computing relay-output load, but
    // STOP at relay coil pins to avoid traversing into the trigger side.
    const relayPass = new Map<string, string[]>();
    for (const r of relays) {
      if (r.type === "SPST") {
        const a = `${r.id}.30`, b = `${r.id}.87`;
        relayPass.set(a, [b]);
        relayPass.set(b, [a]);
      } else {
        const a = `${r.id}.30`, b = `${r.id}.87`, c = `${r.id}.87a`;
        relayPass.set(a, [b, c]);
        relayPass.set(b, [a]);
        relayPass.set(c, [a]);
      }
    }

    while (queue.length) {
      const cur = queue.shift()!;
      const [comp, term] = cur.split(".");
      const kind = kindOf.get(comp);

      // Count load contribution if this component is a known load
      if (COMPONENT_LOAD_A[comp] != null && !reached.has(comp)) {
        reached.add(comp);
        loadA += COMPONENT_LOAD_A[comp];
      }

      // Stop at upstream sources + ground hubs (they're suppliers / return
      // paths, not loads to attribute to this contact)
      if (kind && STOP_AT_KINDS.has(kind)) continue;

      // Stop at relay coil pins (don't cross the coil boundary)
      const isRelay = relays.some((r) => r.id === comp);
      if (isRelay && (term === "85" || term === "86")) continue;

      // Wires connecting this endpoint (bidirectional)
      for (const w of resolvedWires) {
        const a = `${w.from.component}.${w.from.terminal}`;
        const b = `${w.to.component}.${w.to.terminal}`;
        if (a === cur && !seen.has(b)) { seen.add(b); queue.push(b); }
        if (b === cur && !seen.has(a)) { seen.add(a); queue.push(a); }
      }
      // Switch contact pass-through
      for (const next of switchCloses.get(cur) ?? []) {
        if (!seen.has(next)) { seen.add(next); queue.push(next); }
      }
      // Relay closed-contact pass-through (only if asked — e.g. when
      // computing the load a relay output drives, we want to walk through
      // .30 ↔ .87. When computing what current passes a switch contact,
      // we don't, since the relay isolates its load from the trigger.)
      if (walkThroughRelays) {
        for (const next of relayPass.get(cur) ?? []) {
          if (!seen.has(next)) { seen.add(next); queue.push(next); }
        }
      }
    }
    return { loadA, reached };
  }

  it("switch contact loads stay within their contact rating", () => {
    type Violation = { sw: string; pos: string; pair: string; loadA: number; ratingA: number };
    const violations: Violation[] = [];

    for (const sw of switchComponents) {
      const ratingA = SWITCH_CONTACT_RATING_A[sw.id] ?? 5;
      for (const pos of sw.positions) {
        for (const [from, to] of pos.closes) {
          // For each contact pair, compute the load reachable from the
          // OUTPUT side. Don't walk back through the supply side (the
          // OTHER terminal of the closed pair). Don't traverse relay
          // closed contacts — past a relay, the load is on the relay's
          // own contacts, not on this switch's contact.
          const { loadA } = reachableLoadFrom(sw.id, to, {
            forbiddenStart: [`${sw.id}.${from}`],
            walkThroughRelays: false,
          });
          if (loadA > ratingA) {
            violations.push({ sw: sw.id, pos: pos.name, pair: `${from}↔${to}`, loadA, ratingA });
          }
        }
      }
    }

    expect(
      violations,
      `switch contact overload — these switches would carry more current than their rating allows; add a relay between the switch contact and the load:\n  ${violations.map(v => `${v.sw} (${v.pos}, ${v.pair}): ${v.loadA.toFixed(1)} A through ${v.ratingA} A contact`).join("\n  ")}`,
    ).toEqual([]);
  });

  it("relay sizing — flag overkill (load <0.3 A) + under-spec (load >20 A)", () => {
    const overkill: Array<{ rly: string; loadA: number }> = [];
    const underspec: Array<{ rly: string; loadA: number }> = [];

    for (const r of relays) {
      // Walk from the relay's .87 output; don't go back through .30 (the
      // supply pin), don't walk through other relays' closed contacts
      // either (each relay should attribute only its own switched load).
      const { loadA } = reachableLoadFrom(r.id, "87", {
        forbiddenStart: [`${r.id}.30`, `${r.id}.87a`],
        walkThroughRelays: false,
      });
      if (loadA > 0 && loadA < 0.3) overkill.push({ rly: r.id, loadA });
      if (loadA > 20) underspec.push({ rly: r.id, loadA });
    }

    // Allowed exceptions — relays intentionally over-spec'd for a reason
    // (e.g., future load larger than today's; spike currents not captured
    // by COMPONENT_LOAD_A; future-marked items).
    const OVERKILL_ALLOWED = new Set<string>([
      // Add entries here with a comment explaining why the small-load
      // relay is appropriate (period-correctness, future load, inrush, ...).
    ]);
    const filtered = overkill.filter((v) => !OVERKILL_ALLOWED.has(v.rly));

    expect(
      filtered,
      `relay sizing — overkill candidates (switching <0.3 A, the triggering switch could likely carry this load directly):\n  ${filtered.map(v => `${v.rly}: switches ${v.loadA.toFixed(2)} A`).join("\n  ")}`,
    ).toEqual([]);
    expect(
      underspec,
      `relay sizing — under-spec'd (switching >20 A, may need a heavier relay or two relays in parallel):\n  ${underspec.map(v => `${v.rly}: switches ${v.loadA.toFixed(1)} A`).join("\n  ")}`,
    ).toEqual([]);
  });
});

// ---------------------------------------------------------------------------
// Scenario hygiene (audit 2026-11-30). The simulator falls back silently on an
// unknown switch position, and `dead`/`floating` pass trivially on a terminal
// that does not exist — so a typo turns a real assertion into a vacuous one.
// Every name a scenario uses must resolve to something in the model.
// ---------------------------------------------------------------------------
describe("scenario names resolve to the model", () => {
  const terminalSet = new Set(allNodes.flatMap((n) => n.terminals.map((t) => `${n.id}.${t.id}`)));
  const relayIds = new Set(relays.map((r) => r.id));
  const fuseIds = new Set(fuses.map((f) => f.id));
  const wireIds = new Set(wires.map((w) => w.id));
  const switchById = new Map(switchComponents.map((s) => [s.id, s]));

  for (const s of scenarios) {
    it(s.id, () => {
      const problems: string[] = [];
      for (const [sw, pos] of Object.entries(s.state.switches)) {
        const c = switchById.get(sw);
        if (!c) problems.push(`unknown switch ${sw}`);
        else if (!c.positions?.some((p) => p.name === pos)) problems.push(`unknown position ${sw}=${pos}`);
      }
      const e = s.expect;
      for (const [c, t] of [...(e.live ?? []), ...(e.dead ?? []), ...(e.grounded ?? []), ...(e.floating ?? [])]) {
        if (!terminalSet.has(`${c}.${t}`)) problems.push(`unknown terminal ${c}.${t}`);
      }
      for (const r of [...(e.relaysOn ?? []), ...(e.relaysOff ?? [])]) {
        if (!relayIds.has(r)) problems.push(`unknown relay ${r}`);
      }
      if (s.state.blownFuse && !fuseIds.has(s.state.blownFuse)) problems.push(`unknown fuse ${s.state.blownFuse}`);
      if (s.state.brokenWire && !wireIds.has(s.state.brokenWire)) problems.push(`unknown wire ${s.state.brokenWire}`);
      expect(problems).toEqual([]);
    });
  }
});

// ---------------------------------------------------------------------------
// Ground + short checks (audit 2026-11-30). The simulator's `live` set only
// says the + side of a load has 12 V. A lamp lights only if its RETURN side
// also reaches battery −, and a node that is both live and grounded is a dead
// short. Before these tests, a tail circuit shorted to ground and a headlamp
// with no ground wire both stayed green.
// ---------------------------------------------------------------------------
/** Load return terminals that rely on the lamp housing / bracket / dash bezel
 *  touching body metal instead of a ground wire. Every entry is a deliberate
 *  design choice (see PHYSICAL-TODO "housing grounds"): a painted or corroded
 *  mount means the load fails, or back-feeds through a neighbour's filament.
 *  Adding to this list should be a decision, not a way to silence the test. */
const BODY_GROUNDED = new Set([
  // Front park/turn/fog got ground wires 2026-11-30 — keep them OFF this list.
  "turn-rl.g", "turn-rr.g", "reverse.g", "horn-lo.g", "wl-main.g", "wl-heater-fan.g",
]);
const LOAD_KINDS = new Set(["lamp", "horn", "motor", "pump", "gauge", "socket", "audio", "resistor"]);
const RETURN_TERMINALS = ["g", "31", "-", "gnd"];

describe("ground and short checks", () => {
  const byId = new Map(allNodes.map((n) => [n.id, n]));

  for (const s of scenarios) {
    it(`${s.id} — no node is both live and grounded (dead short)`, () => {
      const r = simulate(s.state);
      const shorts = [...r.live].filter((n) => r.ground.has(n));
      expect(shorts, `short circuit at: ${shorts.join(", ")}`).toEqual([]);
    });

    // A scenario that also lists the load's return as `floating` is asserting
    // "feed present, load dead" on purpose (ground-fault stories) — skip it.
    const expectedFloating = new Set((s.expect.floating ?? []).map(([c]) => c));
    const liveLoads = (s.expect.live ?? []).filter(([c]) => {
      const n = byId.get(c);
      return n && !expectedFloating.has(c) && LOAD_KINDS.has(n.kind) && n.terminals.some((t) => RETURN_TERMINALS.includes(t.id));
    });
    if (!liveLoads.length) continue;
    it(`${s.id} — every load asserted live also has a return path`, () => {
      const r = simulate(s.state);
      const noReturn: string[] = [];
      for (const [c] of liveLoads) {
        const ret = byId.get(c)!.terminals.find((t) => RETURN_TERMINALS.includes(t.id))!.id;
        const key = `${c}.${ret}`;
        if (!r.ground.has(key) && !BODY_GROUNDED.has(key)) noReturn.push(key);
      }
      expect(noReturn, `live but no ground — the load would NOT work: ${noReturn.join(", ")}`).toEqual([]);
    });
  }
});

// -----------------------------------------------------------------------------
// Mutation survivors (audit 2026-11-30). Each block below exists because a
// deliberate wrong-wiring mutation kept every other test green.
// -----------------------------------------------------------------------------

describe("engine signals land on the right instrument (EM1 pin map)", () => {
  // The simulator cannot see a crossed sender: a sender is a resistance, not a
  // source, and its case ground is not modelled. So check the copper instead:
  // following wires only (no switch or relay contacts), each engine-side
  // signal must reach its own dash end, and no other engine signal.
  // Catches M17 (oil gauge ↔ oil lamp), M26 (D+ ↔ oil lamp), M73 (temp ↔ oil).
  const PAIRS: Record<"nord" | "155", Array<[string, string]>> = {
    nord: [
      ["snd-temp.s", "g-temp.s"],
      ["snd-oil.s", "g-oil.s"],
      ["sw-oillight.s", "wl-oil.s"],
      ["alternator.D+", "wl-charge.d"],
      ["starter.50", "rly-starter.87"],
      ["coil.15", "rtmr-ign.f-ign-1"],
    ],
    "155": [
      ["snd-temp-155.s", "g-temp.s"],
      ["snd-oil-155.s", "g-oil.s"],
      ["sw-oillight-155.s", "wl-oil.s"],
      ["alternator-155.D+", "wl-charge.d"],
      ["starter-155.50", "rly-starter.87"],
      ["k6plus-ecu.+12V", "rtmr-ign.f-ign-1"],
    ],
  };

  for (const engine of ["nord", "155"] as const) {
    const parent = new Map<string, string>();
    const find = (x: string): string => {
      let r = x;
      while (parent.has(r) && parent.get(r) !== r) r = parent.get(r)!;
      return r;
    };
    for (const e of wireEdges(engine)) {
      if (!parent.has(e.a)) parent.set(e.a, e.a);
      if (!parent.has(e.b)) parent.set(e.b, e.b);
      parent.set(find(e.a), find(e.b));
    }

    for (const [eng, dash] of PAIRS[engine]) {
      it(`${engine}: ${eng} reaches ${dash} by wire`, () => {
        expect(parent.has(eng), `${eng} has no wire`).toBe(true);
        expect(find(eng)).toBe(find(dash));
      });
    }

    it(`${engine}: no two engine signals share a net`, () => {
      const nets = PAIRS[engine].map(([eng]) => find(eng));
      expect(new Set(nets).size).toBe(nets.length);
    });
  }
});

// Door switches (M45): covered by the scenarios door-open-courtesy-light-on and
// doors-closed-courtesy-light-off since the body became a ground node (S7).

describe("hazard outputs are diode-isolated from the turn stalk", () => {
  // The modelled hazard switch links nothing at Off, so removing these diodes
  // (M4) changes no simulated outcome. They are there for the REAL switch: many
  // period hazard switches pass the stalk through at Off, and without the
  // diodes stalk-Left would then also flash Right. PHYSICAL-TODO: check the
  // switch L–R isolation at Off. Until that is measured, the diodes stay.
  for (const [wire, diode] of [["w-haz-L-trg", "d-haz-L"], ["w-haz-R-trg", "d-haz-R"]]) {
    it(`${wire} carries inline ${diode}, anode at the hazard switch`, () => {
      const w = wires.find((x) => x.id === wire)!;
      expect(w.diodes ?? []).toContain(diode);
      expect(w.from.component).toBe("sw-hazard");
      const edge = wireEdges("nord").find((e) => e.a === `${w.from.component}.${w.from.terminal}` && e.b === `${w.to.component}.${w.to.terminal}`);
      expect(edge?.directed).toBe(true);
    });
  }
});

describe("wire labels are unique", () => {
  // A label is what gets printed on the heat-shrink. Two wires with one label
  // means a builder cannot tell them apart at the bench (audit 2026-11-30:
  // HORN.GND and FAN.GND were each on two different wires).
  it("no two wires share a label", () => {
    const seen = new Map<string, string>();
    const dupes: string[] = [];
    for (const w of wires) {
      if (!w.label || w.label === "(internal)") continue;
      const prev = seen.get(w.label);
      if (prev) dupes.push(`${w.label}: ${prev} + ${w.id}`);
      else seen.set(w.label, w.id);
    }
    expect(dupes).toEqual([]);
  });
});

describe("RTMR blocks: one wire per sealed cavity", () => {
  // An MP-280 sealed cavity takes ONE terminal with ONE wire. If two wires land
  // on the same relay pin or fuse blade, the build needs a splice outside the
  // block — the "this needs two slots" surprise (audit 2026-11-30, R1–R5).
  // Extended to the two bussed blocks 2026-12-01 (#22); their bus STUDS take
  // rings and are excluded.
  it("no cavity in any RTMR block has two wires", () => {
    const blocks = fuseBlocks.map((b) => b.id);
    const hosts = new Set([...blocks, ...relays.filter((r) => r.mountedIn && blocks.includes(r.mountedIn)).map((r) => r.id)]);
    const count = new Map<string, string[]>();
    for (const w of wires)
      for (const e of [w.from, w.to])
        if (hosts.has(e.component) && !["BUS", "RELAY-BUS"].includes(e.terminal) && !w.future) {
          const k = `${e.component}.${e.terminal}`;
          count.set(k, [...(count.get(k) ?? []), w.id]);
        }
    const doubled = [...count].filter(([, ws]) => ws.length > 1).map(([k, ws]) => `${k}: ${ws.join(" + ")}`);
    expect(doubled).toEqual([]);
  });
});

describe("measure checklist", () => {
  it("MEASURE-CHECKLIST.md matches the model (run: npx tsx scripts/gen-measure-checklist.ts)", async () => {
    const { expectedChecklist } = await import("../../../scripts/gen-measure-checklist");
    const { readFileSync } = await import("node:fs");
    const { join } = await import("node:path");
    const have = readFileSync(join(__dirname, "../../../MEASURE-CHECKLIST.md"), "utf8");
    expect(have === expectedChecklist(), "MEASURE-CHECKLIST.md is stale — run: npx tsx scripts/gen-measure-checklist.ts").toBe(true);
  });

  it("every active wire has a position for each end", async () => {
    const { unplacedWires } = await import("./runs");
    expect(unplacedWires).toEqual([]);
  });

  it("every measurement key names a real run", async () => {
    const { runByKey } = await import("./runs");
    const { measurements } = await import("./measurements");
    expect(Object.keys(measurements).filter((k) => !runByKey.has(k))).toEqual([]);
  });
});

describe("terminations: every wire end counted once, right family, right barrel", () => {
  // alfa-harness#4: the old tally called every non-block end a "spade", put the
  // GT 150 BH2 crossings under GT 280, and never split spades by wire gauge.
  it("totals = 2 ends per active wire + 2 terminals per bulkhead crossing, with each junction's ends in ONE splice", async () => {
    const { terminationsNeeded, classifyEnd, isBuiltWire } = await import("./terminations");
    // RTMR busbar links ("(internal)") are not wires: no terminals (#28).
    const active = wires.filter(isBuiltWire);
    const allEnds = active.reduce((n, w) => n + 2 + 2 * (w.via?.length ?? 0), 0);
    // Wire ends that land in a splice, grouped per junction: N ends make 1 splice.
    const spliceEnds = new Map<string, number>();
    for (const w of active)
      for (const e of [w.from, w.to])
        if (classifyEnd(e.component, e.terminal) === "splice") spliceEnds.set(e.component, (spliceEnds.get(e.component) ?? 0) + 1);
    const collapsed = [...spliceEnds.values()].reduce((n, k) => n + (k >= 2 ? k - 1 : k), 0);
    expect(terminationsNeeded().reduce((n, l) => n + l.count, 0)).toBe(allEnds - collapsed);
  });

  it("BH2 crossings count as GT 150, not GT 280", async () => {
    const { terminationsNeeded } = await import("./terminations");
    const bh2 = wires.filter((w) => !w.future && w.via?.includes("bh2")).length;
    const gt150Crossed = terminationsNeeded().filter((l) => l.kind === "gt150" && l.gender === "male").reduce((n, l) => n + l.count, 0);
    expect(bh2).toBeGreaterThan(0);
    expect(gt150Crossed).toBeGreaterThanOrEqual(bh2);
  });

  it("no spade on a 1.5 / 2.5 mm² wire is matched to the owned 22-18 AWG receptacle", async () => {
    const { orderLines } = await import("./terminations");
    const bad = orderLines().filter((o) => (o.mfgPn === "170187-2" || o.mfgPn === "1217084-1") && /1\.5 mm²|2\.5 mm²/.test(o.band));
    expect(bad).toEqual([]);
  });

  it("one butt splice per junction, not one per wire end (#22)", async () => {
    const { terminationsNeeded, classifyEnd } = await import("./terminations");
    const { components } = await import("./components");
    // jct-front-pwr is a junction with STUDS (ring terminals), not a splice.
    const used = components.filter((c) => c.kind === "junction" && classifyEnd(c.id, c.terminals[0].id) === "splice" && resolvedWires.some((w) => !w.future && (w.from.component === c.id || w.to.component === c.id)));
    const splices = terminationsNeeded().filter((l) => l.kind === "splice").reduce((n, l) => n + l.count, 0);
    expect(used.length).toBeGreaterThanOrEqual(9);
    expect(splices).toBe(used.length);
  });

  it("every 6.3 mm spade and piggyback line has a part (thin piggyback 62274-1, 2.5 mm² 170224-2)", async () => {
    const { orderLines } = await import("./terminations");
    const fastons = orderLines().filter((o) => /6\.3 mm/.test(o.what));
    expect(fastons.length).toBeGreaterThan(0);
    expect(fastons.filter((o) => !o.mfgPn).map((o) => `${o.what} ${o.band}`)).toEqual([]);
  });

  it("every band and Mouser search names a real AWG size (no mm² value read as AWG)", async () => {
    const { orderLines, awgBand } = await import("./terminations");
    for (const mm2 of [0.5, 0.75, 1.5, 2.5, 6, 10, 16, 25, 35]) expect(awgBand(mm2)).toMatch(/^\d+(-\d+)? AWG \(/);
    const bad = orderLines().filter((o) => o.search && /AWG/.test(o.search) && !/^\d+(-\d+)? AWG \(/.test(o.band));
    expect(bad.map((o) => `${o.band} → ${o.search}`)).toEqual([]);
  });
});

describe("build-from-scratch spreadsheet (completeBom) lists what the build needs", () => {
  const bom = completeBom();
  it("leaves out parts that were removed from the design", () => {
    const removed = ownedParts.filter((p) => /^REMOVED/.test(p.role ?? "")).map((p) => p.mfgPn);
    expect(removed.length).toBeGreaterThan(0); // the HWB18 PDM — keeps this test meaningful
    expect(bom.filter((l) => removed.includes(l.mfgPn)).map((l) => l.mfgPn)).toEqual([]);
  });
  it("each terminal part appears once: no planning line repeats the derived terminations", () => {
    const text = (l: { desc: string; mfgPn: string; mouserPn: string }) => `${l.desc} ${l.mfgPn} ${l.mouserPn}`;
    for (const pn of ["42238-2", "170224-2", "62274-1", "15304720"]) {
      const hits = bom.filter((l) => text(l).includes(pn));
      // At most once: a line is absent when the owned stock covers it (15304720 since order 280539672).
      expect(hits.length, `${pn}: ${hits.map((h) => h.desc.slice(0, 50)).join(" | ")}`).toBeLessThanOrEqual(1);
    }
    // The tool advice that left with the planning line is still in the list.
    expect(bom.some((l) => /Indent \/ dot crimper/.test(l.desc))).toBe(true);
    expect(bom.some((l) => /Large open-barrel crimper/.test(l.desc))).toBe(true);
  });
  it("relay quantities are the model's relay count per type, deferred ones included", () => {
    const line = (pn: string) => bom.find((l) => l.mfgPn === pn)?.qty;
    expect(line("301-1C-S-R1-12VDC")).toBe(String(relays.filter((r) => r.type === "SPDT").length));
    expect(line("301-1A-C-R1-U03-12VDC")).toBe(String(relays.filter((r) => r.type === "SPST").length));
  });
});

describe("cut lengths before the tape session (alfa-harness#21)", () => {
  it("every positioned active wire has a run-based length", () => {
    const missing = resolvedWires.filter((w) => !w.future && w.suggestedMm === undefined);
    // Wires with an unplaced end have no top-view length; keep that list small and known.
    expect(missing.length).toBeLessThan(60);
    expect(resolvedWires.filter((w) => !w.future && w.suggestedMm !== undefined).length).toBeGreaterThan(150);
  });
});

describe("one build size per wire (alfa-harness#23)", () => {
  it("the schedule size (purchase tier) equals the terminal size for every wire", async () => {
    const { BUILD_GAUGE_MM2 } = await import("./index");
    const off = resolvedWires.filter((w) => w.recMm2 !== BUILD_GAUGE_MM2[w.gaugeClass]).map((w) => `${w.label}: schedule ${w.recMm2} vs terminal ${BUILD_GAUGE_MM2[w.gaugeClass]}`);
    expect(off).toEqual([]);
  });
  it("no wire that ends at or crosses a GT 150 connector is scheduled above 0.75 mm² (18-16 AWG barrel)", async () => {
    const gt150 = new Set(logicalBulkheads.filter((b) => b.family === "gt150").map((b) => b.id));
    const { classifyEnd } = await import("./terminations");
    const big = resolvedWires.filter((w) => !w.future && w.recMm2 > 0.75 &&
      ([w.from, w.to].some((e) => classifyEnd(e.component, e.terminal) === "gt150") || (w.via ?? []).some((v) => gt150.has(v))));
    expect(big.map((w) => `${w.label} ${w.recMm2} mm²`)).toEqual([]);
  });
});

describe("cable seals: no blind buy; an assortment covers silicone OD", () => {
  it("the GT 150 seal line names no part until the cavity shape is known", async () => {
    const { orderLines } = await import("./terminations");
    const gt150 = orderLines().filter((o) => o.what === "GT 150 cable seal");
    expect(gt150.length).toBe(1);
    expect(gt150[0].mfgPn).toBe("");
    expect(completeBom().some((l) => l.mfgPn === "15366022" && Number(l.qty) > 0)).toBe(false);
  });
  it("the assortment is in the spreadsheet and covers both GT 150 cavity families and the large GT 280 / MP-280 sizes", () => {
    const line = completeBom().find((l) => l.desc.startsWith("Cable seal assortment"));
    expect(line).toBeDefined();
    for (const pn of ["15366021", "15366060", "15305351", "15502631", "12191235", "15324980"]) expect(line!.qty, pn).toContain(pn);
  });
});

describe("connector cavities are locked; terminal gender per side (alfa-harness#24)", () => {
  it("every wire that crosses a bulkhead has exactly one locked cavity, and every lock entry crosses it", async () => {
    const { PIN_LOCK } = await import("./pin-lock");
    const problems: string[] = [];
    for (const lb of logicalBulkheads) {
      const crossing = wires.filter((w) => w.via?.includes(lb.id)).map((w) => w.id);
      const lock = PIN_LOCK[lb.id] ?? [];
      for (const id of crossing) {
        const n = lock.filter((x) => x === id).length;
        if (n !== 1) problems.push(`${lb.id}: ${id} has ${n} locked cavities — add it to PIN_LOCK (a free cavity or the end)`);
      }
      for (const id of lock) if (id && !crossing.includes(id)) problems.push(`${lb.id}: PIN_LOCK names ${id}, which does not cross it — set the cavity to null`);
    }
    expect(problems).toEqual([]);
  });

  it("the cavity of a wire does not depend on the order of wires.ts", async () => {
    const { connectors } = await import("./connectors");
    const { PIN_LOCK } = await import("./pin-lock");
    for (const c of connectors) {
      const lbId = c.id.replace(/-\d+$/, "");
      const lock = PIN_LOCK[lbId];
      if (!lock) continue;
      const plug = /-(\d+)$/.test(c.id) ? Number(c.id.match(/-(\d+)$/)![1]) : 1;
      for (const p of c.pins) {
        const id = lock[(plug - 1) * c.ways + p.pin - 1];
        expect(wires.find((w) => w.id === id)?.label, `${c.id} cavity ${p.pin}`).toBe(p.wireLabel);
      }
    }
  });

  it("every connector names the module that holds its FEMALE terminals, and it is one of its two sides", async () => {
    const { FEMALE_TERMINALS_ON } = await import("./pin-lock");
    const { components } = await import("./components");
    const touching = (id: string) =>
      new Set(resolvedWires.filter((w) => w.via?.includes(id) || w.from.component === id || w.to.component === id).flatMap((w) =>
        modulesForWire(w).length ? modulesForWire(w) : [],
      ));
    const ids = [
      ...logicalBulkheads.filter((lb) => wires.some((w) => w.via?.includes(lb.id))).map((lb) => lb.id),
      ...components.filter((c) => c.kind === "connector" && wires.some((w) => w.from.component === c.id || w.to.component === c.id)).map((c) => c.id),
    ];
    const missing = ids.filter((id) => !FEMALE_TERMINALS_ON[id]);
    expect(missing, "add these to FEMALE_TERMINALS_ON").toEqual([]);
    for (const id of ids) {
      expect(harnessModules.some((m) => m.id === FEMALE_TERMINALS_ON[id]), `${id}: unknown module ${FEMALE_TERMINALS_ON[id]}`).toBe(true);
      const sides = touching(id);
      if (id.startsWith("bh") || id === "em1") expect(sides.has(FEMALE_TERMINALS_ON[id]), `${id}: ${FEMALE_TERMINALS_ON[id]} not in ${[...sides]}`).toBe(true);
    }
  });

  it("terminal gender per end: loom half female, device half male; bulkhead by module", async () => {
    const { terminalGenderAt } = await import("./pin-lock");
    const at = (label: string, c: string, mod: string) => terminalGenderAt(resolvedWires.find((w) => w.label === label)!, c, mod);
    expect(at("WA.+B", "wa", "main-loom")).toBe("female"); // loom side of the washer plug
    expect(at("WA.INT.FEED", "wa", "washer-adapter")).toBe("male"); // module side
    expect(at("FA.GND", "fc", "fan-adapter")).toBe("male");
    expect(at("IGN.30.+B", "bh1", "main-loom")).toBe("female"); // battery side
    expect(at("IGN.30.+B", "bh1", "dashboard")).toBe("male");
  });
});

describe("shopping gaps derived from the model (#31)", () => {
  it("cavity plugs = empty cavities on both halves, per family", async () => {
    const { cavityPlugsNeeded } = await import("./connectors");
    const p = cavityPlugsNeeded();
    expect(p.gt280.cavities).toBeGreaterThan(0); // BH1/BH3/BH4/EM1 spares — on no list before 2026-12-01
    expect(p.gt280.cavities).toBe(Object.values(p.gt280.byConnector).reduce((a, b) => a + b, 0));
    for (const v of Object.values(p.gt280.byConnector)) expect(v % 2, "both halves").toBe(0);
    const { orderLines } = await import("./terminations");
    expect(orderLines().find((o) => o.what.startsWith("GT 280 cavity plug"))?.need).toBe(p.gt280.cavities);
  });
  it("no GT 280 6-way is needed for the gauges (they are GT 150 since 2026-06-01)", async () => {
    const { connectorBom } = await import("./connectors");
    expect(connectorBom.find((r) => r.ways === 6)?.pairsNeeded ?? 0).toBe(0);
  });
  it("the Dymo label line is derived from the wire pieces, not a fixed guess", () => {
    const line = completeBom().find((l) => l.desc.startsWith("Dymo heat-shrink label tube"));
    expect(line).toBeDefined();
    expect(parseInt(line!.qty)).toBeGreaterThanOrEqual(10);
    expect(completeBom().some((l) => l.desc.startsWith("Dymo Rhino heat-shrink label cartridges"))).toBe(false);
  });
  it("the GT 150 family kit no longer repeats the derived GT 150 terminals", () => {
    expect(completeBom().some((l) => l.desc.startsWith("GT 150 family"))).toBe(false);
  });
});

describe("Mouser BOM upload (mouserOrder)", () => {
  it("one line per Mouser PN, positive buy quantities, Mouser-format PNs", async () => {
    const { mouserOrder } = await import("./index");
    const { lines } = mouserOrder();
    expect(lines.length).toBeGreaterThan(20);
    expect(new Set(lines.map((l) => l.mouserPn)).size).toBe(lines.length);
    for (const l of lines) {
      expect(l.qty, l.mouserPn).toBeGreaterThan(0);
      expect(l.mouserPn).toMatch(/^\d{3}-\S+$/);
    }
  });
  it("buys what is short, not the build total: 1 SPST relay, the seal assortment, the GT 280 plugs", async () => {
    const { mouserOrder } = await import("./index");
    const { lines, byHand } = mouserOrder();
    const q = (pn: string) => lines.find((l) => l.mouserPn === pn)?.qty;
    expect(q("893-3011ACR1U0312VDC")).toBe(1); // 9 SPST needed, 8 owned since order 280539672
    expect(q("829-15366060")).toBe(160);
    expect(q("829-15305170")).toBeGreaterThan(10); // 25 owned since order 280539672
    expect(byHand.some((b) => /GT 150 cable seal/.test(b)), "GT 150 seals come from the assortment").toBe(false);
    expect(byHand.some((b) => /Ring terminal/.test(b)), "rings wait for the stud sizes").toBe(true);
  });
});

describe("service breaks: fuel pump only (#32, owner decision 2026-12-01)", () => {
  it("both pump wires pass the sb-fuel break, and it is the only 2-way GT 280 housing", async () => {
    const through = wires.filter((w) => w.via?.includes("sb-fuel")).map((w) => w.label).sort();
    expect(through).toEqual(["FUEL.FEED", "FUEL.GND"]);
    const { connectorBom } = await import("./connectors");
    expect(connectorBom.find((r) => r.ways === 2)?.pairsNeeded).toBe(1);
  });
  it("no planning line still orders the dropped break housings (GT 150 2-way, MP 280 1-way)", () => {
    const text = completeBom().map((l) => `${l.qty} ${l.mfgPn} ${l.desc}`).join("\n");
    for (const pn of ["12065171", "12065170", "13510099", "13510085"]) expect(text, pn).not.toContain(pn);
  });
});

describe("GT plug cavities are grouped by wire direction (owner request 2026-12-01)", () => {
  it("every plug not yet frozen is in direction order (run: npx tsx scripts/gen-pin-lock.ts --write)", async () => {
    const { PIN_LOCK } = await import("./pin-lock");
    const { directionOrder } = await import("../../../scripts/gen-pin-lock");
    for (const bh of Object.keys(PIN_LOCK)) expect(PIN_LOCK[bh], bh).toEqual(directionOrder(bh));
  });
  it("wires to the same place sit in consecutive cavities", async () => {
    const { PIN_LOCK } = await import("./pin-lock");
    const { nextOnMaleSide } = await import("../../../scripts/gen-pin-lock");
    for (const [bh, lock] of Object.entries(PIN_LOCK)) {
      const places = lock.filter((x): x is string => !!x).map((id) => nextOnMaleSide(wires.find((w) => w.id === id)!, bh));
      const seen = new Set<string>();
      places.forEach((p, i) => {
        if (i > 0 && p !== places[i - 1]) expect(seen.has(p), `${bh}: wires to ${p} are split`).toBe(false);
        seen.add(p);
      });
    }
  });
});

describe("build sheets agree with the model (#25)", () => {
  it("the build order's relay, diode and housing counts are the model's", async () => {
    const bo = await import("./build-order");
    const text = JSON.stringify(bo);
    const blockRelays = relays.filter((r) => r.mountedIn && ["rtmr-front", "rtmr-ign", "rtmr-const"].includes(r.mountedIn)).length;
    expect(text).toContain(`Plug the ${blockRelays} block-mounted relays`);
    const { diodes } = await import("./diodes");
    expect(text).toContain(`Diodes ×${diodes.length}`);
    expect(text).not.toMatch(/12-way connector pairs ×5|mounted external/);
  });
  it("no module sheet calls EM1 or fc Metri-Pack 280, and no gauge housing is 'PN TBD'", () => {
    const text = JSON.stringify(harnessModules);
    expect(text).not.toMatch(/(EM1|fc)[^"]{0,40}Metri-Pack 280/);
    expect(text).not.toMatch(/(g-tach-c|g-speedo-c|g-fuel-c|g-temp-c|g-afr-c|8-way GT 150|6-way GT 150|4-way GT 150)[^"]{0,80}PNs? TBD/);
  });
  it("fc is a 4-way GT 280 with 3 pins used (pin 4 plugged)", async () => {
    const { logicalBulkheads: lbs, cavityPlugsNeeded } = await import("./connectors");
    expect(lbs.find((b) => b.id === "fc")?.ways).toBe(4);
    expect(cavityPlugsNeeded().gt280.byConnector.fc).toBe(2);
  });
});

describe("sealed connector terminals match their catalog wire range (2026-12-01)", () => {
  it("every MP-280 / GT 280 wire end uses a SEALED terminal whose range covers the wire", async () => {
    const { orderLines, SEALED_RANGE_MM2 } = await import("./terminations");
    const bad: string[] = [];
    for (const o of orderLines()) {
      if (!/Metri-Pack 280 sealed female|GT 280 terminal/.test(o.what) || !o.mfgPn) continue;
      const r = SEALED_RANGE_MM2[o.mfgPn];
      if (!r) { bad.push(`${o.mfgPn}: not a known SEALED terminal`); continue; }
      for (const m of o.band.matchAll(/\(([\d.]+) mm²\)/g)) {
        const mm2 = Number(m[1]);
        if (mm2 < r[0] || mm2 > r[1]) bad.push(`${o.mfgPn} ${r[0]}–${r[1]} mm² holds a ${mm2} mm² wire`);
      }
    }
    expect(bad).toEqual([]);
  });
  it("the unsealed parts are never ordered for a sealed cavity", async () => {
    const { orderLines } = await import("./terminations");
    expect(orderLines().filter((o) => ["12110843-L", "15304724-L"].includes(o.mfgPn)).map((o) => o.what)).toEqual([]);
  });
});

describe("crimp table (#27)", () => {
  it("every terminal the model orders has a crimp entry (strip / crimps / tool / source)", async () => {
    const { crimpRows } = await import("./crimp");
    const rows = crimpRows();
    expect(rows.length).toBeGreaterThan(15);
    expect(rows.filter((r) => !r.spec).map((r) => r.pn)).toEqual([]);
    // Every terminal order line is in the table (a filter once dropped the MP-280 rows).
    const { orderLines } = await import("./terminations");
    const ordered = new Set(orderLines().filter((o) => o.mfgPn && o.need && !/cable seal|cavity plug/i.test(o.what)).map((o) => o.mfgPn));
    expect([...ordered].filter((pn) => !rows.some((r) => r.pn === pn))).toEqual([]);
    expect(rows.some((r) => r.pn === "12110846")).toBe(true);
  });
  it("every row with a wire size has the USCAR-21 pull-off minimum", async () => {
    const { crimpRows } = await import("./crimp");
    expect(crimpRows().filter((r) => !Number.isNaN(r.mm2) && !r.pullN).map((r) => `${r.pn} ${r.mm2}`)).toEqual([]);
  });
});

// Owner's decision 2026-12-02: 8 × 12110846 stay on the order until the
// pin-86 busbar on the bussed RTMRs is checked (PHYSICAL-TODO).
import { orderLines as _orderLinesSpares, UNCONFIRMED_SPARES } from "./terminations";
describe("unconfirmed-assumption spares", () => {
  it("the order adds each UNCONFIRMED_SPARES quantity on top of need + 20 %", () => {
    for (const [pn, x] of Object.entries(UNCONFIRMED_SPARES)) {
      const l = _orderLinesSpares().find((o) => o.mfgPn === pn);
      expect(l, pn).toBeDefined();
      expect(l!.needWithSpares, pn).toBe(Math.ceil(l!.need * 1.2) + x.qty);
      expect(l!.note, pn).toContain(x.why);
    }
  });
});

describe("pilot modules (alfa-harness#33)", () => {
  it("/build starts with the pilot: fan-adapter as step 1, switch-cluster as step 2, with what to correct after each", async () => {
    const { buildOrder, PILOT_MODULES, PILOT_CORRECTIONS } = await import("./build-order");
    expect(PILOT_MODULES).toEqual(["fan-adapter", "switch-cluster"]);
    const first = buildOrder[0];
    expect(first.id).toBe("pilot");
    const steps = first.steps.map((s) => s.text);
    expect(steps.findIndex((t) => t.startsWith("Step 1 — build fan-adapter"))).toBeLessThan(steps.findIndex((t) => t.startsWith("Step 2 — build switch-cluster")));
    expect(PILOT_CORRECTIONS.length).toBeGreaterThanOrEqual(5);
    for (const c of PILOT_CORRECTIONS) expect(steps).toContain(`After each pilot — ${c}`);
    // Piece counts in the text come from the cut list, so they cannot drift.
    const { piecesForModule } = await import("./cut-list");
    const n = piecesForModule("fan-adapter").filter((p) => !p.wire.future).length;
    expect(steps[0]).toContain(`(${n} pieces)`);
  });
});
