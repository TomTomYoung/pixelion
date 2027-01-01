'use strict';
// SFX share Web Audio with the score, but have their own output and mute.
let audioContext,effectsGain,insightVoice;
const insightRingAt=.20;
const effectBuffers=new Map(),worldVoices=new Set();
const listenerVacuum=()=>inSpace(player.y)||planet?.zone(Math.floor(player.x))===1;
const impactLevels={hit:.175,dig:.26,place:.185,foot:.085,land:.17};
// Two resonances, noise bandwidth, ring time and proportion of pitched sound.
const surfaceVoices={
  wood:[244,530,1420,.135,.78],stone:[373,1813,3800,.109,.48],
  metal:[765,1978,4500,.285,.82],glass:[1540,3250,6400,.264,.72],
  earth:[107,242,560,.14,.39],grass:[136,346,2650,.15,.13],
  sand:[95,168,3900,.19,.06],green:[225,651,5750,.13,.04]
};
function soundSurface(id){
  if([IRON,COPPER,STEEL,RAIL,STEEL_WINDOW,STEEL_RAIL].includes(id))return 'metal';
  if([PANE,STAINED,LATTICE,GLACIER].includes(id))return 'glass';
  if([SAND,RED_SAND,REGOLITH].includes(id))return 'sand';
  if([GRASS,MOSS].includes(id))return 'grass';
  if([HERB,DAISY,POPPY,BELL].includes(id))return 'green';
  if([CLAY,MUD].includes(id))return 'earth';
  return workSurfaces.get(id)?.kind||'stone';
}
const waterLevels={splash:.26,wade:.135,swim:.13,dive:.17,surface:.165,
  bubbles:.075,cast:.12,bite:.18,shore:.056,stream:.067};
