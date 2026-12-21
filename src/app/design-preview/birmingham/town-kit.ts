import { BufferGeometry, Color, Float32BufferAttribute } from 'three';
import {local, type Block, type Plan, type Plot} from './boroughs';

type V=[number,number,number];

// Project each face along its strongest axis onto the brick or slate atlas.
export function weather(g:BufferGeometry,paving=false) {
  const {position:v,normal:n}=g.attributes;
  const uv=new Float32Array(v.count*2);
  for(let i=0;i<v.count;i+=3){
    const side=Math.abs(n.getX(i))>Math.abs(n.getZ(i));
    const roof=Math.abs(n.getY(i))>.52;
    const vCoord=(j:number)=>roof?(side?v.getX(j):v.getZ(j)): -v.getY(j);
    const low=Math.min(vCoord(i),vCoord(i+1),vCoord(i+2));
    const high=Math.max(vCoord(i),vCoord(i+1),vCoord(i+2));
    const span=Math.max(5,high-low+.04);
    const start=(roof?.75:.25)-(low+high)*.24/span;
    for(let j=i;j<i+3;j++){
      uv[j*2]=paving?v.getX(j)/6:(side?v.getZ(j):v.getX(j))/5;
      uv[j*2+1]=paving?v.getZ(j)/6:start+vCoord(j)*.48/span;
    }
  }
  g.setAttribute('uv',new Float32BufferAttribute(uv,2));
  return g;
}

// One non-indexed color batch per town. Winding is shared by both renderers.
export class Masonry {
  xyz:number[]=[];
  rgb:number[]=[];
  tint=new Color();
  tri(a:V,b:V,c:V,tint:string) {
    this.xyz.push(...a,...b,...c);
    this.tint.set(tint);
    if (this.tint.r>.87 && this.tint.g>.19) this.tint.multiplyScalar(2.6);
    for(let i=0;i<3;i++)this.rgb.push(this.tint.r,this.tint.g,this.tint.b);
  }
  quad(a:V,b:V,c:V,d:V,tint:string) {
    this.tri(a,b,c,tint);this.tri(a,c,d,tint);
  }
  box(x:number,z:number,w:number,d:number,y:number,h:number,tint:string) {
    const l=x-w/2,r=x+w/2,n=z-d/2,s=z+d/2,t=y+h;
    this.quad([l,t,s],[r,t,s],[r,t,n],[l,t,n],tint);
    this.quad([l,y,s],[r,y,s],[r,t,s],[l,t,s],tint);
    this.quad([r,y,n],[l,y,n],[l,t,n],[r,t,n],tint);
    this.quad([l,y,n],[l,y,s],[l,t,s],[l,t,n],tint);
    this.quad([r,y,s],[r,y,n],[r,t,n],[r,t,s],tint);
  }
  flat(x:number,z:number,w:number,d:number,y:number,tint:string) {
    this.quad([x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],[x-w/2,y,z-d/2],tint);
  }
  place(b:Block,draw:()=>void) {
    const start=this.xyz.length;
    draw();
    for(let i=start;i<this.xyz.length;i+=3) {
      const {x,z}=local(b,this.xyz[i],this.xyz[i+2]);
      this.xyz[i]=x;this.xyz[i+2]=z;
    }
  }
  drum(x:number,z:number,y:number,r:number,t:number,h:number,segments:number,tint:string) {
    const pt=(i:number,k:number,dy:number):V=>[x+k*Math.cos(i*2*Math.PI/segments),y+dy,z+k*Math.sin(i*2*Math.PI/segments)];
    for(let i=0;i<segments;i++) {
      this.quad(pt(i,r,0),pt(i,t,h),pt(i+1,t,h),pt(i+1,r,0),tint);
      this.tri([x,y+h,z],pt(i+1,t,h),pt(i,t,h),tint);
    }
  }
  finish(){
    const g=new BufferGeometry();
    g.setAttribute('position',new Float32BufferAttribute(this.xyz,3));
    g.setAttribute('color',new Float32BufferAttribute(this.rgb,3));
    g.computeVertexNormals();
    return g;
  }
}

