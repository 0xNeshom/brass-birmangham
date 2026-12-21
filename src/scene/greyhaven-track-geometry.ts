import type { GreyhavenRailwayFrame } from './greyhaven-railway-frame';
import type { TerrainPoint } from './greyhaven-terrain-frame';

type Vec = [number, number, number];
type Pair = readonly [number, number];
type Station = { distance: number; point: TerrainPoint; normal: TerrainPoint };

export const TRACK_SECTION = {
  gauge: .256, sleeperSpacing: .132, sleeperWidth: .448, bedHalfWidth: .285,
  railBaseWidth: .018, railHeadWidth: .027, railTop: .043,
} as const;

export type RailwayBridgeFit = {
  anchor: TerrainPoint; yaw: number; spanLength: number;
  trackStartOffset: number; trackEndOffset: number;
  deckY: number;
};

function delta(a: TerrainPoint, b: TerrainPoint): TerrainPoint {
  return [b[0] - a[0], b[1] - a[1]];
}

function unit(a: TerrainPoint, b: TerrainPoint): TerrainPoint {
  const [x, z] = delta(a, b);
  const length = Math.hypot(x, z);
  return [x / length, z / length];
}

function stationsFor(path: readonly TerrainPoint[]): Station[] {
  let distance = 0;
  return path.map((point, i) => {
    const before = i > 0 ? unit(path[i - 1], point) : unit(point, path[i + 1]);
    const after = i + 1 < path.length ? unit(point, path[i + 1]) : before;
    if (i) distance += Math.hypot(...delta(path[i - 1], point));
    const miter = 1 + before[0] * after[0] + before[1] * after[1];
    return { point, distance, normal: [-(before[1] + after[1]) / miter, (before[0] + after[0]) / miter] };
  });
}

function onRoute(stations: Station[], distance: number): Station {
  const exact = stations.find((s) => Math.abs(s.distance - distance) < 1e-9);
  if (exact) return exact;
  const next = stations.findIndex((s) => s.distance > distance);
  const a = stations[next - 1], b = stations[next];
  const t = (distance - a.distance) / (b.distance - a.distance);
  const [dx, dz] = delta(a.point, b.point);
  const [x, z] = unit(a.point, b.point);
  return { distance, point: [a.point[0] + dx * t, a.point[1] + dz * t], normal: [-z, x] };
}

function project(a: TerrainPoint, b: TerrainPoint, point: TerrainPoint) {
  const dir = unit(a, b), d = delta(a, point);
  return [dir[0] * d[0] + dir[1] * d[1], -dir[1] * d[0] + dir[0] * d[1]];
}

function bridgeEnds(stations: Station[], bridge: RailwayBridgeFit) {
  const f: TerrainPoint = [Math.cos(bridge.yaw), -Math.sin(bridge.yaw)];
  const n: TerrainPoint = [Math.sin(bridge.yaw), Math.cos(bridge.yaw)];
  return [bridge.trackStartOffset, bridge.trackEndOffset].map((offset, i) => {
    const along = (i - .5) * bridge.spanLength;
    const point: TerrainPoint = [bridge.anchor[0] + f[0] * along + n[0] * offset,
      bridge.anchor[1] + f[1] * along + n[1] * offset];
    const [distance, lateral] = project(stations[0].point, stations[1].point, point);
    if (Math.abs(lateral) > 1e-6 || distance <= 0 || distance >= stations[1].distance) {
      throw new Error('B1 running rail ends are outside the frozen approach edge');
    }
    return { point, normal: n, distance };
  });
}

/** Find the affected chainage by intersecting the provisional basin and bank faces with the track bed strip. */
function basinGap(stations: Station[], stationIndex: number, faces: readonly number[]) {
  const a = stations[stationIndex - 1], b = stations[stationIndex];
  const hits: number[] = [];
  const half = TRACK_SECTION.bedHalfWidth;
  for (let i = 0; i < faces.length; i += 9) {
    const v = [i, i + 3, i + 6].map((k) => project(a.point, b.point, [faces[k], faces[k + 2]]));
    for (let j = 0; j < 3; j++) {
      const [x, z] = v[j], [endX, endZ] = v[(j + 1) % 3];
      if (Math.abs(z) <= half) hits.push(x);
      for (const limit of [-half, half]) {
        if ((z - limit) * (endZ - limit) < 0) hits.push(x + (endX - x) * (limit - z) / (endZ - z));
      }
    }
  }
  if (hits.length === 0) throw new Error('Expected Greyhaven Basin interface is absent from the frozen railway approach');
  const from = Math.max(a.distance, a.distance + Math.min(...hits) - .06);
  const to = Math.min(b.distance, a.distance + Math.max(...hits) + .06);
  return [from, to] as const;
}

function vertex({ point, normal }: Station, lateral: number, y: number): Vec {
  return [point[0] + normal[0] * lateral, y, point[1] + normal[1] * lateral];
}

function face(dest: number[], a: Vec, b: Vec, c: Vec, d: Vec) {
  for (const v of [a, b, c, b, d, c]) dest.push(...v);
}

