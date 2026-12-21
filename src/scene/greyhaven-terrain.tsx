'use client';

import { useMemo } from 'react';
import { Color, MathUtils } from 'three';
import type { GreyhavenTerrainFrame } from './greyhaven-terrain-frame';

const subdivisions = 8;

function buildSurface({ bounds, districtEdge, surfaceY }: GreyhavenTerrainFrame) {
  const [[west, north], [east, south]] = bounds;
  // Sort north to south so the positive side consistently marks the east district.
  const [a, b] = [...districtEdge].sort((p, q) => p[1] - q[1]);
  const edgeEast = b[0] - a[0];
  const edgeSouth = b[1] - a[1];
  const edgeLength = Math.hypot(edgeEast, edgeSouth);
  const outside = new Color('#a8a183');
  const inside = new Color('#a39978');
  const color = new Color();
  const stride = subdivisions + 1;
  const positions = new Float32Array(stride * stride * 3);
  const normals = new Float32Array(positions.length);
  const colors = new Float32Array(positions.length);
  const indices = new Uint16Array(subdivisions * subdivisions * 6);

  for (let row = 0; row < stride; row++) {
    const z = MathUtils.lerp(north, south, row / subdivisions);
    for (let col = 0; col < stride; col++) {
      const x = MathUtils.lerp(west, east, col / subdivisions);
      const index = (row * stride + col) * 3;
      const signedDistance = ((x - a[0]) * edgeSouth - (z - a[1]) * edgeEast) / edgeLength;
      // This is a print-style tint. It does not imply a bank, grade or ground class.
      const wash = .987 + .027 * Math.sin(.53 * x + .39 * z) + .019 * Math.cos(.42 * z - .21 * x);
      color.copy(outside).lerp(inside, MathUtils.smoothstep(signedDistance, -1.8, 1.8)).multiplyScalar(wash);
      positions.set([x, surfaceY, z], index);
      normals[index + 1] = 1;
      colors.set([color.r, color.g, color.b], index);
    }
  }

  for (let row = 0; row < subdivisions; row++) {
    for (let col = 0; col < subdivisions; col++) {
      const nw = row * stride + col;
      const sw = nw + stride;
      indices.set([nw, sw, nw + 1, nw + 1, sw, sw + 1], (row * subdivisions + col) * 6);
    }
  }
  return { positions, normals, colors, indices };
}

export type GreyhavenTerrainProps = {
  frame: GreyhavenTerrainFrame;
  environment?: 'day' | 'night';
};

/** Terrain in the projected crop frame. Day and Night share the same surface. */
export function GreyhavenTerrain({ frame, environment = 'day' }: GreyhavenTerrainProps) {
  const { positions, normals, colors, indices } = useMemo(() => buildSurface(frame), [frame]);
  return (
    <mesh name="GreyhavenTerrain" receiveShadow>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-normal" args={[normals, 3]} />
        <bufferAttribute attach="attributes-color" args={[colors, 3]} />
        <bufferAttribute attach="index" args={[indices, 1]} />
      </bufferGeometry>
      <meshStandardMaterial vertexColors roughness={.98} color={environment === 'night' ? '#bdc5ce' : '#ffffff'} />
    </mesh>
  );
}
