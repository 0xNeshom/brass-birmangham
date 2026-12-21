'use client';

import { useEffect, useMemo } from 'react';
import { BufferGeometry, Color, Float32BufferAttribute } from 'three';
import { cities, links, waterway, samplePath, cityBounds, depots, type City } from './network';

import { riverPoints, riverWidth } from './terrain';

type Point = [number, number];
type Bounds = { x: number; z: number; w: number; d: number };
const blocks: Bounds[] = Object.entries(cities).map(([name, [x, z]]) => ({
  x, z, ...cityBounds(name as City),
}));
const yards: Record<string, Point> = { 'West yard': [...depots[0]], 'South yard': [...depots[1]] };
const distance = (a: Point, b: Point) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const mix = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

function terminal(name: string, toward: Point): Point {
  if (yards[name]) return yards[name];
  const [x, z] = cities[name as keyof typeof cities];
  const {w,d} = cityBounds(name as City);
  const dx = toward[0] - x;
  const dz = toward[1] - z;
  const scale = 1 / Math.max(Math.abs(dx) / w, Math.abs(dz) / d, .0001);
  return [x + dx * scale, z + dz * scale];
}

function crosses(a: Point, b: Point, box: Bounds): boolean {
  // An open rectangle keeps tangential routes along its boundary valid.
  const w = box.w + 1.7 - .001;
  const d = box.d + 1.7 - .001;
  let low = 0;
  let high = 1;
  for (const [origin, delta, min, max] of [[a[0], b[0] - a[0], box.x - w, box.x + w], [a[1], b[1] - a[1], box.z - d, box.z + d]]) {
    if (Math.abs(delta) < 1e-8) { if (origin <= min || origin >= max) return false; }
    else {
      const t1 = (min - origin) / delta;
      const t2 = (max - origin) / delta;
      low = Math.max(low, Math.min(t1, t2));
      high = Math.min(high, Math.max(t1, t2));
    }
  }
  return low < high && high > 0 && low < 1;
}

function clearBlocks(points: Point[]): Point[] {
  // Keep the narrow transport corridor outside every urban building platform.
  for (const box of blocks) {
    const w = box.w + 1.7;
    const d = box.d + 1.7;
    points = points.map(point => {
      const dx = point[0] - box.x;
      const dz = point[1] - box.z;
      if (Math.abs(dx) >= w || Math.abs(dz) >= d) return point;
      return w - Math.abs(dx) < d - Math.abs(dz)
        ? [box.x + (dx < 0 ? -w : w), point[1]]
        : [point[0], box.z + (dz < 0 ? -d : d)];
    });
    const corners: Point[] = [[box.x - w, box.z - d], [box.x + w, box.z - d], [box.x + w, box.z + d], [box.x - w, box.z + d]];
    const safe: Point[] = [points[0]];
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1];
      const b = points[i];
      if (crosses(a, b, box)) {
        // All entry/exit pairs on a rectangle can be joined by at most two corners.
        const options = corners.flatMap(c => [[c], ...corners.map(other => [c, other])]);
        let shortest: Point[] = [];
        let best = Infinity;
        for (const option of options) {
          const route = [a, ...option, b];
          if (route.slice(1).some((point, j) => crosses(route[j], point, box))) continue;
          const length = route.slice(1).reduce((sum, point, j) => sum + distance(route[j], point), 0);
          if (length < best) { best = length; shortest = option; }
        }
        safe.push(...shortest);
      }
      safe.push(b);
    }
    points = safe;
  }
  return points.filter((point, i) => !i || distance(point, points[i - 1]) > .02);
}

// Preserve the reference graph, fitting the traced bends to the shortened spans.
export function corridors() {
  return [...links,waterway].map(([from,to,path])=>{
    const src = yards[from] ?? cities[from as City];
    const dst = cities[to];
    const original = samplePath(path);
    const a = original[0], b = original.at(-1)!;
    const count = Math.max(8, Math.ceil(distance([src[0],src[1]],[dst[0],dst[1]])/4));
    const line:Point[] = [];
    for(let i=0;i<=count;i++){
      const t = i/count;
      const index=t*(original.length-1);
      const ref=mix(original[Math.floor(index)],original[Math.ceil(index)],index%1);
      const chord=mix(a,b,t);
      const bow=Math.sin(Math.PI*t);
      const bend = from==='Birmingham' && to==='Oxford' ? 36 :
        from==='Uttoxeter' && to==='Burton' ? 14 : from==='Burton' && to==='Walsall' ? 17 : 0;
      const x=src[0]+(dst[0]-src[0])*t + (ref[0]-chord[0])*.32+bow*bend;
      const z=src[1]+(dst[1]-src[1])*t + (ref[1]-chord[1])*.32+bow*(from==='Stone' && to==='Burton'?10:0);
      line.push([x,z]);
    }
    const start=terminal(from,line[1]), end=terminal(to,line[count-1]);
    const span=distance(start,end);
    const points=clearBlocks([start,...line.slice(1,-1).filter(p=>distance(p,end)<span-1 && distance(p,start)<span-1),end]);
    points[0]=terminal(from,points[1]);
    points[points.length-1]=terminal(to,points[points.length-2]);
    return {points,from,to};
  });
}

