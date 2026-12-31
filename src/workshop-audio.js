'use strict';
// Continuous friction and individual mechanical cycles have different clocks.
// Pitch follows shaft speed gently. Tooth contacts keep the exact cadence.
function runningSound(d,rpm,bed,volume,range,cycle='',angle=d.angle||0){
  const turns=Math.abs(rpm)/60;
  const speed=clamp(.46+.54*Math.sqrt(turns),.48,1.96);
  const phase=Math.sign(rpm)*angle/TAU;
  return {bed,cycle,range,volume:volume*Math.min(1.22,speed),speed,rate:turns,phase};
}
function gearSound(d,teeth){
  const s=runningSound(d,d.rpm,'bearing',.102,15);
  const hz=teeth*s.rate;
  // Pick a one-second pulse train near the desired rate. Even a worm-driven
  // wheel at 2.5 rpm produces separate audible clicks, not subsonic rumbles.
  const count=s.rate>=.5&&s.rate<=2?teeth:
    hz<1.5?1:hz<5?3:hz<12?6:hz<36?24:hz<=72?48:96;
  s.cycle='teeth'+count;s.rate=hz/count;s.phase=s.phase*teeth/count;
  return s;
}
function processingSound(d){
  const p=millRecipe(d),b=d.bin;
  if(!b||b.stock<p.need||b.ready+p.give>32*p.give||!machineRate(d,p))return null;
  switch(d.id){
    case POWER_HAMMER:return runningSound(d,d.rpm,'bearing',.24,23,'hammer');
    case LOOM:return runningSound(d,d.rpm,'bearing',.106,16,'loom');
    case SAWMILL:return runningSound(d,d.rpm,'saw',.105,21);
    case SPINNER:return runningSound(d,d.rpm,'fan',.071,13);
    case SETTLER:return runningSound(d,d.rpm,'water',.075,11);
    case POTTER_WHEEL:return runningSound(d,d.rpm,'bearing',.059,11);
    case OIL_PRESS:return runningSound(d,d.rpm,'grind',.105,14,'piston');
    case LATHE:case DRILL_PRESS:case MILLING:return runningSound(d,d.rpm,'saw',.082,17);
    default:return runningSound(d,d.rpm,'grind',.122,17);
  }
}
function freightSound(d){
  if(!lineEnabled(d))return null;
  if(isWorkshop(d.id)){
    if(orderWait(d))return null;
    const period=jobSpec(d).seconds;
    return d.id===ASSEMBLER?runningSound(d,60/period,'motor',.081,14,'piston',TAU*d.job.seconds/period):
      runningSound(d,60,'motor',.071,15);
  }
  if(isGatherer(d.id)){
    if(d.parcel||!d.workTime)return null;
    if(d.id===OIL_RIG)return runningSound(d,120/gatherPeriod(d),'motor',.117,18,'piston',2*TAU*d.workTime/gatherPeriod(d));
    if(d.id===LOGGER)return treeTarget(d).reason?null:runningSound(d,80,'saw',.092,17);
    if(d.id===MINER)return drillTarget(d).reason?null:runningSound(d,60,'grind',.13,19);
    const f=scanField(d);
    return f.ready.length||f.open.length&&d.seeds?runningSound(d,60,'fan',.066,12):null;
  }
  return d.parcel&&!d.blocked&&d.travel<parcelSeconds?runningSound(d,60,'bearing',.055,9):null;
}
function workshopProfile(d){
  const id=d.id;
  // The propulsion voice replaces the stationary drive only during a paid step.
  if((id===STEAM||id===MOTOR)&&boatMoving(sailing)&&boatEngine(sailing)===d)return null;
  if(id===CAMP)return fires.has(d.key)?{bed:'embers',volume:.188,range:15,speed:1}:null;
  if(isFurnace(id)){
    if(!heatSource(d))return null;
    const h=d.heat,hot=(h?.temperature||0)/100;
    if(id===EAF)return {bed:'arc',volume:h?.left ? .106 : .043,range:16,speed:1};
    const boosted=airSource(d)||h?.air>0;
    return {bed:'draft',volume:.112+.048*hot+(boosted?.077:0),range:19,
      speed:.8+.23*hot+(boosted?.22:0)};
  }
  if(id===STEAM||id===WIND||id===WATERWHEEL||id===GEO_GEN){
    const rpm=sourceRPM(d);
    if(!rpm)return null;
    if(id===GEO_GEN)return runningSound(d,rpm,'motor',.096,16);
    if(id===STEAM)return runningSound(d,rpm,'draft',.157,22,'steam');
    return id===WIND?runningSound(d,rpm,'fan',.046,14):runningSound(d,rpm,'water',.086,16);
  }
  if(isFreight(id))return freightSound(d);
  if(id===PISTON){
    const crank=d.rod?.c;
    return crank?.rpm&&!crank.jam?runningSound(d,crank.rpm,'bearing',.113,16,'piston',crank.angle-d.rod.phase):null;
  }
  if(id===DRIVE_BELT){
    const driver=d.span?.a;
    return driver?.rpm&&!driver.jam?runningSound(d,driver.rpm*sheaveRadius(driver)/.2,'fan',.044,8):null;
  }
  if(!d.rpm||d.jam||d.disengaged)return null;
  if(gearTeeth(id))return gearSound(d,gearTeeth(id));
  if(processing[id])return processingSound(d);
  if(id===MOTOR)return runningSound(d,d.rpm,'motor',.085,15);
  if(id===BLOWER)return canBlow(d)?runningSound(d,d.rpm,'bearing',.148,16,'bellows',d.angle-Math.PI/2):null;
  if(id===SCREW_PUMP)return pumping(d)?runningSound(d,d.rpm,'water',.099,14):null;
  if(id===MAINSPRING&&!d.release&&(!d.canWind||d.charge>=springLimit))return null;
  if(screwMotion(id)&&d.feed){
    const increasing=d.rpm*(d.feed.reverse?-1:1)>0;
    if(d.obstacle||(increasing?d.feed.travel>=100:d.feed.travel<=0))return null;
  }
  if(id===WORM)return runningSound(d,d.rpm,'grind',.076,13);
  return rotary(id)?runningSound(d,d.rpm,'bearing',.044,9):null;
}