// Synthesize short, non-looping samples once. Slight playback-rate variation
// keeps successive blows distinct without building an audio graph per grain.
function makeEffect(ctx,name,mat){
  const rate=24000,ambient=name==='shore'||name==='stream';
  const length=impactLevels[name] ? .46 : ambient ? 2.1 : .85;
  const buffer=ctx.createBuffer(1,Math.ceil(rate*length),rate),out=buffer.getChannelData(0);
  function burst(at,duration,volume,hz,endHz,grain,attack=.001){
    const first=Math.round(at*rate),n=Math.min(out.length-first,Math.ceil(duration*rate));
    const decay=Math.exp(-5/n),rise=Math.exp(-1/(attack*rate));
    const coefficient=1-Math.exp(-TAU*hz/rate);
    let low=0,dc=0,phase=0,env=1,start=1;
    for(let i=0;i<n;i++){
      let signal;
      if(grain){
        low+=coefficient*(2*Math.random()-1-low);
        dc+=.014*(low-dc);
        signal=low-dc;
      }else{
        phase+=TAU*(hz+(endHz-hz)*i/n)/rate;
        signal=Math.sin(phase);
      }
      out[first+i]+=volume*signal*env*(1-start)*Math.min(1,(n-i)/80);
      env*=decay;start*=rise;
    }
  }
  const noise=(at,duration,volume,hz,attack)=>burst(at,duration,volume,hz,hz,true,attack);
  const tone=(at,duration,volume,hz,end=hz)=>burst(at,duration,volume,hz,end,false);
  if(name==='insight'){
    // Two quick, springy pops followed by the glassy ring of the bulb.
    for(const [at,hz] of [[0,690],[.092,872]]){
      tone(at,.086,.96,hz,hz*1.22);
      tone(at,.044,.27,hz*2,hz*2.5);
      tone(at,.028,.32,hz*.72,hz);
    }
    tone(insightRingAt,.055,.38,1660,815);
    tone(insightRingAt,.65,.78,1172);
    tone(insightRingAt,.53,.23,1176);
    tone(insightRingAt,.27,.27,2980);
    tone(insightRingAt,.16,.09,4540);
  }else if(impactLevels[name]){
    const [lo,hi,cut,ring,mix]=surfaceVoices[mat];
    const foot=name==='foot'||name==='land',soft=foot||name==='place';
    const tune=soft?.69:1;
    const bell=mat==='glass'||mat==='metal';
    tone(0,.115,foot?.49:.27,soft?138:205,64);
    noise(0,Math.min(.13,ring*.7),1-mix*.81,cut*tune,.0007);
    tone(.002,ring,mix*.86,lo*tune,lo*tune*(bell?1:.92));
    tone(.001,ring*.83,mix*(soft?.18:.46),hi*tune);
    if(soft)noise(.03,.14,.32,cut*.68,.008);
    if(bell)tone(.003,ring*1.4,mix*.25,hi*tune*1.35);
    if(mat==='wood')tone(.017,.081,.27,lo*tune*1.7);
    const chips=name==='dig'?11:mat==='green'||mat==='sand'?5:2;
    for(let i=0;i<chips;i++){
      const t=.008+i*(name==='dig'?.022:.012)+Math.random()*.008;
      noise(t,.05+ring*.45,(.51-mix*.36)/(1+i*.19),cut*(.45+Math.random()));
      if(name==='dig')tone(t,ring*.6,mix*.44/(1+i*.18),lo*(.8+Math.random()*2.8));
    }
  }else if(ambient){
    for(let i=0;i<16;i++){
      const t=i*.078,f=name==='shore'?480:1120;
      noise(t,.83,.65,f*(.6+Math.random()),.09);
      noise(t,.46,.16,f*3.1,.055);
    }
  }else{
    const deep=name==='dive'||name==='bubbles',small=name==='cast'||name==='bite';
    if(name!=='bubbles'){
      const f=deep?380:small?2900:1800;
      noise(0,.51,.91,f,.009);
      noise(.045,.72,.67,f*1.6,.047);
      tone(.001,.17,.29,small?365:158,74);
    }
    const count=name==='splash'?47:small?6:deep?10:24;
    for(let i=0;i<count;i++){
      const t=.012+(deep?Math.random():Math.random()**2)*(small?.16:.57);
      const f=(deep?135:small?570:285)*(.7+Math.random()*2.1);
      const bubble=deep||i%4===0;
      tone(t,(bubble?.092:.035)+Math.random()*.06,(bubble?.2:.08)+Math.random()*.16,f,f*(bubble?1.55:1.23));
      if(!deep)noise(t,.095+Math.random()*.06,.33,1250+Math.random()*2450,.006);
    }
    if(name==='bite')tone(.075,.145,.48,645,1320);
  }
  let peak=.001;
  for(const sample of out)peak=Math.max(peak,Math.abs(sample));
  for(let i=0;i<out.length;i++)out[i]/=peak;
  return buffer;
}
function effectContext(){
  if(!audioContext)audioContext=new AudioContext();
  const ctx=audioContext;
  if(ctx.state==='suspended')ctx.resume().catch(()=>{});
  if(!effectsGain){
    effectsGain=ctx.createGain();effectsGain.gain.value=settings.soundVolume/100;
    effectsGain.connect(ctx.destination);
  }
  return ctx;
}
function syncEffects(){
  if(!settings.audio||!settings.soundVolume)quietWorld();
  if(effectsGain)effectsGain.gain.setTargetAtTime(settings.audio?settings.soundVolume/100:0,audioContext.currentTime,.008);
}
function stopAirSounds(){
  stopAmbience();stopCreatures();stopWorkshop();
  for(const source of worldVoices)source.stop();
  worldVoices.clear();
}
function quietWorld(keepHatch=false){
  insightVoice?.stop();insightVoice=null;
  stopAirSounds();stopVehicles();stopCabinSounds(keepHatch);
  soundTravel=0;shoreWait=0;strokeWait=0;
}
function sfx(name,id,level=1){
  if(!settings.audio||!settings.soundVolume||!window.AudioContext||document.hidden)return;
  try{
    const ctx=effectContext();
    // A personal notification, not sound propagating through the air.
    const insight=name==='insight';
    if(!insight&&listenerVacuum())return;
    const gain=ctx.createGain(),now=ctx.currentTime;
    gain.connect(effectsGain);
    const volume=insight?.145:impactLevels[name]||waterLevels[name];
    if(volume){
      const mat=impactLevels[name]?soundSurface(id):'',key=name+mat;
      if(!effectBuffers.has(key))effectBuffers.set(key,makeEffect(ctx,name,mat));
      const source=ctx.createBufferSource();
      source.buffer=effectBuffers.get(key);
      gain.gain.value=volume*level;
      source.connect(gain);
      if(insight){
        insightVoice?.stop();insightVoice=source;
        source.onended=()=>{if(insightVoice===source)insightVoice=null;};
      }else{
        source.playbackRate.value=.91+Math.random()*.18;
        source.onended=()=>worldVoices.delete(source);
        worldVoices.add(source);
      }
      source.start();
      return;
    }
    const osc=ctx.createOscillator();
    const [f,to,duration,amplitude]={
      shot:[168,28,.21,.097],salvo:[104,19,.47,.135],shoot:[460,75,.105,.075],impact:[202,80,.15,.07],pet:[595,1185,.155,.069],eat:[352,106,.23,.1],warn:[780,525,.097,.06],
      burst:[141,22,.55,.19],tap:[680,390,.065,.044],
      craft:[510,1140,.17,.052],fly:[290,1250,.38,.055],jump:[165,340,.125,.04]
    }[name];
    osc.type=(name==='shot'||name==='salvo'||name==='burst')?'sawtooth':'triangle';
    osc.frequency.setValueAtTime(f,now);
    osc.frequency.exponentialRampToValueAtTime(to,now+duration);
    gain.gain.setValueAtTime(amplitude,now);gain.gain.exponentialRampToValueAtTime(.0001,now+duration);
    osc.onended=()=>worldVoices.delete(osc);worldVoices.add(osc);
    osc.connect(gain);osc.start();osc.stop(now+duration);
  }catch{settings.audio=false;syncOptions();}
}

