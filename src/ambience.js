'use strict';
// The original islands and older continental saves predate the wild biome map.
const islandSoundZones={meadow:'草原',cherry:'桜林',dune:'乾燥地',marsh:'湿地',taiga:'寒帯',ridge:'山地',crystal:'丘陵'};
function soundZone(x,y,z){
  if(planet&&outer(x,z)&&planet.contains(x,z)){
    const p=planet.profile(x,z);
    if(planet.wild)return planet.wild.zone(p);
    if(p.volcanic)return '火山';
    if(p.ice)return '寒帯';
    if(p.river||p.shore)return '河畔';
    if(p.h<=1||p.coastal)return '海岸';
    if(p.dune||p.biome==='赤砂原')return '乾燥地';
    if(p.local==='桜の林')return '桜林';
    if(p.h>23||p.cliff||p.biome==='岩石荒野')return '山地';
    return p.biome||'温帯';
  }
  if(y<4)return '海岸';
  return islandSoundZones[regions[islandAt(x,z)]]||'温帯';
}
// Call density changes with the local sunrise, sunset and temperature.
// The values scale the frequency of visits, not the animal population.
function natureMix(s,zone,yaw){
  const sea=zone==='海岸'||zone==='海溝',wet=['湿地','汽水林','河畔','雨林'].includes(zone);
  const woods=wet||['桜林','温帯','丘陵','寒帯'].includes(zone);
  const bare=zone==='乾燥地'||zone==='火山',ridge=zone==='山地'||zone==='寒帯';
  const storm=s.kind==='storm',winter=s.season===3;
  const mix={wind:(.027+.009*s.speed)*(ridge||sea||bare?1.28:woods?.84:1),
    tone:(woods?420:bare?290:195)+s.speed*22+(winter?95:0),
    pan:.52*Math.sin(s.wind*Math.PI/4-yaw),rain:storm?.265:s.rain?.153:0,
    level:1,cutoff:10500,calls:{}};
  const calls=mix.calls;
  if(storm)calls.thunder=1;
  if(storm||s.body||s.snow||s.temp<0||zone==='火山')return mix;
  const rise=sunRise(s.date),sunset=24-rise;
  const dawn=Math.max(0,1-Math.abs(s.hour-rise-.5)/2);
  const dusk=Math.max(0,1-Math.abs(s.hour-sunset)/1.8);
  if(s.light||dawn>.5){
    const activity=(.62+dawn*1.25+dusk*.45)*(s.rain?.32:1);
    if(sea)calls.gull=activity;
    else calls.bird=activity*(bare?.19:woods?1.1:.74)*[1.2,.87,.62,.34][s.season];
  }else if(woods&&!s.rain)calls.owl=.55;
  if(sea||bare||winter||s.temp<8)return mix;
  if(wet&&s.temp>=12&&(s.rain||!s.light||dusk>.25))calls.frog=s.rain?1.5:.68+dusk;
  if(s.rain)return mix;
  if(s.light&&s.season===1&&s.temp>=20&&s.hour>rise+1){
    calls.cicada=(woods?1.3:.63)*(1-dusk*.75);
  }else if(!s.light||dusk>.2){
    if(s.season===2)calls.bellbug=.92+dusk;
    else if(s.temp>=13)calls.cricket=(wet?1.4:.88)*(s.season===0?.5:1);
  }
  return mix;
}
function listenerMix(){
  const eye=eyePos(),[x,y,z]=eye.map(Math.floor),s=climateAt(player.x,player.y,player.z);
  if(s.kind==='vacuum'||get(x,y,z)===WATER)return null;
  const mix=natureMix(s,s.body?'惑星':soundZone(x,y,z),player.yaw);
  const roof=weatherRoof(x,z);
  if(roof<=eye[1])return mix;
  // Count the overhead material, not the height of the ceiling. A tall
  // wooden hall should not sound like a tunnel. Leaves let treble through.
  let solids=0;
  for(let h=y+1;h<roof;h++){
    const id=get(x,h,z);
    if(surfaceSolid[id]&&!naturalCrown(id)&&++solids>=6)return null;
  }
  const canopy=!solids&&Number.isInteger(roof)&&naturalCrown(get(x,roof-1,z));
  mix.level=canopy?.82:.48/Math.max(1,solids);
  mix.cutoff=canopy?6500:1700/Math.max(1,solids);
  return mix;
}

