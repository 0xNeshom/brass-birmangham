'use client';

import { useCallback, useSyncExternalStore } from 'react';
import type { ThreeElements } from '@react-three/fiber';
import {
  BoxGeometry, CylinderGeometry, ExtrudeGeometry, MeshStandardMaterial, Shape, Vector2,
  type BufferGeometry, type Material,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const FACTORY_DIMENSIONS = { width: 1.86, depth: .98, height: .98 } as const;
export const WORKSHOP_DIMENSIONS = { width: .90, depth: .62, height: .51 } as const;

const palette = {
  stone: { color: '#a69b87', roughness: .95 },
  brick: { color: '#a16a55', roughness: .88 },
  darkBrick: { color: '#864f3e', roughness: .91 },
  roof: { color: '#62716f', roughness: .77, metalness: .15 },
  iron: { color: '#454944', roughness: .70, metalness: .25 },
  timber: { color: '#574538', roughness: .9 },
  glass: { color: '#526560', roughness: .48 },
};
type Surface = keyof typeof palette;
type Detail = 'standard' | 'simplified';
type ShapeOptions = {
  kind: 'factory' | 'workshop'; detail: Detail;
  factoryRoof: 'gable' | 'sawtooth'; chimney: 'tapered' | 'square' | 'none'; vent: boolean;
};

type Part = { surface: Surface; name: string; geometry: BufferGeometry };

class IndustrialMeshBuilder {
  private batches = new Map<Surface, BufferGeometry[]>();

  add(surface: Surface, geometry: BufferGeometry) {
    const list = this.batches.get(surface) ?? [];
    if (!this.batches.has(surface)) this.batches.set(surface, list);
    if (geometry.index) {
      list.push(geometry.toNonIndexed());
      geometry.dispose();
    } else {
      list.push(geometry);
    }
  }

  box(surface: Surface, x: number, y: number, z: number, w: number, h: number, d: number) {
    this.add(surface, new BoxGeometry(w, h, d).translate(x, y, z));
  }

  profile(surface: Surface, a: number, b: number, section: [number, number][], along: 'x' | 'z') {
    const shape = new Shape(section.map(([offset, y]) => new Vector2(along === 'x' ? -offset : offset, y)));
    const geometry = new ExtrudeGeometry(shape, { depth: b - a, bevelEnabled: false });
    if (along === 'x') geometry.rotateY(Math.PI / 2).translate(a, 0, 0);
    else geometry.translate(0, 0, a);
    this.add(surface, geometry);
  }

  gable(a: number, b: number, center: number, halfWidth: number, eave: number, ridge: number, along: 'x' | 'z') {
    const left = center - halfWidth;
    const right = center + halfWidth;
    this.profile('roof', a, b,
      [[left, eave], [center, ridge - .018], [right, eave],
        [right, eave + .018], [center, ridge], [left, eave + .018]], along);
  }

  finish(): Part[] {
    const names: Record<Surface, string> = {
      stone: 'Foundation and stone trim', brick: 'Walls and gables',
      darkBrick: 'Structural divisions and stack', roof: 'Roof sheets',
      iron: 'Window frames and iron details', timber: 'Doors', glass: 'Industrial glazing',
    };
    return Array.from(this.batches, ([surface, pieces]) => {
      const geometry = mergeGeometries(pieces);
      pieces.forEach((part) => part.dispose());
      if (!geometry) throw new Error(`Could not merge industrial surface ${surface}`);
      return { surface, name: names[surface], geometry };
    });
  }
}

function factory(builder: IndustrialMeshBuilder, { detail, factoryRoof, chimney }: ShapeOptions) {
  const standard = detail === 'standard';
  const { width, depth } = FACTORY_DIMENSIONS;
  const box = builder.box.bind(builder);
  box('stone', 0, .029, 0, width, .058, depth);
  box('stone', -.21, .068, 0, 1.37, .024, .94);
  box('brick', -.20, .275, -.04, 1.36, .39, .82);
  box('brick', .6825, .208, -.03, .435, .262, .78);
  box('brick', .68, .30, -.03, .40, .086, .80);
  box('darkBrick', -.20, .393, .379, 1.37, .024, .024);
  box('darkBrick', -.20, .231, .377, 1.36, .019, .022);
  // Side pilasters emphasize the repeated machine hall bays.
  for (const x of [-.866, -.59, -.305, -.025, .258, .465]) {
    box('darkBrick', x, .271, .39, .040, .382, .048);
  }
  for (const x of [-.729, -.446, -.164, .118, .363]) {
    box('glass', x, .314, .375, .138, .118, .014);
    box('stone', x, .251, .386, .152, .013, .026);
    if (standard) box('iron', x, .314, .385, .010, .116, .009);
  }
  for (const x of [-.73, -.44, -.16, .12, .36]) {
    box('glass', x, .314, -.453, .143, .108, .012);
  }
  box('timber', -.12, .157, .374, .198, .169, .018);
  box('timber', .688, .159, .366, .197, .196, .019);
  box('stone', .688, .266, .382, .224, .023, .033);
  box('glass', .688, .299, .376, .095, .042, .012);
  if (standard) {
    box('iron', .688, .161, .379, .009, .174, .007);
    box('glass', .902, .244, .12, .013, .091, .148);
    box('glass', .902, .244, -.16, .013, .091, .148);
  }

  if (factoryRoof === 'gable') {
    for (const x of [-.867, .445]) {
      builder.profile('brick', x, x + .028, [[-.447, .458], [.37, .458], [.37, .488], [-.039, .687], [-.447, .488]], 'x');
    }
    builder.gable(-.91, .506, -.04, .436, .47, .70, 'x');
    if (standard) {
      builder.gable(-.448, -.439, -.04, .419, .479, .702, 'x');
      builder.gable(.076, .085, -.04, .419, .479, .702, 'x');
    }
  } else {
    for (const [rear, front] of [[-.467, -.188], [-.188, .091], [.091, .37]]) {
      builder.profile('brick', -.88, .48, [[rear, .465], [front, .465], [front, .62]], 'x');
      builder.profile('roof', -.91, .506,
        [[rear - .008, .468], [front, .615], [front, .633], [rear - .008, .484]], 'x');
      box('glass', -.20, .559, front + .002, 1.24, .077, .01);
    }
  }
  // The lower pitched power house is attached to the tall mill hall.
  builder.profile('brick', .878, .90, [[-.42, .324], [.367, .324], [.367, .348], [-.027, .463], [-.42, .348]], 'x');
  builder.gable(.467, .918, -.027, .415, .329, .476, 'x');

  if (chimney === 'none') return;
  const x = .693;
  const z = -.208;
  box('stone', x, .390, z, .265, .12, .247);
  if (chimney === 'square') {
    box('darkBrick', x, .678, z, .156, .55, .156);
    box('darkBrick', x, .948, z, .191, .060, .191);
    box('iron', x, .979, z, .109, .002, .109);
    return;
  }
  const facets = standard ? 8 : 6;
  builder.add('darkBrick', new CylinderGeometry(.070, .105, .548, facets).translate(x, .683, z));
  builder.add('darkBrick', new CylinderGeometry(.091, .080, .046, facets).translate(x, .955, z));
  builder.add('iron', new CylinderGeometry(.058, .058, .002, facets).translate(x, .979, z));
}

function workshop(builder: IndustrialMeshBuilder, { detail, vent }: ShapeOptions) {
  const standard = detail === 'standard';
  const box = builder.box.bind(builder);
  box('stone', 0, .021, 0, .90, .042, .62);
  box('stone', 0, .047, 0, .864, .014, .578);
  box('brick', 0, .168, -.008, .819, .236, .507);
  box('darkBrick', -.387, .165, .261, .057, .23, .061);
  box('darkBrick', .387, .165, .261, .057, .23, .061);
  for (const z of [-.282, .260]) {
    builder.profile('brick', z, z + .022, [[-.41, .274], [.41, .274], [.41, .303], [0, .495], [-.41, .303]], 'z');
  }
  builder.gable(-.302, .302, 0, .442, .284, .51, 'z');
  box('timber', -.161, .151, .268, .292, .208, .017);
  box('darkBrick', -.161, .263, .279, .324, .027, .027);
  box('iron', -.161, .15, .279, .008, .189, .008);
  box('glass', .195, .194, .269, .19, .105, .017);
  box('stone', .195, .137, .280, .21, .016, .032);
  box('glass', 0, .355, .285, .103, .066, .013);
  box('iron', .195, .194, .281, .009, .101, .007);
  if (standard) {
    box('timber', -.161, .113, .28, .267, .014, .007);
    box('glass', .412, .191, -.090, .014, .097, .156);
    box('stone', .418, .139, -.090, .025, .016, .171);
    box('glass', -.412, .191, -.09, .014, .097, .156);
    builder.gable(-.010, .002, 0, .431, .295, .51, 'z');
  }
  if (vent) {
    box('iron', .212, .427, -.158, .096, .072, .091);
    box('roof', .212, .466, -.158, .123, .017, .116);
  }
}

function buildPalette() {
  const materials = Object.fromEntries(Object.entries(palette).map(([name, settings]) => [
    name, new MeshStandardMaterial({ name: `works_${name}`, ...settings }),
  ])) as Record<Surface, MeshStandardMaterial>;
  const nightGlass = new MeshStandardMaterial({
    ...palette.glass, name: 'works_glass_night', emissive: '#e69e52', emissiveIntensity: .7,
  });
  return { materials, nightGlass };
}

type Entry = { parts: Part[]; palette: ReturnType<typeof buildPalette>; users: number };
const cache = new Map<string, Entry>();
let sharedPalette: ReturnType<typeof buildPalette> | undefined;
const empty = () => null;

function retain(key: string, options: ShapeOptions, notify: () => void) {
  let entry = cache.get(key);
  if (!entry) {
    const builder = new IndustrialMeshBuilder();
    if (options.kind === 'factory') factory(builder, options);
    else workshop(builder, options);
    entry = { parts: builder.finish(), palette: sharedPalette ??= buildPalette(), users: 0 };
    cache.set(key, entry);
  }
  const active = entry;
  active.users++;
  notify();
  return () => {
    if (--active.users) return;
    cache.delete(key);
    for (const part of active.parts) part.geometry.dispose();
    if (!cache.size) {
      for (const material of Object.values(active.palette.materials)) material.dispose();
      active.palette.nightGlass.dispose();
      sharedPalette = undefined;
    }
  };
}

type WorksProps = Omit<ThreeElements['group'], 'children' | 'dispose'> & {
  width?: number; depth?: number; height?: number; detail?: Detail;
  environment?: 'day' | 'night';
  materials?: Partial<Record<Surface | 'nightGlass', Material>>;
};
export type ProceduralIndustrialFactoryProps = WorksProps & {
  roof?: 'gable' | 'sawtooth'; chimney?: 'tapered' | 'square' | 'none';
};
export type ProceduralIndustrialWorkshopProps = WorksProps & { vent?: boolean };

function IndustrialBuilding({
  kind, factoryRoof, chimney, vent, detail = 'standard', environment = 'day',
  materials, width, depth, height, name, ...group
}: WorksProps & Omit<ShapeOptions, 'detail'>) {
  const defaults = kind === 'factory' ? FACTORY_DIMENSIONS : WORKSHOP_DIMENSIONS;
  const roofHeight = factoryRoof === 'sawtooth' ? .633 : detail === 'standard' ? .702 : .70;
  const modelHeight = kind === 'factory' && chimney === 'none' ? roofHeight : defaults.height;
  const dimensions = [width ?? defaults.width, height ?? modelHeight, depth ?? defaults.depth];
  if (!dimensions.every((value) => value > 0 && Number.isFinite(value))) {
    throw new RangeError('Industrial building dimensions must be positive finite numbers');
  }
  const key = JSON.stringify([kind, detail, factoryRoof, chimney, vent]);
  const subscribe = useCallback((notify: () => void) => retain(key, {
    kind, detail, factoryRoof, chimney, vent,
  }, notify), [key, kind, detail, factoryRoof, chimney, vent]);
  const snapshot = useCallback(() => cache.get(key) ?? null, [key]);
  const asset = useSyncExternalStore(subscribe, snapshot, empty);
  const [x, y, z] = dimensions;
  return (
    <group {...group} dispose={null} name={name}>
      <group scale={[x / defaults.width, y / modelHeight, z / defaults.depth]}>
        {asset?.parts.map((part) => (
          <mesh key={part.surface} name={part.name} geometry={part.geometry} castShadow receiveShadow
            material={part.surface === 'glass' && environment === 'night'
              ? materials?.nightGlass ?? asset.palette.nightGlass
              : materials?.[part.surface] ?? asset.palette.materials[part.surface]} />
        ))}
      </group>
    </group>
  );
}

/** Manufacturing hall with a low power house and a configurable stack. Loading side faces +Z. */
export function ProceduralIndustrialFactory({
  roof = 'gable', chimney = 'tapered', name = 'ProceduralIndustrialFactory', ...props
}: ProceduralIndustrialFactoryProps) {
  return <IndustrialBuilding {...props} kind="factory" factoryRoof={roof} chimney={chimney} vent={false} name={name} />;
}

/** Compact repair shop with a street-facing gable. Door faces +Z. */
export function ProceduralIndustrialWorkshop({
  vent = false, name = 'ProceduralIndustrialWorkshop', ...props
}: ProceduralIndustrialWorkshopProps) {
  return <IndustrialBuilding {...props} kind="workshop" factoryRoof="gable" chimney="none" vent={vent} name={name} />;
}
