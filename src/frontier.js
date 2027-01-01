'use strict';
// Facilities share their cell with terrain. Extinguish and unregister on removal.
const fires=new Set(),devices=new Map(),flights=[],landed=[],herd=[];
let selectedArrow=WOOD_ARROW,shotDelay=0,fishDelay=0,bestScore=0;
function trackDevice(x,y,z,id){
  const k=index(x,y,z);
  if(hauling?.key===k)unhitch();
  burning.delete(k);fires.delete(k);devices.delete(k);fuelSeconds.delete(k);
  if(fishWorks(id)||isShipDevice(id)||mobileModel(id)||hearths.includes(id)||[WATERWHEEL,WIND,SENSOR,TRANSFER,GEO_GEN,CATCHER,APIARY].includes(id))
    devices.set(k,rotary(id)?{id,x,y,z,key:k,axis:0,angle:0,rpm:0}:{id,x,y,z,key:k});
  if(isGatherer(id))devices.get(k).paused=true;
}
// Store seconds of heat separately from the flame. A cold furnace can be refilled.
const fuelSeconds=new Map(),fuelTime=new Map([[FUEL,60],[COAL,180],[PIT_COAL,240],[REFINED,240]]);
// Only a direct hit can start a building fire. Enclosed hearths never seed one.
const crops=new Map();
function cropUnderAim(h){return h&&!h.panel?crops.get(heatKey(h)):null;}
function soilReady(h){
  return h&&!h.panel&&sowable(get(h.x,h.y,h.z))&&h.adj?.[1]===h.y+1;
}
function sow(h,id){
  if(!plant[id]||!soilReady(h))return '土か培養土の上面を狙おう';
  if(!free&&!inventory[id])return materials[id][0]+'がありません';
  const {x,y,z}=h,k=heatKey(h);
  if(crops.has(k))return 'ここには作物があります';
  if(!inside(x,y+1,z)||get(x,y+1,z)!==AIR||details.panels.has(gridSide([x,y,z],1,true)))return '土の上を空けてください';
  if(!free)inventory[id]--;
  crops.set(k,{x,y,z,id,age:0,paid:!free});
  return materials[id][0]+'を植えました　'+cropLabel(h);
}
function cropRate(c,sky=farmClimate(c)){
  const watered=sky.wet||c.moisture>0||adjacentWater(c)||irrigated(c);
  return (richBed(get(c.x,c.y,c.z))?2:1)*(watered?1.5:1)*sky.factor;
}
function cropLabel(h){
  const c=cropUnderAim(h);if(!c)return '';
  const left=plant[c.id].seconds-c.age;
  const s=farmClimate(c);
  return materials[c.id][0]+(c.pollinated?' ・ 受粉済 ＋1':'')+(left<=0?'　収穫できます':'　あと約'+Math.ceil(left/cropRate(c,s))+'秒'+
    (s.wet||c.moisture>0?' ・ 湿潤':'')+(!s.lit?' ・ 夜間':'')+(s.chill?' ・ 低温':''));
}
function tickCrops(dt){
  growStumps(dt);
  for(const c of crops.values()){
    const s=farmClimate(c),wet=s.wet?dt:Math.min(dt,c.moisture||0);
    const growth=wet*cropRate(c,s);
    c.moisture=s.wet?(get(c.x,c.y,c.z)===HERBAL_SOIL?90:35):Math.max(0,(c.moisture||0)-dt);
    c.age=Math.min(plant[c.id].seconds,c.age+growth+(dt-wet)*cropRate(c,s));
  }
}
const cropYield=c=>(richBed(get(c.x,c.y,c.z))?4:3)+(c.pollinated?1:0);
function harvest(h){
  const c=cropUnderAim(h);
  if(!c)return '';
  if(c.age<plant[c.id].seconds)return cropLabel(h);
  crops.delete(heatKey(h));
  const count=cropYield(c);
  if(!free&&c.paid)inventory[c.id]+=count;
  return materials[c.id][0]+'を収穫'+(free||!c.paid?'':'　＋'+count);
}
function restoreCrops(data){
  if(!Array.isArray(data))return;
  for(const c of data){
    if(!c||![c.id,c.x,c.y,c.z].every(Number.isInteger)||!plant[c.id]||
       !inside(c.x,c.y+1,c.z)||!sowable(get(c.x,c.y,c.z))||
       get(c.x,c.y+1,c.z)!==AIR||!Number.isFinite(c.age))continue;
    crops.set(heatKey(c),{x:c.x,y:c.y,z:c.z,id:c.id,age:clamp(c.age,0,plant[c.id].seconds),moisture:Number.isFinite(c.moisture)?clamp(c.moisture,0,get(c.x,c.y,c.z)===HERBAL_SOIL?90:35):0,pollinated:c.pollinated===true,paid:c.paid===true});
  }
}
const burning=new Map();
const flammable=new Set([...treeIds,...boardIds,...nature.leaves,LOG,LEAF,BLOOM,GOLD,WOOD,DARK,SAKURA,PARQUET,BOOKS,GOLD_PAPER,
  PAPER,BARK,FUEL,STICK,HEMP,BAMBOO,COTTON,LINEN,CLOTH,FLEECE,BLANKET,RAFT,ROPE]);
