'use client';

import { Html } from '@react-three/drei/web/Html.js';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useLayoutEffect, useRef, useState } from 'react';
import { Mesh, OrthographicCamera, type BufferGeometry, type Material } from 'three';
import { GreyhavenTerrain } from '@/scene/greyhaven-terrain';
import type { GreyhavenTerrainFrame } from '@/scene/greyhaven-terrain-frame';
import type { GreyhavenWaterwaysFrame } from '@/scene/greyhaven-waterways-frame';
import { GreyhavenWaterways } from '@/scene/greyhaven-waterways';
import { BRIDGE_DEFAULTS, ProceduralRailwayBridge } from '@/scene/procedural-railway-bridge';
import { b1Layout } from '../b1-bridge/b1-layout';
import styles from '../warehouse/warehouse-preview.module.css';

type View = 'North-up plan' | 'Three-quarter' | 'B1 crossing';
const views: View[] = ['North-up plan', 'Three-quarter', 'B1 crossing'];

type Stats = {
  calls: number; triangles: number; geometries: number; materials: number;
  waterTriangles: number; waterCalls: number; attributeBytes: number; lockPosition: number[];
  bridgeDeckUnderside: number | null;
};

function Inspect({ terrain, view, onStats }: {
  terrain: GreyhavenTerrainFrame; view: View; onStats: (stats: Stats) => void;
}) {
  const { camera, viewport, invalidate } = useThree();
  const last = useRef('');
  useLayoutEffect(() => {
    if (!(camera instanceof OrthographicCamera)) return;
    const [[west, north], [east, south]] = terrain.bounds;
    const close = view === 'B1 crossing';
    const [targetX, targetZ] = close ? b1Layout.anchor : [(west + east) / 2, (north + south) / 2];
    const width = close ? 5.0 : (east - west) * (view === 'North-up plan' ? 1.12 : 1.47);
    const height = Math.max(width / viewport.aspect, close ? 3.15 : (south - north) * 1.12);
    const halfWidth = height * viewport.aspect / 2;
    const framed = new OrthographicCamera(-halfWidth, halfWidth, height / 2, -height / 2, .1, 100);
    const targetY = close ? .18 : terrain.surfaceY;
    if (view === 'North-up plan') {
      framed.position.set(targetX, 28, targetZ);
      framed.up.set(0, 0, -1);
    } else if (close) {
      framed.position.set(targetX - 2.3, 2.5, targetZ + 4.1);
    } else {
      framed.position.set(targetX + 7.5, 23, targetZ + 18);
    }
    framed.lookAt(targetX, targetY, targetZ);
    camera.copy(framed);
    invalidate();
  }, [camera, viewport.aspect, invalidate, terrain, view]);

  useFrame(({ gl, scene, camera }) => {
    gl.render(scene, camera);
    const water = scene.getObjectByName('Greyhaven waterways');
    const lock = scene.getObjectByName('lock-greyhaven-control');
    if (!water || !lock || !gl.info.render.calls) return;
    const geometries = new Set<BufferGeometry>();
    const materials = new Set<Material>();
    let waterTriangles = 0;
    let waterCalls = 0;
    let attributeBytes = 0;
    water.traverse((object) => {
      if (!(object instanceof Mesh)) return;
      const geometry: BufferGeometry = object.geometry;
      if (!geometries.has(geometry)) {
        attributeBytes += (geometry.index?.array.byteLength ?? 0)
          + Object.values(geometry.attributes).reduce((sum, attribute) => sum + attribute.array.byteLength, 0);
      }
      geometries.add(geometry);
      for (const material of [object.material].flat()) materials.add(material);
      waterTriangles += (geometry.index?.count ?? geometry.getAttribute('position').count) / 3;
      waterCalls++;
    });
    const deck = scene.getObjectByName('B1 waterway reference')?.getObjectByName('deck');
    let bridgeDeckUnderside = null;
    if (deck instanceof Mesh) {
      deck.geometry.computeBoundingBox();
      bridgeDeckUnderside = deck.geometry.boundingBox.min.clone().applyMatrix4(deck.matrixWorld).y;
    }
    const stats = {
      calls: gl.info.render.calls, triangles: gl.info.render.triangles, geometries: geometries.size, materials: materials.size,
      waterTriangles, waterCalls, attributeBytes, lockPosition: lock.position.toArray(), bridgeDeckUnderside,
    };
    const key = JSON.stringify(stats);
    if (key !== last.current) {
      last.current = key;
      onStats(stats);
    }
  }, 1);
  return null;
}

