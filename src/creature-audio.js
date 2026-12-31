'use strict';
// Voice, gait, audible radius in blocks, call level, gait weight and tuning.
// Keep the livestock and expedition catalogues separate: both start at id 0.
function creatureTimbre(call,gait,range,level,weight,pitch=1){
  return {call,gait,range,level,weight,pitch};
}
const stockTimbres=[
  creatureTimbre('stag','hoof',22,.072,.84),
  creatureTimbre('grunt','pat',17,.14,1.14),
  creatureTimbre('bleat','hoof',19,.106,.81),
  creatureTimbre('moo','hoof',24,.155,1.24),
  creatureTimbre('bird','skitter',15,.066,.43),
  creatureTimbre('snuffle','pat',8,.073,.52,.75),
  creatureTimbre('howl','pat',30,.118,.94),
  creatureTimbre('neigh','hoof',28,.107,1.3),
  creatureTimbre('oink','pat',16,.116,.94),
  creatureTimbre('bark','pat',22,.143,.83),
  creatureTimbre('cluck','skitter',14,.091,.59)
];
const wildTimbres={
  hare:creatureTimbre('pip','pat',9,.052,.58,1.17),
  deer:stockTimbres[0],fox:creatureTimbre('yip','pat',19,.101,.72,1.24),
  shell:stockTimbres[5],frog:creatureTimbre('frog','plop',12,.079,.46),
  crab:creatureTimbre('click','skitter',9,.083,.64),
  newt:creatureTimbre('snuffle','plop',9,.085,.58,.53),
  boar:creatureTimbre('grunt','pat',12,.108,.7,1.47),
  bill:creatureTimbre('bill','plop',11,.09,.74)
};
const beastTimbres=[
  creatureTimbre('slime','plop',15,.107,.89),
  creatureTimbre('beetle','skitter',17,.136,1.14),
  creatureTimbre('bat','flap',18,.073,1.14),
  creatureTimbre('snarl','pat',23,.163,1.12),
  creatureTimbre('crystal','hoof',21,.083,1.14,1.19),
  creatureTimbre('root','skitter',16,.122,1.15,.7),
  creatureTimbre('wisp','drift',21,.086,.96),
  creatureTimbre('boulder','thud',26,.177,1.63),
  creatureTimbre('spider','skitter',16,.114,1.05,1.24),
  creatureTimbre('dragon','thud',28,.198,1.29)
];
const sushiTimbre=creatureTimbre('pip','pat',7,.036,.43,.81);
const tofuTimbre=creatureTimbre('slime','plop',7,.043,.5,1.42);
function creatureTimbreFor(a){
  if(a.beast)return beastTimbres[a.beast.form];
  if(a.animal)return wildTimbres[a.animal.form];
  if(a.kind)return a.tofu?tofuTimbre:sushiTimbre;
  return stockTimbres[a.species];
}
const gaitRange=p=>5+6*p.weight;
function creaturePitch(a,p){
  const tune=a.beast?[1,.88,1.25,.76,1.12][a.beast.temper]:a.growth?1.32:a.animal?.i===8?1.13:1;
  return p.pitch*tune;
}
const creatureTracks=new Map(),creatureVoices=new Set();
let creatureTime=0,nextCreatureCall=0,nextCreatureStep=0;
function fadeCreature(v){
  const now=audioContext.currentTime;
  v.gain.gain.setTargetAtTime(0,now,.006);
  v.source.stop(now+.04);v.floor?.stop(now+.04);
  creatureVoices.delete(v);
}
function stopCreatures(){
  for(const v of creatureVoices)fadeCreature(v);
  creatureTracks.clear();
  creatureTime=nextCreatureCall=nextCreatureStep=0;
}
// Read the same half cycles as the animated legs. No events on a stalled
// path, a teleport, a newly streamed actor, or the first frame after a menu.
function creatureEvents(dt,emit){
  creatureTime+=dt;
  let call,step;
  for(const group of [herd,field.walkers,expedition.active,foodActors])for(const a of group){
    if(a.gone||a.sleeping||a.chill||a.fuse||a.y>=SPACE_Y)continue;
    const p=creatureTimbreFor(a);
    if(!p)continue;
    const distance=foodDistance(a);
    if(distance>=p.range)continue;
    const phase=a.kind?Math.floor(a.step/TAU):Math.floor(a.phase/Math.PI);
    const alert=!!(a.wind||a.counter||a.alert||a.scared);
    let track=creatureTracks.get(a);
    if(!track||track.profile!==p){
      track={profile:p,phase,x:a.x,z:a.z,callAt:creatureTime+(a.kind?6:1)+Math.random()*4+distance*.13,reactAt:0};
      creatureTracks.set(a,track);
    }
    track.seen=creatureTime;
    if(alert&&!track.alert&&creatureTime>=track.reactAt){
      track.callAt=creatureTime;track.reactAt=creatureTime+4;
    }
    track.alert=alert;
    const priority=distance/p.range-(alert?1:0)+(a.kind?.36:0);
    if(creatureTime>=track.callAt&&creatureTime>=nextCreatureCall&&(!call||priority<call.priority))
      call={a,track,priority};
    // A fast follower can complete one cell before the next half cycle.
    const arrived=track.to&&track.to===a.node&&creatureTime-(track.landed??-1)>.2;
    if(phase!==track.phase||arrived){
      const moved=Math.hypot(a.x-track.x,a.z-track.z);
      if(moved>.0001&&moved<.85){
        track.landed=creatureTime;
        if(creatureTime>=nextCreatureStep&&distance<gaitRange(p)&&(!step||priority<step.priority))
          step={a,track,priority};
      }
    }
    track.to=a.to;track.phase=phase;track.x=a.x;track.z=a.z;
  }
  for(const [actor,track] of creatureTracks)if(track.seen!==creatureTime)creatureTracks.delete(actor);
  // In a herd, give the closest active animal priority. Do not queue old steps.
  if(call){
    const {a,track}=call;
    track.callAt=creatureTime+(a.beast?5:a.kind?15:9)+Math.random()*10;
    nextCreatureCall=creatureTime+(track.alert?.68:1.75+Math.random()*1.12);
    emit(a,track.profile,false);
  }
  if(step){
    nextCreatureStep=creatureTime+.09;
    emit(step.a,step.track.profile,true);
  }
}

