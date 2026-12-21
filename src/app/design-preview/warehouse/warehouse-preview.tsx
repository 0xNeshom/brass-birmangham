'use client';

import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useLayoutEffect, useRef, useState } from 'react';
import { Box3, Mesh, OrthographicCamera, type BufferGeometry, type Material } from 'three';
import { ProceduralWarehouse } from '@/scene/procedural-warehouse';
import styles from './warehouse-preview.module.css';

const views = {
  'Three-quarter': [1.75, 1.72, 2.85],
  'South façade': [0, .26, 3],
  'East side': [3, .26, 0],
} satisfies Record<string, [number, number, number]>;

type View = keyof typeof views;
type Stats = {
  calls: number; triangles: number; geometries: number; materials: number;
  bytes: number; min: number[]; max: number[];
};

function Inspection({ view, copies, onStats }: { view: View; copies: number; onStats: (stats: Stats) => void }) {
  const { camera, viewport, invalidate } = useThree();
  const lastMeasurement = useRef("");
  useLayoutEffect(() => {
    if (!(camera instanceof OrthographicCamera)) return;
    const width = copies === 1 ? 1.82 : 4.9;
    const height = Math.max(1.21, width / viewport.aspect);
    const halfWidth = height * viewport.aspect / 2;
    const framed = new OrthographicCamera(-halfWidth, halfWidth, height / 2, -height / 2, .01, 25);
    framed.position.set(...views[view]);
    framed.lookAt(0, .26, 0);
    camera.copy(framed);
    invalidate();
  }, [camera, copies, invalidate, view, viewport.aspect]);

  // This inspection-only frame measures submissions after rendering the asset.
  useFrame(({ gl, scene, camera }) => {
    gl.render(scene, camera);
    if (!gl.info.render.calls) return;
    const geometries = new Set<BufferGeometry>();
    const materials = new Set<Material>();
    scene.traverse((object) => {
      if (!(object instanceof Mesh)) return;
      geometries.add(object.geometry);
      for (const material of [object.material].flat()) materials.add(material);
    });
    let bytes = 0;
    for (const geometry of geometries) {
      bytes += geometry.index?.array.byteLength ?? 0;
      for (const attribute of Object.values(geometry.attributes)) bytes += attribute.array.byteLength;
    }
    const bounds = new Box3().setFromObject(scene);
    const measurement = {
      calls: gl.info.render.calls, triangles: gl.info.render.triangles,
      geometries: geometries.size, materials: materials.size, bytes,
      min: bounds.min.toArray(), max: bounds.max.toArray(),
    };
    const fingerprint = JSON.stringify(measurement);
    if (lastMeasurement.current !== fingerprint) {
      lastMeasurement.current = fingerprint;
      onStats(measurement);
    }
  }, 1);
  return null;
}

export function WarehousePreview() {
  const [view, setView] = useState<View>('Three-quarter');
  const [night, setNight] = useState(false);
  const [copies, setCopies] = useState(false);
  const [simple, setSimple] = useState(false);
  const [stats, setStats] = useState<Stats>();
  return (
    <main id="main" className={styles.page}>
      <header>
        <h1>Greyhaven Warehouse 01</h1>
        <p>Procedural asset preview</p>
      </header>
      <div className={styles.controls}>
        {(Object.keys(views) as View[]).map((name) => (
          <button type="button" key={name} aria-pressed={view === name} onClick={() => setView(name)}>{name}</button>
        ))}
        <button type="button" aria-pressed={night} onClick={() => setNight(!night)}>Night lighting</button>
        <button type="button" aria-pressed={copies} onClick={() => setCopies(!copies)}>Three instances</button>
        <button type="button" aria-pressed={simple} onClick={() => setSimple(!simple)}>Simplified detail</button>
      </div>
      <div className={styles.stage} role="img" aria-label={`${view} view of the procedural warehouse under ${night ? 'night' : 'day'} lighting`}>
        <Canvas orthographic frameloop="demand" dpr={1} camera={{ near: .01, far: 25 }}
          fallback={<p>WebGL is unavailable in this browser.</p>}>
          <color attach="background" args={[night ? '#263139' : '#aaa08f']} />
          <hemisphereLight color={night ? '#adc4dd' : '#f8ecd6'} groundColor={night ? '#4b4147' : '#8b7e70'} intensity={night ? 1.27 : 2.15} />
          <directionalLight color={night ? '#869bce' : '#fff2df'} position={[-3, 5, 4]} intensity={night ? 1.05 : 2.15} />
          <directionalLight color={night ? '#f2b984' : '#f9eddc'} position={[4, 2, 1]} intensity={night ? .72 : .48} />
          {(copies ? [-1.55, 0, 1.55] : [0]).map((x) => (
            <ProceduralWarehouse key={x} position={[x, 0, 0]} detail={simple ? 'simplified' : 'standard'} />
          ))}
          <Inspection view={view} copies={copies ? 3 : 1} onStats={setStats} />
        </Canvas>
      </div>
      <output className={styles.metrics} data-measurement={stats ? JSON.stringify(stats) : undefined}>
        {stats && `${stats.triangles} triangles · ${stats.calls} draw calls · ${stats.geometries} geometries · ${stats.materials} materials`}
      </output>
    </main>
  );
}
