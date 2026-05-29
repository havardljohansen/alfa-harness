/**
 * Approximate dimensions of the 1969 Alfa Romeo Giulia GT 1300 Junior
 * (model 10530 / 105.30 / 115.10). Factory specs:
 *   Length      4080 mm
 *   Width       1580 mm
 *   Height      1320 mm   (not used here — we model components as one z-plane)
 *   Wheelbase   2350 mm
 *   Track F     1320 mm
 *   Track R     1278 mm
 *   Front over. ~810 mm   (front-bumper to front-axle centreline)
 *   Rear over.  ~920 mm   (rear-axle centreline to rear bumper)
 *
 * The "scarpa" 105 has slightly more rear overhang than front; the front
 * axle sits at Y ≈ 810, the rear at Y ≈ 3160, leaving a 920 mm tail with
 * the spare-tyre well + tail-light panel.
 *
 * COORDINATE SYSTEM:
 *   Origin = front bumper centreline, ground plane.
 *   +X = passenger side (RH on LHD cars)
 *   -X = driver side (LH)
 *   +Y = aft (toward rear)
 *   -Y = forward of the bumper (not used)
 *
 * Approximate sub-region boundaries along the Y axis:
 *   0           — front bumper
 *   100-400     — grille / headlights / front turns + horns + parking lamps
 *   400-800     — radiator / front cross-member / front wheel arches
 *   800-1700    — engine bay (longitudinal engine + transmission)
 *   1700-1800   — firewall (RTMR plate, BH1/BH2, fc, em1, master cyl)
 *   1800-2150   — dashboard (gauges, switches, sw3 cluster behind, dl)
 *   2150-2900   — cabin (interior light, door switches, seats)
 *   2900-3500   — rear bulkhead → boot floor → fuel tank
 *   3500-4000   — boot / rear loom (fuel pump, plate, rear lights)
 *   4000-4080   — rear bumper
 *
 * SOURCE NOTE: Many component positions are approximations. The canonical
 * reference for exact body datum points is Alfa Romeo Body Shop Manual #1570
 * (1970), pages 13-14 — ~40-50 dimensions of "main unit attachments" — with
 * 9 variant-specific dimensions tabled for the six 105 sub-models. See the
 * PDF mirror at duettoinfo.com (page ~16 in the scan). Positions in
 * `positions.ts` should be refined against that diagram when physically
 * measuring the car.
 */
export const CAR_DIMENSIONS = {
  length: 4080,
  width: 1580,
  height: 1320,
  wheelbase: 2350,
  trackFront: 1320,
  trackRear: 1278,
  /** Y position of the front-axle centreline (mm from front bumper). */
  frontAxleY: 810,
  /** Y position of the rear-axle centreline. */
  rearAxleY: 810 + 2350, // = 3160
  /** Half-width — used to range-check component X coordinates. */
  halfWidth: 1580 / 2,
} as const;
