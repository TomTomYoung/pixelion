'use strict';
// Water is sampled from the actual vertical run, including a dive from below
// the surface. The river flag, not the elevation alone, identifies an estuary.
const waterNames={...habitatNames,canal:'人工水路'};
const waterWell=(x,y,z)=>get(x,y,z)===WATER;
function wetColumn(x,y,z){
  if(!waterWell(x,y,z)||planet?.zone(x))return null;
  let top=y,bed=y;
  while(top+1<BAND&&waterWell(x,top+1,z))top++;
  while(bed>BOTTOM&&waterWell(x,bed-1,z))bed--;
  const depth=top-bed+1,artificial=changes.has(index(x,bed,z))||streams.has(index(x,bed,z));
  const river=planet&&outer(x,z)&&planet.profile(x,z).river;
  const zone=artificial?'canal':planet?.wild&&top<0&&depth>=30&&planet.profile(x,z).trench?'trench':river?(x<218?'mouth':'run'):top>=0?'pool':depth<=9?'reef':'sea';
  const key=[zone,Math.floor(x/8),Math.floor(z/8)].join('/');
  return {x,y,z,top,bed,depth,zone,key};
}
function waterAim(range=reach){
  const h=raycast(eyePos(),look(player.yaw,player.pitch),range,'fishing');
  return h?.id===WATER?wetColumn(h.x,h.y,h.z):null;
}
function tideAt(s){
  const wave=Math.cos(TAU*(s.hour/12-(s.date%8)/8));
  return wave>.57?'満潮':wave<-.57?'干潮':'中潮位';
}
// The same patch, school and benthic life drive the survey, rendering and catch.
function waterLife(w,s=climateAt(w.x,w.top+1,w.z)){
  const {x,z,zone,depth}=w,night=!s.light,tide=tideAt(s),cold=s.season===3;
  const r=weatherHash(x,z,201),j=weatherHash(x>>3,z>>3,45);
  let fish='',floor='',weed='';
  switch(zone){
    case 'run':
      fish=night&&s.rain?'eel':cold||x>460||j<.4?'trout':s.season===1||j<.85?'ayu':'carp';
      if(r<.28)floor='crab';else if(r<.66)weed='green';break;
    case 'pool':
      fish=night?'eel':s.season===1&&j>.6?'ayu':'carp';
      if(r<.2)floor='crab';else if(r<.43)weed='green';break;
    case 'mouth':
      fish=night||s.rain?'eel':tide==='満潮'?'bass':'sardine';
      if(r<.52)floor=r<.17?'clam':r<.33?'shrimp':'oyster';else if(r<.83)weed='laver';break;
    case 'reef':
      fish=night?'squid':s.rain?'bass':cold?'mackerel':j<.44||tide==='満潮'?'bream':'sardine';
      if(r<.5)floor=r<.14?'clam':r<.26?'oyster':r<.39?'shrimp':'urchin';
      else if(r<.9)weed=depth>5?'kelp':r<.65?'laver':'wakame';break;
    case 'trench':fish=night||j<.5?'angler':'oarfish';break;
    case 'sea':
      fish=night?'squid':cold?'mackerel':j<.38?'tuna':j<.7?'mackerel':'sardine';
      if(depth<16&&r<.27)weed='kelp';break;
  }
  if(changes.has(index(x,w.bed-1,z))||!solid(get(x,w.bed-1,z)))weed=floor='';
  return {fish,floor,weed,tide};
}
const waterStocks=new Map();
let wetCache;
function waterCount(w){
  return waterStocks.get(w.key)?.count??8;
}
function waterBase(w){return index(w.x,w.bed,w.z);}
function waterHarvest(w){
  const life=waterLife(w);
  return regrowth.has(waterBase(w))?'':life.weed||life.floor;
}
function changeShoal(w,n){
  if(w.zone==='canal')return;
  const count=Math.max(0,waterCount(w)-n);
  const prev=waterStocks.get(w.key);
  waterStocks.set(w.key,{x:w.x,y:w.y,z:w.z,count,age:prev?.age||0});
}
function tickWaters(dt){
  for(const [key,r] of waterStocks){
    const w=wetColumn(r.x,r.y,r.z);
    if(!w||w.key!==key){waterStocks.delete(key);continue;}
    // Intact submerged vegetation shelters juveniles. Harvesting a bed
    // removes that benefit until the same patch regrows.
    let nursery=false;
    for(const [dx,dz] of [[0,0],...foodSteps]){
      const u=wetColumn(w.x+dx,w.top,w.z+dz);
      if(u&&u.key===w.key&&!regrowth.has(waterBase(u))&&waterLife(u).weed){nursery=true;break;}
    }
    r.age+=dt*(nursery?1.5:1);
    const recruit=Math.floor(r.age/24);r.count+=recruit;r.age-=24*recruit;
    if(r.count>=8)waterStocks.delete(key);
  }
}
function loadWaters(rows){
  bobber=null;wetCache=null;waterStocks.clear();
  if(!Array.isArray(rows))return;
  for(const r of rows){
    if(!r||![r.x,r.y,r.z,r.count].every(Number.isInteger)||r.count<0||r.count>=8)continue;
    const w=wetColumn(r.x,r.y,r.z);
    if(w&&w.zone!=='canal')waterStocks.set(w.key,{x:r.x,y:r.y,z:r.z,count:r.count,age:Number.isFinite(r.age)?clamp(r.age,0,23.99):0});
  }
}
function nearbyWater(eye){
  const [x,y,z]=eye.map(Math.floor),u=(x>>2)*4,v=(z>>2)*4;
  if(y<(planet?.wild?-95:-43)||y>42||planet?.zone(x))return [];
  const stamp=[u,v,y>>3,hullRevision].join(':');
  if(wetCache?.stamp===stamp)return wetCache.cells;
  const cells=[];
  for(let i=u-10;i<=u+13;i++)for(let j=v-10;j<=v+13;j++){
    if(!inside(i,0,j))continue;
    const top=y<0&&waterWell(i,y,j)?y:surface(i,j,true)-1;
    if(!waterWell(i,top,j))continue;
    const w=wetColumn(i,top,j);
    if(w&&w.zone!=='canal')cells.push(w);
  }
  wetCache={stamp,cells};return cells;
}

