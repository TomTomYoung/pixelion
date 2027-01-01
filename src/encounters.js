'use strict';
// The catalogue is independent of livestock. Each row is a silhouette and
// gait, each column an ecological behaviour with a distinct movement pattern.
const temperNames=['縄張り','追跡','臆病','待ち伏せ','旋回'];
const beastFamilies=[
  ['粘体','露玉 寒天坊 泡灯り 泥まんじゅう 塩雫',2,1.20,'#45d4bc',age.treeSap],
  ['甲虫','甲羅丸 石割り虫 琥珀羽 根待ち虫 翡翠甲',4,1.40,'#45908f',age.shell],
  ['翼獣','崖コウモリ 夜渡り 雪羽根 岩垂れ 宵ツバメ',2,2.30,'#8f76c0',age.feather],
  ['走獣','苔走り 茜牙 砂耳 霜伏せ 風尾',4,2.10,'#c57b4b',age.hide],
  ['結晶獣','水晶仔 紅鉱獣 瑠璃角 晶洞守り 星晶尾',5,1.25,'#36b9df',AZURE],
  ['根精','切り株童 茨鬼 葉隠れ 朽木面 蔓踊り',3,1.40,'#79b848',age.pollen],
  ['浮遊霊','鬼灯 火追い 迷い火 灯籠憑き 月輪',2,1.85,'#77bcfc',age.glowDust],
  ['石人','石番 赤煉瓦兵 砂彫り 墓守 石車',6,1.08,'#8e8998',age.flint],
  ['多脚獣','洞糸蜘蛛 赤脚 糸玉 穴蜘蛛 白紡ぎ',3,1.95,'#9e608f',age.silk],
  ['小竜','煤竜 火走竜 幼氷竜 眠り竜 旋風竜',5,1.75,'#de714d',age.bone]
];
const bestiary=beastFamilies.flatMap(([family,labels,hp,speed,color,loot],form)=>
  labels.split(' ').map((name,temper)=>({
    name,family,form,temper,color,loot,hp:hp+[1,0,-1,2,0][temper],
    speed:speed*[.9,1.1,1.38,1,1.2][temper],range:[5,10,7,3.5,8][temper],
    accent:['#ffcf68','#ff7958','#88e6fe','#cba3ff','#a5f89c'][temper]
  })));
