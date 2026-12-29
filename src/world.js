// Pixelion — one unit is one block. Y points up, north is -Z.
'use strict';
const N = 144, H = 72, CHUNK = 16, SEA = 22;
const AIR=0, GRASS=1, SOIL=2, ROCK=3, LOG=4, LEAF=5, BLOOM=6, SAND=7,
  ORE=8, WOOD=9, BRICK=10, TILE=11, WHITE=12, PANE=13, LIGHT=14, GOLD=15,
  MOSS=16, DARK=17, CYAN=18, WATER=19, HERB=20, DAISY=21, POPPY=22, BELL=23;
// Keep the original water and flower IDs intact for saves and terrain.
const IRON_ORE=24, COPPER_ORE=25, AZURE=26, IRON=27, COPPER=28, MARBLE=29,
  STAINED=30, SAKURA=31, BOOKS=32, CHEST=33, CLOCK=34, SPRING=35, DASH=36,
  GATE=37, BLUE_LAMP=38, LANTERN=39, ROAD=40, FIREPLACE=41;
const PARQUET=42, CLAY=43, CELADON=44, LATTICE=45, STARRY=46, BLOSSOM_LAMP=47;
const PICK=48, AXE=49, SPADE=50, HAMMER=51, SCOPE=52, COMPASS=53;
const FENCE=54, BOARD=55, WINDOW=56, BARS=57, SLIDER=58, OAK_WINDOW=59, STEEL_WINDOW=60,
  OAK_RAIL=61, STEEL_RAIL=62, OAK_PIN=63, STEEL_PIN=64, SWITCH=65;
// Existing item IDs are part of the save format.
const REEL=66,GEARS=67,COIL=68,LENS=69,GOLD_PAPER=70,GLOWSTONE=71,
  MOSS_ROAD=72,FLOWER_BOX=73,PAPER_LAMP=74,STAR_LAMP=75,SUSHI_BELL=76,CHILLER=77;