let soundTravel=0,shoreWait=0,strokeWait=0;
function soundContact(){
  return {y:player.y,vy:player.vy,ground:player.grounded,wet:swimming(),
    submerged:get(...eyePos().map(Math.floor))===WATER};
}
// Only sample exposed water near the listener, on the cadence of the waves.
function shoreSound(emit){
  const [x,y,z]=[player.x,player.y,player.z].map(Math.floor);
  let nearest=5,flow=false;
  for(let dx=-4;dx<=4;dx++)for(let dz=-4;dz<=4;dz++){
    if(dx*dx+dz*dz>=nearest*nearest)continue;
    for(let dy=-2;dy<=1;dy++){
      if(!waterWell(x+dx,y+dy,z+dz)||get(x+dx,y+dy+1,z+dz)!==AIR)continue;
      const distance=Math.hypot(dx,dy,dz);
      if(distance>=nearest||!clearSight(eyePos(),[x+dx+.5,y+dy+1.02,z+dz+.5]))continue;
      nearest=distance;
      flow=streams.has(index(x+dx,y+dy,z+dz))||!!(planet&&outer(x+dx,z+dz)&&planet.profile(x+dx,z+dz).river);
    }
  }
  if(nearest<5)emit(flow?'stream':'shore',null,1-nearest/5);
}
// The centre of the player can be over air while a heel is on a tread.
function footMaterial(){
  const {x,y,z}=player,below=Math.floor(y-.01);
  const at=(dx,dz)=>get(Math.floor(x+dx),below,Math.floor(z+dz));
  const centre=at(0,0);
  if(solid(centre))return centre;
  for(const dx of [-radius,radius])for(const dz of [-radius,radius]){
    const edge=at(dx,dz);
    if(solid(edge))return edge;
  }
  return ROCK;
}
function travelSounds(dt,travel,before,emit=sfx){
  const now=soundContact();
  if(vessel?.flying||seated||travel>2||Math.abs(now.y-before.y)>3){
    soundTravel=0;return;
  }
  shoreWait-=dt;strokeWait-=dt;
  if(shoreWait<=0){
    shoreWait=1.15+Math.random()*.65;
    if(now.submerged)emit('bubbles',null,.65);
    else shoreSound(emit);
  }
  if(sailing||player.fly){soundTravel=0;return;}
  if(now.wet!==before.wet||now.submerged!==before.submerged){
    if(!before.wet&&now.wet)emit('splash',null,clamp(.62-before.vy*.045,.55,1.3));
    else if(now.submerged!==before.submerged)emit(now.submerged?'dive':'surface');
    else emit('wade');
    soundTravel=0;strokeWait=.26;
  }else if(now.wet){
    soundTravel+=Math.hypot(travel,now.y-before.y);
    if(soundTravel>=1.3&&strokeWait<=0){
      emit(now.submerged?'bubbles':'swim');soundTravel=0;strokeWait=.33;
    }
  }else if(now.ground){
    if(!before.ground&&before.vy< -2){
      emit('land',footMaterial(),clamp(-before.vy/9,.55,1.35));soundTravel=0;
    }else if(travel>0){
      soundTravel+=travel;
      if(soundTravel>=1.55){emit('foot',footMaterial());soundTravel%=1.55;}
    }
  }else{
    if(before.ground&&now.vy>0)emit('jump');
    soundTravel=0;
  }
}

