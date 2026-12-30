'use strict';
// Belts fill whole voxels. The two tangent strips are rendering geometry,
// independent of the grid edges used by trim and wiring.
const springLimit=12;
const sheaveRadius=d=>d.large?.4:.2;
const ramBlocks=[WOOD,LOG,BRICK,ROCK,IRON,COPPER,MARBLE,WHITE,TILE,ROAD,CLAY];
const blockedJoint=(d,axis,dir)=>details.panels.has(gridSide(pointOf(d),axis,dir>0));
function resolveMotion(){
  const spans=[],used=new Map();
  for(const d of devices.values()){
    if(d.id===PULLEY||d.id===DRIVE_BELT){d.span=null;d.crossing=false;}
    if(d.id===CRANK)d.rods=[];
  }
  for(const a of devices.values()){
    if(a.id===PISTON)linkPiston(a);
    if(a.id!==PULLEY)continue;
    // Scan in positive directions only, so a run is found once. Reserve
    // all cells before accepting any link (no map-order-dependent junctions).
    for(const axis of axes)if(axis!==a.axis){
      const belt=[];
      let prev=a;
      while(belt.length<=8){
        if(blockedJoint(prev,axis,1))break;
        const b=neighbour(prev,axis,1);
        if(b?.id===DRIVE_BELT){belt.push(b);prev=b;continue;}
        if(belt.length&&b?.id===PULLEY&&b.axis===a.axis){
          const parts=[a,...belt,b];
          spans.push({a,b,axis,parts});
          for(const p of parts)used.set(p,(used.get(p)||0)+1);
        }
        break;
      }
    }
  }
  for(const span of spans){
    const conflict=span.parts.some(d=>used.get(d)>1);
    for(const d of span.parts)if(conflict)d.crossing=true;else d.span=span;
  }
}
function stepSpring(d,dt){
  if(!d.rpm)return false;
  if(!d.release){
    // A spring may never use another spring's output to recharge.
    if(d.canWind)d.charge=Math.min(springLimit,(d.charge||0)+Math.abs(d.rpm)*dt/60);
    return false;
  }
  d.charge=Math.max(0,d.charge-dt/2);
  if(d.charge>1e-9)return false;
  d.charge=0;d.release=false;return true;
}
// XY in the local plane of the shaft, matching rotaryArt.
function inShaftPlane(axis,v){
  return axis===0?[-v[2],v[1]]:axis===1?[v[0],-v[2]]:[v[0],v[1]];
}
function linkPiston(p){
  const candidates=[];
  for(const axis of axes)for(const sign of [-1,1]){
    const c=neighbour(p,axis,-sign);
    if(c?.id!==CRANK||c.axis===axis||blockedJoint(p,axis,-sign))continue;
    const [x,y]=inShaftPlane(c.axis,shiftCell([0,0,0],axis,sign));
    candidates.push({c,p,axis,sign,phase:Math.atan2(y,x)});
  }
  p.rod=candidates.length===1?candidates[0]:null;
  p.linkError=candidates.length>1?'クランクが複数あります':p.rod?'':'軸の横に設置';
  if(!p.rod){p.obstacle='';return;}
  const {c,axis,sign}=p.rod;
  c.rods.push(p.rod);
  if(p.load&&(p.load.axis!==axis||p.load.sign!==sign||
    get(...shiftCell(pointOf(p),axis,sign*2))!==p.load.id))p.load=null;
}
const throwRadius=.245,rodLength=1;
function rodReach(theta){
  return throwRadius*Math.cos(theta)+Math.sqrt(rodLength**2-(throwRadius*Math.sin(theta))**2);
}
function restorePiston(p,v){
  if(v&&axes.includes(v.axis)&&[1,-1].includes(v.sign)&&ramBlocks.includes(v.id)){
    const pos=shiftCell(pointOf(p),v.axis,2*v.sign);
    if(inside(...pos)&&changes.get(index(...pos))===v.id)p.load={id:v.id,sign:v.sign,axis:v.axis};
  }
}
function pistonStroke({p,c,axis,sign},out){
  const near=shiftCell(pointOf(p),axis,sign),far=shiftCell(near,axis,sign);
  const [from,to]=out?[near,far]:[far,near];
  if(!inside(...from)||!inside(...to)||Math.min(from[1],to[1])<=BOTTOM)return '行程が範囲外です';
  if(p.load&&get(...far)!==p.load.id)p.load=null;
  if(Boolean(p.load)===out)return p.obstacle||'';
  const id=get(...from),k=index(...from);
  if(id===AIR)return '';
  if(!ramBlocks.includes(id)||changes.get(k)!==id)return '自分で置いた木板などが必要';
  if(vessel?.flying)return '操縦中は移動不可';
  if(blockedJoint(p,axis,sign)||details.panels.has(gridSide(near,axis,sign>0))||
    carriesDetail(from)||burning.has(k))return '面・部品・火を確認';
  if(get(...to)!==AIR||crops.has(index(...shiftCell(to,1,-1))))return '移動先が塞がっています';
  const above=shiftCell(from,1);
  for(const pos of [to,above]){
    if(overlaps(...pos)||occupiedByStock(pos)||takenNode(pos)||
      occupiedByStock(shiftCell(pos,1,-1)))return '人や生き物を離してください';
  }
  setBlock(...from,AIR);setBlock(...to,id);
  p.load=out?{id,axis,sign}:null;
  if(typeof movingTimber!=='undefined')movingTimber.set(index(...to),
    {p,id,from,to,axis,start:elapsed,duration:Math.min(.23,21/Math.abs(c.rpm))});
  if(typeof invalidate==='function'){invalidate(from[0],from[2]);invalidate(to[0],to[2]);}
  return '';
}
function advancePistons(c,dt){
  // Cross the midpoint of the slider travel once per half-turn. Count
  // crossings rather than comparing frame positions, including in reverse.
  const delta=c.rpm*Math.PI*dt/30;
  for(const rod of c.rods){
    const start=c.angle-rod.phase;
    const half=t=>Math.floor((t+Math.PI/2)/Math.PI+1e-10);
    let n=half(start),end=half(start+delta);
    while(n!==end){
      n+=Math.sign(delta);
      rod.p.obstacle=pistonStroke(rod,n%2===0);
    }
  }
}
function motionState(d){
  if(d.id===PULLEY||d.id===DRIVE_BELT){
    const size=d.id===PULLEY?(d.large?'大径 ・ ':'小径 ・ '):'';
    if(!d.span)return size+(d.crossing?'ベルトが重複':'ベルト未接続');
    const {a,b,parts}=d.span;
    const r=d===b?sheaveRadius(b)/sheaveRadius(a):sheaveRadius(a)/sheaveRadius(b);
    return size+'ベルト'+(parts.length-2)+'本 ・ '+(d.id===DRIVE_BELT?
      a.jam?'競合':a.rpm?'伝動中':'停止中':'相手は'+(r===1?'等速':r===2?'倍速':'半速'));
  }
  if(d.id===CRANK)return 'ピストン '+(d.rods?.length||0)+'台';
  if(d.id===PISTON)return d.linkError||d.obstacle||(d.load?'押し出し中':d.rod?.c.rpm?'往復中':'停止中');
  if(d.id===CLUTCH)return d.disengaged?'切断':'接続中';
  if(d.id===MAINSPRING)return (d.release?'放出中':d.charge>=springLimit?'満巻':d.canWind&&d.rpm?'巻き上げ中':'保持')+
    ' '+(d.charge||0).toFixed(1)+' / '+springLimit+'回転';
  return '';
}
