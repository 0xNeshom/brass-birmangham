// Reference coordinates become world X/Z. Route ends extend from the drawn
// borders to the edges of the modeled districts.
export const reference = {
  Warrington:[154,23,52,17], 'Stoke-on-Trent':[253,179,61,15], Leek:[294,152,26,11],
  Belper:[430,98,36,13], Derby:[423,210,30,17], Nottingham:[504,196,57,21],
  Stone:[257,227,31,12], Uttoxeter:[330,235,47,13], Stafford:[266,273,42,13],
  Burton:[389,264,36,12], Cannock:[313,313,46,12], Walsall:[300,345,34,13],
  Tamworth:[385,342,50,13], Coalbrookdale:[193,330,72,13], Shrewsbury:[66,309,57,22],
  Wolverhampton:[206,357,65,12], Dudley:[225,383,36,13], Birmingham:[326,383,64,14],
  Nuneaton:[452,386,49,11], Coventry:[411,417,42,13], Kidderminster:[237,442,70,14],
  Worcester:[241,497,44,16], Redditch:[325,476,47,12], Gloucester:[238,654,52,15],
  Oxford:[477,673,35,16],
} as const;
export type City = keyof typeof reference;
type Link = readonly [City | 'West yard' | 'South yard', City, string];
export const links: Link[] = [
  ['Warrington','Stoke-on-Trent','M158 38 Q158 55 185 97 L222 164'],
  ['Stoke-on-Trent','Leek','M254 165 Q259 148 269 149'],
  ['Leek','Belper','M313 141 L336 119 Q350 94 368 97 H395'],
  ['Belper','Derby','M427 110 Q423 151 424 195'],
  ['Derby','Nottingham','M436 195 L442 185 H452'],
  ['Stoke-on-Trent','Stone','M239 193 L243 216'],
  ['Stone','Uttoxeter','M275 219 Q282 210 295 213 V222'],
  ['Derby','Uttoxeter','M393 213 Q378 209 366 226'],
  ['Stone','Stafford','M247 240 L248 262'],
  ['Stone','Burton','M265 239 Q277 253 295 256 L340 260 L354 265'],
  ['Uttoxeter','Burton','M280 245 Q287 256 309 257 L340 260 L354 265'],
  ['Derby','Burton','M412 227 V256'],
  ['Stafford','Cannock','M290 285 Q299 291 301 301'],
  ['Burton','Cannock','M367 275 L360 290 Q352 290 348 302'],
  ['Burton','Tamworth','M398 277 Q406 299 406 330'],
  ['West yard','Cannock','M195 281 C214 280 231 295 253 295 L275 300'],
  ['Coalbrookdale','Cannock','M239 319 Q250 306 270 307'],
  ['Cannock','Walsall','M301 324 V333'],
  ['Shrewsbury','Coalbrookdale','M123 307 H134 L137 310 V319'],
  ['Coalbrookdale','Wolverhampton','M138 342 L140 356'],
  ['Coalbrookdale','Kidderminster','M129 341 C121 368 140 405 145 415 L166 431'],
  ['Wolverhampton','Dudley','M168 370 Q176 385 191 385'],
  ['Dudley','Kidderminster','M207 396 V430'],
  ['Dudley','Birmingham','M254 395 L262 400 L271 395'],
  ['Walsall','Birmingham','M301 357 L307 370'],
  ['Tamworth','Birmingham','M387 355 Q375 362 373 374'],
  ['Tamworth','Nuneaton','M431 351 Q439 357 440 373'],
  ['Birmingham','Nuneaton','M389 382 H404'],
  ['Nuneaton','Coventry','M454 395 L452 407'],
  ['Birmingham','Redditch','M324 395 V469'],
  ['Birmingham','Oxford','M349 398 Q350 434 382 468 C440 516 457 580 473 653'],
  ['Redditch','Oxford','M327 489 Q346 542 420 615 L464 659'],
  ['Redditch','Gloucester','M309 489 Q313 567 277 642'],
  ['Kidderminster','Worcester','M233 454 L236 487'],
  ['South yard','Kidderminster','M137 480 Q157 481 191 468 Q205 463 218 469 H234 V454'],
  ['Worcester','Gloucester','M239 516 Q233 568 243 635'],
];
export const waterway: Link = ['Burton','Walsall','M378 278 C365 294 378 322 355 322 Q342 320 328 335'];
export const homes = [
  ['terrace','terrace','cottage'],
  ['cottage','terrace','merchant'],
  ['terrace','cottage','terrace'],
] as const;

