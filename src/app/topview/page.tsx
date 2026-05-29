import { TopViewDiagram } from "@/components/topview-diagram";
import { CAR_DIMENSIONS } from "@/data/harness/car-dimensions";

export default function TopViewPage() {
  return (
    <div className="space-y-5">
      <div className="no-print">
        <h1 className="text-xl font-bold">Top-view layout</h1>
        <p className="text-muted text-sm mt-0.5 max-w-3xl">
          Approximate 2D map of where every modelled component sits in the
          car — viewed from above. Driver&apos;s side on the left, front of car
          up. Filter by module to isolate a sub-loom, toggle wires to see
          spatial routing distance, hover a dot for coordinates.
        </p>
      </div>

      <div className="rounded-lg border bg-panel p-3 text-xs text-muted">
        <div className="font-semibold text-fg mb-1">Car reference</div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-0.5">
          <div>Length: {CAR_DIMENSIONS.length} mm</div>
          <div>Width: {CAR_DIMENSIONS.width} mm</div>
          <div>Wheelbase: {CAR_DIMENSIONS.wheelbase} mm</div>
          <div>Height: {CAR_DIMENSIONS.height} mm</div>
          <div>Track F: {CAR_DIMENSIONS.trackFront} mm</div>
          <div>Track R: {CAR_DIMENSIONS.trackRear} mm</div>
          <div>Front axle Y: {CAR_DIMENSIONS.frontAxleY} mm</div>
          <div>Rear axle Y: {CAR_DIMENSIONS.rearAxleY} mm</div>
        </div>
      </div>

      <TopViewDiagram />
    </div>
  );
}
