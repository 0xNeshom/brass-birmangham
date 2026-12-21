// Seamless, multi-scale painted moorland texture. Vertex colors supply regional hues.
// node art/brass-world/ground.mjs
import sharp from 'sharp';
import { fileURLToPath } from 'node:url';
let seed = 1863;
const random = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296);
const size = 1536;
const result = Buffer.alloc(size * size * 3);
const mix = (a, b, t) => a + (b - a) * t;
const smooth = x => x * x * (3 - 2 * x);
function field(n) {
  const samples = Float32Array.from({ length: n * n }, () => random() - .5);
  const wrap = v => ((v % n) + n) % n;
  return (x, y) => {
    const u = x * n, v = y * n;
    const i = Math.floor(u), j = Math.floor(v);
    const a = wrap(i), b = wrap(i + 1), c = wrap(j) * n, d = wrap(j + 1) * n;
    return mix(mix(samples[c + a], samples[c + b], smooth(u - i)), mix(samples[d + a], samples[d + b], smooth(u - i)), smooth(v - j));
  };
}
const [a, b, c, d, e, f, g, h] = [3, 7, 17, 39, 83, 171, 347, 701].map(field);
const clamp = v => Math.min(255, Math.max(0, Math.round(v)));
for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
  const u = x / size, v = y / size;
  const warp = .045 * b(u, v) + .018 * d(u, v);
  const i = u + warp, j = v + warp * .6;
  const moss = .68 * a(i, j) + .48 * b(i, j) + .32 * c(i, j);
  const fine = 15 * e(i, j) + 11 * f(i, j) + 8 * g(i, j) + 5 * h(u, v);
  // Directional dry-brush strokes and broken lichen give the close view tactile scale.
  const strokes = f(i, j * 3) * 10 + g(i, j * 2) * 6;
  const lichen = Math.max(0, c(i, j) + .35 * e(i, j) - .12) * 52;
  const grit = (random() - .5) * 6;
  const base = 191 + moss * 43 + d(i, j) * 22 + fine + strokes + lichen + grit;
  const p = (y * size + x) * 3;
  result[p] = clamp(base + lichen * .18);
  result[p + 1] = clamp(base + moss * 8);
  result[p + 2] = clamp(base - 8 - moss * 13);
}
await sharp(result, { raw: { width: size, height: size, channels: 3 } })
  .webp({ quality: 90 })
  .toFile(fileURLToPath(new URL('../../public/brass-world/moor.webp', import.meta.url)));
