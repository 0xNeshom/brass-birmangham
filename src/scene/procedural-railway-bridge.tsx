'use client';

import { useCallback, useSyncExternalStore } from 'react';
import type { ThreeElements } from '@react-three/fiber';
import { BoxGeometry, Matrix4, MeshStandardMaterial, type BufferGeometry, type Material } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const palette = {
  deck: { color: '#454945', roughness: .85, metalness: .22 },
  frame: { color: '#38413d', roughness: .77, metalness: .25 },
  stone: { color: '#918774', roughness: .95 },
  brick: { color: '#8c5947', roughness: .92 },
  rail: { color: '#77776c', roughness: .55, metalness: .37 },
  timber: { color: '#594638', roughness: .95 },
};
type Surface = keyof typeof palette;
type Shape = {
  spanLength: number; deckWidth: number; deckThickness: number; deckHeight: number;
  girderHeight: number; trackStartOffset: number; trackEndOffset: number;
  detail: 'standard' | 'simplified'; girder: 'lattice' | 'plate';
};

export const BRIDGE_DEFAULTS = {
  spanLength: 2.5, deckWidth: .72, deckThickness: .10, deckHeight: .49, girderHeight: .27,
  trackStartOffset: 0, trackEndOffset: 0, detail: 'standard', girder: 'lattice',
} as const;
export const BRIDGE_TRACK_TOP_ALLOWANCE = .043;
const TRACK_HALF_WIDTH = .224;
const FRAME_INSET = .055;

type Resources = { surface: Surface; geometry: BufferGeometry; material: MeshStandardMaterial }[];

function buildBridge(shape: Shape): Resources {
  const { spanLength: length, deckWidth: width, deckThickness: thickness, deckHeight: top,
    girderHeight, trackStartOffset: start, trackEndOffset: end, detail, girder } = shape;
  const underside = top - thickness;
  const batches = new Map<Surface, BufferGeometry[]>();
  const trackShear = new Matrix4().set(
    1, 0, 0, 0, 0, 1, 0, 0,
    (end - start) / length, 0, 1, (start + end) / 2,
    0, 0, 0, 1,
  );

  function add(surface: Surface, geometry: BufferGeometry) {
    const pieces = batches.get(surface) ?? [];
    if (!batches.has(surface)) batches.set(surface, pieces);
    pieces.push(geometry);
  }

  function box(surface: Surface, x: number, y: number, z: number, w: number, h: number, d: number, alongTrack = false) {
    const geometry = new BoxGeometry(w, h, d).translate(x, y, z);
    add(surface, alongTrack ? geometry.applyMatrix4(trackShear) : geometry);
  }

  box('deck', 0, top - thickness / 2, 0, length, thickness, width);
  const supportLength = length * .125;
  for (const x of [-1, 1].map((side) => side * (length - supportLength) / 2)) {
    const base = supportLength * .8;
    const shoulder = underside * .19;
    box('stone', x, underside * .11, 0, supportLength, underside * .22, width);
    box('brick', x, underside * .5, 0, base, underside * .62, width * .87);
    box('stone', x, underside - shoulder / 2, 0, supportLength, shoulder, width * .97);
  }

  const panelCount = detail === 'standard' ? 6 : 4;
  const run = length - Math.min(.11, length * .09);
  const postWidth = Math.min(.044, length * .024);
  for (const z of [-1, 1].map((side) => side * (width / 2 - .02))) {
    if (girder === 'plate') {
      box('frame', 0, top + girderHeight * .47, z, run, girderHeight, .037);
    } else {
      box('frame', 0, top + girderHeight, z, run + postWidth, .042, .038);
      box('frame', 0, top + .015, z, run + postWidth, .033, .038);
      for (let i = 0; i <= panelCount; i++) {
        const x = -run / 2 + i * run / panelCount;
        box('frame', x, top + girderHeight / 2, z, postWidth, girderHeight, .037);
        if (i === panelCount) break;
        const dx = run / panelCount;
        const rise = (girderHeight - .025) * (i % 2 === 0 ? 1 : -1);
        add('frame', new BoxGeometry(Math.hypot(dx, rise), .025, .027)
          .rotateZ(Math.atan2(rise, dx)).translate(x + dx / 2, top + girderHeight / 2 + .004, z));
      }
    }
  }

  // Shear the entire track strip so its end sections stay in the span end planes.
  const ties = detail === 'standard' ? 19 : 11;
  for (let i = 0; i < ties; i++) {
    const x = length * ((i + .5) / ties - .5);
    box('timber', x, top + .009, 0, Math.min(.052, length / ties * .65), .020, .448, true);
  }
  for (const z of [-.128, .128]) {
    box('rail', 0, top + .029, z, length, .024, .018, true);
    box('rail', 0, top + .040, z, length, .006, .027, true);
  }

  return Array.from(batches, ([surface, parts]) => {
    const geometry = mergeGeometries(parts);
    parts.forEach((part) => part.dispose());
    if (!geometry) throw new Error(`Cannot merge bridge surface ${surface}`);
    return { surface, geometry, material: new MeshStandardMaterial({ name: `bridge_${surface}`, ...palette[surface] }) };
  });
}