const workshopVoices=new Map(),workshopLimit=10;
let workshopClock=0;
function audibleWorkshops(ear){
  const nearby=[];
  for(const group of [devices,burning])for(const d of group.values()){
    if(d.y>=SPACE_Y)continue;
    const x=d.x+.5,y=d.y+.65,z=d.z+.5;
    const dist2=(x-ear[0])**2+(y-ear[1])**2+(z-ear[2])**2;
    if(dist2>=23*23)continue;
    const s=group===burning?{bed:'embers',volume:.144,range:13,speed:1.12}:workshopProfile(d);
    if(!s||dist2>=s.range**2)continue;
    // Give existing loops a slight preference to prevent churn on a busy line.
    const score=s.volume*(1-dist2/s.range**2)**2/Math.sqrt(1+dist2/25)*(workshopVoices.has(d)?1.12:1);
    nearby.push({d,s,point:[x,y,z],score});
  }
  // The decorative fireplace is a permanent light, not a fuelled device.
  for(const [key,point] of litBlocks){
    const dist2=(point[0]-ear[0])**2+(point[1]-ear[1])**2+(point[2]-ear[2])**2;
    if(dist2>=100||blockAt(key)!==FIREPLACE)continue;
    const s={bed:'embers',volume:.12,range:10,speed:.88};
    nearby.push({d:point,s,point,score:s.volume*(1-dist2/100)**2/Math.sqrt(1+dist2/25)});
  }
  return nearby.sort((a,b)=>b.score-a.score).slice(0,workshopLimit);
}
function workshopLoop(v,name,speed,phase,level){
  const ctx=audioContext,source=ctx.createBufferSource(),trim=ctx.createGain();
  source.buffer=workshopSample(ctx,name);source.loop=true;source.playbackRate.value=speed;
  trim.gain.value=level;source.connect(trim).connect(v.filter);
  source.start(0,(phase-Math.floor(phase))*source.buffer.duration);
  return source;
}
function startWorkshop(d,s){
  const v={...spatialBus(audioContext),bed:s.bed,cycle:s.cycle,speed:s.speed,rate:s.rate};
  v.gain.gain.value=0;
  const trim=s.cycle==='hammer' ? .14 : s.cycle ? .43 : 1;
  v.texture=workshopLoop(v,s.bed,s.speed,Math.random(),trim);
  if(s.cycle&&s.cycle!=='hammer')v.pulses=workshopLoop(v,s.cycle,s.rate,s.phase,1);
  workshopVoices.set(d,v);return v;
}
function fadeWorkshop(d,v){
  const now=audioContext.currentTime;
  v.gain.gain.setTargetAtTime(0,now,.014);
  for(const source of [v.texture,v.pulses,v.strike])source?.stop(now+.095);
  workshopVoices.delete(d);
}
function stopWorkshop(){
  for(const [d,v] of workshopVoices)fadeWorkshop(d,v);
  workshopClock=0;
}
function hammerStroke(d,v){
  // pressArt places the head at its lowest point at 3/4 of a turn.
  const sign=Math.sign(d.rpm),turn=sign*(d.angle/TAU-.75);
  const phase=turn-Math.floor(turn+1e-9);
  if(v.sign===sign&&v.phase-phase>.5){
    const strike=audioContext.createBufferSource();
    strike.buffer=workshopSample(audioContext,'hammer');
    strike.playbackRate.value=.97+Math.random()*.06;
    strike.connect(v.filter);strike.start();v.strike=strike;
  }
  v.sign=sign;v.phase=phase;
}
function tickWorkshop(dt,yaw,ear,wet){
  workshopClock+=dt;
  if(workshopClock<.05)return;
  workshopClock=0;
  const nearest=audibleWorkshops(ear),now=audioContext.currentTime;
  const trim=1/Math.sqrt(1+.14*Math.max(0,nearest.length-2));
  for(const [d,v] of workshopVoices){
    const item=nearest.find(item=>item.d===d);
    if(!item||item.s.bed!==v.bed||item.s.cycle!==v.cycle)fadeWorkshop(d,v);
  }
  for(const {d,s,point} of nearest){
    const v=workshopVoices.get(d)||startWorkshop(d,s);
    v.volume=s.volume*trim;
    if(v.speed!==s.speed){
      v.speed=s.speed;v.texture.playbackRate.setTargetAtTime(s.speed,now,.045);
    }
    if(v.pulses&&v.rate!==s.rate){
      v.rate=s.rate;v.pulses.playbackRate.setTargetAtTime(s.rate,now,.016);
    }
    if(s.cycle==='hammer')hammerStroke(d,v);
    placeSound(v,spatialMix(ear,yaw,point,s.range,wet,true));
  }
}
