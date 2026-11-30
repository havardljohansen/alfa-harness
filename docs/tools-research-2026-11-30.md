# Tools research — 2026-11-30

Scope: tools that can make this harness better (Part A) and tools that can draw it (Part B).
Preference: tools that Claude Code can drive (CLI, library, file format, API, MCP).
Read against HEAD `eccbb4b` on branch `fix/ground-short-check`.

How to read this file:

- **Verified** = I read the primary source on 2026-11-30 (registry, GitHub API, vendor page) or ran the tool.
- **UNVERIFIED** = I did not get a primary source. Do not rely on it.
- Effort figures are estimates. No tool was installed in the repo.

What the repo already has (so it is not recommended again): WireViz 0.4.1 (`npm run wireviz`, `wireviz:modules`), Graphviz (`diagrams:dot`), one Schemdraw sample (`scripts/sample_front_headlight.py`), elkjs + React Flow (`/explorer`), a circle diagram (`/modules`), a top view (`/topview`), pin and block grids (`layout-grids.tsx`).

---

## Ranked shortlist

### Part A — a better harness

| # | Tool | What it adds | Effort | First step |
|---|------|--------------|--------|-----------|
| A1 | **ngspice as WASM** (`eecircuit-engine`, npm, MIT) with a netlist generated from the model | Voltage at each load, current in each wire, per scenario. Real ground paths as resistors. | 2 to 3 days | Write `scripts/analysis/vdrop.ts` for two scenarios only: low beam at night, and crank. Print volts at each lamp and amps in each wire. |
| A2 | **StrykerJS** 10.1.1 + a small **domain-mutation script** | Automates the hand mutation run. | 2 to 4 hours (Stryker), 1 day (domain script) | Run Stryker on `engine.ts` and `protection.ts` only. Do not mutate the data files in the first run. |
| A3 | **Fuse and wire thermal data as a TS table** (from the fuse datasheet and ISO 6722 / ISO 8820-3 figures) | "Does the fuse open before the wire is too hot?" at the fault current that A1 calculates. | 1 day after A1 | Add the time-current points of the exact blade fuse in `parts.ts` to a new `fuse-curves.ts`. Five points are sufficient. |
| A4 | **Structured fit data + distributor API** (Mouser Search API, TE Product Data API, Nexar) | Replaces the hand check of terminal, seal and cavity fit with a test. | 1 day for the test, 2 hours for the API | Add `cableRangeMm`, `mm2Range` and `family` fields to terminals and seals in `parts.ts`. Add one test: each wire end fits its terminal and its seal. |
| A5 | **VoltPlan wiring-diagram MCP** (MIT, free, hosted) | A second opinion on gauge, voltage drop and fuse size. One tool call for each wire. | 15 minutes | Add the server to Claude Code. Ask for gauge and drop on the 5 longest high-current wires. Compare with `zones.ts`. |

### Part B — drawings

| # | Tool | What it adds | Effort | First step |
|---|------|--------------|--------|-----------|
| B1 | **Formboard (nailboard) drawing**: try `0xDevDav/harness-designer` (MIT, TypeScript, JSON file), else an own SVG generator | The only drawing type the repo does not have. | 0.5 day to try, 2 to 3 days for an own generator | Open the live demo. Save the sample as JSON. Write a converter for one module (`rear-boot`). |
| B2 | **Simulation overlay on `/explorer`** (no new tool) | Volts and amps on each edge, colour by percent of ampacity. | 1 day after A1 | Write the A1 result to JSON in `prebuild`. Show it as edge labels. |
| B3 | **Schemdraw 0.23** generated from the model (not written by hand) | One printed schematic for each circuit, in factory style. | 2 days | Generate the existing headlight sample from model data. Decide after that one sheet. |

---

## Part A — full evaluations

### A1. DC simulation with ngspice (WASM build, `eecircuit-engine`)