// Ears stay with the avatar, including in tight spaces. Heading comes from
// the actual rendered view, including the front camera and its FPS fallback.
function spatialMix(ear,yaw,point,range,wet,cell=false,structure=false){
  const dx=point[0]-ear[0],dy=point[1]-ear[1],dz=point[2]-ear[2];
  const d=Math.hypot(dx,dy,dz),r=d/range;
  if(r>=1)return {level:0,pan:0,cutoff:500};
  const scale=Math.max(.8,d),sin=Math.sin(yaw),cos=Math.cos(yaw);
  const pan=.94*(dx*cos+dz*sin)/scale;
  // Vibrations propagate through the ship, so interior walls do not
  // shadow them. Low frequencies have a narrower stereo image.
  if(structure)return {level:(1-r*r)**2/Math.hypot(1,d/9),pan:pan*.46,cutoff:270};
  const behind=Math.max(0,(dz*cos-dx*sin)/scale);
  // A solid machine emits from its own cell. Only an intervening block
  // or closed panel should muffle it, never the casing of the source.
  const hit=d>.01&&raycast(ear,[dx/d,dy/d,dz/d],d-.005,'camera');
  // A moving cart occupies its destination before its wheels get there.
  const sourceCell=cell===true?point:cell;
  const blocked=hit&&(!sourceCell||hit.panel||hit.x!==Math.floor(sourceCell[0])||
    hit.y!==Math.floor(sourceCell[1])||hit.z!==Math.floor(sourceCell[2]));
  const level=(1-r*r)**2/Math.hypot(1,d/5)*(1-.23*behind)*(blocked?.34:1)*(wet?.21:1);
  const cutoff=wet?520:blocked?1250:(13000-7800*behind)*(1-.65*r);
  return {level,pan,cutoff};
}
function spatialBus(ctx){
  const filter=ctx.createBiquadFilter(),gain=ctx.createGain(),pan=ctx.createStereoPanner?.();
  filter.Q.value=-3;filter.connect(gain);gain.connect(pan||effectsGain);
  if(pan)pan.connect(effectsGain);
  return {filter,gain,pan};
}
function placeSound(v,mix,initial=false){
  const tune=(param,value)=>{
    if(initial)param.value=value;
    else param.setTargetAtTime(value,audioContext.currentTime,.025);
  };
  tune(v.gain.gain,v.volume*mix.level);
  tune(v.filter.frequency,mix.cutoff);
  if(v.pan)tune(v.pan.pan,mix.pan);
}
function tickSpatialSounds(dt,yaw){
  if(!settings.audio||!settings.soundVolume||!effectsGain||document.hidden){
    quietWorld();
    if(flightMotion)flightMotion.cue='';
    return;
  }
  const ear=eyePos(),wet=get(...ear.map(Math.floor))===WATER,vacuum=listenerVacuum();
  if(vacuum)stopAirSounds();
  else{
    tickCreatureSounds(dt,yaw,ear,wet);
    tickWorkshop(dt,yaw,ear,wet);
  }
  tickVehicles(yaw,ear,wet,flightSounds(dt,ear,vacuum),vacuum);
  // Cabin air and onboard warnings remain audible above the atmosphere.
  tickCabinSounds(dt,ear,yaw,wet);
}
