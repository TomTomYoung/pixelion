'use strict';
// Screw travel is stored in mm. A visible one-cell stroke represents 100 mm.
function screwSetting(d){
  return d.feed??={pitch:d.id===JACK?10:5,reverse:false,travel:0,raised:false};
}
function restoreScrew(d,f){
  if(!screwMotion(d.id)||!f)return;
  const s=screwSetting(d);
  if([1,5,10].includes(f.pitch))s.pitch=f.pitch;
  s.reverse=f.reverse===true;
  if(Number.isFinite(f.travel))s.travel=clamp(f.travel,0,100);
  s.raised=d.id===JACK&&f.raised===true;
}
function stepJack(d,up){
  const from=[d.x,d.y+(up?1:2),d.z],to=[d.x,d.y+(up?2:1),d.z];
  const id=get(...from);
  if(!inside(...to)||!inside(...from)||![WOOD,LOG,BRICK,ROCK,IRON,COPPER,MARBLE,WHITE,TILE,ROAD,CLAY].includes(id))return '対象の建材が必要';
  if(get(...to)!==AIR||overlaps(...to)||occupiedByStock(to)||takenNode(to))return '移動先が塞がっています';
  if(carriesDetail(from)||details.panels.has(gridSide(from,1,up))||burning.has(index(...from)))return '取り付け部品・面・火を確認';
  setBlock(...from,AIR);setBlock(...to,id);
  if(typeof invalidate==='function')invalidate(d.x,d.z);
  return '';
}
function advanceScrew(d,dt){
  if(!d.rpm)return;
  const s=screwSetting(d),delta=d.rpm*s.pitch*dt/60*(s.reverse?-1:1);
  const next=clamp(s.travel+delta,0,100);
  d.obstacle='';
  if(d.id===JACK){
    const up=delta>0;
    if(up!==s.raised&&(up?next>=100-1e-8:next<=1e-8)){
      d.obstacle=stepJack(d,up);
      if(d.obstacle)return;
      s.raised=up;
    }
  }
  s.travel=next;
}
function screwStatus(d){
  const s=screwSetting(d);
  const rate=d.rpm*s.pitch/60*(s.reverse?-1:1);
  return d.obstacle||s.travel.toFixed(1)+' mm　'+((s.travel>=100&&rate>0)||(s.travel<=0&&rate<0)?'端で停止':rate.toFixed(1)+' mm/s');
}
function pumpSource(d){
  return facesAround.some(([x,y,z])=>y<=0&&get(d.x+x,d.y+y,d.z+z)===WATER&&
    details.allows(gridSide([d.x,d.y,d.z],x?0:y?1:2,x+y+z>0),'water'));
}
function pumping(d){
  return Math.abs(d.rpm)>=20&&Math.abs(d.rpm)<=120&&!d.jam&&pumpSource(d);
}
function irrigated(c){
  for(const d of devices.values())if(d.id===SCREW_PUMP&&c.y>=d.y&&c.y<=d.y+2&&Math.hypot(c.x-d.x,c.z-d.z)<=3&&pumping(d))return true;
  return false;
}
// A single-start worm meshes with a wheel on a perpendicular shaft.
// Include the reciprocal constraint so a network is independent of iteration order.
function wormLinks(d,links){
  if(d.id!==WORM&&!gearTeeth(d.id))return;
  for(const axis of axes)if(axis!==d.axis)for(const sign of [-1,1]){
    const b=neighbour(d,axis,sign);
    if(!b||b.axis===axis||b.axis===d.axis)continue;
    const forward=d.id===WORM,w=forward?d:b,g=forward?b:d,n=gearTeeth(g.id);
    if(w.id!==WORM||!n)continue;
    const sense=(forward?sign:-sign)*((w.axis+1)%3===axis?1:-1);
    links.push([b,sense*(forward?1/n:n)]);
  }
}
function screwControls(d,label,action){
  if(screwMotion(d.id)){
    const f=screwSetting(d);
    label('送り量 ・ 1マスの行程は100 mm。'+(d.id===JACK?'直上の木板・岩・鉄板などを昇降します。':'回転を直線移動に変えます。'));
    for(const pitch of [1,5,10])action('pitch'+pitch,pitch+' mm／回転',()=>{f.pitch=pitch;},pitch===f.pitch);
    action('reverseFeed',f.reverse?'正送りに戻す':'逆送りに切替',()=>{f.reverse=!f.reverse;d.obstacle='';});
  }
  if(d.id===SCREW_PUMP)label('側面か底に水が必要。水平半径3マス・上2マスまでの畑が水辺と同じ速度で育ちます。');
  if(d.id===WORM)label('直交する歯車との接続 '+driveLinks(d).filter(([b])=>gearTeeth(b.id)&&b.axis!==d.axis).length+'個。例　X軸のウォームの上にZ軸の歯車。');
}
