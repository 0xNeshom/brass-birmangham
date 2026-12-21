import crop from '../../../../docs/brass-world/phase-2-1/GEOGRAPHIC_CROP_VALIDATION.json';

type Point = [number, number];
const point = ([x, z]: number[]): Point => [x, z];
const { b1, routes } = crop.geography;
const anchor = point(b1.local_anchor_xz);
const [a, b] = b1.local_span_xz.map(point);
const delta = [b[0] - a[0], b[1] - a[1]];
const spanLength = Math.hypot(...delta);
const east = delta[0] / spanLength;
const south = delta[1] / spanLength;

function inSpanFrame([x, z]: Point): Point {
  const dx = x - anchor[0];
  const dz = z - anchor[1];
  return [dx * east + dz * south, -dx * south + dz * east];
}

const [railA, railB] = routes['rail-basin-trunk-03'].crop_edges[0].local_xz.map((p) => inSpanFrame(point(p)));
const [canalA, canalB] = routes['canal-lower-calder-01'].crop_edges[0].local_xz.map((p) => inSpanFrame(point(p)));
const railAt = (x: number) => railA[1] + (x - railA[0]) * (railB[1] - railA[1]) / (railB[0] - railA[0]);
const canalAt = (z: number): Point => [
  canalA[0] + (z - canalA[1]) * (canalB[0] - canalA[0]) / (canalB[1] - canalA[1]), z,
];

export const b1Layout = {
  anchor, a, b, spanLength, yaw: Math.atan2(-south, east),
  deckWidth: .84, canalDatum: .055,
  trackStartOffset: railAt(-spanLength / 2),
  trackEndOffset: railAt(spanLength / 2),
  railGuides: [-1, 1].map((side) => {
    const edge = side * spanLength / 2;
    const outside = edge + side * .58;
    return [[edge, railAt(edge)], [outside, railAt(outside)]] as [Point, Point];
  }),
  canalGuide: [canalAt(-1.36), canalAt(1.36)] as [Point, Point],
};
