'use strict';
// Gatherers produce a physical parcel. Only its successful handoff (or
// manual recovery) frees the machine to remove another world resource.
const drillDepths=[8,32,0];
const drillLimit=d=>d.depth??8;
const drillingStone=new Set([...miningMaterials[STEEL_PICK],...miningMaterials[HORN_PICK]]);
const gatherPeriod=d=>d.id===OIL_RIG?processes.get(CRUDE).seconds:d.id===FARM?1:d.id===LOGGER?1.5:2;
function protectedCell(pos){
  if(!details.panels.size&&!details.edges.size&&!details.points.size)return false;
  const slots=boxSlots(pos);
  return slots.faces.some(k=>details.panels.has(k))||slots.edges.some(k=>details.edges.has(k))||
    slots.points.some(k=>details.points.has(k));
}
function drillTarget(d){
  const {x,z}=d,limit=drillLimit(d),bottom=limit?Math.max(BOTTOM+1,d.y-limit):BOTTOM+1;
  for(let y=d.y-1;y>=bottom;y--){
    const key=index(x,y,z),id=blockAt(key);
    if(id===WATER)return {reason:'水に到達'};
    if(details.panels.has(gridSide([x,y,z],1,true)))return {reason:'仕切りあり'};
    if(id===AIR||grassOrFlower(id))continue;
    if(changes.has(key)||crops.has(key)||burning.has(key))return {reason:'設置物・作物を保護'};
    const reason=masteryBarrier(0,id,true);
    if(reason)return {reason};
    if(!drillingStone.has(id))return {reason:materials[id][0]+'は掘削対象外'};
    if(protectedCell([x,y,z]))return {reason:'面・線・点を保護'};
    return {x,y,z,id};
  }
  return {reason:bottom===BOTTOM+1?'岩盤に到達':'指定深度に到達'};
}
function gatherBlock(d,t){
  const {x,y,z,id}=t;
  setBlock(x,y,z,AIR);
  if(grassOrFlower(get(x,y+1,z)))setBlock(x,y+1,z,AIR);
  if(typeof invalidate==='function')invalidate(x,z);
  d.parcel=id;d.travel=0;d.blocked=false;
}
function oilSite(d){
  const field=oilFields.get(fieldKey(d.x,d.z));
  if(!field||Math.abs(d.x-field.x)>1||Math.abs(d.z-field.z)>1)return {reason:'油田の範囲外'};
  if(!field.left)return {field,reason:'油田が枯渇'};
  const base=[d.x,d.y-1,d.z];
  if(!oilGround(get(...base))||changes.has(index(...base))||d.y<=0||d.y>=BAND)return {field,reason:'自然の地面に設置'};
  if(details.panels.has(gridSide(base,1,true)))return {field,reason:'底面に仕切りあり'};
  return {field};
}
function nearestOil(d){
  let best=null,distance=Infinity;
  for(const f of oilFields.values()){
    if(planet&&planet.zone(f.x)!==planet.zone(d.x))continue;
    const n=Math.hypot(f.x-d.x,f.z-d.z);
    if(f.left&&n<distance){best=f;distance=n;}
  }
  return best;
}
function saveOil(){
  return [...oilFields.values()].filter(f=>f.left<f.capacity).map(f=>[f.key,f.left]);
}
function restoreOil(rows){
  if(!Array.isArray(rows))return;
  for(const row of rows)if(Array.isArray(row)){
    const f=oilFields.get(row[0]);
    if(f&&Number.isInteger(row[1]))f.left=clamp(row[1],0,f.capacity);
  }
}
function runGatherer(d,dt){
  if(d.id===OIL_RIG&&oilSite(d).reason){d.workTime=0;return;}
  d.workTime=(d.workTime||0)+dt;
  if(d.workTime+1e-9<gatherPeriod(d))return;
  d.workTime=0;
  // Resolve again at completion. Earlier stations may have changed this cell.
  if(d.id===OIL_RIG){
    oilSite(d).field.left--;d.parcel=CRUDE;d.travel=0;d.blocked=false;return;
  }
  if(d.id===FARM)return tendField(d);
  if(d.id===LOGGER)return cutTimber(d);
  const target=drillTarget(d);
  if(!target.reason)gatherBlock(d,target);
}
function gatherStatus(d){
  if(d.parcel)return d.blocked?'搬出待ち':'搬出中';
  if(d.id===OIL_RIG)return oilSite(d).reason||'採油中 '+Math.floor((d.workTime||0)*100/gatherPeriod(d))+'%';
  if(d.id===FARM)return fieldStatus(d,scanField(d));
  const status=d.id===LOGGER?treeTarget(d).reason:drillTarget(d).reason;
  return status||(d.id===LOGGER?'伐採中 ':'掘削中 ')+Math.floor((d.workTime||0)/gatherPeriod(d)*100)+'%';
}
function saveGatherer(d){
  return {depth:d.depth,workTime:d.workTime,seedId:d.seedId,seeds:d.seeds,extra:d.extra,till:d.till};
}
function restoreGatherer(d,r){
  const state=r.gather||{};
  d.paused=r.paused!==false;
  if(drillDepths.includes(state.depth))d.depth=state.depth;
  if(d.id===FARM)restoreSeeder(d,state);
  const valid=d.id===OIL_RIG?r.parcel===CRUDE:d.id===FARM?r.parcel===seedType(d)||r.parcel===HEMP:
    d.id===LOGGER?isTrunk(r.parcel):drillingStone.has(r.parcel);
  if(valid){
    if(d.id===FARM&&r.parcel!==HEMP&&Number.isInteger(state.extra))d.extra=clamp(state.extra,0,3);
    d.parcel=r.parcel;
    d.travel=Number.isFinite(r.travel)?clamp(r.travel,0,parcelSeconds):0;
  }else if(Number.isFinite(state.workTime))d.workTime=clamp(state.workTime,0,gatherPeriod(d));
}

