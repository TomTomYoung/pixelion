'use strict';
// A held tool has inventory and a slot, but cannot occupy a terrain cell.
const destinations=[
  {name:'出発地点',x:spawn.x,z:spawn.z},
  {name:'西の洞窟',x:47.5,z:73.5},
  {name:'風車',x:78.5,z:63.5}
];
let destination=0,zoomed=false;
function resetDestinations(){
  destination=0;zoomed=false;destinations.length=3;
  for(let i=1;i<(currentWorld?islands.length:regions.length);i++){
    const [x,z]=islands[i];
    destinations.push({name:(i+1)+'　'+(habitats[regions[i]]?.name||'浮島'),x:x+.5,z:z+.5});
  }
}
function heldTool(){
  const id=belt[chosen];
  return isTool(id)&&(free||inventory[id]>0)?id:0;
}
function magnified(){return zoomed && heldTool()===SCOPE;}
function compassReading(){
  let {name,x,z}=destinations[destination];
  if(planet&&planet.zone(x)!==planet.zone(player.x)){
    const body=planet.bodies[planet.zone(player.x)];
    if(!body.id)({name,x,z}=destinations[0]);
    else if(vessel&&planet.zone(vessel.lo[0])===body.id){
      name='宇宙船';x=(vessel.lo[0]+vessel.hi[0]+1)/2;z=(vessel.lo[2]+vessel.hi[2]+1)/2;
    }else{name=body.name+'の観測地';x=body.x;z=body.z;}
  }
  const dx=x-player.x,dz=z-player.z,distance=Math.hypot(dx,dz);
  return {name,distance:Math.round(distance),arrived:distance<1.5,
    angle:Math.atan2(dx,-dz)-player.yaw};
}
function advanceTool(id){
  if(!id||id!==heldTool())return false;
  if(id===COMPASS)destination=(destination+1)%destinations.length;
  else if(id===SCOPE)zoomed=!zoomed;
  else return false;
  recordUse(id);return true;
}
const miningMaterials={
  [PICK]:[...byCategory['地質・加工'],ROCK,MOSS,ORE,IRON_ORE,COPPER_ORE,AZURE,...resourceIds.filter(i=>['ore','flint'].includes(forms[i]))],
  [CHOPPER]:[LEAF,BLOOM,GOLD,HIDE,BONE,ANTLER,SINEW,FEATHER],
  [AXE]:[LOG,WOOD,DARK,SAKURA,PARQUET,...treeIds,...boardIds],
  [HORN_PICK]:[GRASS,SOIL,SAND,MUD], [MALLET]:[ROCK,MOSS],
  [SPADE]:[SOIL,GRASS,SAND,MUD,RED_SAND,REGOLITH,SOIL_RICH,HERBAL_SOIL]
};
miningMaterials[PICK].push(...rockIds,...magitech.blocks);
for(const w of Object.values(civilizations.worlds))for(const id of w.blocks){
  const d=civilItem(id);
  (d.magic&&d.raw&&d.school>=0&&d.slot===1?miningMaterials[AXE]:miningMaterials[PICK]).push(id);
}
miningMaterials[CHOPPER].push(...nature.leaves);
miningMaterials[POLISHED]=miningMaterials[AXE];
for(const [shape,base] of [['axe',AXE],['pick',PICK],['spade',SPADE]]){
  for(const id of toolSets[shape].ids)miningMaterials[id]=miningMaterials[base];
}
const toolHint={...ageHelp,
  [SUSHI_BELL]:'寿司を呼ぶ（12マス）', [CHILLER]:'豆腐を冷やす（6マス）',
  [HAMMER]:'足場の端を狙う', [PICK]:'岩や鉱石を狙う', [AXE]:'原木を狙う',
  [HOE]:'上が空いた草地を狙う', [SPADE]:'草地・土・砂・粘土を狙う', [COMPASS]:'目的地を切替', [SCOPE]:'3倍に拡大'
};
for(const id of toolSets.hoe.ids)toolHint[id]=toolHint[HOE];
for(const [id,d] of Object.entries(catchTools)){
  const action=isRod(id)?'水面に投げる':isFishNet(id)?'水面に網を投げる':'虫を狙って網を振る';
  toolHint[id]=action+'　'+d.range+'マス'+(d.limit?'・最大'+d.limit+'尾':'');
}
function toolReach(cell){
  const eye=eyePos();
  // Squared distance to the nearest point on the cell, from the player's eyes.
  return cell.reduce((d,v,i)=>d+sq(clamp(eye[i],v,v+1)-eye[i]),0)<=reach*reach;
}
function carriesDetail(cell){
  if(!details.panels.size&&!details.edges.size&&!details.points.size)return false;
  const slots=boxSlots(cell),parent=cellParent(cell);
  return slots.faces.some(k=>details.panels.get(k)?.parent===parent) ||
    ['edges','points'].some(g=>slots[g].some(k=>details[g].get(k)?.parents.has(parent)));
}
function ahead(){
  const x=Math.sin(player.yaw),z=-Math.cos(player.yaw);
  return Math.abs(x)>Math.abs(z)?[0,Math.sign(x)]:[2,Math.sign(z)];
}
function planTool(hit){
  const id=heldTool(),cells=[];
  if(id!==HAMMER&&!workTools[id])return null;
  const result={id,cells,hint:toolHint[id]};
  if(!hit||hit.panel)return result;
  const start=[hit.x,hit.y,hit.z];
  const [forward,sign]=ahead();
  if(id===HAMMER){
    const count=free?5:Math.min(5,inventory[WOOD]);
    if(!count){result.hint='木板が必要です';return result;}
    let current=start;
    for(let step=0;step<count;step++){
      const next=shiftCell(current,forward,sign);
      if(!inside(...next)||solid(get(...next))||overlaps(...next)||!toolReach(next))break;
      // Check both the bridge deck and the walking space above it.
      let clear=true;
      for(let dy=0;dy<=2;dy++){
        const above=shiftCell(next,1,dy);
        if(!inside(...above)||solid(get(...above))||
           details.panels.has(gridSide(shiftCell(current,1,dy),forward,sign>0))||
           details.panels.has(gridSide(above,1,true)))clear=false;
      }
      if(!clear)break;
      cells.push(next);current=next;
    }
    if(!cells.length)result.hint='前方に空きのある端を狙う';
    return result;
  }
  const {shape,range}=workTools[id];
  const valid=cell=>{
    if(isHoe(id))return tillable(cell);
    const material=get(...cell);
    return cell[1]>BOTTOM&&!masteryBarrier(id,material)&&miningMaterials[id].includes(material)&&workCost(id,material).fit&&
      toolReach(cell)&&!carriesDetail(cell);
  };
  if(!valid(start)){
    const locked=masteryBarrier(id,get(...start));
    if(locked)result.hint=locked;
    else if(carriesDetail(start))result.hint='細部付きの本体は1個ずつ掘る';
    return result;
  }
  cells.push(start);
  function extend(axis,direction,limit){
    let cell=start;
    for(let i=0;i<limit;i++){
      if(details.panels.has(gridSide(cell,axis,direction>0)))break;
      cell=shiftCell(cell,axis,direction);
      if(!valid(cell))break;
      cells.push(cell);
    }
  }
  if(shape==='axe')extend(1,1,range-1);
  else if(shape==='pick'){
    const axis=hit.adj?start.findIndex((v,i)=>v!==hit.adj[i]):-1;
    if(axis>=0)extend(axis,Math.sign(start[axis]-hit.adj[axis]),range-1);
  }else{
    // Alternate left and right by distance, so the nearest neighbours are
    // worked first when a worn head breaks partway through a wider row.
    const axis=2-forward,blocked=new Set();
    for(let step=1;step<=Math.floor(range/2);step++)for(const sign of [-1,1]){
      if(blocked.has(sign))continue;
      const prev=shiftCell(start,axis,sign*(step-1)),cell=shiftCell(prev,axis,sign);
      if(details.panels.has(gridSide(prev,axis,sign>0))||!valid(cell))blocked.add(sign);
      else cells.push(cell);
    }
  }
  const cost=Math.floor((hardGrade(get(...start))-1)/2);
  if(cost)cells.length=Math.max(1,cells.length-cost);
  return quotePlan(result);
}
// Recompute on input. The last rendered preview may be stale after changing
// slots, turning, moving or transferring a stack to a chest.
function applyTool(hit){
  const plan=planTool(hit);
  if(!plan)return null;
  const {id,cells}=plan,changed=[];
  let broken=false;
  for(const [x,y,z] of cells){
    const before={x,y,z,id:get(x,y,z)};
    if(id===HAMMER){
      const error=installBlock([x,y,z],WOOD);
      if(error)break;
    }else{
      const outcome=workCell(id,before,isHoe(id),true);
      if(!outcome)break;
      broken=outcome.broken;
    }
    changed.push(before);
    if(broken)break;
  }
  if(changed.length)recordUse(id);
  return {...plan,changed,broken};
}
