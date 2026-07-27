// Inline fuses — fuses that live on a wire rather than inside a fuse block.
// Used for the heavy battery-side protection on the main feeds (MIDI / MEGA
// at the battery + terminal). These don't fit the fuses.ts model (which
// assumes every fuse occupies a position in a Bussmann RTMR or PDM block).
//
// Rendered as inline rectangle icons on the wire path in the circle module
// diagram (similar to diodes-as-circles). Hover shows rating + purpose +
// recommended part.

export interface InlineFuse {
  id: string;
  name: string;
  /** Continuous current rating in amps. */
  ratingA: number;
  /** Wire ID this fuse sits inline on. */
  onWire: string;
  purpose: string;
  /** Suggested part — manufacturer + PN, mounting note. */
  suggestion?: string;
}

export const inlineFuses: InlineFuse[] = [
  {
    id: "f-bat-main",
    name: "Battery → RTMR-const main feed (MEGA)",
    ratingA: 80,
    onWire: "w-bat-main",
    purpose: "Protects the heavy battery-to-RTMR-const main feed at the battery + terminal. Without this fuse, a short anywhere along this cable could melt the harness or start a fire. Sized for the worst-case sum of all constant-bus loads PLUS the entire ignition bus (rly-ignmain's common feeds off the constant bus via w-ignmain-30) — horns + brake + hazard + interior + HL-switch + ign-switch + the full ign-bus draw (coil, instruments, wipers, fuel, position, low-beam). Reconciled 70 A → 80 A (design review M6) to match the main-loom build sheet's stated 80 A constant feed; the 16 mm² 'main' cable (100 A ampacity) carries it with margin.",
    suggestion: "MEGA 80 A (Littelfuse 0298080.ZXEH). Mounts in an inline MEGA holder at the battery + terminal.",
  },
  {
    id: "f-front-main",
    name: "Battery → front-RTMR main feed (MIDI)",
    ratingA: 40,
    onWire: "w-front-main",
    purpose: "Protects the heavy battery-to-front-RTMR input cable at the battery + terminal. The front RTMR (owned non-bussed unit that replaced the PDM 2026-07-27) houses the headlight + fog relays and their output fuses; this is the upstream catch-all.",
    suggestion: "MIDI 40 A (Littelfuse 0997040.WXN). Mounts in an inline MIDI holder at the battery + terminal.",
  },
  {
    id: "f-alt-b",
    name: "Alternator B+ → battery charge line (MEGA)",
    ratingA: 80,
    onWire: "w-alt-b",
    purpose: "Protects the heavy alternator-B+-to-battery charge cable at the battery + terminal (design review M6 — was only a wire-note before, unmodelled, so any BOM derived from inlineFuses under-counted the third MIDI/MEGA holder the main-loom build sheet calls for). A short on the charge cable is a fire path; the fuse also stops the battery back-feeding a faulted alternator. Sized just above peak alternator output (~55–70 A) on the 16 mm² 'main' cable (100 A ampacity).",
    suggestion: "MEGA 80 A (Littelfuse 0298080.ZXEH). Third holder on the same battery-post bracket as f-bat-main (80 A) + f-front-main (40 A).",
  },
];
