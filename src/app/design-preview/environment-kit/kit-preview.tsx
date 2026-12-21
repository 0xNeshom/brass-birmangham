'use client';

import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useLayoutEffect, useRef, useState } from 'react';
import { Box3, InstancedMesh, Matrix4, Mesh, OrthographicCamera, type BufferGeometry, type Material } from 'three';
import {
  ENVIRONMENT_ASSETS, ENVIRONMENT_NOMINAL_SIZES, ProceduralEnvironmentAsset, ProceduralEnvironmentBatch,
  type EnvironmentAssetKind,
} from '@/scene/procedural-environment';
import styles from '../warehouse/warehouse-preview.module.css';

const labels: Record<EnvironmentAssetKind, string> = {
  deciduousTree: 'Deciduous tree', industrialTree: 'Industrial tree', shrubs: 'Shrubs',
  groundCover: 'Ground cover', crate: 'Crate', barrel: 'Barrel', fence: 'Fence', lamp: 'Lamp',
};
const positions = [-1.27, -.48, .24, .91, 1.44, 1.87, 2.50, 3.08];
const offset = .905;
const batchTransforms = [-1, 0, 1].map((i) => new Matrix4().makeTranslation(i * .92, 0, 0));
type Stats = {
  triangles: number; calls: number; geometries: number; materials: number; instancedMeshes: number;
  lights: number; litSurfaces: number; bounds: number[][];
};

function Inspector({ selection, repeat, onStats }: {
  selection: 'kit' | EnvironmentAssetKind; repeat: boolean; onStats: (stats: Stats) => void;
}) {
  const { camera, viewport, invalidate } = useThree();
  const last = useRef('');
  useLayoutEffect(() => {
    if (!(camera instanceof OrthographicCamera)) return;
    const size = selection === 'kit' ? [.95, .64, .5] : ENVIRONMENT_NOMINAL_SIZES[selection];
    const targetY = size[1] * .46;
    const targetWidth = selection === 'kit' ? 5.20 : repeat ? 2.9 : Math.max(...size) * 1.7;
    const height = Math.max(targetWidth / viewport.aspect, size[1] * 1.44);
    const halfWidth = height * viewport.aspect / 2;
    const framed = new OrthographicCamera(-halfWidth, halfWidth, height / 2, -height / 2, .01, 50);
    framed.position.set(selection === 'kit' ? .68 : 2.3, targetY + (selection === 'kit' ? .98 : 2.04), 4);
    framed.lookAt(0, targetY, 0);
    camera.copy(framed);
    invalidate();
  }, [camera, viewport.aspect, invalidate, repeat, selection]);
  useFrame(({ gl, scene, camera }) => {
    gl.render(scene, camera);
    if (!gl.info.render.calls) return;
    let instancedMeshes = 0, lights = 0, litSurfaces = 0;
    const shapes = new Set<BufferGeometry>(), materials = new Set<Material>();
    scene.traverse((o) => {
      if (o.type.endsWith('Light')) lights++;
      if (!(o instanceof Mesh)) return;
      shapes.add(o.geometry);
      if (o instanceof InstancedMesh) instancedMeshes++;
      for (const material of [o.material].flat()) {
        materials.add(material);
        if (material.name === 'environment_lamp_night') litSurfaces++;
      }
    });
    const bounds = new Box3().setFromObject(scene);
    const stats = {
      triangles: gl.info.render.triangles, calls: gl.info.render.calls, geometries: shapes.size,
      materials: materials.size, instancedMeshes, lights, litSurfaces,
      bounds: [bounds.min.toArray(), bounds.max.toArray()],
    };
    const key = JSON.stringify(stats);
    if (key !== last.current) {
      last.current = key;
      onStats(stats);
    }
  }, 1);
  return null;
}

export function EnvironmentKitPreview() {
  const [selection, setSelection] = useState<'kit' | EnvironmentAssetKind>('kit');
  const [repeat, setRepeat] = useState(false);
  const [night, setNight] = useState(false);
  const [simple, setSimple] = useState(false);
  const [stats, setStats] = useState<Stats>();
  const environment = night ? 'night' : 'day';
  const detail = simple ? 'simplified' : 'standard';
  const instanced = repeat && selection !== 'kit';
  return (
    <main id="main" className={styles.page}>
      <header><h1>Calder Marches Environment Kit</h1><p>Vegetation and industrial props</p></header>
      <div className={styles.controls}>
        <button type="button" aria-pressed={selection === 'kit'} onClick={() => setSelection('kit')}>Full kit</button>
        {ENVIRONMENT_ASSETS.map((kind) => (
          <button type="button" key={kind} aria-pressed={selection === kind} onClick={() => setSelection(kind)}>{labels[kind]}</button>
        ))}
        <button type="button" aria-pressed={night} onClick={() => setNight(!night)}>Night lighting</button>
        <button type="button" aria-pressed={instanced} disabled={selection === 'kit'} onClick={() => setRepeat(!repeat)}>Three instances</button>
        <button type="button" aria-pressed={simple} onClick={() => setSimple(!simple)}>Simplified detail</button>
      </div>
      <div className={styles.stage} role="img" aria-label={`${selection === 'kit' ? 'Full environment kit' : labels[selection]} · ${environment}`}>
        <Canvas orthographic frameloop="demand" dpr={1} fallback={<p>WebGL is unavailable.</p>}>
          <color attach="background" args={[night ? '#394a56' : '#b8ad96']} />
          <hemisphereLight color={night ? '#bdd1e4' : '#f4ebd8'} groundColor="#827864" intensity={night ? 1.95 : 2.1} />
          <directionalLight color={night ? '#a4bded' : '#fff0dd'} position={[-3, 5, 4]} intensity={night ? 1.38 : 2.1} />
          <directionalLight color={night ? '#e3ba92' : '#e9dac3'} position={[4, 2, 0]} intensity={night ? 1.0 : .46} />
          {selection === 'kit' ? ENVIRONMENT_ASSETS.map((kind, i) => (
            <ProceduralEnvironmentAsset key={kind} kind={kind} position={[positions[i] - offset, 0, 0]}
              detail={detail} environment={environment} />
          )) : instanced ? <ProceduralEnvironmentBatch kind={selection} transforms={batchTransforms} detail={detail} environment={environment} />
            : <ProceduralEnvironmentAsset kind={selection} detail={detail} environment={environment} />}
          <Inspector selection={selection} repeat={instanced} onStats={setStats} />
        </Canvas>
      </div>
      <output className={styles.metrics} data-measurement={stats ? JSON.stringify(stats) : undefined}>
        {stats && `${stats.triangles} triangles · ${stats.calls} draw calls · ${stats.geometries} geometries · ${stats.materials} materials`}
      </output>
    </main>
  );
}
