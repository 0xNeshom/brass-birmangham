'use client';

import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Box3, Mesh, OrthographicCamera, Vector3, type BufferGeometry, type Material } from 'three';
import { BRIDGE_DEFAULTS, BRIDGE_TRACK_TOP_ALLOWANCE, ProceduralRailwayBridge } from '@/scene/procedural-railway-bridge';
import styles from '../warehouse/warehouse-preview.module.css';
import { b1Layout as layout } from './b1-layout';

const views = ['Three-quarter', 'Side elevation', 'Top-down'] as const;
type View = typeof views[number];
const trackTop = BRIDGE_DEFAULTS.deckHeight + BRIDGE_TRACK_TOP_ALLOWANCE;
const cameras: Record<View, [number, number, number]> = {
  'Three-quarter': [2.65, 2.18, 3.7],
  'Side elevation': [0, 0, 4.8],
  'Top-down': [0, 5, 0],
};

type Stats = {
  calls: number; triangles: number; geometries: number; materials: number;
  bounds: number[][]; ends: number[][]; trackCenters: number[][]; deckBounds: number[][];
};

function Inspector({ view, onStats }: { view: View; onStats: (s: Stats) => void }) {
  const { camera, viewport, invalidate } = useThree();
  const last = useRef('');
  useLayoutEffect(() => {
    if (!(camera instanceof OrthographicCamera)) return;
    const height = Math.max(view === 'Side elevation' ? 1.55 : 2.90, 4.05 / viewport.aspect);
    const width = height * viewport.aspect;
    const framed = new OrthographicCamera(-width / 2, width / 2, height / 2, -height / 2, .01, 30);
    const center = new Vector3(layout.anchor[0], .35, layout.anchor[1]);
    const offset = new Vector3(...cameras[view]).applyAxisAngle(new Vector3(0, 1, 0), layout.yaw);
    framed.position.copy(center).add(offset);
    if (view === 'Top-down') framed.up.set(0, 0, -1);
    framed.lookAt(center);
    camera.copy(framed);
    invalidate();
  }, [camera, viewport.aspect, invalidate, view]);

  useFrame(({ gl, scene, camera }) => {
    const bridge = scene.getObjectByName('B1 asset');
    gl.render(scene, camera);
    if (!bridge?.children.length) return;
    const geometries = new Set<BufferGeometry>();
    const materials = new Set<Material>();
    const bounds = new Box3();
    bridge.traverse((part) => {
      if (!(part instanceof Mesh)) return;
      geometries.add(part.geometry);
      for (const material of [part.material].flat()) materials.add(material);
      // The asset batches have identity transforms in the bridge frame.
      part.geometry.computeBoundingBox();
      bounds.union(part.geometry.boundingBox!);
    });
    const ends = [bounds.min.x, bounds.max.x].map((x) => {
      const p = bridge.localToWorld(new Vector3(x, 0, 0));
      return [p.x, p.z];
    });
    const rail = bridge.getObjectByName('rail') as Mesh<BufferGeometry>;
    const deck = bridge.getObjectByName('deck') as Mesh<BufferGeometry>;
    const railPositions = rail.geometry.getAttribute('position');
    const deckBounds = deck.geometry.boundingBox!;
    const trackCenters = [bounds.min.x, bounds.max.x].map((x) => {
      let minZ = Infinity;
      let maxZ = -Infinity;
      for (let i = 0; i < railPositions.count; i++) {
        if (Math.abs(railPositions.getX(i) - x) > 1e-6) continue;
        minZ = Math.min(minZ, railPositions.getZ(i));
        maxZ = Math.max(maxZ, railPositions.getZ(i));
      }
      const p = bridge.localToWorld(new Vector3(x, trackTop, (minZ + maxZ) / 2));
      return p.toArray();
    });
    const data: Stats = {
      calls: gl.info.render.calls, triangles: gl.info.render.triangles,
      geometries: geometries.size, materials: materials.size,
      bounds: [bounds.min.toArray(), bounds.max.toArray()], ends, trackCenters,
      deckBounds: [deckBounds.min.toArray(), deckBounds.max.toArray()],
    };
    const key = JSON.stringify(data);
    if (last.current !== key) {
      last.current = key;
      onStats(data);
    }
  }, 1);
  return null;
}

