'use client';

import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useLayoutEffect, useRef, useState } from 'react';
import { Box3, Mesh, OrthographicCamera, type BufferGeometry, type Material } from 'three';
import { ProceduralIndustrialFactory, ProceduralIndustrialWorkshop } from '@/scene/procedural-industrial-buildings';
import styles from '../warehouse/warehouse-preview.module.css';

const selections = ['Factory', 'Workshop', 'Together'] as const;
type Selection = typeof selections[number];

type Stats = {
  calls: number; triangles: number; geometries: number; materials: number; bytes: number;
  bounds: number[][]; emissive: number;
};

function Inspect({ selection, repeated, front, onStats }: {
  selection: Selection; repeated: boolean; front: boolean; onStats: (value: Stats) => void;
}) {
  const { camera, viewport, invalidate } = useThree();
  const last = useRef('');
  useLayoutEffect(() => {
    if (!(camera instanceof OrthographicCamera)) return;
    const centerY = selection === 'Workshop' ? .255 : .465;
    const width = repeated ? (selection === 'Factory' ? 6.8 : 3.55)
      : selection === 'Together' ? 3.6 : selection === 'Factory' ? 2.87 : 1.58;
    const height = Math.max(centerY * 2.5, width / viewport.aspect);
    const halfWidth = height * viewport.aspect / 2;
    const framed = new OrthographicCamera(-halfWidth, halfWidth, height / 2, -height / 2, .01, 28);
    framed.position.set(front ? 0 : 2.2, front ? centerY : centerY + 1.45, 3.7);
    framed.lookAt(0, centerY, 0);
    camera.copy(framed);
    invalidate();
  }, [camera, viewport.aspect, invalidate, selection, repeated, front]);

  useFrame(({ gl, scene, camera }) => {
    gl.render(scene, camera);
    if (!gl.info.render.calls) return;
    const geometry = new Set<BufferGeometry>();
    const materials = new Set<Material>();
    let emissive = 0;
    scene.traverse((object) => {
      if (!(object instanceof Mesh)) return;
      geometry.add(object.geometry);
      for (const material of [object.material].flat()) {
        materials.add(material);
        if (material.name === 'works_glass_night') emissive++;
      }
    });
    const bytes = [...geometry].reduce((sum, item) => sum
      + (item.index?.array.byteLength ?? 0)
      + Object.values(item.attributes).reduce((n, attribute) => n + attribute.array.byteLength, 0), 0);
    const bounds = new Box3().setFromObject(scene);
    const stats = {
      calls: gl.info.render.calls, triangles: gl.info.render.triangles,
      geometries: geometry.size, materials: materials.size, bytes,
      bounds: [bounds.min.toArray(), bounds.max.toArray()], emissive,
    };
    const key = JSON.stringify(stats);
    if (key !== last.current) {
      last.current = key;
      onStats(stats);
    }
  }, 1);
  return null;
}

export function IndustrialWorksPreview() {
  const [selection, setSelection] = useState<Selection>('Factory');
  const [front, setFront] = useState(false);
  const [night, setNight] = useState(false);
  const [repeat, setRepeat] = useState(false);
  const [simple, setSimple] = useState(false);
  const [stats, setStats] = useState<Stats>();
  const repeated = repeat && selection !== 'Together';
  const environment = night ? 'night' : 'day';
  const detail = simple ? 'simplified' : 'standard';
  const factories = selection === 'Together' ? [-.58] : selection === 'Factory' ? (repeated ? [-2.17, 0, 2.17] : [0]) : [];
  const workshops = selection === 'Together' ? [1.015] : selection === 'Workshop' ? (repeated ? [-1.1, 0, 1.1] : [0]) : [];
  return (
    <main id="main" className={styles.page}>
      <header>
        <h1>Calder Marches Industrial Works</h1>
        <p>Factory and repair workshop · Procedural asset preview</p>
      </header>
      <div className={styles.controls}>
        {selections.map((item) => (
          <button type="button" key={item} aria-pressed={item === selection} onClick={() => setSelection(item)}>{item}</button>
        ))}
        <button type="button" aria-pressed={!front} onClick={() => setFront(false)}>Three-quarter</button>
        <button type="button" aria-pressed={front} onClick={() => setFront(true)}>Front elevation</button>
        <button type="button" aria-pressed={night} onClick={() => setNight(!night)}>Night lighting</button>
        <button type="button" aria-pressed={repeated} disabled={selection === 'Together'} onClick={() => setRepeat(!repeat)}>Three instances</button>
        <button type="button" aria-pressed={simple} onClick={() => setSimple(!simple)}>Simplified detail</button>
      </div>
      <div className={styles.stage} role="img" aria-label={`${selection} · ${front ? 'front elevation' : 'three-quarter view'} · ${environment}`}>
        <Canvas orthographic frameloop="demand" dpr={1} fallback={<p>WebGL is unavailable.</p>}>
          <color attach="background" args={[night ? '#26323a' : '#bdb09a']} />
          <hemisphereLight color={night ? '#c3ccdf' : '#f6ead8'} groundColor="#8a7967" intensity={night ? 1.55 : 2.15} />
          <directionalLight color={night ? '#9ab4df' : '#fff1db'} position={[-3, 5, 4]} intensity={night ? 1.3 : 2.25} />
          <directionalLight color={night ? '#e4b58d' : '#ead8bd'} position={[4, 2, 0]} intensity={night ? 1.05 : .48} />
          {factories.map((x) => <ProceduralIndustrialFactory key={x} position={[x, 0, 0]} environment={environment} detail={detail} />)}
          {workshops.map((x) => <ProceduralIndustrialWorkshop key={x} position={[x, 0, 0]} environment={environment} detail={detail} />)}
          <Inspect selection={selection} repeated={repeated} front={front} onStats={setStats} />
        </Canvas>
      </div>
      <output className={styles.metrics} data-measurement={stats ? JSON.stringify(stats) : undefined}>
        {stats && `${stats.triangles} triangles · ${stats.calls} draw calls · ${stats.geometries} geometries · ${stats.materials} materials`}
      </output>
    </main>
  );
}