// A stump belongs to the landscape, not the machine. Record only the
// contiguous portion cut by a logger, so nearby buildings never grow wood.
const stumps=new Map(),regrowSeconds=60;
const naturalCrown=id=>id===LEAF||id===GOLD||id===BLOOM||nature.leaves.includes(id);
function treeTarget(d){
  const base=freightNext(d,mainExit(d)^1);
  if(!isTrunk(base?.id))return {reason:'根元の原木が必要'};
  const reason=masteryBarrier(0,base.id,true);
  if(reason)return {reason};
  const [x,y,z]=cellAt(base.key),record=stumps.get(base.key);
  const ground=get(x,y-1,z);
  const rooted=nature.timber[base.id]?solid(ground)&&!isTrunk(ground):[GRASS,SOIL,MOSS,SAND,ROCK].includes(ground);
  if(y===BOTTOM||!rooted)return {reason:'地面に生えた木が必要'};
  let remaining=0;
  while(remaining<=24&&get(x,y+remaining,z)===base.id){
    const key=index(x,y+remaining,z);
    if(changes.has(key)||burning.has(key)||protectedCell([x,y+remaining,z]))return {reason:'設置物・部品・火を確認'};
    remaining++;
  }
  const height=record?.height??remaining;
  if(height<2||height>24||!naturalCrown(get(x,y+height,z))||changes.has(index(x,y+height,z)))
    return {reason:'天然の樹冠が必要'};
  if(record){
    if(remaining!==height-record.cut||!stumpSpace(record))return {reason:'幹の上を空けてください'};
    if(remaining===1)return {reason:'再生まで'+Math.ceil(regrowSeconds-record.age)+'秒'};
  }
  return {x,y:y+remaining-1,z,id:base.id,key:base.key,height,remaining:remaining-1};
}
function cutTimber(d){
  const t=treeTarget(d);
  if(t.reason)return;
  gatherBlock(d,t);
  stumps.set(t.key,{key:t.key,height:t.height,cut:t.height-t.remaining,age:0});
}
function stumpSpace(s){
  const [x,y,z]=cellAt(s.key);
  for(let i=s.height-s.cut;i<s.height;i++){
    const p=[x,y+i,z];
    if(get(...p)!==AIR||changes.get(index(...p))!==AIR||protectedCell(p))return false;
  }
  return true;
}
function validStump(s){
  if(!s||!validKey(s.key)||
     !Number.isInteger(s.height)||s.height<2||s.height>24||
     !Number.isInteger(s.cut)||s.cut<1||s.cut>=s.height||!Number.isFinite(s.age))return false;
  const [x,y,z]=cellAt(s.key);
  if(!naturalCrown(get(x,y+s.height,z))||changes.has(index(x,y+s.height,z)))return false;
  for(let i=0;i<s.height-s.cut;i++)
    if(!isTrunk(get(x,y,z))||get(x,y+i,z)!==get(x,y,z)||changes.has(index(x,y+i,z)))return false;
  return true;
}
function restoreStumps(rows){
  if(!Array.isArray(rows))return;
  for(const s of rows)if(validStump(s))stumps.set(s.key,{key:s.key,height:s.height,cut:s.cut,age:clamp(s.age,0,regrowSeconds)});
}
function growStumps(dt){
  for(const [key,s] of stumps){
    s.age=Math.min(regrowSeconds,s.age+dt);
    if(s.age<regrowSeconds)continue;
    if(!validStump(s)){stumps.delete(key);continue;}
    const [x,y,z]=cellAt(key);
    if(!stumpSpace(s)||!solid(get(x,y-1,z)))continue;
    let blocked=false;
    for(let i=0;i<s.height;i++){
      const p=[x,y+i,z];
      if(burning.has(index(...p))||protectedCell(p)||overlaps(...p)||takenNode(p)||
         occupiedByStock(p)||occupiedByStock(shiftCell(p,1,-1))){blocked=true;break;}
    }
    if(blocked)continue;
    for(let i=s.height-s.cut;i<s.height;i++){
      setBlock(x,y+i,z,get(x,y,z));
      // Back to the original generated map: leave no player-built log behind.
      changes.delete(index(x,y+i,z));
    }
    if(typeof invalidate==='function')invalidate(x,z);
    stumps.delete(key);
  }
}

