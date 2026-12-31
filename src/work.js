'use strict';
// Balance values in game units. A higher edge can work harder grades without
// chipping. The class determines the fit, independently of the tool's reach.
const workTools={
  [STONE_AXE]:  {kind:'wood',speed:2.4,edge:2,life:64},
  [POLISHED]:   {kind:'wood',speed:3.2,edge:3,life:112},
  [AXE]:        {kind:'wood',speed:3.6,edge:3,life:128},
  [BRONZE_AXE]: {kind:'wood',speed:4.5,edge:4,life:208},
  [STONE_PICK]: {kind:'stone',speed:2.5,edge:2,life:72},
  [PICK]:       {kind:'stone',speed:4,edge:4,life:224},
  [STEEL_PICK]: {kind:'stone',speed:5.6,edge:5,life:384},
  [HORN_PICK]:  {kind:'earth',speed:2.8,edge:2,life:80},
  [SPADE]:      {kind:'earth',speed:4,edge:3,life:104},
  [HOE]:        {kind:'green',speed:3,edge:2,life:88},
  [CHOPPER]:    {kind:'green',speed:2.2,edge:1,life:40},
  [MALLET]:     {kind:'stone',speed:2,edge:2,life:80}
};
const workSurfaces=new Map();
function surfaceGroup(kind,grade,ids){
  for(const id of ids)workSurfaces.set(id,{kind,grade});
}
surfaceGroup('stone',3,[...miningMaterials[PICK],BRICK,TILE,CLAY,ROAD,MOSS_ROAD,CELADON,CYAN,MARBLE,FIREBRICK,PIT_COAL]);
surfaceGroup('stone',2,[SANDSTONE,LIMESTONE,SHALE,GLACIER,COBBLES,HALITE]);
surfaceGroup('stone',4,[...resourceIds.filter(id=>forms[id]==='ore'),IRON_ORE,COPPER_ORE,ORE,GOLD_ORE,AZURE,BASALT,GRANITE]);
surfaceGroup('stone',5,[IRON,COPPER,OBSIDIAN,METEOR]);
surfaceGroup('wood',2,[WOOD,DARK,SAKURA,PARQUET,BOOKS,CHEST,TABLE,RUBBER_TREE]);
surfaceGroup('wood',3,[LOG]);
surfaceGroup('earth',1,[SAND,RED_SAND,REGOLITH,SOIL_RICH,HERBAL_SOIL]);
surfaceGroup('earth',2,[GRASS,SOIL]);
surfaceGroup('earth',3,[MUD]);
surfaceGroup('green',1,[LEAF,BLOOM,GOLD,...nature.leaves]);
for(const tree of nature.species){
  surfaceGroup('wood',tree.hard,[tree.log]);
  surfaceGroup('wood',Math.max(1,tree.hard-1),[tree.board]);
}
for(const rock of nature.rocks)surfaceGroup('stone',rock.hard,[rock.id]);
const workBase={stone:630,wood:465,earth:280,green:180,other:330};
function workCost(id,material,till=false){
  const tool=workTools[id],{kind,grade}=workSurfaces.get(material)||{kind:'other',grade:2};
  const fit=!!tool&&(kind===tool.kind||id===HOE&&material===GRASS||id===CHOPPER&&miningMaterials[CHOPPER].includes(material));
  const speed=fit?tool.speed:1;
  const ms=free?0:Math.max(100,Math.round((till?820:workBase[kind]*(1+.48*(grade-1)))/speed));
  const chipping=tool?Math.max(0,grade-tool.edge):0;
  const normal=tool?.edge===5?Math.max(1,grade-1):grade;
  const wear=free||!tool?0:chipping+(fit?normal:grade+2);
  return {ms,wear,fit};
}

