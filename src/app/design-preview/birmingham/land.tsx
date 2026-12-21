'use client';

import { useTexture } from '@react-three/drei';
import { useEffect, useMemo } from 'react';
import { RepeatWrapping, SRGBColorSpace, BufferGeometry, Color, Float32BufferAttribute } from 'three';
import { cities, cityBounds, depots, type City } from './network';
import { corridors } from './routes';
import { riverPoints, riverWidth } from './terrain';

export { riverPoints } from './terrain';
type Point = [number, number, number];
type FlatPoint = [number, number];
const clamp = (n: number) => Math.max(0, Math.min(1, n));
const smooth = (n: number) => { const t = clamp(n); return t * t * (3 - 2 * t); };
function randomSource() {
  let seed = 1846;
  return () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
}
function segmentDistance(x: number, z: number, a: FlatPoint, b: FlatPoint) {
  const dx = b[0] - a[0]; const dz = b[1] - a[1];
  const t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1));
  return (x - a[0] - dx * t)**2 + (z - a[1] - dz * t)**2;
}
function lineDistance(x: number, z: number, points: FlatPoint[]) {
  let nearest = Infinity;
  for (let i = 1; i < points.length; i++) nearest = Math.min(nearest, segmentDistance(x, z, points[i - 1], points[i]));
  return Math.sqrt(nearest);
}

/** All scenery is baked into one non-indexed, vertex-color mesh.
 * The CPU preview and WebGL share the same relief and tiling ground texture. */
