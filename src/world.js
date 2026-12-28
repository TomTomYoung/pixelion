// Pixelion — one unit is one block. Y points up, north is -Z.
'use strict';
const N = 144, H = 72, CHUNK = 16, SEA = 22;
const AIR=0, GRASS=1, SOIL=2, ROCK=3, LOG=4, LEAF=5, BLOOM=6, SAND=7,
  ORE=8, WOOD=9, BRICK=10, TILE=11, WHITE=12, PANE=13, LIGHT=14, GOLD=15,
  MOSS=16, DARK=17, CYAN=18, WATER=19, HERB=20, DAISY=21, POPPY=22, BELL=23;
const materials = [
  ['空気','#ffffff'], ['草地','#8cc94c'], ['土','#a76e49'], ['岩','#808492'],
  ['原木','#995234'], ['若葉','#56af54'], ['桜','#f893ad'], ['砂','#f8d796'],
  ['星晶石','#35d6ce'], ['木板','#db924f'], ['石レンガ','#9494a2'],
  ['赤瓦','#e35839'], ['白壁','#fff0cd'], ['窓ガラス','#9de3e5'],
  ['星灯り','#ffcb52'], ['金葉','#ffad2e'], ['苔岩','#638355'], ['古木材','#6a3937'],
  ['青瓦','#308d9a'], ['水','#27c4d4'], ['草','#649832'], ['白花','#fff8db'],
  ['朱花','#ff5332'], ['鈴花','#a680f2']
];
const recipes = [
  [LIGHT,1,[[ORE,1],[LOG,1]]], [WOOD,4,[[LOG,1]]], [BRICK,4,[[ROCK,3]]],
  [PANE,4,[[SAND,2]]], [WHITE,6,[[SAND,2],[ROCK,1]]],
  [TILE,4,[[SOIL,2],[ROCK,1]]], [DARK,4,[[LOG,1],[SOIL,1]]],
  [CYAN,8,[[ORE,1],[ROCK,2]]]
];
const solid = id => id>0 && id<WATER;
const opaque = id => solid(id) && id!==PANE;
const clamp = (x,a,b) => Math.max(a,Math.min(x,b));
const mix = (a,b,t) => a+(b-a)*t;
const sq = x => x*x;
const TAU = Math.PI*2;
function hash(x,z,y=0) {
  let h = Math.imul(x,374761393) ^ Math.imul(z,668265263) ^ Math.imul(y,1640531513);
  h = Math.imul(h ^ h>>>13,1274126177);
  return ((h ^ h>>>16)>>>0)/4294967296;
}
function noise(x,z) {
  const a=Math.floor(x), b=Math.floor(z);
  x-=a; z-=b;
  x=x*x*(3-2*x); z=z*z*(3-2*z);
  return mix(mix(hash(a,b),hash(a+1,b),x),mix(hash(a,b+1),hash(a+1,b+1),x),z);
}
const inside = (x,y,z) => x>=0 && x<N && z>=0 && z<N && y>=0 && y<H;
const index = (x,y,z) => (z*N+x)*H+y;
const blocks = new Uint8Array(N*N*H);
const get = (x,y,z) => inside(x,y,z) ? blocks[index(x,y,z)] : AIR;
function put(x,y,z,id) { if(inside(x,y,z)) blocks[index(x,y,z)]=id; }
function surface(x,z,withWater=false) {
  let y=H;
  while(y && !solid(get(x,y-1,z)) && !(withWater && get(x,y-1,z)===WATER)) --y;
  return y;
}
function box(x,y,z,w,h,d,id) {
  for(let i=x;i<x+w;i++) for(let k=z;k<z+d;k++) for(let j=y;j<y+h;j++) put(i,j,k,id);
}
const spawn = {x:64.5,y:26,z:88.5,yaw:0,pitch:-0.115};
const mill = {x:78,y:24,z:59};
const islands = [
  // centre, radii, elevation, foliage
  [65,75,32,30,23,LEAF], [39,26,15,13,37,BLOOM], [87,15,14,12,23,LEAF],
  [123,46,14,14,29,GOLD], [115,91,12,14,22,BLOOM], [90,125,17,11,27,GOLD],
  [30,119,13,13,22,LEAF], [12,79,9,13,29,GOLD], [18,51,6,7,21,LEAF],
  [64,29,5,5,34,LEAF], [110,19,4,5,36,BLOOM], [32,94,4,4,19,BLOOM],
  [109,68,5,5,34,LEAF], [60,120,7,7,32,BLOOM]
];
const pathX = z => z>71 ? 64+14*clamp((87-z)/19,0,1) : 76+2*clamp((71-z)/6,0,1);
const meadow = (x,z) => Math.hypot((x-64)/9,(z-88)/6);
const lake = (x,z) => Math.hypot((x-61)/12,(z-70)/8);
function terrain() {
  for(const [cx,cz,rx,rz,level] of islands) {
    const main=cx===65;
    for(let x=cx-rx-4;x<=cx+rx+4;x++) for(let z=cz-rz-4;z<=cz+rz+4;z++) {
      if (!inside(x,0,z)) continue;
      const r=Math.hypot((x-cx)/rx,(z-cz)/rz);
      const edge=r+(noise(x/5,z/5)-.5)*.24+(hash(x,z)-.5)*.055;
      if(edge>1) continue;
      const hill = noise(x/12,z/12)*4+noise(x/5,z/5)*1.6-2;
      let h=level+hill+(1-r)*2;
      let water=false, beach=false, trail=false;
      if(main) {
        h += 5*Math.exp(-sq((x-48)/10)-sq((z-57)/10));
        h = mix(h,26,clamp(1.8-meadow(x,z),0,1));
        const d=lake(x,z)+(noise(x/4,z/4)-.5)*.19;
        h=mix(h,20.4+Math.min(2.6,d*d*2),clamp((1.55-d)*3,0,1));
        h=mix(h,24,clamp((13-Math.hypot(x-78,z-59))/5,0,1));
        const road=Math.abs(x-pathX(z));
        if(z>=64 && z<91 && road<5) {
          const grade = z>=77 ? 23+clamp(Math.floor((z-76)/3),0,3) : z>=70 ? 23 : 24;
          h=mix(h,grade,clamp((5-road)*.45,0,1));
          trail = road<1.5+hash(x,z)*.75;
        }
        h=Math.round(h);
        water=h<SEA && d<1.16;
        beach=d<1.21 && h<=SEA+1 && !trail;
      } else h=Math.round(h);
      const bottom=Math.max(1,Math.min(h-3,Math.floor(level-3-(1-edge)*Math.min(17,rx*1.15)-noise(x/3,z/3)*4)));
      for(let y=bottom;y<h;y++) {
        let t=y>=h-3 ? SOIL : hash(x,y,z)>.97 ? ORE : ROCK;
        if(y===h-1) t=beach ? SAND : trail ? (hash(z,x)>.28 ? SAND : SOIL) : GRASS;
        if(y<h-2 && y===bottom && hash(x,z)>.68) t=MOSS;
        put(x,y,z,t);
      }
      if(water) for(let y=h;y<SEA;y++) put(x,y,z,WATER);
    }
  }
}
function tree(x,z,type,h=5) {
  const y=surface(x,z);
  if(!y || get(x,y,z)===WATER) return;
  box(x,y,z,1,h,1,LOG);
  const breadth=type===BLOOM?1.17:1;
  for (const [ox,oy,oz,size] of [[0,1,0,2.55],[-2,-.35,.4,2.1],[1.8,0,-1,2.25],[1,-.5,1.8,1.95],[-1,.1,-1.8,1.85]]) {
    const a=x+Math.round(ox), b=z+Math.round(oz);
    if(ox) put(x+Math.sign(ox),y+h-2,z+Math.trunc(oz*.6),LOG);
    for(let dx=-3;dx<=3;dx++) for(let dz=-3;dz<=3;dz++) for(let dy=-2;dy<=2;dy++) {
      if(Math.hypot(dx/breadth,dy*1.36,dz/breadth) < size+(hash(a+dx,b+dz,dy)-.45)*.95)
        put(a+dx,y+h+Math.round(oy)+dy,b+dz,type);
    }
  }
}
function pine(x,z) {
  const y=surface(x,z), h=6+Math.floor(hash(x,z)*4);
  box(x,y,z,1,h,1,LOG);
  for(let i=2;i<=h;i++){
    const r=Math.floor((h-i)*.3+(i%2)*.85);
    for(let a=-r;a<=r;a++) for(let b=-r;b<=r;b++)
      if(Math.abs(a)+Math.abs(b)<=r+1) put(x+a,y+i,z+b,LEAF);
  }
}
function forest() {
  for(const [x,z,rx,rz,,type] of islands.slice(1)){
    if(rx<7) {tree(x,z,type,4);continue;}
    for(let i=0;i<7;i++){
      const a=x+Math.round(Math.cos(i*2.4)*rx*.69),b=z+Math.round(Math.sin(i*2.4)*rz*.68);
      if(i%3===0) pine(a,b);
      else tree(a,b,i%3===2?type:LEAF,4+i%3);
    }
    const y=surface(x,z);
    box(x-1,y,z,3,1,1,ORE);
    box(x,y+1,z,1,2,1,ORE);
    if(type===BLOOM || x===123) {
      let end=z;
      while(surface(x,end)>0 && end<N) end++;
      for(let j=-1;j<=1;j++) {
        const h=surface(x+j,end-1);
        if(h>0) box(x+j,0,end,1,h,1,WATER);
      }
    }
  }
  for(const args of [
    [55,84,BLOOM,6],[52,71,BLOOM,5],[46,68,LEAF],[48,82,LEAF],[46,61,GOLD],
    [82,74,BLOOM,5],[75,85,LEAF,6],[86,68,LEAF],[59,56,LEAF],[64,59,GOLD,4],
    [85,56,LEAF],[80,49,BLOOM],[69,49,LEAF],[39,72,GOLD],[41,81,BLOOM],
    [61,97,GOLD],[47,93,LEAF],[72,97,BLOOM],[87,83,GOLD],[86,90,LEAF]
  ]) tree(...args);
  for(const pos of [[40,64],[44,56],[49,53],[52,55],[55,55],[60,49],[66,53],[91,72],[90,65],[85,79],[70,101],[49,88],[52,95],[37,78]]) pine(...pos);
}
function windmill() {
  const {x,y,z}=mill;
  // Enter through the open arch on the south side.
  box(x-3,y-1,z-3,7,1,7,WOOD);
  for(let j=0;j<10;j++){
    const r=j<5 ? 3 : 2;
    for(let i=-r;i<=r;i++) for(let k=-r;k<=r;k++){
      if(Math.max(Math.abs(i),Math.abs(k))!==r) continue;
      if(k===3 && j<3 && Math.abs(i)<=(j===2?0:1)) continue;
      let t=j<2 ? BRICK : WHITE;
      if(j===4 || j===9 || Math.min(Math.abs(i),Math.abs(k))===r) t=DARK;
      else if([2,3,6,7].includes(j) && (k!==3 || j>4) && (i===0 || k===0)) t=PANE;
      put(x+i,y+j,z+k,t);
    }
  }
  for(let j=0;j<4;j++){
    const r=3-j;
    for(let i=-r;i<=r;i++) for(let k=-r;k<=r;k++)
      if(Math.max(Math.abs(i),Math.abs(k))===r) put(x+i,y+10+j,z+k,TILE);
  }
  box(x-4,y+4,z-4,9,1,9,TILE);
  box(x-2,y+4,z-2,5,1,5,WOOD);
  box(x,y+8,z+3,1,1,2,DARK);
  box(x,y+14,z,1,3,1,DARK);
  box(x+1,y+15,z,3,1,1,TILE);
  box(x+1,y+16,z,2,1,1,TILE);
  box(x-2,y,z-2,1,1,5,WOOD);
  box(x+1,y,z-2,2,1,1,BRICK);
  put(x-2,y+1,z-2,ORE);
  for(const dx of [-2,2]) put(x+dx,y+1,z+4,BLOOM);
}
function cavern() {
  // A tunnel open on two sides beneath the western ridge.
  for(let z=48;z<=78;z++) {
    const x=Math.round(46+2*Math.cos(z*.27)), y=22+Math.floor(Math.abs(z-60)/5);
    for(let i=-2;i<=2;i++){
      const hi= z>72 || z<51 ? 35 : y+4-(Math.abs(i)===2?1:0);
      if(get(x+i,y-2,z)) {
        box(x+i,y,z,1,hi-y,1,AIR);
        put(x+i,y-1,z,hash(x+i,z)>.7?MOSS:ROCK);
        if(hash(x+i,z)>.9) put(x+i,y-1,z,ORE);
      }
    }
  }
  for(const [x,z] of [[61,83],[68,81],[70,67],[59,93],[83,68],[48,77],[67,94],[57,61],[87,76],[51,89]]) {
    const y=surface(x,z);
    if(!y || y>=30) continue;
    put(x,y,z,ORE);
    put(x,y-1,z,ROCK);
    put(x-1,surface(x-1,z),z,MOSS);
    put(x,surface(x,z-1),z-1,ROCK);
    if(hash(x,z)>.45) put(x,y+1,z,ORE);
  }
}
function flowers() {
  for(let z=0;z<N;z++) for(let x=0;x<N;x++){
    const y=surface(x,z);
    if(get(x,y-1,z)!==GRASS || get(x,y,z)!==AIR) continue;
    const n=hash(x,z,79);
    if(n<.46) put(x,y,z,n<.25?HERB:n<.33?DAISY:n<.39?POPPY:BELL);
  }
}
function generate() {
  blocks.fill(0);
  terrain(); cavern(); forest(); windmill(); flowers();
  box(63,25,88,3,1,2,GRASS);
  box(64,26,88,1,3,1,AIR);
}
if(typeof module!=='undefined') module.exports={generate,get,put,surface,inside,spawn,materials,blocks,recipes,N,H};
