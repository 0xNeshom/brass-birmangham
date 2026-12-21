'use client';

import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useLayoutEffect, useRef, useState } from 'react';
import { Box3, Mesh, OrthographicCamera } from 'three';
import { GreyhavenTerrain } from '@/scene/greyhaven-terrain';
import type { GreyhavenTerrainFrame } from '@/scene/greyhaven-terrain-frame';
import styles from '../warehouse/warehouse-preview.module.css';

type TerrainStats = { calls: number; triangles: number; vertices: number; bounds: number[][] };

function SurveyCamera({ frame, oblique, onStats }: {
  frame: GreyhavenTerrainFrame; oblique: boolean; onStats: (stats: TerrainStats) => void;
}) {
  const { camera, viewport, invalidate } = useThree();
  const last = useRef('');
  useLayoutEffect(() => {
    if (!(camera instanceof OrthographicCamera)) return;
    const [[west, north], [east, south]] = frame.bounds;
    const width = east - west;
    const depth = south - north;
    const centerX = (west + east) / 2;
    const centerZ = (north + south) / 2;
    const height = Math.max((oblique ? width + depth * .29 : width) * 1.15 / viewport.aspect, depth * 1.15);
    const halfWidth = height * viewport.aspect / 2;
    const framed = new OrthographicCamera(-halfWidth, halfWidth, height / 2, -height / 2, .1, 100);
    if (!oblique) framed.up.set(0, 0, -1);
    framed.position.set(centerX + (oblique ? 9 : 0), frame.surfaceY + 26, centerZ + (oblique ? 22 : 0));
    framed.lookAt(centerX, frame.surfaceY, centerZ);
    camera.copy(framed);
    invalidate();
  }, [camera, viewport.aspect, invalidate, frame, oblique]);

  useFrame(({ gl, scene, camera }) => {
    gl.render(scene, camera);
    const ground = scene.getObjectByName('GreyhavenTerrain');
    if (!(ground instanceof Mesh) || !gl.info.render.calls) return;
    const bounds = new Box3().setFromObject(ground);
    const stats = {
      calls: gl.info.render.calls, triangles: gl.info.render.triangles,
      vertices: ground.geometry.getAttribute('position').count,
      bounds: [bounds.min.toArray(), bounds.max.toArray()],
    };
    const key = JSON.stringify(stats);
    if (last.current !== key) {
      last.current = key;
      onStats(stats);
    }
  }, 1);
  return null;
}

export function GreyhavenTerrainPreview({ frame, originGround }: {
  frame: GreyhavenTerrainFrame; originGround?: number;
}) {
  const [oblique, setOblique] = useState(false);
  const [night, setNight] = useState(false);
  const [stats, setStats] = useState<TerrainStats>();
  const [[west, north], [east, south]] = frame.bounds;
  const environment = night ? 'night' : 'day';

  return (
    <main id="main" className={styles.page}>
      <header>
        <h1>Greyhaven Ground Surface</h1>
        <p>{(east - west).toFixed(2)} × {(south - north).toFixed(2)} scene units · Ground datum Y = {originGround ?? '—'}</p>
      </header>
      <div className={styles.controls}>
        <button type="button" aria-pressed={!oblique} onClick={() => setOblique(false)}>North-up plan</button>
        <button type="button" aria-pressed={oblique} onClick={() => setOblique(true)}>Oblique</button>
        <button type="button" aria-pressed={night} onClick={() => setNight(!night)}>Night lighting</button>
      </div>
      <div className={styles.stage} role="img" aria-label={`Greyhaven terrain · ${oblique ? 'oblique' : 'north-up plan'} · ${environment}`}>
        <Canvas orthographic frameloop="demand" dpr={1} fallback={<p>WebGL is unavailable.</p>}>
          <color attach="background" args={[night ? '#202b36' : '#d9cbb3']} />
          <hemisphereLight color={night ? '#b1c1de' : '#ede3c8'} groundColor="#746651" intensity={night ? 1.76 : 1.95} />
          <directionalLight color={night ? '#b7c9f0' : '#fff2d8'} position={[-8, 13, -4]} intensity={night ? 1.02 : 1.4} />
          <GreyhavenTerrain frame={frame} environment={environment} />
          <SurveyCamera frame={frame} oblique={oblique} onStats={setStats} />
        </Canvas>
      </div>
      <output className={styles.metrics} data-measurement={stats ? JSON.stringify(stats) : undefined}>
        {stats && `${stats.vertices} vertices · ${stats.triangles} triangles · ${stats.calls} draw call`}
      </output>
    </main>
  );
}
