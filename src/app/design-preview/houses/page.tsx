'use client';

import { previewRenderer } from './preview-renderer';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls, OrthographicCamera } from '@react-three/drei';
import { Suspense, useState } from 'react';
import { MapHouse, houseTypes, type HouseType } from '@/scene/map-house';
import styles from '../warehouse/warehouse-preview.module.css';

const offsets = { cottage: -.88, terrace: .04, merchant: .87 };
const labels = { all: 'Full street', cottage: 'Collier’s cottage', terrace: 'Workers’ terrace', merchant: 'Merchant house' };
type Selection = HouseType | 'all';

function Street({ selection }: { selection: Selection }) {
  const { width, height } = useThree(state => state.size);
  const all = selection === 'all';
  const zoom = Math.min(width / (all ? 2.85 : 1.36), height / (all ? 1.52 : 1.14));
  return (
    <>
      <OrthographicCamera makeDefault position={[1.32, 1.85, 4]} zoom={zoom} near={.01} far={40} />
      <OrbitControls target={[0, .32, 0]} enablePan={false} minZoom={zoom*.5} maxZoom={zoom*4}
        maxPolarAngle={Math.PI*.49} />
      <hemisphereLight args={['#fff5e1', '#dec5a9', 1.65]} />
      <directionalLight position={[-3, 5, 3]} intensity={2.1} castShadow
        shadow-mapSize={[2048, 2048]} shadow-normalBias={.003}
        shadow-camera-left={-2} shadow-camera-right={2} shadow-camera-top={2} shadow-camera-bottom={-2} />
      <mesh rotation={[-Math.PI/2, 0, 0]} receiveShadow>
        <planeGeometry args={[30, 30]} />
        <meshStandardMaterial color="#928b7f" />
      </mesh>
      <Suspense fallback={null}>
        {houseTypes.filter(type => all || type === selection).map(type => (
          <group key={type} position={[all ? offsets[type] : 0, 0, 0]}>
            <MapHouse variant={type} />
          </group>
        ))}
      </Suspense>
    </>
  );
}

export default function HousesPage() {
  const [selection, select] = useState<Selection>('all');
  const [reset, setReset] = useState(0);
  return (
    <main className={styles.page}>
      <h1>Greyhaven houses</h1>
      <p>Drag to orbit · Scroll or pinch to zoom</p>
      <div className={styles.controls}>
        {(['all', ...houseTypes] as const).map(type => (
          <button key={type} aria-pressed={selection === type} onClick={() => select(type)}>{labels[type]}</button>
        ))}
        <button onClick={() => setReset(value => value+1)}>Reset view</button>
      </div>
      <div className={styles.stage}>
        <Canvas gl={previewRenderer} shadows frameloop="demand">
          <Street key={selection+reset} selection={selection} />
        </Canvas>
      </div>
    </main>
  );
}
