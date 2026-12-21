'use client';

import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Box3, LineSegments, Mesh, OrthographicCamera, Vector3, type BufferGeometry } from 'three';
import { GreyhavenTerrain } from '@/scene/greyhaven-terrain';
import type { GreyhavenTerrainFrame } from '@/scene/greyhaven-terrain-frame';
import type { GreyhavenRailwayFrame } from '@/scene/greyhaven-railway-frame';
import type { GreyhavenWaterwaysFrame } from '@/scene/greyhaven-waterways-frame';
import { GreyhavenWaterways } from '@/scene/greyhaven-waterways';
import { GreyhavenRailway } from '@/scene/greyhaven-railway';
import { GreyhavenBuildings } from '@/scene/greyhaven-buildings';
import type { GreyhavenWarehousePlacement } from '@/scene/greyhaven-building-placements';
import { BRIDGE_DEFAULTS, ProceduralRailwayBridge } from '@/scene/procedural-railway-bridge';
import { b1Layout } from '../b1-bridge/b1-layout';
import styles from '../warehouse/warehouse-preview.module.css';
import localStyles from './railway-preview.module.css';

const views = ['North-up plan', 'B1 approaches', 'Station and basin'] as const;
type View = typeof views[number];
type Stats = { calls: number; triangles: number; railTriangles: number; guideSegments: number; station: number[]; bridgeRailJoinError: number | null; gapLength: number; crossingStatus: string;
  placements?: { id: string; position: number[]; yaw: number; courtSides: string[]; courtCenters: number[][]; minY: number }[];
};

type LabelPosition = { x: number; y: number };

function Inspection({ view, rail, onStats, onLabel }: {
  view: View; rail: GreyhavenRailwayFrame; onStats: (value: Stats) => void; onLabel: (value: LabelPosition | null) => void;
}) {
  const { camera, viewport, invalidate } = useThree();
  const last = useRef('');
  const lastLabel = useRef('');
  const projected = useMemo(() => new Vector3(), []);
  useLayoutEffect(() => {
    if (!(camera instanceof OrthographicCamera)) return;
    const [x, z] = view === 'B1 approaches' ? b1Layout.anchor
      : view === 'Station and basin' ? [rail.station.point[0] - .85, rail.station.point[1] + .4] : [0, 0];
    const isPlan = view === 'North-up plan';
    const width = isPlan ? 16 : 6.5;
    const height = Math.max(width / viewport.aspect, isPlan ? 14.4 : 4.25);
    const hw = height * viewport.aspect / 2;
    const framed = new OrthographicCamera(-hw, hw, height / 2, -height / 2, .1, 100);
    if (isPlan) {
      framed.position.set(x, 25, z);
      framed.up.set(0, 0, -1);
    } else {
      framed.position.set(x + 2.4, 7.2, z + 4.6);
    }
    framed.lookAt(x, .1, z);
    camera.copy(framed);
    invalidate();
  }, [camera, rail, viewport.aspect, invalidate, view]);

  useFrame(({ gl, scene, camera, size }) => {
    gl.render(scene, camera);
    const group = scene.getObjectByName('Greyhaven running track');
    const station = scene.getObjectByName('station-greyhaven');
    const gauge = group?.getObjectByName('Paired rails') as Mesh<BufferGeometry> | undefined;
    const bridgeRails = scene.getObjectByName('B1')?.getObjectByName('rail') as Mesh<BufferGeometry> | undefined;
    if (!group || !station || !gauge) return;
    const { status, gap, points } = group.userData.basinCrossing;
    let label: LabelPosition | null = null;
    const guide = group.getObjectByName('Unresolved basin alignment');
    if (guide instanceof LineSegments) {
      const [[x1, z1], [x2, z2]] = points;
      projected.set((x1 + x2) / 2, guide.geometry.getAttribute('position').getY(0), (z1 + z2) / 2).project(camera);
      if (view !== 'B1 approaches' && Math.abs(projected.x) < 1 && Math.abs(projected.y) < .90) {
        label = { x: Math.round((projected.x + 1) * size.width / 2), y: Math.round((1 - projected.y) * size.height / 2) };
      }
    }
    const labelKey = label ? `${label.x}:${label.y}` : '';
    if (lastLabel.current !== labelKey) {
      lastLabel.current = labelKey;
      onLabel(label);
    }
    let railTriangles = 0, guideSegments = 0;
    for (const part of group.children) {
      if (part instanceof Mesh) railTriangles += part.geometry.getAttribute('position').count / 3;
      else if ('geometry' in part) guideSegments = (part.geometry as BufferGeometry).getAttribute('position').count / 2;
    }
    let bridgeRailJoinError: number | null = null;
    if (bridgeRails) {
      const ends = bridgeRails.geometry.getAttribute('position');
      const running = gauge.geometry.getAttribute('position');
      bridgeRailJoinError = 0;
      for (let i = 0; i < ends.count; i++) {
        if (Math.abs(Math.abs(ends.getX(i)) - b1Layout.spanLength / 2) > 1e-6) continue;
        const px = ends.getX(i), pz = ends.getZ(i);
        const c = Math.cos(b1Layout.yaw), s = Math.sin(b1Layout.yaw);
        const x = b1Layout.anchor[0] + c * px + s * pz, z = b1Layout.anchor[1] - s * px + c * pz;
        const y = ends.getY(i) + rail.groundY;
        let nearest = Infinity;
        for (let j = 0; j < running.count; j++) {
          nearest = Math.min(nearest, Math.hypot(running.getX(j)-x, running.getY(j)-y, running.getZ(j)-z));
        }
        bridgeRailJoinError = Math.max(bridgeRailJoinError, nearest);
      }
    }
    const buildings = scene.getObjectByName('Greyhaven approved buildings');
    const placements = buildings?.children.map((building) => {
      const courts = building.children.filter((child) => child.name === 'Approved loading court');
      return {
        id: building.userData.proposalId,
        position: building.position.toArray(),
        yaw: building.rotation.y,
        courtSides: courts.map((court) => court.userData.side),
        courtCenters: courts.map((court) => court.getWorldPosition(new Vector3()).toArray()),
        minY: new Box3().setFromObject(building).min.y,
      };
    });
    const data = { placements, calls: gl.info.render.calls, triangles: gl.info.render.triangles, railTriangles, guideSegments,
      station: station.position.toArray(), bridgeRailJoinError, gapLength: gap[1] - gap[0], crossingStatus: status };
    const key = JSON.stringify(data);
    if (last.current !== key) {
      last.current = key;
      onStats(data);
    }
  }, 1);
  return null;
}

