import crop from '../../docs/brass-world/phase-2-1/GEOGRAPHIC_CROP_VALIDATION.json';
import { greyhavenTerrainFrame, type TerrainPoint } from './greyhaven-terrain-frame';

type CropRoute = keyof typeof crop.geography.routes;
type WaterSegment = { id: CropRoute; points: TerrainPoint[]; startNode: string; endNode: string };

const point = ([x, z]: number[]): TerrainPoint => [x, z];

function readSegment(id: CropRoute): WaterSegment {
  const { crop_edges: edges, source } = crop.geography.routes[id];
  const points = [point(edges[0].local_xz[0])];
  for (const edge of edges) {
    const first = edge.local_xz[0];
    const previous = points[points.length - 1];
    if (first[0] !== previous[0] || first[1] !== previous[1]) throw new Error(`Disconnected crop segment ${id}`);
    points.push(point(edge.local_xz[1]));
  }
  return { id, points, startNode: source.start_node, endNode: source.end_node };
}

function join(first: WaterSegment, second: WaterSegment, via: string) {
  const a = first.points[first.points.length - 1];
  const b = second.points[0];
  if (first.endNode !== via || second.startNode !== via || a[0] !== b[0] || a[1] !== b[1]) {
    throw new Error(`Waterway does not join at ${via}`);
  }
  return [...first.points, ...second.points.slice(1)];
}

const canalSegments = [readSegment('canal-lower-calder-01'), readSegment('canal-lower-calder-02')] as const;
const riverSegments = [readSegment('river-calder-05'), readSegment('river-calder-06')] as const;
const basin = crop.geography.points['basin-greyhaven'];
const lock = crop.geography.points['lock-greyhaven-control'];
const riverReach = crop.geography.points['node-river-reach-greyhaven'];
const [basinX, basinZ] = canalSegments[1].points[0];

if (basin.local_xz[0] !== basinX || basin.local_xz[1] !== basinZ) {
  throw new Error('Basin does not match its frozen canal node');
}

export type GreyhavenWaterwaysFrame = {
  bounds: readonly [TerrainPoint, TerrainPoint];
  groundY: number;
  canal: readonly TerrainPoint[];
  river: readonly TerrainPoint[];
  basinIndex: number;
  basin: { id: string; nodeId: string; point: TerrainPoint };
  lock: { id: string; segmentId: string; point: TerrainPoint };
};

export const greyhavenWaterwaysFrame = {
  bounds: greyhavenTerrainFrame.bounds,
  groundY: greyhavenTerrainFrame.surfaceY,
  canal: join(...canalSegments, basin.source.node_id),
  river: join(...riverSegments, riverReach.source.id),
  basinIndex: canalSegments[0].points.length - 1,
  basin: { id: basin.source.id, nodeId: basin.source.node_id, point: point(basin.local_xz) },
  lock: { id: lock.source.id, segmentId: lock.source.on_segment, point: point(lock.local_xz) },
} as const satisfies GreyhavenWaterwaysFrame;
