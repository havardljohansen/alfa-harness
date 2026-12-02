import type { ConnectorGroup, ZoneId } from "./types";
import { wires } from "./wires";
import { PIN_LOCK } from "./pin-lock";
import { components as allComponents } from "./components";

// ===========================================================================
// Bulkhead connectors — the "unplug the dashboard" plugs.
// You own 3× 12-way GT 280 pairs (male 15326915 / female 15326910). Wires are
// grouped into three LOGICAL bulkheads by function; each logical bulkhead is
// then split into as many physical 12-way plugs as its wire count needs.
//
//   BH1 — power & instruments (engine ↔ dash)
//   BH2 — lighting & signal triggers (engine-front ↔ dash)
//   BH3 — rear loom (engine-front ↔ rear)
//   BH4 — front clip: PDM + front lamps, blinkers & horn (detaches from main loom)
//
// The reality (surfaced on the BOM page): the crossings need MORE than three
// 12-way plugs, so a couple of extra GT 280 pairs are required — or step up to
// a larger bulkhead connector. The split below respects the 12-way limit.
// ===========================================================================

const WAYS = 12;

interface LogicalBulkhead {
  id: string;
  name: string;
  zoneA: ZoneId;
  zoneB: ZoneId;
  purpose: string;
  /** Connector family. "gt280" = big 12-way bulkhead, 2.8 mm tab, GT 280
   *  terminals (default — used for the main-harness bulkheads bh1-bh4 and
   *  high-current boundaries em1/fc). "gt150" = smaller 1.5 mm tab GT 150
   *  series, signal-only (≤10 A per cavity, 24-18 AWG) — used for boundary
   *  connectors that carry no load currents (dl dim-adapter, sw3 switch
   *  cluster). "cluster" = TBD low-current generic. */
  family?: "gt280" | "gt150" | "cluster";
  /** Cavities in this connector. Defaults to the 12-way GT 280; clusters size to fit. */
  ways?: number;
  /** How many physical plug pairs this bulkhead is planned to use. Default 1 —
   *  most bulkheads should fit in a single connector. Multi-plug bulkheads
   *  (currently just bh1, planned as 2 × 10-way) must declare it explicitly so
   *  the model-integrity test catches overflow into an extra plug as a
   *  refactor regression. */
  expectedPlugs?: number;
  /** Optional GROUP this bulkhead belongs to. Multiple logical bulkheads can
   *  share the same group id when they constitute ONE conceptual connection
   *  that's been physically split for assembly reasons — e.g. the firewall
   *  is logically one big dashboard↔engine connector, split across bh1+bh2
   *  for handling. The module-page visualization collapses grouped bulkheads
   *  to a single box keyed by the group id; the build sheets + wire schedule
   *  + pin layouts still reference each bulkhead individually since they ARE
   *  separate physical plugs. See `connectorGroups` below for group metadata.
   */
  partOf?: string;
}

/** Logical connector groups — multiple physical bulkheads that represent one
 *  conceptual connection. The diagram collapses them; everything else (BOM,
 *  wire schedule, pin layouts, build sheet) keeps the per-bulkhead detail.
 */
export const connectorGroups: { id: string; name: string; memberIds: string[]; purpose: string }[] = [
  {
    id: "firewall",
    name: "Firewall (engine ↔ dashboard)",
    memberIds: ["bh1", "bh2"],
    purpose:
      "The single conceptual connection between the engine loom and the dashboard loom — split across multiple physical plug pairs for ease of handling, but treated as ONE connector in the visualization so the diagram doesn't show two boxes for what's structurally one boundary. Members ride through the same firewall hole(s) and disconnect together when separating the dash from the engine loom. FUTURE UPGRADE PATH: replace the bh1+bh2 GT 280 pair with a single round bayonet-coupled Amphenol DuraMate AHDM 24-47 (~$160 all-in, 47-pin native mixed-gauge, 42 mm panel hole) — see FUSE-RELAY-LAYOUT.md § Future upgrade path. The grouping mechanism here keeps the diagram clean today and adapts cleanly when the swap lands (drop bh1/bh2, add one new logical bulkhead, keep the group with one member OR drop the group entirely).",
  },
];