const materials = [
  ['空気','#ffffff'], ['草地','#8cc94c'], ['土','#a76e49'], ['岩','#808492'],
  ['原木','#995234'], ['若葉','#56af54'], ['桜','#f893ad'], ['砂','#f8d796'],
  ['星晶石','#35d6ce'], ['木板','#db924f'], ['石レンガ','#9494a2'],
  ['赤瓦','#e35839'], ['白壁','#fff0cd'], ['窓ガラス','#9de3e5'],
  ['星灯り','#ffcb52'], ['金葉','#ffad2e'], ['苔岩','#638355'], ['古木材','#6a3937'],
  ['青瓦','#308d9a'], ['水','#27c4d4'], ['草','#649832'], ['白花','#fff8db'],
  ['朱花','#ff5332'], ['鈴花','#a680f2'],
  ['鉄鉱石','#766c77'], ['銅鉱石','#7b6260'], ['藍晶石','#3a507c'],
  ['鉄板','#94a9b4'], ['銅板','#c87343'], ['大理石','#e6e4e5'],
  ['ステンドグラス','#258ea9'], ['桜の板','#da8d83'], ['本棚','#804837'],
  ['収納箱','#b46d35'], ['空時計','#225574'], ['跳躍台','#39626a'],
  ['加速床','#34516c'], ['帰還石','#484779'], ['青灯り','#2183ae'],
  ['角ランタン','#f09230'], ['石畳','#898897'], ['暖炉','#764c49'],
  ['寄せ木','#c47842'], ['焼きレンガ','#bc5241'], ['青磁タイル','#52b7a6'],
  ['格子ガラス','#6b999a'], ['星空タイル','#334589'], ['桜灯り','#ed89ae'],
  ['鉄つるはし','#91b6ce'], ['木こり斧','#df6948'], ['シャベル','#86b5c7'],
  ['橋かけ槌','#cd7840'], ['遠めがね','#20becc'], ['島のコンパス','#f5b645'],
  ['木柵','#cc7837'], ['羽目板','#bb653d'], ['格子窓','#64dfe2'],
  ['鉄格子','#667e97'], ['伸縮門','#287d81'], ['木枠の格子窓','#b67139'],
  ['鉄枠の格子窓','#99bacd'], ['木の線','#bd773c'], ['鉄の線','#7094ab'],
  ['木の留め具','#df913c'], ['鉄の留め具','#a1bfd2'], ['面スイッチ','#f27538'],
  ['銅線リール','#c47146'], ['歯車ユニット','#53677a'], ['ばねユニット','#667a8d'],
  ['レンズガラス','#65c9e6'], ['金葉紙','#f2cb77'], ['蓄光石','#45c4ab'],
  ['苔の石畳','#687e53'], ['桜の花壇','#af654c'], ['金葉の行灯','#ffc054'],
  ['星見灯','#51589b'], ['寿司の呼び鈴','#ffac34'], ['豆腐冷却器','#4dc5da']
];
const recipes = [
  [LIGHT,1,[[ORE,1],[LOG,1]]], [WOOD,4,[[LOG,1]]], [BRICK,4,[[ROCK,3]]],
  [PANE,4,[[SAND,2]]], [WHITE,6,[[SAND,2],[ROCK,1]]],
  [TILE,4,[[SOIL,2],[ROCK,1]]], [DARK,4,[[LOG,1],[SOIL,1]]],
  [CYAN,8,[[ORE,1],[ROCK,2]]],
  [IRON,4,[[IRON_ORE,2],[ROCK,1]]], [COPPER,4,[[COPPER_ORE,2],[ROCK,1]]],
  [MARBLE,6,[[WHITE,2],[ROCK,2]]], [STAINED,4,[[PANE,2],[AZURE,1]]],
  [SAKURA,6,[[WOOD,2],[BLOOM,1]]], [BOOKS,2,[[WOOD,3],[LEAF,2]]],
  [CHEST,1,[[WOOD,4]]], [CLOCK,1,[[WOOD,2],[ORE,1]]],
  [SPRING,2,[[IRON,1],[LEAF,2]]], [DASH,3,[[COPPER,1],[ORE,1]]],
  [GATE,1,[[AZURE,1],[BRICK,2]]], [BLUE_LAMP,3,[[PANE,2],[AZURE,1]]],
  [LANTERN,3,[[COPPER,1],[PANE,1]]], [ROAD,8,[[ROCK,2],[SAND,1]]],
  [FIREPLACE,1,[[BRICK,4],[LOG,1]]],
  [PARQUET,8,[[WOOD,3],[DARK,1]]], [CLAY,6,[[SOIL,3],[SAND,1]]],
  [CELADON,6,[[WHITE,2],[CYAN,1]]], [LATTICE,4,[[PANE,2],[DARK,1]]],
  [STARRY,6,[[AZURE,1],[TILE,2]]], [BLOSSOM_LAMP,3,[[BLOOM,2],[PANE,1],[ORE,1]]],
  [HAMMER,1,[[WOOD,2],[BRICK,2]]], [SCOPE,1,[[PANE,2],[WOOD,2]]],
  [SPADE,1,[[ROCK,1],[WOOD,2]]], [AXE,1,[[ROCK,2],[WOOD,1]]],
  [PICK,1,[[IRON,1],[WOOD,2]]], [COMPASS,1,[[COPPER,1],[ORE,1]]],
  [FENCE,4,[[WOOD,2]]], [SLIDER,1,[[WOOD,3],[BRICK,1]]],
  [BOARD,4,[[WOOD,1]]], [WINDOW,3,[[PANE,1]]], [BARS,4,[[IRON,1]]],
  [OAK_RAIL,8,[[WOOD,1]]], [STEEL_RAIL,8,[[IRON,1]]],
  [OAK_PIN,8,[[OAK_RAIL,1]]], [STEEL_PIN,8,[[STEEL_RAIL,1]]],
  [OAK_WINDOW,1,[[WINDOW,1],[OAK_RAIL,4]]], [STEEL_WINDOW,1,[[WINDOW,1],[STEEL_RAIL,4]]],
  [SWITCH,2,[[WOOD,1],[PANE,1]]],
  [REEL,3,[[COPPER,1],[OAK_RAIL,2]]],
  [GEARS,2,[[COPPER,1],[OAK_PIN,2]]],
  [COIL,2,[[STEEL_RAIL,2],[WOOD,1]]],
  [LENS,2,[[PANE,2],[SAND,1]]],
  [GOLD_PAPER,4,[[GOLD,1],[LEAF,1]]],
  [GLOWSTONE,2,[[MOSS,1],[ORE,1],[PANE,1]]],
  [MOSS_ROAD,4,[[MOSS,1],[ROAD,2]]],
  [FLOWER_BOX,2,[[GRASS,1],[BLOOM,1],[BOARD,2]]],
  [PAPER_LAMP,2,[[GOLD_PAPER,2],[OAK_RAIL,4],[LIGHT,1]]],
  [STAR_LAMP,1,[[GLOWSTONE,1],[LENS,1],[REEL,1]]],
  [SUSHI_BELL,1,[[GEARS,1],[COIL,1],[WOOD,1]]],
  [CHILLER,1,[[GLOWSTONE,1],[REEL,1],[SWITCH,1]]]
];
const solid = id => (id>0 && id<WATER) || (id>=IRON_ORE && id<=BLOSSOM_LAMP) || (id>=REEL && id<=STAR_LAMP);
const isTool = id => (id>=PICK && id<=COMPASS)||id===SUSHI_BELL||id===CHILLER;
const isPart = id => id>=FENCE && id<=SWITCH;
const collectible = id => solid(id)||isTool(id)||isPart(id);
const grassOrFlower = id => id>=HERB && id<=BELL;
const opaque = id => solid(id) && id!==PANE && id!==STAINED && id!==LATTICE && id!==LENS;
const lightSource = id => id===LIGHT||id===BLUE_LAMP||id===LANTERN||id===FIREPLACE||id===BLOSSOM_LAMP||id===GLOWSTONE||id===PAPER_LAMP||id===STAR_LAMP;
const usable = id => id===CHEST||id===CLOCK||id===GATE;
const itemGroups=[
  ['天然素材',[GRASS,SOIL,ROCK,LOG,LEAF,BLOOM,SAND,ORE,GOLD,MOSS,IRON_ORE,COPPER_ORE,AZURE]],
  ['建材',[WOOD,BRICK,TILE,WHITE,PANE,DARK,CYAN,IRON,COPPER,MARBLE,STAINED,SAKURA,ROAD,PARQUET,CLAY,CELADON,LATTICE,STARRY,MOSS_ROAD,FLOWER_BOX]],
  ['加工品',[REEL,GEARS,COIL,LENS,GOLD_PAPER,GLOWSTONE]],
  ['道具',[HAMMER,SCOPE,SPADE,AXE,PICK,COMPASS,SUSHI_BELL,CHILLER]],
  ['部品',[FENCE,SLIDER,BOARD,WINDOW,BARS,OAK_RAIL,STEEL_RAIL,OAK_PIN,STEEL_PIN,OAK_WINDOW,STEEL_WINDOW,SWITCH]],
  ['家具・仕掛け',[LIGHT,BOOKS,CHEST,CLOCK,SPRING,DASH,GATE,BLUE_LAMP,LANTERN,FIREPLACE,BLOSSOM_LAMP,PAPER_LAMP,STAR_LAMP]]
];
const itemIds=materials.map((m,id)=>id).filter(collectible);
const itemHelp={
  [REEL]:'星見灯と豆腐冷却器の配線に使う', [GEARS]:'寿司の呼び鈴の歯車',
  [COIL]:'寿司の呼び鈴のばね', [LENS]:'星見灯のレンズ。窓にも使える',
  [GOLD_PAPER]:'行灯の金色の紙。壁にも使える', [GLOWSTONE]:'緑色に光る。星見灯や豆腐冷却器の材料',
  [MOSS_ROAD]:'石の間に苔がのぞく道', [FLOWER_BOX]:'桜を植えた木の花壇',
  [PAPER_LAMP]:'木枠と金葉紙の暖かな照明', [STAR_LAMP]:'周囲を青紫に照らす星形の照明',
  [SUSHI_BELL]:'12マス以内の寿司を10秒間呼び寄せる',
  [CHILLER]:'6マス以内の豆腐を12秒間冷やし、点火を止める',
  [FENCE]:'人を止め、水と銃弾を通す木の柵',
  [SLIDER]:'面全体を狙って開閉できる門',
  [BOARD]:'境界に張る薄い木の板', [WINDOW]:'格子ガラスより薄い窓の面',
  [BARS]:'人を止め、水と銃弾を通す鉄の柵',
  [OAK_WINDOW]:'四辺に木の線を持つ窓', [STEEL_WINDOW]:'四辺に鉄の線を持つ窓',
  [OAK_RAIL]:'最も近い辺に木の線を付ける', [STEEL_RAIL]:'最も近い辺に鉄の線を付ける',
  [OAK_PIN]:'最も近い頂点に木の留め具を付ける', [STEEL_PIN]:'最も近い頂点に鉄の留め具を付ける',
  [SWITCH]:'面に付けて人の通過を切り替える',
  [PARQUET]:'木目を交互に組み合わせた床材', [CLAY]:'白い目地の赤いレンガ',
  [CELADON]:'淡い青緑のタイル', [LATTICE]:'木の格子越しに外が見える窓',
  [STARRY]:'金の星をあしらった紺色のタイル', [BLOSSOM_LAMP]:'周囲を桜色に照らす',
  [HAMMER]:'足場の端から前に木板を最大5枚敷く',
  [SCOPE]:'遠くの景色を3倍に拡大。もう一度で解除',
  [SPADE]:'草地・土・砂を横に最大3マス掘る',
  [AXE]:'狙った原木から上へ最大5本切る',
  [PICK]:'岩や鉱石を奥に最大3マス掘る',
  [COMPASS]:'出発地点・西の洞窟・風車へ案内',
  [IRON_ORE]:'洞窟や地下の銀色の鉱脈。鉄板の材料',
  [COPPER_ORE]:'洞窟や地下の橙色の鉱脈。銅板の材料',
  [AZURE]:'青い鉱脈。帰還石・青灯り・ステンドグラスの材料',
  [IRON]:'跳躍台の材料', [COPPER]:'加速床・角ランタンの材料',
  [CHEST]:'アイテムを箱ごとに保管',
  [CLOCK]:'使うたびに朝・昼・夕・夜を切り替える',
  [GATE]:'使うと持ち物を保って出発地点へ戻る',
  [SPRING]:'上に乗ると約5段分跳ねる。C で停止',
  [DASH]:'踏むと2秒間、地上での移動速度が1.65倍',
  [LIGHT]:'3個設置すると飛行を習得', [BLUE_LAMP]:'周囲を青く照らす',
  [LANTERN]:'周囲を金色に照らす', [FIREPLACE]:'周囲を赤く照らす',
  [STAINED]:'色ガラスの飾り窓', [BOOKS]:'色とりどりの背表紙が並ぶ本棚',
  [SAKURA]:'桜を練り込んだ桃色の板', [ROAD]:'敷き詰めて道を作る', [MARBLE]:'灰色の石目が入った白い石材'
};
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
// Replace only existing rock, preserving the old surface, caves and save indices.
function oreVeins(){
  for(let z=0;z<N;z++)for(let x=0;x<N;x++)for(let y=1;y<42;y++){
    if(get(x,y,z)!==ROCK)continue;
    const n=hash(x>>1,z>>1,(y>>1)+461);
    if(n<.15)put(x,y,z,n<.065?IRON_ORE:n<.118?COPPER_ORE:AZURE);
  }
  // Exposed seams on the floor of the western tunnel.
  for(const [z,id] of [[73,IRON_ORE],[69,COPPER_ORE],[65,AZURE]]){
    const x=Math.round(46+2*Math.cos(z*.27)),y=21+Math.floor(Math.abs(z-60)/5);
    for(let i=-1;i<=1;i++)for(let j=0;j<2;j++){
      const t=get(x+i,y-j,z);
      if(t===ROCK||t===MOSS||t===SOIL||t>=IRON_ORE)put(x+i,y-j,z,id);
    }
  }
}
function generate() {
  blocks.fill(0);
  terrain(); cavern(); forest(); windmill(); flowers(); oreVeins();
  box(63,25,88,3,1,2,GRASS);
  box(64,26,88,1,3,1,AIR);
}
if(typeof module!=='undefined') module.exports={generate,get,put,surface,inside,spawn,materials,blocks,recipes,itemGroups,itemIds,itemHelp,N,H};
