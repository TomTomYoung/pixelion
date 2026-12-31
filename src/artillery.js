'use strict';
// The sight and the actual round share the same swept-segment collision test.
const pieceStyles={
  [FIELD_GUN]:{low:-10,high:40,angle:8,speed:23},
  [MORTAR]:{low:45,high:85,angle:60,speed:18}
};
const pieces={};
for(const id of rangedSets.cannon.ids){
  pieces[id]={...pieceStyles[rangedBase(id)],wait:rangedItems[id].delay};
}
// A placed copy belongs to the device, including when its hull moves.
// Missing condition in an old save means full life. Zero is a broken copy.
function pieceLife(d){
  return d.condition??rangedItems[d.id].life;
}
function mountPiece(d){
  d.condition=free?rangedItems[d.id].life:toolLife(d.id);
  if(!free)moveWear(inventory,null,d.id,1);
  train(d).yaw=bearing(player.yaw*360/TAU);
}
function packPiece(d){
  const id=d.id,left=pieceLife(d);
  if(!left){
    brokenTools.set(id,(brokenTools.get(id)||0)+1);
    return;
  }
  inventory[id]++;
  if(left<rangedItems[id].life)addWorn(inventory,id,[left]);
}
function pieceRepairQuote(d){
  if(free||!isCannon(d?.id)||devices.get(d.key)!==d)return null;
  const left=pieceLife(d),life=rangedItems[d.id].life;
  if(left===life)return null;
  const parts=repairParts(d.id,!left);
  return {left,life,parts,ready:parts.every(m=>inventory[m]>0)};
}
function repairPiece(d){
  const quote=pieceRepairQuote(d);
  if(!quote?.ready)return false;
  for(const m of quote.parts)inventory[m]--;
  d.condition=quote.life;
  return true;
}
const compassNames=['北','北東','東','南東','南','南西','西','北西'];
function bearing(v){return (Math.round(v)%360+360)%360;}
function train(d){
  return d.aim??={yaw:0,angle:pieces[d.id].angle,round:CANNON_BALL,wait:0};
}
function savePieces(){
  return [...devices.values()].filter(d=>isCannon(d.id)).map(d=>[d.key,d.id,train(d),pieceLife(d)]);
}
function loadPieces(data){
  if(!Array.isArray(data))return;
  for(const row of data){
    if(!Array.isArray(row))continue;
    const [key,id,s,left]=row,d=devices.get(key),p=pieces[id];
    if(!s||!p||!d||d.id!==id)continue;
    if(Number.isInteger(left)&&left>=0&&left<=rangedItems[id].life)d.condition=left;
    const a=train(d);
    if(Number.isFinite(s.yaw))a.yaw=bearing(s.yaw);
    if(Number.isFinite(s.angle))a.angle=clamp(Math.round(s.angle),p.low,p.high);
    if(shellRound(s.round))a.round=s.round;
    if(Number.isFinite(s.wait))a.wait=clamp(s.wait,0,p.wait);
  }
}
function shell(d){
  const a=train(d),spec=pieces[d.id],dir=look(a.yaw*TAU/360,a.angle*TAU/360);
  return {id:a.round,cannon:d.id,p:[d.x+.5,d.y+.68,d.z+.5],v:dir.map(x=>x*spec.speed),life:7,paid:!free};
}
function previewShell(d){
  const b=shell(d),start=b.p,path=[[0,0]];
  let h=null,range=0;
  for(let n=1;n<=840;n++){
    h=stepProjectile(b,1/120);
    const end=h||!inside(...b.p.map(Math.floor))||n===840;
    if(n%6===0||end){
      range=Math.hypot(b.p[0]-start[0],b.p[2]-start[2]);path.push([range,b.p[1]-start[1]]);
    }
    if(end)break;
  }
  const name=!h?'島の外':h.panel?panelKinds[details.panels.get(h.panel).kind]:
    h.actor?h.actor.beast?h.actor.beast.name:h.actor.species!==undefined?gameSpecies[h.actor.species][0]:foodTypes[h.actor.kind]||'生き物':materials[h.id][0];
  return {path,range,h,name};
}
function firePiece(d){
  if(!isCannon(d?.id)||d!==devices.get(d.key))return false;
  const a=train(d);
  if(a.wait>0||(!free&&(!pieceLife(d)||!inventory[a.round])))return false;
  const b=shell(d);
  if(!free){inventory[a.round]--;d.condition=pieceLife(d)-1;}
  flights.push(b);a.wait=pieces[d.id].wait;
  flash(b.p.map((x,i)=>x+b.v[i]*.62/pieces[d.id].speed),b.id,.45);
  return true;
}
function quarryHit(h){
  if(!Number.isInteger(h.id))return 0;
  const centre=[h.x,h.y,h.z];
  const extractable=p=>inside(...p)&&p[1]>BOTTOM&&miningMaterials[PICK].includes(get(...p))&&
    !masteryBarrier(0,get(...p),true)&&
    !changes.has(index(...p))&&!carriesDetail(p)&&!crops.has(index(...p))&&!devices.has(index(...p));
  if(!extractable(centre))return 0;
  const cells=[centre];
  for(const offset of facesAround){
    const axis=offset.findIndex(Boolean),p=centre.map((x,i)=>x+offset[i]);
    if(extractable(p)&&details.allows(gridSide(centre,axis,offset[axis]>0),'bullet'))cells.push(p);
  }
  for(const p of cells){
    if(!free)inventory[get(...p)]++;
    setBlock(...p,AIR);
    if(typeof invalidate==='function')invalidate(p[0],p[2]);
  }
  return cells.length;
}
function impactShell(a,h){
  if(fieldAmmo[a.id])return fieldImpact(a,h);
  if(h.id===TARGET){flash(a.p,a.id,.65);return scoreShot(a,h);}
  if(h.panel){flash(a.p,a.id,.38);return panelKinds[details.panels.get(h.panel).kind]+'が砲弾を止めました';}
  if(a.id===QUARRY_BALL){
    const n=quarryHit(h);flash(a.p,a.id,n?1:.3);
    return n?'採掘 '+n+'マス'+(free?'':' ・ かばんに回収'):'天然の岩・鉱石だけを採掘します';
  }
  const len=Math.hypot(...a.v),p=a.p.map((v,i)=>v-.008*a.v[i]/len);
  flash(p,a.id,2.5);
  let count=0;
  for(const o of [...herd,...foodActors]){
    if(o.gone||o.bond)continue;
    const pos=foodCentre(o),distance=Math.hypot(...pos.map((x,i)=>x-p[i]));
    if(o!==h.actor&&(distance>2.5||!clearSight(p,pos,'bullet')))continue;
    if(o.tofu)armTofu(o);
    else if(o.species!==undefined)hunt(o,o===h.actor?12:Math.max(1,Math.ceil(9*(1-distance/2.5))));
    else{o.scared=1.15;o.fearX=p[0];o.fearZ=p[2];o.pause=0;}
    count++;
  }
  return count?'衝撃砲弾 ・ '+count+'体に命中':'衝撃砲弾が着弾しました';
}
