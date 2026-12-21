/** Shared natural river centerline in world X/Z, also used to locate bridges. */
const bends: [number, number][] = [
  [-220, 90], [-120, 130], [-42, 216], [46, 236], [110, 308],
  [116, 392], [165, 494], [218, 507], [271, 495], [353, 576], [488, 610],
  [602, 654], [715, 696], [860, 690],
];
export const riverWidth = 13;
export const riverPoints: [number, number][] = bends.flatMap((b, i) => {
  if (i === bends.length - 1) return [b];
  const a = bends[Math.max(0, i - 1)];
  const c = bends[i + 1];
  const d = bends[Math.min(bends.length - 1, i + 2)];
  return Array.from({ length: 16 }, (_, step): [number, number] => {
    const t = step / 16;
    return [0, 1].map(axis => .5 * ((2 * b[axis]) + (-a[axis] + c[axis]) * t
      + (2 * a[axis] - 5 * b[axis] + 4 * c[axis] - d[axis]) * t * t
      + (-a[axis] + 3 * b[axis] - 3 * c[axis] + d[axis]) * t * t * t)) as [number, number];
  });
});
