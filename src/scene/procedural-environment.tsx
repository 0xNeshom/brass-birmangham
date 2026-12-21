'use client';

import { useCallback, useLayoutEffect, useRef, useSyncExternalStore } from 'react';
import { useThree, type ThreeElements } from '@react-three/fiber';
import {
  BoxGeometry, BufferGeometry, CircleGeometry, Color, CylinderGeometry, Float32BufferAttribute,
  IcosahedronGeometry, InstancedMesh, LatheGeometry, Matrix4, MeshStandardMaterial,
  Vector2, Vector3, type Material,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const ENVIRONMENT_ASSETS = [
  'deciduousTree', 'industrialTree', 'shrubs', 'groundCover', 'crate', 'barrel', 'fence', 'lamp',
] as const;
export type EnvironmentAssetKind = typeof ENVIRONMENT_ASSETS[number];
type Detail = 'standard' | 'simplified';

// Positive-Y, ground centered. Sizing controls scale each axis from its nominal value.
export const ENVIRONMENT_NOMINAL_SIZES = {
  deciduousTree: [.44, .63, .38], industrialTree: [.36, .59, .33],
  shrubs: [.39, .21, .29], groundCover: [.24, .072, .18],
  crate: [.19, .16, .15], barrel: [.162, .21, .162], fence: [.74, .255, .071], lamp: [.13, .51, .13],
} as const satisfies Record<EnvironmentAssetKind, readonly [number, number, number]>;

const surfaces = {
  bark: { color: '#685340', roughness: .98 },
  foliage: { color: '#ffffff', vertexColors: true, roughness: .96 },
  wood: { color: '#ffffff', vertexColors: true, roughness: .91 },
  iron: { color: '#40443e', metalness: .27, roughness: .76 },
  glass: { color: '#aaa181', roughness: .48 },
};
type Surface = keyof typeof surfaces;
type Vec = [number, number, number];
type Part = { geometry: BufferGeometry; surface: Surface };

function colorGeometry(geometry: BufferGeometry, shade: string | ((triangle: number) => string)) {
  const positions = geometry.getAttribute('position');
  const values: number[] = [];
  const color = new Color();
  for (let i = 0; i < positions.count; i++) {
    color.set(typeof shade === 'string' ? shade : shade(Math.floor(i / 3)));
    values.push(color.r, color.g, color.b);
  }
  geometry.setAttribute('color', new Float32BufferAttribute(values, 3));
}

class AssetMesh {
  private readonly pieces = new Map<Surface, BufferGeometry[]>();

  add(surface: Surface, geometry: BufferGeometry, shade?: string | ((face: number) => string)) {
    if (geometry.index) {
      const original = geometry;
      geometry = original.toNonIndexed();
      original.dispose();
    }
    if (shade) colorGeometry(geometry, shade);
    const parts = this.pieces.get(surface) ?? [];
    if (!this.pieces.has(surface)) this.pieces.set(surface, parts);
    parts.push(geometry);
  }

  box(surface: Surface, [x, y, z]: Vec, [w, h, d]: Vec, shade?: string) {
    this.add(surface, new BoxGeometry(w, h, d).translate(x, y, z), shade);
  }

  rod(surface: Surface, a: Vec, b: Vec, base: number, tip: number, sides: number) {
    const direction = new Vector3(...b).sub(new Vector3(...a));
    const geometry = new CylinderGeometry(tip, base, direction.length(), sides);
    const matrix = new Matrix4().lookAt(direction, new Vector3(0, 0, 0), new Vector3(0, 0, 1));
    geometry.rotateX(Math.PI / 2).applyMatrix4(matrix).translate(
      (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2,
    );
    this.add(surface, geometry);
  }

  canopy([x, y, z]: Vec, [w, h, d]: Vec, color: string, detail: 0 | 1, twist: number) {
    const geometry = new IcosahedronGeometry(1, detail);
    const positions = geometry.getAttribute('position');
    // Coincident vertices receive the same displacement so flat faces meet without cracks.
    for (let i = 0; i < positions.count; i++) {
      const px = positions.getX(i), py = positions.getY(i), pz = positions.getZ(i);
      const ripple = 1 + .105 * Math.sin(11 * px + 12 * pz + 9 * py);
      positions.setXYZ(i, px * ripple, py * ripple, pz * ripple);
    }
    geometry.computeVertexNormals();
    this.add('foliage', geometry.scale(w, h, d).rotateY(twist).translate(x, y, z), color);
  }

  finish(): Part[] {
    return Array.from(this.pieces, ([surface, parts]) => {
      const geometry = mergeGeometries(parts);
      parts.forEach((part) => part.dispose());
      if (!geometry) throw new Error(`Cannot merge environmental surface ${surface}`);
      return { surface, geometry };
    });
  }
}

function tree(mesh: AssetMesh, industrial: boolean, detail: Detail) {
  mesh.rod('bark', [0, 0, 0], [-.009, .28, .006], .027, .017, 6);
  mesh.rod('bark', [-.009, .25, .006], [.022, .50, -.012], .019, .008, 6);
  const limbs: Vec[] = industrial
    ? [[-.137, .399, .023], [.125, .45, .018], [.015, .485, -.077]]
    : [[-.124, .393, .027], [.125, .413, .016], [.002, .446, -.089], [.045, .422, .083]];
  limbs.forEach((tip, i) => {
    mesh.rod('bark', [0, .225 + i * .026, 0], tip, .012, .004, 5);
    mesh.canopy(tip, industrial ? [.079, .092, .069] : [.103, .108, .094],
      industrial ? ['#505d48', '#68755b', '#57634d'][i] : ['#526348', '#6e7b54', '#5e7151', '#78815a'][i],
      detail === 'standard' && i % 2 === 0 ? 1 : 0, .67 * i);
  });
  mesh.canopy([.017, industrial ? .502 : .511, -.012], [.100, .105, .095],
    industrial ? '#5d694f' : '#7d8559', detail === 'standard' ? 1 : 0, .33);
}

function vegetation(mesh: AssetMesh, shrub: boolean, detail: Detail) {
  if (shrub) {
    const mounds: Vec[] = [[-.11, .082, .014], [.013, .102, -.035], [.113, .070, .039], [.002, .061, .069]];
    mounds.slice(0, detail === 'standard' ? 4 : 3).forEach((p, i) => {
      const radius: Vec = i === 1 ? [.105, .096, .092] : [.082, .067, .074];
      mesh.canopy(p, radius, ['#59694b', '#75805a', '#626f4d', '#6c784f'][i],
        i === 1 && detail === 'standard' ? 1 : 0, i * .61);
    });
    return;
  }
  // Three little groups of closed, tapered leaves with a consistent planted baseline.
  const roots: Vec[] = [[-.064, 0, .035], [.014, 0, -.039], [.067, 0, .035]];
  const bladeCount = detail === 'standard' ? 4 : 2;
  roots.forEach(([x, , z], group) => {
    for (let i = 0; i < bladeCount; i++) {
      const a = i * 2.4 + group;
      const side = .012 + (i % 2) * .009;
      const y = .038 + (i % 3) * .015;
      const leaf = new CylinderGeometry(0, .0065, Math.hypot(y, side), 3);
      const direction = new Vector3(Math.sin(a) * side, y, Math.cos(a) * side);
      // Move the broad base above zero before anchoring the bent stalk.
      leaf.rotateX(Math.atan2(side, y)).rotateY(a)
        .translate(x + direction.x / 2, y / 2 + .006, z + direction.z / 2);
      mesh.add('foliage', leaf, ['#66704d', '#7e8155', '#535f45', '#8b8455'][i]);
    }
  });
}

function crate(mesh: AssetMesh, detail: Detail) {
  mesh.box('wood', [0, .08, 0], [.166, .16, .122], '#866749');
  for (const side of [-1, 1]) {
    const z = side * .064;
    for (const x of [-.073, .073]) mesh.box('wood', [x, .075, z], [.019, .15, .018], '#a3825a');
    for (const y of [.028, .133]) mesh.box('wood', [0, y, z], [.131, .019, .018], '#a17e55');
    if (detail === 'standard') {
      for (let i = 0; i < 3; i++) {
        mesh.box('wood', [0, .048 + i * .032, side * .062], [.131, .029, .004],
          ['#785c42', '#94734f', '#866649'][i]);
      }
    }
  }
  for (const x of [-.084, .084]) {
    for (const y of [.019, .138]) mesh.box('wood', [x, y, 0], [.022, .024, .136], '#9f7e57');
  }
}

function barrel(mesh: AssetMesh, detail: Detail) {
  const segments = detail === 'standard' ? 12 : 8;
  const rows = [[.059, 0], [.068, .034], [.081, .105], [.068, .178], [.059, .21]];
  const lathe = new LatheGeometry(rows.map(([r, y]) => new Vector2(r, y)), segments);
  const colors = ['#8b6947', '#76583e', '#997552', '#826245'];
  mesh.add('wood', lathe, (triangle) => colors[Math.floor(triangle / ((rows.length - 1) * 2)) % colors.length]);
  mesh.add('wood', new CircleGeometry(.059, segments).rotateX(Math.PI / 2), '#795b41');
  mesh.add('wood', new CircleGeometry(.059, segments).rotateX(-Math.PI / 2).translate(0, .21, 0), '#957350');
  if (detail === 'standard') {
    for (const x of [-.019, .019]) {
      mesh.box('wood', [x, .2105, 0], [.0025, .001, .102], '#725639');
    }
  }
  for (const [y, radius] of [[.039, .070], [.170, .072]]) {
    mesh.add('iron', new CylinderGeometry(radius + .002, radius + .002, .011, segments, 1, true)
      .translate(0, y, 0));
  }
}

function fence(mesh: AssetMesh, detail: Detail) {
  for (const x of [-.351, .351]) {
    mesh.box('iron', [x, .12, 0], [.038, .24, .040]);
    mesh.box('iron', [x, .246, 0], [.033, .014, .031]);
    mesh.box('iron', [x, .015, 0], [.038, .03, .071]);
  }
  for (const y of [.061, .183]) mesh.box('iron', [0, y, 0], [.702, .016, .025]);
  const count = detail === 'standard' ? 9 : 5;
  for (let i = 0; i < count; i++) {
    const x = .62 * ((i + .5) / count - .5);
    mesh.box('iron', [x, .118, 0], [.011, .213, .012]);
    if (detail === 'standard') {
      mesh.add('iron', new CylinderGeometry(0, .009, .022, 4).translate(x, .227, 0));
    }
  }
}

function lamp(mesh: AssetMesh, detail: Detail) {
  mesh.rod('iron', [0, 0, 0], [0, .047, 0], .040, .029, 8);
  mesh.rod('iron', [0, .043, 0], [0, .354, 0], .019, .0105, 7);
  mesh.rod('iron', [0, .341, 0], [0, .371, 0], .019, .037, 6);
  mesh.rod('glass', [0, .368, 0], [0, .459, 0], .034, .047, 6);
  mesh.rod('iron', [0, .451, 0], [0, .470, 0], .054, .054, 6);
  mesh.rod('iron', [0, .470, 0], [0, .506, 0], .054, .009, 6);
  if (detail === 'standard') {
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3;
      mesh.rod('iron', [.034 * Math.sin(a), .371, .034 * Math.cos(a)],
        [.048 * Math.sin(a), .452, .048 * Math.cos(a)], .004, .004, 4);
    }
  }
}

function generate(kind: EnvironmentAssetKind, detail: Detail) {
  const mesh = new AssetMesh();
  switch (kind) {
    case 'deciduousTree': tree(mesh, false, detail); break;
    case 'industrialTree': tree(mesh, true, detail); break;
    case 'shrubs': vegetation(mesh, true, detail); break;
    case 'groundCover': vegetation(mesh, false, detail); break;
    case 'crate': crate(mesh, detail); break;
    case 'barrel': barrel(mesh, detail); break;
    case 'fence': fence(mesh, detail); break;
    case 'lamp': lamp(mesh, detail); break;
  }
  return mesh.finish();
}

function createPalette() {
  const materials = Object.fromEntries(Object.entries(surfaces).map(([surface, options]) => [
    surface, new MeshStandardMaterial({ ...options, name: `environment_${surface}` }),
  ])) as Record<Surface, MeshStandardMaterial>;
  const litGlass = new MeshStandardMaterial({
    ...surfaces.glass, color: '#bd9a64', emissive: '#efa852', emissiveIntensity: 1.15,
    name: 'environment_lamp_night',
  });
  return { materials, litGlass };
}

type Entry = { parts: Part[]; palette: ReturnType<typeof createPalette>; refs: number };
const cache = new Map<string, Entry>();
let activePalette: ReturnType<typeof createPalette> | undefined;
const empty = () => null;

function retain(key: string, kind: EnvironmentAssetKind, detail: Detail, notify: () => void) {
  let entry = cache.get(key);
  if (!entry) {
    const parts = generate(kind, detail);
    for (const { geometry } of parts) geometry.computeBoundingBox();
    const minY = Math.min(...parts.map(({ geometry }) => geometry.boundingBox!.min.y));
    const maxY = Math.max(...parts.map(({ geometry }) => geometry.boundingBox!.max.y));
    for (const { geometry } of parts) {
      geometry.translate(0, -minY, 0).scale(1, ENVIRONMENT_NOMINAL_SIZES[kind][1] / (maxY - minY), 1);
    }
    entry = { parts, refs: 0, palette: activePalette ??= createPalette() };
    cache.set(key, entry);
  }
  const active = entry;
  active.refs++;
  notify();
  return () => {
    if (--active.refs) return;
    cache.delete(key);
    for (const { geometry } of active.parts) geometry.dispose();
    if (!cache.size) {
      for (const material of Object.values(active.palette.materials)) material.dispose();
      active.palette.litGlass.dispose();
      activePalette = undefined;
    }
  };
}

function useAsset(kind: EnvironmentAssetKind, detail: Detail) {
  const key = `${kind}:${detail}`;
  const subscribe = useCallback((notify: () => void) => retain(key, kind, detail, notify), [key, kind, detail]);
  const snapshot = useCallback(() => cache.get(key) ?? null, [key]);
  return useSyncExternalStore(subscribe, snapshot, empty);
}

type AssetOptions = {
  kind: EnvironmentAssetKind;
  width?: number;
  height?: number;
  depth?: number;
  detail?: Detail;
  environment?: 'day' | 'night';
  materials?: Partial<Record<Surface | 'litGlass', Material>>;
  shadows?: boolean;
};

function assetScale(kind: EnvironmentAssetKind, width?: number, height?: number, depth?: number): Vec {
  const requested = [width, height, depth];
  if (!requested.every((n) => n === undefined || (Number.isFinite(n) && n > 0))) {
    throw new RangeError('Environmental asset dimensions must be positive and finite');
  }
  const [w, h, d] = ENVIRONMENT_NOMINAL_SIZES[kind];
  return [width === undefined ? 1 : width / w, height === undefined ? 1 : height / h, depth === undefined ? 1 : depth / d];
}

function assetMaterial(entry: Entry, surface: Surface, environment: 'day' | 'night', overrides?: AssetOptions['materials']) {
  if (surface === 'glass' && environment === 'night') {
    return overrides?.litGlass ?? entry.palette.litGlass;
  }
  return overrides?.[surface] ?? entry.palette.materials[surface];
}

export type ProceduralEnvironmentAssetProps = Omit<ThreeElements['group'], 'children' | 'dispose'> & AssetOptions;

export function ProceduralEnvironmentAsset({
  kind, detail = 'standard', environment = 'day', materials, width, height, depth, shadows = false, ...group
}: ProceduralEnvironmentAssetProps) {
  const entry = useAsset(kind, detail);
  return (
    <group {...group} dispose={null}>
      <group scale={assetScale(kind, width, height, depth)}>
        {entry?.parts.map(({ surface, geometry }) => (
          <mesh key={surface} name={surface} geometry={geometry} castShadow={shadows} receiveShadow={shadows}
            material={assetMaterial(entry, surface, environment, materials)} />
        ))}
      </group>
    </group>
  );
}

function BatchedSurface({ geometry, material, transforms, shadows, scale }: {
  geometry: BufferGeometry; material: Material; transforms: readonly Matrix4[]; shadows: boolean; scale: Vec;
}) {
  const mesh = useRef<InstancedMesh>(null);
  const invalidate = useThree((state) => state.invalidate);
  const [sx, sy, sz] = scale;
  useLayoutEffect(() => {
    const batch = mesh.current;
    if (!batch) return;
    const scaleVector = new Vector3(sx, sy, sz);
    const matrix = new Matrix4();
    transforms.forEach((transform, i) => batch.setMatrixAt(i, matrix.copy(transform).scale(scaleVector)));
    batch.instanceMatrix.needsUpdate = true;
    batch.computeBoundingBox();
    batch.computeBoundingSphere();
    invalidate();
  }, [transforms, sx, sy, sz, invalidate]);
  useLayoutEffect(() => {
    const batch = mesh.current;
    return () => batch?.dispose();
  }, [transforms.length]);

  return <instancedMesh ref={mesh} args={[undefined, undefined, transforms.length]}
    geometry={geometry} material={material} castShadow={shadows} receiveShadow={shadows} />;
}

export type ProceduralEnvironmentBatchProps = ProceduralEnvironmentAssetProps & {
  /** Positive-scale instance transforms in the batch parent's frame. */
  transforms: readonly Matrix4[];
};

/** Group repeated props of the same recipe in a bounded part of the scene. */
export function ProceduralEnvironmentBatch({
  kind, detail = 'standard', environment = 'day', materials, width, height, depth,
  shadows = false, transforms, ...group
}: ProceduralEnvironmentBatchProps) {
  const entry = useAsset(kind, detail);
  const scale = assetScale(kind, width, height, depth);
  return (
    <group {...group} dispose={null}>
      {transforms.length > 0 && entry?.parts.map(({ surface, geometry }) => (
        <BatchedSurface key={surface} geometry={geometry} scale={scale} transforms={transforms}
          material={assetMaterial(entry, surface, environment, materials)} shadows={shadows} />
      ))}
    </group>
  );
}
