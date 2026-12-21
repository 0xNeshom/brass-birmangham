import { greyhavenBuildingPlacements } from '@/scene/greyhaven-building-placements';
import { greyhavenRailwayFrame } from '@/scene/greyhaven-railway-frame';
import { greyhavenTerrainFrame } from '@/scene/greyhaven-terrain-frame';
import { greyhavenWaterwaysFrame } from '@/scene/greyhaven-waterways-frame';
import { RailwayPreview } from '../greyhaven-railway/railway-preview';

export const metadata = { title: 'Greyhaven building placement preview' };

export default function GreyhavenBuildingPlacementPage() {
  return <RailwayPreview terrain={greyhavenTerrainFrame} waterways={greyhavenWaterwaysFrame}
    rail={greyhavenRailwayFrame} placements={greyhavenBuildingPlacements} />;
}
