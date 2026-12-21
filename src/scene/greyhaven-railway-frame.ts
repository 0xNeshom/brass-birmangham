import crop from '../../docs/brass-world/phase-2-1/GEOGRAPHIC_CROP_VALIDATION.json';
import { greyhavenTerrainFrame, type TerrainPoint } from './greyhaven-terrain-frame';

export const GREYHAVEN_RAIL_IDS = ['rail-basin-trunk-03', 'rail-basin-trunk-04'] as const;
const node = crop.geography.points['node-rail-station-greyhaven'];
const station = crop.geography.points['station-greyhaven'];
const segments = GREYHAVEN_RAIL_IDS.map((id) => crop.geography.routes[id]);
const point = ([x, z]: number[]): TerrainPoint => [x, z];
const [first, second] = segments;
if (first.source.end_node !== node.source.id || second.source.start_node !== node.source.id
  || station.source.node_id !== node.source.id || station.local_xz.some((v, i) => v !== node.local_xz[i])) {
  throw new Error('Greyhaven station anchor does not match both railway segments');
}

const centerline: TerrainPoint[] = [point(first.crop_edges[0].local_xz[0])];
for (const { crop_edges } of segments) {
  for (const { local_xz: [a, b] } of crop_edges) {
    if (centerline[centerline.length - 1].some((v, i) => v !== a[i])) {
      throw new Error('Frozen rail edges are not contiguous');
    }
    centerline.push(point(b));
  }
}
const stationIndex = first.crop_edges.length;
if (centerline[stationIndex].some((v, i) => v !== station.local_xz[i])) {
  throw new Error('Frozen rail joins do not coincide with the station');
}

export const greyhavenRailwayFrame = {
  centerline,
  stationIndex,
  station: { id: station.source.id, nodeId: node.source.id, point: point(station.local_xz) },
  bounds: greyhavenTerrainFrame.bounds,
  groundY: greyhavenTerrainFrame.surfaceY,
};

export type GreyhavenRailwayFrame = typeof greyhavenRailwayFrame;
