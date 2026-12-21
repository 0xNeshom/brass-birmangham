import { greyhavenTerrainFrame } from '@/scene/greyhaven-terrain-frame';
import { greyhavenWaterwaysFrame } from '@/scene/greyhaven-waterways-frame';
import { greyhavenRailwayFrame } from '@/scene/greyhaven-railway-frame';
import { RailwayPreview } from './railway-preview';

export const metadata = { title: 'Greyhaven railway preview' };

export default function GreyhavenRailwayPage() {
  return <RailwayPreview terrain={greyhavenTerrainFrame} waterways={greyhavenWaterwaysFrame} rail={greyhavenRailwayFrame} />;
}
