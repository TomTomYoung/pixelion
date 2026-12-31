'use strict';
// A cart or moving assembly carries the same stock array to its new cell.
// Keep limits on that identity, never on the coordinates it leaves behind.
const stockRules=new WeakMap();
const validCount=n=>Number.isInteger(n)&&n>=0&&n<=999999;
function setStockRule(key,id,min,max){
  if(!Number.isInteger(key)||!isBox(blockAt(key))||!itemIds.includes(id)||
    !validCount(min)||max!==null&&(!validCount(max)||max<min))return false;
  let box=chests.get(key);
  if(!min&&max===null){
    stockRules.get(box)?.delete(id);
    return true;
  }
  if(!box)chests.set(key,box=Array(materials.length).fill(0));
  if(!stockRules.has(box))stockRules.set(box,new Map());
  stockRules.get(box).set(id,{min,max});
  return true;
}
// These limits govern automation only. Manual transfers can release a reserve
// or store excess cargo without altering or discarding existing stock.
function stockOut(box,id){
  return Math.max(0,(box?.[id]||0)-(stockRules.get(box)?.get(id)?.min||0));
}
function stockRoom(box,id){
  const cap=stockRules.get(box)?.get(id)?.max;
  return cap==null?Infinity:Math.max(0,cap-(box[id]||0));
}
function saveLimits(){
  const list=[];
  for(const [key,box] of chests){
    const rules=stockRules.get(box);
    if(rules)for(const [id,{min,max}] of rules)list.push([key,id,min,max]);
  }
  return list;
}
function loadLimits(list){
  if(!Array.isArray(list))return;
  for(const row of list){
    if(Array.isArray(row)&&row.length===4&&chests.has(row[0]))setStockRule(...row);
  }
}
function stockReport(key,id){
  const rows=[];
  let total=0,available=0;
  for(const [k,box] of chests){
    // Unexplored caches are not part of the player's warehouse.
    if(k!==key&&expedition.loot.has(k)&&!changes.has(k)&&!expedition.found.has(expedition.loot.get(k).site))continue;
    const rule=stockRules.get(box)?.get(id);
    if(!box[id]&&!rule&&k!==key)continue;
    const count=box[id]||0,out=stockOut(box,id);
    rows.push({key:k,count,out,rule});
    total+=count;available+=out;
  }
  if(!chests.has(key))rows.push({key,count:0,out:0});
  rows.sort((a,b)=>Number(b.key===key)-Number(a.key===key)||b.count-a.count||a.key-b.key);
  return {total,available,rows};
}