const groupByMember = new Map<string, string>();
for (const g of connectorGroups) for (const m of g.memberIds) groupByMember.set(m, g.id);

/** Returns the group id if this bulkhead belongs to one, otherwise the id itself.
 *  Used by the diagram-topology helper to collapse split-for-assembly connector
 *  pairs into a single visual box. */
export const groupOf = (bulkheadId: string) => groupByMember.get(bulkheadId) ?? bulkheadId;
/** Is this id a connector-group id (as opposed to an individual bulkhead)? */
export const isConnectorGroup = (id: string) => connectorGroups.some((g) => g.id === id);

export const logicalBulkheads: LogicalBulkhead[] = [
  {
    id: "bh1",
    name: "Firewall — power & motor outputs (GT 280)",
    zoneA: "engine-rear",
    zoneB: "dash",
    family: "gt280",
    ways: 12,
    expectedPlugs: 1,
    partOf: "firewall",
    purpose:
      "Power-side firewall crossing — GT 280 sealed pair carries the medium + high gauge wires (1 mm² and up). Today: 8 wires (6 medium + 2 high) = ignition feed, wiper motor outputs (LOW + PARK + HIGH), washer module supply, headlight switch constant feed, interior light feed, accessory feed, heater-fan high-current output. Reduced from 2× 12-way to 1× 12-way 2026-06-01 by moving all signal + low gauge wires to bh2 (now GT 150). 8/12 used, 4 spare.",
  },
  {
    id: "bh2",
    name: "Firewall — signal triggers & sender signals (GT 150)",
    zoneA: "engine-front",
    zoneB: "dash",
    family: "gt150",
    ways: 14,
    expectedPlugs: 2,
    partOf: "firewall",
    purpose:
      "Signal-side firewall crossing — GT 150 sealed pair carries the signal + low gauge wires (≤0.75 mm²). Today: 26 wires (23 signal + 3 low) = relay-coil triggers from dash switches (hl-lo, hl-hi, turn L/R, fan, horn, wiper LOW/HIGH triggers, ignition-main trigger, starter trigger, fog trigger), sender signals (temp, oil pressure, oil warn, low fuel), charge-lamp + Veglia fuel-gauge bi-metal loop, hazard switch feed, sw3 cluster supply, gauge +12V daisy supply, O2 signal, PARK override pair. Refactor 2026-06-01: switched from GT 280 to GT 150 (lighter, cheaper for signal wires) + bumped from 12-way to 14-way to give 28 cavities (26 used, 2 spare) across 2 pairs.",
  },
  {
    id: "bh3",
    name: "Rear loom",
    zoneA: "engine-front",
    zoneB: "rear",
    ways: 12,
    purpose: "To the boot: tail, brake, rear turn, plate, reverse, fuel pump, tank sender (Veglia bi-metal loop = 2 wires) + rear PARK key-off override leg. 9 pins used in a 12-way after the 2026-05-31 Veglia bi-metal fuel-gauge refactor (was 8-way fully populated; adding the second fuel-loop wire pushed it past 8). 3 spare cavities give breathing room for any future rear-loom addition. The owned 8-way GT 280 pair (15326655 + 15326654) becomes a spare since bh3 now uses 12-way (15326915 + 15326910) instead.",
  },
  {
    id: "sb-fuel",
    name: "Fuel-pump service break (2-way GT 280, in the boot)",
    zoneA: "rear",
    zoneB: "rear",
    family: "gt280",
    ways: 2,
    purpose: "Sealed inline plug at the electric fuel pump, so the pump unplugs for replacement instead of being cut out. Pin 1 = pump feed (FUEL.FEED, 2.5 mm²), pin 2 = pump ground (FUEL.GND). Owner decision 2026-12-01 (#32): the ONLY service break — the brake switch, reverse switch and front turn lamps unplug at their own spade terminals.",
  },
  {
    id: "bh4",
    name: "Front clip — lamps + horn (fed from the front-RTMR + relays in main-loom)",
    zoneA: "engine-rear",
    zoneB: "engine-front",
    ways: 12,
    purpose:
      "Front-of-car lamps + horns unplug here. Carries the front-RTMR beam outputs (rly-low.87 + rly-high.87) forward to the headlights + the fog output (rly-fog.87), plus turn-relay outputs ×2 + horn-relay output + the single merged front-position feed. Piggybacks keep the pin count down: one front-position feed (RH jumpers off LH), the RH fog + parking lamps jumper off the LH, and the side repeaters jumper off the front indicators. The front-clip ground trunk is a separate heavy cable, not through BH4. Notes: the PARK key-off override is NO LONGER a separate leg here — F5 (2026-07-27) merged it into the position feed at jct-park-front engine-side, so only the one merged feed crosses; and the main-beam tell-tale does NOT cross BH4 (re-routed dash-side 2026-06-01). The PDM was replaced by the owned non-bussed front RTMR (2026-07-27), clustered with the two RTMRs + battery in the LH fender — BH4 is the loom→front-lamps umbilical. (Bumped from 8-way to 12-way during the 2026-05 headlight refactor after w-park-override-fr was added.)",
  },
  {
    id: "em1",
    name: "Engine-management interface (chassis loom ↔ engine pigtails / future K6+ kit)",
    zoneA: "engine-front",
    zoneB: "engine-rear",
    ways: 12,
    expectedPlugs: 1,
    purpose:
      "Engine-bay boundary connector — the single light-signal interface between the chassis loom and whatever engine is fitted. Today (Nord) carries 8 active pins: ignition feed + ground + tach + temp signal/ground + oil signal + oil warning + alt D+ + starter solenoid trigger. Future (155 TS + Alfaholics K6+ kit) carries the same 8 active pins to equivalent terminals inside the kit's universal loom, plus optionally lights up pins 10-12 (ECU fan trigger / CTS pass-through / spare). Pin assignment is identical for both engines — only the engine-side pigtail destinations differ. Heavy cables (alt B+, starter B+, alt case ground) bypass EM1 entirely as direct stud-mount terminations. See ARCHITECTURE.md for the full pin map.",
  },
  // dl connector REMOVED 2026-05-31 (task #38): the dim-adapter sub-module
  // was dropped earlier and instr-pwm is now a plain dashboard component.
  // The dl service-break was the dim-adapter's boundary — without that
  // boundary it served no purpose. Direct dash-internal wires from
  // sw-instr to instr-pwm replace it. Bypass mode (no PWM = jumper
  // instr-pwm.in to instr-pwm.out) is documented in the instr-pwm note.
  {
    id: "fc",
    name: "Fan-adapter interface (mates with dashboard loom)",
    zoneA: "dash",
    zoneB: "dash",
    ways: 4, // 4-way GT 280 housing, pin 4 plugged (2026-12-01, #25): the only GT 280 sealed pair with checked PNs (parts.ts fan-adapter entry). 3 pins used.
    expectedPlugs: 1,
    purpose:
      "Boundary connector between the dashboard loom and the heater-fan adapter. The heater fan + adapter live ON the cabin side of the firewall (the heater box is mounted to the firewall from the inside), so fc mates with the dashboard loom — moved 2026-05-31 from a direct engine-loom interface to a dash-loom interface. Cross-firewall traffic (fan power feed from rly-fan in the engine bay) rides the dashboard loom across bh2 to reach fc. 3-way GT 280 sealed pair — same in-family as the existing bulkhead plugs, uses the same GT 280 terminals + seals you already own. 3 pins on the chassis side: pin 1 = gated 12V (~15 A from Bussmann rly-fan); pin 2 = ground (motor return + coil ground); pin 3 = HIGH-position signal (low current). Today's adapter (3-wire fan = GND + HIGH winding + LOW winding) contains a single SPDT: LOW is the SPDT's default position (absence of the pin-3 HIGH signal), so no separate LOW-signal pin is needed. Reduced from 4-pin to 3-pin 2026-06-01 (the speculative pin-4 LOW/4-wire-smart-fan provision was dropped); connector def + BOM reconciled to 3-way 2026-07-27 (F3). Swapping to a 2-wire fan: build an adapter using only pins 1+2 and capping pin 3. TPA optional but recommended for vibration. PN PHYSICAL-TODO: confirm an exact 3-way GT 280 sealed PN with a high-current terminal + cable seal for pin 1 before crimping.",
  },
  {
    id: "g-tach-c",
    name: "Tach gauge connector (Veglia multi-function housing — tach + oil gauge + oil warning lamp)",
    zoneA: "dash",
    zoneB: "dash",
    family: "gt150",
    ways: 8,
    expectedPlugs: 1,
    purpose:
      "Service-break for the Veglia tach housing. 7 active pins + 1 spare (8-way is a standard GT 150 size; 7-way isn't). Pins: 1=gnd, 2=ill in, 3=oil-pressure signal, 4=+12V in, 5=oil-pressure-warning ground (from sw-oillight), 6=ill out (pass-through), 7=+12V out (pass-through). Inside the housing, the in/out pin pairs (2+6, 4+7) BOTH crimp onto the same vintage spade on the gauge (ill spade for 2+6, +12V spade for 4+7) — that's how the daisy continues without violating GT 150's single-wire-per-cavity rule on the loom side. Same pattern across all gauge modules. KEEP — loop-through daisy is DELIBERATE (simplification review F4b, 2026-07-27, considered + declined): because the daisy passes THROUGH each connector, unplugging one gauge drops power+backlight to the gauges downstream of it — but that's a non-issue here: the 5 main gauges (tach/speedo/fuel/temp) are permanently installed (chain never broken in practice), the AFR/O2 gauge is the daisy TERMINUS (nothing downstream of it), and a loopback jumper at a connector bridges the daisy in ~30 s if a main gauge ever must run unplugged. Moving the daisies to a loom-side bus for true per-gauge independence was DECLINED — an intricate rewire (splices move into the loom) for a benefit rarely needed on a permanently-installed cluster.",
  },
  {
    id: "g-speedo-c",
    name: "Speedo gauge connector (Veglia multi-function housing — speedo + GENERAT + RISCALD)",
    zoneA: "dash",
    zoneB: "dash",
    family: "gt150",
    ways: 8,
    expectedPlugs: 1,
    purpose:
      "Service-break for the Veglia speedo housing. 7 active pins + 1 spare. Pins: 1=gnd, 2=ill in (from tach pin-6), 3=RISCALD signal, 4=GENERAT signal, 5=+12V in (from tach pin-7), 6=ill out (to fuel), 7=+12V out (to fuel — first time the +12V daisy continues past the warning-lamp cluster). Same in/out spade-sharing pattern as g-tach-c: pin-2+pin-6 land on the housing's ill spade, pin-5+pin-7 land on the shared +12V spade (where wl-charge.+ lives).",
  },
  {
    id: "g-fuel-c",
    name: "Fuel gauge connector (Veglia bi-metal housing — fuel + wl-fuel)",
    zoneA: "dash",
    zoneB: "dash",
    family: "gt150",
    ways: 8,
    expectedPlugs: 1,
    purpose:
      "Service-break for the Veglia bi-metal fuel gauge housing. 8 active pins, no spare: 1=gnd, 2=low-fuel sig (in from snd-fuel.lo via bh3+bh1), 3=ill in (from speedo.6), 4=+12V in (from speedo.7), 5=heater-loop OUT (to snd-fuel.in via bh1+bh3), 6=heater-loop BACK (from snd-fuel.out via bh3+bh1), 7=+12V out (to g-temp), 8=ill out (to g-temp.ill). Same loop-through pattern as the other gauge connectors. wl-fuel mountedIn g-fuel; its +12V side taps the housing's shared +12V spade where pin-4 + pin-7 also land.",
  },
  {
    id: "g-temp-c",
    name: "Coolant gauge connector (Veglia bi-metal temp gauge)",
    zoneA: "dash",
    zoneB: "dash",
    family: "gt150",
    ways: 6,
    expectedPlugs: 1,
    purpose:
      "Service-break for the coolant-temp gauge housing. 6 active pins, no spare: 1=gnd, 2=ill in (from fuel.8), 3=+12V in (from fuel.7), 4=coolant sender signal (from em1.pin-4 via bh1), 5=ill out (to afr.2), 6=+12V out (to afr.3). Same loop-through pattern as other gauge connectors.",
  },
  {
    id: "g-afr-c",
    name: "AFR gauge connector (end of cluster daisy)",
    zoneA: "dash",
    zoneB: "dash",
    family: "gt150",
    ways: 4,
    expectedPlugs: 1,
    purpose:
      "Service-break for the AFR gauge. 4 active pins, no spare: 1=gnd, 2=ill in (from temp.5), 3=+12V in (from temp.6), 4=O2 signal (from o2-sensor via em1+bh1). Terminus of the cluster ill + +12V daisies — no pass-through pins. Smallest standard GT 150 size.",
  },
  {
    id: "wa",
    name: "Washer-adapter interface (chassis loom ↔ self-contained washer module)",
    zoneA: "dash",
    zoneB: "dash",
    family: "gt150",
    ways: 4,
    expectedPlugs: 1,
    purpose:
      "4-pin GT 150 (was 2-pin until foot-pump-trigger-out leg added). pin-1 = +12V supply (ign-fused via f-ign-4 — own fuse since design review M2, decoupled from the wiper fuse f-ign-5), pin-2 = ground, pin-3 = optional foot-pump trigger OUT (mirrors washer-pump-switch state — hot when pressed), pin-4 = spare. Variable-build modularity: cap pin-3 if you only want the washer; bring it out if you want foot-press to also kick the wiper LOW relay (one-cycle behavior via the motor's self-park).",
  },
  {
    id: "sw3",
    name: "3-way switch cluster connector (mates with dashboard loom)",
    zoneA: "dash",
    zoneB: "dash",
    family: "gt150",
    ways: 10,
    expectedPlugs: 1,
    purpose:
      "Service-break between the dashboard loom and the 3-switch bracket (wipers / instrument-lights / heater-fan). Switches mount on the dash; sw3 mates with the dashboard loom. All 10 pins active: 1=+12V in, 2=Inst ON (from sw-instr.dim, hot at both non-off detents), 3=Fog trigger (from sw-instr top detent → rly-fog.86), 4=Wiper LOW, 5=Wiper HIGH, 6=Heater gate (from sw-heaterfan.low → rly-fan), 7=Heater HIGH-only (to fc), 8=+12V out to sw-turn, 9=RISCALD (from sw-heaterfan.low, dash-only output to g-speedo-c), 10=Foot-pump → wiper-LOW trigger merge (joins sw-wiper.low spade inside the cluster). The cumulative Lucas 31788 switches produce the ON/gate signal directly at their first detent — the sw3 diode-ORs were removed 2026-07-27 (F1), so each pin carries exactly 1 wire and there are NO diodes/junctions in the bracket. GT 150 sealed pair — 1.5 mm tab series, signal-only, ≤10 A per cavity. (PNs TBD per PHYSICAL-TODO.)",
  },
];

