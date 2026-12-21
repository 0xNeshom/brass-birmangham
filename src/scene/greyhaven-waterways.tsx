'use client';

import { useMemo } from 'react';
import type { GreyhavenWaterwaysFrame } from './greyhaven-waterways-frame';
import { buildWaterwayStrip, type WaterwayMeshes } from './waterway-strip';

export const GREYHAVEN_WATER_DEFAULTS = {
  canalWidth: .43, basinWidth: 1.12, basinLength: 1.70, riverWidth: .96,
  canalBankWidth: .16, riverBankWidth: .22, canalElevation: .055, riverElevation: .045,
};

type WaterDesign = typeof GREYHAVEN_WATER_DEFAULTS;
type Environment = 'day' | 'night';

const palette = {
  day: { canal: '#447e7a', basin: '#508e86', river: '#537d91', canalBanks: '#8b7c63', riverBanks: '#989071' },
  night: { canal: '#527b87', basin: '#598f94', river: '#577d9c', canalBanks: '#776f62', riverBanks: '#797965' },
};

function within(value: number, min: number, max: number) {
  return Number.isFinite(value) && value >= min && value <= max;
}

export function buildGreyhavenWaterways(frame: GreyhavenWaterwaysFrame, design: WaterDesign): WaterwayMeshes {
  const { canalWidth, basinWidth, basinLength, riverWidth, canalBankWidth, riverBankWidth,
    canalElevation, riverElevation } = design;
  if (!within(canalWidth, .12, .90) || !within(basinWidth, canalWidth, 1.60)
    || !within(basinLength, 1.2, 3.2) || !within(riverWidth, .25, 1.7)
    || !within(canalBankWidth, .025, .37) || !within(riverBankWidth, .025, .45)
    || !within(canalElevation - frame.groundY, .008, .24) || !within(riverElevation - frame.groundY, .008, .24)) {
    throw new RangeError('Greyhaven water profile is outside the supported illustrative range');
  }
  const meshes: WaterwayMeshes = { canal: [], basin: [], river: [], canalBanks: [], riverBanks: [] };
  buildWaterwayStrip({
    points: frame.canal, width: canalWidth, bankWidth: canalBankWidth, waterY: canalElevation,
    terrainY: frame.groundY, bounds: frame.bounds, water: meshes.canal, banks: meshes.canalBanks,
    basin: { index: frame.basinIndex, width: basinWidth, length: basinLength, destination: meshes.basin },
  });
  buildWaterwayStrip({
    points: frame.river, width: riverWidth, bankWidth: riverBankWidth, waterY: riverElevation,
    terrainY: frame.groundY, bounds: frame.bounds, water: meshes.river, banks: meshes.riverBanks,
  });
  return meshes;
}

type SheetProps = { coordinates: number[]; color: string; name: string; water?: boolean };

function WaterwaySheet({ coordinates, color, name, water = true }: SheetProps) {
  const { positions, normals, tints } = useMemo(() => {
    const positions = new Float32Array(coordinates);
    const normals = new Float32Array(coordinates.length);
    const tints = new Float32Array(coordinates.length);
    for (let i = 0; i < positions.length; i += 9) {
      const ax = positions[i + 3] - positions[i];
      const ay = positions[i + 4] - positions[i + 1];
      const az = positions[i + 5] - positions[i + 2];
      const bx = positions[i + 6] - positions[i];
      const by = positions[i + 7] - positions[i + 1];
      const bz = positions[i + 8] - positions[i + 2];
      const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
      const length = Math.hypot(nx, ny, nz);
      for (let vertex = i; vertex < i + 9; vertex += 3) {
        normals.set([nx / length, ny / length, nz / length], vertex);
        const tint = .95 + .045 * Math.sin(1.44 * positions[vertex] + .88 * positions[vertex + 2]);
        tints.set([tint, tint, tint], vertex);
      }
    }
    return { positions, normals, tints };
  }, [coordinates]);
  return (
    <mesh name={name} receiveShadow>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-normal" args={[normals, 3]} />
        <bufferAttribute attach="attributes-color" args={[tints, 3]} />
      </bufferGeometry>
      <meshStandardMaterial color={color} vertexColors roughness={water ? .49 : .96} metalness={water ? .05 : 0} />
    </mesh>
  );
}

function ProvisionalWaterBanks({ meshes, colors }: { meshes: WaterwayMeshes; colors: typeof palette[Environment] }) {
  return (
    <>
      <WaterwaySheet name="Lower Calder Cut banks" coordinates={meshes.canalBanks} color={colors.canalBanks} water={false} />
      <WaterwaySheet name="Calder River banks" coordinates={meshes.riverBanks} color={colors.riverBanks} water={false} />
    </>
  );
}

function GreyhavenLockMarker({ point, y, night }: { point: readonly [number, number]; y: number; night: boolean }) {
  return (
    <mesh name="lock-greyhaven-control" position={[point[0], y, point[1]]} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[.063, .113, 4, 1, Math.PI / 4]} />
      <meshBasicMaterial color={night ? '#ffcd85' : '#8b421e'} />
    </mesh>
  );
}

export type GreyhavenWaterwaysProps = Partial<WaterDesign> & {
  frame: GreyhavenWaterwaysFrame; environment?: Environment; showLock?: boolean;
};

export function GreyhavenWaterways({
  frame, environment = 'day', showLock = true,
  canalWidth = GREYHAVEN_WATER_DEFAULTS.canalWidth, basinWidth = GREYHAVEN_WATER_DEFAULTS.basinWidth,
  basinLength = GREYHAVEN_WATER_DEFAULTS.basinLength, riverWidth = GREYHAVEN_WATER_DEFAULTS.riverWidth,
  canalBankWidth = GREYHAVEN_WATER_DEFAULTS.canalBankWidth, riverBankWidth = GREYHAVEN_WATER_DEFAULTS.riverBankWidth,
  canalElevation = GREYHAVEN_WATER_DEFAULTS.canalElevation, riverElevation = GREYHAVEN_WATER_DEFAULTS.riverElevation,
}: GreyhavenWaterwaysProps) {
  const meshes = useMemo(() => buildGreyhavenWaterways(frame, {
    canalWidth, basinWidth, basinLength, riverWidth, canalBankWidth, riverBankWidth, canalElevation, riverElevation,
  }), [frame, canalWidth, basinWidth, basinLength, riverWidth, canalBankWidth, riverBankWidth, canalElevation, riverElevation]);
  const colors = palette[environment];
  return (
    <group name="Greyhaven waterways">
      <WaterwaySheet name="Lower Calder Cut" coordinates={meshes.canal} color={colors.canal} />
      <WaterwaySheet name="Greyhaven Basin" coordinates={meshes.basin} color={colors.basin} />
      <WaterwaySheet name="Calder River" coordinates={meshes.river} color={colors.river} />
      <ProvisionalWaterBanks meshes={meshes} colors={colors} />
      {showLock && <GreyhavenLockMarker point={frame.lock.point} y={canalElevation + .026} night={environment === 'night'} />}
    </group>
  );
}
