import { BoxGeometry, BufferGeometry, Color, ConeGeometry, CylinderGeometry, Float32BufferAttribute, TorusGeometry } from 'three';

type Kind = 'foundry' | 'hall' | 'abbey' | 'brewery' | 'station' | 'textile' | 'wharf' | 'pottery' | 'manor' | 'colliery';
type Point = [number, number, number];
const stone = '#b7a487', brick = '#864a36', soot = '#392e2b', slate = '#34454c', brass = '#bb9652', iron = '#293333', amber = '#ffc66b';

/** Closed outward-facing solids assembled into one material/color batch. */
class Architecture {
  positions: number[] = [];
  colors: number[] = [];
  uvs: number[] = [];
  random: () => number;
  constructor(readonly detailed: boolean, seed: number) {
    let state = seed >>> 0;
    this.random = () => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state / 4294967296; };
  }
  triangle(a: Point, b: Point, c: Point, tint: string) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const nx = Math.abs(uy * vz - uz * vy), ny = Math.abs(uz * vx - ux * vz), nz = Math.abs(ux * vy - uy * vx);
    const color = new Color(tint).multiplyScalar(tint === amber ? 2.7 : .92 + this.random() * .16);
    for (const p of [a, b, c]) {
      this.positions.push(...p);
      this.colors.push(color.r, color.g, color.b);
      // Triplanar-style static projection, in local metres, for a repeat texture.
      this.uvs.push(nx > ny && nx > nz ? p[2] : p[0], ny > nx && ny > nz ? p[2] : p[1]);
    }
  }
  quad(a: Point, b: Point, c: Point, d: Point, color: string) { this.triangle(a, b, c, color); this.triangle(a, c, d, color); }
  primitive(source: BufferGeometry, x: number, y: number, z: number, tint: string, rotation = 0) {
    source.rotateZ(rotation).translate(x, y, z);
    const g = source.index ? source.toNonIndexed() : source;
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i += 3) {
      const point = (j: number): Point => [p.getX(j), p.getY(j), p.getZ(j)];
      this.triangle(point(i), point(i + 1), point(i + 2), tint);
    }
    if (g !== source) g.dispose();
    source.dispose();
  }
  box(x: number, y: number, z: number, w: number, h: number, d: number, tint = brick, rotation = 0) {
    this.primitive(new BoxGeometry(w, h, d), x, y + h / 2, z, tint, rotation);
  }
  cylinder(x: number, y: number, z: number, bottom: number, top: number, h: number, tint = brick, sides = this.detailed ? 12 : 6) {
    this.primitive(new CylinderGeometry(top, bottom, h, sides), x, y + h / 2, z, tint);
  }
  cone(x: number, y: number, z: number, radius: number, h: number, tint = slate) {
    this.primitive(new ConeGeometry(radius, h, this.detailed ? 12 : 6), x, y + h / 2, z, tint);
  }
  roof(x: number, y: number, z: number, w: number, d: number, h: number, tint = slate) {
    const l = x - w / 2, r = x + w / 2, f = z + d / 2, b = z - d / 2;
    this.quad([l,y,b], [l,y,f], [x,y+h,f], [x,y+h,b], tint);
    this.quad([x,y+h,b], [x,y+h,f], [r,y,f], [r,y,b], tint);
    this.triangle([l,y,f], [r,y,f], [x,y+h,f], brick);
    this.triangle([r,y,b], [l,y,b], [x,y+h,b], brick);
    this.quad([l,y,b], [r,y,b], [r,y,f], [l,y,f], soot);
    if (this.detailed) {
      this.box(x,y+h-.025,z,.12,.12,d+.05,brass);
      for (const s of [-1, 1]) this.box(x+s*w/2,y-.06,z,.12,.13,d,stone);
      // Long raised slate seams catch the grazing light.
      for(let i=1;i<5;i++) for(const s of [-1,1]) this.box(x+s*w*i/10,y+h*(1-i/5),z,.035,.045,d,iron);
    }
  }
  window(x: number, y: number, z: number, w = .54, h = 1, trim = stone) {
    // Front-facing fan with a semicircular crown; no coplanar glass/frame surfaces.
    const segments = this.detailed ? 8 : 3, spring = y + h - w / 2, radius = w / 2;
    this.quad([x-radius,y,z], [x+radius,y,z], [x+radius,spring,z], [x-radius,spring,z], amber);
    for(let i=0;i<segments;i++) {
      const a=i*Math.PI/segments,b=(i+1)*Math.PI/segments;
      this.triangle([x,spring,z], [x+Math.cos(a)*radius,spring+Math.sin(a)*radius,z], [x+Math.cos(b)*radius,spring+Math.sin(b)*radius,z],amber);
      if(this.detailed) this.quad(
        [x+Math.cos(a)*radius,spring+Math.sin(a)*radius,z+.018],
        [x+Math.cos(a)*(radius+.105),spring+Math.sin(a)*(radius+.105),z+.018],
        [x+Math.cos(b)*(radius+.105),spring+Math.sin(b)*(radius+.105),z+.018],
        [x+Math.cos(b)*radius,spring+Math.sin(b)*radius,z+.018],trim);
    }
    if(this.detailed) {
      for(const s of [-1,1]) this.box(x+s*(radius+.045),y,z,.085,spring-y,.12,trim);
      this.box(x,y-.09,z,w+.28,.12,.21,trim);
      this.box(x,y,z+.04,.045,h-.08,.04,iron);
      this.box(x,y+h*.42,z+.04,w,.04,.04,iron);
    }
  }
  block(x: number, z: number, w: number, d: number, h: number, floors = 2, tint = brick) {
    this.box(x,0,z,w+.16,.24,d+.16,soot);
    this.box(x,.24,z,w,h-.24,d,tint);
    const bays = this.detailed ? Math.max(2,Math.round(w/1.04)) : 2;
    for(let floor=0;floor<(this.detailed?floors:1);floor++) {
      const y=.68+floor*(h-.7)/floors;
      for(let bay=0;bay<bays;bay++) this.window(x+(bay-(bays-1)/2)*w/bays,y,z+d/2+.018,.46,Math.min(1.12,h/floors-.28));
    }
    if(this.detailed) {
      for(let floor=1;floor<floors;floor++) this.box(x,h*floor/floors,z,w+.08,.1,d+.08,stone);
      this.box(x,h-.13,z,w+.19,.17,d+.19,stone);
      for(const side of [-1,1]) for(const back of [-1,1]) {
        this.box(x+side*(w/2-.08),.24,z+back*(d/2-.04),.18,h-.24,.16,stone);
        for(let y=.42;y<h-.2;y+=.38) this.box(x+side*(w/2-.06),y,z+back*(d/2+.012),.32,.14,.10,stone);
      }
      // Broken soot-streaked courses keep masonry from reading as perfect blocks.
      for(let i=0;i<10;i++) this.box(x+(this.random()-.5)*(w-.4),.3+this.random()*(h-.6),z+d/2+.023,.16+this.random()*.32,.045,.025,i%3? '#674735':'#ac7150');
    }
  }
  tower(x: number, z: number, w: number, h: number, spire = true) {
    this.block(x,z,w,w,h,3,stone);
    this.box(x,h,z,w+.18,.2,w+.18,brass);
    if(spire) { this.cone(x,h+.2,z,w*.75,1.8); this.cone(x,h+1.96,z,.1,.44,brass); }
    else {
      this.roof(x,h+.2,z,w+.25,w+.25,.8);
      if(this.detailed) for(const s of [-1,1]) this.box(x+s*w*.4,h+.15,z+w*.4,.2,.48,.2,stone);
    }
  }
  chimney(x: number, z: number, h: number, radius = .37) {
    this.cylinder(x,0,z,radius*1.55,radius*1.4,.5,soot);
    this.cylinder(x,.5,z,radius,radius*.67,h-.7);
    this.cylinder(x,h-.2,z,radius*.96,radius*.96,.2,stone);
    this.cylinder(x,h+.005,z,radius*.65,radius*.65,.025,soot);
    if(this.detailed) for(let y=1;y<h-.4;y+=.85) this.cylinder(x,y,z,radius*(1.04-y/h*.3),radius*(1.04-y/h*.3),.075,soot);
  }
  finish() {
    const g = new BufferGeometry();
    g.setAttribute('position',new Float32BufferAttribute(this.positions,3));
    g.setAttribute('color',new Float32BufferAttribute(this.colors,3));
    g.setAttribute('uv',new Float32BufferAttribute(this.uvs,2));
    g.computeVertexNormals(); g.computeBoundingBox(); g.computeBoundingSphere();
    return g;
  }
}

