// node art/brass-world/masonry.mjs
import sharp from 'sharp';
import { fileURLToPath } from 'node:url';
let seed=1821;
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const side=1024;
for(const paving of [false,true]) {
  const pixels=Buffer.alloc(side*side);
  const h=paving?32:16;
  const rows=side/h;
  const cells=Array.from({length:Math.ceil(rows)},()=>Array.from({length:32},()=>rand()));
  const grit=Array.from({length:128*128},()=>rand()-.5);
  for(let y=0;y<side;y++)for(let x=0;x<side;x++){
    const roof=!paving && y>=512;
    const width=roof?32:64, height=roof?32:paving?32:16;
    const row=Math.floor(y/height);
    const col=x+width/2*(row%2);
    const patina=grit[((y>>3)*128+(x>>3))]*14+Math.sin(x*.098+y*.03)*5;
    const sx=(col+Math.sin(y*.4)*.68+width)%width;
    const sy=(y+Math.sin(x*.12)*.58+height)%height;
    const dx=Math.min(sx,width-sx),dy=Math.min(sy,height-sy);
    const edge=Math.min(dx,dy);
    const chip=rand()*1.7;
    let v=196+cells[row][Math.floor(col/width)%(side/width)]*52;
    if(paving) {
      const dist=Math.hypot(Math.max(0,7-dx),Math.max(0,7-dy));
      if(dist>5.5-chip*.35)v=112+23*rand();
      else if(dist>3)v+=sy<height/2?22:-38;
    } else if(roof){
      if(dx<1 || sy<3)v=105;
      else if(sy>29)v=255;
      else v-=35*(1-sy/height);
    } else if(edge<.55+chip*.43)v=135;
    else if(sy<2.5)v+=24;
    else if(sy>height-2)v-=22;
    pixels[y*side+x]=Math.max(0,Math.min(255,v+patina+(rand()-.5)*34));
  }
  await sharp(pixels,{raw:{width:side,height:side,channels:1}}).webp({quality:88}).toFile(fileURLToPath(new URL('../../public/brass-world/'+(paving?'setts':'bond')+'.webp',import.meta.url)));
}