- **What it does:** Runs ngspice in Node or the browser. Input is a normal ngspice netlist. Output is JSON.
- **Agent can drive it:** Yes. It is an npm library. No native install is necessary.
- **Verified:** `eecircuit-engine` 1.9.0, published 2026-10-25, MIT, repo pushed 2026-11-11 (npm registry, GitHub API). I ran it in the scratchpad on Node 24.19: a 5-node `.op` netlist (battery, feed wire, lamp, ground wire) returned node voltages and source current in 14 ms. The header says `ngspice-45.2`. The package is 41 MB on disk.
- **Alternative:** native ngspice 47 from Homebrew (`brew install ngspice`, batch mode `ngspice -b file.cir`). It is not installed on this machine. The WASM build keeps `npm ci` sufficient.
- **Cost / licence:** Free. The npm wrapper is MIT. ngspice itself is BSD-style (UNVERIFIED for the WASM bundle; read the licence file before you publish the site with it).
- **How it plugs in:**
  - Input: `resolvedWires` gives `mm2` and `lengthMm`. Wire resistance = 0.0172 × length (m) ÷ area (mm²) ohm at 20 °C. Loads come from `loadA` (R = 12.6 ÷ loadA as a first model). Switch and relay states come from `engine.ts` for the scenario. Fuses, contacts and crimps are small resistors.
  - Ground: add a `body` node and an `engine-block` node. The strap and the body bond are resistors. This is audit item S7.
  - Output: a table for each scenario. Use it in a new test file and in `spof.ts`.
- **Effort:** 2 to 3 days. Most of the work is the netlist generator and the per-scenario switch state.
- **What it catches that the boolean simulator cannot:**
  - Voltage at each lamp, pump and coil (a limit such as 3 % drop becomes a test).
  - Current in each wire and each fuse under real combined load. Audit item S3 (`rly-ignmain` at 21 to 27 A) becomes a computed number.
  - Shared-ground problems: lamps that glow through a common return, a weak body bond.
  - Fault current at a dead short, which A3 needs.
  - With `.tran`: lamp inrush and starter pull-in. That needs better load models. Do it later.
- **Honest limit:** For pure DC with resistors only, a 100-line nodal solver in TypeScript gives the same numbers. SPICE is worth it because the harness has diodes and because transient work comes later. The results are only as good as `loadA`, the lengths in `zones.ts` and the contact resistances. Those are estimates today.
- **Related MCP servers (not necessary here):** `spicelib-mcp` 0.1.5 (GPL-3.0-or-later, tools `run_dc_op`, `run_transient`, `run_sweep`), `spicebridge` 1.3.0 (GPL-3.0-or-later). Both need native ngspice. A script in the repo is better than an MCP server because it runs in `npm test`.
- Sources: https://www.npmjs.com/package/eecircuit-engine · https://github.com/eelab-dev/EEcircuit-engine · https://ngspice.sourceforge.io/ · https://github.com/lucasgerads/spicelib-mcp · https://pypi.org/project/spicebridge/

### A2. Mutation testing: StrykerJS + a domain-mutation script

- **What it does:** Changes the code in small ways and runs the tests. A change that leaves the tests green is a "survivor".
- **Agent can drive it:** Yes. CLI (`npx stryker run`), JSON and HTML reports.
- **Verified:** `@stryker-mutator/core`, `vitest-runner` and `typescript-checker` are all 10.1.1, published 2026-10-23, Apache-2.0. The Vitest runner peer dependency is `vitest >=2.0.0`. The repo has Vitest ^4.1.7, so the range fits. I did not run Stryker on this repo.
- **Limits from the Stryker docs:** The Vitest runner always uses per-test coverage. Browser mode is not supported. Stryker sets `maxWorkers: 1` and `bail` inside each Vitest run.
- **Important limit for this repo:** Stryker mutates code (operators, conditions, literals). It does not know what a wire is. The mutations in `docs/audit-2026-11-30.md` (M17 pins crossed at EM1, M45 door switches inverted, M90 tail shorted to ground) are domain mutations. Stryker cannot make them.
- **So use two layers:**
  1. Stryker on the logic files: `engine.ts`, `protection.ts`, `derive.ts`, `module-diagram.ts`. This finds weak tests of the simulator and the audit.
  2. A script `scripts/analysis/mutate-model.ts` for the data. It applies one mutation operator at a time to a copy of the model and runs the scenario and audit functions in-process. Operators: swap two wire ends on the same connector, delete one wire, delete one diode, raise one fuse by one size, lower one wire by one gauge class, short one load terminal to ground, invert one switch. It prints the survivors. This is the hand run, made repeatable.
