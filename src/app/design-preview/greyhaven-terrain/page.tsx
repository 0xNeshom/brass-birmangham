import { greyhavenTerrainFrame, sampleGreyhavenGround } from '@/scene/greyhaven-terrain-frame';
import { GreyhavenTerrainPreview } from './terrain-preview';

export const metadata = { title: 'Greyhaven terrain preview' };

export default function GreyhavenTerrainPreviewPage() {
  return <GreyhavenTerrainPreview frame={greyhavenTerrainFrame} originGround={sampleGreyhavenGround(0, 0)} />;
}
