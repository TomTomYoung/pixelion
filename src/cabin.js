'use strict';
// A registered volume moves with the assembly. A room can also be inspected
// without one. In that case stop at the scan limit rather than claim a seal.
let vessel=null,leakTrace=null,hullRevision=0,systemCache=null;
function resetVessel(){flightMotion=null;vessel=null;leakTrace=null;systemCache=null;}
function registerVessel(a,b){
  if(vessel?.flying)return '操縦中です';
  const hull=inspectHull(a,b);
  if(hull.error)return hull.error;
  vessel={lo:hull.lo,hi:hull.hi,isolated:false,oxygen:0,pump:true};
  return '';
}
function inVessel(p,v=vessel){
  return !!v&&axes.every(i=>p[i]>=v.lo[i]&&p[i]<=v.hi[i]);
}
function shiftRegistration(lo,hi,move){
  translateBerths(lo,hi,move);
  if(vessel&&inVessel(vessel.lo,{lo,hi})&&inVessel(vessel.hi,{lo,hi})){
    if(vessel.moored)endPilot();
    vessel.lo=move(vessel.lo);vessel.hi=move(vessel.hi);
  }
  leakTrace=null;
}
const tankSize=64;
const propellantRoom=d=>tankSize-(d.propellant||0);
function addPropellant(d,n){
  if(d?.id!==THRUSTER||!Number.isSafeInteger(n)||n<1)return 0;
  const amount=Math.min(n,propellantRoom(d));
  d.propellant=(d.propellant||0)+amount;
  return amount;
}
function transferPropellant(tanks,unload=false){
  let moved=0;
  for(const d of tanks){
    if(d.id!==THRUSTER||devices.get(d.key)!==d)continue;
    if(unload){
      moved+=d.propellant||0;inventory[PROPELLANT]+=d.propellant||0;d.propellant=0;
    }else{
      const n=addPropellant(d,inventory[PROPELLANT]);inventory[PROPELLANT]-=n;moved+=n;
    }
  }
  return moved;
}
function saveVessel(){
  const charges=[];
  for(const d of devices.values())if(d.id===SHIP_CELL&&d.charge>0)charges.push([d.key,d.charge]);
  const tanks=[];
  for(const d of devices.values())if(d.id===THRUSTER&&d.propellant)tanks.push([d.key,d.propellant]);
  return {bounds:vessel,charges,tanks};
}
// Replay in reverse to validate both ends and continuity of saved jumps.
function validRoute(route){
  if(!Array.isArray(route)||route.length>512)return false;
  let pos=vessel.lo;
  for(let i=route.length-1;i>=0;i--){
    const k=route[i];
    if(Number.isInteger(k)&&Math.abs(k)>=1&&Math.abs(k)<=3)pos=shiftCell(pos,Math.abs(k)-1,-Math.sign(k));
    else{
      if(!planet||![k?.jump,k?.land].every(p=>Array.isArray(p)&&p.length===3&&p.every(Number.isSafeInteger))||
        k.land.some((n,j)=>n!==pos[j])||planet.zone(pos[0])===planet.zone(k.jump[0]))return false;
      pos=k.jump;
    }
    if(!inside(...pos)||!inside(...pos.map((v,j)=>v+vessel.hi[j]-vessel.lo[j])))return false;
  }
  return true;
}
function loadVessel(data){
  if(Array.isArray(data?.charges))for(const pair of data.charges){
    if(!Array.isArray(pair))continue;
    const d=devices.get(pair[0]);
    if(d?.id===SHIP_CELL&&Number.isFinite(pair[1]))d.charge=clamp(pair[1],0,CELL_MAX);
  }
  if(Array.isArray(data?.tanks))for(const pair of data.tanks){
    if(!Array.isArray(pair))continue;
    const d=devices.get(pair[0]);
    if(d?.id===THRUSTER&&!d.propellant)addPropellant(d,pair[1]);
  }
  const v=data?.bounds;
  if(v&&[v.lo,v.hi].every(p=>Array.isArray(p)&&p.length===3&&p.every(Number.isInteger)&&inside(...p))
    &&axes.every(i=>v.lo[i]<=v.hi[i]&&v.hi[i]-v.lo[i]<16))vessel={lo:v.lo,hi:v.hi,isolated:v.isolated===true,
      oxygen:Number.isFinite(v.oxygen)?clamp(v.oxygen,0,100):0,pump:v.pump!==false,boost:v.boost!==false,reserveFuel:v.reserveFuel!==false};
  const flying=v?.flying===true&&v?.isolated&&inVessel(cabinCell());
  if(vessel&&(flying||v.moored===true)&&validRoute(v.route)){
    const returning=!!(flying&&v.returning&&v.route.length);
    Object.assign(vessel,{flying,moored:!flying,route:v.route,external:v.external!==false,returning,
      ascending:!!(flying&&!returning&&v.ascending&&!inSpace(cabinCell()[1]))});
    if(!flying&&Array.isArray(v.berth)&&v.berth.length===3&&v.berth.every(Number.isInteger)&&inVessel(v.berth))
      vessel.berth=v.berth;
    if(flying)player.fly=false;
  }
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
      if(cells.has(n)||!airSpace(blockAt(n)))continue;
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
  const charging=[];
  if(!vessel.isolated){
    updateGrid();
    for(const d of shipDevices(SHIP_CELL))if(poweredLoads.has(d.key)){
      d.charge=(d.charge||0)+30*dt;charging.push(d);
    }
  }
  lifeStep(dt);
  for(const d of charging)d.charge=Math.min(CELL_MAX,d.charge);
}

