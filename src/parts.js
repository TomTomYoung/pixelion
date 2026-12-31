'use strict';
// A part is carried as an item but occupies one of the existing shared slots.
const faceItems={
  [CANVAS_FACE]:['tent'],[BONE_FACE]:['bone'],[WEB_FACE]:['net'],[MIRROR_FACE]:['mirror'],
  [FENCE]:['fence'],[BOARD]:['board'],[WINDOW]:['glass'],[BARS]:['bars'],
  [SLIDER]:['slider'],[OAK_WINDOW]:['glass','wood'],[STEEL_WINDOW]:['glass','iron']
};
const mountNames=['自動','本体','独立'];
let mountMode=0;

function hitSurface(hit){
  if(!hit)return null;
  let key,cell,spot;
  if(hit.panel){
    key=hit.panel;spot=hit.spot;
    const behind=shiftCell(hit.adj,hit.axis,hit.positive?1:-1);
    if(solid(get(...behind)))cell=behind;
    else if(solid(get(...hit.adj)))cell=hit.adj;
  }else{
    cell=[hit.x,hit.y,hit.z];
    const axis=cell.findIndex((x,i)=>hit.adj[i]!==x);
    key=gridSide(cell,axis,hit.adj[axis]>cell[axis]);
    const dir=look(player.yaw,player.pitch);
    spot=eyePos().map((x,i)=>x+dir[i]*hit.distance);
  }
  const [axis,...base]=gridParts(key);
  const [u,v]=panelAxes[axis].map(i=>clamp(spot[i]-base[i],0,1));
  return {key,cell,axis,u,v};
}
function closestEdge(u,v){
  const distances=[1-v,1-u,v,u];
  return distances.indexOf(Math.min(...distances));
}
function standingPanel(hit,u,v){
  // Place on the nearest rim of the floor. Near the center prefer the far side.
  let [axis,sign]=ahead();
  if(Math.max(Math.abs(u-.5),Math.abs(v-.5))>.16){
    [axis,sign]=[[2,1],[0,1],[2,-1],[0,-1]][closestEdge(u,v)];
  }
  return gridSide(hit.adj,axis,sign>0);
}
function changePass(key,channel,sound=true){
  const f=details.panels.get(key);
  if(channel==='person'&&f.pass.person&&blocksBody(key))return bodyError;
  f.pass[channel]=!f.pass[channel];details.rev++;
  if(sound&&channel==='person'&&f.kind==='slider')playCabinHatch([key],f.pass.person);
  return '';
}

// Distance to the actual slot, including the corners at the far side of a face.
function slotInReach(key,group){
  const [axis,...base]=gridParts(key);
  const delta=eyePos().map((x,i)=>{
    const length=group==='panels'?Number(i!==axis):Number(i===axis);
    return x-clamp(x,base[i],base[i]+length);
  });
  return Math.hypot(...delta)<=reach+1e-6;
}
function placement(hit,mode=mountMode){
  const id=belt[chosen];
  if(!isPart(id))return null;
  const p={id,key:null,parent:loose,error:'',merged:false,charge:!free};
  const fail=message=>{p.error=message;return p;};
  if(!free&&!inventory[id])return fail('手元にありません');
  if(!hit)return fail(id===SWITCH?'取り付けた面を狙う':'地面か壁を狙う');
  const {key,cell,axis,u,v}=hitSurface(hit);
  p.key=key;
  if(id===SWITCH){
    if(!hit.panel)return fail('柵や窓などの面を狙う');
    p.group='button';p.parent=panelParent(key);
    p.uv=[clamp(u,.12,.88),clamp(v,.12,.88)];
    const f=details.panels.get(key);
    if(f.hinge)return fail('蝶番付きの面はそのまま開閉できます');
    if(f.kind==='slider')return fail('門はそのまま開閉できます');
    if(f.button)return fail('スイッチは設置済みです');
    return p;
  }
  const spec=faceItems[id];
  if(mode===1&&!cell)return fail('背後に本体がありません');
  if(mode===0&&hit.panel&&!spec)p.parent=panelParent(key);
  else if(mode!==2&&cell)p.parent=cellParent(cell);
  if(spec){
    p.group='panels';p.kit=panelKit(...spec);
    if(hit.panel)return fail(faceError);
    if(mode===0&&axis===1&&hit.adj[1]>cell[1]){
      p.key=standingPanel(hit,u,v);p.parent=loose;p.upright=true;
    }
    if(!validSlot(p.key)||!slotInReach(p.key,p.group))return fail('手が届きません');
    if(blocksBody(p.key))return fail(bodyError);
    const err=details.checkPanel(p.key,p.kit);
    if(err)return fail(err);
    if(spec[1])p.merged=squareSlots(p.key).edges.some(k=>details.edges.has(k));
    return p;
  }
  const pin=[OAK_PIN,STEEL_PIN,BONE_PIN,ROPE_PIN,CU_PIN,WOOD_SCREW,BOLT].includes(id);
  p.group=pin?'points':'edges';
  p.type=screwParts[id]||([BONE_PIN,BONE_EDGE].includes(id)?'bone':[ROPE_PIN,ROPE_EDGE].includes(id)?'rope':
    [CU_PIN,CU_EDGE].includes(id)?'copper':(id===OAK_PIN||id===OAK_RAIL)?'wood':'iron');
  const index=pin?(v>=.5?(u<.5?0:1):(u<.5?3:2)):closestEdge(u,v);
  p.key=squareSlots(key)[p.group][index];
  if(!slotInReach(p.key,p.group))return fail('手が届きません');
  const map=details[p.group],part=map.get(p.key);
  const err=details.check(map,p.key,p.type);
  if(err)return fail(err);
  if(part?.parents.has(p.parent))return fail('ここには取り付け済みです');
  if(part){p.merged=true;p.charge=false;}
  return p;
}
function installPart(hit,mode=mountMode){
  const p=placement(hit,mode);
  if(!p||p.error)return p;
  const {group,key,parent,charge}=p;
  if(group==='panels')p.error=details.attach(key,p.kit,parent);
  else if(group==='button'){
    const face=details.panels.get(key);
    face.button=p.uv;
    if(charge)face.paidButton=true;
    details.rev++;
  }else p.error=details.claim(details[group],key,p.type,parent,charge);
  if(!p.error&&charge)inventory[p.id]--;
  return p;
}
function mountLabel(p){
  if(p.upright)return '立てる・独立';
  if(p.parent===loose)return '独立';
  return p.parent.startsWith('F:')?'面に付ける':'本体に付ける';
}
