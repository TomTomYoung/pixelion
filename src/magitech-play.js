'use strict';
const magState={home:new Set(),learned:new Set(),returnKey:null};
const magFixtures=new Map();
function saveMagitech(){
  return {home:[...magState.home],learned:[...magState.learned],returnKey:magState.returnKey};
}
function loadMagitech(save){
  const p=magState;
  p.home.clear();p.learned.clear();p.returnKey=null;
  if(!planet?.realms||!save)return;
  for(const [key,allowed] of [['home',magitech.parts],['learned',new Set(magitech.ids)]]){
    if(Array.isArray(save[key]))for(const id of save[key])if(allowed.has(id))p[key].add(id);
  }
  if(Number.isSafeInteger(save.returnKey)&&magFixtures.get(save.returnKey)===magitech.gate)p.returnKey=save.returnKey;
}
function magKnown(id){
  return (civilItem(id)?realmProgress.learned:magItem(id)?magState.learned:magState.home).has(id);
}
function magNearby(id){
  for(const [key,t] of magFixtures){
    if(t!==id)continue;
    const [x,y,z]=cellAt(key);
    if(Math.hypot(x+.5-player.x,y+.5-player.y,z+.5-player.z)<=6&&get(x,y,z)===id)return true;
  }
  return false;
}
function magPower(n){
  for(const b of [6,7])if(realmProgress.power[b]+1e-8<n)return civilizations.worlds[b].energy+'が不足。画面を閉じて魔導機関の6マス以内で回復';
  return '';
}
function spendMagPower(n){
  for(const b of [6,7])realmProgress.power[b]=Math.max(0,realmProgress.power[b]-n);
}
function magProblem(id){
  const d=magItem(id);
  if(!planet?.realms||!d||vessel?.flying||sailing)return '星別文明の世界で下船して開発してください';
  if(free)return 'クリエイトでは設備を直接選べます';
  for(const k of d.requires)if(!magKnown(k))return (magitech.parts.has(k)?'母星で':'')+materials[k][0]+'を先に製作';
  if(d.station&&!magKnown(d.station))return '魔導組立台を先に開発';
  if(d.station&&!magNearby(d.station))return '魔導組立台を6マス以内に設置';
  for(const [k,n] of d.cost)if(inventory[k]<n)return materials[k][0]+'が不足';
  return magPower(d.energy);
}
function magCraft(id){
  const reason=magProblem(id);if(reason)return reason;
  const d=magItem(id);
  for(const [k,n] of d.cost)inventory[k]-=n;
  spendMagPower(d.energy);inventory[id]+=d.output;
  magState.learned.add(id);
  if(d.block)equip(id);
  return '';
}
// Reserve each shared component once across the whole tree. Existing builds
// count for research even if they are deployed rather than in the backpack.
function magPlan(){
  const need=new Map(),tech=new Set();
  let next,energy=0;
  for(const id of magitech.ids.slice().reverse()){
    const d=magItem(id);
    const count=Math.max(magKnown(id)?0:1,Math.ceil(((need.get(id)||0)-inventory[id])/d.output));
    need.delete(id);
    if(!count)continue;
    next=id;energy+=d.energy*count;
    for(const [k,n] of d.cost)need.set(k,(need.get(k)||0)+count*n);
    for(const k of d.requires)if(!magItem(k)&&!magKnown(k))tech.add(k);
  }
  const missing=[...need].map(([i,n])=>[i,n-inventory[i]]).filter(([,n])=>n>0);
  return {missing,tech:[...tech],next,energy};
}
function magHit(hit){
  return planet?.realms&&magItem(hit?.id)?.block&&get(hit.x,hit.y,hit.z)===hit.id&&
    toolReach([hit.x,hit.y,hit.z])&&!vessel?.flying&&!sailing;
}
function useMagitech(hit){
  if(!magHit(hit))return '設備の近くで操作してください';
  const id=hit.id,m=magitech;
  if(free)return 'サバイバルで使用できます';
  if(!magKnown(id))return materials[id][0]+'の開発が必要です';
  const cost=new Map([[m.garden,8],[m.repair,12],[m.charger,15],[m.vault,18]]).get(id);
  if(!cost)return '三文明工房で確認できます';
  const error=magPower(cost);if(error)return error;
  if(id===m.garden){
    if(player.food>=100&&player.water>=100)return '水分と食料は満タンです';
    replenish({water:50,food:50});
  }else if(id===m.repair){
    const tool=heldTool();
    if(!workTools[tool]||!inventory[tool]||toolLife(tool)>=workTools[tool].life)return '消耗した作業道具を手に持ってください';
    moveWear(inventory,null,tool,1);
  }else if(id===m.charger){
    let nearest,best=6;
    for(const d of devices.values()){
      if(d.id!==SHIP_CELL||d.charge>=CELL_MAX)continue;
      const r=Math.hypot(hit.x-d.x,hit.y-d.y,hit.z-d.z);
      if(r<=best){nearest=d;best=r;}
    }
    if(!nearest)return '6マス以内に充電できる船内電源がありません';
    nearest.charge=Math.min(CELL_MAX,(nearest.charge||0)+120);
  }else if(id===m.vault){
    if(realmProgress.freeze>0)return 'すでに時間を保護しています';
    realmProgress.freeze=120;
  }
  spendMagPower(cost);
  return '';
}
// Starting on either colony must not permanently cut off home technology.
// These arrivals use normal safe landing checks and preserve the chosen spawn.
function magSurvey(){
  return planet?.realms&&realmProgress.origin&&magitech.finals.every(magKnown);
}
function surveyTravel(){
  if(!magSurvey()||vessel?.flying||sailing||inChair())return false;
  return planet.zone(player.x)===0?realmLanding(realmProgress.origin):!!realmHere()&&landMother();
}
function magTransit(hit,body){
  if(!magHit(hit)||hit.id!==magitech.gate||(!free&&!magKnown(hit.id)))return '開発した三界星門の近くで操作してください';
  if(![0,6,7].includes(body)||planet.zone(player.x)===body)return '別の星を選んでください';
  const error=magPower(20);if(!free&&error)return error;
  if(!(body?realmLanding(body):landMother()))return '移動先の足場を確認してください';
  if(!free){
    spendMagPower(20);
    magState.returnKey=index(hit.x,hit.y,hit.z);
  }
  return '';
}
function magReturn(){
  const key=magState.returnKey;
  if(free||magFixtures.get(key)!==magitech.gate||blockAt(key)!==magitech.gate||sailing||vessel?.flying||inChair())return false;
  const [x,y,z]=cellAt(key);
  for(const [u,v] of [[0,1],[0,-1],[1,0],[-1,0],[0,0]]){
    const a=x+u,b=z+v,c=y+Number(!u&&!v);
    if(!inside(a,c,b)||!solid(get(a,c-1,b))||get(a,c,b)===WATER||collides(a+.5,c,b+.5))continue;
    Object.assign(player,{x:a+.5,y:c,z:b+.5,vy:0,grounded:true,fly:false});
    seated=stepMotion=bobber=null;knockX=knockZ=dashTime=0;realmProgress.focus=null;
    magState.returnKey=null;scoutSites();return true;
  }
  return false;
}
