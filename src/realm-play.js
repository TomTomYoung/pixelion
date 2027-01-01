'use strict';
// Progress belongs to the universe. Materials travel as normal inventory.
// A workstation must exist at the time of a craft, even if its menu was open.
const realmProgress={learned:new Set(),power:{6:40,7:40},focus:null,freeze:0};
const realmHere=()=>planet?.realms&&civilizations.worlds[planet.zone(player.x)];
const realmFixtures=new Map();
function loadRealms(save){
  loadMagitech(save?.magitech);
  const state=realmProgress;
  state.learned.clear();state.focus=null;state.freeze=0;state.returnGate=null;state.origin=0;state.job=null;
  for(const body of [6,7]){
    const n=save?.power?.[body];state.power[body]=Number.isFinite(n)?clamp(n,0,100):40;
  }
  loadWorkshops(null);
  if(!planet?.realms||!save)return;
  if(save.origin===6||save.origin===7)state.origin=save.origin;
  if(Number.isSafeInteger(save.returnGate)&&validKey(save.returnGate))state.returnGate=save.returnGate;
  if(Array.isArray(save.learned))for(const id of save.learned){
    if(Number.isInteger(id)&&civilItem(id)?.cost)state.learned.add(id);
  }
  const job=save.job;
  if(job&&canAutomate(civilItem(job.id))&&state.learned.has(job.id)&&Number.isInteger(job.left)&&job.left>=1&&job.left<=5){
    state.job={id:job.id,left:job.left,seconds:Number.isFinite(job.seconds)?clamp(job.seconds,0,2):0};
  }
  loadWorkshops(save.workshops);
  if(Number.isInteger(save.focus)&&civilItem(save.focus)?.raw)state.focus=save.focus;
  if(Number.isFinite(save.freeze))state.freeze=clamp(save.freeze,0,120);
}
function saveRealms(){
  if(!planet?.realms)return;
  const {learned,power,focus,freeze}=realmProgress;
  return {learned:[...learned],magitech:saveMagitech(),workshops:realmProgress.workshops,power,focus,freeze,job:realmProgress.job,origin:realmProgress.origin,returnGate:realmProgress.returnGate};
}
function trackFixture(key,id){
  const a=realmProgress.workshops;
  if(a?.bud?.key===key)a.bud=null;
  if(magItem(id)?.block)magFixtures.set(key,id);else magFixtures.delete(key);
  const d=civilItem(id);
  if(d?.block&&!d.raw)realmFixtures.set(key,id);
  else realmFixtures.delete(key);
}
function nearFixture(test,accept=()=>true){
  for(const [key,id] of realmFixtures){
    if(!test(civilItem(id)))continue;
    const [x,y,z]=cellAt(key);
    if(Math.hypot(x+.5-player.x,y+.5-player.y,z+.5-player.z)<=6&&get(x,y,z)===id&&accept(x,y,z))return true;
  }
  return false;
}
function realmCycle(dt){
  if(!planet?.realms||free||!Number.isFinite(dt)||dt<=0)return;
  const w=realmHere(),p=realmProgress;
  p.freeze=Math.max(0,p.freeze-dt);
  if(magKnown(magitech.motor)&&magNearby(magitech.motor))for(const body of [6,7])p.power[body]=Math.min(100,p.power[body]+dt*4);
  if(w?.body===6&&p.workshops.bud)growRunePlant(dt);
  if(w?.body===7&&p.workshops.circuit)advanceCircuit(dt);
  if(w?.body===7&&p.job)advanceAssembly(dt);
  if(!w||p.power[w.body]>=100)return;
  const night=skyHour()<6||skyHour()>=18;
  const near=nearFixture(d=>d.body===w.body&&d.slot===28);
  // Moonlight restores mana even without a station. The industrial world
  // needs batteries or a nearby collector, with best efficiency in daylight.
  const rate=w.magic?(night?1:.4)+(near?2:0):near?(night?.5:3):0;
  p.power[w.body]=Math.min(100,p.power[w.body]+dt*rate);
}
function orderProblem(id,batch=workshopYield(civilItem(id))){
  const d=civilItem(id),w=realmHere();
  if(!d?.cost||!w||d.body!==w.body)return 'この星の現地で開発できます';
  if(free)return '';
  const missing=d.requires.find(i=>!realmProgress.learned.has(i));
  if(missing)return materials[missing][0]+'を先に開発';
  if(d.station&&!nearFixture(t=>t.id===d.station))return materials[d.station][0]+'を6マス以内に設置';
  const need=d.cost.find(([k,n])=>inventory[k]<n);
  if(need)return materials[need[0]][0]+'が不足';
  if(realmProgress.power[d.body]+1e-8<batch.power)return w.energy+'が不足';
  return '';
}
// Reserve shared intermediates once, then round up to whole production
// batches. Discovery is mandatory even when a traded item is already owned.
function civilForecast(s){
  const need=new Map(),runs=new Map(),prior=new Set();
  const w=civilizations.worlds[civilItem(s.made[0]).body];
  let energy=0,station=false,next;
  for(let i=s.made.length-1;i>=0;i--){
    const id=s.made[i],d=civilItem(id);
    const batch=workshopYield(d),missing=(need.get(id)||0)-inventory[id];
    const n=Math.max(realmProgress.learned.has(id)?0:1,Math.ceil(missing/batch.output));
    if(!n)continue;
    runs.set(id,n);energy+=n*batch.power;next=id;
    for(const [k,q] of d.cost)need.set(k,(need.get(k)||0)+q*n);
    for(const k of d.requires)if(!realmProgress.learned.has(k))prior.add(k);
    if(d.station&&!station){
      station=true;
      if(!nearFixture(t=>t.id===d.station))need.set(d.station,1);
    }
  }
  const materialsNeeded=s.raw.concat(w.common).map(id=>[id,(need.get(id)||0)-inventory[id]]).filter(([,q])=>q>0);
  const external=[...prior].filter(id=>civilItem(id).school!==s.index);
  const reserve=w.schools.reduce((n,t)=>n+inventory[t.made[18]],runs.get(s.made[18])||0);
  const extra=Math.max(0,Math.ceil((energy-realmProgress.power[w.body])/40)-reserve);
  return {next,energy,extra,external,materialsNeeded};
}
function payCivilOrder(d,batch,from=inventory,to=inventory){
  for(const [k,n] of d.cost)from[k]-=n;
  realmProgress.power[d.body]=Math.max(0,realmProgress.power[d.body]-batch.power);
  to[d.id]+=batch.output;
  realmProgress.learned.add(d.id);
}
function realmCraft(id,source){
  const d=civilItem(id),batch=workshopYield(d),reason=orderProblem(id,batch);
  if(reason)return reason;
  if(!free){
    const error=workshopCheck(d,source);
    if(error)return error;
    payCivilOrder(d,batch);
    if(localProcess(d)&&d.magic)circulateRune(d,source);
  }
  if(d.block){
    const empty=belt.indexOf(AIR);
    if(empty>=0&&!belt.includes(id))chosen=empty;
    equip(id);
  }
  return '';
}
// A seed is spent only after finding two unoccupied floor cells. The new
// deposit is a normal world edit, not a grant to the inventory.
function bloomCrystal(id){
  const d=civilItem(id),p=realmProgress;
  if(free||!d?.raw||!d.magic||d.school<0||!realmHere()?.magic)return 'ルミナの分野別の天然素材を選んでください';
  if(!inventory[id])return d.name+'が1個必要です';
  if(p.power[6]<12)return '魔力が12必要です';
  const altar=realmHere().schools[d.school].made[6],count=skyHour()<6||skyHour()>=18?3:2;
  let cells;
  nearFixture(t=>t.id===altar,(x,y,z)=>{
    const open=[[1,0],[-1,0],[0,1],[0,-1]].map(([i,j])=>[x+i,y,z+j]).filter(pos=>{
      const floor=shiftCell(pos,1,-1);
      return inside(...pos)&&get(...pos)===AIR&&solid(get(...floor))&&!crops.has(index(...floor))&&
        !overlaps(...pos)&&!takenNode(pos)&&!occupiedByStock(pos)&&!occupiedByStock(floor)&&
        !boxSlots(pos).faces.some(k=>details.panels.has(k));
    });
    if(open.length<2)return false;
    cells=open.slice(0,count);return true;
  });
  if(!cells)return materials[altar][0]+'を6マス以内に置き、隣の床を2マス以上空けてください';
  inventory[id]--;p.power[6]-=12;
  for(const cell of cells)putRuneBlock(cell,id);
  return '';
}
function canAutomate(d){
  return d?.body===7&&!d.raw&&!d.block&&d.slot<18;
}
function assemblyProblem(id){
  const d=civilItem(id),w=realmHere();
  if(w?.body!==7)return 'ギアスで再開します';
  if(free||!canAutomate(d)||!realmProgress.learned.has(id))return '開発済みの部品を選んでください';
  const station=w.schools[d.school].made[6];
  if(!nearFixture(t=>t.id===station))return materials[station][0]+'を6マス以内に設置';
  return orderProblem(id,d)||(realmProgress.power[7]<d.power+1?'自動加工の電力が不足':'');
}
function startAssembly(id){
  if(realmProgress.job||realmProgress.workshops.circuit)return '自動加工は1件までです';
  const error=assemblyProblem(id);if(error)return error;
  realmProgress.job={id,left:5,seconds:0};
  return '';
}
function advanceAssembly(dt){
  const p=realmProgress,j=p.job;
  if(!j||!Number.isFinite(dt)||dt<=0||assemblyProblem(j.id))return;
  j.seconds+=dt;
  while(j.seconds>=2){
    if(assemblyProblem(j.id)){j.seconds=0;return;}
    // Existing five-batch orders keep their own price, output and timing.
    const d=civilItem(j.id);payCivilOrder(d,d);
    p.power[7]--;j.seconds-=2;
    if(!--j.left){p.job=null;return;}
  }
}
const civilRoles={
  6:'作業設備。設置して6マス以内で上級品を作る。R で開発を開く。',
  13:'発光する照明。壁や道に置くと周囲を照らす。',
  18:'使用するとこの星の動力を40回復する。',
  19:'食料を40、水分を35回復する。',
  20:'使用すると20秒間、移動速度が上がる。',
  21:'設置後 R で水分を40回復する。',
  22:'上に乗ると大きく跳躍する。C で停止。',
  23:'踏むと地上で2秒間加速する。',
  24:'設置後 R でこの分野の開発を開く。',
  26:'この分野の設計データを実行するための端末。',
  28:'設置すると6マス以内で動力を回復する。',
  29:'設置後 R でこの分野の素材を案内する。',
  34:'最終設備の部材。開発履歴を別分野の研究にも使う。'
};
const civilEffects=[
  ['星砂と月晶を各3個呼び出す','格子鋼と導電砂を各3個出力する'],
  ['HPを最大値の半分回復する','HPを最大値の半分回復する'],
  ['水分を全回復する','水分を全回復する'],
  ['火の力で霊脈岩を6個作る','熱成形で基礎合金を6個作る'],
  ['45秒間加速する','45秒間加速する'],
  ['120秒間、水分・食料を維持する','120秒間、水分・食料を維持する'],
  ['原料から4種類の建材を複製する','4種類の建材を自動成形する'],
  ['星見の原に戻る','鋼鉄の段丘に戻る'],
  ['魔力を全回復する','電力を全回復する'],
  ['食料を全回復する','食料を全回復する'],
  ['次の区切りの時刻まで進める','次の区切りの時刻まで進める'],
  ['手に持った作業道具の耐久を回復する','手に持った作業道具の耐久を回復する'],
  ['朝7時にする','朝7時にする'],
  ['今いる地域の鉱石4種を取り出す','今いる地域の鉱石4種を自動採掘する'],
  ['案内中の素材の産地に移動する','案内中の素材の産地に移動する'],
  ['この星の浮遊域に移動する','この星の磁気軌道区に移動する'],
  ['星間移動のための結晶を4個作る','星間移動のための結晶を4個作る']
];
function realmEffect(d){
  const w=civilizations.worlds[d.body];
  if(d.raw)return d.school<0?'各地の地下に分布。拠点の脇にも露出している。':w.schools[d.school].zone+'で採取できる。'+
    (d.slot===0?'石のつるはし・石斧の修理に使える。':d.slot===1?'壊れた石のつるはし・石斧の柄に使える。':'');
  const effect=civilEffects[d.school][+!d.magic];
  if(d.school===0&&d.slot===6)return d.magic?'星見の原に設置して R で丘を作るか、燐草を育てる。6マス以内で上級品を作れる。':'鋼鉄の段丘に設置して R で自動運転。西に原料箱、東に製品箱を接続できる。6マス以内で上級品を作れる。';
  if(!d.magic&&d.school===0&&d.slot===23)return '踏むと加速。精工組立台と収納箱の間に東西一直線に1〜4枚置くと材料や製品を自動搬送。';
  if(d.slot===30){
    const next=w.schools[(d.school+1)%w.schools.length],s=w.schools[d.school];
    return '他地域からは'+s.zone+'に戻る。'+materials[s.made[35]][0]+'を開発後、'+s.zone+'で設置して R で'+next.zone+'へ。'+w.energy+'を10使う。';
  }
  if(d.slot===35)return d.school===16?'設置後 R で相手の星へ渡航。文明画面から元の星へ帰還できる。':'設置後 R で'+effect;
  if(d.slot===31)return (d.magic?'詠唱して':'同分野の端末筐体の近くで実行し、')+effect;
  if(d.slot===28)return civilRoles[28]+'2台のうち1台は最終設備の材料。';
  if(d.slot===6)return civilRoles[6]+(d.magic?' 天然素材を選んで「結晶を育てる」で、祭壇の周囲に鉱脈を作る。':' 開発済みの基礎素材や制御部品を選ぶと、自動加工を予約できる。');
  if(d.magic&&d.slot===26)return '祭壇を囲む装飾用の彫像。';
  return civilRoles[d.slot]||(d.block?'建築・装飾に使える。':'上位の開発に使う中間素材。');
}
function realmLanding(body,school=0){
  const hub=planet?.realms&&planet.bodies[body]?.hubs?.[school];
  if(!hub||sailing||vessel?.flying||inChair())return false;
  for(let r=0;r<=10;r++)for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){
    if(Math.max(Math.abs(i),Math.abs(j))!==r)continue;
    const x=hub.x+i,z=hub.z+13+j,y=surface(x,z);
    if(y<=0||y>hub.h+4||collides(x+.5,y,z+.5))continue;
    Object.assign(player,{x:x+.5,y,z:z+.5,yaw:0,pitch:.105,vy:0,grounded:true,fly:false});
    seated=null;knockX=knockZ=0;stepMotion=null;bobber=null;dashTime=0;
    realmProgress.focus=null;scoutSites();
    return true;
  }
  return false;
}
function performCivilEffect(s,w){
  const p=realmProgress,base=w.schools[s],local=planet.profile(Math.floor(player.x),Math.floor(player.z)).hub;
  const gain=(id,n)=>{if(!free)inventory[id]+=n;};
  switch(s){
    case 0:gain(base.raw[0],3);gain(base.raw[1],3);break;
    case 1:if(!free)player.hp=Math.min(maxHP(),player.hp+maxHP()/2);break;
    case 2:replenish({water:100,food:0});break;
    case 3:gain(w.common[0],6);break;
    case 4:dashTime=45;break;
    case 5:if(!free)p.freeze=120;break;
    case 6:for(const m of base.made.slice(7,11))gain(m,2);break;
    case 7:case 15:if(!realmLanding(w.body,s===7?0:15))return '移動先が塞がっています';break;
    case 8:if(!free)p.power[w.body]=100;break;
    case 9:replenish({food:100,water:0});break;
    case 10:nextSkyTime();break;
    case 11:{
      const id=heldTool();
      if(!workTools[id]||toolLife(id)===workTools[id].life)return '消耗した作業道具を手に持ってください';
      if(!free)moveWear(inventory,null,id,1);break;
    }
    case 12:setHour(7,true);break;
    case 13:for(const m of w.schools[local.school].raw.slice(8))gain(m,1);break;
    case 14:{
      const d=civilItem(p.focus);
      if(!d||d.body!==w.body||d.school<0)return '天然素材を選んで「産地を案内」を押してください';
      if(!realmLanding(w.body,d.school))return '移動先が塞がっています';break;
    }
    case 16:gain(w.common[1],4);break;
  }
  return '';
}
function consumeCivil(id){
  const d=civilItem(id),w=realmHere(),p=realmProgress;
  if(!w||w.body!==d?.body||d.raw||![18,19,20,31].includes(d.slot)||!free&&!inventory[id])return '持ち物を確認してください';
  if(d.slot===18){
    if(!free&&p.power[d.body]>=100)return w.energy+'は満タンです';
    if(!free)p.power[d.body]=Math.min(100,p.power[d.body]+40);
  }else if(d.slot===19){
    if(!free&&player.food===100&&player.water===100)return '水分と食料は満タンです';
    replenish({water:35,food:40});
  }else if(d.slot===20)dashTime=20;
  else{
    if(!d.magic&&!free&&!nearFixture(t=>t.id===w.schools[d.school].made[26]))return '同分野の端末筐体を6マス以内に設置';
    const error=performCivilEffect(d.school,w);if(error)return error;
  }
  if(!free)inventory[id]--;
  return '';
}
function localSchool(){
  return realmHere()?planet.profile(Math.floor(player.x),Math.floor(player.z)).hub.school:-1;
}
// A remote gate retains its old return trip. At home, finishing this branch
// unlocks a route onward. Simply placing a found gate does not unlock it.
function relayTarget(d){
  const w=civilizations.worlds[d.body];
  if(localSchool()!==d.school)return d.school;
  if(!free&&!realmProgress.learned.has(w.schools[d.school].made[35]))return -1;
  return (d.school+1)%w.schools.length;
}
function activateCivil(hit){
  const d=civilItem(hit?.id),w=realmHere();
  if(!d||!w||w.body!==d.body||d.raw||get(hit.x,hit.y,hit.z)!==d.id||!toolReach([hit.x,hit.y,hit.z]))return '設備の近くで操作してください';
  const p=realmProgress;
  if(d.slot===21){replenish({water:40,food:0});return '';}
  if(d.slot===29){p.focus=w.schools[d.school].raw[0];return '';}
  if(d.slot!==30&&d.slot!==35)return 'この設備は自動で動作します';
  const target=d.slot===30?relayTarget(d):0;
  if(target<0)return materials[w.schools[d.school].made[35]][0]+'を開発すると次の産地に移動できます';
  const power=d.slot===30?10:15;
  if(!free&&p.power[d.body]<power)return w.energy+'が'+power+'必要です';
  if(d.slot===35&&d.school!==16){
    const error=performCivilEffect(d.school,w);if(error)return error;
  }else if(!realmLanding(d.slot===30?d.body:13-d.body,target))return '移動先が塞がっています';
  if(d.slot===35&&d.school===16)p.returnGate=index(hit.x,hit.y,hit.z);
  if(!free&&(d.slot===30||d.school!==8))p.power[d.body]-=power;
  return '';
}

// Used only by the two new-world shortcuts, after restoring an unsaved seed.
function startCivilization(body){
  if(loaded||!planet?.realms||!civilizations.worlds[body]||!realmLanding(body))return false;
  for(const id of [STONE_AXE,STONE_PICK,COMPASS])inventory[id]=1;
  equip(STONE_PICK);player.pitch=-.23;realmProgress.origin=body;
  return true;
}
function civilReturn(){
  const key=realmProgress.returnGate,d=civilItem(blockAt(key));
  if(!d||d.slot!==35||d.school!==16||!realmLanding(d.body))return false;
  realmProgress.returnGate=null;return true;
}
