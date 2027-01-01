'use strict';
// Negative hotbar IDs refer to learned actions. They never index an item
// stack, a chest, a crafting recipe or the block texture atlas.
const skillSchools={sword:'剣',spear:'槍',bow:'弓',gun:'銃',magic:'魔法'};
const insightSteps=[
  {rank:1,chance:.14,limit:12},
  {rank:4,chance:.09,limit:20},
  {rank:10,chance:.06,limit:30},
  {rank:11,chance:.12,limit:16},{rank:13,chance:.10,limit:20},
  {rank:15,chance:.09,limit:24},{rank:18,chance:.08,limit:28}
];
const skillBook=new Map();
function skillEntry(id,school,tier,name,delay,description,traits){
  skillBook.set(id,{id,school,tier,name,delay,description,...insightSteps[tier],...traits});
}
skillEntry(-101,'sword',0,'星斬り',3,'前方の敵に攻撃力＋2。',{power:2});
skillEntry(-102,'sword',1,'月の守り',9,'攻撃と同時に4秒間、衝撃の被害を半減。',{effect:'guard',seconds:4});
skillEntry(-103,'sword',2,'暁の円舞',12,'周囲を一掃。背後にも攻撃力＋3。',{power:3,circle:true});
skillEntry(-201,'spear',0,'彗星突き',4,'射程＋1.5マス、攻撃力＋2。',{power:2,reach:1.5});
skillEntry(-202,'spear',1,'泉の息吹',10,'敵に当てると自分のHPを6回復。',{heal:6});
skillEntry(-203,'spear',2,'銀河の道',12,'直線上の敵すべてに攻撃力＋3。射程＋2マス。',{power:3,reach:2,line:true});
skillEntry(-301,'bow',0,'蛍の導き',12,'矢を放つと10秒間、体が光る。',{effect:'glow',seconds:10});
skillEntry(-302,'bow',1,'風渡り',10,'矢を放つと5秒間、地上の移動速度が1.4倍。',{effect:'speed',seconds:5});
skillEntry(-303,'bow',2,'天弓',14,'矢を放つと8秒間、跳躍と移動速度が上昇。',{effect:'jump',extra:'speed',seconds:8});
skillEntry(-401,'gun',0,'陽炎',8,'発動後3秒間、衝撃の被害を半減。',{effect:'guard',seconds:3});
skillEntry(-402,'gun',1,'流れ星',10,'発動後6秒間、発光して跳躍力が上昇。',{effect:'glow',extra:'jump',seconds:6});
skillEntry(-403,'gun',2,'極光',16,'発動後8秒間、移動速度が上昇し、衝撃の被害を半減。',{effect:'speed',extra:'guard',seconds:8});

skillEntry(-104,'sword',3,'チャージ斬り',4,'押してため、離して発動。1.2秒で攻撃力＋6。',{charge:1.2});
skillEntry(-105,'sword',4,'二段斬り',5,'0.22秒後、前方にもう一度攻撃。',{double:true});
skillEntry(-106,'sword',5,'回転斬り',7,'一回転して周囲を攻撃。射程＋1マス。',{circle:true,radial:true,spin:true,reach:1,power:1});
skillEntry(-107,'sword',6,'ジャンプ斬り',8,'跳び上がり、着地時に周囲へ攻撃力＋4。',{circle:true,radial:true,jump:true,power:4,reach:.75});
skillEntry(-304,'bow',3,'若葉の矢',9,'放つとHPを5回復し、4秒間発光。',{effect:'glow',seconds:4,restore:5});
skillEntry(-305,'bow',4,'月虹の矢',13,'7秒間、衝撃を半減し跳躍力が上昇。',{effect:'guard',extra:'jump',seconds:7});
skillEntry(-404,'gun',3,'星の衣',11,'6秒間、発光と衝撃半減。',{effect:'guard',extra:'glow',seconds:6});
skillEntry(-405,'gun',4,'朝焼け',14,'HPを8回復し、6秒間移動速度が上昇。',{effect:'speed',seconds:6,restore:8});
skillEntry(-501,'magic',0,'火の星',3,'前方の敵1体に星の火を放つ。杖で威力上昇。',{spell:'fire'});
skillEntry(-502,'magic',1,'癒やしの雫',10,'HPを8回復。杖の強さ1につきさらに4回復。',{spell:'heal',rank:3});
skillEntry(-503,'magic',2,'氷の環',7,'周囲の敵に氷の波。杖で威力上昇。',{spell:'ice',rank:5});
skillEntry(-504,'magic',3,'月明かり',14,'10秒間、体が光る。杖で持続時間が延びる。',{spell:'light',effect:'glow',seconds:10,rank:8});

