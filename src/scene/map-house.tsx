'use client';

import { Clone, useGLTF } from '@react-three/drei';

export const houseTypes = ['cottage', 'terrace', 'merchant'] as const;
export type HouseType = typeof houseTypes[number];

export function MapHouse({ variant }: { variant: HouseType }) {
  const { scene } = useGLTF(`/brass-world/house_${variant}_v1.1.0_lod0.glb`);
  return <Clone object={scene} castShadow receiveShadow />;
}
