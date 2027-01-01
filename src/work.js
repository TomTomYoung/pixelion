'use strict';
// Balance values in game units. A higher edge can work harder grades without
// chipping. The class determines the fit, independently of the tool's reach.
const workTools={
  ...standardTools,
  [POLISHED]: {shape:'axe',kind:'wood',speed:3.2,edge:3,life:112,range:4,repair:ROCK},
  [AXE]:      {shape:'axe',kind:'wood',speed:3.6,edge:3,life:128,range:5,repair:ROCK},
  [HORN_PICK]:{shape:'pick',kind:'earth',speed:2.8,edge:2,life:80,range:3,repair:ANTLER},
  [CHOPPER]:  {shape:'chip',kind:'green',speed:2.2,edge:1,life:40,range:3,repair:ROCK},
  [MALLET]:   {shape:'hammer',kind:'stone',speed:2,edge:2,life:80,range:3,repair:ROCK}
};
// Share stock and repair logic without classifying equipment as digging tools.
const durableItems={...staffStats,...workTools,...catchTools,...rangedItems};
for(const [id,d] of Object.entries(equipment))if(d.life)durableItems[id]=d;
const isHoe=id=>workTools[id]?.shape==='hoe';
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
for(const w of Object.values(civilizations.worlds))for(const id of w.blocks){
  const d=civilItem(id);
  const wood=d.magic&&d.raw&&d.school>=0&&d.slot===1;
  surfaceGroup(wood?'wood':'stone',d.raw?(d.slot<3?1:d.slot<6?2:3):2,[id]);
}
surfaceGroup('stone',2,magitech.blocks);
const workBase={stone:630,wood:465,earth:280,green:180,other:330};
// The same action has independent effectiveness against living targets
// and blocks. Material resistance is a percentage of the incoming power.
const workActions={axe:'切断',pick:'破砕',spade:'掘削',hoe:'刈取',hammer:'打撃',chip:'切削',hand:'素手'};
// One successful command trains one family, even if it affected several
// cells or targets. Counts belong to the player, independent of tool wear.
const MAX_MASTERY=50,practice=Object.create(null);
function practiceKey(id){
  if(!isTool(id))return '';
  if(id===HORN_PICK)return 'antler';
  if(isStaff(id))return 'magic';
  return workTools[id]?.shape||catchTools[id]?.shape||rangedItems[id]?.shape||
    equipment[id]?.style||'item'+id;
}
function loadPractice(saved){
  for(const key of Object.keys(practice))delete practice[key];
  if(!saved)return;
  for(const id of itemIds){
    const key=practiceKey(id),n=saved[key];
    if(key&&Number.isSafeInteger(n)&&n>0)practice[key]=Math.min(MAX_MASTERY**2,n);
  }
}
const masteryRank=key=>Math.floor(Math.sqrt(practice[key]||0));
const useRate=id=>free?1:1+masteryRank(practiceKey(id))/1000;
const workRate=id=>workTools[id]||weapon(id)?useRate(id):1;
function recordUse(id){
  const key=practiceKey(id);
  if(!free&&key)practice[key]=Math.min(MAX_MASTERY**2,(practice[key]||0)+1);
}
const masteryLocks=new Map([
  [OBSIDIAN,['pick',3]],[METEOR,['pick',8]],
  ...nature.rocks.filter(r=>r.hard===5).map(r=>[r.id,['pick',5]]),
  ...nature.species.filter(t=>t.hard===5).map(t=>[t.log,['axe',3]])
]);
function masteryBarrier(id,material,automatic=false){
  const rule=masteryLocks.get(material);
  if(!rule||free)return '';
  const [key,need]=rule,rank=masteryRank(key);
  const name=key==='pick'?'つるはし':'斧';
  if(rank<need)return name+'の熟練度 '+rank+'/'+need+'　あと'+(need**2-(practice[key]||0))+'回';
  return automatic||practiceKey(id)===key?'':name+'に持ち替えてください';
}
const blockResistance={
  stone:{hand:45,axe:85,pick:0,spade:86,hoe:90,chip:78,hammer:0},
  wood: {hand:20,axe:0,pick:72,spade:82,hoe:78,chip:48,hammer:59},
  earth:{hand:5,axe:71,pick:56,spade:0,hoe:48,chip:61,hammer:65},
  green:{hand:0,axe:35,pick:74,spade:60,hoe:0,chip:0,hammer:65},
  other:{hand:10,axe:62,pick:62,spade:65,hoe:75,chip:48,hammer:42}
};
function handAttack(id){
  if(weapon(id))return equipment[id].damage;
  const tool=workTools[id];
  return tool?1+Math.ceil(tool.edge/2):1;
}
const attackBonus=level=>[5,25,125,625,3125].filter(n=>level>=n).length;
const breakingBonus=level=>Math.floor(Math.log2(level));
function attackPower(base){
  return base>0?base+attackBonus(player.level):0;
}
function blockPower(id){
  const tool=workTools[id];
  const shape=tool?.shape||(weapon(id)?'chip':'hand');
  const base=tool?Math.round(tool.speed*10):weapon(id)?12:10;
  return {shape,power:base+breakingBonus(player.level)};
}
function workCost(id,material,till=false){
  const tool=workTools[id],{kind,grade}=workSurfaces.get(material)||{kind:'other',grade:2};
  const fit=!!tool&&(kind===tool.kind||isHoe(id)&&material===GRASS||id===CHOPPER&&miningMaterials[CHOPPER].includes(material));
  const {shape,power}=blockPower(id);
  // Fit includes specialised tools such as the antler pick on earth.
  const resist=fit?0:blockResistance[kind][shape]??0;
  const effective=power*(100-resist)/100;
  // Apply the minimum workload before the speed multiplier. A flat time
  // floor would make different shovels equally fast on loose sand.
  const effort=till?820:workBase[kind]*(1+.48*(grade-1));
  const ms=free?0:Math.round(Math.max(320,effort)*10/effective/workRate(id));
  const chipping=tool?Math.max(0,grade-tool.edge):0;
  const normal=tool?.edge===5?Math.max(1,grade-1):grade;
  const wear=free||!tool?0:chipping+(fit?normal:grade+2);
  return {ms,wear,fit,shape,power,resist,effective,grade};
}