// Keep only partially worn copies. All remaining items in the stack are new.
// The front copy is used, moved or consumed first. Storage follows the stock
// array through a cart or ship move, not the original block coordinates.
const wornTools=new WeakMap();
function toolLife(id,stock=inventory){
  if(!workTools[id]||!stock[id])return 0;
  return wornTools.get(stock)?.get(id)?.[0]??workTools[id].life;
}
function addWorn(stock,id,values){
  if(!values.length)return;
  if(!wornTools.has(stock))wornTools.set(stock,new Map());
  const stacks=wornTools.get(stock);
  stacks.set(id,(stacks.get(id)||[]).concat(values));
}
function moveWear(from,to,id,n){
  const stacks=wornTools.get(from),list=stacks?.get(id);
  if(!list)return;
  const moved=list.splice(0,n);
  if(!list.length)stacks.delete(id);
  if(to)addWorn(to,id,moved);
}
function saveWear(stock){
  const stacks=wornTools.get(stock);
  return stacks?.size?[...stacks]:undefined;
}
function loadWear(stock,rows,parcel=false){
  wornTools.delete(stock);
  if(!Array.isArray(rows))return;
  const seen=new Set();
  for(const row of rows){
    if(!Array.isArray(row))continue;
    const [id,list]=row;
    if(!Number.isInteger(id)||!workTools[id]||seen.has(id)||!Array.isArray(list))continue;
    const count=parcel?Number(stock.parcel===id):stock[id]||0;
    seen.add(id);
    addWorn(stock,id,list.slice(0,count).filter(v=>Number.isInteger(v)&&v>0&&v<workTools[id].life));
  }
}
function wearHeld(id,amount){
  if(free||!amount||!workTools[id]||heldTool()!==id)return false;
  const left=toolLife(id)-amount;
  const list=wornTools.get(inventory)?.get(id);
  if(left>0){
    if(list)list[0]=left;
    else addWorn(inventory,id,[left]);
    return false;
  }
  moveWear(inventory,null,id,1);
  inventory[id]--;
  if(!inventory[id])belt[chosen]=AIR;
  return true;
}
function tillable(cell){
  const [x,y,z]=cell,above=get(x,y+1,z);
  return y>BOTTOM&&get(x,y,z)===GRASS&&toolReach(cell)&&!crops.has(index(x,y,z))&&
    !carriesDetail(cell)&&!details.panels.has(gridSide(cell,1,true))&&
    inside(x,y+1,z)&&(above===AIR||grassOrFlower(above));
}
// Quote one physical tool, even with spares in the same stack. A final
// successful stroke can exhaust it. A batch never spends the next copy.
function quotePlan(plan){
  const {id,cells}=plan;
  let ms=0,wear=0;
  const targets=[],life=toolLife(id);
  for(const cell of cells){
    const material=get(...cell),cost=workCost(id,material,id===HOE);
    targets.push(material);ms+=cost.ms;wear+=cost.wear;
    if(!free&&wear>=life)break;
  }
  cells.length=targets.length;
  return {...plan,targets,ms,wear:Math.min(life,wear),breaks:!free&&wear>=life&&life>0};
}
function singleWork(hit){
  const id=heldTool(),cost=workCost(id,hit.id);
  return {id,cells:[[hit.x,hit.y,hit.z]],targets:[hit.id],...cost};
}
function sameWork(a,b){
  return a.id===b.id&&a.ms===b.ms&&a.cells.length===b.cells.length&&
    a.cells.every((cell,i)=>a.targets[i]===b.targets[i]&&cell.every((v,k)=>v===b.cells[i][k]));
}
// Low-level dig() is also used by non-player systems. Only manual operations
// pay wear, only after a successful change.
function workCell(id,hit,till=false){
  if(!hit||hit.panel||id!==heldTool()||get(hit.x,hit.y,hit.z)!==hit.id||!toolReach([hit.x,hit.y,hit.z]))return null;
  if(till){
    const {x,y,z}=hit;
    if(id!==HOE||!tillable([x,y,z]))return null;
    setBlock(x,y,z,SOIL);
    if(grassOrFlower(get(x,y+1,z)))setBlock(x,y+1,z,AIR);
    if(!free)inventory[HEMP]++;
  }else if(!dig(hit))return null;
  const cost=workCost(id,hit.id,till);
  return {broken:wearHeld(id,cost.wear)};
}
