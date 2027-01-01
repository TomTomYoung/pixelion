'use strict';
// The right hand is the current belt slot. The five other slots reference stock,
// never copies of it. Keep creative choices separate from the adventure save.
const outfitSlots=Object.keys(wearSlots).filter(s=>s!=='hand');
let outfits=[{},{}],meleeDelay=0,guardFlash=0;
// Passive events can happen outside an input action. Flush changes to
// the HUD and save after the event, including simultaneous slot breaks.
let kitDirty=false;
const kitBreaks=[];
function wearKit(id,cost=1){
  if(free||!equipment[id]?.life||cost<=0)return;
  const before=toolLife(id);
  if(wearHeld(id,cost)){kitBreaks.push(id);kitDirty=true;}
  else if(toolLife(id)!==before)kitDirty=true;
}
// Distance in blocks per full point. Fractions travel with the item. Only
// whole-point changes refresh the HUD, not every physics substep.
const apparelStride={top:48,bottom:32,feet:16};
const fashionSlots=Object.keys(apparelStride);
function wearTravel(distance,wet,jumped){
  if(free||(!distance&&!jumped))return;
  for(const slot of fashionSlots){
    const id=wearing(slot),d=equipment[id];
    if(!d)continue;
    let rate=1;
    if(wet&&d.swim)rate=.5;
    else if(!wet&&d.style==='fins')rate=2;
    const boost=jumped&&d.jump?1:0;
    wearKit(id,distance*rate/apparelStride[slot]+boost);
  }
}
function wearing(slot){
  const id=slot==='hand'?belt[chosen]:outfits[+free][slot];
  return equipment[id]?.slot===slot&&(free||inventory[id]>0)?id:0;
}
function loadOutfits(saved){
  outfits=[{},{}];meleeDelay=guardFlash=0;kitDirty=false;kitBreaks.length=0;
  if(!saved&&inventory[LEATHER_COAT])outfits[0].armor=LEATHER_COAT;
  for(const i of [0,1])for(const slot of outfitSlots){
    const id=saved?.[i]?.[slot];
    if(Number.isInteger(id)&&equipment[id]?.slot===slot&&(i||inventory[id]>0))outfits[i][slot]=id;
  }
}
function takeOff(slot){
  if(slot!=='hand'){delete outfits[+free][slot];return;}
  if(!wearing('hand'))return;
  const other=belt.findIndex(id=>!weapon(id));
  if(other>=0)chosen=other;
  else belt[chosen]=GRASS;
}
function kitMultiplier(stat){
  let n=100;
  for(const slot of outfitSlots)n+=equipment[wearing(slot)]?.[stat]||0;
  return n/100;
}
function impactRatio(front){
  let ratio=1;
  for(const slot of outfitSlots){
    if(!front&&slot==='shield')continue;
    ratio*=1-(equipment[wearing(slot)]?.resist||0)/100;
  }
  return ratio;
}
function facingImpact(o){
  const x=o.x-player.x,z=o.z-player.z;
  return Math.hypot(x,z)>.001&&x*Math.sin(player.yaw)-z*Math.cos(player.yaw)>=.5*Math.hypot(x,z);
}
function absorbImpact(o){
  const front=facingImpact(o),shield=front&&wearing('shield');
  // Resolve the whole event with the current outfit, even on its last point.
  const ratio=impactRatio(front)*(mealActive('guard')?.5:1);
  if(shield){guardFlash=.32;wearKit(shield);}
  wearKit(wearing('armor'));
  for(const slot of fashionSlots){
    const id=wearing(slot);
    if(equipment[id]?.resist)wearKit(id);
  }
  return ratio;
}
// Melee obeys movement barriers, including bullet-permeable fences. A sweep
// tests the line to each animal, not only the one through the crosshair.
function meleeTargets(id,skill=null){
  const d=staffStats[id]||equipment[id],eye=eyePos(),dir=look(player.yaw,player.pitch);
  const hits=[];
  for(const a of localFoesAndHerd()){
    if(a.gone||a.bond)continue;
    const point=foodCentre(a),v=point.map((x,i)=>x-eye[i]);
    const length=Math.hypot(...v),depth=v.reduce((s,x,i)=>s+x*dir[i],0);
    const radius=a.species===4?.34:.45;
    if((depth<=0&&!skill?.circle)||length>d.range+(skill?.reach||0)+radius)continue;
    if(d.style==='spear'){
      if(length*length-depth*depth>radius*radius)continue;
    }else{
      const pitch=Math.atan2(v[1],Math.hypot(v[0],v[2]));
      const dot=v[0]*Math.sin(player.yaw)-v[2]*Math.cos(player.yaw);
      if(skill?.radial?Math.abs(v[1])>2.6:
         (!skill?.circle&&dot<Math.cos(Math.PI/4)*Math.hypot(v[0],v[2]))||Math.abs(pitch-player.pitch)>.52)continue;
    }
    if(clearSight(eye,point))hits.push({a,length});
  }
  hits.sort((a,b)=>a.length-b.length);
  return d.style==='spear'&&!skill?.line?hits.slice(0,1):hits;
}
function swingWeapon(id,h,skill=null){
  if(meleeDelay>0||!weapon(id)||heldTool()!==id)return '';
  const d=equipment[id],hits=meleeTargets(id,skill);
  const practiceTarget=!hits.length&&h?.id===TARGET&&!h.panel&&get(h.x,h.y,h.z)===TARGET&&h.distance<=d.range+(skill?.reach||0);
  const openAir=!hits.length&&(!h||h.distance>d.range+(skill?.reach||0));
  if(skill&&!hits.length&&!practiceTarget&&!openAir)return '';
  meleeDelay=d.delay/useRate(id);
  const train=label=>{
    recordUse(id);tryInsight(id);
    if(practiceTarget||skill)wearKit(id);
    return label+'　'+skillSchools[d.style]+'の熟練度 '+masteryRank(d.style);
  };
  if(practiceTarget)return train('的で稽古');
  if(skill&&openAir)return train('素振り');
  if(hits.length){
    const messages=hits.map(({a})=>{
      const report=hunt(a,handAttack(id)+(skill?.power||0));
      // Wounded boars warn before countering, never chase the player.
      if(!a.beast&&a.species===1&&!a.gone&&foodDistance(a)<2.5&&!a.counter){
        a.counter=.85;a.yaw=Math.atan2(player.x-a.x,player.z-a.z);
        return report+'　反撃！ 離れるか楯を向けよう';
      }
      return report;
    });
    recordUse(id);tryInsight(id);wearKit(id);
    if(skill?.heal&&!free&&player.hp>0){
      const gain=Math.min(skill.heal,maxHP()-player.hp);
      player.hp+=gain;
      if(gain>0)messages.unshift('HP ＋'+Math.round(gain));
    }
    return messages.join(' ／ ');
  }
  if(id===DAGGER&&[HIDE,SINEW].includes(h?.id)&&!carriesDetail([h.x,h.y,h.z])&&dig(h)){
    recordUse(id);wearKit(id);return materials[h.id][0]+'を切り出しました';
  }
  if(d.style==='spear'){
    const water=raycast(eyePos(),look(player.yaw,player.pitch),d.range,'fishing');
    if(water?.id===WATER)return catchFish(id,water);
  }
  if(openAir&&!free)return train('素振り');
  return materials[id][0]+'　少し離れて素振りできます';
}
function tickCounters(dt){
  tickSkills(dt);
  guardFlash=Math.max(0,guardFlash-dt);
  meleeDelay=Math.max(0,meleeDelay-dt);
  let text='';
  for(const a of herd){
    if(!a.counter||a.gone)continue;
    a.counter=Math.max(0,a.counter-dt);
    if(a.counter||foodDistance(a)>=2.5||!foodVisible(a))continue;
    const dx=player.x-a.x,dz=player.z-a.z;
    const guarded=facingImpact(a)&&wearing('shield');
    const strength=absorbImpact(a),force=12*strength/(Math.hypot(dx,dz)||1);
    hurtPlayer(Math.ceil(12*strength));
    knockX=dx*force;knockZ=dz*force;
    if(!player.fly){player.vy=Math.max(player.vy,6*strength);player.grounded=false;}
    text=guarded?'楯で猪の反撃を受けた':'猪の反撃！';
  }
  return text;
}

// Left click has a short, aimed reach. A creature behind a block or a tame
// animal cannot be hit by a mining stroke. Dedicated actions keep their reach.
function handTarget(hit){
  const eye=eyePos(),dir=look(player.yaw,player.pitch);
  const limit=Math.min(hit?.distance??Infinity,2.8);
  const a=lineTarget(eye,dir,limit)?.actor;
  if(a)return a.species!==undefined&&!a.bond&&clearSight(eye,foodCentre(a))?a:null;
  const visitor=fieldTarget(hit);
  return visitor?.beast&&foodDistance(visitor)<=limit?visitor:null;
}
function handStrike(a,hit){
  const id=heldTool();
  if(!a||a.gone||a.bond||meleeDelay>0||expedition.cooldown>0)return '';
  if(isStaff(id))return staffStrike(id,hit);
  if(weapon(id))return swingWeapon(id,hit);
  meleeDelay=.46/(workTools[id]?useRate(id):1);
  const msg=hunt(a,handAttack(id));
  if(!a.beast&&a.species===1&&!a.gone&&!a.counter)a.counter=.85;
  return workTools[id]?useReport(id,msg):msg;
}