// bottom harvest is a separate action from rod/spear. Never reach through
// a grate or the floor of a second pool when diving below a jetty.
function bottomCatch(){
  const w=waterAim();if(!w)return null;
  const kind=waterHarvest(w);if(!kind)return null;
  const from=eyePos(),to=[w.x+.5,w.bed+.17,w.z+.5];
  const dist=Math.hypot(...to.map((v,i)=>v-from[i]));
  if(dist>reach||!clearSight(from,to,'edit'))return null;
  const id=catchIds[kind];
  return {w,id,label:materials[id][0]+'を採る'};
}
function harvestBed(a){
  const life=waterLife(a.w),extra=['clam','oyster'].includes(life.floor)&&life.tide==='干潮';
  if(!free)inventory[a.id]+=extra?2:1;
  regrowth.set(waterBase(a.w),seaGreens.includes(catchKinds[a.id])?75:100);
  return materials[a.id][0]+(free?'を採集しました':' ＋'+(extra?2:1));
}
function farmWater(d){
  if(!canFlow([d.x,d.y,d.z],0))return null;
  const w=wetColumn(d.x,d.y-1,d.z);
  return w&&w.zone!=='canal'&&w.top===d.y-1?w:null;
}
function farmSpecies(kind){
  return schoolFish.includes(kind)?FISH_PEN:seaGreens.includes(kind)?ALGA_LINE:SHELL_BED;
}
function farmHabitat(d,id){
  const w=farmWater(d),kind=catchKinds[id];
  return !!(w&&kind&&fauna[kind][2].split(' ').includes(w.zone)&&
    farmSpecies(kind)===d.id&&(d.id!==FISH_PEN||w.depth>=2));
}
function farmAccepts(d,id){
  if(!d||d.binCount||d.id===TRAP_NET)return false;
  if(d.spawnId)return d.id===FISH_PEN&&id===FISH_FEED&&!d.fed;
  return farmHabitat(d,id);
}
function addFarmInput(d,id){
  if(!farmAccepts(d,id))return false;
  if(id===FISH_FEED)d.fed=true;else d.spawnId=id;
  return true;
}
function farmPeriod(id){
  return id===TRAP_NET?20:id===ALGA_LINE?40:id===FISH_PEN?60:75;
}
function farmPause(d){
  const w=farmWater(d);
  if(!w)return '底面が自然の水面に接するように設置';
  if(d.id===TRAP_NET){
    if(d.binCount>=6)return '網がいっぱい';
    if(!waterCount(w))return '魚群の回復待ち';
    if(d.binCount&&d.binId!==catchIds[waterLife(w).fish])return '前の魚を回収してください';
    return '';
  }
  if(d.binCount)return '収穫できます';
  if(!d.spawnId)return waterNames[w.zone]+' ・ '+(d.id===FISH_PEN&&w.depth<2?'水深2以上が必要':'この水域の種苗を1個入れる');
  if(!farmHabitat(d,d.spawnId))return '育つ水域に移設してください';
  if(d.id===FISH_PEN&&!d.fed)return '養魚飼料を1個入れる';
  if(d.id===ALGA_LINE&&(!daylight()||!exposed(d)))return '日光待ち';
  return '';
}
function farmStatus(d){
  if(d.binCount)return materials[d.binId][0]+' ×'+d.binCount+'　回収';
  const pause=farmPause(d);
  const label=d.spawnId?materials[d.spawnId][0]+'　':'';
  return label+(pause||'あと'+Math.ceil(farmPeriod(d.id)-(d.grow||0))+'秒');
}
function useFishery(d){
  if(!d)return '';
  const id=belt[chosen];
  if(d.binCount){
    const n=d.binCount,item=d.binId;inventory[item]+=n;d.binCount=d.binId=0;
    return materials[item][0]+' ＋'+n;
  }
  if(isFishNet(id)&&heldTool()===id&&d.spawnId){
    inventory[d.spawnId]++;if(d.fed)inventory[FISH_FEED]++;
    d.spawnId=d.grow=0;d.fed=false;
    return '種苗と投入済みの飼料を戻しました';
  }
  if(farmAccepts(d,id)){
    if(!inventory[id])return '育てるには実物が必要です';
    if(addFarmInput(d,id))inventory[id]--;
  }else if(catchKinds[id]&&!d.spawnId&&d.id!==TRAP_NET){
    return '種類・水域・水深を確認　'+wildSources[id];
  }
  return farmStatus(d);
}
function tickFishery(dt){
  for(const d of devices.values()){
    if(!fishWorks(d.id)||farmPause(d))continue;
    d.grow=(d.grow||0)+dt;
    const period=farmPeriod(d.id);
    if(d.id===TRAP_NET){
      const w=farmWater(d);
      while(d.grow>=period&&(d.binCount||0)<6&&waterCount(w)){
        d.grow-=period;d.binId=catchIds[waterLife(w).fish];
        d.binCount=(d.binCount||0)+1;changeShoal(w,1);
      }
      if(d.binCount>=6||!waterCount(w))d.grow=0;
    }else if(d.grow>=period){
      d.binId=d.spawnId;d.binCount=d.id===ALGA_LINE?4:3;
      d.grow=d.spawnId=0;d.fed=false;
    }
  }
}
function saveFishery(){
  const rows=[];
  for(const d of devices.values())if(fishWorks(d.id))rows.push([d.key,d.id,d.spawnId,d.fed,d.grow,d.binId,d.binCount]);
  return rows;
}
function loadFishery(rows){
  if(!Array.isArray(rows))return;
  for(const row of rows){
    if(!Array.isArray(row))continue;
    const [k,id,spawn,fed,grow,bin,n]=row,d=devices.get(k);
    if(!d||!fishWorks(id)||d.id!==id)continue;
    const valid=(m,type)=>Number.isInteger(m)&&catchKinds[m]&&farmSpecies(catchKinds[m])===type;
    if(valid(bin,id===TRAP_NET?FISH_PEN:id)&&Number.isSafeInteger(n)&&n>0){
      d.binCount=Math.min(n,id===TRAP_NET?6:id===ALGA_LINE?4:3);d.binId=bin;
    }else if(valid(spawn,id)){d.spawnId=spawn;d.fed=fed===true&&id===FISH_PEN;}
    if((d.spawnId||id===TRAP_NET)&&Number.isFinite(grow))d.grow=clamp(grow,0,farmPeriod(id)-.001);
  }
}

