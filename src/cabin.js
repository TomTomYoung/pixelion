'use strict';
// A registered volume moves with the assembly. A room can also be inspected
// without one. In that case stop at the scan limit rather than claim a seal.
let vessel=null,leakTrace=null;
function resetVessel(){vessel=null;leakTrace=null;}
function registerVessel(a,b){
  const hull=inspectHull(a,b);
  if(hull.error)return hull.error;
  vessel={lo:hull.lo,hi:hull.hi,isolated:false};
  return '';
}
function inVessel(p,v=vessel){
  return !!v&&axes.every(i=>p[i]>=v.lo[i]&&p[i]<=v.hi[i]);
}
function shiftRegistration(lo,hi,move){
  if(vessel&&inVessel(vessel.lo,{lo,hi})&&inVessel(vessel.hi,{lo,hi})){
    vessel.lo=move(vessel.lo);vessel.hi=move(vessel.hi);
  }
  leakTrace=null;
}
function saveVessel(){
  const charges=[];
  for(const d of devices.values())if(d.id===SHIP_CELL&&d.charge>0)charges.push([d.key,d.charge]);
  return {bounds:vessel,charges};
}
function loadVessel(data){
  if(Array.isArray(data?.charges))for(const pair of data.charges){
    if(!Array.isArray(pair))continue;
    const d=devices.get(pair[0]);
    if(d?.id===SHIP_CELL&&Number.isFinite(pair[1]))d.charge=clamp(pair[1],0,CELL_MAX);
  }
  const v=data?.bounds;
  if(v&&[v.lo,v.hi].every(p=>Array.isArray(p)&&p.length===3&&p.every(Number.isInteger)&&inside(...p))
    &&axes.every(i=>v.lo[i]<=v.hi[i]&&v.hi[i]-v.lo[i]<16))vessel={lo:v.lo,hi:v.hi,isolated:v.isolated===true};
}
function cabinCell(){return [Math.floor(player.x),Math.floor(player.y+.1),Math.floor(player.z)];}
function airSpace(id){
  return !solid(id)||[LATTICE,LEAF,BLOOM,GOLD,AXLE,WHEEL,PINION,BULL_GEAR].includes(id);
}
function checkCabin(origin=cabinCell(),bounds=inVessel(origin)?vessel:null){
  const cells=new Set(),queue=[],path=[];
  function result(reason,node,via){
    while(node){if(node.via)path.push(node.via);node=node.prev;}
    path.reverse();if(via)path.push(via);
    const opening=path.find(k=>details.panels.has(k))||(bounds?path.at(-1):path[0]);
    return {sealed:false,reason,cells,path,opening};
  }
  if(!inside(...origin)||solid(get(...origin)))return result('船室の中に立ってください');
  cells.add(index(...origin));queue.push({p:origin});
  for(let i=0;i<queue.length;i++){
    const node=queue[i],p=node.p;
    if(get(...p)===WATER)return result('浸水',node);
    for(const axis of axes)for(const sign of [-1,1]){
      const key=gridSide(p,axis,sign>0);
      if(!details.allows(key,'air'))continue;
      const q=shiftCell(p,axis,sign);
      if(!inside(...q)||bounds&&!inVessel(q,bounds))return result('外に通じる開口部',node,key);
      const n=index(...q);
      if(cells.has(n)||!airSpace(blocks[n]))continue;
      if(!bounds&&(Math.abs(q[axis]-origin[axis])>16||cells.size>=4096))
        return result('外気または検査範囲外',node,key);
      cells.add(n);queue.push({p:q,prev:node,via:key});
    }
  }
  return {sealed:true,cells,path};
}

// The charger is a load on the world grid. Only copper carried in the hull
// can join its output to equipment. A wire returning via land cannot count.
const CELL_MAX=600;
function shipDevices(id){
  return [...devices.values()].filter(d=>d.id===id&&inVessel([d.x,d.y,d.z]));
}
const storedEnergy=cells=>cells.reduce((n,d)=>n+(d.charge||0),0);
function drawEnergy(cells,amount){
  if(!Number.isFinite(amount)||amount<0||storedEnergy(cells)+1e-8<amount)return false;
  for(const d of cells){
    const n=Math.min(d.charge||0,amount);
    d.charge=(d.charge||0)-n;amount-=n;if(amount<=0)break;
  }
  return true;
}
function shipCircuit(plan=inspectHull(vessel.lo,vessel.hi)){
  if(plan.error)return [];
  const gear=[...plan.cells.values()].filter(c=>isShipDevice(c.id)).map(c=>c.device);
  return copperRuns(plan.edges,plan.points).filter(r=>r.pins.length>=2).map(r=>{
    const parts=gear.filter(d=>(d.ports??=boxSlots([d.x,d.y,d.z]).points).some(p=>r.pins.includes(p)));
    return {...r,parts,cells:parts.filter(d=>d.id===SHIP_CELL)};
  }).filter(r=>r.cells.length);
}
function tickVessel(dt){
  if(!vessel)return;
  if(!vessel.isolated){
    updateGrid();
    for(const d of shipDevices(SHIP_CELL))if(poweredLoads.has(d.key))
      d.charge=Math.min(CELL_MAX,(d.charge||0)+30*dt);
  }
}
