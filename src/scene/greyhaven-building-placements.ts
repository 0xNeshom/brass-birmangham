import crop from '../../docs/brass-world/phase-2-1/GEOGRAPHIC_CROP_VALIDATION.json';
import { sampleGreyhavenGround } from './greyhaven-terrain-frame';

export type GreyhavenWarehousePlacement = {
  id: string;
  name: string;
  position: readonly [number, number, number];
  footprint: readonly [number, number];
  yaw: number;
  scale: number;
  court: { width: number; depth: number; side: 'north' | 'south' } | null;
};

const approvedWarehouses = [
  {
    id: 'proposal-greyhaven-warehouse-west', name: 'West warehouse',
    court: { width: 1.05, depth: .60, side: 'north' },
  },
  {
    id: 'proposal-greyhaven-warehouse-middle', name: 'Middle warehouse',
    court: { width: 1.05, depth: .60, side: 'south' },
  },
] as const;

export const greyhavenBuildingPlacements: GreyhavenWarehousePlacement[] = approvedWarehouses.map(({ id, name, court }) => {
  const source = crop.warehouse_proposals.find((proposal) => proposal.id === id);
  if (!source) throw new Error(`Missing approved warehouse proposal: ${id}`);
  const [east, south] = source.local_xz;
  const [width, depth] = source.footprint_scene_units;
  const ground = sampleGreyhavenGround(east, south);
  if (ground === undefined) throw new Error(`Warehouse proposal outside the approved crop: ${id}`);
  return {
    id, name, position: [east, ground, south], footprint: [width, depth],
    yaw: -source.heading_degrees * Math.PI / 180, scale: source.scale, court,
  };
});