- **How it plugs in:** `stryker.config.json` with `testRunner: "vitest"`, `checkers: ["typescript"]`, `mutate: [the four logic files]`. Add `npm run mutation`. Do not add it to the push gate. It is too slow for that (run time on this repo is UNVERIFIED).
- **Effort:** 2 to 4 hours for Stryker. 1 day for the domain script, because the model arrays are module-level constants and the script must inject a changed copy.
- **What it catches:** Tests that stay green when the simulator or the protection audit is wrong. The audit found two cases that only the topology snapshot caught. A mutation score makes that visible on each change.
- Sources: https://stryker-mutator.io/docs/stryker-js/vitest-runner/ · https://www.npmjs.com/package/@stryker-mutator/vitest-runner · https://github.com/stryker-mutator/stryker-js

### A3. Fuse and wire thermal check (data, not a tool)

- **What it does:** Compares the time a fuse needs to open with the time a wire needs to get too hot, at a given current.
- **Agent can drive it:** Yes. It is a TypeScript table and a test. The agent reads the datasheet PDF and types the numbers.
- **Data needed:**
  - Fuse time-current points of the exact fuse series in `parts.ts`. A Littelfuse 32 V MINI listing gives: 110 % for a minimum of 100 hours; 135 % opens between 0.75 s and 600 s. The 200 % and 350 % rows that I found (0.15 to 5 s; 0.08 to 0.25 s or 0.5 s) are from other MINI variants. Take all rows from the datasheet of the exact part. **UNVERIFIED for your part number.**
  - Wire: conductor resistance for each mm² (ISO 6722 table; the standard is not free) and the insulation temperature class of the wire you bought.
  - Short-time wire limit: I²t = k² × S², with k ≈ 115 for PVC-insulated copper (IEC 60364 figure, from memory, **UNVERIFIED**; check before use).
- **How it plugs in:** New `fuse-curves.ts`. Extend `protection.ts`: for each wire, take the fault current from A1 (dead short at the far end) and check that the maximum fuse opening time is less than the wire limit. Also check the slow zone: at 135 % of the fuse rating the fuse can take 600 s, so the wire must carry 1.35 × rating continuously.
- **Effort:** 1 day after A1.
- **What it catches:** The present audit checks "fuse rating ≤ ampacity". It does not see a long thin wire where the short-circuit current is too low to open the fuse quickly. It also does not see the 135 % zone. This is the direct answer to audit item S5 (signal wires on big fuses).
- **Calculators I looked at:** No free machine-readable ISO 6722 or SAE J1128 data set was found. Vendor web calculators have no API. A local table is the correct form.
- Sources: https://www.littelfuse.com/products/fuses-overcurrent-protection/fuses/automotive-aftermarket-products-fuses/blade-fuses-shunts-automotive-aftermarket/mini · ISO 8820-3 and ISO 6722-1 (paid standards, not read)

### A4. Part-fit data and distributor APIs

- **What it does:** Gets part attributes and datasheet links by part number. Lets a test check terminal, seal and cavity fit.
- **Verified:**
  - **Mouser Search API:** free key after sign-up. Search by part number or keyword. Limits: 50 results per call, 30 calls per minute, 1 000 calls per day. Returns manufacturer, availability, datasheet URL, description. (Mouser API page.)
  - **TE Product Data API:** on MuleSoft Anypoint, access on request, client ID and secret. Returns attributes, specifications, drawings, documents. Limits: 30 requests per minute, 5 000 per day. Only useful for TE parts. This harness is mostly Aptiv.
  - **Nexar (Octopart) API:** GraphQL at `https://api.nexar.com/graphql`, OAuth client credentials. A free evaluation plan with up to 1 000 matched parts. Paid prices are not on the page that I read.
  - **DigiKey Product Information v4:** free, OAuth 2.0, 120 calls per minute and 1 000 per day.