const villagers=[
  {job:'案内人',cost:WOOD,n:4,give:COMPASS,count:1},
  {job:'織り手',cost:age.fleece,n:1,give:age.silk,count:2},
  {job:'採鉱師',cost:ROCK,n:6,give:PIT_COAL,count:2},
  {job:'養蜂家',cost:age.wheat,n:2,give:age.honey,count:1}
];
const positionNames=['ナギ','カナ','ロト','シオ','ソラ','ラカ','ノノ','ミラ','コウ','アオ','アリ','ネイ'];
const expedition={
  active:[],found:new Set(),seen:new Set(),defeated:new Set(),health:new Map(),loot:new Map(),
  camps:new Map(),lamps:[],pulse:0,cooldown:0,stun:0,clock:0
};
function siteResidents(s){
  if(s.group==='village')return [[-3,1,3],[3,1,2],[-3,1,-3],[3,1,-3]].map((offset,n)=>({
    offset,role:n,name:positionNames[(s.id+n*5)%positionNames.length],coat:[CYAN,SAKURA,CLAY,CELADON][n]
  }));
  if(s.wet)return [];
  const dungeon=s.group==='dungeon',nest=['eggs','nest','hive'].includes(s.type);
  const fossil=['skull','bones'].includes(s.type);
  if(!dungeon&&!nest&&!fossil&&!['geode','prism','tree','grove','pit','vent','ruin','altar','ice','dish','cache'].includes(s.type))return [];
  const groups=dungeon?[[7,6,1],[1,8,7],[4,2,0],[6,5,8],[7,9,6]][s.variant]:
    nest?[8,2,9]:fossil?[3,9]:({tree:[5,0],grove:[5,3],ice:[0,4],geode:[4,1],vent:[9,6],pit:[8,1]})[s.type]||[2,6,3];
  const offsets=dungeon?[[0,-9,-4],[-7,-9,-6],[7,-9,-6]]:nest?[[0,1,5],[4,1,4],[-4,1,4]]:[[4,1,4]];
  const mix=Math.floor(s.rank*100000);
  return offsets.map((offset,i)=>{
    const form=groups[(mix+i)%groups.length],temper=(Math.floor(mix/13)+i*2)%5;
    return {offset,species:form*5+temper};
  });
}
function resetExpedition(){
  const e=expedition;
  e.active.length=e.lamps.length=0;e.camps.clear();e.loot.clear();e.health.clear();e.found.clear();e.seen.clear();e.defeated.clear();
  e.clock=e.pulse=e.cooldown=e.stun=0;
  const plan=planet?.exploration;if(!plan)return;
  for(const s of plan.places){
    s.locals=siteResidents(s);
    const k=(s.z>>6)*256+(s.x>>6);
    if(!e.camps.has(k))e.camps.set(k,[]);
    e.camps.get(k).push(s);
  }
  for(const t of plan.treasures){
    const key=index(t.x,t.y,t.z),box=Array(materials.length).fill(0);
    box[t.item]=t.n;chests.set(key,box);e.loot.set(key,t);
  }
}
function savedContainers(){
  if(!planet?.exploration)return [...chests];
  return [...chests].filter(([k,box])=>{
    const t=expedition.loot.get(k);
    return !t||changes.has(k)||box[t.item]!==t.n||boxTotal(k)!==t.n;
  });
}
function saveExpedition(){
  if(!planet?.exploration)return;
  const e=expedition;
  return {found:[...e.found],seen:[...e.seen],defeated:[...e.defeated],health:[...e.health]};
}
function loadExpedition(save){
  const plan=planet?.exploration;if(!save||!plan)return;
  const e=expedition,rows=k=>Array.isArray(save[k])?save[k]:[];
  for(const k of rows('found'))if(plan.byId.has(k))e.found.add(k);
  for(const k of rows('seen'))if(Number.isInteger(k)&&bestiary[k])e.seen.add(k);
  const spec=k=>Number.isInteger(k)&&bestiary[plan.byId.get(Math.floor(k/4))?.locals[k%4]?.species];
  for(const k of rows('defeated'))if(spec(k))e.defeated.add(k);
  for(const row of rows('health')){
    if(!Array.isArray(row))continue;
    const [key,hp]=row;
    if(spec(key)&&hp>0&&Number.isFinite(hp)&&hp<=spec(key).hp)e.health.set(key,hp);
  }
}
function roomForVisitor(a,n){
  return foodFloor(n)&&nodeFits([n[0],n[1]+1,n[2]])&&
    !expedition.active.some(o=>a!==o&&!o.gone&&[o.node,o.to].some(p=>p&&p.every((v,i)=>v===n[i])));
}
function wakeSite(s){
  const e=expedition;
  for(const [i,spec] of s.locals.entries()){
    const key=s.id*4+i;
    if(e.defeated.has(key)||e.active.some(a=>a.key===key))continue;
    const [dx,h,dz]=spec.offset,home=[s.x+dx,s.y+h,s.z+dz];
    const template=bestiary[spec.species],w=civilizations.worlds[s.body];
    const beast=w&&template?{...template,name:(w.magic?'霊脈の':'機装の')+template.name,
      color:'#'+w.schools[s.school].color,accent:w.magic?'#97fff7':'#ffc762',
      loot:w.schools[s.school].raw[6+i]}:template;
    const a={...spec,key,home,site:s,beast,hp:e.health.get(key)||beast?.hp,
      wait:.3*i,yaw:i*Math.PI/2,phase:s.rank*20+i,flash:0,wind:0,rest:0};
    const n=[home,...foodNeighbors(home)].find(p=>roomForVisitor(a,p));
    if(n){positionFood(a,n);e.active.push(a);}
  }
}
function siteLights(){
  const lamps=[];
  for(const p of expedition.lamps){
    if(!litBlocks.has(index(...p))&&lightSource(get(...p)))lamps.push(p.map(n=>n+.5));
  }
  return lamps;
}
function scoutSites(){
  const e=expedition;
  e.active=e.active.filter(a=>!a.gone&&Math.hypot(player.x-a.site.x,player.z-a.site.z)<49);
  e.lamps.length=0;
  const cx=player.x>>6,cz=player.z>>6;
  let note='';
  for(let x=cx-1;x<=cx+1;x++)for(let z=cz-1;z<=cz+1;z++)for(const s of e.camps.get(z*256+x)||[]){
    const d=Math.hypot(player.x-s.x,player.z-s.z);
    if(d>40)continue;
    if(s.group==='dungeon'){
      for(const i of [-8,0,8])e.lamps.push([s.x+i,s.y-6,s.z-8]);
      for(const j of [2,6])for(const i of [-2,2])e.lamps.push([s.x+i,s.y+j-9,s.z+j]);
    }else if(s.group==='village'){
      e.lamps.push([s.x,s.y+4,s.z]);
      for(const i of [-4,4])for(const j of [-10,10])e.lamps.push([s.x+i,s.y+4,s.z+j]);
      for(const i of [-7,7])for(const j of [-4,4])e.lamps.push([s.x+i,s.y+3,s.z+j]);
    }
    if(d<=s.radius+4&&Math.abs(player.y-s.y)<18&&!e.found.has(s.id)){
      e.found.add(s.id);note='発見　'+s.name+'　探訪 '+e.found.size+' か所';
    }
    wakeSite(s);
  }
  return note;
}
function fieldTarget(hit){
  if(!planet?.exploration)return null;
  const p=eyePos(),dir=look(player.yaw,player.pitch);
  let best=null,limit=Math.min(hit?.distance??4.5,4.5);
  for(const a of expedition.active){
    if(a.gone)continue;
    for(const h of a.beast?[.45,.83]:[.5,1.25]){
      const point=[a.x,a.y+h,a.z],v=point.map((x,i)=>x-p[i]);
      const d=v.reduce((b,x,i)=>b+dir[i]*x,0);
      if(d<0||d>limit+.04||Math.hypot(...v.map((x,i)=>x-d*dir[i]))>.5||!clearSight(p,point))continue;
      best=a;limit=d;
    }
  }
  return best;
}
function visitorJob(a){
  const s=a.site,w=civilizations.worlds[s?.body];
  if(!w)return villagers[a.role];
  const r=a.role,local=w.schools[s.school],foreign=w.schools[(s.school+1+r)%17];
  const names=w.magic?['占星師','精霊使い','写本師','薬師']:['測量技師','整備士','端末商','培養技師'];
  return {job:names[r],cost:local.raw[r],n:2,give:r===0?COMPASS:r===3?local.made[19]:foreign.raw[r+5],count:r?3:1};
}
function barter(a){
  const job=visitorJob(a);
  if(!job||a.gone||!expedition.active.includes(a)||foodDistance(a)>5||!foodVisible(a))return '村人の近くで話してください';
  if(free)return 'クリエイトでは手持ちを交換しません';
  if(inventory[job.cost]<job.n)return materials[job.cost][0]+'が足りません';
  inventory[job.cost]-=job.n;inventory[job.give]+=job.count;
  return materials[job.give][0]+'を'+job.count+'個受け取りました';
}
function repelBeast(a,amount){
  if(a.gone||!a.beast||!(amount>0))return '';
  const e=expedition,b=a.beast;
  e.seen.add(a.species);a.hp-=attackPower(amount);a.flash=.23;
  if(a.hp>0){
    e.health.set(a.key,a.hp);
    return b.name+'　残り '+a.hp+' / '+b.hp;
  }
  a.gone=true;e.defeated.add(a.key);e.health.delete(a.key);
  if(!free)inventory[b.loot]++;
  return b.name+'を退けた'+(free?'':'　'+materials[b.loot][0]+' × 1')+awardXP(4+2*b.hp);
}
function tickExpedition(dt){
  if(!planet?.exploration)return '';
  const e=expedition;
  e.clock+=dt;e.pulse-=dt;e.cooldown=Math.max(0,e.cooldown-dt);e.stun=Math.max(0,e.stun-dt);
  let note='';
  if(e.pulse<=0){e.pulse=.32;note=scoutSites();}
  for(const a of e.active){
    if(a.gone)continue;
    const b=a.beast,dist=foodDistance(a),visible=dist<13&&foodVisible(a);
    if(b&&visible&&!e.seen.has(a.species)){e.seen.add(a.species);note=note||'魔物発見　'+b.name+'　図鑑 '+e.seen.size+'/50';}
    if(!foodFloor(a.node)||!nodeFits([a.node[0],a.node[1]+1,a.node[2]])){a.gone=true;continue;}
    const dx=player.x-a.x,dz=player.z-a.z;
    a.flash=Math.max(0,a.flash-dt);a.rest=Math.max(0,a.rest-dt);
    if(a.to){
      if(!foodStep(a.node,a.to)||!roomForVisitor(a,a.to)){positionFood(a,a.node);continue;}
      a.progress=Math.min(1,a.progress+dt*(b?.speed||1.15));a.phase+=dt*(b?10:6);
      locateWalker(a);if(a.progress>=1)positionFood(a,a.to);
      continue;
    }
    const hunting=b&&visible&&!free&&!sailing&&!vessel?.flying;
    if(a.wind>0){
      a.wind=Math.max(0,a.wind-dt);
      if(!a.wind){
        a.rest=2.4;
        if(hunting&&dist<1.95&&!e.stun){
          const force=(6+b.hp)*absorbImpact(a);
          hurtPlayer(Math.ceil(force));
          const push=force/(Math.hypot(dx,dz)||1);
          knockX=dx*push;knockZ=dz*push;e.stun=1.3;
          note=b.name+'に押し戻された';
        }
      }
      continue;
    }
    if(hunting&&dist<1.6&&b.temper!==2&&!a.rest){
      a.wind=b.temper===3?.45:.8;a.yaw=Math.atan2(dx,dz);continue;
    }
    if(!b&&visible&&dist<3.6){a.yaw=Math.atan2(dx,dz);continue;}
    if((a.wait-=dt)>0)continue;
    a.wait=b?.18:1.8+(a.key%11)*.23;
    const range=b?9:3.5;
    const opts=foodNeighbors(a.node).filter(n=>roomForVisitor(a,n)&&Math.hypot(n[0]-a.home[0],n[2]-a.home[2])<=range);
    const alert=hunting&&dist<b.range;
    if(b?.temper===3&&!alert)continue;
    if(alert){
      const score=n=>{
        const x=n[0]+.5-player.x,z=n[2]+.5-player.z,d=Math.hypot(x,z);
        if(b.temper===2||a.rest>1.6)return -d;
        if(b.temper===4&&Math.sin(e.clock*1.6)>0)return Math.abs(d-3)+.26*(x*dz-z*dx);
        return d;
      };
      opts.sort((a,b)=>score(a)-score(b));
    }else{
      a.wait+=.68+(a.key%7)*.13;
      if(opts.length)opts.unshift(opts.splice(Math.floor(hash(a.key,Math.floor(e.clock),14)*opts.length),1)[0]);
    }
    a.to=opts[0]||null;
    if(a.to)a.yaw=Math.atan2(a.to[0]-a.node[0],a.to[2]-a.node[2]);
  }
  return note;
}
