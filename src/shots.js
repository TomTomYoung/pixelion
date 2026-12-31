'use strict';
// The counter measures how many shots remain before the next rest.
// Round items are only debited at the moment of firing.
const gunStyles={
  [MATCH_GUN]:{speed:42,damage:8,count:1},
  [REPEATER]:{speed:48,damage:5,count:5}
};
const gunSpecs={};
for(const id of rangedSets.gun.ids){
  gunSpecs[id]={...gunStyles[rangedBase(id)],delay:rangedItems[id].delay};
}
let chosenRound=SPARK_SHOT;
const locks=new Map(),sparks=[];
function loadShots(state){
  chosenRound=gunRound(state?.ammo)?state.ammo:SPARK_SHOT;
  locks.clear();sparks.length=0;
  for(const id of rangedSets.gun.ids){
    const p=gunSpecs[id],q=state?.locks?.[id];
    locks.set(id,{fired:Number.isInteger(q?.fired)?clamp(q.fired,0,p.count-1):0,
      delay:Number.isFinite(q?.delay)?clamp(q.delay,0,p.delay):0});
  }
}
function saveShots(){return {ammo:chosenRound,locks:Object.fromEntries(locks)};}
function tickShots(dt){
  for(const q of locks.values())q.delay=Math.max(0,q.delay-dt);
  for(let i=sparks.length-1;i>=0;i--)if((sparks[i].life-=dt)<=0)sparks.splice(i,1);
}
function selectRound(cycle=false){
  const ids=gunAmmoIds.filter(i=>free||inventory[i]>0);
  if(!ids.length)return 0;
  if(cycle||!ids.includes(chosenRound))chosenRound=ids[(ids.indexOf(chosenRound)+1)%ids.length];
  return chosenRound;
}
function gunLabel(id){
  const q=locks.get(id),p=gunSpecs[id],round=selectRound();
  if(!round)return '弾切れ ・ かばん → 銃・砲';
  const name=materials[round][0]+' × '+(free?'∞':inventory[round]);
  return name+'　'+(q.delay>0?(q.fired?'次弾 ':'装填 ')+(Math.ceil(q.delay*10)/10).toFixed(1)+'秒':p.count>1?'連射 '+(p.count-q.fired)+'発':'発射可');
}
function flash(p,id,size=.28){
  sparks.push({p:[...p],id,size,life:.32});
  if(sparks.length>32)sparks.shift();
}
function fireGun(id){
  if(!isGun(id)||id!==heldTool())return '';
  const q=locks.get(id),spec=gunSpecs[id];
  if(q.delay>0)return '';
  const ammo=selectRound();
  if(!ammo)return '弾切れ ・ かばんの「銃・砲」で弾を作れます';
  if(!free)inventory[ammo]--;
  const dir=look(player.yaw,player.pitch),p=eyePos();
  const shot={id:ammo,p,v:dir.map(n=>n*spec.speed),life:3,paid:!free,gun:id};
  flights.push(shot);flash(p.map((x,i)=>x+dir[i]*.48),ammo,.09);
  q.fired=(q.fired+1)%spec.count;q.delay=(q.fired?.25:spec.delay)/useRate(id);
  return useReport(id,materials[id][0]+' ・ '+materials[ammo][0]+'　'+(free?'∞':'残り '+inventory[ammo]+'発'));
}
function scoreShot(a,h){
  const coords=[h.x,h.y,h.z],axis=coords.findIndex((x,i)=>x!==h.adj[i]);
  const d=Math.hypot(...a.p.map((v,i)=>i===axis?0:v-coords[i]-.5));
  const score=Math.max(1,10-Math.floor(18*d));
  bestScore=Math.max(score,bestScore);
  if(a.paid)inventory[a.id]++;
  return score+'点　最高 '+bestScore+'点　'+(isArrow(a.id)?'矢':'弾')+'を返却';
}
function impactGun(a,h){
  if(fieldAmmo[a.id])return fieldImpact(a,h);
  flash(a.p,a.id);
  if(h.id===TARGET)return scoreShot(a,h);
  if(h.panel)return panelKinds[details.panels.get(h.panel).kind]+'で弾が止まりました';
  const o=h.actor,cold=a.id===FROST_SHOT;
  if(o?.tofu){
    if(cold){o.fuse=0;o.chill=12;return '豆腐を12秒冷却しました';}
    return armTofu(o)?'豆腐が点火しました！':'豆腐に命中';
  }
  if(o?.species!==undefined)return hunt(o,cold?2:gunSpecs[a.gun].damage);
  if(o){
    if(!o.bond){o.scared=1.15;o.fearX=player.x;o.fearZ=player.z;o.pause=0;}
    return '寿司に命中';
  }
  if(cold){
    if(hearths.includes(h.id)&&fires.has(heatKey(h)))fireState(h,false);
    coolArea(h);return '着弾点を冷却しました';
  }
  return '';
}