const learnedSkills=new Set(),insightMisses=new Map(),skillTimers=[new Map(),new Map()];
let newInsight=null;
const skillAllowed=(id,creative=free)=>skillBook.has(id)&&(creative||learnedSkills.has(id));
const skillRemaining=id=>skillTimers[+free].get(id)||0;
const skillSchool=id=>isStaff(id)?'magic':weapon(id)?equipment[id].style:isBow(id)?'bow':isGun(id)?'gun':'';
const bindingName=id=>skillBook.get(id)?.name??materials[id][0];
const bindingReady=id=>skillBook.has(id)?skillAllowed(id):!!id&&(free||inventory[id]>0);
function skillSource(skill,slot=chosen){
  if(!skill)return null;
  const end=skill.spell&&slot>=0?slot:belt.length;
  for(let i=0;i<end;i++){
    const id=belt[i];
    if(i!==slot&&skillSchool(id)===skill.school&&(free||inventory[id]>0))return {id,slot:i};
  }
  return null;
}
function selectedSkillWeapon(){
  const id=belt[chosen];
  if(!skillBook.has(id)&&!ammoSchool(id))return 0;
  return linkedAction()?.source?.id||0;
}
function saveSkills(){
  return {known:[...learnedSkills],light:spellLight.slice(),misses:Object.fromEntries(insightMisses),timers:skillTimers.map(m=>Object.fromEntries(m))};
}
function loadSkills(data){
  resetLinkedAction();newInsight=null;learnedSkills.clear();insightMisses.clear();
  for(const timers of skillTimers)timers.clear();
  for(const i of [0,1])spellLight[i]=clamp(data?.light?.[i]|0,0,3);
  for(const id of Array.isArray(data?.known)?data.known:[])if(skillBook.has(id))learnedSkills.add(id);
  for(const [id,s] of skillBook){
    const misses=data?.misses?.[id];
    if(!learnedSkills.has(id)&&Number.isInteger(misses)&&misses>0)insightMisses.set(id,Math.min(misses,s.limit-1));
    for(const i of [0,1]){
      const time=data?.timers?.[i]?.[id];
      if(skillAllowed(id,!!i)&&Number.isFinite(time)&&time>0)skillTimers[i].set(id,Math.min(time,s.delay));
    }
  }
}
function tickSkills(dt){
  if(!(dt>0))return;
  advanceLinkedAction(dt);
  const timers=skillTimers[+free];
  for(const [id,t] of timers)if(t<=dt)timers.delete(id);else timers.set(id,t-dt);
}
function blessingActive(effect){
  for(const [id,t] of skillTimers[+free]){
    const s=skillBook.get(id);
    if((s.effect===effect||s.extra===effect)&&t>s.delay-s.seconds-(s.spell==='light'?spellLight[+free]:0))return true;
  }
  return false;
}
// A single successful action gets one roll, even for multi-target skills.
// Keep rolling at max mastery. Visiting the menu never advances the odds.
function tryInsight(id,roll=Math.random){
  if(free)return;
  const school=skillSchool(id);
  if(!school)return;
  const rank=masteryRank(school);
  for(const [key,s] of skillBook){
    if(s.school!==school||learnedSkills.has(key))continue;
    if(rank<s.rank)return;
    const tries=(insightMisses.get(key)||0)+1;
    if(tries<s.limit&&roll()>=Math.min(.35,s.chance+.01*(rank-s.rank))){
      insightMisses.set(key,tries);return;
    }
    insightMisses.delete(key);learnedSkills.add(key);
    newInsight=s;return s;
  }
}
function skillBlocker(s,source){
  if(!s||!skillAllowed(s.id))return 'まだ習得していません';
  if(!source&&!s.spell)return '別の枠に'+skillSchools[s.school]+'を入れてください';
  const wait=skillRemaining(s.id);
  if(wait>0)return 'あと '+(Math.ceil(wait*10)/10).toFixed(1)+' 秒';
  if(activeTechnique)return '動作中です';
  if(s.jump&&(!player.grounded||player.fly||swimming()||inChair()))return '地面に立って発動します';
  if(s.spell||weapon(source.id)){
    if(meleeDelay>0||expedition.cooldown>0)return '次の動作までお待ちください';
  }else if(isBow(source.id)){
    if(shotDelay>0)return '次の動作までお待ちください';
    if(!free&&!availableAmmo().length)return '矢がありません';
  }else{
    if(locks.get(source.id)?.delay>0)return '次の動作までお待ちください';
    if(!free&&!gunAmmoIds.some(id=>inventory[id]>0))return '弾がありません';
  }
  return '';
}
function useSlotSkill(hit=aim(),charge=0){
  return performLinked(linkedAction(),hit,charge);
}
