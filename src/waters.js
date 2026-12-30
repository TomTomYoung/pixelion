'use strict';
// Water is sampled from the actual vertical run, including a dive from below
// the surface. The river flag, not the elevation alone, identifies an estuary.
const waterNames={sea:'沖合',reef:'沿岸',mouth:'河口',run:'川',pool:'池・湖',canal:'人工水路'};
const fauna={
  trout:['ヤマメ','#82b7cb','run'],ayu:['アユ','#8cb385','run pool'],
  carp:['コイ','#e38a42','pool run'],eel:['ウナギ','#525678','pool mouth run'],
  bass:['スズキ','#74c8d4','mouth reef'],sardine:['イワシ','#4999dd','reef mouth sea'],
  bream:['マダイ','#f97569','reef'],mackerel:['サバ','#3eb2ad','sea reef'],
  tuna:['マグロ','#30558d','sea'],squid:['イカ','#de9ac0','sea reef'],
  crab:['サワガニ','#eb7133','run pool'],clam:['アサリ','#d5aa82','reef mouth'],
  oyster:['カキ','#8a94a2','reef mouth'],shrimp:['エビ','#ff967f','reef mouth'],
  urchin:['ウニ','#6a407a','reef'],green:['カワノリ','#579f38','run pool'],
  laver:['海苔','#604064','mouth reef'],wakame:['ワカメ','#349867','reef'],
  kelp:['昆布','#789332','reef sea']
};
const waterWell=(x,y,z)=>get(x,y,z)===WATER;
function wetColumn(x,y,z){
  if(!waterWell(x,y,z)||planet?.zone(x))return null;
  let top=y,bed=y;
  while(top+1<BAND&&waterWell(x,top+1,z))top++;
  while(bed>BOTTOM&&waterWell(x,bed-1,z))bed--;
  const depth=top-bed+1,artificial=changes.has(index(x,bed,z))||streams.has(index(x,bed,z));
  const river=planet&&outer(x,z)&&planet.profile(x,z).river;
  const zone=artificial?'canal':river?(x<218?'mouth':'run'):top>=0?'pool':depth<=9?'reef':'sea';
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
  wetCache=null;waterStocks.clear();
  if(!Array.isArray(rows))return;
  for(const r of rows){
    if(!r||![r.x,r.y,r.z,r.count].every(Number.isInteger)||r.count<0||r.count>=8)continue;
    const w=wetColumn(r.x,r.y,r.z);
    if(w&&w.zone!=='canal')waterStocks.set(w.key,{x:r.x,y:r.y,z:r.z,count:r.count,age:Number.isFinite(r.age)?clamp(r.age,0,23.99):0});
  }
}
function nearbyWater(eye){
  const [x,y,z]=eye.map(Math.floor),u=(x>>2)*4,v=(z>>2)*4;
  if(y<-43||y>42||planet?.zone(x))return [];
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