- **UNVERIFIED:** Aptiv has no public API that I could find. I did not confirm that none exists. No MCP server for Mouser, DigiKey or Nexar was found in this search; community servers can exist.
- **Honest limit:** These APIs give coarse attributes (AWG range, series, datasheet link). They do not give "this seal fits this cavity with this insulation diameter". That is in the PDF drawing. The agent must read the drawing and write the numbers into `parts.ts` with the source page. The API saves the search, not the judgement.
- **How it plugs in:** Add fit fields to the terminal and seal entries in `parts.ts`: conductor range (mm²), insulation diameter range (mm), connector family, cavity type. Add the insulation outside diameter of each wire tier to `zones.ts`. Then one test: for each `WireEnd` with a `terminalPart`, conductor and insulation are inside the ranges, and the seal colour matches. A script `scripts/part-lookup.ts` can call the Mouser API to refresh datasheet links and stock for the shopping page.
- **Effort:** 1 day for the fields and the test. 2 hours for the API script. The API key is a step only the owner can do.
- **What it catches:** The class of fault in commit `eccbb4b` (wrong cavity plugs and seal sizes on the front RTMR), before the parts are ordered. Also audit item S3 (6 mm² wire that no listed terminal accepts).
- Sources: https://www.mouser.com/apihome/ · https://api.te.com/portal/ · https://nexar.com/api · https://developer.digikey.com/

### A5. VoltPlan wiring-diagram MCP

- **What it does:** MCP server for 12 / 24 / 48 V DC systems. Eleven tools. The relevant one is `calculate_wire_gauge`: gauge for a current and a run length, with voltage drop, resistance, heat loss and a fuse recommendation.
- **Agent can drive it:** Yes. Hosted at `https://mcp.voltplan.app/mcp`, no account, no key. Also on npm as `wiring-diagram-mcp`.
- **Verified:** README of `YUZU-Hub/wiring-diagram-mcp`, MIT, pushed 2026-11-18, 0 GitHub stars.
- **UNVERIFIED:** Which ampacity table it uses. It is made for boats and campers. Marine tables are more conservative than short automotive runs. Read the source before you trust a disagreement.
- **How it plugs in:** Not in the repo. Use it in a session as an independent check of `zones.ts` ampacities and of A1 results. A hosted server receives the load figures that you send. That is not sensitive here.
- **Effort:** 15 minutes.
- **What it improves:** A second source that can disagree. It does not replace A1, because it calculates one wire at a time and does not know the topology.
- Sources: https://github.com/YUZU-Hub/wiring-diagram-mcp

### Splice CAD + `@splice-cad/mcp`

- **What it does:** Web harness CAD (beta) with an official MCP server. 27 tools: part search, plan create and save, `validate_plan`, DigiKey lookup, live canvas control through a local WebSocket bridge. A prompt `import-from-spreadsheet` builds a harness from a CSV wire schedule.
- **Agent can drive it:** Yes. This is the most agent-ready harness CAD that I found. `claude mcp add splice-cad ...` is in the README.
- **Verified:** npm `@splice-cad/mcp` 0.6.0, published 2026-08-12, MIT, repo has 2 stars. The product is in beta and you must request access. An account and an API key are necessary.
- **UNVERIFIED:** Price after beta. What `validate_plan` checks. Export formats.
- **Fit for this repo:** Weak. It would be a second source of truth beside the TS model. A one-way export (wire schedule CSV to Splice) is possible for a second view and for manufacturing documents.
- **Effort:** 0.5 day to try with one module.
- **Verdict:** Not in the shortlist. Look again if you want a formboard and assembly documents from a CAD tool and B1 fails.
- Sources: https://github.com/splice-cad/splice-cad-mcp · https://splice-cad.com

### VEC / KBL export

- **What it is:** VEC (Vehicle Electric Container, VDA 4968 / prostep ivip PSI 21) is the industry XML data model for harnesses. KBL is the older, smaller format.
- **Verified:** VEC 2.2.0 is the latest version on the ECAD wiki. The XSD files can be downloaded there (`vec_2.2.0.xsd`, `-strict` variants). Site content is CC BY 4.0. `4Soft-de/harness-model` (MIT, Java 21, pushed 2026-11-26, 10 stars) has VEC and KBL object models, a KBL-to-VEC prototype and an experimental VEC scripting API.
- **Agent can drive it:** Partly. The schema is open, so the agent can write an exporter in TypeScript and validate with `xmllint --schema`. The only open library is Java.
- **Fit:** VEC can describe what this model has: wires, connector housings, cavities, terminals, seals, fuses, topology segments with lengths, and wire-to-cavity fit specifications.
- **Why it is not in the shortlist:** Nothing in this project reads VEC. No free viewer or checker was found (UNVERIFIED that none exists). Part manufacturers do not publish VEC part data openly (UNVERIFIED). Export is 3 to 5 days of work with no consumer.
- **When it becomes useful:** If a harness shop builds the loom, or if you move to Capital, E3.series or EPLAN Harness proD. Those tools import KBL or VEC (UNVERIFIED for each product).
- **Cheap thing to take from it now:** Use the VEC names for the fit fields in A4 (terminal specification with conductor cross-section range and insulation diameter range; cavity seal specification). Then a later export is a mapping, not a redesign.
- Sources: https://ecad-wiki.prostep.org/specifications/vec/ · https://github.com/4Soft-de/harness-model

