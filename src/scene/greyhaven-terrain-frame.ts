import crop from '../../docs/brass-world/phase-2-1/GEOGRAPHIC_CROP_VALIDATION.json';

export type TerrainPoint = readonly [east: number, south: number];
export type GreyhavenTerrainFrame = {
  bounds: readonly [TerrainPoint, TerrainPoint];
  districtEdge: readonly [TerrainPoint, TerrainPoint];
  surfaceY: number;
  baselineId: string;
};

function asPoint([east, south]: number[]): TerrainPoint {
  return [east, south];
}

const [min, max] = crop.transform.local_bounds_xz;
const [districtEdge] = crop.geography.region.crop_boundary_edges;
const [edgeStart, edgeEnd] = districtEdge.local_xz;

// Reuse the projected crop edges. The frozen source supplies no elevations here.
export const greyhavenTerrainFrame = {
  bounds: [asPoint(min), asPoint(max)],
  districtEdge: [asPoint(edgeStart), asPoint(edgeEnd)],
  surfaceY: 0,
  baselineId: crop.baseline_id,
} as const satisfies GreyhavenTerrainFrame;

export function sampleGreyhavenGround(east: number, south: number): number | undefined {
  const { bounds: [[west, north], [right, bottom]], surfaceY } = greyhavenTerrainFrame;
  return east >= west && east <= right && south >= north && south <= bottom ? surfaceY : undefined;
}
