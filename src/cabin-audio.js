'use strict';
// Voices are attached to the occupied vessel. Offsets move with it; a
// translated device keeps its identity and its fan does not restart.
const cabinVoices=new Map();
let cabinOwner=null,cabinAlerts=null,cabinYaw=0;
function fadeCabinVoice(key){
  const v=cabinVoices.get(key);
  if(!v)return;
  const now=audioContext.currentTime;
  v.gain.gain.setTargetAtTime(0,now,.012);
  v.source.stop(now+.08);
  cabinVoices.delete(key);
}
function stopCabinSounds(keepHatch=false){
  for(const key of cabinVoices.keys()){
    if(keepHatch&&cabinOwner===vessel&&(key==='hatch'||key==='leak'))continue;
    fadeCabinVoice(key);
  }
  cabinAlerts=null;
  if(!cabinVoices.size)cabinOwner=null;
}
function cabinListener(){
  if(!vessel&&!cabinOwner)return false;
  const inside=inVessel(cabinCell());
  if(cabinOwner!==vessel||!inside)stopCabinSounds();
  if(!inside)return false;
  cabinOwner=vessel;
  return true;
}
function positionCabinVoice(v,ear,yaw,wet,initial=false){
  const point=v.offset.map((n,i)=>n+vessel.lo[i]);
  const mix=spatialMix(ear,yaw,point,24,wet,true);
  if(v.alarm){
    // The panel warning should remain intelligible across a large room.
    mix.pan*=.48;mix.level=Math.max(.64,mix.level);
  }
  placeSound(v,mix,initial);
}
function startCabinVoice(key,name,point,volume,speed,ear,yaw,wet){
  fadeCabinVoice(key);
  const ctx=audioContext,source=ctx.createBufferSource();
  const v={...spatialBus(ctx),source,volume,speed,started:ctx.currentTime,offset:point.map((n,i)=>n-vessel.lo[i]),
    alarm:name==='oxygen'||name==='power'};
  source.buffer=cabinSample(ctx,name);source.loop=name==='blower';
  source.playbackRate.value=speed;source.connect(v.filter);
  if(source.loop)v.gain.gain.value=0;
  positionCabinVoice(v,ear,yaw,wet,!source.loop);
  source.onended=()=>{if(cabinVoices.get(key)===v)cabinVoices.delete(key);};
  source.start(0,source.loop?Math.random()*source.buffer.duration:0);
  cabinVoices.set(key,v);
  return v;
}
function cabinFaceCentre(key){
  const [axis,...p]=gridParts(key);
  return p.map((n,i)=>n+(i===axis?0:.5));
}
function cabinAudioEnabled(){
  return effectsGain&&settings.audio&&settings.soundVolume&&
    (typeof document==='undefined'||!document.hidden)&&cabinListener();
}
function playCabinHatch(pair,open){
  if(!cabinAudioEnabled())return;
  const s=shipSystems();
  if(!pair.every(k=>s.plan?.panels?.has(k)))return;
  const gear=cabinEquipment(s);
  if(!gear.units.length&&!gear.helms.length)return;
  const point=cabinFaceCentre(pair[0]);
  point[1]+=(pair.length-1)*.5;
  const ear=eyePos();
  startCabinVoice('hatch',open?'hatchOpen':'hatchClose',point,.22,1,ear,cabinYaw,get(...ear.map(Math.floor))===WATER);
  if(s.room.sealed)fadeCabinVoice('leak');
}
function playAirLeak(key,remaining){
  if(!cabinAudioEnabled())return;
  const pressure=clamp(remaining/100,0,1),ear=eyePos();
  startCabinVoice('leak','leak',cabinFaceCentre(key),.245*Math.sqrt(pressure),1.7-.76*pressure,
    ear,cabinYaw,get(...ear.map(Math.floor))===WATER);
}

// Read the same supply as lifeStep. The total charge uses the same cells
// as the HUD, including banks not attached to the air circuit.
function cabinLevels(s){
  const gear=cabinEquipment(s);
  if(!gear.units.length&&!gear.helms.length)return null;
  const net=airSupply(s);
  const fans=net.cells?cabinVents(s).filter(d=>net.parts.includes(d)):[];
  const charging=!vessel.isolated&&gear.cells.some(d=>poweredLoads.has(d.key));
  const charge=gear.cells.length?100*storedEnergy(gear.cells)/(CELL_MAX*gear.cells.length):0;
  // Suppress the startup warnings while the respective gauge is refilling.
  const level=(value,limit)=>value<=limit/2?2:value<=limit?1:0;
  const oxygen=fans.length?0:level(vessel.oxygen,20);
  const power=charging?0:level(charge,10);
  return {fans,oxygen,power,panel:gear.helms[0]||gear.units[0]};
}
function nextCabinAlarm(timer,levels,dt){
  // Independent countdowns plus a shared pause keep both signals distinct.
  timer.gap=Math.max(0,timer.gap-dt);
  for(const name of ['oxygen','power']){
    const level=levels[name];
    timer[name]=level?Math.min(timer[name]-dt,level===2?2:5):0;
  }
  if(timer.gap>0)return;
  const due=['oxygen','power'].filter(k=>levels[k]&&timer[k]<=0);
  if(!due.length)return;
  const name=due.sort((a,b)=>timer[a]-timer[b])[0];
  timer[name]=levels[name]===2?2:5;
  timer.gap=.85;
  return name;
}
function tickCabinSounds(dt,ear,yaw,wet){
  cabinYaw=yaw;
  if(!cabinListener())return;
  const s=shipSystems(),levels=cabinLevels(s);
  if(!levels){stopCabinSounds();return;}
  const {fans,panel}=levels;
  const distance=d=>Math.hypot(d.x+.5-ear[0],d.y+.5-ear[1],d.z+.5-ear[2]);
  const nearby=fans.sort((a,b)=>distance(a)-distance(b)).slice(0,3);
  const load=1-vessel.oxygen/100,speed=.88+.34*load;
  const volume=(.077+.047*load)/Math.sqrt(Math.max(1,nearby.length));
  for(const [key,v] of cabinVoices){
    if(v.source.loop){
      if(!nearby.includes(key)){fadeCabinVoice(key);continue;}
      v.volume=volume;
      if(speed!==v.speed){
        v.speed=speed;v.source.playbackRate.setTargetAtTime(speed,audioContext.currentTime,.15);
      }
    }else if(v.alarm&&!levels[key]||key==='leak'&&s.room.sealed){
      fadeCabinVoice(key);continue;
    }
    positionCabinVoice(v,ear,yaw,wet);
  }
  for(const d of nearby)if(!cabinVoices.has(d)){
    startCabinVoice(d,'blower',[d.x+.5,d.y+.5,d.z+.5],volume,speed,ear,yaw,wet);
  }
  cabinAlerts??={gap:0,oxygen:0,power:0};
  const leak=cabinVoices.get('leak');
  if(leak)cabinAlerts.gap=Math.max(cabinAlerts.gap,.62-(audioContext.currentTime-leak.started));
  const alarm=nextCabinAlarm(cabinAlerts,levels,dt);
  if(alarm)startCabinVoice(alarm,alarm,[panel.x+.5,panel.y+.5,panel.z+.5],
    levels[alarm]===2?.124:.093,1,ear,yaw,wet);
}