### Siemens Capital (and Capital Copilot)

- **What it does:** Full enterprise E/E and harness suite: logic, wiring, harness, formboard, simulation and analysis.
- **AI features, verified from Siemens blog posts:** Capital 2512 (blog dated 2026-02-27) introduced Capital Copilot. First release: summarise and compare designs, generate and refine designs from prompts, generate queries and library filters, create library parts from images. It supports Azure GPT and AWS Bedrock Anthropic models, and "bring your own model". A blog of 2026-10-28 speaks of "agentic assistance".
- **Agent can drive it from outside:** No public API or MCP is named in those posts. **UNVERIFIED** if one exists.
- **Cost:** Enterprise licence, quote only. Not for one car.
- **Verdict:** Rejected for adoption. Useful as a reference for which checks a professional tool runs (voltage drop, fuse and wire sizing, sneak circuits, failure-mode analysis). A1 to A3 give the same classes of check in the repo.
- Sources: https://blogs.sw.siemens.com/ee-systems/2026/02/27/whats-new-in-capital-2512/ · https://blogs.sw.siemens.com/ee-systems/2026/10/28/e-e-systems-design-is-generated/

### Zuken E3.series / Harness Builder

- **What it does:** Professional schematic, cable and formboard design. Harness Builder adds manufacturing output.
- **Verified:** E3.series 2026 was announced in September 2025. Harness Builder for E3.series 2026 was released 2026-03-10. E3.series 2027 was announced 2026-09-08. Zuken says the product has an open API and CSV / Excel import.
- **UNVERIFIED:** Price. API details (I remember a Windows COM interface; not confirmed today). No AI feature for E3.series was found; the AI items found are for the CR-8000 PCB product.
- **Agent can drive it:** Poorly from this machine. It is a Windows desktop product. The workspace is macOS.
- **Verdict:** Rejected. Cost, platform, second source of truth.
- Sources: https://www.zuken.com/us/resource/zuken-announces-e3-series-2026-release/ · https://www.zuken.com/en/resource/e3-series-release-2027/

### RapidHarness

- **What it does:** Web harness design tool with 1:1 formboard output and a parts library.
- **Verified from the pricing page:** Free plan: 5 designs, 30 connections per harness. Standard: 219 USD per month, 500 connections. Professional: 299 USD per month, 5 000 connections. Monthly billing is possible.
- **Agent can drive it:** The pricing page names no API, no import and no AI. **UNVERIFIED** if import exists elsewhere in the product.
- **Fit:** The free plan (30 connections) is smaller than one module here. One paid month could produce formboard drawings, but every wire must be entered again by hand or through the browser.
- **Verdict:** Rejected. No file-level input for the agent.
- Source: https://rapidharness.com/pricing

### Cadonix Arcadia + Cadonix AI

- **What it does:** Cloud harness CAD (schematic, harness, formboard, quote). Cadonix AI was launched 2026-05-06: "Import AI" (PDF and legacy documents to structured harness data), "Build AI" (build sequences), "Harness AI" (design checks against customer standards).
- **Agent can drive it:** A reseller page says an "Arcadia API" exists for enterprise customers. No public documentation was found. No MCP.
- **Cost:** Quote only.
- **Verdict:** Rejected. Enterprise product, no open interface. The "Harness AI" idea (rule checks on the design) is what the repo's test suite already does.
- Source: https://technode.global/prnasia/cadonix-launches-cadonix-ai-to-transform-wire-harness-design-to-manufacturing-workflows/

### WireViz MCP (`wireviz-mcp`)

- **What it does:** MCP wrapper for WireViz. Five tools: concept to Mermaid, Mermaid to SVG, harness to WireViz YAML, YAML to BOM, YAML to PNG.
- **Verified:** PyPI 1.0.2, published 2026-09-17. README read.
- **Verdict:** Rejected. The repo already generates WireViz YAML from the model and runs the CLI. The MCP layer adds nothing.
- Source: https://github.com/chrisflesher/wireviz-mcp