type Entry = { resources: Resources; users: number };
const cache = new Map<string, Entry>();
const empty = () => null;

function retainBridge(key: string, shape: Shape, onChange: () => void) {
  let entry = cache.get(key);
  if (!entry) {
    entry = { resources: buildBridge(shape), users: 0 };
    cache.set(key, entry);
  }
  const active = entry;
  active.users++;
  onChange();
  return () => {
    if (--active.users) return;
    cache.delete(key);
    for (const part of active.resources) {
      part.geometry.dispose();
      part.material.dispose();
    }
  };
}

export type ProceduralRailwayBridgeProps = Omit<ThreeElements['group'], 'children' | 'dispose'> &
  Partial<Shape> & { materials?: Partial<Record<Surface, Material>> };

/** Local +X runs from end A to B. Y=0 is the illustrative abutment base. */
export function ProceduralRailwayBridge({
  spanLength = BRIDGE_DEFAULTS.spanLength, deckWidth = BRIDGE_DEFAULTS.deckWidth,
  deckThickness = BRIDGE_DEFAULTS.deckThickness, deckHeight = BRIDGE_DEFAULTS.deckHeight,
  girderHeight = BRIDGE_DEFAULTS.girderHeight, trackStartOffset = 0, trackEndOffset = 0,
  detail = 'standard', girder = 'lattice', materials, name = 'ProceduralRailwayBridge', ...group
}: ProceduralRailwayBridgeProps) {
  if (![spanLength, deckWidth, deckThickness, deckHeight, girderHeight].every((n) => Number.isFinite(n) && n > 0)
    || ![trackStartOffset, trackEndOffset].every(Number.isFinite)
    || deckHeight <= deckThickness || girderHeight <= .042
    || Math.max(Math.abs(trackStartOffset), Math.abs(trackEndOffset)) + TRACK_HALF_WIDTH + FRAME_INSET > deckWidth / 2) {
    throw new RangeError('Bridge dimensions must leave clearance for the deck, girders, and track');
  }
  const key = JSON.stringify([spanLength, deckWidth, deckThickness, deckHeight, girderHeight,
    trackStartOffset, trackEndOffset, detail, girder]);
  const subscribe = useCallback((notify: () => void) => retainBridge(key, {
    spanLength, deckWidth, deckThickness, deckHeight, girderHeight, trackStartOffset, trackEndOffset, detail, girder,
  }, notify), [key, spanLength, deckWidth, deckThickness, deckHeight, girderHeight,
    trackStartOffset, trackEndOffset, detail, girder]);
  const snapshot = useCallback(() => cache.get(key)?.resources ?? null, [key]);
  const parts = useSyncExternalStore(subscribe, snapshot, empty);
  return (
    <group {...group} name={name} dispose={null}>
      {parts?.map(({ surface, geometry, material }) => (
        <mesh key={surface} name={surface} geometry={geometry}
          material={materials?.[surface] ?? material} castShadow receiveShadow />
      ))}
    </group>
  );
}
