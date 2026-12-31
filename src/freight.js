'use strict';
// One physical parcel per cell. Control relays can stop one station without
// disconnecting the mechanical supply of the rest of the line.
const horizontalPorts=[5,2,4,3],parcelSeconds=.5;
let freightLine=[],freightClock=0,freightPriority=0;
const linePorts=d=>d.id===HOPPER?[0,...horizontalPorts]:horizontalPorts;
const mainExit=d=>d.exitFace??(d.id===HOPPER?0:2);
const sortExit=d=>horizontalPorts[(horizontalPorts.indexOf(mainExit(d))+(d.left?3:1))%4];
const parcelExit=d=>d.id===SORTER&&d.filterId&&d.parcel===d.filterId?sortExit(d):mainExit(d);
const beltPort=(d,i)=>isGatherer(d.id)||isWorkshop(d.id)||mainExit(d)===i||d.id===SORTER&&sortExit(d)===i;
const beltDrive=d=>isGatherer(d.id)||d.id===CONVEYOR||d.id===SORTER||d.id===HANDLER||isWorkshop(d.id);
function freightMass(d){
  if(fishWorks(d?.id))return (d.binCount||0)+(d.spawnId?1:0)+(d.fed?1:0);
  if(d?.binCount)return d.binCount;
  if(d?.id===THRUSTER)return d.propellant||0;
  if(isWorkshop(d?.id))return workMass(d);
  if(d?.heat)return furnaceCargo(d.heat);
  return (d?.parcel?1:0)+(d?.extra||0)+(d?.seeds||0);
}
function freightNext(d,face){
  const p=pointOf(d),q=waterNext(p,face);
  const axis=[1,0,2][face>>1];
  if(!inside(...q)||blockedJoint(d,axis,facesAround[face][axis]))return null;
  const key=index(...q);
  return {id:blockAt(key),key,device:devices.get(key)};
}
function linkFreight(){
  freightLine=[];
  for(const d of devices.values())if(isFreight(d.id)){
    freightLine.push(d);d.driven=false;
  }
  if(!freightLine.length){freightClock=0;return;}
  freightLine.sort((a,b)=>a.key-b.key);
  const queue=[];
  for(const d of freightLine){
    if(!beltDrive(d)){d.driven=true;continue;}
    for(let i=0;i<6;i++){
      const b=contact(d,i);
      if(!b)continue;
      if(rotary(b.id)?b.axis===[1,0,2][i>>1]&&b.rpm:activePower(b)){
        d.driven=true;queue.push(d);break;
      }
    }
  }
  for(const d of queue)for(const i of horizontalPorts){
    const b=contact(d,i);
    if(!b||!beltDrive(b)||b.driven)continue;
    if(!beltPort(d,i)&&!beltPort(b,i^1))continue;
    b.driven=true;queue.push(b);
  }
}
const lineEnabled=d=>d.driven&&!d.paused&&!d.inhibited;
// The outlet, not the item, distinguishes process charcoal from fuel.
// A cold, empty hearth may be primed, but never ignites on delivery.
const fuelPort=d=>[HANDLER,HOPPER,CONVEYOR].includes(d.id);
const refillAt=30;
function needsFuel(next){
  if(!hearths.includes(next?.id))return false;
  const left=fuelSeconds.get(next.key)||0;
  return !left||fires.has(next.key)&&left<=refillAt;
}
function takeFuel(next,id){
  if(!needsFuel(next)||!fuelTime.has(id))return false;
  fuelSeconds.set(next.key,(fuelSeconds.get(next.key)||0)+fuelTime.get(id));
  return true;
}
function setFuelPort(d,on){
  if(!fuelPort(d)||on&&d.parcel&&!fuelTime.has(d.parcel))return false;
  d.fuelMode=on;d.blocked=false;
  if(on&&d.filterId&&!fuelTime.has(d.filterId))d.filterId=0;
  return true;
}
function fuelStatus(d){
  const next=freightNext(d,mainExit(d));
  if(!hearths.includes(next?.id))return '燃料用の炉を接続';
  const left=Math.ceil(fuelSeconds.get(next.key)||0);
  if(!fires.has(next.key)&&left)return '点火待ち '+left+'秒';
  return needsFuel(next)?(d.parcel?'燃料搬送中':'燃料待ち'):'補給待機 '+left+'秒';
}
function putParcel(d,id){
  if(d.fuelMode&&!fuelTime.has(id))return false;
  if(isWorkshop(d.id)||isGatherer(d.id))return false;
  if(!isFreight(d.id)||d.parcel||!itemIds.includes(id))return false;
  d.parcel=id;d.travel=0;d.blocked=false;return true;
}
function clearParcel(d){
  // Harvest batches leave one item at a time, on distinct transport ticks.
  if(d.id===FARM&&d.extra)d.extra--;
  else{wornTools.delete(d);d.parcel=0;}
  d.travel=0;d.blocked=false;
}
function loadParcel(d,id){
  if(!inventory[id]||!putParcel(d,id))return false;
  moveWear(inventory,d,id,1);inventory[id]--;
  if(!inventory[id]&&wearable(id)&&outfits[0][equipment[id].slot]===id)delete outfits[0][equipment[id].slot];
  return true;
}
// Round-robin over stock types, including items that cannot be put on the hotbar.
function pullStorage(d,source,accept=()=>true){
  if(d.parcel||!isBox(source?.id))return false;
  const box=chests.get(source.key);
  if(!box)return false;
  for(let n=0;n<itemIds.length;n++){
    const slot=((d.cursor||0)+n)%itemIds.length,id=itemIds[slot];
    if(!box[id]||!stockOut(box,id)||!accept(id))continue;
    if(!putParcel(d,id))return false;
    moveWear(box,d,id,1);box[id]--;d.cursor=(slot+1)%itemIds.length;return true;
  }
  return false;
}
function handlerAccepts(d,id){
  if(d.filterId&&id!==d.filterId)return false;
  const next=freightNext(d,mainExit(d));
  if(!next||!next.id)return false;
  if(d.fuelMode)return fuelTime.has(id)&&needsFuel(next);
  if(next.id===THRUSTER)return id===PROPELLANT&&propellantRoom(next.device)>0;
  if(isFurnace(next.id))return heatAccepts(next.device,id);
  if(fishWorks(next.id))return farmAccepts(next.device,id);
  if(next.id===FARM)return acceptsSeed(next.device,id);
  if(isGatherer(next.id))return false;
  if(isWorkshop(next.id))return acceptsPart(next.device,id);
  if(processing[next.id]){
    const p=millRecipe(next.device);
    return p.raw===id&&bins(next.device).stock<p.need*32;
  }
  return isBox(next.id)?stockRoom(chests.get(next.key),id)>0:isFreight(next.id);
}
function fetchParcel(d){
  const src=freightNext(d,mainExit(d)^1);
  if(!src)return;
  if(isBox(src.id))return pullStorage(d,src,id=>handlerAccepts(d,id));
  if(fishWorks(src.id)&&src.device?.binCount){
    const tank=src.device;
    if(handlerAccepts(d,tank.binId)&&putParcel(d,tank.binId)&&!--tank.binCount)tank.binId=0;
  }
  if(isFurnace(src.id)){
    const h=src.device.heat;
    if(h?.auto&&h.ready){
      const id=programs.get(h.key).item;
      if(handlerAccepts(d,id)&&putParcel(d,id))h.ready--;
    }
  }
  if(isWorkshop(src.id)){
    const job=src.device.job;
    if(job?.ready&&handlerAccepts(d,job.target)&&putParcel(d,job.target))job.ready--;
  }
  if(processing[src.id]){
    const b=bins(src.device),id=millRecipe(src.device).out;
    if(b.ready&&handlerAccepts(d,id)&&putParcel(d,id))b.ready--;
  }
}
function sendParcel(d){
  const next=freightNext(d,parcelExit(d));
  if(!next)return false;
  const {key,id,device}=next;
  if(d.fuelMode)return takeFuel(next,d.parcel);
  if(id===THRUSTER)return d.parcel===PROPELLANT&&addPropellant(device,1)===1;
  if(isFurnace(id)){
    if(!receiveHeat(device,d.parcel))return false;
    moveWear(d,device.heat.tray,d.parcel,1);
    return true;
  }
  if(fishWorks(id))return addFarmInput(device,d.parcel);
  if(id===FARM)return receiveSeed(device,d.parcel);
  if(isWorkshop(id)){
    if(!receivePart(device,d.parcel))return false;
    moveWear(d,device.job.stock,d.parcel,1);
    return true;
  }
  if(d.id===HANDLER&&processing[id]){
    if(!handlerAccepts(d,d.parcel))return false;
    bins(device).stock++;return true;
  }
  if(id===HANDLER&&!handlerAccepts(device,d.parcel))return false;
  if(isBox(id)){
    if(!chests.has(key))chests.set(key,Array(materials.length).fill(0));
    const box=chests.get(key);
    // Another line may have filled the last slot during this delivery tick.
    if(!stockRoom(box,d.parcel))return false;
    moveWear(d,box,d.parcel,1);
    box[d.parcel]=(box[d.parcel]||0)+1;
    return true;
  }
  if(!isFreight(id)||!putParcel(device,d.parcel))return false;
  moveWear(d,device,d.parcel,1);
  return true;
}
function advanceFreight(dt){
  if(!freightLine.length)return;
  freightClock+=dt;
  for(const d of freightLine)if(lineEnabled(d)){
    if(isWorkshop(d.id))runOrder(d,dt);
    if(d.parcel)d.travel=Math.min(parcelSeconds,d.travel+dt);
    else if(isGatherer(d.id))runGatherer(d,dt);
  }
  if(freightClock+1e-9<parcelSeconds)return;
  freightClock=0;
  // Only parcels already present may leave. Rotate the first claimant at
  // merges. One successful handover debits exactly one source.
  const ready=freightLine.filter(d=>lineEnabled(d)&&d.parcel&&d.travel+1e-9>=parcelSeconds);
  for(let i=0;i<ready.length;i++){
    const d=ready[(i+freightPriority)%ready.length];
    if(sendParcel(d))clearParcel(d);
    else d.blocked=true;
  }
  for(const d of freightLine)if(lineEnabled(d)&&!d.parcel){
    if(d.id===HANDLER)fetchParcel(d);
    if(d.id===HOPPER){
      const next=freightNext(d,mainExit(d));
      if(d.fuelMode){
        if(needsFuel(next))pullStorage(d,freightNext(d,1),id=>fuelTime.has(id));
      }else if(isBox(next?.id))pullStorage(d,freightNext(d,1),id=>stockRoom(chests.get(next.key),id)>0);
      else pullStorage(d,freightNext(d,1));
    }
  }
  freightPriority=(freightPriority+1)%2147483647;
}
function freightStatus(d){
  if(d.paused)return '一時停止';
  if(d.inhibited)return 'リレー停止';
  if(!d.driven)return '動力待ち';
  if(isGatherer(d.id))return gatherStatus(d);
  if(d.fuelMode)return fuelStatus(d);
  if(isWorkshop(d.id))return orderWait(d)||'工作中 '+Math.floor(d.job.seconds*100/jobSpec(d).seconds)+'%';
  if(d.blocked){
    const target=freightNext(d,parcelExit(d));
    if(isBox(target?.id)&&!stockRoom(chests.get(target.key),d.parcel))return '搬入上限に到達';
    return '搬送先を確認';
  }
  if(d.id===SORTER&&!d.filterId)return '全て直進';
  if(d.id===HANDLER&&!freightNext(d,mainExit(d))?.id)return '搬送先なし';
  if(d.id===HOPPER&&!d.parcel&&!isBox(freightNext(d,1)?.id))return '真上に収納が必要';
  return d.parcel?'搬送中':'荷待ち';
}
function freightLabel(d){
  if(isWorkshop(d.id))return (d.job?materials[d.job.target][0]+' × '+d.job.ready+'　':'')+freightStatus(d);
  return pipeNames[parcelExit(d)]+'へ　'+(d.parcel?materials[d.parcel][0]+'　':'')+freightStatus(d);
}
function saveFreight(){
  const parts=[];
  for(const d of devices.values())if(isFreight(d.id)){
    const {key,id,exitFace,paused,parcel,travel,cursor,filterId,left,job}=d;
    parts.push({key,id,exitFace,paused,parcel,travel,cursor,filterId,left,job,
      parcelWear:saveWear(d),jobWear:saveWear(job?.stock),
      fuelMode:d.fuelMode,gather:isGatherer(id)?saveGatherer(d):undefined});
  }
  return {clock:freightClock,priority:freightPriority,parts};
}
function resetFreight(){freightLine=[];freightClock=freightPriority=0;}
function loadFreight(data){
  if(!Array.isArray(data?.parts))return;
  if(Number.isFinite(data.clock)&&data.clock>=0&&data.clock<parcelSeconds)freightClock=data.clock;
  if(Number.isSafeInteger(data.priority)&&data.priority>=0)freightPriority=data.priority;
  for(const r of data.parts){
    const d=devices.get(r?.key);
    if(!d||d.id!==r.id||!isFreight(d.id))continue;
    if(linePorts(d).includes(r.exitFace))d.exitFace=r.exitFace;
    if(Number.isInteger(r.cursor)&&r.cursor>=0&&r.cursor<itemIds.length)d.cursor=r.cursor;
    if(d.id===SORTER||d.id===HANDLER){
      if(itemIds.includes(r.filterId))d.filterId=r.filterId;
      d.left=r.left===true;
    }
    if(isWorkshop(d.id)){
      restoreOrder(d,r.job);
      if(d.job)loadWear(d.job.stock,r.jobWear);
    }
    if(isGatherer(d.id)){restoreGatherer(d,r);continue;}
    d.paused=r.paused===true;
    if(putParcel(d,r.parcel)&&Number.isFinite(r.travel))d.travel=clamp(r.travel,0,parcelSeconds);
    if(d.parcel)loadWear(d,r.parcelWear,true);
    if(r.fuelMode===true)setFuelPort(d,true);
  }
}
