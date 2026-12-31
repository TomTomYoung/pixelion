'use strict';
// Wild plants are anchored to natural ground. Only harvested or browsed
// patches need saving. No terrain edits are made by growth or by animals.
const regrowth=new Map(),grazeDrops=new Map();
let natureStep=0,fieldCache=null;
const naturalStation=id=>id===CATCHER||id===APIARY;
function patchAt(x,y,z){
  if(y<-1||y>=BAND||!inside(x,y,z)||planet?.zone(x))return '';
  const id=get(x,y,z),k=index(x,y,z);
  if(changes.has(k)||burning.has(k))return '';
  if(isTrunk(id))return 'trunk';
  if(naturalCrown(id))return 'crown';
  if(![GRASS,MOSS,SAND,COBBLES,SOIL].includes(id)||crops.has(k))return '';
  const above=get(x,y+1,z);
  if(above&&!grassOrFlower(above)||details.panels.has(gridKey(1,[x,y+1,z])))return '';
  const v=weatherHash(x,z,499);
  if(v<.74&&foodSteps.some(([i,j])=>[y-1,y,y+1].some(h=>get(x+i,h,z+j)===WATER)))return 'reed';
  if(id===SAND||id===COBBLES||v>.29)return '';
  const zone=regions[islandAt(x,z)],q=weatherHash(Math.floor(x/4),Math.floor(z/4),98)*.58+weatherHash(x,z,85)*.42;
  if(zone==='marsh'&&q<.53)return 'reed';
  if(q<.28)return 'indigo';
  if(q<.47)return 'berry';
  if(q<.67)return 'grass';
  return 'moon';
}
function wildProduce(kind,s){
  switch(kind){
    case 'reed':return !s.light&&s.season!==3&&!s.rain?GLOW_DUST:REED;
    case 'indigo':return s.season===3?LITTER:INDIGO;
    case 'berry':return [POLLEN,BERRY,BERRY,LITTER][s.season];
    case 'moon':return !s.light?EVENING:0;
    case 'grass':return s.season===3?LITTER:s.rain||s.kind==='mist'?MUSHROOM:0;
    case 'trunk':return TREE_SAP;
    case 'crown':return s.season===2?LITTER:0;
    default:return 0;
  }
}
// Cache only the nearby ground positions, not time-dependent harvests.
function nearbyFlora(x,z){
  const a=Math.floor(x/6)*6,b=Math.floor(z/6)*6,tag=[a,b,hullRevision,details.rev].join('/');
  if(fieldCache?.tag===tag)return fieldCache.patches;
  const patches=[];
  if(!planet?.zone(x))for(let u=a-13;u<=a+18;u++)for(let v=b-13;v<=b+18;v++){
    if(!inside(u,0,v))continue;
    let y=surface(u,v)-1;
    while(y>0&&naturalCrown(get(u,y,v)))y--;
    const kind=patchAt(u,y,v);
    if(kind&&kind!=='trunk'&&kind!=='crown')patches.push({x:u,y,z:v,kind,key:index(u,y,v)});
  }
  fieldCache={tag,patches};return patches;
}
function improvement(h,id=belt[chosen]){
  if(!h||h.panel||cropUnderAim(h)||isBurning(h)||!free&&!inventory[id])return null;
  const t=get(h.x,h.y,h.z);
  if(t===FISH_BOARD){
    const kind=catchKinds[id],out=schoolFish.includes(kind)?FISH:['clam','oyster'].includes(kind)?SHELL:0;
    if(out)return {id,out,label:materials[id][0]+'を下処理'};
  }
  if((id===HUMUS||id===FISH_MANURE)&&t===SOIL)return {to:SOIL_RICH,id,label:'土を培養土に改良'};
  if(id===VARNISH&&isPlank(t))return {to:SEAL_BOARD,id,label:'木板を防水板に改修'};
  if(id===GLOW_DUST&&t===LANTERN)return {to:FIREFLY_LAMP,id,label:'角ランタンを蛍の吊り灯に改修'};
  return null;
}
function foraging(h){
  if(!h||h.panel)return null;
  const {x,y,z}=h,k=heatKey(h),id=get(x,y,z),upgrade=improvement(h);
  if(upgrade)return upgrade;
  if(id===FISH_BOARD)return {label:'魚・イカかアサリ・カキを持って下処理'};
  if(naturalStation(id))return {label:id===APIARY?'養蜂箱を調べる':'集水鉢を調べる',station:true};
  if(grazeDrops.has(k))return {label:'ふんを拾う',drop:true,id:DROPPINGS};
  const kind=patchAt(x,y,z);
  if(!kind)return null;
  if(regrowth.has(k))return {label:'再生まで '+Math.ceil(regrowth.get(k))+'秒'};
  const sky=climateAt(x,y+1,z);
  if(kind==='grass'&&sky.rain&&sky.season!==3&&!exposed(h))return null;
  const out=wildProduce(kind,sky);
  if(!out)return kind==='moon'?{label:'月見草 ・ 夜に開花'}:null;
  return {id:out,label:materials[out][0]+'を採る'};
}
function gatherNature(h){
  const a=foraging(h);if(!a)return '';
  const k=heatKey(h);
  if(a.out){
    if(!free){inventory[a.id]--;inventory[a.out]++;}
    return materials[a.id][0]+' → '+materials[a.out][0]+(free?'':' ＋1');
  }
  if(a.to){
    if(!free)inventory[a.id]--;
    setBlock(h.x,h.y,h.z,a.to);
    if(typeof invalidate==='function')invalidate(h.x,h.z);
    return a.label+'しました';
  }
  if(a.station){
    const d=devices.get(k);
    if(!d?.binCount)return stationHint(d);
    const n=d.binCount,id=d.binId;
    if(!free)inventory[id]+=n;
    d.binCount=0;d.binId=0;
    return materials[id][0]+(free?'を空にしました':' ＋'+n);
  }
  if(!a.id)return a.label;
  if(a.drop)grazeDrops.delete(k);else regrowth.set(k,a.id===TREE_SAP?110:75);
  if(!free)inventory[a.id]++;
  return materials[a.id][0]+(free?'を採集しました':' ＋1');
}
const beeFlowers=new Set([BERRY,COTTON,COFFEE,SOY,CACAO,PEPPER,POTATO]);
function beeTarget(d){
  const {x,y,z}=d;
  const nearby=(u,v,w)=>Math.hypot(x-u,y-v,z-w)<=5;
  const reachable=(u,v,w)=>clearSight([x+.5,y+1.3,z+.5],[u+.5,v+1.3,w+.5]);
  let repeat;
  for(const c of crops.values())if(beeFlowers.has(c.id)&&c.age>=plant[c.id].seconds*.25&&
    c.age<plant[c.id].seconds&&nearby(c.x,c.y+1,c.z)&&exposed(c)&&reachable(c.x,c.y,c.z)){
    if(!c.pollinated)return c;
    repeat=c;
  }
  if(repeat)return repeat;
  // A full day or a distant player must not create a second crop.
  const season=dateSeason(calendar.date);
  if(season===3)return;
  for(let u=x-5;u<=x+5;u++)for(let w=z-5;w<=z+5;w++){
    if(!inside(u,y,w))continue;
    const v=surface(u,w)-1;
    if(!nearby(u,v+1,w)||regrowth.has(index(u,v,w)))continue;
    const kind=patchAt(u,v,w);
    if(((kind==='berry'&&season===0)||kind==='indigo'||[DAISY,POPPY,BELL].includes(get(u,v+1,w)))&&
       reachable(u,v,w))return {x:u,y:v,z:w};
  }
}
function skyYield(s){
  if(s.rain)return RAIN_JAR;
  if(s.snow)return FRESH_SNOW;
  if(s.hour>=5&&s.hour<9&&(s.kind==='clear'||s.kind==='mist'))return DEW;
  return 0;
}
function stationHint(d){
  if(!d)return '';
  if(d.binCount)return materials[d.binId][0]+' ×'+d.binCount+'　R で回収';
  if(!exposed(d))return '屋根や水を遮る面の下です';
  if(d.id===APIARY&&climateAt(d.x,d.y+1,d.z).temp<5)return '蜂が休んでいます　気温5℃以上で活動';
  if(d.id===CATCHER)return skyYield(climateAt(d.x,d.y+1,d.z))?'集水中　'+Math.floor((d.bioTime||0)/12*100)+'%':'雨・雪か、晴れと霧の朝5〜9時に集水';
  return d.visiting?'訪花中　'+Math.floor((d.bioTime||0)/20*100)+'%':'晴れ・曇りの昼に、5マス以内の花や育ちかけの作物が必要';
}
function collectWeather(d,s,dt){
  const id=skyYield(s);
  if(!id||d.binCount&&d.binId!==id||d.binCount>=8)return;
  if(d.filling!==id){d.bioTime=0;d.filling=id;}
  d.bioTime=(d.bioTime||0)+dt*(s.kind==='storm'?2:1);
  while(d.bioTime>=12&&(d.binCount||0)<8){d.binId=id;d.binCount=(d.binCount||0)+1;d.bioTime-=12;}
  if(d.binCount>=8)d.bioTime=0;
}
function visitFlowers(d,s,dt){
  d.visiting=null;
  if(!s.light||s.body||s.temp<5||!['cloud','clear'].includes(s.kind))return;
  const c=beeTarget(d);if(!c)return;
  d.visiting=[c.x,c.y,c.z];
  if(plant[c.id])c.pollinated=true;
  if(d.binCount>=4)return;
  d.bioTime=(d.bioTime||0)+dt;
  while(d.bioTime>=20&&(d.binCount||0)<4){
    d.bioTime-=20;
    if(!d.binCount){d.binId=d.lastHoney?POLLEN:HIVE;d.lastHoney=!d.lastHoney;}
    d.binCount=(d.binCount||0)+1;
  }
  if(d.binCount>=4)d.bioTime=0;
}
function tickNature(dt){
  natureStep+=dt;
  if(natureStep<1-1e-8)return;
  const elapsed=Math.floor(natureStep+1e-8);natureStep-=elapsed;
  for(const m of [regrowth,grazeDrops])for(const [k,v] of m)if(v<=elapsed)m.delete(k);else m.set(k,v-elapsed);
  for(const d of devices.values())if(naturalStation(d.id)){
    d.visiting=null;
    if(!exposed(d)||d.y+1>=SPACE_Y)continue;
    const s=climateAt(d.x,d.y+1,d.z);
    if(d.id===CATCHER)collectWeather(d,s,elapsed);
    else visitFlowers(d,s,elapsed);
  }
  tickWaters(elapsed);tickFishery(elapsed);wildlifeCycle(elapsed);
}
function saveNature(){
  const boxes=[];
  for(const d of devices.values())if(naturalStation(d.id))
    boxes.push([d.key,d.binId,d.binCount,d.bioTime,d.filling,d.lastHoney]);
  return {fishery:saveFishery(),stocks:[...waterStocks.values()],fishDelay,patches:[...regrowth],manure:[...grazeDrops],boxes,step:natureStep};
}
function loadNature(data){
  loadWaters(data?.stocks);loadFishery(data?.fishery);fishDelay=Number.isFinite(data?.fishDelay)?clamp(data.fishDelay,0,4):0;
  fieldCache=null;natureStep=Number.isFinite(data?.step)?clamp(data.step,0,.999999):0;
  for(const [m,rows,max] of [[regrowth,data?.patches,110],[grazeDrops,data?.manure,120]]){
    m.clear();
    if(Array.isArray(rows))for(const row of rows)if(Array.isArray(row)&&validKey(row[0])&&Number.isFinite(row[1])&&row[1]>0)m.set(row[0],Math.min(max,row[1]));
  }
  if(Array.isArray(data?.boxes))for(const row of data.boxes){
    if(!Array.isArray(row))continue;
    const [k,id,n,t,fill,last]=row,d=devices.get(k);
    if(!d||!naturalStation(d.id))continue;
    const bee=d.id===APIARY,ok=bee?[POLLEN,HIVE]:[RAIN_JAR,DEW,FRESH_SNOW];
    if(ok.includes(id)&&Number.isSafeInteger(n)&&n>0){d.binId=id;d.binCount=Math.min(n,bee?4:8);}
    d.bioTime=Number.isFinite(t)?clamp(t,0,bee?19.999:11.999):0;
    if(!bee&&ok.includes(fill))d.filling=fill;
    d.lastHoney=last===true;
  }
}
// Beyond the islands only six roaming slots are simulated. Once befriended,
// an animal owns its slot and its home, even when the player leaves the area.
function stockWilderness(){
  if(currentWorld?.version!==12||!planet||planet.zone(player.x)||
    Math.max(player.x,player.z)<194||player.y<0||player.y>BAND)return;
  const wild=herd.filter(a=>a.roaming&&!a.bond);
  const old=wild.find(a=>foodDistance(a)>60&&!a.counter);
  if(!old&&(wild.length>=6||herd.length>=48))return;
  const u=Math.floor(player.x/8),v=Math.floor(player.z/8);
  for(let i=0;i<18;i++){
    const x=u*8+Math.floor(weatherHash(u,v,230+i)*41)-16,z=v*8+Math.floor(weatherHash(u,v,260+i)*41)-16;
    if(!inside(x,0,z)||planet.zone(x)||Math.max(x,z)<194||Math.hypot(x-player.x,z-player.z)<9)continue;
    const y=surface(x,z),node=[x,y,z];
    if(Math.abs(y-player.y)>13||get(x,y-1,z)!==GRASS||!foodFloor(node)||occupiedByStock(node))continue;
    const species=[0,0,1,2,7,6][old?wild.indexOf(old):wild.length];
    const a=stockAnimal(species,node,{roaming:true});
    if(old)herd[herd.indexOf(old)]=a;else herd.push(a);
    return;
  }
}
const browses=a=>[0,1,2,3,7,8].includes(a.species);
function pasture(node){
  const [x,y,z]=node,k=index(x,y-1,z);
  return !regrowth.has(k)&&['berry','grass','indigo'].includes(patchAt(x,y-1,z))?k:null;
}
function wildlifeCycle(dt){
  stockWilderness();
  const dayTime=daylight(),active=herd.filter(a=>!a.gone&&!a.counter&&foodDistance(a)<=36&&foodFloor(a.node));
  for(const a of active){
    a.satiety=Math.max(0,(a.satiety||0)-dt);
    a.alert=null;
    a.sleeping=!a.bond&&!a.to&&(a.species===6?dayTime:!dayTime);
  }
  if(!dayTime)for(const wolf of active){
    if(wolf.species!==6||wolf.bond||wolf.satiety)continue;
    let range=9,target;
    for(const b of active){
      if(b.gone||b.bond||![0,1].includes(b.species))continue;
      const d=Math.hypot(b.x-wolf.x,b.y-wolf.y,b.z-wolf.z);
      if(d<range&&clearSight(foodCentre(wolf),foodCentre(b))){range=d;target=b;}
    }
    if(!target)continue;
    if(!wolf.to&&!target.to&&foodStep(wolf.node,target.node)){
      target.gone=55;wolf.satiety=45;continue;
    }
    wolf.alert=target;target.alert=wolf;target.sleeping=false;
    wolf.wait=target.wait=0;
  }
  for(const a of active){
    if(!browses(a)||a.to||a.gone||a.alert||a.sleeping||a.satiety||a.bond&&a.order!=='graze')continue;
    const k=pasture(a.node);
    if(k===null)continue;
    regrowth.set(k,75);grazeDrops.set(k,120);a.satiety=32;
  }
}
function ecologyMove(a,options){
  if(!options.length||a.bond&&a.order!=='graze')return null;
  if(a.alert&&!a.alert.gone&&!a.alert.bond&&!a.bond){
    const b=a.alert.node,sign=a.species===6?1:-1;
    const cost=n=>sign*Math.hypot(n[0]-b[0],n[1]-b[1],n[2]-b[2]);
    return options.reduce((best,n)=>cost(n)<cost(best)?n:best);
  }
  if(browses(a)&&!a.satiety)return options.find(n=>pasture(n)!==null);
}
