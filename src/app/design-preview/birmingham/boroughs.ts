import { profiles, type City } from './network';
import type { buildArchitecture } from './architecture';

type Site = [x:number,z:number,degrees:number];
type Signature = Parameters<typeof buildArchitecture>[0];
type Scheme = [Signature, Site, Site, Site, string, string, ...Site[]];
// Civic building, old landmark, goods warehouse, brick and slate pigments,
// then the centres and bearings of the streets that define the borough.
const boroughs: Record<City,Scheme> = {
  Warrington:['wharf',[-7,-3,14],[1,-4,0],[8,-2,75],'#aa7659','#485a66',[-1,3,-10],[6,5,8],[-8,4,26]],
  'Stoke-on-Trent':['pottery',[3,-4,-8],[-5,-3,14],[8,3,80],'#c36848','#5d4340',[-3,4,10],[-10,1,82],[0,1,0]],
  Leek:['textile',[7,-3,-12],[-1,-4,0],[-8,-2,-76],'#b38068','#36465a',[0,4,0],[7,3,-18],[-6,4,18]],
  Belper:['textile',[-7,-3,8],[6,-4,-8],[0,2,6],'#9e5946','#465557',[0,-5,0],[-8,3,48],[7,4,-38],[0,6,0]],
  Derby:['station',[-1,-4,0],[7,-3,-9],[-9,-1,90],'#b75c40','#34525a',[-3,2,12],[4,4,-12],[-8,5,0]],
  Nottingham:['manor',[-6,-3,18],[2,-4,0],[8,0,80],'#ab7153','#4a4653',[0,3,0],[-8,4,14],[5,5,-18]],
  Stone:['wharf',[7,2,-18],[-6,-4,8],[2,-4,12],'#ad8267','#51423d',[-3,2,33],[-8,4,-6],[8,-5,0]],
  Uttoxeter:['hall',[0,0,9],[-8,-3,10],[8,-3,-15],'#b58153','#545554',[0,-5,0],[-8,3,70],[8,3,-70],[0,5,0]],
  Stafford:['manor',[4,-3,10],[-5,-3,-12],[-8,4,0],'#ac8569','#3d485d',[3,4,0],[10,0,90],[-1,1,10]],
  Burton:['brewery',[-6,-3,0],[6,-3,0],[0,4,0],'#b85c32','#463843',[0,-3,90],[-8,3,0],[8,4,0]],
  Cannock:['colliery',[7,-3,-14],[-2,-3,-10],[-9,-2,90],'#845141','#373b43',[2,2,-19],[-6,4,-19],[7,5,5]],
  Walsall:['foundry',[-7,1,75],[0,-4,0],[7,-3,-16],'#97513a','#394850',[0,3,19],[7,4,-18],[-6,-6,0]],
  Tamworth:['hall',[6,-3,-15],[-7,0,29],[0,4,-8],'#b5784a','#53565e',[0,-4,65],[8,4,8],[-7,5,6]],
  Coalbrookdale:['foundry',[-6,-4,0],[7,2,-19],[2,-4,0],'#a44931','#43444c',[-3,2,19],[-8,5,13],[8,-5,-8]],
  Shrewsbury:['abbey',[0,-4,0],[8,0,-18],[-8,-2,68],'#b89a7a','#3b5152',[-3,3,10],[3,4,-16],[-8,5,23]],
  Wolverhampton:['station',[-6,-2,23],[4,-4,0],[8,3,12],'#975946','#3a495c',[-1,3,23],[-8,5,23],[10,-4,90]],
  Dudley:['brewery',[1,-4,6],[-7,-2,26],[8,0,90],'#aa6242','#443f45',[-6,4,-10],[1,4,15],[7,5,-12]],
  Birmingham:['foundry',[-9,-5,6],[0,-4,0],[10,-5,-9],'#ac5139','#364354',[-8,2,12],[8,2,-12],[0,7,0],[-10,7,0],[10,7,0]],
  Nuneaton:['textile',[-6,-3,0],[7,-3,10],[4,4,-6],'#c17b5c','#614742',[-6,3,0],[0,-2,90],[10,3,90]],
  Coventry:['abbey',[-6,-3,8],[2,-4,0],[9,-2,86],'#b89774','#334851',[0,3,-6],[7,4,-24],[-8,4,25]],
  Kidderminster:['hall',[-7,2,70],[7,-2,-20],[0,-4,0],'#945444','#465769',[1,3,-28],[7,5,0],[-8,-5,7]],
  Worcester:['manor',[1,-4,-4],[-7,-3,10],[8,0,85],'#aa7353','#435461',[-3,2,0],[-3,5.6,0],[5,5,-9]],
  Redditch:['pottery',[-7,-3,8],[1,-3,-7],[8,1,82],'#b45738','#55484b',[0,3,24],[-7,4,6],[4,5,-15]],
  Gloucester:['wharf',[-1,-4,0],[7,-4,0],[-9,0,90],'#a77956','#3b5556',[-2,2,0],[7,3,0],[-2,5.5,0]],
  Oxford:['abbey',[5,-3,-6],[-4,-3,6],[-9,3,87],'#c6a889','#485667',[0,4,0],[8,3,-70],[-10,-4,90]],
};

