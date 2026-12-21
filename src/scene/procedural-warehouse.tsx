'use client';

import { useCallback, useSyncExternalStore } from 'react';
import type { ThreeElements } from '@react-three/fiber';
import {
  BoxGeometry, ExtrudeGeometry, MeshStandardMaterial, Shape, Vector2,
  type BufferGeometry, type Material,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const WAREHOUSE_DIMENSIONS = { width: 1.25, depth: 0.70, height: 0.58 } as const;
type Detail = 'standard' | 'simplified';
type Surface = 'stone' | 'brick' | 'pier' | 'roof' | 'timber' | 'glass' | 'iron';

const surfaces = {
  stone: { color: '#aaa08a', roughness: 0.93 },
  brick: { color: '#a16a55', roughness: 0.88 },
  pier: { color: '#935c47', roughness: 0.9 },
  roof: { color: '#697a76', roughness: 0.74, metalness: 0.15 },
  timber: { color: '#534032', roughness: 0.9 },
  glass: { color: '#52605b', roughness: 0.37, metalness: 0.12 },
  iron: { color: '#464943', roughness: 0.63, metalness: 0.3 },
} satisfies Record<Surface, ConstructorParameters<typeof MeshStandardMaterial>[0]>;

type Part = { surface: Surface; geometry: BufferGeometry; label: string };
type WarehouseResources = {
  parts: Part[];
  materials: Record<Surface, MeshStandardMaterial>;
};

function buildWarehouse(detail: Detail): WarehouseResources {
  const batches = new Map<Surface, { label: string; pieces: BufferGeometry[] }>();

  function add(surface: Surface, label: string, geometry: BufferGeometry) {
    let batch = batches.get(surface);
    if (!batch) {
      batch = { label, pieces: [] };
      batches.set(surface, batch);
    }
    // ExtrudeGeometry is non-indexed. Normalize box input before batching.
    if (geometry.index) {
      const triangles = geometry.toNonIndexed();
      geometry.dispose();
      geometry = triangles;
    }
    batch.pieces.push(geometry);
  }

  function box(surface: Surface, label: string, x: number, y: number, z: number, w: number, h: number, d: number) {
    add(surface, label, new BoxGeometry(w, h, d).translate(x, y, z));
  }

  // Extrude an east-facing section along +X. Shape X maps to local -Z.
  function profile(surface: Surface, label: string, start: number, end: number, section: [number, number][]) {
    const shape = new Shape(section.map(([z, y]) => new Vector2(-z, y)));
    add(surface, label, new ExtrudeGeometry(shape, { bevelEnabled: false, depth: end - start })
      .rotateY(Math.PI / 2).translate(start, 0, 0));
  }

  box('stone', 'Foundation', 0, .0265, 0, 1.25, .053, .70);
  box('stone', 'Foundation', 0, .061, 0, 1.222, .016, .678);
  box('brick', 'Walls and gables', 0, .2275, -.307, 1.20, .317, .054);

  for (const [start, end] of [[-.605, -.565], [.565, .605]]) {
    profile('brick', 'Walls and gables', start, end,
      [[-.318, .069], [.316, .069], [.316, .409], [0, .564], [-.318, .408]]);
  }

  // Door backs sit 0.033 units behind the face of the piers.
  box('brick', 'Walls and gables', 0, .348, .298, 1.20, .076, .060);
  box('brick', 'Walls and gables', 0, .193, .257, 1.13, .248, .028);
  const openings = [[-.515, -.390], [-.279, -.025], [.077, .333]];
  const piers = [[-.601, -.515], [-.390, -.279], [-.025, .077], [.333, .601]];
  for (const [a, b] of piers) {
    box('pier', 'Brick piers and loading-bay headers', (a + b) / 2, .190, .301, b - a, .242, .068);
  }

  for (const [a, b] of openings) {
    const x = (a + b) / 2;
    box('timber', 'Recessed loading and personnel doors', x, .186, .290, b - a - .008, .234, .014);
    box('pier', 'Brick piers and loading-bay headers', x, .313, .332, b - a + .024, .017, .019);
    if (detail === 'standard') {
      for (const y of [.115, .266]) {
        box('timber', 'Recessed loading and personnel doors', x, y, .300, b - a - .027, .012, .008);
      }
      if (b - a > .2) box('iron', 'Mullions, straps and gutter', x, .186, .298, .006, .22, .005);
    }
  }

  for (const x of [-.4525, -.152, .205, .454]) {
    box('glass', 'Industrial windows', x, .352, .331, .103, .038, .008);
    if (detail === 'standard') box('iron', 'Mullions, straps and gutter', x, .352, .337, .007, .037, .004);
  }
  if (detail === 'standard') {
    for (const x of [-.411, -.137, .137, .411]) {
      box('glass', 'Industrial windows', x, .264, -.336, .108, .062, .006);
    }
  }

  profile('roof', 'Pitched slate roof and seams', -.621, .621,
    [[-.35, .391], [0, .563], [.35, .391], [.35, .406], [0, .58], [-.35, .406]]);
  box('iron', 'Mullions, straps and gutter', 0, .388, .342, 1.22, .010, .012);
  if (detail === 'standard') {
    for (const x of [-.318, .318]) {
      profile('roof', 'Pitched slate roof and seams', x - .004, x + .004,
        [[-.337, .410], [0, .575], [.337, .410], [.337, .417], [0, .579], [-.337, .417]]);
    }
  }

  const parts = Array.from(batches, ([surface, { label, pieces }]) => {
    const geometry = mergeGeometries(pieces);
    for (const piece of pieces) piece.dispose();
    if (!geometry) throw new Error(`Could not combine warehouse geometry for ${surface}`);
    return { label, surface, geometry };
  });
  const materials = Object.fromEntries(
    (Object.keys(surfaces) as Surface[]).map((key) => [
      key, new MeshStandardMaterial({ name: `warehouse_${key}`, ...surfaces[key] }),
    ]),
  ) as WarehouseResources['materials'];
  return { parts, materials };
}

const cache = new Map<Detail, { resources: WarehouseResources; users: number }>();

function subscribeToWarehouse(detail: Detail, onChange: () => void) {
  let entry = cache.get(detail);
  if (!entry) {
    entry = { resources: buildWarehouse(detail), users: 0 };
    cache.set(detail, entry);
  }
  entry.users++;
  onChange();

  return () => {
    if (--entry.users !== 0) return;
    cache.delete(detail);
    for (const { geometry } of entry.resources.parts) geometry.dispose();
    for (const material of Object.values(entry.resources.materials)) material.dispose();
  };
}

const noResources = () => null;

export type ProceduralWarehouseProps = Omit<ThreeElements['group'], 'children' | 'dispose'> & {
  width?: number;
  depth?: number;
  height?: number;
  wallMaterial?: Material;
  roofMaterial?: Material;
  doorMaterial?: Material;
  detail?: Detail;
};

/** A Y-up warehouse with a centered ground pivot and its loading façade toward +Z. */
export function ProceduralWarehouse({
  width = WAREHOUSE_DIMENSIONS.width,
  depth = WAREHOUSE_DIMENSIONS.depth,
  height = WAREHOUSE_DIMENSIONS.height,
  wallMaterial, roofMaterial, doorMaterial,
  detail = 'standard',
  name = 'ProceduralWarehouse',
  ...groupProps
}: ProceduralWarehouseProps) {
  const subscribe = useCallback((onChange: () => void) => subscribeToWarehouse(detail, onChange), [detail]);
  const snapshot = useCallback(() => cache.get(detail)?.resources ?? null, [detail]);
  const warehouse = useSyncExternalStore(subscribe, snapshot, noResources);
  if (![width, depth, height].every((size) => Number.isFinite(size) && size > 0)) {
    throw new RangeError('Warehouse dimensions must be positive and finite');
  }

  const overrides = { brick: wallMaterial, roof: roofMaterial, timber: doorMaterial };
  return (
    <group {...groupProps} name={name} dispose={null}>
      <group scale={[width / WAREHOUSE_DIMENSIONS.width, height / WAREHOUSE_DIMENSIONS.height, depth / WAREHOUSE_DIMENSIONS.depth]}>
        {warehouse?.parts.map(({ label, surface, geometry }) => (
          <mesh
            key={surface} name={label} geometry={geometry} castShadow receiveShadow
            material={(surface in overrides ? overrides[surface as keyof typeof overrides] : undefined) ?? warehouse.materials[surface]}
          />
        ))}
      </group>
    </group>
  );
}