// Ears stay with the avatar, including in tight spaces. Heading comes from
// the actual rendered view, including the front camera and its FPS fallback.
function creatureMix(ear,yaw,point,range,wet){
  const dx=point[0]-ear[0],dy=point[1]-ear[1],dz=point[2]-ear[2];
  const d=Math.hypot(dx,dy,dz),r=d/range;
  if(r>=1)return {level:0,pan:0,cutoff:500};
  const scale=Math.max(.8,d),sin=Math.sin(yaw),cos=Math.cos(yaw);
  const pan=.94*(dx*cos+dz*sin)/scale;
  const behind=Math.max(0,(dz*cos-dx*sin)/scale);
  const blocked=!clearSight(ear,point,'camera');
  const level=(1-r*r)**2/Math.hypot(1,d/5)*(1-.23*behind)*(blocked?.34:1)*(wet?.21:1);
  const cutoff=wet?520:blocked?1250:(13000-7800*behind)*(1-.65*r);
  return {level,pan,cutoff};
}
function placeCreatureVoice(v,ear,yaw,wet,initial=false){
  const {a,range}=v;
  const point=[a.x,a.y+v.height,a.z];
  const mix=creatureMix(ear,yaw,point,range,wet);
  v.placedAt=creatureTime;
  const tune=(param,value)=>{
    if(initial)param.value=value;
    else param.setTargetAtTime(value,audioContext.currentTime,.025);
  };
  tune(v.gain.gain,v.volume*mix.level);
  tune(v.filter.frequency,mix.cutoff);
  if(v.pan)tune(v.pan.pan,mix.pan);
}
function creatureSample(ctx,name,material){
  const key=material?'foot'+material:'creature/'+name;
  if(!effectBuffers.has(key))effectBuffers.set(key,material?
    makeEffect(ctx,'foot',material):makeCreatureVoice(ctx,name));
  return effectBuffers.get(key);
}
function playCreature(a,p,step,ear,yaw,wet){
  if(creatureVoices.size>=12)return;
  const ctx=audioContext,source=ctx.createBufferSource(),gain=ctx.createGain();
  const filter=ctx.createBiquadFilter(),pan=ctx.createStereoPanner?.();
  const air=p.gait==='flap'||p.gait==='drift';
  const v={a,profile:p,source,gain,filter,pan,range:step?gaitRange(p):p.range,
    height:air?.8:step?.14:(a.animal||a.kind)?.36:.65,
    volume:step?.054*p.weight:p.level};
  const rate=creaturePitch(a,p)*(.94+Math.random()*.12);
  source.buffer=creatureSample(ctx,step?p.gait:p.call);
  source.playbackRate.value=rate;
  source.connect(filter);
  // Mix the contact sound of the actual surface underneath the gait.
  if(step&&!air){
    const [x,y,z]=a.to&&a.progress>.5?a.to:a.node;
    const floor=ctx.createBufferSource(),blend=ctx.createGain();
    floor.buffer=creatureSample(ctx,null,soundSurface(get(x,y-1,z)));
    floor.playbackRate.value=rate/Math.sqrt(p.weight);
    blend.gain.value=.82;floor.connect(blend).connect(filter);
    v.floor=floor;
  }
  filter.Q.value=-3;filter.connect(gain);gain.connect(pan||effectsGain);
  if(pan)pan.connect(effectsGain);
  placeCreatureVoice(v,ear,yaw,wet,true);
  creatureVoices.add(v);
  (v.floor||source).onended=()=>creatureVoices.delete(v);
  source.start();v.floor?.start();
}
function tickCreatureSounds(dt,yaw){
  if(!settings.audio||!settings.soundVolume||!effectsGain||document.hidden||
     player.y>=SPACE_Y||planet?.zone(Math.floor(player.x))===1){
    stopCreatures();return;
  }
  const ear=eyePos(),wet=get(...ear.map(Math.floor))===WATER;
  creatureEvents(dt,(a,p,step)=>playCreature(a,p,step,ear,yaw,wet));
  for(const v of creatureVoices){
    if(creatureTracks.get(v.a)?.profile!==v.profile)fadeCreature(v);
    else if(creatureTime-v.placedAt>=.03)placeCreatureVoice(v,ear,yaw,wet);
  }
}
