'use strict';
// World effects shared by all three catalogs. Only the temporary light and
// ore reading need their own save fields. The other results live in the world.
const fireflyMarks=[],fieldRings=[];
let oreEcho=null;
const echoOres=new Set([ORE,AZURE,IRON_ORE,COPPER_ORE,...resourceIds.filter(id=>forms[id]==='ore')]);
const recoverableArrow=id=>['plain','switch'].includes(arrows[id]?.effect);
function resetMagic(){
  fireflyMarks.length=fieldRings.length=0;oreEcho=null;
}
function saveMagic(){
  return fireflyMarks.length||oreEcho?{lights:fireflyMarks,echo:oreEcho}:undefined;
}
function naturalEcho(key,id){
  return validKey(key)&&echoOres.has(id)&&!changes.has(key)&&blockAt(key)===id;
}
function loadMagic(data){
  resetMagic();
  if(Array.isArray(data?.lights))for(const m of data.lights.slice(-8)){
    const spec=fieldAmmo[m?.id];
    if(!Number.isInteger(m?.id)||spec?.spell!=='firefly'||!Number.isFinite(m.life)||m.life<=0||
       !Array.isArray(m.p)||m.p.length!==3||!m.p.every(Number.isFinite)||!inside(...m.p.map(Math.floor)))continue;
    fireflyMarks.push({id:m.id,p:m.p.slice(),life:Math.min(m.life,spec.value)});
  }
  const e=data?.echo;
  if(e&&naturalEcho(e.key,e.id)&&Number.isFinite(e.life)&&e.life>0)
    oreEcho={key:e.key,id:e.id,life:Math.min(30,e.life)};
}
function tickMagic(dt){
  for(const marks of [fireflyMarks,fieldRings])
    for(let i=marks.length-1;i>=0;i--)if((marks[i].life-=dt)<=0)marks.splice(i,1);
  if(oreEcho&&((oreEcho.life-=dt)<=0||!naturalEcho(oreEcho.key,oreEcho.id)))oreEcho=null;
}
function echoLabel(){
  if(!oreEcho)return '';
  const [x,y,z]=cellAt(oreEcho.key);
  const delta=(n,lo,hi)=>n?(n<0?lo:hi)+Math.abs(n):'';
  const path=[delta(x-Math.floor(player.x),'西','東'),delta(z-Math.floor(player.z),'北','南'),
    delta(y-Math.floor(player.y),'下','上')].filter(Boolean).join(' ');
  return materials[oreEcho.id][0]+'　'+(path||'足元')+'　'+Math.ceil(oreEcho.life)+'秒';
}
function scanOre([x,y,z],radius){
  let nearest=null,limit=radius*radius;
  for(let dx=-radius;dx<=radius;dx++)for(let dy=-radius;dy<=radius;dy++)for(let dz=-radius;dz<=radius;dz++){
    const sq=dx*dx+dy*dy+dz*dz;
    if(sq>limit||!inside(x+dx,y+dy,z+dz))continue;
    const key=index(x+dx,y+dy,z+dz),id=blockAt(key);
    if(!echoOres.has(id)||changes.has(key))continue;
    limit=sq;nearest={key,id,life:30};
  }
  oreEcho=nearest;
  return nearest?'鉱脈を発見　'+materials[nearest.id][0]:'半径'+radius+'マスに天然の鉱石はありません';
}
function feedShoal(h,amount){
  const w=h.id===WATER&&wetColumn(h.x,h.y,h.z);
  if(!w||w.zone==='canal')return '昆布は自然の水面で効果を発揮します';
  const stock=waterStocks.get(w.key);
  if(!stock)return 'この魚群はすでに満員です';
  const added=Math.min(amount,8-stock.count);
  stock.count+=added;
  if(stock.count===8)waterStocks.delete(w.key);
  return '魚群 ＋'+added+'尾　'+waterCount(w)+' / 8尾';
}
function gatherArrows(p,radius){
  let count=0;
  if(free)return 'クリエイトでは矢を回収しません';
  for(let i=landed.length-1;i>=0;i--){
    const a=landed[i];
    if(!a.paid||a.life<=0||!recoverableArrow(a.id)||Math.hypot(...a.p.map((v,j)=>v-p[j]))>radius||
       !clearSight(p,a.p)||!stockRoom(inventory,a.id))continue;
    landed.splice(i,1);inventory[a.id]++;count++;
  }
  return count?'矢を'+count+'本回収しました':'近くに回収できる矢がありません';
}
function applyCropSpell(spec,centre,origin){
  const {spell,radius,value}=spec;
  const reaches=(x,y,z,dy=1.25)=>Math.hypot(x-centre[0],y-centre[1],z-centre[2])<=radius&&
    clearSight(origin,[x+.5,y+dy,z+.5]);
  let count=0,extra=0;
  if(spell==='silk'&&free)return 'クリエイトでは収穫しません';
  for(const c of crops.values()){
    const seconds=plant[c.id].seconds;
    if(!reaches(c.x,c.y,c.z))continue;
    if(spell==='pollen'){
      if(!beeFlowers.has(c.id)||c.pollinated||c.age<seconds*.25||c.age>=seconds)continue;
      c.pollinated=true;
    }else if(spell==='rain'){
      c.moisture=get(c.x,c.y,c.z)===HERBAL_SOIL?90:35;
    }else if(spell==='moon'){
      if(c.age>=seconds)continue;
      c.age=Math.min(c.age+value,seconds);
    }else if(spell==='silk'){
      if(!c.paid||c.age<seconds||stockRoom(inventory,c.id)<cropYield(c))continue;
      extra+=cropYield(c);harvest(c);
    }
    count++;
  }
  if(spell==='moon'){
    for(const s of stumps.values())if(s.age<regrowSeconds&&reaches(...cellAt(s.key),s.height-s.cut+.08)){
      s.age=Math.min(regrowSeconds,s.age+value);extra++;
    }
    return '月砂　作物 '+count+'株・切り株 '+extra+'本を成長';
  }
  if(spell==='rain'){
    for(const b of burning.values())if(reaches(b.x,b.y,b.z,1.04)&&putOut(b))extra++;
    return '潮雨　水やり '+count+'株・消火 '+extra+'マス';
  }
  if(spell==='silk')return count?'絹糸　'+count+'株から'+extra+'個収穫':'収穫できる作物がありません';
  return count?'受粉 '+count+'株　収穫時に各＋1':'開花中の未受粉の作物が必要です';
}
// The effect starts in open space on the near side of a voxel. A target
// keeps its usual one-item refund. A panel or creature absorbs the spell.
function fieldImpact(a,h){
  const spec=fieldAmmo[a.id],{spell,radius,value}=spec;
  if(h.id===TARGET)return scoreShot(a,h);
  if(h.panel||h.actor){flash(a.p,a.id);return '地面や水面に当てると効果が出ます';}
  const centre=[h.x,h.y,h.z];
  const p=h.adj?a.p.map((v,i)=>clamp(v,h.adj[i]+.04,h.adj[i]+.96)):a.p.slice();
  flash(p,a.id,.5);
  fieldRings.push({p,id:a.id,r:spell==='kelp'||spell==='firefly'?1.2:radius,life:.7});
  if(fieldRings.length>8)fieldRings.shift();
  if(spell==='kelp')return feedShoal(h,value);
  if(spell==='echo')return scanOre(centre,radius);
  if(spell==='web')return gatherArrows(p,radius);
  if(spell==='firefly'){
    fireflyMarks.push({id:a.id,p,life:value});
    if(fireflyMarks.length>8)fireflyMarks.shift();
    return '蛍灯　'+value+'秒間、周囲を照らします';
  }
  return applyCropSpell(spec,centre,p);
}