type Vertex = [number, number, number];
class RouteGeometry {
  positions: number[] = [];
  colors: number[] = [];
  triangle(a: Vertex, b: Vertex, c: Vertex, color: Color) {
    this.positions.push(...a, ...c, ...b);
    for (let i = 0; i < 3; i++) this.colors.push(color.r, color.g, color.b);
  }
  quad(a: Vertex, b: Vertex, c: Vertex, d: Vertex, color: Color) {
    this.triangle(a, b, c, color); this.triangle(a, c, d, color);
  }
  strip(points: Point[], width: number, bottom: number, top: number, color: Color, offset = 0) {
    const sections = points.map((point, i) => {
      const before = points[Math.max(0, i - 1)];
      const after = points[Math.min(points.length - 1, i + 1)];
      const length = distance(before, after) || 1;
      const nx = -(after[1] - before[1]) / length;
      const nz = (after[0] - before[0]) / length;
      return [offset - width / 2, offset + width / 2].map(side => [point[0] + nx * side, point[1] + nz * side] as Point);
    });
    const v = (point: Point, y: number): Vertex => [point[0], y, point[1]];
    for (let i = 1; i < sections.length; i++) {
      const [a, b] = sections[i - 1];
      const [c, d] = sections[i];
      this.quad(v(a, top), v(c, top), v(d, top), v(b, top), color);
      this.quad(v(a, bottom), v(c, bottom), v(c, top), v(a, top), color);
      this.quad(v(b, top), v(d, top), v(d, bottom), v(b, bottom), color);
    }
    for (const index of [0, sections.length - 1]) {
      const [a, b] = sections[index];
      if (index === 0) this.quad(v(a, top), v(b, top), v(b, bottom), v(a, bottom), color);
      else this.quad(v(a, bottom), v(b, bottom), v(b, top), v(a, top), color);
    }
  }
  finish() {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(this.positions, 3));
    geometry.setAttribute('color', new Float32BufferAttribute(this.colors, 3));
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
    return geometry;
  }
}

// Along-track local coordinates keep lock gates, turnouts and masonry
// aligned to the same curve used by the bed and water.
function furniture(g:RouteGeometry, points:Point[], rail:boolean, index:number) {
  const stone = new Color('#918371'), timber = new Color('#513328');
  const bronze = new Color('#d1a25e'), iron = new Color('#252d33');
  const glow = new Color('#ffad44').multiplyScalar(3);
  const lengths = [0];
  for(let i=1;i<points.length;i++) lengths.push(lengths[i-1]+distance(points[i-1],points[i]));
  const length=lengths[lengths.length-1];
  function at(t:number):Point {
    const i=Math.max(1,lengths.findIndex(n=>n>=Math.min(length,t)));
    return mix(points[i-1],points[i],(Math.max(0,Math.min(length,t))-lengths[i-1])/Math.max(.0001,lengths[i]-lengths[i-1]));
  }
  function piece(t:number,span:number,offset:number,w:number,base:number,top:number,c:Color) {
    const path=[at(t-span/2)];
    for(let j=1;j<points.length-1;j++) if(lengths[j]>t-span/2 && lengths[j]<t+span/2) path.push(points[j]);
    path.push(at(t+span/2));
    g.strip(path,w,base,top,c,offset);
  }
  let crossing = false;
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i];
    const mid=mix(a,b,.5);
    if(!riverPoints.some(p=>distance(mid,p)<riverWidth*.86))continue;
    crossing=true;
    const span=distance(a,b), t=lengths[i-1]+span/2;
    piece(t,span,0,4.45,-.7,.013,stone);
    for(const side of [-1,1]){
      piece(t,span,side*1.97,.38,.01,.43,iron);
      piece(t,span,side*1.97,.2,1.26,1.43,bronze);
      for(const d of [-.42,0,.42])piece(t+d*span,.21,side*1.97,.29,.35,1.36,iron);
      piece(t,.95,side*1.72,.94,-3.9,-.52,timber);
    }
  }
  if(crossing || length<12)return;
  const t=length*.53;
  if(rail && [0,2,31].includes(index)){
    // Twin stone buttresses and a ribbed barrel vault through a rocky cutting.
    for(const side of [-1,1]){
      piece(t,8,side*2.16,1.17,0,2.8,stone);
      piece(t,6,side*3.38,1.4,0,2.05,iron);
      piece(t,4.4,side*4.51,.97,0,1.03,stone);
      for(let k=0;k<6;k++){
        const angle=(k+.5)*Math.PI/12;
        const y=2.41+1.94*Math.sin(angle);
        piece(t,8.3,side*1.93*Math.cos(angle),.57,y-.43,y+.29,k%2?stone:timber);
      }
      for(const end of [-1,1]) piece(t+end*4.15,.52,side*2.04,.42,1.58,2.08,glow);
    }
    piece(t,7.9,0,2.1,4.36,4.86,iron);
  } else if(!rail && index%3===0){
    piece(t,6.8,0,1.54,.11,.54,iron);
    piece(t,6.3,0,1.39,.54,.65,bronze);
    piece(t-1.86,2.2,0,1.31,.65,1.57,timber);
    piece(t-1.86,2.35,0,1.44,1.57,1.73,iron);
    piece(t+1.25,3.15,0,1.03,.66,1.05,timber);
    for (const side of [-1,1])piece(t-1.86,.83,side*.67,.055,1,1.4,glow);
  } else if(!rail && index%3===1) {
    for(const side of [-1,1]){
      piece(t,8,side*1.63,1.1,.38,.65,stone);
      for(const end of [-1,1]){
        piece(t+end*3,.75,side*1.43,.75,.65,1.69,iron);
        piece(t+end*3,.78,side*1.43,.78,1.69,1.82,bronze);
      }
    }
    for(const end of [-1,1])piece(t+end*3,.32,0,2.4,.1,.78,timber);
  }
}

