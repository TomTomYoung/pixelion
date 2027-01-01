'use strict';
// Reuse the crafting book, but with private ingredients, tools and outputs.
// Neither free build nor a nearby player's equipment pays for a machine cycle.
const workOrders=new Map(recipes.map(([id,count,materials])=>{
  const tools=[],stations=[];
  for(const item of requires[id]||[])(hearths.includes(item)||village.stations.has(item)?stations:tools).push(item);
  const limits=new Map([...materials.map(([m,n])=>[m,n*8]),...tools.map(t=>[t,1])]);
  return [id,{id,count,materials,tools,stations,limits,seconds:2}];
}));
// Selection and restoration are scoped to the installed station. Industrial
// feedstock cannot be produced by the general-purpose assembler.
const plantBooks=new Map();
for(const {id,station,inputs,output,seconds} of processes.values()){
  if(!isPlant(station))continue;
  if(!plantBooks.has(station))plantBooks.set(station,new Map());
  plantBooks.get(station).set(id,{id,count:output,materials:inputs,seconds,tools:[],stations:[],
    limits:new Map(inputs.map(([m,n])=>[m,n*8]))});
}
const orderBook=d=>d.id===ASSEMBLER?workOrders:plantBooks.get(d.id);
const jobSpec=d=>orderBook(d)?.get(d.job?.target);
function workMass(d){
  const job=d.job;
  return job?job.ready+Object.values(job.stock).reduce((a,b)=>a+b,0):0;
}
function setOrder(d,id){
  if(!orderBook(d)?.has(id)||workMass(d))return false;
  d.job={target:id,stock:{},ready:0,seconds:0};
  return true;
}
function acceptsPart(d,id){
  const job=d.job,order=jobSpec(d);
  return !!order&&(job.stock[id]||0)<(order.limits.get(id)||0);
}
function receivePart(d,id){
  if(!acceptsPart(d,id))return false;
  const stock=d.job.stock;
  stock[id]=(stock[id]||0)+1;
  return true;
}
const supplyLimit=(order,id,batches)=>order.tools.includes(id)?1:order.limits.get(id)*batches/8;
function supplyOrder(d,batches=8){
  const job=d.job,order=jobSpec(d);
  if(!order)return 0;
  let total=0;
  if(batches!==1&&batches!==8)return 0;
  for(const id of order.limits.keys()){
    const n=Math.min(inventory[id],supplyLimit(order,id,batches)-(job.stock[id]||0));
    if(n>0){
      moveWear(inventory,job.stock,id,n);
      inventory[id]-=n;job.stock[id]=(job.stock[id]||0)+n;total+=n;
      if(!inventory[id]&&wearable(id)&&outfits[0][equipment[id].slot]===id)delete outfits[0][equipment[id].slot];
    }
  }
  return total;
}
function collectOrder(d,empty=false){
  const job=d.job;
  if(!job)return;
  inventory[job.target]+=job.ready;job.ready=0;
  if(empty){
    for(const [id,n] of Object.entries(job.stock)){
      moveWear(job.stock,inventory,+id,n);inventory[id]+=n;
    }
    job.stock={};job.seconds=0;
  }
}
function workStation(d,id){
  if(village.stations.has(id))return townNearby(id,{x:d.x+.5,y:d.y+.5,z:d.z+.5});
  for(const key of fires){
    const f=devices.get(key);
    if(f?.id===id&&Math.hypot(f.x-d.x,f.y-d.y,f.z-d.z)<=4)return true;
  }
  return false;
}
function orderWait(d){
  const job=d.job,p=jobSpec(d);
  if(!p)return isPlant(d.id)?'加工品を選択':'工作を選択';
  if(job.ready+p.count>p.count*8)return '完成品が満杯';
  for(const id of p.stations)if(!workStation(d,id))return materials[id][0]+(village.stations.has(id)?'を4マス以内に設置':'の点火待ち');
  for(const id of p.tools)if(!job.stock[id])return materials[id][0]+'が必要';
  for(const [id,n] of p.materials)if(!(job.stock[id]>=n))return materials[id][0]+'待ち';
  return '';
}
function runOrder(d,dt){
  if(orderWait(d))return;
  const job=d.job,p=jobSpec(d);
  job.seconds+=dt;
  // Transport splits simulation time into intervals no longer than 0.5 s.
  if(job.seconds+1e-9>=p.seconds){
    for(const [id,n] of p.materials){moveWear(job.stock,null,id,n);job.stock[id]-=n;}
    job.ready+=p.count;job.seconds=Math.max(0,job.seconds-p.seconds);
  }
}
function restoreOrder(d,data){
  if(!data||!setOrder(d,data.target))return;
  const job=d.job,p=jobSpec(d);
  for(const [id,max] of p.limits){
    const n=data.stock?.[id];
    if(Number.isInteger(n)&&n>0)job.stock[id]=Math.min(n,max);
  }
  if(Number.isInteger(data.ready))job.ready=clamp(data.ready,0,p.count*8);
  if(Number.isFinite(data.seconds)&&data.seconds>=0&&data.seconds<p.seconds)job.seconds=data.seconds;
}
