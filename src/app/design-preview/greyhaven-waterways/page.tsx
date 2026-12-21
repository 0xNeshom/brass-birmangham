import { greyhavenTerrainFrame } from '@/scene/greyhaven-terrain-frame';
import { greyhavenWaterwaysFrame } from '@/scene/greyhaven-waterways-frame';
import { GreyhavenWaterwaysPreview } from './waterways-preview';

export const metadata = { title: 'Greyhaven waterways preview' };

export default function GreyhavenWaterwaysPreviewPage() {
  return <GreyhavenWaterwaysPreview terrain={greyhavenTerrainFrame} waterways={greyhavenWaterwaysFrame} />;
}
