// =============================================================================
// Locked cavity numbers and terminal gender per connector (alfa-harness#24).
// -----------------------------------------------------------------------------
// PIN_LOCK: the wire in each cavity of a bulkhead, in cavity order across its
// plugs (cavity N of plug P = index (P-1) * ways + N - 1). Until 2026-12-01 the
// cavity number was the wire's position in wires.ts, so adding or moving a wire
// renumbered every cavity after it — also on a plug already crimped. Now:
//   - a new wire that crosses a bulkhead fails the test until you give it a
//     cavity here (use a free one, or append);
//   - a removed wire leaves `null` (the cavity is plugged), so nothing shifts.
// Generated once from the order of 2026-12-01, so no planned number changed.
//
// FEMALE_TERMINALS_ON: the module whose half of the connector holds the FEMALE
// (socket) terminals. Rule: the side nearer the battery — the side that stays
// live when the connector is unplugged — gets the shrouded sockets, so a loose
// live plug cannot touch metal. Every connector has one entry; a test checks
// the module is really one of the two sides. UNVERIFIED: which Aptiv housing
// ("male" or "female" body) takes which terminal gender — check the Aptiv
// drawing before ordering housings (PHYSICAL-TODO).
// =============================================================================

import { moduleOf } from "./modules";

export const PIN_LOCK: Record<string, (string | null)[]> = {
  "sb-fuel": [
    /*  1 */ "w-fuel-feed",
    /*  2 */ "w-fuel-gnd",
  ],
  bh1: [
    /*  1 */ "w-fan-out",
    /*  2 */ "w-whigh-nc-low",
    /*  3 */ "w-wpark-out",
    /*  4 */ "w-whigh-out",
    /*  5 */ "w-acc-feed",
    /*  6 */ "w-hl-in",
    /*  7 */ "w-wa-feed",
    /*  8 */ "w-ign-30",
  ],
  bh2: [
    /*  1 */ "w-fan-trg",
    /*  2 */ "w-fog-trg",
    /*  3 */ "w-sw3-feed",
    /*  4 */ "w-whigh-trg",
    /*  5 */ "w-wlow-trg",
    /*  6 */ "w-em1-tsig-chassis",
    /*  7 */ "w-tell-out",
    /*  8 */ "w-em1-owl-chassis",
    /*  9 */ "w-em1-osig-chassis",
    /* 10 */ "w-wl-i",
    /* 11 */ "w-em1-altd-chassis",
    /* 12 */ "w-fuel-loop-back",
    /* 13 */ "w-fuel-loop-out",
    /* 14 */ "w-low-fuel-sig",
    /* 15 */ "w-haz-in",
    /* 16 */ "w-int-feed",
    /* 17 */ "w-hl-hi-trg",
    /* 18 */ "w-hl-lo-trg",
    /* 19 */ "w-park-override-fr",
    /* 20 */ "w-park-override-rear",
    /* 21 */ "w-horn-trg",
    /* 22 */ "w-ignmain-trg",
    /* 23 */ "w-start-trg",
    /* 24 */ "w-turnL-trg",
    /* 25 */ "w-turnR-trg",
    /* 26 */ "w-o2-sig",
  ],
  bh3: [
    /*  1 */ "w-turnR-rr",
    /*  2 */ "w-fuel-feed",
    /*  3 */ "w-fuel-loop-back",
    /*  4 */ "w-fuel-loop-out",
    /*  5 */ "w-low-fuel-sig",
    /*  6 */ "w-rev-out",
    /*  7 */ "w-brake-L",
    /*  8 */ "w-pos-rear-out",
    /*  9 */ "w-turnL-rr",
  ],
  bh4: [
    /*  1 */ "w-hl-hi-L",
    /*  2 */ "w-hl-lo-L",
    /*  3 */ "w-pos-front-out",
    /*  4 */ "w-fog-out-L",
    /*  5 */ "w-turnL-fr",
    /*  6 */ "w-horn-out",
    /*  7 */ "w-turnR-fr",
  ],
};

export const FEMALE_TERMINALS_ON: Record<string, string> = {
  bh1: "main-loom",
  bh2: "main-loom",
  bh3: "main-loom",
  bh4: "main-loom",
  em1: "main-loom",
  // In-module break: both halves are in rear-boot. Loom half female, pump half
  // male (INLINE_BREAKS below tells the schedule which is which).
  "sb-fuel": "rear-boot",
  fc: "dashboard",
  wa: "dashboard",
  sw3: "dashboard",
  "g-tach-c": "dashboard",
  "g-speedo-c": "dashboard",
  "g-fuel-c": "dashboard",
  "g-temp-c": "dashboard",
  "g-afr-c": "dashboard",
};

/** For connectors that are COMPONENTS (fixed pin-N terminals), the module on the
 *  DEVICE side. A wire whose other end is in that module lands on the device
 *  half; every other wire lands on the loom half. The loom half is the one
 *  named in FEMALE_TERMINALS_ON. */
/** Plugs whose cavity order must not change any more (crimped). Until a plug
 *  is listed here, scripts/gen-pin-lock.ts may re-order it by wire direction
 *  and a test checks that the order is the direction order. */
export const FROZEN_PLUGS = new Set<string>([]);

/** Breaks inside ONE module: the device whose pigtail holds the MALE half. */
export const INLINE_BREAKS: Record<string, string> = { "sb-fuel": "fuel-pump" };

export const DEVICE_SIDE: Record<string, string[]> = {
  em1: ["engine-nord", "engine-155ts"],
  fc: ["fan-adapter"],
  wa: ["washer-adapter"],
  sw3: ["switch-cluster"],
  "g-tach-c": ["g-tach-module"],
  "g-speedo-c": ["g-speedo-module"],
  "g-fuel-c": ["g-fuel-module"],
  "g-temp-c": ["g-temp-module"],
  "g-afr-c": ["g-afr-module"],
};


/** Terminal gender to crimp on the end of `wire` at `connector`, seen from the
 *  module whose schedule is open (`moduleId`, used for bulkheads crossed via). */
export function terminalGenderAt(
  wire: { from: { component: string }; to: { component: string }; module?: string },
  connector: string,
  moduleId: string,
): "female" | "male" | undefined {
  const femaleSide = FEMALE_TERMINALS_ON[connector];
  if (!femaleSide) return undefined;
  const device = DEVICE_SIDE[connector];
  if (!device) return femaleSide === moduleId ? "female" : "male"; // a bulkhead the wire crosses
  const other = wire.from.component === connector ? wire.to.component : wire.from.component;
  const otherModule = wire.module ?? moduleOf(other);
  return otherModule && device.includes(otherModule) ? "male" : "female";
}
