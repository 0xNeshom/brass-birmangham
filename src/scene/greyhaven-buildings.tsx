'use client';

import { ProceduralWarehouse } from './procedural-warehouse';
import type { GreyhavenWarehousePlacement } from './greyhaven-building-placements';

export function GreyhavenBuildings({ placements, environment }: {
  placements: readonly GreyhavenWarehousePlacement[]; environment: 'day' | 'night';
}) {
  return (
    <group name="Greyhaven approved buildings">
      {placements.map(({ id, name, position, footprint, yaw, scale, court }) => (
        <group key={id} name={name} position={position} rotation={[0, yaw, 0]} scale={scale} userData={{ proposalId: id }}>
          <ProceduralWarehouse width={footprint[0]} depth={footprint[1]} />
          {court && (
            <mesh name="Approved loading court" userData={{ side: court.side }} rotation={[-Math.PI / 2, 0, 0]}
              position={[0, 0, (court.side === 'north' ? -1 : 1) * (footprint[1] + court.depth) / 2]} receiveShadow>
              <planeGeometry args={[court.width, court.depth]} />
              <meshStandardMaterial color={environment === 'night' ? '#858780' : '#aa9271'} roughness={.97}
                polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-1} />
            </mesh>
          )}
        </group>
      ))}
    </group>
  );
}