export function RailwayPreview({ terrain, waterways, rail, placements }: {
  terrain: GreyhavenTerrainFrame; waterways: GreyhavenWaterwaysFrame; rail: GreyhavenRailwayFrame;
  placements?: readonly GreyhavenWarehousePlacement[];
}) {
  const [view, setView] = useState<View>(placements ? 'Station and basin' : 'North-up plan');
  const [night, setNight] = useState(false);
  const [stats, setStats] = useState<Stats>();
  const [holdLabel, setHoldLabel] = useState<LabelPosition | null>(null);
  const environment = night ? 'night' : 'day';
  const bridge = useMemo(() => ({ ...b1Layout, deckY: rail.groundY + BRIDGE_DEFAULTS.deckHeight }), [rail.groundY]);
  return (
    <main id="main" className={styles.page}>
      <header>
        <h1>{placements ? 'Greyhaven Warehouse District' : 'Greyhaven Railway'}</h1>
        <p>{placements ? 'Approved building placements' : 'Basin Trunk Railway · Canonical crop'}</p>
      </header>
      <div className={styles.controls}>
        {views.map((name) => <button type="button" key={name} aria-pressed={name === view} onClick={() => setView(name)}>{name}</button>)}
        <button type="button" aria-pressed={night} onClick={() => setNight(!night)}>Night lighting</button>
      </div>
      <div className={`${styles.stage} ${localStyles.stage}`} role="img"
        aria-label={`${view} of the Greyhaven ${placements ? 'warehouse district' : 'railway'} · ${environment}. Basin crossing unresolved.`}>
        <Canvas orthographic dpr={1} frameloop="demand" fallback={<p>WebGL is unavailable.</p>}>
          <color attach="background" args={[night ? '#202b36' : '#d9cbb3']} />
          <hemisphereLight color={night ? '#b1c1de' : '#ede3c8'} groundColor="#746651" intensity={night ? 1.76 : 1.95} />
          <directionalLight color={night ? '#b7c9f0' : '#fff2d8'} position={[-8, 13, -4]} intensity={night ? 1.02 : 1.4} />
          <GreyhavenTerrain frame={terrain} environment={environment} />
          <GreyhavenWaterways frame={waterways} environment={environment} />
          <GreyhavenRailway frame={rail} waterways={waterways} bridge={bridge} environment={environment} />
          <ProceduralRailwayBridge name="B1" position={[bridge.anchor[0], rail.groundY, bridge.anchor[1]]}
            rotation={[0, bridge.yaw, 0]} spanLength={bridge.spanLength} deckWidth={bridge.deckWidth}
            trackStartOffset={bridge.trackStartOffset} trackEndOffset={bridge.trackEndOffset} />
          <mesh name={rail.station.id} position={[rail.station.point[0], .115, rail.station.point[1]]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[.175, .215, 24]} />
            <meshBasicMaterial color={night ? '#f7e4a4' : '#67512d'} />
          </mesh>
          {placements && <GreyhavenBuildings placements={placements} environment={environment} />}
          <Inspection view={view} rail={rail} onStats={setStats} onLabel={setHoldLabel} />
        </Canvas>
        <span className={localStyles.holdLabel} hidden={!holdLabel} style={holdLabel ? { left: holdLabel.x, top: holdLabel.y } : undefined}>
          Crossing unresolved
        </span>
      </div>
      <p>The amber dashes show the held alignment across the basin. The ring marks Greyhaven station. Freight handling between the basin and station is separate from the held alignment.</p>
      {placements && <p>The west warehouse has a north loading court. East warehouse remains on hold.</p>}
      <output className={styles.metrics} data-measurement={stats ? JSON.stringify(stats) : undefined}>
        {stats && `${stats.railTriangles} approach triangles · ${stats.calls} total draws`}
      </output>
    </main>
  );
}
