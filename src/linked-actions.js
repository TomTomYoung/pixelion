'use strict';
// Resolve the selected slot once. A weapon keeps its identity even when a
// different weapon would have priority for a directly selected action.
const ammoSchool=id=>isArrow(id)?'bow':gunRound(id)?'gun':'';
function linkedAction(slot=chosen){
  const id=belt[slot],direct=skillBook.get(id),family=skillSchool(id);
  const ammoType=ammoSchool(id);
  if(!family&&!direct&&!ammoType)return null;
  const fromWeapon=!!family;
  const school=family||direct?.school||ammoType;
  const source=fromWeapon?{id,slot}:skillSource(direct||{school},slot);
  let skill=direct,skillSlot=direct?slot:-1,ammo=ammoType?{id,slot}:null;
  // A skill picks the priority weapon. For a ranged skill keep that
  // weapon's ammunition selection. A direct ammo click never chains a skill.
  if(source&&!ammoType){
    for(let i=source.slot+1;i<belt.length;i++){
      const item=belt[i],s=skillBook.get(item);
      if(fromWeapon&&!skill&&s?.school===school&&skillAllowed(item)){skill=s;skillSlot=i;}
      if(!ammo&&ammoSchool(item)===school&&bindingReady(item))ammo={id:item,slot:i};
    }
  }
  if(fromWeapon&&!skill&&!ammo&&!isStaff(id))return null;
  return {id,slot,source,school,skill,skillSlot,ammo,fromWeapon};
}
function linkedProblem(link){
  if(!link)return '使う技を選んでください';
  const {skill:s,source,ammo,school}=link;
  if(!bindingReady(link.id))return ammo?'この枠は残り0です':'この枠は使えません';
  if(!source&&!s?.spell)return '別の枠に'+skillSchools[school]+'を入れてください';
  if(source&&!bindingReady(source.id))return '武器の在庫がありません';
  if(s)return skillBlocker(s,source);
  if(activeTechnique||isStaff(source.id)&&meleeDelay>0)return '動作中です';
  if((isBow(source.id)?shotDelay:locks.get(source.id)?.delay)>0)return '次の動作までお待ちください';
  return '';
}
const spellLight=[0,0];
let activeTechnique=null,chargeStart=null,techniqueNotice='';
function resetLinkedAction(){
  activeTechnique=null;chargeStart=null;techniqueNotice='';
}
function healSkill(n){
  if(free||player.hp<=0)return '';
  const before=player.hp;
  player.hp=Math.min(maxHP(),before+n);
  return 'HP ＋'+Math.round(player.hp-before);
}
function skillRing(id,radius){
  fieldRings.push({p:[player.x,player.y+.18,player.z],id,r:radius,life:.7});
  if(fieldRings.length>8)fieldRings.shift();
}
function staffStrike(id,hit){
  if(!isStaff(id)||id!==heldTool()||meleeDelay>0||activeTechnique)return '';
  const d=staffStats[id],a=meleeTargets(id)[0]?.a;
  meleeDelay=d.delay/useRate(id);
  const target=hit?.id===TARGET&&hit.distance<=d.range;
  const report=a?hunt(a,d.damage):target?'的で稽古':'杖の素振り';
  recordUse(id);tryInsight(id);
  const broken=(a||target)&&wearStock(id,1);
  return report+'　魔法の熟練度 '+masteryRank('magic')+(broken?'　杖が破損':'');
}
function castKnownSpell(s,source){
  const id=source?.id,strength=staffStats[id]?.bonus||0;
  let msg='';
  if(s.spell==='heal'){
    if(!free&&player.hp>=maxHP())return {ok:false,message:'HPは満タンです'};
    msg=healSkill(8+4*strength)||'回復';skillRing(LEAF,1.4);
  }else if(s.spell==='light'){
    spellLight[+free]=strength;
    msg='発光 '+(s.seconds+strength)+'秒';skillRing(LIGHT,1.6);
  }else{
    const ice=s.spell==='ice',eye=eyePos(),dir=look(player.yaw,player.pitch);
    const foes=[];
    for(const a of localFoesAndHerd()){
      if(a.gone||a.bond)continue;
      const p=foodCentre(a),v=p.map((x,i)=>x-eye[i]),len=Math.hypot(...v);
      if(len>(ice?4:8)||(!ice&&v.reduce((sum,x,i)=>sum+x*dir[i],0)<.90*len)||!clearSight(eye,p))continue;
      foes.push({a,len});
    }
    foes.sort((a,b)=>a.len-b.len);
    const targets=ice?foes:foes.slice(0,1);
    for(const {a} of targets)flash(foodCentre(a),ice?ICE_GLASS:LIGHT,.4);
    msg=targets.map(({a})=>hunt(a,(ice?3:4)+strength)).join(' ／ ')||'詠唱';
    skillRing(ice?ICE_GLASS:LIGHT,ice?4:1.1);
  }
  const broken=id&&wearStock(id,1);
  if(id)recordUse(id);
  else if(!free)practice.magic=Math.min(MAX_MASTERY**2,(practice.magic||0)+1);
  tryInsight(id||staffIds[0]);
  meleeDelay=.42/useRate(id||staffIds[0]);
  return {ok:true,message:msg+(broken?'　杖が破損':'')};
}
function techniqueHit(t){
  const hits=meleeTargets(t.id,t.skill);
  const report=hits.map(({a})=>hunt(a,t.power)).join(' ／ ');
  skillRing(t.id,t.skill.jump?3.2:1.3);
  techniqueNotice=t.skill.name+'　'+(report||(t.skill.jump?'着地':'二段目'));
}
// Resolve late contacts against the current terrain, never a target captured
// before a door closed. The initial action pays exactly once, even on breakage.
function advanceLinkedAction(dt){
  const t=activeTechnique;
  if(!t)return;
  t.elapsed+=dt;
  if(free!==t.creative||sailing||vessel?.flying||player.hp<=0||Math.hypot(player.x-t.x,player.z-t.z)>12){
    activeTechnique=null;return;
  }
  if(t.skill.jump){
    if(t.elapsed>3||swimming()||player.fly){activeTechnique=null;return;}
    if(!player.grounded)return;
  }else if(t.elapsed<t.duration)return;
  activeTechnique=null;
  if(t.skill.double||t.skill.jump)techniqueHit(t);
}
function startTechnique(id,s){
  const duration=s.double?.22:s.spin?.46:.7;
  activeTechnique={id,skill:s,power:handAttack(id)+(s.power||0),elapsed:0,duration,
    creative:free,x:player.x,z:player.z};
  meleeDelay=Math.max(meleeDelay,duration);
  if(s.spin)skillRing(id,equipment[id].range+1);
}
function linkedMelee(id,s,hit,charge){
  if(s.jump){
    player.vy=8.7;player.grounded=false;startTechnique(id,s);
    recordUse(id);tryInsight(id);wearKit(id);
    return '跳躍';
  }
  const scale=s.charge?Math.min(1,Math.max(0,charge/s.charge)):0;
  const move=s.charge?{...s,power:1+Math.floor(5*scale)}:s;
  const report=swingWeapon(id,hit,move);
  if(report&&(s.double||s.spin))startTechnique(id,s);
  if(report&&s.charge)skillRing(id,.75+scale*1.75);
  return report;
}
function performLinked(link,hit,charge=0){
  const blocked=linkedProblem(link);
  if(blocked)return {ok:false,message:blocked};
  const {skill:s,source,ammo}=link,id=source?.id,slot=chosen;
  let message;
  try{
    if(source)chosen=source.slot;
    if(s?.spell){
      const cast=castKnownSpell(s,source);
      if(!cast.ok)return cast;
      message=cast.message;
    }else if(isStaff(id))message=staffStrike(id,hit);
    else if(weapon(id)){
      message=linkedMelee(id,s,hit,charge);
      if(!message)return {ok:false,message:'手前に障害物があります'};
    }else{
      const n=flights.length,before=selectedArrow,round=chosenRound;
      try{
        if(ammo){if(isBow(id))selectedArrow=ammo.id;else chosenRound=ammo.id;}
        message=useNewTool(id,hit);
      }finally{
        if(ammo){selectedArrow=before;chosenRound=round;}
      }
      if(flights.length===n)return {ok:false,message:message||'今は発動できません'};
      if(s?.restore)message+='　'+healSkill(s.restore);
    }
  }finally{chosen=slot;}
  if(!message)return {ok:false,message:'動作中です'};
  if(s)skillTimers[+free].set(s.id,s.delay);
  const name=source?(source.slot+1)+'番 '+bindingName(id):'単独詠唱';
  return {ok:true,source,school:link.school,skill:s,message:(s?s.name+'　':'')+name+'　'+message};
}