function clipTile(faces: number[], bounds: GreyhavenRailwayFrame['bounds']) {
  const [[west, north], [east, south]] = bounds;
  const clipped: number[] = [];
  const edges = [[0, west, 1], [0, east, -1], [2, north, 1], [2, south, -1]] as const;
  for (let i = 0; i < faces.length; i += 9) {
    let polygon = [i, i + 3, i + 6].map((j): Vec => [faces[j], faces[j + 1], faces[j + 2]]);
    for (const [axis, bound, side] of edges) {
      const next: Vec[] = [];
      for (let j = 0; j < polygon.length; j++) {
        const a = polygon[j], b = polygon[(j + 1) % polygon.length];
        const aInside = (a[axis] - bound) * side >= 0, bInside = (b[axis] - bound) * side >= 0;
        if (aInside) next.push(a);
        if (aInside !== bInside) {
          const t = (bound - a[axis]) / (b[axis] - a[axis]);
          const p = a.map((v, k) => v + (b[k] - v) * t) as Vec;
          p[axis] = bound;
          next.push(p);
        }
      }
      polygon = next;
    }
    for (let j = 1; j + 1 < polygon.length; j++) {
      const a = polygon[0], b = polygon[j], c = polygon[j + 1];
      const u = b.map((p, k) => p - a[k]), v = c.map((p, k) => p - a[k]);
      if (Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2],
        u[0] * v[1] - u[1] * v[0]) > 1e-10) clipped.push(...a, ...b, ...c);
    }
  }
  return clipped;
}

export function buildGreyhavenTrack(frame: GreyhavenRailwayFrame, bridge: RailwayBridgeFit,
  basinAndBanks: readonly number[], elevation = .022, approachLength = 2.2) {
  if (!Number.isFinite(elevation) || elevation <= frame.groundY || !Number.isFinite(bridge.deckY)
    || bridge.deckY <= frame.groundY || !Number.isFinite(approachLength) || approachLength <= 0) {
    throw new RangeError('Railway deck levels and approach length must be positive and finite');
  }
  const path = stationsFor(frame.centerline);
  const end = path[path.length - 1].distance;
  const [entry, exit] = bridgeEnds(path, bridge);
  const gap = basinGap(path, frame.stationIndex, basinAndBanks);
  const ranges = [[0, entry.distance], [exit.distance, gap[0]], [gap[1], end]] as const;
  const bed: number[] = [], rails: number[] = [], sleepers: number[] = [], guide: number[] = [];
  const rise = (d: number) => {
    const t = Math.max(0, 1 - Math.min(Math.abs(d - entry.distance), Math.abs(d - exit.distance)) / approachLength);
    return elevation + (bridge.deckY - elevation) * t * t * (3 - 2 * t);
  };

  function sweep(dst: number[], a: Station, b: Station, profile: readonly Pair[]) {
    for (let j = 1; j < profile.length; j++) {
      const [z1, y1] = profile[j - 1], [z2, y2] = profile[j];
      const ay = rise(a.distance), by = rise(b.distance);
      face(dst, vertex(a, z1, Number.isNaN(y1) ? frame.groundY + .001 : ay + y1),
        vertex(a, z2, Number.isNaN(y2) ? frame.groundY + .001 : ay + y2),
        vertex(b, z1, Number.isNaN(y1) ? frame.groundY + .001 : by + y1),
        vertex(b, z2, Number.isNaN(y2) ? frame.groundY + .001 : by + y2));
    }
  }

  for (const [start, finish] of ranges) {
    const rows = [start, finish, ...path.map((s) => s.distance).filter((d) => d > start && d < finish)];
    for (const pos of [entry.distance, exit.distance]) {
      for (let i = 1; i <= 7; i++) {
        const d = pos + (pos === entry.distance ? -1 : 1) * approachLength * i / 7;
        if (d > start + 1e-8 && d < finish - 1e-8 && !rows.some((r) => Math.abs(d - r) < 1e-8)) rows.push(d);
      }
    }
    rows.sort((a, b) => a - b);
    const sections = rows.map((d) => d === entry.distance ? entry : d === exit.distance ? exit : onRoute(path, d));
    for (let i = 1; i < sections.length; i++) {
      const a = sections[i - 1], b = sections[i];
      sweep(bed, a, b, [[-.285, NaN], [-.225, 0], [.225, 0], [.285, NaN]]);
      for (const sign of [-1, 1]) {
        const center = sign * TRACK_SECTION.gauge / 2;
        sweep(rails, a, b, [[center - .009, .017], [center - .009, .041], [center + .009, .041], [center + .009, .017]]);
        sweep(rails, a, b, [[center - .0135, .037], [center - .0135, .043],
          [center + .0135, .043], [center + .0135, .037]]);
      }
    }
    for (let d = start + TRACK_SECTION.sleeperSpacing * .5; d < finish - .04; d += TRACK_SECTION.sleeperSpacing) {
      const a = onRoute(path, d - .026), b = onRoute(path, d + .026);
      sweep(sleepers, a, b, [[-.224, -.001], [-.224, .019], [.224, .019], [.224, -.001]]);
      for (const [row, reverse] of [[a, false], [b, true]] as const) {
        const y = rise(row.distance);
        const lo = vertex(row, -.224, y - .001), hi = vertex(row, .224, y - .001);
        const loTop = vertex(row, -.224, y + .019), hiTop = vertex(row, .224, y + .019);
        if (reverse) face(sleepers, hi, lo, hiTop, loTop);
        else face(sleepers, lo, hi, loTop, hiTop);
      }
    }
  }
  for (let d = gap[0]; d < gap[1]; d += .14) {
    for (const at of [d, Math.min(d + .082, gap[1])]) {
      const p = onRoute(path, at).point;
      guide.push(p[0], Math.max(bridge.deckY * .18, elevation + .065), p[1]);
    }
  }
  return {
    bed: clipTile(bed, frame.bounds), rails: clipTile(rails, frame.bounds),
    sleepers: clipTile(sleepers, frame.bounds), guide, bridgeEnds: [entry, exit],
    gap, gapPoints: gap.map((d) => onRoute(path, d).point),
  };
}
