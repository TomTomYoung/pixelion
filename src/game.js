'use strict';
const keys=new Set(),stick=[0,0],dust=[];
let action=null,nextHit=0,drag=null,stickId=null,locked=false;
let elapsed=0,wasPlaying=false,saveAt=0,lastHand=0;
// Single-cell work requires a held button. A right-click orders one batch.
let handWork=null;
function cancelWork(){
  handWork=null;
  $('workMeter').hidden=true;
}
function beginWork(which,plan){
  if(handWork)return;
  handWork={which,plan,slot:chosen,item:belt[chosen],started:performance.now()};
  swingTime=elapsed;sfx('hit',plan.targets[0]);
  const bar=$('workMeter');
  bar.hidden=false;bar.value=0;
  bar.classList.toggle('warning',!!plan.breaks||plan.fit===false&&plan.wear>0);
}
function advanceWork(now){
  const job=handWork;
  if(!job)return;
  const {plan,which,slot,item,started}=job;
  const single=which==='dig',hit=aim();
  if(sailing||vessel?.flying||free||slot!==chosen||item!==belt[chosen]||plan.id!==heldTool()||
     single&&action!=='dig'||!hit||hit.panel||!sameWork(plan,single?singleWork(hit):planTool(hit))){
    cancelWork();return;
  }
  const progress=clamp((now-started)/plan.ms,0,1);
  $('workMeter').value=progress;
  if(progress<1){
    if(elapsed-swingTime>.325/workRate(plan.id)){
      swingTime=elapsed;
      sfx('hit',plan.targets[Math.floor(progress*plan.targets.length)]);
    }
    return;
  }
  cancelWork();
  interact(which,true);
  nextHit=now+65/workRate(plan.id);
}
function releaseDig(){
  if(handWork?.which==='dig')cancelWork();
  action=null;
}
function resetInput(keepHatch=false){
  quietWorld(keepHatch);cancelWork();cancelCharge();
  clearBite();keys.clear();stick.fill(0);stickId=null;
  $('stick').firstElementChild.style.transform='';action=null;drag=null;
}
function lockMouse(){
  if(touch || document.pointerLockElement===canvas)return;
  const failed=()=>tip('ドラッグで視点移動　左長押しで掘る　右クリックで使う・置く　P メニュー',9000);
  if(!canvas.requestPointerLock){failed();return;}
  try{canvas.requestPointerLock()?.catch(failed);}catch{failed();}
}
document.addEventListener('pointerlockchange',()=>{
  const was=locked;locked=document.pointerLockElement===canvas;
  if(was && !locked && mode==='playing')showPage('pause');
  if(locked && mode!=='playing')document.exitPointerLock();
});
function turn(dx,dy,mobile=false) {
  const speed=settings.sensitivity*(mobile?.0054:.0027)/(magnified()?3:1);
  player.yaw+=dx*speed;
  player.pitch=clamp(player.pitch-dy*speed,-1.55,1.55);
}
function breakEffect(hit) {
  const {x,y,z,id}=hit;
  for(let i=0;i<10;i++)dust.push({
    x:x+.5,y:y+.55,z:z+.5,vx:Math.random()*4-2,vy:Math.random()*3.5,
    vz:Math.random()*4-2,birth:elapsed,color:materials[id][1]
  });
}
function kitReport(message=''){
  kitDirty=false;
  if(!kitBreaks.length)return message;
  const names=kitBreaks.splice(0).map(id=>materials[id][0]+'が破損'+(inventory[id]?'（予備に交代）':''));
  return [message,names.join('・'),'かばん → 修理'].filter(Boolean).join('　');
}
function useHandTool(hit,finished){
  const id=heldTool();
  if(!id){toast('手元に道具がありません');return;}
  if(workTools[id]&&!free&&!finished){
    const plan=planTool(hit);
    if(plan.cells.length)beginWork('place',plan);
    else toast(plan.hint,1200);
    return;
  }
  if((isGear(id)||isFishNet(id))&&!workTools[id]){
    const previousFishDelay=fishDelay;
    const previousFlights=flights.length,brokenBefore=brokenTools.get(id),msg=useNewTool(id,hit);
    if(!msg)return;
    if(id===DAGGER&&hit&&!hit.panel)invalidate(hit.x,hit.z);
    if(isGun(id)&&flights.length>previousFlights){
      $('heldSprite').animate?.([{translate:'0 0'},{translate:'-5px -9px'},{translate:'0 0'}],{duration:170});
      sfx('shot');
    }else if(isRod(id)&&bobber)sfx('cast');
    else if((isRod(id)||isFishNet(id))&&fishDelay>previousFishDelay)sfx('splash');
    else sfx(isBow(id)?'shoot':weapon(id)?'impact':'tap');
    const duration=kitBreaks.length||brokenBefore!==brokenTools.get(id)?2600:1400;
    swingTime=elapsed;updateHud();toast(kitReport(msg),duration);
    if(!storeGame())toast('保存できませんでした');return;
  }
  if(id===SUSHI_BELL||id===CHILLER){
    const count=useCreatureTool(id);
    const bell=id===SUSHI_BELL;
    const hint=bell?'12マス以内に呼べる寿司がいません':'6マス以内の見通せる場所に豆腐がいません';
    const msg=bell?'寿司を'+count+'匹呼びました':'豆腐を'+count+'匹冷やしました　12秒間';
    sfx(bell?'pet':'fly');swingTime=elapsed;
    toast(count?msg:hint,1700);
    if(count){
      updateHud();
      if(!storeGame())toast('保存できませんでした');
    }
    return;
  }
  if(advanceTool(id)){
    updateHud();sfx('tap');swingTime=elapsed;
    if(id===COMPASS)toast(compassReading().name+' に切り替えました',1050);
    return;
  }
  const {changed,hint,broken}=applyTool(hit);
  if(!changed.length){toast(hint,1200);return;}
  const placing=id===HAMMER;
  const counts=new Map();
  for(const cell of changed){
    if(!placing)breakEffect(cell);
    counts.set(cell.id,(counts.get(cell.id)||0)+1);
    invalidate(cell.x,cell.z);
  }
  const items=Array.from(counts,([item,n])=>materials[item][0]+' × '+n).join('　');
  const msg=placing?'木板を'+changed.length+'枚敷きました':isHoe(id)?changed.length+'マス耕しました'+(free?'':'　麻 ＋'+changed.length):items;
  toast(msg+(broken?'　'+materials[id][0]+'が壊れました　かばん → 修理':''),broken?1900:1200);
  swingTime=elapsed;sfx(placing?'place':'dig',placing?WOOD:changed[0].id);updateHud();
}
function interact(which,finished=false){
  if(sailing)return;
  if(resumeRear())return;
  if(vessel?.flying)return;
  const hit=aim();
  const hand=belt[chosen];
  if(which==='place'&&linkedAction()){action=null;triggerSkill(hit);return;}
  if(which==='dig'&&!free&&!finished){
    const a=handTarget(hit);
    if(a){action=null;return hitCreature(a,hit);}
  }
  if(which==='place'&&(!hand||!free&&!inventory[hand])){
    if(hit||foodTarget(hit)||specimenTarget(hit)||fieldTarget(hit)||stockTarget(hit))activateTarget();
    return;
  }
  // A normal click opens storage or a workstation. Sneaking lets builders
  // attach a block to its side. Touch keeps a separate interaction button.
  if(which==='place'&&!touch&&!keys.has('KeyC')&&hit&&!hit.panel&&
     solid(hand)&&!isTool(hand)&&!isDish(hand)&&!isCookware(hand)&&!wearable(hand)&&
     (isBox(hit.id)||isFurnace(hit.id)||hit.id===TABLE||rotary(hit.id))){
    action=null;activateTarget();return;
  }
  if(which==='place'&&(fishWorks(belt[chosen])||floats(belt[chosen]))){
    const h=raycast(eyePos(),look(player.yaw,player.pitch),reach,'fishing');
    if(h?.id===WATER&&h.adj[1]===h.y+1){
      action=null;
      const error=installBlock(h.adj,belt[chosen]);
      if(error)return toast(error);
      invalidate(h.x,h.z);sfx('wade');updateHud();storeGame();
      toast(floats(belt[chosen])?'甲板に乗って H で出航':farmStatus(devices.get(index(...h.adj))));return;
    }
  }
  if(which==='place'&&shellRound(belt[chosen])){toast('設置した砲を狙い、R か「照準」で弾を選びます');return;}
  if(which==='place'&&wearable(belt[chosen])){
    action=null;equip(belt[chosen]);updateHud();storeGame();return;
  }
  if(which==='place'&&plant[belt[chosen]]&&soilReady(hit)){
    action=null;toast(sow(hit,belt[chosen]));updateHud();storeGame();return;
  }
  if(which==='place'&&isCookware(belt[chosen])){
    showPage('pack',PAN);return;
  }
  if(which==='place'&&!touch&&civilItem(hit?.id)?.slot===6&&!civilItem(hit.id).raw&&!keys.has('KeyC')&&!isTool(hand)){
    action=null;return openCivil(hit.id);
  }
  if(which==='place'&&isDish(belt[chosen])){
    const id=belt[chosen];
    if(!eatDish(id)){toast(materials[id][0]+'がありません');return;}
    updateHud();sfx('eat');toast(materials[id][0]+'　'+dishEffects[mealEffect]+' '+mealTime+'秒'+(servedNearby(id)?' ・ '+materials[servingWare(id)][0]:byTable()?' ・ 食卓':''));storeGame();return;
  }
  if(which==='place'&&isPart(belt[chosen])){
    const p=installPart(hit);
    if(p.error){toast(p.error,1100);return;}
    swingTime=elapsed;sfx('place',p.id);updateHud();
    const stock=p.merged&&!p.charge?'（追加消費なし）':'';
    const msg=materials[p.id][0]+(p.merged?'を結合しました'+stock:'を取り付けました');
    toast(storeGame()?msg:'設置しましたが保存できませんでした',1350);
    return;
  }
  if(which==='place'&&isTool(belt[chosen])){useHandTool(hit,finished);return;}
  if(!hit){toast('照準を近くのブロックに合わせよう',1150);return;}
  if(hit.panel){openEditor(hit);return;}
  if(which==='dig'&&hit.y===BOTTOM){toast('岩盤　ここが最下層です');return;}
  if(which==='dig'&&furnaceBusy(index(hit.x,hit.y,hit.z))){
    toast('炉から材料・工具・完成品を取り出してください');return;
  }
  if(which==='dig'&&freightMass(devices.get(index(hit.x,hit.y,hit.z)))){
    toast('物流を開き、中身を取り出してください');return;
  }
  if(which==='dig'&&machineBusy(index(hit.x,hit.y,hit.z))){
    toast('機構を開き、材料と完成品を取り出してください');return;
  }
  if(which==='dig'&&isBox(hit.id)&&boxTotal(index(hit.x,hit.y,hit.z))){
    toast('先に中身を取り出してください');return;
  }
  if(which==='dig'){
    const locked=masteryBarrier(heldTool(),hit.id);
    if(locked){action=null;toast(locked,1500);return;}
    if(!free&&!finished){beginWork('dig',singleWork(hit));return;}
    const id=heldTool(),result=workCell(id,hit);
    if(!result)return;
    breakEffect(hit);sfx('dig',hit.id);
    if(result.broken)action=null;
    toast(materials[hit.id][0]+(free?'':' ＋1')+(result.broken?'　'+materials[id][0]+'が壊れました　かばん → 修理':''),result.broken?1900:950);
    invalidate(hit.x,hit.z);
  }else{
    const error=place(hit);
    if(error){toast(error,1300);return;}
    invalidate(hit.adj[0],hit.adj[2]);sfx('place',hand);
    const cmd=actionName(belt[chosen]);
    if(cmd)toast(touch?'照準を合わせて「'+cmd+'」':'照準を合わせて R で'+cmd);
  }
  swingTime=elapsed;updateHud();
}
function hold(which){
  if(handWork?.which===which)return;
  cancelWork();
  if(sailing)return;
  if(resumeRear())return;
  if(vessel?.flying)return;
  if(which==='place'&&linkedAction()){
    action=null;
    if(!beginCharge())interact(which);
    return;
  }
  if(which==='place'&&rangedBase(heldTool())===REPEATER){
    interact(which);action=selectRound()?'rapid':null;return;
  }
  action=which==='place'&&(!solid(belt[chosen])||isTool(belt[chosen])||isDish(belt[chosen]))?null:which;
  if(which==='place'&&!free&&!inventory[belt[chosen]])action=null;
  interact(which);nextHit=performance.now()+380;
}
function flight(){
  if(vessel?.flying)return openShip();
  if(!toggleFlight()){toast('自由飛行はクリエイトモードで使えます');return;}
  sfx('fly');updateHud();
  if(player.fly)toast(touch?'上昇・下降で高さを変えられます':'Space で上昇　C で下降');
}
function switchBelt(){
  if(mode!=='playing'&&mode!=='pack')return;
  cancelCharge();cancelWork();clearBite();action=null;bobber=null;drag=null;dragStack=null;
  flipBelt();sfx('tap');
  if(mode==='pack')refreshPack();
  else updateHud();
  if(!storeGame())toast('保存できませんでした');
}
$('beltSwitch').onclick=$('packSwitch').onclick=switchBelt;
function selectSlot(i){
  if(chosen!==slotIndex(i)){cancelCharge();cancelWork();action=null;clearBite();bobber=null;}
  chosen=slotIndex(i);sfx('tap');
  if(mode==='pack') refreshPack();else updateHud();
}
window.addEventListener('keydown',e=>{
  if(mode==='builder')return buildStudio.key(e);
  if(mode==='worlds'&&e.code!=='Escape')return;
  if((e.target===$('findItem')||mode==='storage'&&e.target.matches?.('input,select'))&&e.code!=='Escape')return;
  if(e.metaKey||e.ctrlKey||e.altKey || e.repeat)return;
  const k=e.code;
  if(mode==='title') {
    if(k==='Enter' && document.activeElement.tagName!=='BUTTON')start();
    return;
  }
  if(k==='Escape' || k==='KeyP'){
    e.preventDefault();
    if(mode==='playing')showPage('pause');else back();
    return;
  }
  if(k==='KeyO'&&['playing','pause','town'].includes(mode)&&atHome()){
    e.preventDefault();return mode==='town'?back():openTown();
  }
  if(k==='KeyI'&&(mode==='playing'||mode==='pause'||mode==='civil')&&planet?.realms&&!vessel?.flying&&!sailing){
    e.preventDefault();return mode==='civil'?back():openCivil();
  }
  if(k==='KeyU'&&(mode==='playing'||mode==='pause'||mode==='status')){
    e.preventDefault();return mode==='status'?back():openStatus();
  }
  if(sailing&&mode==='playing'){
    if(k==='KeyH'||k==='KeyR'||k==='Space'){e.preventDefault();return dropAnchor(k!=='Space');}
    keys.add(k);return;
  }
  if(k==='KeyL'&&mode==='sky')return back();
  if(k==='KeyL'&&mode==='playing')return openSky();
  if(k==='KeyH'&&mode==='ship')return start();
  if(vessel?.flying&&mode==='playing'){
    if(k==='KeyH'||k==='KeyR')return openShip();
    if(k==='KeyV')return switchView();
    if(k==='Space')e.preventDefault();
    keys.add(k);return;
  }
  if(k==='KeyN'&&(mode==='playing'||mode==='pause'))return buildStudio.open();
  if(k==='KeyB' && (mode==='playing'||mode==='editor')){
    if(mode==='playing')openEditor();else closeEditor();
    return;
  }
  if(mode==='editor' && k==='Escape'){e.preventDefault();closeEditor();return;}
  if(k==='KeyZ'&&(mode==='playing'||mode==='pack')){
    if(mode==='pack'&&tab==='skills')back();else showPage('pack','skills');
    return;
  }
  if(k==='KeyK'&&(mode==='playing'||mode==='pack')){
    if(mode==='pack'&&tab==='kit')back();else showPage('pack','kit');
    return;
  }
  if((k==='KeyT'||k==='KeyG'||k==='KeyY'||k==='KeyJ')&&(mode==='playing'||mode==='pack')){
    const item=k==='KeyG'?FENCE:k==='KeyY'?BOW:k==='KeyJ'?PAN:PICK;
    if(mode==='pack'&&(itemGroups[group]?.[1].includes(item)||(k==='KeyY'&&ammoFilter)))back();
    else showPage('pack',item);
    return;
  }
  if(k==='KeyE' && (mode==='playing'||mode==='pack'||mode==='storage')){
    if(mode==='playing') showPage('pack');else back();
    return;
  }
  if((mode==='playing'||mode==='pack')&&!e.isComposing){
    const i=beltKey(e);
    if(i!==-1){
      e.preventDefault();
      if(i==='switch')return switchBelt();
      if(mode==='pack'&&bindHovered(i))return;
      selectSlot(i);return;
    }
  }
  if(mode!=='playing')return;
  if(k==='KeyH')return openShip();
  if(k==='KeyM')return holdingJack()?selectHull():openAtlas();
  if(k==='KeyQ')cycleMount();
  if(k==='KeyV')switchView();
  if(k==='KeyF')flight();
  if(k==='KeyR')activateTarget();
  if(k==='KeyX')startEating();
  if(k==='Space')e.preventDefault();
  keys.add(k);
});
window.addEventListener('keyup',e=>{keys.delete(e.code);if(e.code==='KeyX')clearBite();});
window.addEventListener('blur',()=>{if(mode==='playing')showPage('pause');});
document.addEventListener('visibilitychange',()=>{if(document.hidden)quietWorld();});
window.addEventListener('pagehide',()=>{if(loaded)storeGame();});
canvas.addEventListener('contextmenu',e=>e.preventDefault());
canvas.addEventListener('wheel',e=>{
  if(mode!=='playing')return;
  e.preventDefault();
  if(performance.now()-lastHand>70){selectSlot(chosen+Math.sign(e.deltaY));lastHand=performance.now();}
},{passive:false});
canvas.addEventListener('pointerdown',e=>{
  if(mode!=='playing')return;
  if(e.button===1){
    if(resumeRear())return;
    const hit=aim();
    if(hit && !hit.panel && (free||inventory[hit.id])) {cancelWork();action=null;bobber=null;equip(hit.id);updateHud();}
    return;
  }
  const which=e.button===2?'place':'dig';
  if(locked && e.pointerType==='mouse'){hold(which);return;}
  if(e.button===2&&linkedAction()?.skill?.charge){
    canvas.setPointerCapture(e.pointerId);hold(which);return;
  }
  if(drag)return;
  canvas.setPointerCapture(e.pointerId);
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,d:0,which,touch:e.pointerType==='touch'};
  // When pointer lock is unavailable a mouse drag still turns the camera.
  const hit=!drag.touch&&which==='dig'&&!free&&aim();
  if(hit&&!hit.panel){
    drag.mining=true;hold(which);
  }
});
let menuX=0,menuY=0;
window.addEventListener('mousemove',e=>{
  if(mode!=='playing'||!locked){
    if(e.clientX||e.clientY){menuX=e.clientX;menuY=e.clientY;}
    return;
  }
  // Chromium may report the cursor warp to (0,0) as a turn on re-lock.
  // Depending on event order, client coordinates are pinned or already zero.
  const warp=(e.movementX===-e.clientX && e.movementY===-e.clientY) ||
    (e.movementX===-menuX && e.movementY===-menuY);
  if(warp && Math.hypot(e.movementX,e.movementY)>32)return;
  turn(e.movementX,e.movementY);
});
canvas.addEventListener('pointermove',e=>{
  if(mode!=='playing'||!drag||drag.id!==e.pointerId)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  drag.x=e.clientX;drag.y=e.clientY;drag.d+=Math.hypot(dx,dy);
  if(drag.mining&&drag.d>3)releaseDig();
  if(drag.d>3) turn(dx,dy,drag.touch);
});
window.addEventListener('pointerup',e=>{
  if(e.button===2&&chargeStart)releaseCharge();
  if(mode==='playing' && drag && drag.id===e.pointerId) {
    if(!drag.touch&&!drag.mining&&drag.d<5)hold(drag.which);
    drag=null;
  }
  if(e.pointerType==='mouse'||e.pointerType==='pen')releaseDig();
});
canvas.addEventListener('pointercancel',()=>{cancelCharge();drag=null;releaseDig();cancelWork();});
$('fly').onclick=flight;
for(const [id,k] of [['up','Space'],['down','KeyC'],['mine','dig'],['build','place']]){
  const el=$(id),motion=id==='up'||id==='down';
  el.onpointerdown=e=>{
    e.preventDefault();el.setPointerCapture(e.pointerId);
    if(motion)keys.add(k);else hold(k);
  };
  el.onlostpointercapture=el.onpointerup=el.onpointercancel=e=>{
    if(k==='place'&&chargeStart){
      if(e.type==='pointerup')releaseCharge();else cancelCharge();
    }
    if(motion)keys.delete(k);else if(k==='dig')releaseDig();else action=null;
  };
}
const pad=$('stick');
pad.onpointerdown=e=>{stickId=e.pointerId;pad.setPointerCapture(stickId);pad.onpointermove(e);};
pad.onpointermove=e=>{
  if(stickId!==e.pointerId)return;
  const bounds=pad.getBoundingClientRect(),r=bounds.width*.34;
  let x=e.clientX-bounds.x-bounds.width*.5,y=e.clientY-bounds.y-bounds.height*.5;
  const d=Math.max(Math.hypot(x,y),r);
  stick[0]=x/d;stick[1]=-y/d;
  pad.firstElementChild.style.transform='translate('+stick[0]*r+'px,'+(-stick[1]*r)+'px)';
};
pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=()=>{
  stickId=null;stick.fill(0);pad.firstElementChild.style.transform='';
};
const shortEffect={speed:'移動×1.4',jump:'跳躍強化',guard:'爆風半減',swim:'水泳×2',glow:'発光'};
function activeEffectLabel(){
  if(innerWidth>430)return mealLabel(mealEffect,secondEffect);
  return shortEffect[mealEffect]+(secondEffect?'＋'+shortEffect[secondEffect]:'');
}
function tick(dt,now) {
  const held=k=>+keys.has(k);
  const forward=held('KeyW')-held('KeyS')+stick[1],right=held('KeyD')-held('KeyA')+stick[0];
  const rise=held('Space')-(player.fly||swimming()?held('KeyC'):0);
  const fast=held('ShiftLeft')||held('ShiftRight');
  turn((held('ArrowRight')-held('ArrowLeft'))*dt*720,(held('ArrowDown')-held('ArrowUp'))*dt*560);
  // Limit a collision step to a small fraction of one block even at low frame rates.
  const wasX=player.x,wasZ=player.z;
  const contact=settings.audio&&settings.soundVolume&&!document.hidden?soundContact():null;
  const steps=Math.max(1,Math.ceil(dt*120));
  if(sailing){
    const error=helmTick(dt,forward,right);
    if(error)toast(error,1200);
  }else if(vessel?.flying){
    const msg=steerVessel(dt,forward,right,held('Space')-held('KeyC'));
    if(msg){
      toast(msg,1900);
      if(!storeGame())toast('自動保存できませんでした');
    }
    if(!vessel.flying){resetInput();updateHud();storeGame();}
  }else for(let i=0;i<steps;i++){
    const step=dt/steps;
    if(move(step,forward,right,rise,fast,held('KeyC')&&!player.fly&&!swimming())){resetInput();updateHud();toast('最初の場所に戻りました');break;}
  }
  const travel=Math.hypot(player.x-wasX,player.z-wasZ);
  if(contact)travelSounds(dt,travel,contact);
  stride=(stride+Math.min(travel,1)*3.9)%TAU;
  walking=mix(walking,!sailing&&travel>.001&&player.grounded?1:0,Math.min(1,dt*15));
  const target=foodTarget();
  const event=tickFrontier(dt);
  if(techniqueNotice){
    swingTime=elapsed;sfx('impact');event.message=techniqueNotice;event.dirty=true;techniqueNotice='';
  }
  if(chargeStart)showCharge();
  const reading=$('oreReading'),label=echoLabel();
  if(reading.textContent!==label){reading.textContent=label;reading.hidden=!label;}
  tickField(dt);
  const fishing=tickRod(dt);
  if(fishing){toast(fishing,1500);sfx(bobber&&rodReady()?'bite':'tap');}
  const report=tickExpedition(dt);
  if(report)toast(report,2200);
  if(vessel)pilotHud();
  depthHud();
  if(event.dirty)updateHud();
  if(event.message){toast(event.message,1450);sfx('impact');}
  let saveFoodNow=tickFood(dt,target)||event.dirty;
  if(bite){
    const name=foodTypes[bite.o.kind];
    if(advanceBite(dt,foodTarget())){
      toast(name+'を食べました！　30秒間 足が速くなります',1900);
      swingTime=elapsed;saveFoodNow=true;
    }
  }
  if(kitDirty){
    const notice=kitReport();
    if(notice)toast(notice,2600);
    updateHud();saveFoodNow=true;
  }
  if(advanceSurvival(dt)){
    resetLinkedAction();resetInput();updateHud();saveFoodNow=true;
    toast('HP が尽きました　持ち物とレベルを保って出発地点に復帰',3500);
  }
  if(saveFoodNow&&!storeGame())toast('保存できませんでした');
  for(const sound of foodSounds)sfx(sound);
  foodSounds.length=0;
  let boost=dashTime>0?'加速中':mealTime>0?activeEffectLabel()+'　'+Math.ceil(mealTime)+'秒':'';
  for(const [key,time] of skillTimers[+free]){
    const s=skillBook.get(key),left=time-s.delay+(s.seconds||0)+(s.spell==='light'?spellLight[+free]:0);
    if(left>0)boost=s.name+'　'+Math.ceil(left)+'秒';
  }
  $('boost').hidden=!boost||player.fly;
  if($('boost').textContent!==boost)$('boost').textContent=boost;
  if(action==='place'&&(!solid(belt[chosen])||isTool(belt[chosen])||!free&&!inventory[belt[chosen]]))action=null;
  if(handWork)advanceWork(now);
  else if(action==='rapid'){
    if(rangedBase(heldTool())!==REPEATER||!selectRound())action=null;
    else if(!locks.get(heldTool()).delay)interact('place');
  }else if(action && now>=nextHit){nextHit=now+(action==='dig'?215:185);interact(action);}
  updateVitals();
  advanceSky(dt);
  tickAmbience(dt);
  if(planet?.realms){realmCycle(dt);civilHud();}
  if(now>=saveAt){if(!storeGame())toast('自動保存できませんでした');saveAt=now+5000;}
  if(now>toastUntil)$('toasts').textContent='';
  if(now>tipUntil)$('tip').textContent='';
  skyWatch();
}
function draw(t,dt=0){
  const onTitle=!$('home').hidden;
  const narrow=innerWidth/innerHeight<1.08;
  const hit=onTitle?null:aim();
  const focus=onTitle?null:foodTarget(hit);
  const sight=focus?{distance:Math.hypot(...foodCentre(focus).map((v,i)=>v-eyePos()[i]))}:hit;
  const cam=onTitle?{eye:[67.1,31.5+.12*Math.sin(t*.43),91.5],
    yaw:(narrow?.125:-.125)+.013*Math.sin(.18*t),pitch:-.135}:sailing?boatCamera():vessel?.flying?pilotCamera():trackingCamera(sight,innerWidth/innerHeight,t);
  const {eye,yaw,pitch}=cam;
  if(dt>0&&mode==='playing')tickSpatialSounds(dt,yaw);
  $('hud').classList.toggle('faceView',!!cam.front);
  const g=new Geometry();
  if(!onTitle){precipitation(g,t,eye);drawRealmLife(g,t,eye);}
  sails(g,t);wildlife(g,t,eye);foodArt(g,t,cam);frontierArt(g,t,eye);
  for(let i=dust.length-1;i>=0;i--){
    const p=dust[i],time=t-p.birth;
    if(time>.46){dust.splice(i,1);continue;}
    const a=.14*(1-time/.46);
    g.cuboid(p.x+p.vx*time,p.y+p.vy*time-6*time*time,p.z+p.vz*time,a,a,a,p.color,time*6);
  }
  $('hud').classList.toggle('sailing',!!sailing);
  if(!onTitle){drawBerths(g,t,eye);drawEncounters(g,t,eye);drawField(g,t,eye);drawRodLine(g,t,cam);}
  if(sailing)drawBoat(g,t);
  else if(mode==='playing'&&vessel?.flying){
    engineGlow(g,t);
    $('useSwitch').hidden=!touch;
    $('useSwitch').textContent='船室';
    const label=touch?'':vessel.ascending?'宇宙へ自動上昇　移動操作で中断':vessel.returning?'帰航中　H で中断':'WASD 移動　Space 上昇　C 下降　V 視点　H 操縦盤';
    if($('target').textContent!==label)$('target').textContent=label;
  }else if(mode==='playing'&&cameraMode()==='front'){
    $('useSwitch').hidden=true;foodHud(null);
    $('target').textContent=cam.front?'':'正面に空間がありません';
    showToolState(cam,planTool(hit),t,null);
  }else if(mode==='playing'){
    const plan=handWork?.which==='dig'&&workTools[handWork.plan.id]?handWork.plan:planTool(hit),part=placement(hit);
    showToolState(cam,plan,t,part,hit);
    if(handWork?.which==='dig'&&hit)outline(g,hit,'#ffbf43');
    else if(part?.group)previewPart(g,part);
    else if(hit?.panel)markPanel(g,hit.panel);
    else if(hit&&(!plan?.cells.length||plan.id===HAMMER))outline(g,hit);
    if(plan&&handWork?.which!=='dig')for(const [x,y,z] of plan.cells)
      outline(g,{x,y,z},plan.id===HAMMER?'#45ffc4':'#ffbf43');
    const ready=buttonUnderAim(hit);
    const panel=hit?.panel&&details.panels.get(hit.panel);
    const visitor=!focus&&fieldTarget(hit),pet=stockTarget(hit),specimen=!focus&&!visitor&&!pet&&specimenTarget(hit);
    const bedCatch=bottomCatch();
    const cmd=inChair()?'立つ':holdingJack()?hullCommand():visitor?(visitor.beast?'退ける':'話す'):pet?'世話':specimen?sampleCommand(specimen):panel?.hinge?hingeCommand(panel.hinge):panel?.kind==='slider'?(panel.pass.person?'閉める':'開ける'):
      ready?'スイッチ':bedCatch?bedCatch.label:fishWorks(hit?.id)?'漁場を調べる':cropUnderAim(hit)?(cropUnderAim(hit).age>=plant[cropUnderAim(hit).id].seconds?'収穫':'生育状況'):isBurning(hit)?'消火':hit?.id===PIPE?(devices.get(heatKey(hit))?.outlet==null?'開栓':'止水'):foraging(hit)?.label||actionName(hit?.id,hit);
    if(touch){
      const label=!free&&!focus&&handTarget(hit)?'攻撃':'掘る';
      if($('mine').textContent!==label)$('mine').textContent=label;
    }
    foodHud(focus);
    $('useSwitch').hidden=!!focus&&!holdingJack()||!cmd||!touch;
    if(cmd && $('useSwitch').textContent!==cmd)$('useSwitch').textContent=cmd;
    const warning=fishWorks(hit?.id)?'　'+farmStatus(devices.get(heatKey(hit))):cropUnderAim(hit)?'　'+cropLabel(hit):plant[belt[chosen]]&&soilReady(hit)?(touch?'　置く → 植える':'　右クリックで植える'):isBurning(hit)?'　燃焼中 '+Math.ceil(burning.get(heatKey(hit)).life)+'秒':settings.spread&&heldTool()===IGNITER&&flammable.has(hit?.id)?'　着火で延焼！':'';
    const text=inChair()?(touch?'着席中':'着席中　R 立つ'):holdingJack()?hullPrompt(hit):focus?'':visitor?visitorLabel(visitor,cmd):specimen?(specimen.animal?.name||materials[specimen.id][0])+(specimen.bug&&isBugNet(heldTool())?(touch?'　使う':'　右クリックで捕獲'):(touch?'':'　R '+cmd)):pet?gameSpecies[pet.species][0]+(pet.bond?' ・ '+orders[pet.order]:'')+(touch?'':'　R 世話'):hit?.panel ? (panel.hinge?leafNames[panel.hinge.style]:panelKinds[panel.kind])+(ready?(touch?'':'　R '+cmd):(touch?'　細部':'　B 細部')) : bedCatch?(touch?'水底':'R '+bedCatch.label):hit?.y===BOTTOM?'岩盤　Y −64':hit?materials[hit.id][0]+warning+(hit.id===PIPE?'　'+pipeLabel(devices.get(heatKey(hit))):'')+(isFreight(hit.id)||isControl(hit.id)||rotary(hit.id)||isMotion(hit.id)?'　'+driveLabel(devices.get(heatKey(hit))):'')+([GEO_GEN,WIND,WATERWHEEL,SENSOR,STEAM].includes(hit.id)?'　'+gridLabel(hit):'')+(isFurnace(hit.id)?'　'+heatStatus(devices.get(heatKey(hit)))+(hit.id===EAF?'':' '+Math.ceil(fuelSeconds.get(heatKey(hit))||0)+'秒'):hearths.includes(hit.id)?'　'+heatLabel(hit):'')+(cmd&&!touch?'　R '+cmd:''):'';
    const barrier=hit&&!hit.panel&&!focus&&!visitor&&!pet&&!specimen&&!workTools[heldTool()]&&masteryBarrier(heldTool(),hit.id);
    const label=barrier?materials[hit.id][0]+'　'+barrier:text;
    if($('target').textContent!==label)$('target').textContent=label;
  }
  if(holdingJack()&&!onTitle&&!vessel?.flying)drawHull(g,hit);
  else hullSelection=null;
  if(mode==='playing')drawLeak(g);
  drawMovingGates(g,t);
  const head=cam.showAvatar?explorer(g,t,stride,walking,t-swingTime):null;
  const dist=p=>sq(eye[0]-p[0])+sq(eye[1]-p[1])+sq(eye[2]-p[2]);
  const sources=[...litBlocks.values(),...deviceLights(),...siteLights(),...mineLights.filter(p=>eye[1]<8&&lightSource(get(...p.map(Math.floor)))&&!litBlocks.has(index(...p.map(Math.floor))))].filter(p=>dist(p)<1000).sort((a,b)=>dist(a)-dist(b)).slice(0,12);
  const view=render(eye,yaw,pitch,t,onTitle?.052:day,sources,g,settings.quality,!onTitle&&magnified()?3:1,!!cam.showAvatar);
  if(insightFlash)positionInsight(head===null?null:screenTop(g.v,head,view));
}
let prev=0,drawAt=0,stride=0,walking=0,swingTime=-1;
function frame(now) {
  const dt=Math.min(.1,(now-prev)/1000);
  const playing=mode==='playing';
  if(playing||(mode==='title' && now>=drawAt) || wasPlaying!==playing || drawAt===0) {
    if(playing||mode==='title')elapsed+=dt;
    if(playing){tick(dt,now);mixScore();}
    if(playing)announceRegion();
    draw(elapsed,dt);drawAt=now+(mode==='title'?33:220);
    prev=now;wasPlaying=playing;
  }
  requestAnimationFrame(frame);
}
canvas.addEventListener('webglcontextlost',e=>{
  e.preventDefault();stopScore();
  if(loaded)storeGame();
  $('fatal').hidden=false;$('fatal').textContent='3D表示が中断されました。ページを再読み込みしてください。';
});
window.addEventListener('resize',()=>drawAt=0);
restoreGame(initialWorld());
if(!loaded)player.pitch=-.50;
setupLandscape();
title();
draw(0);
requestAnimationFrame(frame);