function Datum({ start, end, y, color }: {
  start: [number, number]; end: [number, number]; y: number; color: string;
}) {
  const positions = useMemo(() => {
    const count = Math.ceil(Math.hypot(end[0] - start[0], end[1] - start[1]) / .13);
    return new Float32Array(Array.from({ length: count }, (_, i) =>
      [i / count, (i + .58) / count].flatMap((t) =>
        [start[0] + t * (end[0] - start[0]), y, start[1] + t * (end[1] - start[1])]),
    ).flat());
  }, [start, end, y]);
  return (
    <lineSegments>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <lineBasicMaterial color={color} toneMapped={false} />
    </lineSegments>
  );
}

export function BridgePreview() {
  const [view, setView] = useState<View>('Three-quarter');
  const [night, setNight] = useState(false);
  const [guides, setGuides] = useState(true);
  const [simple, setSimple] = useState(false);
  const [stats, setStats] = useState<Stats>();
  return (
    <main id="main" className={styles.page}>
      <header>
        <h1>B1 Railway Bridge</h1>
        <p>Greyhaven · Lower Calder Cut crossing</p>
      </header>
      <div className={styles.controls}>
        {views.map((name) => <button type="button" key={name} aria-pressed={view === name} onClick={() => setView(name)}>{name}</button>)}
        <button type="button" aria-pressed={night} onClick={() => setNight(!night)}>Night lighting</button>
        <button type="button" aria-pressed={guides} onClick={() => setGuides(!guides)}>Alignment guides</button>
        <button type="button" aria-pressed={simple} onClick={() => setSimple(!simple)}>Simplified detail</button>
      </div>
      <div className={styles.stage} role="img" aria-label={`${view} of bridge B1 under ${night ? 'night' : 'day'} lighting`}>
        <Canvas orthographic frameloop="demand" dpr={1} fallback={<p>WebGL is unavailable.</p>}>
          <color attach="background" args={[night ? '#243039' : '#c1b49b']} />
          <hemisphereLight color={night ? '#bbc9e8' : '#f7efdf'} groundColor="#8e7b68" intensity={night ? 1.65 : 2.1} />
          <directionalLight color={night ? '#90b0ec' : '#fff2db'} position={[-3, 5, 4]} intensity={night ? 1.5 : 2.4} />
          <directionalLight color={night ? '#eac291' : '#fbebd6'} position={[4, 2, -1]} intensity={night ? 1.1 : .65} />
          <group position={[layout.anchor[0], 0, layout.anchor[1]]} rotation={[0, layout.yaw, 0]}>
            <ProceduralRailwayBridge name="B1 asset" spanLength={layout.spanLength} deckWidth={layout.deckWidth}
              trackStartOffset={layout.trackStartOffset} trackEndOffset={layout.trackEndOffset}
              detail={simple ? 'simplified' : 'standard'} />
            {guides && <>
              <Datum start={layout.canalGuide[0]} end={layout.canalGuide[1]} y={layout.canalDatum}
                color={night ? '#98e3e0' : '#18645f'} />
              {layout.railGuides.map(([start, end], i) => (
                <Datum key={i} start={start} end={end} y={trackTop} color={night ? '#e3b985' : '#68402b'} />
              ))}
            </>}
          </group>
          <Inspector view={view} onStats={setStats} />
        </Canvas>
      </div>
      <p>Teal dashes mark the canal axis at an illustrative datum. Brown dashes mark the rail approach axis.</p>
      <output className={styles.metrics} data-measurement={stats ? JSON.stringify(stats) : undefined}>
        {stats && `${stats.triangles} bridge triangles · ${stats.calls} draw calls${guides ? ' including alignment guides' : ''} · ${stats.geometries} bridge geometries · ${stats.materials} bridge materials`}
      </output>
    </main>
  );
}