### KiCad for harness schematics (and KiCad MCP servers)

- **What it does:** PCB EDA. `kicad-cli` can run ERC and export netlists and SVG. `mixelpixx/KiCAD-MCP-Server` (MIT, 3 640 stars, pushed 2026-11-29) lets an agent drive KiCad. `lukebikes/OpenWiringHarness` tries to add a cut list export (3 stars, early).
- **Fit:** KiCad has no wire length, no bundle, no cavity or seal concept. ERC is made for PCB nets. The TS model already has more harness knowledge than a KiCad schematic can hold.
- **Verdict:** Rejected as source of truth. A model-to-KiCad-netlist export only for ERC would repeat checks that `harness.test.ts` already has.
- Sources: https://github.com/mixelpixx/KiCAD-MCP-Server · https://github.com/lukebikes/OpenWiringHarness

### Modelica (OpenModelica + OMPython)

- **What it does:** Multi-domain simulation. Electrical and thermal in one model.
- **Verified:** OMPython 4.1.0, published 2026-09-01. Scriptable from Python.
- **Fit:** It can model wire heating with a thermal port, which SPICE does only with behavioural sources. It needs a large native install and a third language in the repo.
- **Verdict:** Rejected for now. A3 gives the thermal answer with a table. Look again only if you want transient wire temperature under a duty cycle.
- Source: https://openmodelica.org/

---

## Part B — full evaluations

### B1. Formboard / nailboard drawing

- **Gap:** The repo has logical views and a top view. It has no 1:1 board drawing with branch lengths, breakouts and connector tables. That is the drawing you build a loom on.
- **Candidate: `0xDevDav/harness-designer`**
  - **What it does:** Browser editor for automotive formboard drawings: double-line bundles, connectors, cavity tables, housing and termination tables, a schematic view linked to the sheet, consistency checks, wire list with cut lengths as CSV. It has a plugin system (validation rules, exporters, connector symbols).
  - **Agent can drive it:** Through its file. The drawing is one `.json` file. It is a static site with no backend. An agent can generate the JSON from the TS model.
  - **Verified:** MIT, TypeScript, created 2026-07-31, pushed 2026-11-24, 11 stars. README read. Live demo: https://0xdevdav.github.io/harness-designer/
  - **UNVERIFIED:** That the JSON format is documented or stable. That it prints at 1:1 scale. The project is four months old with one author.
  - **Plug-in:** `scripts/gen-formboard-<module>.ts` writes the JSON for one module from `modulesForWire`, `connectors.ts`, `positions.ts` and the resolved lengths. Open it in the editor to arrange the branches by hand.
  - **Effort:** 0.5 day to test with `rear-boot`.
- **Fallback: own SVG generator.** A formboard is a tree: trunk, branch points, branch lengths, end connectors. The model has routes and zone lengths, not branch points. You must add a small `formboard` description for each module (branch order and breakout distances). Then an SVG generator is 2 to 3 days. Round all coordinates at the source (the hydration rule in `AGENTS.md`).
- **Other option:** RapidHarness and Splice CAD both make formboards, with the limits given in Part A.
- Source: https://github.com/0xDevDav/harness-designer

### B2. Simulation overlay on the existing explorer

- **What it does:** Shows A1 results on the React Flow graph in `/explorer`: volts at each node, amps on each edge, colour by percent of ampacity, a scenario selector.
- **Agent can drive it:** Yes. It is repo code.
- **Cost:** None. elkjs and `@xyflow/react` are already dependencies. Note: elkjs is 0.12.2 on npm (2026-11-25); the repo has ^0.11.1.
- **Effort:** 1 day after A1. Write the results to JSON in `prebuild`, as `precompute-routes` does.
- **What it improves:** The owner sees where the volts go. A table does not show that as well.

### B3. Schemdraw for per-circuit printed schematics