/** A metre-scaled Victorian landmark. Front is +Z; every variant fits a 7.2 × 5.5 plot. */
export function buildArchitecture(kind: Kind, seed: number, detailed: boolean): BufferGeometry {
  const g = new Architecture(detailed, seed);
  switch(kind) {
    case 'foundry': {
      for(const x of [-1.52,1.52]) { g.block(x,0,2.9,4.1,2.8,1); g.roof(x,2.8,0,3.02,4.3,1.25); }
      g.chimney(-2.65,-1.65,7.65,.36); g.chimney(2.4,-1.4,6.2,.3);
      g.box(0,.3,2.11,1.22,1.7,.18,soot); g.window(0,.45,2.22,1.08,1.75,brick);
      if(detailed) { g.box(0,2.1,2.32,4.8,.18,.32,iron); for(const x of [-2.2,0,2.2]) g.box(x,.2,2.32,.15,2,.15,iron); }
      break;
    }
    case 'hall': {
      g.block(0,-.3,5.5,3.7,3.8,2,stone); g.roof(0,3.8,-.3,5.7,3.9,1.35);
      g.tower(0,1.55,1.55,5.8,false);
      for(const x of [-2.05,2.05]) g.tower(x,1.25,.8,4.4,true);
      if(detailed) { for(const x of [-1.3,-.65,.65,1.3]) g.cylinder(x,0,2.25,.13,.13,2.4,stone,8); g.box(0,2.4,2.2,3.4,.22,.7,stone); }
      break;
    }
    case 'abbey': {
      g.block(0,-.2,2.7,4.5,3.7,2,stone); g.roof(0,3.7,-.2,2.92,4.7,2.2);
      for(const x of [-1.7,1.7]) g.tower(x,1.15,1.18,5.7,true);
      g.window(0,.5,2.08,1.1,2.55,stone);
      if(detailed) {
        for(const x of [-1.6,1.6]) for(const z of [-1.7,-.4,.8]) { g.box(x,0,z,.28,3.6,.38,stone); g.roof(x,3.6,z,.46,.55,.5); }
        g.primitive(new TorusGeometry(.47,.09,4,16),0,3.4,2.17,brass);
        g.cylinder(0,3.15,2.15,.34,.34,.03,amber,12);
      }
      break;
    }
    case 'brewery': {
      g.block(-1.2,0,3.3,4.2,3.4,2); g.roof(-1.2,3.4,0,3.52,4.4,1.3);
      for(const z of [-1.1,1.2]) { g.cylinder(1.75,0,z,.83,.83,3.5,brick); g.cone(1.75,3.5,z,1.05,2.55,slate); g.cylinder(1.75,5.75,z,.16,.16,.55,brass); }
      g.chimney(-2.4,-1.6,6.8,.29);
      if(detailed) for(const z of [-1.1,1.2]) { g.cylinder(1.75,2.8,z,.88,.88,.13,brass); g.window(1.75,1, z+.84,.48,1); }
      break;
    }
    case 'station': {
      g.block(0,1.05,5.7,2,2.8,1,stone); g.roof(0,2.8,1.05,5.95,2.2,1.2);
      // Broad vaulted train shed behind the ornamental passenger frontage.
      const segments=detailed?10:4;
      for(let i=0;i<segments;i++) {
        const a=i*Math.PI/segments,b=(i+1)*Math.PI/segments;
        const p=(angle:number,z:number):Point=>[Math.cos(angle)*2.65,1.9+Math.sin(angle)*2,z];
        g.quad(p(a,-2.4),p(a,.15),p(b,.15),p(b,-2.4),i%2?slate:'#739290');
        if(detailed) { const x=Math.cos(a)*2.65; g.box(x,1.9+Math.sin(a)*2,-1.12,.07,.08,2.65,brass); }
      }
      g.tower(2.3,1.1,.95,5.3,false);
      if(detailed) for(const x of [-2,-1,0,1]) { g.box(x,.15,2.4,.08,2,.08,iron); g.box(x,2.1,2.1,.9,.08,.6,slate); }
      break;
    }
    case 'textile': {
      g.block(0,0,5.8,4.2,4.65,3);
      for(const x of [-1.95,0,1.95]) g.roof(x,4.65,0,1.98,4.4,.85);
      g.chimney(-2.5,-1.6,8.25,.32);
      g.tower(2.3,1.2,.9,5.4,false);
      if(detailed) for(const x of [-2.35,-1.18,0,1.18,2.35]) g.box(x,.25,2.16,.13,4.45,.22,stone);
      break;
    }
    case 'wharf': {
      g.block(0,-.15,5.4,4,4.4,3); g.roof(0,4.4,-.15,5.65,4.25,1.85);
      g.box(0,.25,1.89,1.16,3.2,.12,soot);
      for(const y of [.35,1.5,2.65,3.8]) { g.box(0,y,2.04,1.5,.13,.52,stone); if(detailed) g.box(0,y+.15,2.0,.7,.8,.08,'#614c34'); }
      g.box(0,5.15,2.15,.16,.16,1.05,iron); g.box(0,3.55,2.57,.045,1.7,.045,brass);
      if(detailed) for(const x of [-2.5,2.5]) g.box(x,0,2.35,.32,1,.32,iron);
      break;
    }
    case 'pottery': {
      g.block(-1.8,.2,2.4,3.7,2.6,1); g.roof(-1.8,2.6,.2,2.6,3.9,1.2);
      // Bottle kilns: broad bellies, tapering necks and heavy crown collars.
      for(const [x,z,h,r] of [[.55,.7,5.9,1.05],[1.95,-1.2,5.05,.85]]) {
        g.cylinder(x,0,z,r,r*.94,2.4,brick);
        g.cylinder(x,2.4,z,r*.94,r*.33,h-3.1,brick);
        g.cylinder(x,h-.7,z,r*.33,r*.32,.7,soot);
        g.cylinder(x,h,z,r*.43,r*.43,.18,stone);
        if(detailed) for(const y of [.65,1.8,2.5]) g.cylinder(x,y,z,r*(y>2.4?.96:1.015),r*(y>2.4?.96:1.015),.09,iron);
        g.window(x,.2,z+r+.025,.55,1.2,soot);
      }
      break;
    }
    case 'manor': {
      g.block(0,-.35,3.6,3.8,3.8,2,stone); g.roof(0,3.8,-.35,3.85,4.05,1.7);
      g.tower(-2.2,1.05,1.3,4.5,true); g.tower(2.2,1.05,1.3,4.5,true);
      g.block(0,1.65,1.15,1.25,2.7,1,stone); g.roof(0,2.7,1.65,1.4,1.5,1);
      for(const x of [-1.2,1.2]) g.chimney(x,-1.1,5.9,.19);
      if(detailed) for(const x of [-.9,.9]) { g.box(x,4.3,.25,.72,.8,.8,stone); g.roof(x,5.1,.25,.9,1,.65); g.window(x,4.45,.67,.4,.55); }
      break;
    }
    case 'colliery': {
      g.block(-1.65,-.4,2.4,3.8,2.6,1); g.roof(-1.65,2.6,-.4,2.6,4,1.05); g.chimney(-2.4,-1.5,6.3,.3);
      const x=1.3;
      // Tapered iron headframe with diagonal bracing and winding wheel.
      for(const side of [-1,1]) for(const back of [-1,1]) g.box(x+side*.68,0,back*.85,.18,5.6,.18,iron,side*.09);
      for(const y of [1.6,3.1,4.6,5.6]) { g.box(x,y,0,1.9,.16,2.05,iron); if(detailed) for(const front of [-1,1]) for(const s of [-1,1]) g.box(x+s*.07,y-1.4,front*.92,.09,1.95,.09,iron,s*.69); }
      g.primitive(new TorusGeometry(.73,detailed?.10:.13,4,detailed?16:8),x,6.25,0,brass);
      if(detailed) for(let i=0;i<8;i++) g.box(x,6.25,0,.045,1.42,.06,iron,i*Math.PI/4);
      g.roof(x,6.95,0,2.25,2.3,.65);
      g.box(x,0,0,1.1,.18,2.6,soot);
      break;
    }
  }
  return g.finish();
}
