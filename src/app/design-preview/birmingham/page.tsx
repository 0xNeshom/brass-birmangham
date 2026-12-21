'use client';

import { Canvas } from '@react-three/fiber';
import { useRef, useState, useEffect } from 'react';
import { Anchor, House, Minus, Plus, TrainFront, MapPin, Tags } from 'lucide-react';
import { previewRenderer } from '../houses/preview-renderer';
import { Frame } from './Frame';
import { Atmosphere, Settlements } from './district';
import { Land } from './land';
import { Routes } from './routes';
import { NavigationRig, type Navigation } from './navigation';
import { names, profiles, type City } from './network';
import styles from './map.module.css';

export default function Birmingham() {
  const [ready,setReady] = useState(false);
  const [rail,setRail] = useState(true);
  const [city,setCity] = useState<City|null>(null);
  const [labels,setLabels] = useState(true);
  const apiRef = useRef<Navigation|null>(null);
  const effects = useRef<HTMLDivElement>(null);
  const overlay = useRef<HTMLDivElement>(null);
  return <main className={styles.atlas} id="main">
    <header>
      <h1>The Iron Midlands <span>Age of Industry</span></h1>
      <div className={styles.tools}>
        <label><MapPin size={16}/>
          <select aria-label="Go to city" value={city??''} onChange={e=>apiRef.current?.focus((e.target.value||null) as City|null)}>
            <option value="">All cities</option>
            {[...names].sort().map(name=><option key={name}>{name}</option>)}
          </select>
        </label>
        <nav aria-label="Transport era">
          <button aria-pressed={!rail} onClick={()=>setRail(false)}><Anchor size={16}/>Canal</button>
          <button aria-pressed={rail} onClick={()=>setRail(true)}><TrainFront size={16}/>Rail</button>
        </nav>
      </div>
    </header>
    <section aria-label="3D industrial map" className={styles.stage}>
      <Canvas gl={previewRenderer} orthographic camera={{position:[289,1000,1147],near:.1,far:4000}}
        frameloop="demand" dpr={[1,1.5]} shadows="percentage">
        <color attach="background" args={['#18242c']}/>
        <hemisphereLight args={['#b4c8e8','#976852',1.67]}/>
        <directionalLight position={[-90,680,770]} color="#ffd3a0" intensity={1.65} castShadow
          shadow-mapSize={[1024,1024]} shadow-camera-left={-440} shadow-camera-right={440}
          shadow-camera-top={440} shadow-camera-bottom={-440} shadow-camera-far={1800}
          shadow-normalBias={.14} ><object3D attach="target" position={[290,0,345]}/></directionalLight>
        <Land/>
        <Routes rail={rail}/>
        <Settlements><Atmosphere layer={effects}/><Ready onReady={setReady}/></Settlements>
        <NavigationRig apiRef={apiRef} overlay={overlay} onCity={setCity}/>
      </Canvas>
      <div className={styles.weather} ref={effects} aria-hidden="true">
        {names.map((name,i)=><div key={name}>
          <div className={styles.smoke}><i style={{animationDelay:-i*.74+'s'}}/><i style={{animationDelay:-i*.74-3+'s'}}/></div>
          <div className={styles.light}/><div className={styles.light}/>
        </div>)}
      </div>
      <Frame rail={rail}/>
      <div className={styles.labels} ref={overlay} style={{opacity:labels?1:0}} inert={!labels}>
        {names.map(name=><button key={name} data-region={profiles[name].region} data-selected={city===name} onClick={()=>apiRef.current?.focus(name)}><i/><span>{name}</span></button>)}
      </div>
      {!ready && <div role="status" className={styles.loading}>Loading towns…</div>}
      <div className={styles.controls}>
        <button aria-label="Zoom in" onClick={()=>apiRef.current?.scale(1.6)}><Plus/></button>
        <button aria-label="Zoom out" onClick={()=>apiRef.current?.scale(1/1.6)}><Minus/></button>
        <button aria-label="Fit map" title="Fit map" onClick={()=>apiRef.current?.focus(null)}><House/></button>
        <button aria-label="City labels" aria-pressed={labels} onClick={()=>setLabels(!labels)}><Tags/></button>
      </div>
      <div className={styles.hint}>Drag to pan · Scroll to zoom · Right-drag to orbit</div>
    </section>
  </main>;
}

function Ready({onReady}:{onReady:(value:boolean)=>void}) {
  useEffect(()=>{onReady(true);},[onReady]);
  return null;
}