// All sources pass through the same sheltered listener and the existing SE bus.
// Timers use gameplay time. No delayed callbacks survive a pause or a world change.
const natureIntervals={bird:4,gull:8,owl:14,cicada:3.6,cricket:2.4,bellbug:3.4,frog:4.2,thunder:15};
const natureLevels={bird:.063,gull:.065,owl:.084,cicada:.043,cricket:.026,bellbug:.032,frog:.097,thunder:.54};
let ambience=null,ambienceDt=0;
function natureSource(ctx,bus,name,loop=false,variant=0){
  const source=ctx.createBufferSource(),gain=ctx.createGain();
  const pan=ctx.createStereoPanner?.(),filter=loop?ctx.createBiquadFilter():null;
  const key=name+variant;
  if(!effectBuffers.has(key))effectBuffers.set(key,makeNatureSound(ctx,name,variant));
  source.buffer=effectBuffers.get(key);source.loop=loop;
  gain.gain.value=0;
  source.connect(filter||gain);
  if(filter){filter.connect(gain);filter.Q.value=name==='wind'?3:-3;}
  gain.connect(pan||bus);
  if(pan)pan.connect(bus);
  return {source,gain,pan,filter};
}
function startAmbience(ctx){
  const low=ctx.createBiquadFilter(),level=ctx.createGain();
  low.Q.value=-3;level.gain.value=0;
  low.connect(level).connect(effectsGain);
  const wind=natureSource(ctx,low,'wind',true);
  wind.source.start();
  return {low,level,wind,rain:null,waits:{},voices:new Set()};
}
function stopAmbience(){
  ambienceDt=0;
  if(!ambience)return;
  const {level,wind,rain,voices}=ambience,now=audioContext.currentTime;
  ambience=null;
  level.gain.setTargetAtTime(0,now,.012);
  wind.source.stop(now+.09);
  rain?.source.stop(now+.09);
  for(const voice of voices)voice.source.stop(now+.09);
}
function updateNatureCalls(ctx,bus,calls,dt){
  const {voices,waits}=bus,now=ctx.currentTime;
  for(const name in waits)if(!calls[name])delete waits[name];
  for(const v of voices)if(!calls[v.name]&&!v.fading){
    v.fading=true;v.gain.gain.setTargetAtTime(0,now,.07);
    v.source.stop(now+.45);
  }
  for(const name in calls){
    const interval=natureIntervals[name]/calls[name];
    waits[name]??=name==='thunder'?2+Math.random()*2:.65+Math.random()*Math.min(6,interval*.5);
    waits[name]-=dt;
    if(waits[name]>0)continue;
    waits[name]=interval*(.65+Math.random()*.7);
    let variant=0;
    if(name==='bird'){
      variant=bus.lastBird==null?Math.floor(Math.random()*3):(bus.lastBird+1+Math.floor(Math.random()*2))%3;
      bus.lastBird=variant;
    }else if(name==='thunder')variant=Math.floor(Math.random()*2);
    const v=natureSource(ctx,bus.low,name,false,variant);
    v.name=name;voices.add(v);
    v.source.onended=()=>voices.delete(v);
    v.source.playbackRate.value=.89+Math.random()*.21;
    v.gain.gain.value=natureLevels[name]*(.64+.36*Math.random());
    if(v.pan)v.pan.pan.value=(Math.random()-.5)*(name==='thunder'?.7:1.65);
    v.source.start();
  }
}
function tickAmbience(dt){
  if(!settings.audio||!settings.soundVolume||document.hidden||!window.AudioContext){
    stopAmbience();return;
  }
  ambienceDt+=dt;
  if(ambienceDt<.1)return;
  const step=ambienceDt;ambienceDt=0;
  const mix=listenerMix();
  if(!mix){stopAmbience();return;}
  const ctx=effectContext(),now=ctx.currentTime;
  const bus=ambience??=startAmbience(ctx);
  const gust=.91+.18*Math.sin(now*1.46)+.14*Math.sin(now*.77)+.06*Math.sin(now*3.11);
  const smooth=(param,value)=>param.setTargetAtTime(value,now,.23);
  smooth(bus.level.gain,mix.level);
  smooth(bus.low.frequency,mix.cutoff);
  smooth(bus.wind.gain.gain,mix.wind*gust);
  smooth(bus.wind.filter.frequency,mix.tone*gust);
  if(bus.wind.pan)smooth(bus.wind.pan.pan,mix.pan);
  if(mix.rain&&!bus.rain){
    bus.rain=natureSource(ctx,bus.low,'rain',true);
    bus.rain.filter.frequency.value=6800;
    bus.rain.source.start();
  }
  if(bus.rain){
    smooth(bus.rain.gain.gain,mix.rain*(.86+.14*gust));
    if(!mix.rain&&bus.rain.gain.gain.value<.0001){
      bus.rain.source.stop();bus.rain=null;
    }
  }
  updateNatureCalls(ctx,bus,mix.calls,step);
}