export function buildLand() {
  const random = randomSource();
  // Relief is at full height 34 units from the track. Skip distant bends.
  const paths = corridors().map(({points}) => {
    const xs = points.map(p=>p[0]), zs = points.map(p=>p[1]);
    return {points, left: Math.min(...xs)-34, right: Math.max(...xs)+34,
      top: Math.min(...zs)-34, bottom: Math.max(...zs)+34};
  });
  const townBoxes = Object.entries(cities).map(([name, [x, z]]) => ({ x, z, ...cityBounds(name as City) }));
  townBoxes.push(...depots.map(([x, z]) => ({ x, z, w: 17, d: 13 })));
  const routeDistance = (x: number, z: number) => {
    let best=34;
    for (const path of paths) {
      if (x<path.left || x>path.right || z<path.top || z>path.bottom) continue;
      best=Math.min(best,lineDistance(x,z,path.points));
    }
    return best;
  };
  const townDistance = (x: number, z: number) => Math.min(...townBoxes.map(box => Math.hypot(Math.max(0, Math.abs(x - box.x) - box.w), Math.max(0, Math.abs(z - box.z) - box.d))));
  const riverDistance = (x: number, z: number) => lineDistance(x, z, riverPoints);
  const wave = (x: number, z: number) => Math.sin(x * .027 + z * .012) * Math.cos(z * .023 - x * .009);
  function height(x: number, z: number) {
    const jagged = .72 + .13 * Math.sin(x * .028 + z * .019) + .07 * Math.sin(z * .046 - x * .033);
    // Broken horseshoe ridges surround an inhabited, lower river basin.
    const west = Math.exp(-(((x + 102 + 30 * Math.sin(z / 115)) / 88) ** 2)) * (42 + 45 * Math.sin(z / 190) ** 2);
    const east = Math.exp(-(((x - 685 - 35 * Math.sin(z / 100)) / 105) ** 2)) * (60 + 42 * Math.sin(z / 150 + 1) ** 2);
    const north = Math.exp(-(((z + 22 - 35 * Math.sin(x / 110)) / 82) ** 2)) * (58 + 23 * Math.sin(x / 83) ** 2);
    const south = Math.exp(-(((z - 763 + 20 * Math.sin(x / 95)) / 73) ** 2)) * (32 + 22 * Math.sin(x / 83) ** 2);
    const undulation = 5 + 7 * (wave(x, z) + .8) + 1.1 * Math.sin(x * .065 + z * .048);
    const clearance = smooth((townDistance(x, z) - 9) / 30) * smooth((routeDistance(x, z) - 10) / 24);
    const relief = Math.max(0, (Math.max(west, east, north, south) * jagged + undulation) * clearance);
    const river = riverDistance(x, z);
    // Broad incised valley; muddy shoulders taper naturally into adjacent hills.
    const valley = smooth((river - 10) / 26);
    const bed = -3.6 * (1 - smooth((river - 5) / 9));
    return relief * valley + bed * smooth(townDistance(x, z) / 10);
  }
  const positions: number[] = []; const colors: number[] = []; const color = new Color();
  function triangle(a: Point, b: Point, c: Point, tint: string, shade = 1) {
    positions.push(...a, ...b, ...c); color.set(tint).multiplyScalar(shade);
    for (let i = 0; i < 3; i++) colors.push(color.r, color.g, color.b);
  }
  function quad(a: Point, b: Point, c: Point, d: Point, tint: string, shade = 1) {
    triangle(a, b, d, tint, shade); triangle(b, c, d, tint, shade);
  }
  const earth = new Color('#697654'); const upland = new Color('#697067');
  const loam = new Color('#8b8262'); const woodland = new Color('#455b46');
  const slate = ['#515858', '#626362', '#474d4e', '#68685d', '#565d58'];
  const cols = 128; const rows = 112;
  const grid: Point[][] = Array.from({ length: rows + 1 }, (_, row) => Array.from({ length: cols + 1 }, (_, col) => {
    const x = -220 + col * 1080 / cols + (col === 0 || col === cols ? 0 : (random() - .5) * 2.4);
    const z = -120 + row * 948 / rows + (row === 0 || row === rows ? 0 : (random() - .5) * 2.4);
    return [x, height(x, z), z];
  }));
  function groundColor(p: Point) {
    const [x, y, z] = p;
    const field = .5 + .5 * Math.sin(x * .017 + Math.sin(z * .021) * 1.7) * Math.cos(z * .013 - x * .006);
    const tint = earth.clone().lerp(woodland, field * .58);
    tint.lerp(loam, (.5 + .5 * Math.sin(x * .045 + z * .036)) * .18);
    tint.lerp(upland, smooth((y - 25) / 38) * .7);
    tint.lerp(loam, (1 - smooth((riverDistance(x, z) - 9) / 13)) * .7);
    return tint;
  }
  // Continuous vertex colors and shared slope normals avoid visible triangle patches.
  for (let row = 0; row < rows; row++) for (let col = 0; col < cols; col++) {
    const a = grid[row][col]; const b = grid[row + 1][col]; const c = grid[row + 1][col + 1]; const d = grid[row][col + 1];
    for (const p of [a, b, d, b, c, d]) {
      positions.push(...p); const tint = groundColor(p); colors.push(tint.r, tint.g, tint.b);
    }
  }
  const groundVertices = positions.length / 3;
  // Dark strata along the cut sides of the collectible miniature.
  const rim = [...grid[0], ...grid.slice(1).map(row => row[cols]), ...grid[rows].slice(0, cols).reverse(), ...grid.slice(1, rows).reverse().map(row => row[0])];
  rim.forEach((a, i) => {
    const b = rim[(i + 1) % rim.length];
    const aa: Point = [a[0], -12, a[2]]; const bb: Point = [b[0], -12, b[2]];
    quad(a, b, bb, aa, '#393a32', .83 + random() * .2);
    quad(aa, bb, [b[0], -21, b[2]], [a[0], -21, a[2]], '#242a28');
  });
  function surfaceQuad(a: Point, b: Point, c: Point, d: Point, tint: string, shade = 1) {
    // River bends can face either direction; every open surface faces skyward.
    if ((b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2]) < 0) quad(a, d, c, b, tint, shade);
    else quad(a, b, c, d, tint, shade);
  }
  // The river occupies its own carved channel, with irregular shallows and
  // small broken strokes of silver-green reflection rather than a flat ribbon.
  // Adjacent strips share a cross-section even at the outside of a bend.
  const sections = riverPoints.map(([x,z],i)=>{
    const a=riverPoints[Math.max(0,i-1)], b=riverPoints[Math.min(i+1,riverPoints.length-1)];
    const dx=b[0]-a[0], dz=b[1]-a[1], len=Math.hypot(dx,dz);
    return (side:number,y:number):Point=>[x-dz/len*side,y,z+dx/len*side];
  });
  for (let i = 1; i < sections.length; i++) {
    const a=sections[i-1], b=sections[i];
    const width = riverWidth / 2;
    surfaceQuad(a(-width, -1.35), b(-width, -1.35), b(width, -1.35), a(width, -1.35), '#39636a');
    for (const side of [-1, 1]) {
      surfaceQuad(a(side * width, -1.3), b(side * width, -1.3), b(side * (width + 2.8), -.72), a(side * (width + 2.8), -.72), '#73705a', .75 + random() * .2);
    }
    if (i % 3 === 0) {
      const shift = (random() - .5) * 6;
      surfaceQuad(a(shift, -1.31), b(shift, -1.31), b(shift + .34, -1.31), a(shift + .34, -1.31), '#87a29a', .65);
    }
  }
  function branch(a: Point, b: Point, radius: number) {
    const length = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1;
    const nx = -(b[2] - a[2]) / length * radius; const nz = (b[0] - a[0]) / length * radius;
    quad([a[0] - nx, a[1], a[2] - nz], [b[0] - nx * .3, b[1], b[2] - nz * .3], [b[0] + nx * .3, b[1], b[2] + nz * .3], [a[0] + nx, a[1], a[2] + nz], '#716b57');
    quad([a[0] - radius, a[1], a[2]], [a[0] + radius, a[1], a[2]], [b[0], b[1], b[2] + radius * .3], [b[0], b[1], b[2] - radius * .3], '#4e4b3e');
  }
  function tree(x: number, z: number, size: number, dead: boolean) {
    const y = height(x, z); const top: Point = [x + size * .12, y + size * 3.6, z];
    branch([x, y, z], top, size * .12);
    if (dead) {
      for (let j = 0; j < 3; j++) {
        const angle = random() * 6.28;
        const base: Point = [x, y + size * (1.2 + j * .65), z];
        const tip: Point = [x + Math.cos(angle) * size, base[1] + size * .9, z + Math.sin(angle) * size];
        branch(base, tip, size * .07);
      }
      return;
    }
    const tint = ['#384b32', '#45583a', '#536145', '#626b42', '#3c5140'][Math.floor(random() * 5)];
    // Overlapping, offset deciduous crowns: irregular leaf clumps, no conical silhouettes.
    for (let lobe = 0; lobe < 3; lobe++) {
      const angle = lobe * 2.4 + random() * .6;
      const cx = x + Math.cos(angle) * size * .52;
      const cz = z + Math.sin(angle) * size * .52;
      const cy = y + size * (2 + lobe * .34);
      const radius = size * (.83 + random() * .26);
      const top: Point = [cx + size * .14, cy + radius * 1.12, cz];
      const bottom: Point = [cx, cy - radius * .72, cz];
      const ring: Point[] = Array.from({ length: 6 }, (_, j) => {
        const a = angle + j * Math.PI / 3;
        const r = radius * (.82 + random() * .3);
        return [cx + Math.cos(a) * r, cy + (random() - .5) * radius * .38, cz + Math.sin(a) * r];
      });
      for (let j = 0; j < 6; j++) {
        triangle(ring[j], top, ring[(j + 1) % 6], tint, .92 + random() * .16);
        triangle(ring[j], ring[(j + 1) % 6], bottom, tint, .72 + random() * .13);
      }
    }
  }
  const groves = [[140,435,39,47],[270,265,40,48],[326,186,41,38],[246,368,43,45],[410,488,48,46],[96,235,67,45],[463,304,65,51],[357,378,52,48],[291,461,26,37],[532,207,47,72],[-110, 230, 90, 220], [5, 600, 140, 115], [690, 340, 110, 235], [355, -30, 205, 60], [410, 745, 210, 65], [120, 175, 115, 75], [490, 438, 85, 140]];
  for (const [cx, cz, rx, rz] of groves) {
    for (let i = 0; i < 42; i++) {
      const a = random() * Math.PI * 2; const r = Math.sqrt(random());
      const x = cx + Math.cos(a) * rx * r; const z = cz + Math.sin(a) * rz * r;
      const size = 1.15 + random() * 1.8;
      if (x < -205 || x > 845 || z < -105 || z > 813 || townDistance(x, z) < 4 || routeDistance(x, z) < 5 || riverDistance(x, z) < 15) continue;
      tree(x, z, size, random() < .09);
    }
  }
  // Short, broken hawthorn boundaries follow the quieter agricultural pockets.
  for (let i = 0; i < 36; i++) {
    const x = -120 + random() * 900; const z = -30 + random() * 775;
    const angle = random() * Math.PI; const length = 18 + random() * 34;
    for (let j = 0; j < 9; j++) {
      const px = x + Math.cos(angle) * j * length / 9;
      const pz = z + Math.sin(angle) * j * length / 9 + Math.sin(j * .7) * 1.5;
      if (townDistance(px, pz) < 13 || routeDistance(px, pz) < 10 || riverDistance(px, pz) < 17 || height(px, pz) > 35) continue;
      if (random() > .16) tree(px, pz, .38 + random() * .2, false);
    }
  }
  // Smaller shattered outcrops add tactile scale to the crag faces and banks.
  for (let i = 0; i < 280; i++) {
    const x = -195 + random() * 1025; const z = -95 + random() * 895;
    if (townDistance(x, z) < 12 || routeDistance(x, z) < 9 || riverDistance(x, z) < 13) continue;
    const y = height(x, z); const size = 1.5 + random() * 4;
    if (y < 10 && random() > .2) continue;
    const top: Point = [x - size * .3, y + size * 1.4, z + size * .1];
    for (let j = 0; j < 5; j++) {
      const a = j * Math.PI * 2 / 5; const b = (j + 1) * Math.PI * 2 / 5;
      triangle([x + Math.cos(a) * size, y - .4, z + Math.sin(a) * size], top, [x + Math.cos(b) * size, y - .4, z + Math.sin(b) * size], slate[j], .85 + random() * .25);
    }
  }
  const uv = new Float32Array(positions.length/3*2);
  for (let i=0;i<positions.length;i+=3) {
    uv[i/3*2]=positions[i]/116;
    uv[i/3*2+1]=positions[i+2]/116;
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('uv',new Float32BufferAttribute(uv,2));
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  // Average only the ground vertices; rock edges and miniature foliage stay crisp.
  const normals = geometry.getAttribute('normal');
  const shared = new Map<string, number[]>();
  for (let i = 0; i < groundVertices; i++) {
    const key = `${positions[i * 3]},${positions[i * 3 + 2]}`;
    const sum = shared.get(key) ?? [0, 0, 0];
    sum[0] += normals.getX(i); sum[1] += normals.getY(i); sum[2] += normals.getZ(i);
    shared.set(key, sum);
  }
  for (let i = 0; i < groundVertices; i++) {
    const sum = shared.get(`${positions[i * 3]},${positions[i * 3 + 2]}`)!;
    const length = Math.hypot(...sum) || 1;
    normals.setXYZ(i, sum[0] / length, sum[1] / length, sum[2] / length);
  }
  geometry.computeBoundingSphere();
  return geometry;
}

export function Land() {
  const source=useTexture('/brass-world/moor.webp');
  const map=useMemo(()=>{
    const texture=source.clone();
    texture.wrapS=texture.wrapT=RepeatWrapping;
    texture.colorSpace=SRGBColorSpace;
    texture.flipY=false;
    texture.anisotropy=8;
    texture.needsUpdate=true;
    return texture;
  },[source]);
  useEffect(()=>()=>map.dispose(),[map]);
  const geometry = useMemo(() => buildLand(), []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <mesh name="Midlands terrain" geometry={geometry} receiveShadow>
    <meshStandardMaterial vertexColors map={map} roughness={.94} />
  </mesh>;
}