function createRoutes(rail: boolean) {
  const builder = new RouteGeometry();
  const ballast = new Color('#312b2a');
  const iron = new Color('#dac79d');
  const timber = new Color('#514438');
  const water = new Color('#579bae');
  const bank = new Color('#a2957a');
  for (const [index,{points,from,to}] of corridors().entries()) {
    // Stone unloading aprons carry each terminus into the irregular town paving.
    for (const [name,point] of [[from,points[0]],[to,points[points.length-1]]] as const) {
      if (name==='West yard'||name==='South yard') continue;
      const [x,z]=cities[name];
      const inner=mix(point,[x,z],.27);
      builder.strip([point,inner],4.1,-.14,.086,timber);
      builder.strip([point,mix(point,inner,.17)],4.25,.09,.46,bank);
      for(const side of [-1,1]){
        builder.strip([point,mix(point,inner,.14)],.38,.45,1.31,ballast,side*1.8);
        builder.strip([point,mix(point,inner,.14)],.42,1.31,1.42,iron,side*1.8);
      }
    }
    furniture(builder,points,rail && index<links.length,index);
    if (rail && index < links.length) {
      builder.strip(points, 3.25, .02, .21, ballast);
      builder.strip(points, .24, .36, .59, iron, -.64);
      builder.strip(points, .24, .36, .59, iron, .64);
      let nextSleeper = 1;
      let travelled = 0;
      for (let i = 1; i < points.length; i++) {
        const a = points[i - 1];
        const b = points[i];
        const length = distance(a, b);
        while (nextSleeper < travelled + length) {
          const center = mix(a, b, (nextSleeper - travelled) / length);
          const dx = (b[0] - a[0]) / length * .25;
          const dz = (b[1] - a[1]) / length * .25;
          builder.strip([[center[0] - dx, center[1] - dz], [center[0] + dx, center[1] + dz]], 2.12, .21, .39, timber);
          nextSleeper += 1.65;
        }
        travelled += length;
      }
    } else {
      builder.strip(points, 2.35, .015, .10, water);
      builder.strip(points, .12, .10, .11, new Color('#acd4cb'),-.98);
      builder.strip(points, .45, .015, .38, bank, -1.4);
      builder.strip(points, .45, .015, .38, bank, 1.4);
    }
  }
  return builder.finish();
}

/** Source drawing x/y maps directly to world x/z; the scene ground is y=0. */
export function Routes({ rail }: { rail: boolean }) {
  const geometry = useMemo(() => createRoutes(rail), [rail]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <mesh geometry={geometry} receiveShadow>
    <meshStandardMaterial vertexColors roughness={.92} metalness={.04} flatShading />
  </mesh>;
}