export function GreyhavenWaterwaysPreview({
  terrain, waterways, bridgeBaseY = terrain.surfaceY, canalElevation = b1Layout.canalDatum,
}: {
  terrain: GreyhavenTerrainFrame; waterways: GreyhavenWaterwaysFrame;
  bridgeBaseY?: number; canalElevation?: number;
}) {
  const [view, setView] = useState<View>('North-up plan');
  const [night, setNight] = useState(false);
  const [context, setContext] = useState(false);
  const [stats, setStats] = useState<Stats>();
  const environment = night ? 'night' : 'day';
  const bridgeVisible = context || view === 'B1 crossing';
  // The illustrative reference lives in this preview only.
  if (bridgeVisible && bridgeBaseY + BRIDGE_DEFAULTS.deckHeight - BRIDGE_DEFAULTS.deckThickness <= canalElevation) {
    throw new RangeError('The B1 preview deck must sit above the illustrative canal surface');
  }
  return (
    <main id="main" className={styles.page}>
      <header>
        <h1>Greyhaven Waterways</h1>
        <p>Lower Calder Cut · Greyhaven Basin · Calder River</p>
      </header>
      <div className={styles.controls}>
        {views.map((name) => <button type="button" key={name} aria-pressed={view === name} onClick={() => setView(name)}>{name}</button>)}
        <button type="button" aria-pressed={night} onClick={() => setNight(!night)}>Night lighting</button>
        <button type="button" aria-pressed={bridgeVisible} disabled={view === 'B1 crossing'} onClick={() => setContext(!context)}>B1 reference</button>
      </div>
      <div className={styles.stage} role="img" aria-label={`${view} of the Greyhaven waterways · ${environment}`}>
        <Canvas orthographic frameloop="demand" dpr={1} fallback={<p>WebGL is unavailable.</p>}>
          <color attach="background" args={[night ? '#202b36' : '#d9cbb3']} />
          <hemisphereLight color={night ? '#b1c1de' : '#ede3c8'} groundColor="#746651" intensity={night ? 1.76 : 1.95} />
          <directionalLight color={night ? '#b7c9f0' : '#fff2d8'} position={[-8, 13, -4]} intensity={night ? 1.02 : 1.4} />
          <GreyhavenTerrain frame={terrain} environment={environment} />
          <GreyhavenWaterways frame={waterways} environment={environment} canalElevation={canalElevation} />
          {bridgeVisible && <ProceduralRailwayBridge
            name="B1 waterway reference" spanLength={b1Layout.spanLength} deckWidth={b1Layout.deckWidth}
            trackStartOffset={b1Layout.trackStartOffset} trackEndOffset={b1Layout.trackEndOffset}
            deckHeight={BRIDGE_DEFAULTS.deckHeight}
            position={[b1Layout.anchor[0], bridgeBaseY, b1Layout.anchor[1]]} rotation={[0, b1Layout.yaw, 0]} />}
          <Inspect terrain={terrain} view={view} onStats={setStats} />
        </Canvas>
      </div>
      <p>Teal: Lower Calder Cut and its widened basin. Slate blue: Calder River. Ocher diamond: frozen lock point. Widths and levels are illustrative.</p>
      <output className={styles.metrics} data-measurement={stats ? JSON.stringify(stats) : undefined}>
        {stats && `${stats.waterTriangles} waterway triangles · ${stats.waterCalls} waterway draws · ${stats.calls} total draws`}
      </output>
    </main>
  );
}
