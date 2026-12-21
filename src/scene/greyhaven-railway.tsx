'use client';

import { useMemo } from 'react';
import { buildGreyhavenTrack, type RailwayBridgeFit } from './greyhaven-track-geometry';
import type { GreyhavenRailwayFrame } from './greyhaven-railway-frame';
import { buildGreyhavenWaterways, GREYHAVEN_WATER_DEFAULTS, type GreyhavenWaterwaysProps } from './greyhaven-waterways';
import type { GreyhavenWaterwaysFrame } from './greyhaven-waterways-frame';

const tones = {
  day: { bed: '#81715a', rail: '#66665f', sleepers: '#594638', hold: '#a36126' },
  night: { bed: '#65605a', rail: '#8b9296', sleepers: '#675849', hold: '#ffc476' },
} as const;

function TrackMesh({ name, vertices, color, rail = false }: {
  name: string; vertices: number[]; color: string; rail?: boolean;
}) {
  const [positions, normals] = useMemo(() => {
    const coords = new Float32Array(vertices);
    const normals = new Float32Array(coords.length);
    for (let i = 0; i < coords.length; i += 9) {
      const ax = coords[i+3] - coords[i], ay = coords[i+4] - coords[i+1], az = coords[i+5] - coords[i+2];
      const bx = coords[i+6] - coords[i], by = coords[i+7] - coords[i+1], bz = coords[i+8] - coords[i+2];
      const n = [ay*bz-az*by, az*bx-ax*bz, ax*by-ay*bx];
      const length = Math.hypot(...n) || 1;
      const normal = n.map((v) => v / length);
      for (let k = 0; k < 9; k += 3) normals.set(normal, i + k);
    }
    return [coords, normals];
  }, [vertices]);
  return (
    <mesh name={name} receiveShadow>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-normal" args={[normals, 3]} />
      </bufferGeometry>
      <meshStandardMaterial color={color} roughness={rail ? .58 : .94} metalness={rail ? .30 : 0} />
    </mesh>
  );
}

export const BASIN_CROSSING_STATUS = 'unresolved / intentionally not implemented';

export type GreyhavenRailwayProps = {
  frame: GreyhavenRailwayFrame;
  waterways: GreyhavenWaterwaysFrame;
  bridge: RailwayBridgeFit;
  waterDesign?: Omit<GreyhavenWaterwaysProps, 'frame' | 'environment' | 'showLock'>;
  environment?: 'day' | 'night';
  trackElevation?: number;
  approachLength?: number;
  showUnresolvedAlignment?: boolean;
};

export function GreyhavenRailway({
  frame, waterways, bridge, waterDesign, environment = 'day', trackElevation = .022, approachLength = 2.2,
  showUnresolvedAlignment = true,
}: GreyhavenRailwayProps) {
  const track = useMemo(() => {
    const water = buildGreyhavenWaterways(waterways, { ...GREYHAVEN_WATER_DEFAULTS, ...waterDesign });
    return buildGreyhavenTrack(frame, bridge, [...water.canal, ...water.basin, ...water.canalBanks], trackElevation, approachLength);
  }, [frame, waterways, bridge, waterDesign, trackElevation, approachLength]);
  const guide = useMemo(() => new Float32Array(track.guide), [track.guide]);
  const tone = tones[environment];
  return (
    <group name="Greyhaven running track" userData={{
      basinCrossing: { status: BASIN_CROSSING_STATUS, gap: track.gap, points: track.gapPoints },
    }}>
      <TrackMesh name="Ballast" vertices={track.bed} color={tone.bed} />
      <TrackMesh name="Paired rails" vertices={track.rails} color={tone.rail} rail />
      <TrackMesh name="Sleepers" vertices={track.sleepers} color={tone.sleepers} />
      {showUnresolvedAlignment && <lineSegments name="Unresolved basin alignment">
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[guide, 3]} />
        </bufferGeometry>
        <lineBasicMaterial color={tone.hold} toneMapped={false} />
      </lineSegments>}
    </group>
  );
}