// As in hand planting, one unit is both seed and produce. The seed store
// is separate from the current harvest, even when the two items match.
const seedType=d=>d.seedId??WHEAT;
const seedCapacity=9;
function selectSeed(d,id){
  if(d.id!==FARM||!Number.isInteger(id)||!plant[id]||freightMass(d))return false;
  d.seedId=id;d.workTime=0;return true;
}
function acceptsSeed(d,id){
  return d.id===FARM&&id===seedType(d)&&(d.seeds||0)<seedCapacity;
}
function receiveSeed(d,id){
  if(!acceptsSeed(d,id))return false;
  d.seeds=(d.seeds||0)+1;return true;
}
function supplySeeds(d){
  const id=seedType(d),n=Math.min(inventory[id],seedCapacity-(d.seeds||0));
  inventory[id]-=n;d.seeds=(d.seeds||0)+n;return n;
}
function restoreSeeder(d,state){
  if(!selectSeed(d,state.seedId??WHEAT))return;
  d.seeds=Number.isInteger(state.seeds)?clamp(state.seeds,0,seedCapacity):0;
  d.till=state.till===true;
}
// Three rows opposite the outlet. Reach over the centre, then to either
// side. A solid obstacle or partition stops that reach, even on a corner.
function fieldReach(from,face){
  const p=waterNext(from,face);
  if(!inside(...p)||!canReachSoil(from,face)||solid(get(...p))||get(...p)===WATER)return null;
  return p;
}
function canReachSoil(p,face){
  return !details.panels.has(gridSide(p,face<4?0:2,face===2||face===4));
}
function scanField(d){
  const state={open:[],ready:[],growing:0,other:0,grass:0,wait:Infinity};
  const dir=mainExit(d)^1,side=sortExit(d);
  let centre=pointOf(d);
  for(let row=0;row<3;row++){
    centre=fieldReach(centre,dir);
    if(!centre)break;
    for(const pos of [centre,fieldReach(centre,side),fieldReach(centre,side^1)]){
      if(!pos)continue;
      const [x,y,z]=shiftCell(pos,1,-1);
      if(y<=BOTTOM||details.panels.has(gridKey(1,pos)))continue;
      const id=get(x,y,z),key=index(x,y,z),c=crops.get(key);
      if(id===GRASS){
        if(protectedCell([x,y,z])||protectedCell(pos))continue;
        if(!d.till){state.grass++;continue;}
      }else if(!sowable(id)||get(...pos)!==AIR)continue;
      if(c){
        if(!c.paid||c.id!==seedType(d)){state.other++;continue;}
        const left=plant[c.id].seconds-c.age;
        if(left<=0)state.ready.push(c);
        else{state.growing++;state.wait=Math.min(state.wait,Math.ceil(left/cropRate(c)));}
      }else state.open.push({x,y,z,id,key});
    }
  }
  return state;
}
function fieldStatus(d,f){
  if(f.ready.length)return '収穫待ち '+f.ready.length+'株';
  if(f.open.length&&d.seeds)return '種まき中';
  if(f.growing)return '収穫まで'+f.wait+'秒';
  if(f.open.length)return materials[seedType(d)][0]+'の種待ち';
  if(f.grass)return '草地を耕してください';
  return f.other?'別の作物・無償株を保護':'畑の位置を確認';
}
function tendField(d){
  const f=scanField(d),c=f.ready[0];
  if(c){
    // Replant one in the same cell before exposing the remainder to freight.
    c.age=0;d.parcel=c.id;d.extra=cropYield(c)-2;c.pollinated=false;d.travel=0;d.blocked=false;
    return;
  }
  if(!d.seeds||!f.open.length)return;
  const {x,y,z,id,key}=f.open[0];
  if(id===GRASS){
    setBlock(x,y,z,SOIL);
    if(grassOrFlower(get(x,y+1,z)))setBlock(x,y+1,z,AIR);
    if(typeof invalidate==='function')invalidate(x,z);
    d.parcel=HEMP;d.travel=0;d.blocked=false;
  }
  d.seeds--;
  crops.set(key,{x,y,z,id:seedType(d),age:0,paid:true});
}
