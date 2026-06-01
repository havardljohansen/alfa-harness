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
    name: "Battery → RTMR-const main feed (MIDI/MEGA)",
    ratingA: 70,
    onWire: "w-bat-main",
    purpose: "Protects the heavy battery-to-RTMR-const main feed at the battery + terminal. Without this fuse, a short anywhere along this cable could melt the harness or start a fire. Sized for the worst-case sum of all constant-bus loads (horns + parking lights + cabin lights + ignition bus draw via rly-ignmain).",
    suggestion: "MIDI 70 A (Littelfuse 0997070.WXN) or MEGA 80 A (Littelfuse 0298080.ZXEH). Mounts in an inline MIDI/MEGA holder at the battery + terminal.",
  },
  {
    id: "f-pdm-main",
    name: "Battery → PDM main feed (MIDI)",
    ratingA: 40,
    onWire: "w-pdm-main",
    purpose: "Protects the heavy battery-to-PDM input cable at the battery + terminal. PDM houses the headlight relays + their fuses; this is the upstream catch-all.",
    suggestion: "MIDI 40 A (Littelfuse 0997040.WXN). Mounts in an inline MIDI holder at the battery + terminal.",
  },
];
