'use strict';
// The powered circuit also locates the emitters on a custom ship. Cache
// only the wiring. Charge and propellant can change between steps.
function pilotCircuits(s){
  if(s.controls)return s.controls;
  const helms=shipDevices(HELM).filter(d=>facesAround.some(off=>{
    const p=off.map((v,i)=>v+[d.x,d.y,d.z][i]);
    return inVessel(p)&&s.room.cells.has(index(...p));
  }));
  const buses=s.nets.filter(r=>r.parts.some(d=>helms.includes(d))&&r.parts.some(d=>d.id===THRUSTER)
    &&r.parts.some(d=>d.id===AIR_UNIT&&ventsInto(d,s.room)));
  return s.controls={helms,buses};
}
function pilotBus(buses){
  return buses.reduce((best,r)=>!best||storedEnergy(r.cells)>storedEnergy(best.cells)?r:best,null);
}
// One grid step is one transaction. Each outbound step also purchases the
// exact reverse step, so waiting under life support cannot spend the return.
function flightPlan(preview=false){
  if(!vessel||!preview&&!vessel.isolated)return {error:'地上電源を切り離してください'};
  const s=shipSystems();
  if(s.error)return {error:s.error};
  const feet=cabinCell();
  if(Math.abs(player.y-feet[1])>=.025||!(
    s.plan.cells.has(index(...shiftCell(feet,1,-1)))||
    s.plan.panels.get(gridKey(1,feet))?.pass.person===false))return {error:'船の床に立ってください'};
  const {helms,buses}=pilotCircuits(s);
  if(!helms.length)return {error:'船室に面した操縦盤が必要です'};
  if(!shipDevices(THRUSTER).length)return {error:'星晶推進器を設置してください'};
  const ready=airSupply(s);
  if(ready.error)return ready;
  const bus=pilotBus(buses);
  if(!bus)return {error:'電源・循環器・操縦盤・推進器の4台を同じ船内配線に接続してください'};
  let cargo=0;
  for(const c of s.plan.cells.values())cargo+=(c.box?.reduce((sum,n)=>sum+n,0)||0)+freightMass(c.device);
  const mass=s.plan.cells.size+Math.ceil(cargo/8);
  // Only fuel on the live propulsion circuit can assist. A canister pays
  // the mechanical part of a round trip. Guidance still needs electricity.
  const tanks=bus.parts.filter(d=>d.id===THRUSTER);
  const loaded=tanks.reduce((n,d)=>n+(d.propellant||0),0);
  // The reserve is cargo until an interplanetary jump actually succeeds.
  // Leave any partial reserve intact when approaching orbit with <4 units.
  const reserved=keepJumpFuel()?Math.min(legFuel,loaded):0;
  const fuel=vessel.boost===false?0:loaded-reserved;
  const dryMass=s.plan.cells.size+Math.ceil((cargo-fuel)/8);
  const dryCost=1+Math.ceil(dryMass/32),cost=fuel?1:dryCost;
  const energy=storedEnergy(bus.cells),assisted=Math.min(fuel,Math.floor(energy/2));
  const range=assisted+Math.floor((energy-2*assisted)/(2*dryCost));
  const error=vessel.oxygen<20?'空気が20%以上になるまで循環させてください':!range?'往復できる電力がありません':'';
  return {bus,cost,dryCost,range,mass,cargo,error,tanks,loaded,fuel,reserved};
}
// Transient motion is deliberately outside the saved vessel and route.
// A rejected step also has a cooldown, but never produces thrust.
let flightMotion=null;
const pilotInterval=()=>vessel?.ascending||vessel?.returning&&inSpace(cabinCell()[1]) ? .16 : .24;
// The pilot moves one cell per committed command. There is no continuous
// throttle: estimate drive effort from the manoeuvre, mass and fuel used.
function flightOutput(step,mass){
  if(!step?.period)return {speed:0,power:.14};
  const speed=1/step.period;
  const thrust=step.axis===1?(step.sign>0?.62:.28):.44;
  const load=Math.min(.14,mass/720);
  return {speed,power:Math.min(1,thrust+.024*speed+load+(step.assisted?.14:0))};
}
// Use the same drive state for exhaust light and sound. A prepaid
// reverse step works even when the ordinary battery is empty.
function flightDrive(s=shipSystems()){
  if(!vessel?.flying||s.error)return null;
  const bus=pilotBus(pilotCircuits(s).buses);
  const step=vessel.cooldown>0&&flightMotion?.v===vessel&&flightMotion.period?flightMotion:null;
  if(!bus||!step&&(!vessel.pump||!storedEnergy(bus.cells)))return null;
  const tanks=step?.tanks??bus.parts.filter(d=>d.id===THRUSTER);
  return {step,tanks,...flightOutput(step,step?.mass??s.plan.cells.size)};
}
function onLandingSurface(){
  const {lo,hi}=vessel,y=lo[1];
  for(let x=lo[0];x<=hi[0];x++)for(let z=lo[2];z<=hi[2];z++){
    if(!solid(get(x,y,z)))continue;
    const below=get(x,y-1,z);
    if(solid(below)||below===WATER)return true;
    // A panel fixed to the belly travels with the ship, not the pad.
    const face=gridKey(1,[x,y,z]);
    if(details.panels.get(face)?.pass.person===false&&!shipSystems().plan?.panels.has(face))return true;
  }
  return false;
}
function beginPilot(){
  if(vessel?.flying)return '操縦中です';
  const {error}=flightPlan();if(error)return error;
  flightMotion=null;
  const route=vessel.moored?vessel.route:[];
  Object.assign(vessel,{flying:true,returning:false,moored:false,ascending:false,external:true,route,cooldown:0});
  Object.assign(player,{fly:false,vy:0,grounded:true});
  return '';
}
function endPilot(keepRoute=false){
  const moored=keepRoute&&vessel.route.length>0;
  if(moored)vessel.berth=cabinCell();else delete vessel.berth;
  Object.assign(vessel,{flying:false,returning:false,ascending:false,moored,route:moored?vessel.route:[],cooldown:0});
}
// The existing emergency home command takes only the player. Leave the
// landing accessible even after that command or a fall out of the world.
function boardMooredShip(){
  const p=vessel?.berth;
  if(!vessel?.moored||!p||!inVessel(p)||!planet?.zone(p[0]))return '停泊した船がありません';
  const [x,y,z]=p;
  if(collides(x+.5,y,z+.5)||get(...p)===WATER)return '停泊時の船室が塞がっています';
  seated=null;knockX=knockZ=dashTime=0;
  Object.assign(player,{x:x+.5,y,z:z+.5,vy:0,fly:false,grounded:true});
  return '';
}
// The reserve pays for the original reverse steps even when ordinary
// batteries are empty. Never resume from outside a sealed cabin.
function resumeReturn(){
  if(!vessel?.moored||!vessel.route?.length)return '帰路の記録がありません';
  const s=shipSystems();
  if(s.error)return s.error;
  if(!s.nets.some(net=>[SHIP_CELL,AIR_UNIT,HELM,THRUSTER].every(id=>net.parts.some(d=>d.id===id))))
    return '船内の機器と配線を復旧してください';
  flightMotion=null;
  Object.assign(vessel,{moored:false,flying:true,returning:true,isolated:true,ascending:false,external:true,cooldown:0});
  Object.assign(player,{fly:false,vy:0});
  return '';
}
function pilotStep(axis,sign,period=pilotInterval()){
  if(!vessel?.flying||!axes.includes(axis)||![1,-1].includes(sign))return '操縦を開始してください';
  const r=vessel.route,code=(axis+1)*sign,reverse=r.at(-1)===-code;
  if(vessel.returning&&!reverse)return '帰航中です';
  const plan=reverse?null:flightPlan();
  if(plan?.error)return plan.error;
  if(!reverse&&r.length>=512)return '航路上限です。帰航してください';
  // The skiff starts one block above its pad. Its original berth also
  // counts as a landing when retracing the final descent.
  const lift=axis===1&&sign>0&&((!r.length&&!inSpace(player.y))||onLandingSurface());
  const msg=shiftHull(vessel.lo,vessel.hi,axis,sign,true);
  if(msg)return msg;
  if(reverse)r.pop();
  else{
    drawEnergy(plan.bus.cells,plan.cost*2);
    if(plan.fuel)plan.tanks.find(d=>d.propellant>0).propellant--;
    r.push(code);
  }
  const land=axis===1&&sign<0&&((reverse&&!r.length&&!inSpace(player.y))||onLandingSurface());
  flightMotion={v:vessel,axis,sign,period,assisted:!!plan?.fuel,tanks:plan?.tanks,mass:plan?.mass,
    cue:lift?'liftoff':land?'touchdown':''};
  return '';
}
// Voluntary, interruptible climb. This only controls the normal pilot inputs.
// Interplanetary legs include powered descent and reserve the inverse
// manoeuvre. Only the terrain profile sets the pad, never a player's roof.
const legFuel=4,legEnergy=12;
function keepJumpFuel(){
  return !!planet?.realms&&!free&&vessel?.reserveFuel!==false;
}
function landingPoint(target){
  const b=planet.bodies[target],size=hullSize(vessel.lo,vessel.hi);
  const x=(target?b.x+(target===3?20:0):64)-Math.floor(size[0]/2);
  const z=(target?b.z:98)-Math.floor(size[2]/2);
  let ground=BOTTOM;
  for(let i=x;i<x+size[0];i++)for(let j=z;j<z+size[2];j++){
    if(!target)ground=Math.max(ground,surface(i,j,true)-1);
    else{
      const p=planet.profile(i,j);
      ground=Math.max(ground,p.h,p.water);
    }
  }
  return [x,ground+1,z];
}
function jumpWorld(target){
  if(!vessel?.flying||vessel.returning||!inSpace(cabinCell()[1]))return '宇宙で操縦中に選択してください';
  if(!planet||!Number.isInteger(target)||!planet.bodies[target]||target===planet.zone(player.x))return '別の天体を選択してください';
  if(vessel.route.length>=512)return '航路上限です。帰航してください';
  const plan=flightPlan();
  if(plan.error)return plan.error;
  if(plan.loaded<legFuel||storedEnergy(plan.bus.cells)<legEnergy)return '惑星航行にはロケット燃料4個と電力12が必要です';
  const jump=vessel.lo.slice(),land=landingPoint(target);
  const error=shiftHull(vessel.lo,vessel.hi,1,1,true,land.map((v,i)=>v-jump[i]));
  if(error)return error;
  drawEnergy(plan.bus.cells,legEnergy);
  let left=legFuel;
  for(const d of plan.tanks){
    const n=Math.min(left,d.propellant||0);
    if(n){d.propellant-=n;left-=n;}
  }
  vessel.route.push({jump,land});vessel.ascending=false;
  flightMotion={v:vessel,cue:'touchdown',tanks:plan.tanks,assisted:true,mass:plan.mass};
  return '';
}
function reverseLeg(k){
  if(!k.land.every((n,i)=>n===vessel.lo[i]))return '記録された着陸地点に戻ってください';
  const error=shiftHull(vessel.lo,vessel.hi,1,1,true,k.jump.map((n,i)=>n-k.land[i]));
  if(!error){
    vessel.route.pop();
    flightMotion={v:vessel,cue:'liftoff',assisted:true};
  }
  return error;
}
// Include a margin for life support through the longest frame-limited ascent.
function ascentInfo(plan=flightPlan(true)){
  const steps=Math.max(0,SPACE_Y-cabinCell()[1]);
  if(!steps||!plan.bus)return {steps,error:plan.error};
  const assisted=Math.min(steps,plan.fuel);
  const transit=plan.reserved===legFuel?legEnergy:0;
  // The reverse thrust is prepaid, but the occupied cabin still draws power.
  const support=transit?Math.ceil((steps+1)*.35):0;
  const required=Math.ceil(2*assisted+2*plan.dryCost*(steps-assisted)+steps*.35)+transit+support;
  const energy=Math.floor(storedEnergy(plan.bus.cells));
  const error=plan.error||((vessel.route?.length||0)+steps>512?'航路の空きが足りません':
    energy<required?'宇宙まであと電力 '+(required-energy):'');
  return {steps,required,energy,error,transit};
}
function beginAscent(){
  const {steps,error}=ascentInfo();
  if(!steps)return '宇宙を航行中です';
  if(error)return error;
  if(!vessel.flying){
    const isolated=vessel.isolated;
    vessel.isolated=true;
    const msg=beginPilot();
    if(msg){vessel.isolated=isolated;return msg;}
  }
  vessel.returning=false;vessel.ascending=true;
  return '';
}
function closestRock(){
  const p=cabinCell();
  let best;
  for(const rock of asteroids){
    const delta=rock.pos.map((v,i)=>v-p[i]);
    const distance=Math.hypot(...delta);
    if(!best||distance<best.distance)best={...rock,delta,distance};
  }
  return best;
}
function steerVessel(dt,forward,right,vertical){
  const v=vessel;
  if(vertical||Math.hypot(forward,right)>.25)v.ascending=false;
  v.cooldown=Math.max(0,(v.cooldown||0)-dt);
  if(v.cooldown>0)return '';
  let axis,sign,leg;
  if(v.returning&&v.route.at(-1)?.jump)leg=v.route.at(-1);
  else if(v.returning&&v.route.length){
    const code=v.route.at(-1);axis=Math.abs(code)-1;sign=-Math.sign(code);
  }else if(v.ascending){axis=1;sign=1;}
  else if(vertical){axis=1;sign=Math.sign(vertical);}
  else{
    const c=Math.cos(player.yaw),s=Math.sin(player.yaw);
    const x=forward*s+right*c,z=-forward*c+right*s;
    if(Math.max(Math.abs(x),Math.abs(z))<.25)return '';
    axis=Math.abs(x)>Math.abs(z)?0:2;sign=Math.sign(axis===0?x:z);
  }
  const space=inSpace(cabinCell()[1]),period=pilotInterval();
  const error=leg?reverseLeg(leg):pilotStep(axis,sign,period);
  v.cooldown=error ? .5 : period;
  if(error){flightMotion=null;v.returning=v.ascending=false;return error;}
  if(v.returning&&!v.route.length){endPilot();return '出発地点に帰着しました';}
  if(!space&&inSpace(cabinCell()[1])){
    v.ascending=false;
    if(planet?.zone(player.x))return planet.bodies[planet.zone(player.x)].name+'の上空　船室で航行先を選べます';
    const rock=closestRock();
    return '宇宙空間　'+rock.name+' まで '+Math.ceil(rock.distance)+'マス';
  }
  if(space&&!inSpace(cabinCell()[1]))return '大気圏に入りました';
  return '';
}
// Only operate the pair selected by the pilot. An obstructed bottom half must
// leave the upper half unchanged.
function cabinHatches(){
  if(!vessel)return [];
  const plan=inspectHull(vessel.lo,vessel.hi);
  if(plan.error)return [];
  const doors=[];
  for(const [key,f] of plan.panels){
    if(f.kind!=='slider')continue;
    const [a,...p]=gridParts(key),other=gridKey(a,shiftCell(p,1));
    if(a!==1&&plan.panels.get(other)?.kind==='slider'&&!doors.some(row=>row.includes(key)))doors.push([key,other]);
  }
  return doors;
}
function toggleHatch(pair){
  if(vessel.flying)return '操縦を終えてください';
  const open=!pair.some(k=>details.panels.get(k).pass.person);
  if(!open&&pair.some(blocksBody))return bodyError;
  // Both halves move together. An internal hatch may still leave a sealed room.
  for(const k of pair)if(details.panels.get(k).pass.person!==open)changePass(k,'person',false);
  playCabinHatch(pair,open);
  if(open){
    const room=shipSystems().room;
    if(!room?.sealed)loseCabinAir(room);
  }
  return '';
}

