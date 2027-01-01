'use strict';
// State shared by the controller and the renderer. Save terrain as edits against the generated map.
const SAVE_KEY='pixelion.isles.v1';
const WORLD_PREFIX='pixelion.archipelago.',LAST_WORLD='pixelion.current';
let currentWorld=null;
function worldKey(w=currentWorld){
  if(!w)return SAVE_KEY;
  const key=WORLD_PREFIX+w.version+'.'+w.seed;
  if(w.version<13)return key;
  const {span,density}=terrainOptions(w);
  return key+'.'+span+'.'+density;
}
function parseWorldKey(key){
  if(key===SAVE_KEY)return null;
  if(!key?.startsWith(WORLD_PREFIX))return undefined;
  const [version,seed,span,density]=key.slice(WORLD_PREFIX.length).split('.').map(Number);
  const w=version>=13?{version,seed,span,density}:{version,seed};
  return validWorld(w)&&worldKey(w)===key?w:undefined;
}
function randomWorld(){return {version:standardWorld,seed:Math.floor(Math.random()*4294967296)};}
function initialWorld(){
  try{
    const w=parseWorldKey(localStorage.getItem(LAST_WORLD));
    if(w!==undefined&&localStorage.getItem(worldKey(w)))return w;
    if(localStorage.getItem(SAVE_KEY))return null;
  }catch{}
  return randomWorld();
}
const radius=.305, bodyHeight=1.77, reach=6.5;
const player={...spawn,vy:0,grounded:true,fly:false};
// Collision and saves use supported feet. Only a successful automatic step
// has a short transition, shared by the eyes, picking and the third-person body.
let stepMotion=null;
function stepHeight(){
  if(!stepMotion)return player.y;
  const {x,y,z,drop,progress}=stepMotion;
  if(player.x!==x||player.y!==y||player.z!==z||seated||sailing||vessel?.flying){
    stepMotion=null;
    return player.y;
  }
  return y-drop*(1-progress)**2*(1+progress);
}
function advanceStep(dt,delta,speed){
  const {x,y,z}=player;
  if(delta){
    // Carry any unfinished motion into the next step. Shorten it at a run.
    const duration=Math.min(.19,.95/Math.max(1,speed));
    // Crossing two grid edges diagonally can start another rise before
    // this one ends. Keep the eyes above the new support in that case.
    stepMotion={drop:clamp(delta,-1.45,1.45),progress:0,duration};
  }
  if(!stepMotion)return;
  stepMotion.progress+=dt/stepMotion.duration;
  if(stepMotion.progress>=1)stepMotion=null;
  else Object.assign(stepMotion,{x,y,z});
}
const inventory=Array(materials.length).fill(0);
// Items live in inventory only. Hotbar bindings point to those stacks.
const slotKeys='1234567890-^';
const slotCodes=['Digit1','Digit2','Digit3','Digit4','Digit5','Digit6','Digit7','Digit8','Digit9','Digit0','Minus','Equal'];
function beltKey(e){
  if(['IntlYen','Backslash','IntlRo'].includes(e.code)||['\\','¥','￥'].includes(e.key))return 'switch';
  const slot=slotCodes.indexOf(e.code);
  if(slot>=0)return slot;
  // Some Japanese layouts send the printed character without a physical code.
  return (!e.code||e.code==='Unidentified')&&e.key?.length===1?slotKeys.indexOf(e.key):-1;
}
const defaultBelt=[GRASS,WOOD,BRICK,TILE,WHITE,PANE,AIR,AIR,AIR,AIR,AIR,AIR];
const emptyBelt=()=>({belt:Array(slotKeys.length).fill(AIR),chosen:0});
const newBelts=()=>({belt:defaultBelt.slice(),chosen:0,beltPage:0,spareBelt:emptyBelt()});
let {belt,chosen,beltPage,spareBelt}=newBelts();
function beltState(){return {belt,chosen,beltPage,spareBelt};}
function useBelts(state){({belt,chosen,beltPage,spareBelt}=state);}
function flipBelt(){
  const previous={belt,chosen};
  ({belt,chosen}=spareBelt);
  spareBelt=previous;beltPage=1-beltPage;
}
const beltName=()=>beltPage?'B':'A';
const validBelt=ids=>Array.isArray(ids)&&[8,9,slotKeys.length].includes(ids.length);
function readBelts(data,creative){
  function readPage(page){
    const out=emptyBelt();
    if(!validBelt(page?.belt))return out;
    page.belt.forEach((id,i)=>{
      if(Number.isInteger(id)&&(skillAllowed(id,creative)||collectible(id))&&!out.belt.includes(id))out.belt[i]=id;
    });
    out.chosen=clamp(page.chosen|0,0,page.belt.length-1);
    return out;
  }
  // The active page stays at the top level for eight- and nine-slot saves.
  return {...readPage(data),beltPage:data.beltPage===1&&validBelt(data.spareBelt?.belt)?1:0,
    spareBelt:readPage(data.spareBelt)};
}
const slotIndex=i=>(i%belt.length+belt.length)%belt.length;
function canBind(id){
  if(skillBook.has(id))return skillAllowed(id);
  return collectible(id)&&!packedGoods(id)&&!shellRound(id)&&(free||inventory[id]>0);
}
function bindSlot(id,slot){
  if(!Number.isInteger(slot)||slot<0||slot>=belt.length)return false;
  if(id!==AIR&&!canBind(id))return false;
  const other=id===AIR?-1:belt.indexOf(id);
  if(other>=0)belt[other]=belt[slot];
  belt[slot]=id;
  return true;
}
function swapSlots(a,b){
  if(![a,b].every(i=>Number.isInteger(i)&&i>=0&&i<belt.length))return false;
  [belt[a],belt[b]]=[belt[b],belt[a]];
  return true;
}
function vacantSlot(){return belt.findIndex(id=>!bindingReady(id));}
function inBackpack(id){return inventory[id]>0&&!belt.includes(id);}
let day=.051,free=false;
let settings={audio:true,soundVolume:80,music:true,musicVolume:35,spread:true,sensitivity:1,quality:1.25,cycle:true,thirdPerson:false,frontView:false};
const changes=new Map(),lights=new Map(),litBlocks=new Map(),chests=new Map();
let dashTime=0;
function boxTotal(key){
  return chests.get(key)?.reduce((n,count)=>n+count,0)||0;
}
function transferStack(key,id,deposit,all){
  if(!isBox(blockAt(key)) || !collectible(id))return 0;
  const box=chests.get(key)||Array(materials.length).fill(0);
  const [from,to]=deposit?[inventory,box]:[box,inventory];
  if(!from[id])return 0;
  const moved=all?from[id]:1;
  moveWear(from,to,id,moved);
  from[id]-=moved;to[id]+=moved;
  chests.set(key,box);
  if(deposit&&!inventory[id]&&wearable(id)&&outfits[0][equipment[id].slot]===id)delete outfits[0][equipment[id].slot];
  return moved;
}
function nextSkyTime(){
  const hours=[7,12,18,22],hour=(day+.25)%1*24;
  const next=hours.find(h=>h>hour+.001)||hours[0];
  setHour(next,true);
  return next;
}
let loaded=false, saveOK=true;
function setBlock(x,y,z,t){
  if(!inside(x,y,z)||y===BOTTOM)return;
  const key=index(x,y,z);
  if(typeof movingTimber!=='undefined')movingTimber.delete(key);
  streams.delete(key);crops.delete(key);regrowth.delete(key);grazeDrops.delete(key);
  hullRevision++;trackDevice(x,y,z,t);
  if(lightSource(t))litBlocks.set(key,[x+.5,y+.5,z+.5]);
  else litBlocks.delete(key);
  if(!isBox(t))chests.delete(key);
  if(t===LIGHT) lights.set(key,[x+.5,y+.5,z+.5]);
  else lights.delete(key);
  put(x,y,z,t);
  changes.set(key,t);trackFixture(key,t);trackTown(key,t);
}
function storeGame(){
  try {
    localStorage.setItem(worldKey(),JSON.stringify({
      world:currentWorld,growthVersion:2,practice,skills:saveSkills(),town,civil:saveRealms(),vessel:saveVessel(),berths:saveBerths(),
      player,inventory,wear:saveWear(inventory),brokenTools:[...brokenTools],...beltState(),outfits,day,calendar,free,gameMode:free?'creative':'survival',alternateBelt,settings,samples:planet?Array.from(planet.samples,([id,k])=>[id%materials.length,k]):[],changes:Array.from(changes),details:details.serialize(),food:saveFood(),frontier:saveFrontier(),chests:savedContainers().map(([key,items])=>[key,items,saveWear(items)]),exploration:saveExpedition(),field:saveField(),limits:saveLimits()
    }));
    loaded=true;saveOK=true;
    localStorage.setItem(LAST_WORLD,worldKey());
  } catch { saveOK=false; }
  return saveOK;
}
function restoreGame(world=currentWorld){
  stepMotion=null;
  seated=null;
  if(world!==null&&!validWorld(world))throw Error('ワールド番号が正しくありません');
  if(typeof movingTimber!=='undefined')movingTimber.clear();
  sailing=null;berths.length=0;resetVessel();lastBoom=null;currentWorld=world;loaded=false;saveOK=true;free=false;day=.051;loadSurvival(null);loadSkills(null);
  Object.assign(player,spawn,{vy:0,fly:false,grounded:true});
  useBelts(newBelts());
  loadClimate();resetFrontier();changes.clear();lights.clear();litBlocks.clear();chests.clear();details.restore(null);
  dashTime=0;inventory.fill(0);wornTools.delete(inventory);brokenTools.clear();loadOutfits(null);
  townSites.clear();readTown(null);realmFixtures.clear();magFixtures.clear();generate(world);loadRealms(null);resetExpedition();loadField();
  resetDestinations();
  [inventory[GRASS],inventory[WOOD],inventory[BRICK],inventory[TILE],inventory[WHITE],inventory[PANE]]=[20,32,24,20,24,12];
  let save;
  try { save=JSON.parse(localStorage.getItem(worldKey())); } catch {saveOK=false;}
  if(!save || (world&&(!validWorld(save.world)||worldKey(save.world)!==worldKey())) || !Array.isArray(save.changes) || !Array.isArray(save.inventory) || !validBelt(save.belt)){
    inventory[age.bread]=inventory[age.teaCup]=2;
    loadFood(null);loadFrontier(null);return;
  }
  for(const [key,t] of save.changes){
    if(!validKey(key) || !Number.isInteger(t) || (t!==AIR&&!solid(t)))continue;
    setBlock(...cellAt(key),t);
  }
  if(planet&&Array.isArray(save.samples))for(const r of save.samples){
    if(!Array.isArray(r)||!validKey(r[1])||!sampleMaterial(r[0]))continue;
    planet.samples.set(planet.zone(cellAt(r[1])[0])*materials.length+r[0],r[1]);
  }
  settings={...settings,...save.settings};
  settings.soundVolume=Number.isFinite(save.settings?.soundVolume)?clamp(Math.round(save.settings.soundVolume),0,100):80;
  settings.music=typeof save.settings?.music==='boolean'?save.settings.music:settings.audio!==false;
  settings.musicVolume=Number.isFinite(save.settings?.musicVolume)?clamp(Math.round(save.settings.musicVolume),0,100):35;
  settings.frontView=!!(settings.thirdPerson&&save.settings?.frontView===true);
  free=save.gameMode===undefined?save.free===true:save.gameMode==='creative';day=Number.isFinite(save.day)&&save.day>=0&&save.day<1?save.day:.051;
  loadClimate(save.calendar);
  details.restore(save.details);loadFood(save.food);loadFrontier(save.frontier);
  if(Array.isArray(save.chests))for(const entry of save.chests){
    if(!Array.isArray(entry))continue;
    const [key,items]=entry;
    if(!Number.isInteger(key)||!isBox(blockAt(key))||!Array.isArray(items))continue;
    chests.set(key,materials.map((_,id)=>collectible(id)?Math.max(0,items[id]|0):0));
    loadWear(chests.get(key),entry[2]);
  }
  loadLimits(save.limits);loadExpedition(save.exploration);loadField(save.field);
  inventory.forEach((_,i)=>inventory[i]=Math.max(0,save.inventory[i]|0));
  loadWear(inventory,save.wear);loadBroken(save.brokenTools);loadSkills(save.skills);
  useBelts(readBelts(save,free));
  loadOutfits(save.outfits);

  Object.assign(player,save.player);loadSurvival(save);loadRealms(save.civil);readTown(save.town);
  if(![player.x,player.y,player.z,player.yaw,player.pitch].every(Number.isFinite) ||
    !inside(player.x,player.y,player.z) || collides(player.x,player.y,player.z)) goHome();
  loadVessel(save.vessel);loadBerths(save.berths);loaded=true;
}
function equip(t) {
  if(wearable(t)){
    if(free||inventory[t])outfits[+free][equipment[t].slot]=t;
    return;
  }
  if(shellRound(t))return;
  if(gunRound(t)){chosenRound=t;return;}
  if(isArrow(t)){armArrow(t);return;}
  const i=belt.indexOf(t);
  if(i>=0) chosen=i;
  else belt[chosen]=t;
}
function canMake(recipe) {
  return recipes.includes(recipe)&&(requires[recipe[0]]||[]).every(gearReady)&&recipe[2].every(([t,n])=>inventory[t]>=n);
}
function make(recipe) {
  if(!canMake(recipe) || free) return false;
  for(const [t,n] of recipe[2]){moveWear(inventory,null,t,n);inventory[t]-=n;}
  inventory[recipe[0]]+=recipe[1];
  if(planet?.realms&&planet.zone(player.x)===0&&magitech.parts.has(recipe[0]))magState.home.add(recipe[0]);
  equip(recipe[0]);
  return true;
}
function overlaps(x,y,z) {
  return player.x+radius>x && player.x-radius<x+1 && player.z+radius>z &&
    player.z-radius<z+1 && player.y+bodyHeight>y && player.y<y+1;
}
function bodyBounds(x=player.x,y=player.y,z=player.z) {
  return [[x-radius,y,z-radius],[x+radius,y+bodyHeight,z+radius]];
}
function blocksBody(key) { return intersectsPlane(key,...bodyBounds()); }
function collides(x,y,z) {
  const eps=.00001;
  if(details.panels.size && details.blocked(...bodyBounds(x,y,z)))return true;
  if(!inside(x-radius,0,z-radius)||!inside(x+radius-eps,0,z+radius-eps) || y+bodyHeight>=H) return true;
  for(let i=Math.floor(x-radius+eps);i<=Math.floor(x+radius-eps);i++)
    for(let k=Math.floor(z-radius+eps);k<=Math.floor(z+radius-eps);k++)
      for(let j=Math.floor(y+eps);j<=Math.floor(y+bodyHeight-eps);j++)
        if(solid(get(i,j,k)))return true;
  return false;
}
function goHome() {
  stepMotion=lastBoom=null;
  sailing=null;
  seated=null;
  knockX=knockZ=0;
  dashTime=0;
  if(realmProgress.origin&&realmLanding(realmProgress.origin))return;
  if(!landMother()){
    Object.assign(player,spawn,{vy:0,fly:free,grounded:true});
  }
}
function landMother(){
  if(sailing||vessel?.flying||inChair())return false;
  // Find a nearby floor even if the original landing has been dug out or built over.
  for(let r=0;r<36;r++)for(let i=-r;i<=r;i++)for(let k=-r;k<=r;k++){
    if(Math.max(Math.abs(i),Math.abs(k))!==r)continue;
    const x=spawn.x+i,z=spawn.z+k,y=surface(Math.floor(x),Math.floor(z));
    if(y && y+bodyHeight<H && !collides(x,y,z)){
      Object.assign(player,spawn,{x,y,z,vy:0,fly:false,grounded:true});
      seated=stepMotion=bobber=null;knockX=knockZ=dashTime=0;realmProgress.focus=null;
      return true;
    }
  }
  return false;
}
function moveSide(axis,step,careful){
  if(!step)return;
  const p=player,old=p[axis];p[axis]+=step;
  if(!collides(p.x,p.y,p.z)){
    // When edging backwards over open air keep part of the foot on solid ground.
    if(careful && p.grounded && !collides(p.x,p.y-.1,p.z))p[axis]=old;
    return;
  }
  // An upright fence is a wall, not a block to auto-step onto.
  if(details.panels.size && details.blocked(...bodyBounds(p.x,p.y,p.z),'person',axis==='x'?0:2)){
    p[axis]=old;return;
  }
  // At the waterline lift onto a ledge only with a clear vertical sweep.
  const prevX=axis==='x'?old:p.x,prevZ=axis==='z'?old:p.z;
  const waterAt=y=>get(Math.floor(prevX),Math.floor(y),Math.floor(prevZ))===WATER;
  if(!p.fly&&(waterAt(p.y+.15)||waterAt(p.y-.55))){
    const top=Math.floor(p.y)+1+(p.vy>0&&p.y%1!==0&&Math.ceil(p.y)-p.y<.45?1:0);
    if(top-p.y<=1.45&&!collides(p.x,top,p.z)&&!collides(prevX,top,prevZ)
      &&!collides(prevX,(top+p.y)/2,prevZ)&&collides(p.x,top-.01,p.z)){
      p.y=top;p.vy=0;p.grounded=true;return;
    }
  }
  if((p.grounded||swimming()) && !p.fly && !collides(p.x,p.y+1,p.z) && !collides(axis==='x'?old:p.x,p.y+1,axis==='z'?old:p.z)){
    p.y+=1;
  }else p[axis]=old;
}
function swimming(){
  return get(Math.floor(player.x),Math.floor(player.y+.15),Math.floor(player.z))===WATER;
}
function move(dt,forward,right,up,fast,careful=false){
  if(!free&&player.fly){player.fly=false;player.vy=0;player.grounded=false;}
  mealTime=Math.max(0,mealTime-dt);
  const previousHeight=stepHeight();
  moveBlast(dt);
  if(seated){
    if(!inChair()||forward||right||up||player.fly||knockX||knockZ)seated=null;
    else return false;
  }
  const p=player;
  // Measure only player movement after knockback and collision resolution.
  const wet=swimming(),startX=p.x,startZ=p.z,walkingOnGround=p.grounded;
  const floor=get(Math.floor(p.x),Math.floor(p.y-.01),Math.floor(p.z));
  const standing=p.grounded&&!p.fly&&Math.abs(p.y-Math.round(p.y))<.001;
  if(standing&&floor===LIFT){p.vy=18;p.grounded=false;}
  if(standing&&floor===BRAKE_MAT)dashTime=0;
  else if(standing&&(floor===DASH||floor===RAIL||civilItem(floor)?.slot===23))dashTime=2;
  else dashTime=Math.max(0,dashTime-dt);
  const speed=(p.fly?8:wet?(mealActive('swim')?6:3)*kitMultiplier('swim'):4.75*kitMultiplier('walk')*(dashTime>0?1.65:mealActive('speed')?1.4:standing&&floor===village.path?1.2:1))*(careful?.36:fast?1.72:1)*dt/Math.max(1,Math.hypot(forward,right));
  const beforeStep=p.y;
  moveSide('x',(Math.sin(p.yaw)*forward+Math.cos(p.yaw)*right)*speed,careful);
  moveSide('z',(-Math.cos(p.yaw)*forward+Math.sin(p.yaw)*right)*speed,careful);
  // Follow a one-block drop only while walking off a supported edge.
  // Leave open air, water, launches and deliberate jumps to normal physics.
  if(standing&&p.grounded&&!wet&&!careful&&up<=0&&floor!==SPRING&&civilItem(floor)?.slot!==22&&p.y===beforeStep&&
     (startX!==p.x||startZ!==p.z)&&!collides(p.x,p.y-.01,p.z)&&collides(startX,p.y-.01,startZ)&&
     get(Math.floor(p.x),p.y-1,Math.floor(p.z))!==WATER&&
     !collides(p.x,p.y-1,p.z)&&collides(p.x,p.y-1.01,p.z)){
    p.y-=1;
  }
  const startY=p.y;
  let jump=false,swimVertical=false;
  if(p.fly)p.vy=up*7;
  else if(up>0&&facesAround.some(([dx,dy,dz])=>!dy&&get(Math.floor(p.x+dx*.7),Math.floor(p.y+.2),Math.floor(p.z+dz*.7))===LADDER))p.vy=4;
  else if(wet){
    // Float with the head above water. At diving depth, hold position so
    // the player can examine the seabed. A held ascent lets us board a deck.
    const top=Math.floor(p.y+.15)+1;
    const open=get(Math.floor(p.x),top,Math.floor(p.z))===AIR;
    const water=get(Math.floor(p.x),top-1,Math.floor(p.z))===WATER;
    const drift=open&&water?top-.85-p.y:0;
    swimVertical=!!up;
    p.vy=up>0?5:up<0?-6:Math.abs(drift)<.001?0:clamp(drift/dt,-2.5,2.5);
  }
  else if(standing&&(floor===SPRING||civilItem(floor)?.slot===22)&&!careful)p.vy=15.35;
  else if(up>0 && p.grounded){
    jump=true;p.vy=(floor===MAT?14:mealActive('jump')?11.5:8.4)*kitMultiplier('jump');
  }
  else p.vy=Math.max(-30,p.vy-23*dt);
  const y=p.y+p.vy*dt;
  p.grounded=false;
  if(!collides(p.x,y,p.z))p.y=y;
  else {
    if(p.vy<0){p.grounded=true;p.y=Math.round(p.y);}
    else if(p.vy>0) p.y=Math.floor(p.y+bodyHeight+1)-bodyHeight-.0001;
    p.vy=0;
  }
  if(startY!==beforeStep||stepMotion){
    const delta=startY!==beforeStep?startY-previousHeight:0;
    advanceStep(dt,delta,Math.hypot(p.x-startX,p.z-startZ)/dt);
  }
  if(!p.fly&&!free&&(walkingOnGround||wet||jump)){
    const distance=Math.hypot(p.x-startX,p.z-startZ,swimVertical?p.y-startY:0);
    wearTravel(distance,wet,jump&&p.vy>0&&p.y>startY);
  }
  if(p.y<BOTTOM){goHome();return true;}
  return false;
}
// Traverse cells exactly in ray order. "adj" is the last empty cell on the eye side.
function raycast(origin,dir,range=reach,channel="edit",water=channel==="fishing"){
  const pos=origin.map(Math.floor), step=dir.map(Math.sign);
  const delta=dir.map(d=>d===0?Infinity:Math.abs(1/d));
  const dist=dir.map((d,i)=>d===0?Infinity:((d>0?1:0)+pos[i]-origin[i])/d);
  for(;;) {
    let axis=dist[0]<dist[1]?0:1;if(dist[2]<dist[axis])axis=2;
    if(dist[axis]>range) return null;
    const adj=[...pos],distance=dist[axis];
    if(details.panels.size){
      const key=gridSide(adj,axis,step[axis]>0);
      if(details.panels.has(key)){
        const spot=origin.map((v,i)=>v+dir[i]*dist[axis]);
        const face=details.panels.get(key);
        const switchHit=channel==='switch'&&face.button&&panelAxes[axis].every((v,i)=>Math.abs(spot[v]-gridParts(key)[v+1]-face.button[i])<=.14);
        if(switchHit||channel==='edit'||channel==='fishing'||!details.allows(key,channel==='switch'?'bullet':channel==='camera'?'person':channel))return {panel:key,adj,spot,axis,distance:dist[axis],positive:step[axis]>0};
      }
    }
    pos[axis]+=step[axis];dist[axis]+=delta[axis];
    const id=get(...pos);
    if(channel==='camera'&&softTree(...pos,id))continue;
    if(solid(id)||(water&&id===WATER)) return {x:pos[0],y:pos[1],z:pos[2],adj,id,distance};
  }
}
const sampleMaterial=id=>byCategory['地質・加工'].includes(id)||!!nature.stone[id]||!!nature.timber[id];
function dig(hit) {
  if(!hit || hit.panel || hit.y===BOTTOM || !solid(get(hit.x,hit.y,hit.z)))return false;
  const {x,y,z}=hit;
  if(masteryBarrier(heldTool(),get(x,y,z)))return false;
  if(isBox(get(x,y,z))&&boxTotal(index(x,y,z)))return false;
  if(freightMass(devices.get(index(x,y,z))))return false;
  if(furnaceBusy(index(x,y,z))||machineBusy(index(x,y,z)))return false;
  const crop=crops.get(index(x,y,z));
  if(crop?.paid&&!free)inventory[crop.id]++;
  const rock=get(x,y,z),key=index(x,y,z);
  if(planet&&!changes.has(key)&&sampleMaterial(rock)){
    const sample=planet.zone(x)*materials.length+rock;
    if(!planet.samples.has(sample))planet.samples.set(sample,key);
  }
  if(!free){
    if(isCannon(rock))packPiece(devices.get(key));
    else inventory[rock]++;
  }
  details.removeCell([x,y,z]);
  setBlock(x,y,z,AIR);
  if(grassOrFlower(get(x,y+1,z)))setBlock(x,y+1,z,AIR);
  return true;
}
function place(hit) {
  if(!hit || hit.panel)return 'ブロックの面に近づいてください';
  return installBlock(hit.adj,belt[chosen]);
}
function installBlock(cell,t,trim=null,skin=null) {
  const [x,y,z]=cell;
  if(y>BOTTOM&&crops.has(index(x,y-1,z)))return '先に作物を収穫してください';
  if(!solid(t)||isTool(t))return '設置できない素材です';
  if(!inside(x,y,z))return '島の外には置けません';
  if(!free && !inventory[t])return materials[t][0]+'がありません';
  if(overlaps(x,y,z) || solid(get(x,y,z)))return '少し離れてください';
  if(trim||skin){
    const error=details.fitBlock(cell,trim,skin);
    if(error)return error;
  }
  setBlock(x,y,z,t);
  if(isFurniture(t))devices.get(index(x,y,z)).turn=buildBearing();
  if(isCannon(t))mountPiece(devices.get(index(x,y,z)));
  if(!free)inventory[t]--;
  return '';
}