function shell(g:Masonry,plot:Plot,mid:boolean,p:Plan) {
  const {size,variant}=plot;const x=0,z=0;
  const w=size*(variant==='terrace'?.91:variant==='merchant'?.45:.6),d=size*.41;
  const eave=size*(variant==='cottage'?.25:.43)+.15;
  const ridge=eave+size*.16;
  const tint=p.brick;
  g.box(x,z,w,d,.15,eave-.15,tint);
  const l=x-w/2-.07,r=x+w/2+.07;
  for(const sign of [-1,1]){
    const a=sign>0?l:r,b=sign>0?r:l;
    const edge=z+sign*(d/2+.1);
    g.quad([a,eave,edge],[b,eave,edge],[b,ridge,z],[a,ridge,z],p.slate);
    g.tri([a,eave,edge],[a,ridge,z],[a,eave,z-sign*d/2],tint);
  }
  g.box(x+w*.31,z,.43,.43,ridge-.27,.96,'#562f28');
  for(const dx of [-.24,.24]){
    const front=z+d/2+.025;
    const xx=x+dx*w;
    g.quad([xx-.24,.59,front],[xx+.24,.59,front],[xx+.24,1.09,front],[xx-.24,1.09,front],'#ffad45');
    if(mid && eave>2)g.box(xx,front,.43,.06,1.54,.48,'#df984d');
  }
  if(mid)g.box(x,z+d/2,.44,.14,.16,1.05,'#201e1d');
}

// The outer ring fades from yard stone into broken, mossy verges.
export function paving(p:Plan) {
  const g=new Masonry();
  const N=64;
  const edge=(i:number,k:number):V=>{
    const a=i*Math.PI*2/N,c=Math.cos(a),s=Math.sin(a);
    const radius=(.91+.065*Math.cos(5*a+p.index)+.04*Math.sin(17*a))/(c**4+s**4)**.25;
    return [c*radius*p.w*k,.035,s*radius*p.d*k];
  };
  for(let j=0;j<N;j++) {
    g.tri([0,.035,0],edge(j+1,.85),edge(j,.85),'#877967');
    g.quad(edge(j,.85),edge(j+1,.85),edge(j+1,1),edge(j,1),j%4?'#615947':'#64604c');
  }
  const plots=[p.warehouse,p.civic,p.tower,p.stack,...p.lots];
  plots.forEach((b,i)=>g.place(b,()=>{
    const y=.054+i*.002;
    g.flat(0,.26,b.w+.46,b.d+1.15,y,'#928671');
    g.flat(.08,-.12,b.w+.26,b.d+.21,y+.001,'#413731');
    g.flat(0,b.d/2+.69,b.w+.46,.11,y+.001,'#bca68a');
  }));
  return weather(g.finish(),true);
}