// This build uses exactly the same blocks, detachable doors and paid copper
// as a hand-built craft. No starting charge, implicit wires or special lift.
function skiffLayout(){
  const blocks=[[0,-1,0,THRUSTER],[-1,0,0,SHIP_CELL],[1,0,0,AIR_UNIT],[0,0,-1,HELM],
    [-1,1,0,PANE],[1,1,0,PANE],[0,1,-1,LENS],[0,2,0,PANE],[-2,0,0,WIND],[-2,-1,0,IRON]];
  for(const x of [-1,0,1])for(const z of [-1,0,1]){
    if(!x&&!z)continue;
    if(x&&z)blocks.push([x,0,z,z>0?BLUE_LAMP:WHITE],[x,1,z,z<0?PANE:CYAN]);
    else blocks.push([x,-1,z,IRON],[x,2,z,z?WHITE:CYAN]);
  }
  const bill=new Map([[SLIDER,2],[CU_EDGE,2],[CU_PIN,4]]);
  for(const [,,,id] of blocks)bill.set(id,(bill.get(id)||0)+1);
  return {blocks,bill};
}
// Simulate only backpack withdrawals. Reuse a tool or facility across branches
// and carry batch remainders into the next order. Wind power can be recovered
// from the oil works for the skiff before launch.
function skiffPreparation(){
  const stock=inventory.slice(),raw=new Map(),jobs=new Map(),gear=new Set();
  const book=new Map(recipes.map(r=>[r[0],r]));
  function take(id,amount){
    const have=Math.min(amount,stock[id]);
    stock[id]-=have;
    const missing=amount-have;
    const learn=magitech.parts.has(id)&&!magKnown(id)&&!jobs.has(id);
    if(!missing&&!learn)return;
    const recipe=book.get(id),plant=processes.get(id);
    if(!recipe&&!plant){raw.set(id,(raw.get(id)||0)+missing);return;}
    const count=plant?plant.output:recipe[1],runs=Math.max(1,Math.ceil(missing/count));
    for(const [k,n] of plant?plant.inputs:recipe[2])take(k,n*runs);
    for(const k of plant?[plant.station]:requires[id]||[]){
      if(gear.has(k))continue;
      gear.add(k);
      if(hearths.includes(k)){
        if(nearbyFire(k))continue;
        take(FUEL,1);
      }
      if((plant||hearths.includes(k))&&[...devices.values()].some(d=>d.id===k&&
        Math.hypot(d.x+.5-player.x,d.y+.5-player.y,d.z+.5-player.z)<=4))continue;
      take(k,1);
    }
    stock[id]+=runs*count-missing;
    jobs.set(id,(jobs.get(id)||0)+runs);
  }
  for(const [id,n] of skiffLayout().bill)take(id,n);
  take(PROPELLANT,legFuel);
  // Reserve home parts for the first pass through the three-world tree.
  for(const id of magitech.ids)if(!magKnown(id)){
    for(const [k,n] of magItem(id).cost)if(!civilItem(k)&&!magItem(k))take(k,n);
  }
  return {raw,jobs,gear};
}
function buildSkiff(){
  if(vessel)return '登録済みの船があります';
  if(cabinCell()[1]+5>=BAND)return '試験艇は島の近くで建造してください';
  const {blocks:parts,bill}=skiffLayout();
  if(!free){
    const missing=[...bill].filter(([id,n])=>inventory[id]<n).map(([id,n])=>materials[id][0]+' ×'+(n-inventory[id]));
    if(missing.length)return '足りない材料　'+missing.join('、');
  }
  const [x,base,z]=cabinCell();
  // Clear ground cover without replacing flowers or moving animals.
  const y=base+1+Number(solid(get(x,base-1,z))||[-2,-1,0,1].some(i=>[-1,0,1].some(k=>grassOrFlower(get(x+i,base,z+k)))));
  const at=(i,j,k)=>[x+i,y+j,z+k];
  const lo=at(-1,-1,-1),hi=at(1,2,1);
  const space={lo:at(-2,-1,-1),hi};
  if(!inside(...space.lo)||!inside(...hi))return '地図の端から離れてください';
  for(const o of [...foodActors,...herd])if(!o.gone&&[o.node,o.to].some(p=>p&&inVessel(p,space)))
    return '生き物から少し離れてください';
  for(let i=-2;i<=1;i++)for(let j=-1;j<=2;j++)for(let k=-1;k<=1;k++){
    const p=at(i,j,k);
    if(get(...p)!==AIR||crops.has(index(...shiftCell(p,1,-1))))return '足元から幅4・高さ4・奥行3の空間が必要です';
    for(const [group,keys] of Object.entries(boxSlots(p)))if(keys.some(key=>details[group==='faces'?'panels':group].has(key)))return '部品から少し離れてください';
  }
  if(surface(x-2,z)>y-1)return '風車の上に障害物があります';
  if(!free)for(const [id,n] of bill)inventory[id]-=n;
  for(const [i,j,k,id] of parts){
    setBlock(...at(i,j,k),id);
    if(typeof invalidate==='function')invalidate(x+i,z+k);
  }
  for(const j of [0,1])details.attach(gridSide(at(0,j,0),2,true),panelKit('slider'),loose);
  for(const i of [-2,0]){
    const parent=cellParent(at(i,0,i<0?0:-1));
    details.claim(details.edges,gridKey(0,at(i,0,0)),'copper',parent,!free);
    for(const a of [i,i+1])details.claim(details.points,gridKey(3,at(a,0,0)),'copper',parent,!free);
  }
  Object.assign(player,{x:x+.5,y,z:z+.5,fly:false,grounded:true,vy:0,yaw:0,pitch:0});
  return registerVessel(lo,hi);
}