export function site([x,z,degrees]:Site,w:number,d:number) {
  return {x,z,angle:degrees*Math.PI/180,w,d};
}
export type Block = ReturnType<typeof site>;
export type Plot = Block & {size:number; rise:number; variant:'cottage'|'terrace'|'merchant'};
export function local(b:Block,u:number,v:number) {
  const c=Math.cos(b.angle), s=Math.sin(b.angle);
  return {x:b.x+c*u+s*v,z:b.z-s*u+c*v};
}
function radius(b:Block,angle:number) {
  return (Math.abs(Math.cos(b.angle-angle))*b.w+Math.abs(Math.sin(b.angle-angle))*b.d)/2;
}
export function overlaps(a:Block,b:Block,pad=.12) {
  return [a.angle,b.angle].every(angle=>[angle,angle+Math.PI/2].every(t=>
    Math.abs((a.x-b.x)*Math.cos(t)-(a.z-b.z)*Math.sin(t))<radius(a,t)+radius(b,t)+pad));
}
export function planTown(name:City,index:number) {
  const [kind,main,old,goods,brick,slate,...lanes]=boroughs[name];
  const large=name==='Birmingham';
  const {scale,landmark}=profiles[name];
  const w=large?15:12,d=large?10:8;
  const civic=site(main,7.2,5.5);
  const tower=site(old,landmark==='clock'?4.2:landmark==='chapel'?4.2:5.8,landmark==='clock'?4.2:4.8);
  const warehouse=site(goods,large?7.4:5.8,large?4.2:3.3);
  const reserved=[tower,civic,warehouse];
  const clear=(b:Block)=> Math.abs(b.x)+radius(b,0)<w && Math.abs(b.z)+radius(b,Math.PI/2)<d && !reserved.some(a=>overlaps(a,b,.33));
  // Keep the boiler flue beside a works, with enough space for its stone base.
  let stack:Block|undefined;
  for(const host of [warehouse,civic,tower]) {
    for (const [u,v] of [[-1,-1],[1,-1],[1,0],[-1,0],[0,-1],[0,1]]) {
      const b={...host,...local(host,u*(host.w/2+1.06),v*(host.d/2+1.06)),w:1.28,d:1.28};
      if(clear(b)){stack=b;break;}
    }
    if(stack)break;
  }
  if(!stack)throw Error('No chimney site in '+name);
  reserved.push(stack);
  const lots:Plot[]=[];
  const variants=['terrace','merchant','cottage','terrace','cottage','merchant'] as const;
  const streets=lanes.map(l=>site(l,0,0));
  for(const offset of [0,-3.8,3.8,-7.6,7.6,-11.4,11.4]) for(const [j,lane] of streets.entries()){
    const centre=local(lane,offset,0);
    for(let k=0;k<3;k++){
      const variant=variants[(index+j+Math.abs(Math.round(offset))+k)%variants.length];
      const size=(k===2?3.28:variant==='terrace'?3.92:4.38)+.15*Math.sin(index+j+offset);
      const lot={...centre,angle:lane.angle,variant,size,rise:.91+.28*Math.sin(index*31+j+offset)**2,
        w:size*(variant==='terrace'?.94:variant==='merchant'?.51:.65),d:size*.56};
      if(clear(lot)){lots.push(lot);reserved.push(lot);break;}
    }
  }
  return {name,index,large,kind,brick,slate,scale,landmark,civic,tower,warehouse,stack,lots,w,d,height:4.8+index%4};
}
export type Plan=ReturnType<typeof planTown>;