- **What it does:** Python library that draws circuit schematics with real symbols (relay, lamp, switch, fuse) to SVG.
- **Verified:** 0.23, published 2026-05-29, MIT, repo pushed 2026-11-29.
- **Agent can drive it:** Yes. Python script. Already in `.venv` for the one sample.
- **Limit:** No automatic layout. Each sheet needs placement rules. The existing sample is written by hand and does not read the model.
- **Plug-in:** `tsx` script exports one circuit as JSON; a Python script places it in a ladder layout (feed at the top, ground at the bottom, one column for each load).
- **Effort:** 2 days for a layout that works for most circuits. Decide after one circuit.
- **Alternative in TypeScript:** a ladder layout as a React SVG component. Same effort, no Python step, and it can be interactive.
- Source: https://schemdraw.readthedocs.io

### WireViz (already in use)

- **Status, verified:** Latest release is 0.4.1 of 2024-07-13. The repo was pushed 2026-10-25 and has a `release/v0.4.2-rc` branch. The `dev` branch refactor was last touched 2025-03-01. GPL-3.0.
- **Verdict:** Keep it for connector breakout sheets. Do not put more work into it. It has no formboard and no connector face view.
- Source: https://github.com/wireviz/WireViz

### Connector face views

- **Status:** `layout-grids.tsx` already draws pin grids (`ConnectorGrid`) and block grids (`BlockGrid`). Its own comment says: confirm orientation and keying against the datasheet.
- **Possible improvement:** Draw each connector family from the datasheet (real cavity positions, key, view direction "wire side" or "mating side") as a small SVG symbol set. No external tool does this for Metri-Pack and RTMR. Effort: 1 day for the families in use. It goes well with A4, because both need the same datasheet read.

---

## Considered and rejected

| Candidate | One-line reason |
|-----------|-----------------|
| Siemens Capital / Capital Copilot | Enterprise price; no public API or MCP found; second source of truth. |
| Zuken E3.series / Harness Builder | Windows desktop, quote price, no agent path from macOS. |
| RapidHarness | No import or API on the pricing page; free plan has 30 connections for each harness. |
| Cadonix Arcadia / Cadonix AI | Quote only; API for enterprise customers only; no public documents. |
| "Harness Expert" | No product with this name found. **UNVERIFIED** that it exists. |
| EPLAN Harness proD | Enterprise 3D harness tool; not evaluated in depth; same reasons as Capital. |
| Splice CAD MCP | Best agent interface of the CAD tools, but beta, cloud, and a second source of truth. Look again if B1 fails. |
| VEC / KBL export | Open schema, but no consumer in this project. Use the VEC field names in A4 only. |
| `wireviz-mcp` | The repo already generates YAML and runs the WireViz CLI. |
| `wireviz-web` | REST wrapper for WireViz; no need, the CLI runs locally. |
| KiCad / KiCad MCP / LibrePCB | PCB tools; no length, bundle, cavity or seal concept. |
| OpenModelica | Heavy install and a third language; A3 answers the thermal question with a table. |
| PySpice | Last release 1.5 in 2021. Use ngspice directly or the WASM build. |
| `spicelib-mcp`, `spicebridge` | Good tools, but a script in `npm test` is better than an MCP server for a repeatable check. |
| `tscircuit` / `spicey` | PCB-first; `spicey` is 0.0.14 and has no licence field on npm. |
| `netlistsvg` | Last npm release 2020; made for digital logic netlists. |
| HarnessDesigner (`HarnessDesigner/HarnessDesigner`) | 3D harness CAD with a design rule tester, but work in progress with no alpha release. Look again in 2027. |
| D2, Mermaid, tldraw | General diagram tools; no gain over Graphviz + ELK + React Flow that the repo has. |
| Nexar as the first part API | Works, but the Mouser API is free and Mouser is where the parts are ordered. |
| Online wire-size calculators | No API and no data export; a local table (A3) can be tested. |

---

## Not sure about

- Stryker run time on this repo, and the number of survivors. Not run.
- The fuse time-current rows for the exact fuse part in `parts.ts`. Read the datasheet.
- The k = 115 figure for PVC copper and the ISO 6722 resistance values. From memory or from paid standards.
- The licence of the ngspice build inside `eecircuit-engine`.
- VoltPlan's ampacity basis.
- The stability of the `harness-designer` JSON format and its print scale.
- That Aptiv has no public part API, and that no MCP server exists for Mouser, DigiKey or Nexar.
- Prices for Capital, E3.series, Arcadia and Splice CAD after beta.
- Contact and crimp resistances for A1. The model has none. Measure on the car and record in `PHYSICAL-TODO.md`.
