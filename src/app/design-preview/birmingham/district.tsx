import { Suspense, useLayoutEffect, useMemo, useRef, type ReactNode } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { WebGLRenderer, InstancedMesh, Matrix4, Mesh, Vector3, type Group } from 'three';
import { MapHouse } from '@/scene/map-house';
import { ProceduralWarehouse } from '@/scene/procedural-warehouse';
import { cities, depots, names, type City } from './network';
import { planTown, townGeometry } from './town-kit';

const plans = names.map(planTown);
const kinds = ['clock','chapel','harbour','mill','kiln','mine'] as const;

// Landmarks stay on the same plot through every change in street detail.
function Landmarks() {
  const {nodes} = useGLTF('/brass-world/landmarks.glb');
  const gpu = useThree(s=>s.gl instanceof WebGLRenderer);
  const batches = useMemo(()=>kinds.map(kind=>{
    const mesh = nodes[kind] as Mesh;
    const instances = plans.flatMap((p,i)=>{
      if (p.landmark!==kind) return [];
      const [x,z] = cities[names[i]];
      const scale = p.scale*(p.large?1.22:1);
      return [new Matrix4().makeScale(scale,scale,scale).setPosition(
        x+p.works*p.scale,.12*p.scale,z+p.landmarkZ*p.scale)];
    });
    const group = new InstancedMesh(mesh.geometry,mesh.material,instances.length);
    instances.forEach((matrix,i)=>group.setMatrixAt(i,matrix));
    group.castShadow=true;
    return {group,instances,mesh,kind};
  }),[nodes]);
  useLayoutEffect(()=>()=>batches.forEach(({group})=>group.dispose()),[batches]);
  return batches.map(({group,instances,mesh,kind})=>gpu?
    <primitive key={kind} object={group}/>:
    <group key={kind} dispose={null}>{instances.map((matrix,i)=>
      <mesh key={i} matrix={matrix} matrixAutoUpdate={false} geometry={mesh.geometry} material={mesh.material} castShadow/>
    )}</group>);
}

function Town({name,index}:{name:City;index:number}) {
  const [x,z]=cities[name];
  const p=plans[index];
  const levels=useRef<Group>(null);
  const screen=useMemo(()=>new Vector3(),[]);
  const geometry=useMemo(()=> ([0,1,2] as const).map(l=>townGeometry(p,l)),[p]);
  useFrame(({camera,size})=>{
    if(!levels.current) return;
    screen.set(x,2,z).project(camera);
    const width=(p.large?30:24)*p.scale*camera.zoom;
    const inView=Math.abs(screen.x)<1+width/size.width && Math.abs(screen.y)<1+width/size.height;
    const lod=width>260?2:width>106?1:0;
    levels.current.children.forEach((child,i)=>{child.visible=inView && i===lod;});
  });
  return <group ref={levels} name={name} position={[x,0,z]} scale={p.scale}>
    {geometry.map((geometry,i)=><group key={i}>
      <mesh geometry={geometry} receiveShadow><meshStandardMaterial vertexColors roughness={.94}/></mesh>
      {i===2 && <>
        <group position={[p.works,.106,p.warehouseZ]} scale={p.large?6.45:5.1}>
          <ProceduralWarehouse/>
        </group>
        {p.lots.map(({x,z,variant,size},j)=>
          <group key={j} position={[x,.15,z]} scale={size}><MapHouse variant={variant}/></group>)}
      </>}
    </group>)}
  </group>;
}

export function Settlements({children}:{children:ReactNode}) {
  return <Suspense fallback={null}>
    <Landmarks/>
    {names.map((name,index)=><Town key={name} name={name} index={index}/>)}
    {depots.map(([x,z])=><group key={x} position={[x,0,z]} scale={9}><ProceduralWarehouse detail="simplified"/></group>)}
    {children}
  </Suspense>;
}

// The effects live in the same camera projection as the models. CSS animates
// the smoke while the static map can keep its demand-driven frame loop.
export function Atmosphere({layer}:{layer:React.RefObject<HTMLDivElement|null>}) {
  const pos=useMemo(()=>new Vector3(),[]);
  useFrame(({camera,size})=>{
    const nodes=layer.current?.children;
    if(!nodes)return;
    plans.forEach((p,i)=>{
      const [x,z]=cities[names[i]];
      const el=nodes[i] as HTMLElement;
      const anchor=(node:HTMLElement,dx:number,y:number,dz:number,width:number)=>{
        pos.set(x+dx*p.scale,y*p.scale,z+dz*p.scale).project(camera);
        node.style.transform='translate('+((pos.x+1)*size.width/2)+'px,'+((1-pos.y)*size.height/2)+'px) scale('+width+')';
      };
      const zoom=p.scale*camera.zoom;
      anchor(el.children[0] as HTMLElement,p.stack,p.height+1,0,Math.min(zoom*.044,1.8));
      anchor(el.children[1] as HTMLElement,p.works,1.75,p.landmarkZ+2.4,Math.min(zoom*.07,1.6));
      const lot=p.lots[1];
      anchor(el.children[2] as HTMLElement,lot.x,1.04,lot.z+lot.size*.22,Math.min(zoom*.054,1.1));
    });
  });
  return null;
}
