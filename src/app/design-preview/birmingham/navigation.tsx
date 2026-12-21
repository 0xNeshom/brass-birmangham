import { useThree } from '@react-three/fiber';
import { useLayoutEffect, type RefObject } from 'react';
import { MathUtils, OrthographicCamera, Vector3 } from 'three';
import { MapControls } from 'three/addons/controls/MapControls.js';
import { cities, names, cityBounds, type City } from './network';

export type Navigation = {
  focus: (city: City | null) => void;
  scale: (factor: number) => void;
};

type Props = {
  apiRef: RefObject<Navigation | null>;
  overlay: RefObject<HTMLDivElement | null>;
  onCity: (city: City | null) => void;
};

export function NavigationRig({apiRef,overlay,onCity}:Props) {
  const { camera, gl, size, invalidate } = useThree();
  useLayoutEffect(()=>{
    if (!(camera instanceof OrthographicCamera) || !overlay.current) return;
    const canvas = gl.domElement;
    const controls = new MapControls(camera,canvas);
    const {width,height} = size;
    const portrait = width < 640 && height > width;
    const overview = Math.max(.35,Math.min((width-(portrait?32:104))/464,(height-108)/331));
    const detail = Math.min(width/67,height/61);
    controls.minZoom = overview*.85;
    controls.maxZoom = detail*4;
    controls.minPolarAngle = .03;
    controls.maxPolarAngle = 1.26;
    controls.zoomToCursor = true;
    controls.zoomSpeed = 1.85;
    const labels = Array.from(overlay.current.querySelectorAll('button'));
    const point = new Vector3();
    let flight = 0;
    let current:City|null = null;
    function project() {
      camera.updateMatrixWorld();
      overlay.current?.parentElement?.style.setProperty('--heading',controls.getAzimuthalAngle()+'rad');
      let nearest:City|null = null;
      let distance = Infinity;
      const placed: number[][] = names.map(name=>{
        const [x,z]=cities[name];
        point.set(x,1,z).project(camera);
        return [width*(point.x+1)/2,height*(1-point.y)/2,cityBounds(name).w*camera.zoom,cityBounds(name).d*.8*camera.zoom];
      });
      for (const [i,name] of names.entries()) {
        const [x,z] = cities[name];
        const delta = Math.hypot(controls.target.x-x,controls.target.z-z);
        if (delta<distance) { distance=delta; nearest=name; }
        point.set(x,4,z).project(camera);
        const left = width*(point.x+1)/2;
        const top = height*(1-point.y)/2;
        const button = labels[i];
        const w = button.offsetWidth/2;
        const gap = (portrait?10:14)+camera.zoom*(cityBounds(name).d*.84+2.6);
        const positions = [[0,gap],[0,-gap],[w+gap,0],[-w-gap,0],[w+gap,-16],[-w-gap,-16],[0,-gap-23],[0,gap+23],[w+gap,24],[-w-gap,24],[w+gap,-40],[-w-gap,-40]];
        const spot = positions.find(([dx,dy])=>{
          const tx=left+dx, ty=top+dy;
          return tx>w+17 && tx<width-w-17 && ty>30 && ty<height-30 && !(ty>height-70 && Math.abs(tx-width/2)<175+w) && !(ty<64 && Math.abs(tx-width/2)<200+w) && !(tx>width-88-w && ty>height-(portrait?108:280)) &&
            !placed.some(([px,py,pw,ph])=>Math.abs(tx-px)<pw+w+3 && Math.abs(ty-py)<ph+11);
        });
        if (!spot || left<0 || top<0 || left>width || top>height || camera.zoom>detail*.65) {
          button.style.visibility='hidden';
          continue;
        }
        const [dx,dy]=spot;
        placed.push([left+dx,top+dy,w,10]);
        button.style.visibility='visible';
        button.style.transform='translate('+Math.round(left+dx)+'px,'+Math.round(top+dy)+'px) translate(-50%,-50%)';
        const line = button.firstElementChild as HTMLElement;
        line.style.width=Math.hypot(dx,dy)+'px';
        line.style.transform='rotate('+Math.atan2(-dy,-dx)+'rad)';
      }
      const selection = camera.zoom>overview*2 && distance<20 ? nearest : null;
      if (selection!==current) { current=selection; onCity(selection); }
      invalidate();
    }
    function stop() { cancelAnimationFrame(flight); }
    function travel(name:City|null, animate=true) {
      stop();
      const [x,z] = name ? cities[name] : [portrait?285:295,350];
      const destination = new Vector3(x,name?6.6:0,z);
      const direction = name ? new Vector3(-.34,.78,1) : new Vector3(0,portrait?2.7:1.43,1);
      const targetZoom = name ? detail*(name==='Birmingham'?1:1.25) : overview;
      const start = performance.now();
      const from = controls.target.clone();
      const angle = camera.position.clone().sub(from).normalize();
      const initialZoom = camera.zoom;
      const duration = animate && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 720 : 0;
      function tick(now:number) {
        const t = duration ? MathUtils.smoothstep((now-start)/duration,0,1) : 1;
        controls.target.lerpVectors(from,destination,t);
        camera.position.lerpVectors(angle,direction.clone().normalize(),t).normalize().multiplyScalar(1300).add(controls.target);
        camera.zoom=initialZoom*(targetZoom/initialZoom)**t;
        camera.updateProjectionMatrix();
        // update() dispatches change synchronously while flying.
        controls.update();
        if (t===1) project();
        if (t<1) flight=requestAnimationFrame(tick);
      }
      tick(start);
    }
    let down = [0,0];
    function startPointer(e:PointerEvent) { down=[e.clientX,e.clientY]; }
    function pick(e:MouseEvent) {
      if (Math.hypot(e.clientX-down[0],e.clientY-down[1])>5 || camera.zoom>detail*.75) return;
      const rect = canvas.getBoundingClientRect();
      for (const name of names) {
        const [x,z] = cities[name];
        point.set(x,1,z).project(camera);
        if (Math.hypot((point.x+1)*width/2+rect.left-e.clientX,(1-point.y)*height/2+rect.top-e.clientY)<Math.max(12,cityBounds(name).w*camera.zoom)) {
          travel(name);
          return;
        }
      }
    }
    apiRef.current={focus:travel,scale(factor){
      stop();
      camera.zoom=MathUtils.clamp(camera.zoom*factor,controls.minZoom,controls.maxZoom);
      camera.updateProjectionMatrix();
      project();
    }};
    travel(null,false);
    controls.addEventListener('change',project);
    controls.addEventListener('start',stop);
    canvas.addEventListener('pointerdown',startPointer);
    canvas.addEventListener('click',pick);
    return ()=>{
      stop();
      controls.dispose();
      canvas.removeEventListener('pointerdown',startPointer);
      canvas.removeEventListener('click',pick);
      apiRef.current=null;
    };
  },[apiRef,camera,gl,invalidate,onCity,overlay,size]);
  return null;
}