// Casting does not reserve fish. Revalidate the line and water at retrieval
// before debiting the same stock used by fish farms, nets and fishing boats.
let bobber=null;
function biteWait(rod){
  return rod.min+Math.random()*(rod.max-rod.min);
}
function rodReady(){
  return bobber&&bobber.age>=bobber.wait&&bobber.age<bobber.wait+catchTools[bobber.id].window;
}
function lineIntact(){
  if(!bobber||heldTool()!==bobber.id||vessel?.flying||sailing)return false;
  const {x,y,z}=bobber,eye=eyePos(),p=[x+.5,y+1.04,z+.5];
  return waterWell(x,y,z)&&get(x,y+1,z)===AIR&&
    Math.hypot(...p.map((v,i)=>v-eye[i]))<=catchTools[bobber.id].range+4&&clearSight(eye,p);
}
function useRod(){
  const id=heldTool(),rod=catchTools[id];
  if(!isRod(id))return '釣り竿を手に持ってください';
  if(bobber&&bobber.id!==id)bobber=null;
  if(bobber){
    const a=bobber,hooked=lineIntact()&&rodReady();
    bobber=null;
    return hooked?catchFish(id,a):'糸を巻き取りました';
  }
  if(fishDelay>0)return '次の一投まで '+Math.ceil(fishDelay)+'秒';
  const w=waterAim(rod.range);
  if(!w||get(w.x,w.top+1,w.z)!==AIR)return '開けた水面に照準を合わせてください';
  if(!waterCount(w))return 'この漁場は休ませよう';
  bobber={id,x:w.x,y:w.top,z:w.z,age:0,wait:biteWait(rod)};
  if(!lineIntact()){bobber=null;return '水面まで糸が届きません';}
  return '浮きが沈んだら、もう一度使って引こう';
}
function tickRod(dt){
  if(!bobber)return '';
  if(!lineIntact()){bobber=null;return '糸を巻き取りました';}
  const before=rodReady();
  bobber.age+=dt;
  if(!before&&rodReady())return 'ヒット！　今すぐ引く';
  if(bobber.age>=bobber.wait+catchTools[bobber.id].window){
    bobber.age=0;bobber.wait=biteWait(catchTools[bobber.id]);
    return '逃げられた…　次の当たりを待とう';
  }
  return '';
}
