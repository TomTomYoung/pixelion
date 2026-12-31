'use strict';
// A cart owns exactly one cell and chest. The draw pose eases between committed cells.
let hauling=null;
const cartRadius=.22;
function cartPose(d){
  const h=hauling?.key===d.key?hauling:null,back=h?.duration?h.delay/h.duration:0;
  const pos=[d.x,d.y,d.z].map((v,i)=>v+(back?(h.start[i]-v)*back:0)+(i===1?0:.5));
  return {pos,angle:(d.angle||0)-back/cartRadius,yaw:h?.yaw||0};
}
const haulable=a=>a?.bond&&!a.growth&&!a.gone&&[3,7].includes(a.species);
function cartTeam(d){
  return herd.filter(a=>haulable(a)&&Math.hypot(a.x-d.x-.5,a.y-d.y,a.z-d.z-.5)<=5
    &&clearSight([d.x+.5,d.y+.52,d.z+.5],foodCentre(a),'person'))
    .sort((a,b)=>b.species-a.species||foodDistance(a)-foodDistance(b));
}
function tiedDown(d){
  const p=[d.x,d.y,d.z],s=boxSlots(p),owner=cellParent(p);
  return s.faces.some(k=>details.panels.get(k)?.parent===owner)||
    ['edges','points'].some(g=>s[g].some(k=>details[g].get(k)?.parents.has(owner)));
}
function unhitch(){
  const animal=herd[hauling?.team];
  if(animal)orderStock(animal,'stay');
  hauling=null;
}
function hitch(key,team=-1){
  const d=devices.get(key),a=herd[team];
  if(!d||d.id!==CART||tiedDown(d)||!solid(get(d.x,d.y-1,d.z))||
    (team!==-1&&!cartTeam(d).includes(a)))return false;
  unhitch();
  hauling={key,team,delay:0};
  if(a)orderStock(a,'follow');
  return true;
}
function restoreCart(saved){
  hauling=null;
  if(blockAt(saved?.key)===CART&&Number.isInteger(saved.team)&&(saved.team===-1||haulable(herd[saved.team])))
    hauling={key:saved.key,team:saved.team,delay:0};
}
function rollCart(dt){
  if(!hauling)return;
  const d=devices.get(hauling.key),animal=herd[hauling.team],goal=animal||player;
  if(!d||d.id!==CART){unhitch();return;}
  hauling.delay=Math.max(0,hauling.delay-dt);
  if(hauling.delay||animal&&animal.order!=='follow')return;
  const start=[d.x,d.y,d.z],dist=n=>Math.hypot(goal.x-n[0]-.5,goal.y-n[1],goal.z-n[2]-.5);
  if(dist(start)<=1.65||dist(start)>30||tiedDown(d)||solid(get(d.x,d.y+1,d.z)))return;
  // A handcart needs level ground. A draft animal can climb a single step.
  const next=foodNeighbors(start).filter(n=>(animal||n[1]===d.y)&&dist(n)<dist(start)&&get(...n)===AIR&&
    solid(get(n[0],n[1]-1,n[2]))&&!crops.has(index(n[0],n[1]-1,n[2]))&&!overlaps(...n)&&
    !occupiedByStock(n)&&!takenNode(n)).sort((a,b)=>dist(a)-dist(b))[0];
  if(!next)return;
  const key=index(...next),cargo=chests.get(d.key),team=hauling.team;
  hauling=null;
  setBlock(...start,AIR);setBlock(...next,CART);
  if(cargo)chests.set(key,cargo);
  const duration=animal?(animal.species===7?.16:.25):.32;
  hauling={key,team,delay:duration,duration,start,yaw:Math.atan2(next[2]-start[2],start[0]-next[0]),angle:(d.angle||0)+1/cartRadius};
  devices.get(key).angle=hauling.angle;
}
