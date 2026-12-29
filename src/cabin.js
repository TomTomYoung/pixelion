'use strict';
// A registered volume moves with the assembly. A room can also be inspected
// without one. In that case stop at the scan limit rather than claim a seal.
let vessel=null,leakTrace=null;
function resetVessel(){vessel=null;leakTrace=null;}
function registerVessel(a,b){
  const hull=inspectHull(a,b);
  if(hull.error)return hull.error;
  vessel={lo:hull.lo,hi:hull.hi};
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
function saveVessel(){return {bounds:vessel};}
function loadVessel(data){
  const v=data?.bounds;
  if(v&&[v.lo,v.hi].every(p=>Array.isArray(p)&&p.length===3&&p.every(Number.isInteger)&&inside(...p))
    &&axes.every(i=>v.lo[i]<=v.hi[i]&&v.hi[i]-v.lo[i]<16))vessel={lo:v.lo,hi:v.hi};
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