function chunk<T>(arr: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

// Build the physical connectors by splitting each logical bulkhead into 12-way plugs.
export const connectors: ConnectorGroup[] = logicalBulkheads.flatMap((lb) => {
  const lbWires = wires.filter((w) => w.via?.includes(lb.id));
  const family = lb.family ?? "gt280";
  const ways = lb.ways ?? WAYS;
  // Cavity order comes from PIN_LOCK (alfa-harness#24), not from the order of
  // wires.ts. A crossing wire missing from the lock is appended after it so the
  // site still renders — the pin-lock test fails until it gets a real cavity.
  // A null entry is a plugged cavity: it keeps its number and holds no wire.
  const byId = new Map(lbWires.map((w) => [w.id, w]));
  const lock = PIN_LOCK[lb.id] ?? [];
  const ordered: (typeof lbWires[number] | null)[] = [
    ...lock.map((id) => (id ? byId.get(id) ?? null : null)),
    ...lbWires.filter((w) => !lock.includes(w.id)),
  ];
  const groups = chunk(ordered, ways);
  // PN sourcing per family. gt280 uses our verified 12-way bulkhead PNs (the
  // PN-by-size table for other sizes is below). gt150 is TBD across the
  // board — PNs are confirmed at order time. cluster is generic-TBD.
  const partRefs = (() => {
    if (family === "gt280") return { m: "15326915", f: "15326910" };
    if (family === "gt150") return { m: `(GT 150 ${ways}-way sealed male — PN TBD)`, f: `(GT 150 ${ways}-way sealed female — PN TBD)` };
    return { m: "(small 9–12-way connector — TBD)", f: "(small 9–12-way connector — TBD)" };
  })();
  return groups.map((groupWires, gi) => ({
    id: groups.length > 1 ? `${lb.id}-${gi + 1}` : lb.id,
    name: groups.length > 1 ? `${lb.name} (plug ${gi + 1}/${groups.length})` : lb.name,
    ways,
    partRefMale: partRefs.m,
    partRefFemale: partRefs.f,
    zoneA: lb.zoneA,
    zoneB: lb.zoneB,
    purpose: lb.purpose,
    family,
    pins: groupWires.flatMap((w, i) =>
      w
        ? [{
            pin: i + 1,
            wireLabel: w.label,
            signal: w.name,
            reserved: w.future,
            color: w.color,
          }]
        : [],
    ),
  }));
});

/** How many GT 280 12-way bulkhead pairs the design needs (vs the 3 owned). Only GT 280 family counts. */
export const connectorPairsNeeded = connectors.filter((c) => c.family === "gt280").length;
export const connectorPairsOwned = 3;

// ---------------------------------------------------------------------------
// Connector shopping — housings by size, as matched MALE + FEMALE pairs so the
// gender can never be got wrong (you buy one of each PN per pair). Bulkhead /
// cluster counts are DERIVED from the connector groups above; the two gauge
// 6-ways are device-side, added explicitly. Mouser PN = "829-" + the Aptiv PN.
// ---------------------------------------------------------------------------
export const GT280_PN: Record<number, { m: string; f: string }> = {
  2: { m: "15326678", f: "13518845" },  // sealed 2-way, both black. Aptiv catalog: 15326678 "Mates to: 15326677, 13518845" (read 2026-12-01). 13518847 (the old male here) does not exist in the Aptiv catalog; Mouser stock unverified — Waytek had both  // sealed 2-way (was 15326678 / 15326679 — current PNs verified Custom Connector Kits 2026-05-29)
  4: { m: "15326633", f: "13521459" },  // 4-way GT 280 sealed: male BLK 15326633 + female MULTI 13521459 (parts.ts; 13521461 is a 2-way). Dry-fit before crimping (PHYSICAL-TODO).
  6: { m: "15326640", f: "13521467" },
  8: { m: "15326655", f: "15326654" },
  10: { m: "15326661", f: "15326660" },
  12: { m: "15326915", f: "15326910" },
};
const SIZE_USE: Record<number, string> = {
  2: "Service-break connectors at engine-bay devices (brake switch, fuel pump, reverse switch) + spares for front turn signals + side repeaters. Lets you unplug + replace any of these without cutting/recrimping. (snd-temp's 2-way dropped 2026-07-27 F6 — sender is case-grounded behind em1.)",
  3: "(unused since 2026-12-01 — fc moved to a 4-way GT 280 housing with pin 4 plugged, #25.)",
  4: "FC fan-adapter boundary — 4-way GT 280 sealed (15326633 BLK male + 13521459 MULTI female), 3 pins used, pin 4 plugged. Dry-fit the pair before crimping (PHYSICAL-TODO).",
  6: "Speedo + tach gauge plugs (1 cavity blanked)",
  8: "(unused after Veglia bi-metal fuel-gauge refactor 2026-05-31 — BH3 bumped from 8-way to 12-way to fit the extra fuel-loop wire. The owned 8-way pair (15326655/54) is now a spare. BH4 also uses 12-way per existing config.)",
  10: "(unused — bh1 was 2× 10-way until 2026-05-31, bumped to 2× 12-way to fit wiper outputs + future washer-pump output. Owned 10-way pair kept as spare.)",
  12: "BH1 firewall power side (1 plug since 2026-06-01) · BH3 rear loom · BH4 front clip · EM1 engine boundary. (BH2 is 2× 14-way GT 150 since 2026-06-01 — see the GT 150 housing lines.)",
};
/** Owned housing pairs by size (across orders 77657766 + 280336112). */
export const OWNED_PAIRS: Record<number, number> = {
  6: 2,   // gauge connectors (speedo + tach) — 15326640 M + 13521467 F × 2
  8: 1,   // SPARE after 2026-05-31 Veglia refactor — bh3 was 8-way, now 12-way. Pair kept as a spare.
  10: 2,  // SPARE — bh1 was 2× 10-way until 2026-05-31, bumped to 2× 12-way. Owned pair kept on the shelf.
  12: 3,  // 15326915 M + 15326910 F × 3 on hand. Demand is DERIVED from the GT 280 groups (bh1 + bh3 + bh4 + em1 = 4 since bh2 moved to GT 150 on 2026-06-01) — buy 1.
  // 4: 0 — fan-adapter (fc connector) STILL TO BUY (13521461 + 13521459)
  // 2: 0 — service-break connectors STILL TO BUY (13518847 + 13518845 for fuel-pump only after engine-bay simplification)
};

export const mouserUrl = (mfgPn: string) => `https://www.mouser.com/c/?q=${mfgPn}`;

export interface ConnectorBuy {
  ways: number;
  pairsNeeded: number;
  pairsOwned: number;
  pairsToBuy: number;
  use: string;
  male: { mfgPn: string; mouserPn: string; url: string };
  female: { mfgPn: string; mouserPn: string; url: string };
}

export const connectorBom: ConnectorBuy[] = (() => {
  const need = new Map<number, number>();
  // Only count GT 280 family connectors here — cluster-family connectors
  // (sw3 today) use a smaller / different housing that isn't a GT 280 part.
  // (Without this filter, sw3's 10-way ways:10 was being charged against
  // the 10-way GT 280 stock — false-positive 'buy 1 more'.)
  for (const c of connectors) {
    // Skip non-GT-280 families. bh2 became GT 150 in the 2026-06-01 firewall
    // refactor; sw3, gauge connectors, wa are all GT 150 too.
    if (c.family !== "gt280") continue;
    // `connectors` is already exploded one-entry-per-physical-plug by the
    // flatMap above (chunks wires into `ways`-sized groups), so each entry
    // here is one physical plug pair.
    need.set(c.ways, (need.get(c.ways) ?? 0) + 1);
  }
  // The two "device-side gauge 6-ways" were removed 2026-12-01 (audit N11,
  // #31): the gauges moved to GT 150 plugs on 2026-06-01, and the two owned
  // 6-way GT 280 pairs are spares.
  need.set(12, (need.get(12) ?? 0) + 1); // EM1 engine-bay boundary (12-way): pin-level model in components.ts, no longer auto-derived via via:em1 since the refactor 2026-05-29. Manual +1 keeps the connector BOM accurate.
  need.set(4, (need.get(4) ?? 0) + 1); // fc is a 4-way GT 280 (pin 4 plugged) since 2026-12-01 (#25); was 3-way with no checked PN. Old note: FC fan-adapter boundary (3-way GT 280): pin-level model in components.ts; wires terminate AT fc rather than passing via, so the auto-derivation misses it. Manual +1 keeps the connector BOM accurate. Was 4-way; reconciled to 3-way 2026-07-27 (F3) — the fc component + connector are both 3-pin now.
  // dl (4-way) dropped 2026-05-31 — dim-adapter sub-module gone.
  // The manual +3 2-way GT 280 (brake, reverse, fuel pump) was removed 2026-12-01
  // (#32): the fuel-pump break is now the sb-fuel bulkhead above, derived like
  // every other plug, and the switches unplug at their own spades. Old note: // Service-break 2-way GT 280 (×3 build): sw-brake, sw-reverse, fuel-pump. snd-temp's 2-way DROPPED 2026-07-27 (F6): it's a 1-wire case-grounded sender BEHIND em1, and engine-nord explicitly decided no inline service-breaks at engine sensors (the whole pigtail unplugs at em1) — so a 2-way for a 1-wire device there was a contradiction. sw-brake/sw-reverse are 2-terminal switches that could also lose their 2-ways (they disconnect at their own spades), but their under-car sealed breaks are defensible — kept for now.
  const mk = (p: string) => ({ mfgPn: p, mouserPn: `829-${p}`, url: mouserUrl(p) });
  return [...need.keys()]
    .sort((a, b) => b - a)
    .map((ways) => {
      const pn = GT280_PN[ways];
      const pairsNeeded = need.get(ways)!;
      const pairsOwned = OWNED_PAIRS[ways] ?? 0;
      return {
        ways,
        pairsNeeded,
        pairsOwned,
        pairsToBuy: Math.max(0, pairsNeeded - pairsOwned),
        use: SIZE_USE[ways] ?? "",
        male: pn ? mk(pn.m) : { mfgPn: `TBD (${ways}-way GT 280 sealed male)`, mouserPn: "", url: "" },
        female: pn ? mk(pn.f) : { mfgPn: `TBD (${ways}-way GT 280 sealed female)`, mouserPn: "", url: "" },
      };
    });
})();


/** Empty cavities that need a sealing plug, per connector family: every
 *  connector half (both halves), ways × plugs minus the cavities with an ACTIVE
 *  wire. A cavity reserved for a future wire is plugged until it is used.
 *  Derived 2026-12-01 (#31) — the GT 280 plugs were on no list. */
export function cavityPlugsNeeded(): Record<"gt280" | "gt150", { cavities: number; byConnector: Record<string, number> }> {
  const out = { gt280: { cavities: 0, byConnector: {} as Record<string, number> }, gt150: { cavities: 0, byConnector: {} as Record<string, number> } };
  for (const lb of logicalBulkheads) {
    const fam = lb.family ?? "gt280";
    if (fam !== "gt280" && fam !== "gt150") continue;
    const ways = lb.ways ?? WAYS;
    const plugs = connectors.filter((c) => c.id === lb.id || c.id.startsWith(`${lb.id}-`));
    const comp = allComponents.find((c) => c.id === lb.id);
    let used: number;
    let nPlugs: number;
    if (plugs.some((p) => p.pins.length)) {
      nPlugs = plugs.length;
      used = plugs.reduce((n, p) => n + p.pins.filter((x) => !x.reserved).length, 0);
    } else if (comp) {
      nPlugs = 1;
      used = comp.terminals.filter((t) => wires.some((w) => !w.future && ((w.from.component === comp.id && w.from.terminal === t.id) || (w.to.component === comp.id && w.to.terminal === t.id)))).length;
    } else continue;
    const perHalf = Math.max(0, ways * nPlugs - used);
    if (!perHalf) continue;
    out[fam].byConnector[lb.id] = perHalf * 2;
    out[fam].cavities += perHalf * 2;
  }
  return out;
}