function isBurning(h){return h&&!h.panel&&burning.has(heatKey(h));}
function adjacentWater(h){
  return facesAround.some(([x,y,z],i)=>get(h.x+x,h.y+y,h.z+z)===WATER&&canFlow(pointOf(h),i));
}
function putOut(h){
  const k=heatKey(h);if(!burning.delete(k))return false;
  litBlocks.delete(k);return true;
}
function burnTime(id){return woodType(id)?10+woodType(id).life*4:12;}
function kindle(h,life){
  const {x,y,z}=h,k=heatKey(h),id=get(x,y,z);
  if(!settings.spread||!flammable.has(id)||burning.has(k)||burning.size>=96||
    carriesDetail([x,y,z])||adjacentWater(h)||rainedOn(h))return false;
  burning.set(k,{x,y,z,life:life??burnTime(id),id});
  litBlocks.set(k,[x+.5,y+.7,z+.5]);return true;
}
function stopSpread(){for(const h of burning.values())putOut(h);}
function coolArea(h){
  let n=0;
  for(const b of burning.values())if(Math.hypot(h.x-b.x,h.y-b.y,h.z-b.z)<=2&&putOut(b))n++;
  return n;
}
function tickSpread(dt){
  if(!burning.size)return '';
  if(!settings.spread){stopSpread();return '';}
  let alert='';
  // Iterate over the previous front only. New ignitions do not recurse in this tick.
  for(const h of [...burning.values()]){
    const {x,y,z,life}=h;
    if(get(x,y,z)!==h.id||adjacentWater(h)||rainedOn(h)||carriesDetail([x,y,z])){putOut(h);continue;}
    h.life-=dt;
    if(life>8&&h.life<=8){
      for(const off of facesAround){
        const axis=off.findIndex(Boolean);
        if(details.panels.has(gridSide([x,y,z],axis,off[axis]>0)))continue;
        if(kindle({x:x+off[0],y:y+off[1],z:z+off[2]}))alert='延焼中！　燃えている場所を狙って消火';
      }
    }
    if(h.life<=0){
      setBlock(x,y,z,ASH);
      if(typeof invalidate==='function')invalidate(x,z);
      alert=alert||'燃え尽きて灰になりました';
    }
  }
  return alert;
}
function heatKey(h){return index(h.x,h.y,h.z);}
function feedFire(h,auto=false){
  const k=heatKey(h),d=devices.get(k);
  if(!d||!hearths.includes(d.id))return '';
  const id=!auto&&fuelTime.has(belt[chosen])?belt[chosen]:inventory[FUEL]||free?FUEL:inventory[COAL]?COAL:inventory[PIT_COAL]?PIT_COAL:REFINED;
  if(!free&&!inventory[id])return '薪・木炭・石炭・精製油を用意してください';
  const next=(fuelSeconds.get(k)||0)+fuelTime.get(id);
  if(next>600)return '燃料は最大600秒分です';
  if(!free)inventory[id]--;
  fuelSeconds.set(k,next);
  return materials[id][0]+'を追加　残り '+Math.ceil(next)+'秒'+(fires.has(k)?'':'　火打ち具で点火');
}
function heatLabel(h){
  const k=heatKey(h);
  return (fires.has(k)?'燃焼中 ':'消火中 ')+Math.ceil(fuelSeconds.get(k)||0)+'秒';
}
function tickFuel(dt){
  let message='';
  for(const k of fires){
    const left=(fuelSeconds.get(k)||0)-dt;
    if(left>0){fuelSeconds.set(k,left);continue;}
    const d=devices.get(k);
    fuelSeconds.delete(k);fireState(d,false);
    if(Math.hypot(d.x-player.x,d.y-player.y,d.z-player.z)<12)message=materials[d.id][0]+'の燃料切れ　薪・木炭・石炭・精製油を補給';
  }
  return message;
}
function fireState(hit,on){
  if(!hit||!hearths.includes(hit.id)||get(hit.x,hit.y,hit.z)!==hit.id)return false;
  const k=index(hit.x,hit.y,hit.z);
  if(on){
    if(!fuelSeconds.has(k))feedFire(hit,true);
    if(!fuelSeconds.has(k))return false;
    fires.add(k);litBlocks.set(k,[hit.x+.5,hit.y+.5,hit.z+.5]);
  }else{
    fires.delete(k);litBlocks.delete(k);
  }
  return true;
}
function nearbyFire(id){
  for(const k of fires){
    const d=devices.get(k);
    if(d?.id===id&&Math.hypot(d.x+.5-player.x,d.y+.5-player.y,d.z+.5-player.z)<=4)return true;
  }
  return false;
}
function gearReady(id){return village.stations.has(id)?townNearby(id):hearths.includes(id)?nearbyFire(id):inventory[id]>0;}
function activePower(d){
  if(d.id===GEO_GEN)return get(d.x,d.y-1,d.z)===VENT&&!changes.has(index(d.x,d.y-1,d.z));
  if(d.id===STEAM)return fires.has(d.key);
  if(d.id===WIND)return d.y<BAND&&surface(d.x,d.z)===d.y+1;
  if(d.id!==WATERWHEEL)return false;
  return adjacentWater(d);
}
const facesAround=[[0,-1,0],[0,1,0],[1,0,0],[-1,0,0],[0,0,1],[0,0,-1]];
// Adjacent copper edges share a grid vertex. Only terminals connect devices.
let gridRevision=-1,lastSupply='',wireRuns=[],supplyRevision=0;
const suppliedLoads=new Set(),liveEdges=new Set(),livePins=new Set(),poweredLoads=new Set();
function copperRuns(edges,points){
  const graph=new Map();
  for(const [key,e] of edges){
    if(e.type!=='copper')continue;
    const [axis,...p]=gridParts(key),a=gridKey(3,p),b=gridKey(3,shiftCell(p,axis));
    for(const [u,v] of [[a,b],[b,a]]){
      if(!graph.has(u))graph.set(u,[]);
      graph.get(u).push([v,key]);
    }
  }
  const runs=[],seen=new Set();
  for(const start of graph.keys()){
    if(seen.has(start))continue;
    const pins=[],edges=new Set(),stack=[start];
    while(stack.length){
      const k=stack.pop();
      if(seen.has(k))continue;
      seen.add(k);
      if(points.get(k)?.type==='copper')pins.push(k);
      for(const [v,key] of graph.get(k)){edges.add(key);if(!seen.has(v))stack.push(v);}
    }
    runs.push({pins,edges});
  }
  return runs;
}
function traceWires(){
  wireRuns=copperRuns(details.edges,details.points);
  gridRevision=details.rev;
}
function updateGrid(){
  const supply=[],loads=[],controls=[];
  for(const d of devices.values()){
    if(isFreight(d.id))d.inhibited=false;
    if(isControl(d.id))controls.push(d);
    if(d.id===VOLT_PROBE||d.id===SENSOR||d.id===MOTOR||d.id===EAF||d.id===SHIP_CELL)loads.push(d);
    else if(activePower(d))supply.push(d);
  }
  tracePower(supply,loads);
  poweredLoads.clear();
  for(const key of suppliedLoads)poweredLoads.add(key);
  solveSignals(controls);
}
function tracePower(supply,loads){
  const stamp=supply.map(d=>d.key).join(',')+'|'+loads.map(d=>d.key).join(',');
  if(details.rev===gridRevision&&stamp===lastSupply)return;
  if(details.rev!==gridRevision)traceWires();
  lastSupply=stamp;supplyRevision++;
  liveEdges.clear();livePins.clear();suppliedLoads.clear();
  const ports=d=>d.ports??=boxSlots([d.x,d.y,d.z]).points;
  const hot=new Set(supply.flatMap(ports));
  const receivers=new Map();
  for(const d of loads)for(const k of ports(d)){
    if(!receivers.has(k))receivers.set(k,[]);
    receivers.get(k).push(d.key);
  }
  for(const run of wireRuns){
    const source=run.pins.filter(k=>hot.has(k));
    if(!source.length)continue;
    for(const k of run.edges)liveEdges.add(k);
    for(const k of run.pins){
      livePins.add(k);
      if(source.length===1&&source[0]===k)continue;
      for(const key of receivers.get(k)||[])suppliedLoads.add(key);
    }
  }
}
function gridLabel(h){
  updateGrid();
  const d=devices.get(heatKey(h));
  if(!d)return '';
  const wired=boxSlots([d.x,d.y,d.z]).points.some(k=>details.points.get(k)?.type==='copper');
  if(d.id===SENSOR)return poweredLoads.has(d.key)?'通電中':suppliedLoads.has(d.key)?'リレー切断':wired?'未通電　銅の線と電源を確認':'頂点に銅端子が必要';
  if(!activePower(d))return '停止中';
  return !wired?'発電中　頂点に銅端子が必要':boxSlots([d.x,d.y,d.z]).points.some(k=>livePins.has(k))?'送電中':'発電中　銅の線が必要';
}
function deviceLights(){
  const lights=[];updateGrid();
  if(mealActive('glow'))lights.push(eyePos());
  for(const key of poweredLoads){
    const d=devices.get(key);
    if(d.id===SENSOR&&Math.hypot(player.x-d.x-.5,player.y-d.y,player.z-d.z-.5)<6)lights.push([d.x+.5,d.y+.5,d.z+.5]);
  }
  for(const a of landed)if(arrows[a.id].effect==='light')lights.push(a.p);
  for(const b of fireflyMarks)lights.push(b.p);
  return lights;
}
function useDevice(h){
  if(hearths.includes(h.id))return feedFire(h);
  if(h.id===BRONZE_BELL){
    const n=signalSushi([h.x+.5,h.y+1,h.z+.5]);
    return '鐘のそばへ寿司を'+n+'匹呼びました';
  }
  if(h.id===WEATHER)return climateText(climateAt(h.x,h.y,h.z));
  if(h.id===TRANSFER){
    const list=[...devices.values()].filter(d=>d.id===TRANSFER&&(!planet||planet.zone(d.x)===planet.zone(h.x))).sort((a,b)=>a.key-b.key);
    if(list.length<2)return '転送台をもう1台置いてください';
    const i=list.findIndex(d=>d.key===index(h.x,h.y,h.z)),d=list[(i+1)%list.length];
    if(collides(d.x+.5,d.y+1,d.z+.5))return '次の転送台の上を空けてください';
    Object.assign(player,{x:d.x+.5,y:d.y+1,z:d.z+.5,vy:0});return '次の転送台へ移動しました';
  }
  if([GEO_GEN,WIND,WATERWHEEL,SENSOR].includes(h.id))return gridLabel(h)+'　'+itemHelp[h.id];
  return '';
}
const gameSpecies=[
  ['鹿',4,'#ab6739',[BONE,HIDE,ANTLER,SINEW]],['猪',5,'#774437',[BONE,HIDE,TUSK,FAT]],
  ['羊',3,'#f7eddb',[FLEECE,HIDE,BONE]],['牛',5,'#513b37',[HIDE,BONE,FAT,SINEW]],
  ['野鳥',1,'#498ead',[FEATHER,FEATHER,BONE,EGG]],['亀',3,'#68974b',[SHELL,BONE]],
  ['狼',5,'#858da0',[HIDE,BONE]],['馬',6,'#a05c35',[HIDE,SINEW]],
  ['豚',5,'#f49390',[BONE,HIDE,FAT]],['犬',5,'#e4a24b',[BONE]],['鶏',2,'#fff3dc',[FEATHER,EGG]]
];
const homes=[[54,87],[51,77],[74,94],[80,78],[69,86],[63,79],[81,88],[47,95],[59,98],[73,70],[54,81],[70,74],[58,84],[72,87],[49,78],[78,80]];
function stockHerd(saved=[]){
  herd.length=0;
  for(const [i,[x,z]] of homes.entries()){
    const origin=i<12?i%6:i%2?7:6,record=saved?.[i]||{};
    const species=record.bond&&livestock[origin]?.to===record.species?record.species:origin;
    herd.push(stockAnimal(species,[x,surface(x,z),z],record,i));
  }
  for(const [x,y,z,origin] of habitatHomes){
    const r=saved?.[herd.length]||{};
    const species=r.bond&&livestock[origin]?.to===r.species?r.species:origin;
    herd.push(stockAnimal(species,[x,y,z],r,herd.length));
  }
  if(Array.isArray(saved))for(const r of saved.slice(homes.length+habitatHomes.length,48)){
    if(((r?.bond&&livestock[r.species])||(r?.roaming&&[0,1,2,3,6,7].includes(r.species)))&&Array.isArray(r.node)&&r.node.length===3&&r.node.every(Number.isInteger)&&inside(...r.node))
      herd.push(stockAnimal(r.species,r.node,r));
  }
}
function tickHerd(dt){
  for(const a of herd){
    if(a.gone){a.gone=Math.max(0,a.gone-dt);continue;}
    if(a.bond)for(const key of ['growth','rest','produce'])a[key]=Math.max(0,a[key]-dt);
    if(a.counter)continue;
    if(foodDistance(a)>36)continue;
    if(!foodFloor(a.node)){
      const [x,,z]=a.bond?a.node:a.home;
      const spot=freeNode([x,surface(x,z),z],a);
      if(!spot){a.gone=2;continue;}
      positionFood(a,spot);
    }
    if(a.to&&!foodStep(a.node,a.to))positionFood(a,a.node);
    if(a.to){
      a.progress=Math.min(1,a.progress+dt*(a.order==='follow'?(a.species===7?5:3.2):1.35));locateWalker(a);a.phase+=dt*9;
      if(a.progress===1)positionFood(a,a.to);
    }else if((a.wait-=dt)<=0){
      if(a.bond&&a.order==='stay')continue;
      if(a.bond&&a.order==='follow'){
        const next=foodDistance(a)>1.7?chaseStep(a):null;
        if(next&&!occupiedByStock(next,a)){
          a.to=next;a.yaw=Math.atan2(next[0]-a.node[0],next[2]-a.node[2]);
        }else a.wait=.3;
        continue;
      }
      if(a.sleeping)continue;
      const options=foodNeighbors(a.node).filter(n=>Math.hypot(n[0]-a.home[0],n[2]-a.home[2])<5&&
        !herd.some(b=>b!==a&&!b.gone&&[b.node,b.to].some(m=>m&&n[0]===m[0]&&n[2]===m[2])));
      a.to=ecologyMove(a,options)||options[Math.floor(hash(a.node[0],a.node[2],Math.floor(a.phase))*options.length)]||null;
      if(a.to)a.yaw=Math.atan2(a.to[0]-a.node[0],a.to[2]-a.node[2]);
      a.wait=a.alert?.1:1.6+hash(a.species,Math.floor(a.phase))*3;
    }
  }
}
function localFoesAndHerd(){
  return planet?.exploration?herd.concat(expedition.active.filter(a=>a.beast)):herd;
}
function hunt(a,damage){
  if(a.beast)return repelBeast(a,damage);
  const [name,max,,items]=gameSpecies[a.species];
  if(a.bond)return name+'は飼育中です';
  if(!damage)return name+'が振り向いた';
  if(a.gone)return '';
  a.hp-=attackPower(damage);
  if(a.hp>0){a.wait=0;return name+'　残り '+a.hp+' / '+max;}
  a.gone=55;a.hp=max;a.counter=0;
  if(!free)for(const id of items)inventory[id]++;
  return name+'　'+(free?'命中':items.map(id=>materials[id][0]).join('・'))+awardXP(max);
}
function saveFrontier(){
  return {nature:saveNature(),water:saveWater(),interior:saveInterior(),leisure:saveLeisure(),pieces:savePieces(),shots:saveShots(),magic:saveMagic(),heat:saveHeat(),drive:saveDrive(),signals:saveSignals(),freight:saveFreight(),cart:hauling,oil:saveOil(),stumps:[...stumps.values()],crops:[...crops.values()],burning:[...burning.values()],selectedArrow,shotDelay,bestScore,fires:[...fires],fuel:[...fuelSeconds],herd:herd.map(stockRecord),landed};
}
function resetFrontier(){
  resetMagic();resetWater();resetFreight();circuit=null;
  hauling=null;
  bobber=null;stumps.clear();crops.clear();burning.clear();fires.clear();devices.clear();fuelSeconds.clear();flights.length=landed.length=0;shotDelay=fishDelay=bestScore=0;selectedArrow=WOOD_ARROW;
}
function loadFrontier(saved){
  loadWater(saved?.water);loadInterior(saved?.interior);loadLeisure(saved?.leisure);
  loadShots(saved?.shots);loadPieces(saved?.pieces);loadMagic(saved?.magic);
  restoreOil(saved?.oil);stockHerd(saved?.herd);restoreCart(saved?.cart);restoreDrive(saved?.drive);loadSignals(saved?.signals);loadFreight(saved?.freight);restoreHeat(saved?.heat);restoreCrops(saved?.crops);loadNature(saved?.nature);restoreStumps(saved?.stumps);
  if(Array.isArray(saved?.burning))for(const h of saved.burning.slice(0,96)){
    if(h&&[h.x,h.y,h.z].every(Number.isInteger)&&inside(h.x,h.y,h.z)&&get(h.x,h.y,h.z)===h.id&&Number.isFinite(h.life)&&h.life>0)
      kindle(h,Math.min(burnTime(h.id),h.life));
  }
  if(Number.isFinite(saved?.shotDelay))shotDelay=clamp(saved.shotDelay,0,Math.max(...rangedSets.bow.delay));
  if(isArrow(saved?.selectedArrow)&&Number.isInteger(saved.selectedArrow))selectedArrow=saved.selectedArrow;
  if(Number.isInteger(saved?.bestScore))bestScore=clamp(saved.bestScore,0,10);
  if(Array.isArray(saved?.fuel))for(const pair of saved.fuel){
    if(!Array.isArray(pair))continue;
    const [k,v]=pair;
    if(hearths.includes(devices.get(k)?.id)&&Number.isFinite(v)&&v>0)fuelSeconds.set(k,Math.min(600,v));
  }
  if(Array.isArray(saved?.fires))for(const key of saved.fires){
    const d=devices.get(key);if(!hearths.includes(d?.id))continue;
    if(!saved.fuel)fuelSeconds.set(key,60); // pre-fuel saves
    if(fuelSeconds.has(key))fireState(d,true);
  }
  if(Array.isArray(saved?.landed))for(const a of saved.landed.slice(-48)){
    if(!Number.isInteger(a?.id)||!isArrow(a.id)||fieldAmmo[a.id]||!Number.isFinite(a.life)||a.life<=0||
      ![a.p,a.v].every(q=>Array.isArray(q)&&q.length===3&&q.every(Number.isFinite))||!inside(...a.p.map(Math.floor)))continue;
    landed.push({id:a.id,p:a.p,v:a.v,life:Math.min(a.life,30),paid:a.paid===true});
  }
}
function availableAmmo(){return ammoIds.filter(i=>free||inventory[i]>0);}
function chooseAmmo(step=0){
  const ids=availableAmmo();
  if(!ids.length)return 0;
  const at=ids.indexOf(selectedArrow);
  selectedArrow=ids[at<0?0:(at+step)%ids.length];return selectedArrow;
}
function armArrow(id){
  selectedArrow=id;
  const bow=heldTool();
  if(isBow(bow))return;
  const next=free?BOW:rangedSets.bow.ids.findLast(i=>inventory[i]>0);
  if(next)equip(next);
}
function signalSushi(point){
  let count=0;
  for(const o of foodActors)if(!o.tofu&&!o.stay&&!o.gone&&Math.hypot(o.x-point[0],o.y-point[1],o.z-point[2])<=12){
    o.beacon=point.slice();o.call=10;o.pause=0;count++;
  }
  return count;
}
function launch(){
  const bow=heldTool();
  if(!isBow(bow))return '弓を手に持ってください';
  if(shotDelay>0)return '';
  const id=chooseAmmo();
  if(!id)return '矢がありません。工作の「弓矢」で矢を作ろう';
  const speed=arrows[id].speed*(rangedBase(bow)===LAMINATED?1.3:1);
  if(!free)inventory[id]--;
  flights.push({id,p:eyePos(),v:look(player.yaw,player.pitch).map(x=>x*speed),life:6,paid:!free});
  shotDelay=rangedItems[bow].delay/useRate(bow);
  return useReport(bow,materials[id][0]+'　'+(free?'∞':'残り '+inventory[id]+'本'));
}
// Continuous testing of every crossed voxel/face plus segment vs creature spheres.
function lineTarget(p,dir,limit,animalsOnly=false){
  let result=null;
  for(const o of animalsOnly?herd:[...foodActors,...localFoesAndHerd()]){
    if(o.gone)continue;
    const v=foodCentre(o).map((x,i)=>x-p[i]);
    const b=v.reduce((s,n,i)=>s+n*dir[i],0);
    const r=o.species===4?.34:.45;
    const q=b*b-v.reduce((s,n)=>s+n*n,0)+r*r;
    if(q<0||b+Math.sqrt(q)<0)continue;
    const distance=Math.max(0,b-Math.sqrt(q));
    if(distance<limit){limit=distance;result={actor:o,distance};}
  }
  return result;
}
function hitArrow(a,h){
  if(fieldAmmo[a.id])return fieldImpact(a,h);
  const {effect,damage}=arrows[a.id],o=h.actor;
  let message='',recover=effect==='plain'||effect==='switch';
  const refund=()=>{if(a.paid)inventory[a.id]++;};
  if(h.id===TARGET)return scoreShot(a,h);
  if(effect==='return')refund();
  if(effect==='call'){
    const count=signalSushi(a.p);
    return '鏑矢の着弾点へ寿司を'+count+'匹呼びました';
  }
  if(o){
    if(o.tofu){
      if(effect==='ice'){o.fuse=0;o.chill=12;message='豆腐を12秒冷却しました';}
      else if(armTofu(o))message='豆腐が点火しました！';
      else message=o.chill?'豆腐は冷却中です':'豆腐は点火済みです';
    }else if(o.species!==undefined)message=hunt(o,damage);
    else{
      if(!o.bond){o.scared=1.15;o.fearX=player.x;o.fearZ=player.z;o.pause=0;}
      message='寿司に当たりました';
    }
  }else if(h.panel){
    const f=details.panels.get(h.panel),[axis,...base]=gridParts(h.panel);
    if(effect==='switch'&&f?.button&&panelAxes[axis].every((k,i)=>Math.abs(a.p[k]-base[k]-f.button[i])<=.14)){
      const error=f.hinge?swingLeaf(h.panel):changePass(h.panel,'person');
      message=error||(f.hinge?'蝶番を動かしました':'スイッチ　'+(f.pass.person?'人を通す':'人を止める'));
    }else message=panelKinds[f.kind]+'で止まりました';
  }else if((effect==='fire'||effect==='ice')&&hearths.includes(h.id)){
    message=!fireState(h,effect==='fire')?'燃料切れ　薪・木炭・石炭・精製油が必要です':materials[h.id][0]+(effect==='fire'?'に点火しました':'を消火しました');
  }
  if(!o&&!h.panel&&!hearths.includes(h.id)){
    if(effect==='fire'&&flammable.has(h.id))message=kindle(h)?'着火！　燃え広がる前に消火':'ここには着火できません';
    if(effect==='ice'){const n=coolArea(h);if(n)message=n+'マスを消火しました';}
  }
  if((recover&&!o)||effect==='light'){
    a.life=30;a.p=a.p.map((v,i)=>v-.018*a.v[i]/Math.hypot(...a.v));
    landed.push(a);if(landed.length>48)landed.shift();
  }
  return message||({light:'着弾点を30秒照らします',fragile:'黒曜石の矢が砕けました',return:'金の矢が戻りました'}[effect]||'');
}
function stepProjectile(a,dt){
  const shift=a.v.map((v,i)=>v*dt-(i===1?4.9*dt*dt:0));
  const len=Math.hypot(...shift),dir=shift.map(v=>v/len);
  let hit=raycast(a.p,dir,len,'bullet',fieldAmmo[a.id]?.spell==='kelp');
  // A copper tip may hit a physical switch even on an otherwise permeable panel.
  if(a.id===COPPER_ARROW&&details.panels.size){
    const button=raycast(a.p,dir,len,'switch');
    if(button?.panel&&button.distance<=(hit?.distance??len))hit=button;
  }
  hit=lineTarget(a.p,dir,hit?.distance??len)||hit;
  a.p=a.p.map((x,i)=>x+dir[i]*(hit?.distance??len));
  a.v[1]-=9.8*dt;a.life-=dt;
  return hit;
}
function advanceArrow(a,dt){
  const hit=stepProjectile(a,dt);
  if(hit){a.life=0;const message=a.cannon?impactShell(a,hit):a.gun?impactGun(a,hit):hitArrow(a,hit);return {done:true,message};}
  return {done:a.life<=0||!inside(...a.p.map(Math.floor))};
}
function tickFrontier(dt){
  tickShots(dt);tickMagic(dt);
  for(const d of devices.values())if(d.aim?.wait)d.aim.wait=Math.max(0,d.aim.wait-dt);
  shotDelay=Math.max(0,shotDelay-dt);fishDelay=Math.max(0,fishDelay-dt);
  const counterMessage=tickCounters(dt);
  tickNature(dt);tickHerd(dt);rollCart(dt);
  let fuelMessage='',left=dt;
  // Settle burn time at each possible delivery, even on a long frame.
  // Otherwise the conveyor would see an outdated fuel level until dt ends.
  const refilling=[...devices.values()].some(d=>d.fuelMode);
  while(left>0){
    let step=refilling?Math.min(left,parcelSeconds-freightClock):left;
    for(const k of fires){
      const seconds=fuelSeconds.get(k);
      if(seconds>0)step=Math.min(seconds,step);
    }
    turnDrive(step,true);tickVessel(step);chargeHarbor(step);
    const count=fires.size;
    fuelMessage=tickFuel(step)||fuelMessage;
    if(fires.size!==count)solveDrive();
    left-=step;
  }
  tickWater(dt);
  let message=tickSpread(dt)||counterMessage||fuelMessage,dirty=!!message;
  for(let i=flights.length-1;i>=0;i--){
    const a=flights[i],steps=Math.ceil(dt*120);
    for(let k=0;k<steps;k++){
      const hit=advanceArrow(a,dt/steps);
      if(hit.done){flights.splice(i,1);message=hit.message||message;dirty=true;break;}
    }
  }
  for(let i=landed.length-1;i>=0;i--){
    const a=landed[i];a.life-=dt;
    if(a.life<=0){landed.splice(i,1);continue;}
    if(a.paid&&!free&&recoverableArrow(a.id)&&Math.hypot(...a.p.map((v,k)=>v-eyePos()[k]))<=2&&clearSight(eyePos(),a.p,'bullet')){
      landed.splice(i,1);inventory[a.id]++;dirty=true;
      message=message||materials[a.id][0]+'を回収しました';
    }
  }
  return {message,dirty};
}
function useNewTool(id,h){
  const tool=catchTools[id];
  if(tool){
    if(heldTool()!==id)return '使う道具をホットバーで選んでください';
    if(isRod(id))return useRod();
    if(isFishNet(id)){
      const water=waterAim(tool.range);
      return water?catchFish(id,water):tool.range+'マス以内の水面に網を投げよう';
    }
    const bug=specimenTarget(h,true);
    return bug?collectSample(bug,id):'花や水辺を飛ぶ虫を、'+tool.range+'マス以内から狙います';
  }
  if(isStaff(id))return staffStrike(id,h);
  if(weapon(id))return swingWeapon(id,h);
  if(isGun(id))return fireGun(id);
  if(isBow(id))return launch();
  if(id===IGNITER){
    if(h?.id===EAF)return '電気炉は銅端子からの電力で動きます';
    if(isBurning(h)){putOut(h);recordUse(id);return '消火しました';}
    if(flammable.has(h?.id)){
      if(!settings.spread)return '設定で「木材などの延焼」を有効にしてください';
      if(!kindle(h))return '水や部品のある場所には着火できません';
      recordUse(id);return '着火！　もう一度で消火';
    }
    if(!hearths.includes(h?.id))return '焚き火台・焼成窯・炉・蒸気機関を狙おう';
    const on=!fires.has(index(h.x,h.y,h.z));
    if(!fireState(h,on))return '点火には薪・木炭・石炭・精製油が必要です';
    recordUse(id);return materials[h.id][0]+(on?'に点火　':'を消火　')+heatLabel(h);
  }
  return '';
}
function catchFish(id,water){
  const tool=catchTools[id];
  if(tool&&(heldTool()!==id||isBugNet(id)))return '漁具を手に持ってください';
  const w=wetColumn(water.x,water.y,water.z);
  if(!w)return 'ここには地球の魚がいません';
  if(fishDelay>0)return '魚が戻るまで '+Math.ceil(fishDelay)+'秒';
  const item=catchIds[waterLife(w).fish]||FISH;
  if(!waterCount(w))return 'この漁場は休ませよう';
  const count=Math.min(waterCount(w),tool?.limit||1,free?Infinity:stockRoom(inventory,item));
  if(!count)return '持ち物がいっぱいです';
  changeShoal(w,count);
  if(!free)inventory[item]+=count;
  fishDelay=(tool?.recovery||4)/useRate(id);
  if(weapon(id)){recordUse(id);wearKit(id);}
  const message=materials[item][0]+(free?'を獲りました':' ＋'+count);
  return tool?useReport(id,message):message;
}