function depot(g:Masonry,p:Plan,detail:boolean) {
  const {w,d}=p.warehouse;
  const bays=p.large?3:2;
  g.box(0,0,w,d,.11,.28,'#857868');
  g.box(0,0,w-.15,d-.18,.39,2.24,p.brick);
  const roofs=['station','foundry','textile'].includes(p.kind)?2:1;
  for(let i=0;i<roofs;i++){
    const span=w/roofs,x=-w/2+(i+.5)*span;
    for(const s of [-1,1]){
      const z=(d/2+.08)*s;
      g.tri([x-span/2*s,2.63,z],[x+span/2*s,2.63,z],[x,3.72,z],p.brick);
      g.quad([x+span*.51*s,2.63,z],[x+span*.51*s,2.63,-z],[x,3.72,-z],[x,3.72,z],p.slate);
      if(detail) {
        g.box(x,z+s*.025,span*.32,.095,2.75,.34,'#302923');
        for(let j=-2;j<=2;j++)g.box(x+j*span*.056,z+s*.08,span*.038,.05,2.79,.25,'#f1a34c');
      }
    }
    g.box(x,0,.16,d+.3,3.68,.14,'#88775d');
  }
  const front=d/2;
  for(let j=0;j<=bays;j++){
    const x=-w/2+j*(w/bays);
    g.box(x,front,.18,.25,.31,2.32,'#a57859');
    if(j===bays) break;
    const center=x+w/bays/2;
    g.box(center,front,1.92,.13,.38,1.85,'#2c2221');
    g.box(center,front+.05,1.74,.08,.4,1.49,'#654432');
    if(detail){
      for(let k=-4;k<=4;k++)g.box(center+k*.19,front+.11,.022,.04,.42,1.42,'#352822');
      for(const y of [.54,1.68])g.box(center,front+.14,1.75,.045,y,.08,'#302d2a');
      for(let k=-3;k<=3;k++)g.box(center+k*.237,front+.09,.19,.05,1.94,.21,'#ffb456');
      g.box(center,front+.12,2.08,.3,2.23,.15,'#bfab8e');
    }
  }
  if(detail)for(const s of [-1,1])for(let i=-1;i<=1;i++){
    g.box(s*(w/2-.06),i*d*.28,.08,.72,1.05,1.06,'#342f2c');
    for(const k of [-1,1])g.box(s*w/2,i*d*.28+k*.14,.06,.22,1.14,.91,'#ce9454');
  }
}

export function townGeometry(p:Plan,level:0|1|2) {
  const g=new Masonry(), detail=level===2;
  const {x,z}=p.stack, h=p.height;
  g.place(p.warehouse,()=>depot(g,p,level!==0));
  g.box(x,z,1.26,1.26,.09,1.16,p.brick);
  const sides=detail?20:8;
  g.drum(x,z,1.22,.58,.34,h-1.22,sides,p.brick);
  for(const y of [1.22,h-.35,h])g.drum(x,z,y,y===h?.46:y<2?.64:.39,y<2?.63:.46,.14,sides,'#392f28');
  g.drum(x,z,h+.14,.32,.32,.02,sides,'#110f0d');
  if(detail)for(let k=2;k<h-.6;k+=1.14){
    const r=.605-.24*(k-1.22)/(h-1.22);
    g.drum(x,z,k,r,r,.054,sides,'#382824');
  }
  p.lots.forEach((lot,j)=>g.place(lot,()=>{
    if(!detail)shell(g,lot,level===1,p);
    if(!level)return;
    const xx=-lot.w*.45,zz=lot.d/2+.43;
    if(j%2===0) {
      g.box(xx,zz,.1,.1,.08,1.95,'#211f1a');
      g.box(xx,zz,.23,.23,.1,.37,'#34312a');
      g.box(xx,zz,.29,.29,1.96,.38,'#ffc674');
      g.drum(xx,zz,2.34,.31,.04,.24,6,'#352f28');
    } else if(detail) {
      for(let k=0;k<3;k++) {
        g.box(xx+k*.5,zz,.063,.063,.1,.58,'#262729');
        g.box(xx+k*.5,zz,.11,.11,.68,.09,'#a28a61');
      }
      g.box(xx+.5,zz,1,.04,.55,.068,'#302d29');
    }
  }));
  if(detail)g.place(p.warehouse,()=>{
    for(const side of [-1,1]){
      const x=side*(p.warehouse.w/2-.43),z=p.warehouse.d/2+.48;
      g.drum(x,z,.1,.32,.37,.44,12,'#98623c');
      g.drum(x,z,.54,.37,.32,.44,12,'#875233');
      for(const y of [.22,.8])g.drum(x,z,y,.36,.36,.07,12,'#3d3730');
    }
  });
  return weather(g.finish());
}
