import type { TerrainPoint } from './greyhaven-terrain-frame';

type Vertex = { x: number; y: number; z: number };
export type WaterwayBounds = readonly [TerrainPoint, TerrainPoint];
export type WaterwayPart = 'canal' | 'basin' | 'river' | 'canalBanks' | 'riverBanks';
export type WaterwayMeshes = Record<WaterwayPart, number[]>;
type Station = { distance: number; center: TerrainPoint };
type Channel = {
  points: readonly TerrainPoint[];
  width: number;
  bankWidth: number;
  waterY: number;
  terrainY: number;
  bounds: WaterwayBounds;
  water: number[];
  banks: number[];
  basin?: { index: number; width: number; length: number; destination: number[] };
};

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function unit(a: TerrainPoint, b: TerrainPoint): TerrainPoint {
  const x = b[0] - a[0], z = b[1] - a[1];
  const length = Math.hypot(x, z);
  if (!length) throw new RangeError('Waterway segments must have positive length');
  return [x / length, z / length];
}

function clip(polygon: Vertex[], bounds: WaterwayBounds) {
  const [[west, north], [east, south]] = bounds;
  const constraints = [
    ['x', west, 1], ['x', east, -1], ['z', north, 1], ['z', south, -1],
  ] as const;
  for (const [axis, value, sign] of constraints) {
    const result: Vertex[] = [];
    for (let i = 0; i < polygon.length; i++) {
      const a = polygon[i];
      const b = polygon[(i + 1) % polygon.length];
      const aIn = (a[axis] - value) * sign >= 0;
      const bIn = (b[axis] - value) * sign >= 0;
      if (aIn) result.push(a);
      if (aIn !== bIn) {
        const t = (value - a[axis]) / (b[axis] - a[axis]);
        result.push({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), z: lerp(a.z, b.z, t), [axis]: value });
      }
    }
    polygon = result;
  }
  return polygon;
}

function normalY(a: Vertex, b: Vertex, c: Vertex) {
  return (b.z - a.z) * (c.x - a.x) - (b.x - a.x) * (c.z - a.z);
}

function stretchToCrop(row: Vertex[], center: TerrainPoint, tangent: TerrainPoint, bounds: WaterwayBounds) {
  const [x, z] = center;
  const [[west, north], [east, south]] = bounds;
  // Move the *cross-section* outside the crop before clipping. Off-axis ribbon
  // corners would otherwise stop short of the boundary at oblique crop exits.
  const onCrop = Math.min(Math.abs(x - west), Math.abs(x - east), Math.abs(z - north), Math.abs(z - south)) < 1e-8;
  if (!onCrop) return row;
  const stretch = 2 * Math.max(...row.map((point) => Math.hypot(point.x - x, point.z - z)));
  return row.map((point) => ({ ...point, x: point.x + tangent[0] * stretch, z: point.z + tangent[1] * stretch }));
}

function quad(dst: number[], a: Vertex, b: Vertex, c: Vertex, d: Vertex, bounds: WaterwayBounds) {
  for (const triangle of [[a, b, c], [b, d, c]]) {
    if (normalY(triangle[0], triangle[1], triangle[2]) < -1e-9) {
      throw new RangeError('Waterway width or basin transitions fold over a route bend');
    }
    const shape = clip(triangle, bounds);
    for (let i = 1; i + 1 < shape.length; i++) {
      const face = [shape[0], shape[i], shape[i + 1]];
      if (normalY(face[0], face[1], face[2]) > 1e-10) {
        for (const { x, y, z } of face) dst.push(x, y, z);
      }
    }
  }
}

function locate(stations: Station[], distance: number): Station {
  const at = stations.findIndex((p) => p.distance >= distance);
  if (at < 1) throw new RangeError('Basin transitions must fall inside the canal');
  const before = stations[at - 1], after = stations[at];
  const t = (distance - before.distance) / (after.distance - before.distance);
  return { distance, center: [lerp(before.center[0], after.center[0], t), lerp(before.center[1], after.center[1], t)] };
}

/** Build adjoining top faces along a centerline. Geometry remains in the provided X/Z frame. */
export function buildWaterwayStrip(channel: Channel) {
  const { points, width, waterY, terrainY, bankWidth, bounds, water, banks, basin } = channel;
  const route: Station[] = [];
  let length = 0;
  points.forEach((center, i) => {
    if (i) length += Math.hypot(center[0] - points[i - 1][0], center[1] - points[i - 1][1]);
    route.push({ center, distance: length });
  });
  const center = basin ? route[basin.index].distance : -Infinity;
  const half = (basin?.length ?? 0) / 2;
  const stations = [...route];
  if (basin) {
    for (const offset of [-half, -half * .65, half * .65, half]) {
      const distance = center + offset;
      if (!route.some((station) => Math.abs(station.distance - distance) < 1e-9)) stations.push(locate(route, distance));
    }
    stations.sort((a, b) => a.distance - b.distance);
  }

  const rows = stations.map((station, i) => {
    const p = station.center;
    const back = i > 0 ? unit(stations[i - 1].center, p) : null;
    const ahead = i + 1 < stations.length ? unit(p, stations[i + 1].center) : null;
    const [ax, az] = back ?? ahead!;
    const [bx, bz] = ahead ?? back!;
    const denominator = 1 + ax * bx + az * bz;
    if (denominator < .1) throw new RangeError('A waterway bend reverses too tightly');
    const offsetX = -(az + bz) / denominator;
    const offsetZ = (ax + bx) / denominator;
    const peak = basin ? Math.max(0, 1 - Math.abs(station.distance - center) / half) : 0;
    const taper = peak * peak * (3 - 2 * peak);
    const radius = lerp(width, basin?.width ?? width, taper) / 2;
    const shore = terrainY + .002;
    const edge = waterY;
    const row = [
      [-(radius + bankWidth), shore], [-radius, edge], [-radius, waterY],
      [radius, waterY], [radius, edge], [radius + bankWidth, shore],
    ].map(([r, y]) => ({ x: p[0] + offsetX * r, y, z: p[1] + offsetZ * r }));
    if (!back) return stretchToCrop(row, p, [-bx, -bz], bounds);
    if (!ahead) return stretchToCrop(row, p, [ax, az], bounds);
    return row;
  });

  for (let i = 1; i < rows.length; i++) {
    const a = rows[i - 1], b = rows[i];
    const midpoint = (stations[i - 1].distance + stations[i].distance) / 2;
    const body = basin && Math.abs(midpoint - center) < half ? basin.destination : water;
    quad(body, a[2], a[3], b[2], b[3], bounds);
    quad(banks, a[0], a[1], b[0], b[1], bounds);
    quad(banks, a[4], a[5], b[4], b[5], bounds);
  }
}
