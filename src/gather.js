'use strict';
// Gatherers produce a physical parcel. Only its successful handoff (or
// manual recovery) frees the machine to remove another world resource.
const drillDepths=[8,32,0];
const drillLimit=d=>d.depth??8;
const drillingStone=new Set([...miningMaterials[STEEL_PICK],...miningMaterials[HORN_PICK]]);
const gatherPeriod=d=>2;
function protectedCell(pos){
  if(!details.panels.size&&!details.edges.size&&!details.points.size)return false;
  const slots=boxSlots(pos);
  return slots.faces.some(k=>details.panels.has(k))||slots.edges.some(k=>details.edges.has(k))||
    slots.points.some(k=>details.points.has(k));
}
function drillTarget(d){
  const {x,z}=d,limit=drillLimit(d),bottom=limit?Math.max(BOTTOM+1,d.y-limit):BOTTOM+1;
  for(let y=d.y-1;y>=bottom;y--){
    const key=index(x,y,z),id=blocks[key];
    if(id===WATER)return {reason:'水に到達'};
    if(details.panels.has(gridSide([x,y,z],1,true)))return {reason:'仕切りあり'};
    if(id===AIR||grassOrFlower(id))continue;
    if(changes.has(key)||crops.has(key)||burning.has(key))return {reason:'設置物・作物を保護'};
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
function runGatherer(d,dt){
  d.workTime=(d.workTime||0)+dt;
  if(d.workTime+1e-9<gatherPeriod(d))return;
  d.workTime=0;
  // Resolve again at completion. Earlier stations may have changed this cell.
  const target=drillTarget(d);
  if(!target.reason)gatherBlock(d,target);
}
function gatherStatus(d){
  if(d.parcel)return d.blocked?'搬出待ち':'搬出中';
  return drillTarget(d).reason||'掘削中 '+Math.floor((d.workTime||0)/gatherPeriod(d)*100)+'%';
}
function saveGatherer(d){
  return {depth:d.depth,workTime:d.workTime};
}
function restoreGatherer(d,r){
  const state=r.gather||{};
  d.paused=r.paused!==false;
  if(drillDepths.includes(state.depth))d.depth=state.depth;
  if(drillingStone.has(r.parcel)){
    d.parcel=r.parcel;
    d.travel=Number.isFinite(r.travel)?clamp(r.travel,0,parcelSeconds):0;
  }else if(Number.isFinite(state.workTime))d.workTime=clamp(state.workTime,0,gatherPeriod(d));
}
