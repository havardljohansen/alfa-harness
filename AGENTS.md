<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# Harness build sheets must track the model

The harness is a single TypeScript model in `src/data/harness/` (wires, components, relays, fuses, connectors, grounds). It is split into **detachable modules** in `src/data/harness/modules.ts`, each with its own build sheet (parts + steps), and every model node belongs to **exactly one** module.

**Rule: whenever you change the harness model, revise the build sheet of the AFFECTED module(s) in the same change — not the whole set.**

- **Pinpoint the affected module(s)** from what you touched, don't revise everything:
  - changed/added a **component** → `moduleOf(id)` gives its module.
  - changed/added a **wire** → `modulesForWire(wire)`; a wire that crosses a bulkhead (`via`) touches **two** modules' sheets (e.g. a BH4 wire = `main-loom` + `front-clip`).
- **Adding a new component is gated:** the `detachable-module coverage` test in `harness.test.ts` fails until the new node is assigned to a module in `modules.ts`. That failure is the reminder to write/revise that module's sheet.
- Keep the rest consistent in the same pass: the per-circuit sheets, `factory.ts` (architecture reference — keep it truthful so there's no confusion when building), and any module `interfaces`/`ground` notes the change affects.
- Always run QA before pushing: `npm run lint && npx tsc --noEmit && npm test && npm run build`, plus `npm run test:e2e` when anything under `src/app/` or `src/components/` changes. CI (`.github/workflows/ci.yml`) runs the same chain except e2e on every pull request, and `deploy.yml` runs it again before it publishes — so e2e is still yours to run locally. `npm test` includes `src/docs/md-links.test.ts`: a renamed or moved file that a `.md` still names fails it. A doc that names a file nobody has written yet goes in its `PLANNED` list. (`lint` and the e2e were added to the chain 2026-07-29 — both had drifted out of it, lint accumulating 3 errors and the e2e sitting 5-red with a real SSR hydration bug hiding behind the failures.)
- **Never emit raw float output into a rendered SVG attribute.** React hydrates attributes by string comparison, and Node's `Math.cos`/`sin` can differ from Chrome's in the last ULP — that produced a silent, unpatched hydration mismatch on `/modules`. Round at the source (see `circle-route.ts` `positions`); an e2e test with a deliberate settle window guards it.
- **Connector cavities are locked in `src/data/harness/pin-lock.ts` and grouped by wire direction.** A new wire that crosses a bulkhead fails the pin-lock test until it has a cavity. While a plug is not yet crimped, run `npx tsx scripts/gen-pin-lock.ts --write` so wires leaving toward the same place sit together (a test checks the order). Once a plug is crimped, add it to `FROZEN_PLUGS` — after that only free cavities or the end may be used.
- `FUSE-RELAY-LAYOUT.md`'s tables are GENERATED — after any change to `fuses.ts` / `relays.ts` / relay-coil wiring, run `npx tsx scripts/gen-fuse-relay-layout.ts`. A test fails if you forget. Don't hand-edit between the `generated:start` / `generated:end` markers.
- **Any new current-consuming component needs a `loadA`**, and any new switch a `contactRatingA`, in `components.ts`. Tests enforce both. Without them the current-draw audit silently scores the part at 0 A — that's how both fog lamps and the heater blower went unaudited for two months.
- **Justify any "add redundancy" change with `npx tsx scripts/analysis/spof.ts` first.** It injects every single wire-break and blown fuse and reports how many faults kill a whole circuit vs only part of it. Added 2026-07-30 because the per-side-headlight-fusing question could only be answered with a number: low beam had 19 common-mode faults, of which per-side fusing addressed 2 — while adding a link to the shared path and ~6 crimped contacts. Intuition about redundancy in this harness is unreliable; the count isn't.
- **Any new load-carrying wire must end up protected by a fuse below its ampacity.** `protection.ts` derives this from topology and the test fails otherwise. If a wire is deliberately unprotected (battery-direct cranking feed, a stub upstream of its own MIDI), add it to `PROTECTION_EXEMPT` *with the reasoning* — don't weaken the check.

# Physical TODO — track verifications that need the car in hand

Anything that can't be settled from code or factory diagrams goes in `PHYSICAL-TODO.md` at the project root. Items there are written so a future session knows what the model currently ASSUMES and how to confirm it (switch contact tests with a multimeter, wire-route tape measurements, bulb/connector identification, mounting fit-up). When something flagged there gets verified, record the date + finding inline rather than deleting — preserve the history. Add new items as you discover open questions during model work; don't bury them in scattered code comments.

# Future engine swap — architecture in ARCHITECTURE.md

The plug-in design for a future Alfa 155 Twin Spark engine swap (with the Alfaholics 3D Mapped Ignition Kit / Emerald K6+) is documented in `ARCHITECTURE.md`. Conceptual + physical/electrical only; implementation deferred. Read it before making engine-bay model changes so they stay forward-compatible with the EM1 connector boundary design.