// Cache the room and wire topology, never the energy available on a wire.
function shipSystems(){
  const p=cabinCell();
  if(!inVessel(p))return {error:'船室に乗り込んでください'};
  const stamp=[hullRevision,details.rev,...p].join(',');
  if(systemCache?.v===vessel&&systemCache.stamp===stamp)return systemCache;
  const room=checkCabin(p,vessel),plan=inspectHull(vessel.lo,vessel.hi);
  const state=systemCache={v:vessel,stamp,room,plan,nets:[],error:plan.error||(!room.sealed?'気密を確認してください':'')};
  if(state.error)return state;
  if(!room.cells.has(index(...shiftCell(p,1)))){state.error='頭上と足元を同じ船室にしてください';return state;}
  state.nets=shipCircuit(plan);
  return state;
}
function ventsInto(d,room){
  const p=[d.x,d.y,d.z];
  for(const i of axes)for(const sign of [-1,1]){
    const q=shiftCell(p,i,sign);
    if(inVessel(q)&&room.cells.has(index(...q))&&details.allows(gridSide(p,i,sign>0),'air'))return true;
  }
  return false;
}
// Reuse the hull scan for the life-support and monitor circuits. Charge
// and air levels remain live while the layout is unchanged.
function cabinEquipment(s){
  if(s.equipment)return s.equipment;
  const gear={units:[],helms:[],cells:[]};
  if(s.plan?.cells)for(const {device:d} of s.plan.cells.values()){
    if(d?.id===AIR_UNIT)gear.units.push(d);
    if(d?.id===HELM)gear.helms.push(d);
    if(d?.id===SHIP_CELL)gear.cells.push(d);
  }
  return s.equipment=gear;
}
// A device may be on the ship without venting into the occupied room.
function cabinVents(s){
  return s.vents??=cabinEquipment(s).units.filter(d=>ventsInto(d,s.room));
}
function airSupply(s=shipSystems()){
  if(s.error)return {error:s.error};
  if(!vessel.pump)return {error:'循環停止中'};
  const pumps=cabinVents(s);
  if(!pumps.length)return {error:'室内に面した循環器が必要です'};
  const nets=s.nets.filter(r=>r.parts.some(d=>pumps.includes(d)));
  if(!nets.length)return {error:'循環器と船内電源の配線を確認してください'};
  const net=nets.find(r=>storedEnergy(r.cells)>0);
  return net||{error:'船内電源の残量がありません'};
}
function loseCabinAir(room){
  const remaining=vessel.oxygen;
  vessel.oxygen=0;
  if(remaining>0&&room?.opening)playAirLeak(room.opening,remaining);
}
function lifeStep(dt){
  if(!inVessel(cabinCell()))return;
  const s=shipSystems();
  if(!s.room.sealed){loseCabinAir(s.room);return;}
  const supply=airSupply(s);
  // While occupied the recycler draws one unit per second, even when full.
  const powered=supply.cells?Math.min(dt,storedEnergy(supply.cells)):0;
  if(powered)drawEnergy(supply.cells,powered);
  vessel.oxygen=Math.max(0,Math.min(100,vessel.oxygen+powered*20)-2*(dt-powered));
}