export type WorldLayout = Record<City, [number,number]>;
const layout: WorldLayout = {
  Warrington:[113,167], 'Stoke-on-Trent':[186,218], Leek:[265,181],
  Belper:[385,170], Derby:[395,232], Nottingham:[489,208],
  Stone:[214,265], Uttoxeter:[301,234], Stafford:[221,305],
  Burton:[366,288], Cannock:[281,335], Walsall:[295,379],
  Tamworth:[378,355], Coalbrookdale:[164,341], Shrewsbury:[78,325],
  Wolverhampton:[185,383], Dudley:[229,420], Birmingham:[327,425],
  Nuneaton:[491,386], Coventry:[439,427], Kidderminster:[204,473],
  Worcester:[256,529], Redditch:[351,481], Gloucester:[165,536],
  Oxford:[472,533],
};
export type CityProfile = {
  region:'north'|'east'|'black'|'west'|'south';
  landmark:'clock'|'mine'|'kiln'|'harbour'|'chapel'|'mill';
  scale:number;
};
const profile=(region:CityProfile['region'],landmark:CityProfile['landmark'],scale=1.42):CityProfile=>({region,landmark,scale});
export const profiles: Record<City,CityProfile> = {
  Warrington:profile('north','harbour'), 'Stoke-on-Trent':profile('north','kiln',1.55),
  Leek:profile('north','chapel'), Stone:profile('north','kiln'), Uttoxeter:profile('north','mill'),
  Belper:profile('east','mill'), Derby:profile('east','mill',1.62), Nottingham:profile('east','clock',1.6),
  Stafford:profile('black','chapel'), Burton:profile('black','mill'), Cannock:profile('black','mine'),
  Walsall:profile('black','mine'), Tamworth:profile('black','chapel'),
  Coalbrookdale:profile('west','mine'),Shrewsbury:profile('west','chapel'),Wolverhampton:profile('west','mine'),
  Dudley:profile('west','mine'),Kidderminster:profile('west','mill'),Worcester:profile('west','harbour'),
  Birmingham:profile('south','clock',1.64),Nuneaton:profile('south','kiln'), Coventry:profile('south','chapel'),
  Redditch:profile('south','mill'),Gloucester:profile('south','harbour'),Oxford:profile('south','chapel',1.55),
};
export function cityBounds(name:City) {
  const scale = profiles[name].scale;
  return {w:scale*(name==='Birmingham'?15:12),d:scale*(name==='Birmingham'?10:8)};
}
export const cities = Object.fromEntries((Object.keys(layout) as City[]).map(name=>{
  const {w,d}=cityBounds(name);
  return [name,[...layout[name],w*2,d*2]];
})) as Record<City,[number,number,number,number]>;
export const names = Object.keys(cities) as City[];
export const depots = [[145,280],[101,461]] as const;

type Point = [number,number];
const distance = (a: Point, b: Point) => Math.hypot(b[0]-a[0], b[1]-a[1]);
const mix = (a: Point, b: Point, t: number): Point => [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
// Sample the original absolute SVG commands in source coordinates, without DOM APIs.
export function samplePath(path: string): Point[] {
  const tokens = path.match(/[MLHVQC]|-?\d*\.?\d+/g) ?? [];
  const result: Point[] = [];
  let cursor: Point = [0, 0];
  let i = 0;
  const number = () => Number(tokens[i++]);
  while (i < tokens.length) {
    const command = tokens[i++];
    const start: Point = [...cursor];
    if (command === 'M') {
      cursor = [number(), number()];
      result.push(cursor);
      continue;
    }
    let control1: Point | undefined;
    let control2: Point | undefined;
    if (command === 'Q' || command === 'C') control1 = [number(), number()];
    if (command === 'C') control2 = [number(), number()];
    cursor = command === 'H' ? [number(), start[1]] : command === 'V' ? [start[0], number()] : [number(), number()];
    const length = control1 ? distance(start, control1) + distance(control1, control2 ?? cursor) + (control2 ? distance(control2, cursor) : 0) : distance(start, cursor);
    const count = Math.max(1, Math.ceil(length / 4));
    for (let step = 1; step <= count; step++) {
      const t = step / count;
      if (control1 && control2) {
        result.push(mix(mix(mix(start, control1, t), mix(control1, control2, t), t), mix(mix(control1, control2, t), mix(control2, cursor, t), t), t));
      } else if (control1) {
        result.push(mix(mix(start, control1, t), mix(control1, cursor, t), t));
      } else result.push(mix(start, cursor, t));
    }
  }
  return result;
}