// Keep only partially worn copies. All remaining items in the stack are new.
// The front copy is used, moved or consumed first. Storage follows the stock
// array through a cart or ship move, not the original block coordinates.
const wornTools=new WeakMap();
// A fraction of a point records travel on that particular garment, even
// when it changes stacks. Other items still have integral condition.
function itemCondition(id,stock=inventory){
  if(!durableItems[id]||!stock[id])return 0;
  return wornTools.get(stock)?.get(id)?.[0]??durableItems[id].life;
}
function toolLife(id,stock=inventory){
  return Math.ceil(itemCondition(id,stock));
}
function addWorn(stock,id,values){
  if(!values.length)return;
  if(!wornTools.has(stock))wornTools.set(stock,new Map());
  const stacks=wornTools.get(stock);
  stacks.set(id,(stacks.get(id)||[]).concat(values));
}
function moveWear(from,to,id,n,offset=0){
  const stacks=wornTools.get(from),list=stacks?.get(id);
  if(!list)return;
  const moved=list.splice(offset,n);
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
    if(!Number.isInteger(id)||!durableItems[id]||seen.has(id)||!Array.isArray(list))continue;
    const count=parcel?Number(stock.parcel===id):stock[id]||0;
    seen.add(id);
    const validNumber=equipment[id]?.fabric?Number.isFinite:Number.isInteger;
    addWorn(stock,id,list.slice(0,count).filter(v=>validNumber(v)&&v>0&&v<durableItems[id].life));
  }
}
function wearHeld(id,amount){
  const d=equipment[id];
  if((d?wearing(d.slot):heldTool())!==id)return false;
  return wearStock(id,amount);
}
// Shipboard fishing also uses a real net from the backpack without changing
// the selected hotbar slot. All callers debit the same leading copy.
function wearStock(id,amount){
  if(free||!inventory[id]||!Number.isFinite(amount)||amount<=0||!durableItems[id])return false;
  const d=equipment[id];
  if(!Number.isInteger(amount)&&!d?.fabric)return false;
  let left=itemCondition(id)-amount;
  // Snap round-off at a travel boundary, independent of frame subdivision.
  if(Math.abs(left-Math.round(left))<1e-9)left=Math.round(left);
  const list=wornTools.get(inventory)?.get(id);
  if(left>0){
    if(list)list[0]=left;
    else addWorn(inventory,id,[left]);
    return false;
  }
  moveWear(inventory,null,id,1);
  brokenTools.set(id,(brokenTools.get(id)||0)+1);
  inventory[id]--;
  if(!inventory[id]){
    if(d&&d.slot!=='hand')takeOff(d.slot);
    for(const slots of [belt,spareBelt.belt]){
      const bound=slots.indexOf(id);
      if(bound>=0)slots[bound]=AIR;
    }
  }
  return true;
}
// Debit after an accepted action, so the final use still takes effect.
function useReport(id,message){
  recordUse(id);
  if(isBow(id)||isGun(id))tryInsight(id);
  if(!wearStock(id,1))return message;
  return message+'　'+materials[id][0]+'が破損'+(inventory[id]?'（予備に交代）':'　かばん → 修理');
}
// Broken copies are unavailable for use or crafting until restored.
const brokenTools=new Map();
function loadBroken(rows){
  brokenTools.clear();
  if(!Array.isArray(rows))return;
  for(const entry of rows){
    if(!Array.isArray(entry))continue;
    const [id,n]=entry;
    if(Number.isInteger(id)&&durableItems[id]&&Number.isSafeInteger(n)&&n>0)brokenTools.set(id,n);
  }
}
function repairParts(id,broken){
  const local=realmHere();
  if(local&&(id===STONE_PICK||id===STONE_AXE)){
    const substitute=(base,slot)=>inventory[base]?base:local.schools.find(s=>inventory[s.raw[slot]])?.raw[slot]||local.schools[0].raw[slot];
    const parts=[substitute(ROCK,0)];
    if(broken)parts.push(substitute(STICK,1));
    return parts;
  }
  const parts=[durableItems[id].repair];
  if(broken)parts.push(wearable(id)?CORD:isGun(id)||isCannon(id)?ORE:STICK);
  return parts;
}
function repairQuote(id,broken=false){
  const tool=durableItems[id];
  if(free||!tool||!Number.isInteger(id))return null;
  // A partly travelled first copy can still display full durability.
  // Skip it without hiding a damaged copy retrieved from a box behind it.
  let offset=0,left=0,count=brokenTools.get(id);
  if(!broken){
    const list=wornTools.get(inventory)?.get(id);
    if(!inventory[id]||!list)return null;
    const damaged=value=>Math.ceil(value)<tool.life;
    offset=list.findIndex(damaged);
    if(offset<0)return null;
    left=Math.ceil(list[offset]);count=list.filter(damaged).length;
  }
  if(!count)return null;
  const parts=repairParts(id,broken);
  return {id,broken,left,count,offset,parts,life:tool.life,ready:parts.every(m=>inventory[m]>0)};
}
function repairTool(id,broken=false){
  // Recheck the actual inventory. A stale button never pays for a missing tool.
  const quote=repairQuote(id,broken);
  if(!quote?.ready)return false;
  for(const m of quote.parts)inventory[m]--;
  if(broken){
    if(quote.count===1)brokenTools.delete(id);
    else brokenTools.set(id,quote.count-1);
    inventory[id]++;
  }else{
    // A fully repaired copy rejoins the implicit stack of unused copies.
    moveWear(inventory,null,id,1,quote.offset);
  }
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
    const material=get(...cell),cost=workCost(id,material,isHoe(id));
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
function workCell(id,hit,till=false,batch=false){
  if(!hit||hit.panel||id!==heldTool()||get(hit.x,hit.y,hit.z)!==hit.id||!toolReach([hit.x,hit.y,hit.z]))return null;
  if(till){
    const {x,y,z}=hit;
    if(!isHoe(id)||!tillable([x,y,z]))return null;
    setBlock(x,y,z,SOIL);
    if(grassOrFlower(get(x,y+1,z)))setBlock(x,y+1,z,AIR);
    if(!free)inventory[HEMP]++;
  }else if(!dig(hit))return null;
  const cost=workCost(id,hit.id,till);
  if(!batch&&(workTools[id]||weapon(id)))recordUse(id);
  return {broken:wearHeld(id,cost.wear)};
}
