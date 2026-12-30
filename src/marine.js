'use strict';
// The voxels are the boat. There is no copied hull or shadow cargo store.
// Every loaded world resumes at anchor, including after a save under way.
let sailing=null;
const floats=id=>[LOG,WOOD,RAFT,DARK,PARQUET,SAKURA].includes(id);
const boatPlans=[
  {name:'いかだ',speed:1.35,length:3,width:2,fit:[],hint:'水に接する木板・原木・竹の足場などを2個以上つなぐ',ready:()=>true}
];
function boatShape(spec){
  const deck=[];
  for(let x=0;x<spec.width;x++)for(let z=0;z<spec.length;z++){
    if(spec.width>2&&z===0&&x!==1)continue;
    deck.push([x,0,z,WOOD]);
  }
  for(const p of spec.fit){
    const old=deck.findIndex(q=>axes.every(i=>q[i]===p[i]));
    if(old>=0)deck.splice(old,1);
    deck.push(p);
  }
  const cost=new Map();
  for(const [,,,id] of deck)cost.set(id,1+(cost.get(id)||0));
  return {deck,cost};
}
function layBoat(spec,w){
  if(!w||!waterWell(w.x,w.top,w.z))return '近くの水面に照準を合わせてください';
  const {deck,cost}=boatShape(spec);
  for(const [id,n] of cost)if(!free&&inventory[id]<n)return materials[id][0]+'があと'+(n-inventory[id])+'個必要です';
  // Aim at the stern. All placements are preflighted before spending a plank.
  const [dx,dz]=[[0,-1],[1,0],[0,1],[-1,0]][(Math.round(player.yaw*2/Math.PI)%4+4)%4];
  const cells=deck.map(([x,y,z,id])=>{
    const right=x-Math.floor(spec.width/2),f=spec.length-z-1;
    return [w.x+dx*f-dz*right,w.top+1+y,w.z+dz*f+dx*right,id];
  });
  for(const [x,y,z] of cells){
    if(!inside(x,y,z)||get(x,y,z)!==AIR||overlaps(x,y,z)||carriesDetail([x,y,z])||
      (y===w.top+1&&(!waterWell(x,y-1,z)||!details.allows(gridKey(1,[x,y,z]),'water'))))
      return '前方に幅'+spec.width+'・長さ'+spec.length+'の空いた水面が必要です';
  }
  for(const [x,y,z,id] of cells){
    setBlock(x,y,z,id);if(!free)inventory[id]--;
    if(typeof invalidate==='function')invalidate(x,z);
  }
  return '';
}
function deckBounds(){
  const foot=shiftCell(cabinCell(),1,-1),set=new Set(),queue=[foot];
  if(player.fly||seated||Math.abs(player.y-foot[1]-1)>.025)return {error:player.fly?'飛行をやめて甲板に立ってください':'甲板に立つと出航できます'};
  if(vessel&&!vessel.flying&&!vessel.moored&&inVessel(foot))return {lo:vessel.lo.slice(),hi:vessel.hi.slice()};
  let lo=foot.slice(),hi=foot.slice();
  // Traverse only authored, face-connected blocks. A jetty on dry land
  // isn't part of the boat. The jack is an explicit override for tight berths.
  let floor=foot[1];
  while(floor>foot[1]-16&&floor>BOTTOM&&solid(get(foot[0],floor-1,foot[2])))floor--;
  if(!waterWell(foot[0],floor-1,foot[2]))return {error:'水に浮かべた甲板に立ってください'};
  for(const p of queue){
    if(!inside(...p)||p[1]<floor)continue;
    const key=index(...p);
    if(set.has(key)||!solid(get(...p))||changes.get(key)!==get(...p)||!waterWell(p[0],floor-1,p[2]))continue;
    set.add(key);
    for(const i of axes){
      lo[i]=Math.min(lo[i],p[i]);hi[i]=Math.max(hi[i],p[i]);
      if(hi[i]-lo[i]>=16)return {error:'各辺16マス以内。隣の建物はねじジャッキで範囲から除外できます'};
    }
    for(const off of facesAround)queue.push(off.map((n,i)=>n+p[i]));
  }
  return {lo,hi,set};
}
function floatTest(plan,axis=0,sign=0){
  let lift=0,minDepth=Infinity,weight=0,cargo=0,logs=0;
  for(const c of plan.cells.values()){
    cargo+=boxTotal(c.key)+freightMass(c.device);
    if(c.pos[1]!==plan.lo[1]){weight++;continue;}
    const p=shiftCell(c.pos,axis,sign);
    const below=shiftCell(p,1,-1);
    if(!waterWell(...below)||planet?.zone(p[0]))return {error:'岸か浅瀬です。水のある方向へ'};
    const k=gridKey(1,p);
    if((plan.panels.get(gridKey(1,c.pos))?.pass.water===false)||
       (!plan.panels.has(k)&&!details.allows(k,'water')))return {error:'船底に水を遮る面があります'};
    let depth=1;
    while(depth<16&&waterWell(p[0],p[1]-depth-1,p[2]))depth++;
    minDepth=Math.min(minDepth,depth);
    if(floats(c.id)){lift+=c.id===LOG?5:4;logs++;}
    else weight++;
  }
  weight+=Math.ceil((plan.panels.size+plan.edges.size+plan.points.size)/6);
  const cap=Math.max(0,(lift-weight)*8),load=weight+Math.ceil(cargo/8);
  const draft=load>lift*.70?2:1;
  const error=logs<2?'水に接する木材を2個以上つないでください':
    load>lift?'積み過ぎです。荷物を下ろすか船底に木材を追加してください':
    draft>minDepth?'満載時は水深2以上が必要です':'';
  return {error,cargo,cap,load,lift,draft,minDepth};
}
function surveyBoat(bounds=deckBounds()){
  if(bounds.error)return bounds;
  const plan=inspectHull(bounds.lo,bounds.hi);
  if(plan.error)return plan;
  if(bounds.set&&bounds.set.size!==plan.cells.size)return {error:'船内に別の構造物があります。甲板に接続するか範囲を指定してください'};
  if(vessel?.moored&&[...plan.cells.values()].some(c=>inVessel(c.pos)))return {error:'帰路を確保している船です'};
  const cells=[...plan.cells.values()],boxes=cells.filter(c=>isBox(c.id));
  const has=id=>cells.some(c=>c.id===id);
  return {...plan,...floatTest(plan),boxes,has};
}
function launchBoat(type){
  const b=surveyBoat(),spec=boatPlans[type];
  if(sailing||vessel?.flying||!spec||b.error)return b.error||'操縦を終了してください';
  if(!spec.ready(b))return spec.hint;
  const issue=spec.check?.(b);if(issue)return issue;
  sailing={rig:spec.rig?.(b),lo:b.lo,hi:b.hi,type,clock:0,pace:0,heading:[0,-1],steps:0,load:b.load,lift:b.lift};
  player.vy=0;player.grounded=true;
  return '';
}
function seaStep(axis,sign){
  const a=sailing;
  if(!a||![0,2].includes(axis)||![1,-1].includes(sign))return '進行方向を選んでください';
  const b=surveyBoat(a),spec=boatPlans[a.type];
  if(b.error)return b.error;
  if(!spec.ready(b))return spec.hint;
  const check=floatTest(b,axis,sign);
  if(check.error)return check.error;
  const drive=spec.drive?.(b,axis,sign)||{};
  if(drive.error)return drive.error;
  const error=shiftHull(a.lo,a.hi,axis,sign,true);
  if(error)return error;
  drive.pay?.();
  a.lo=shiftCell(a.lo,axis,sign);a.hi=shiftCell(a.hi,axis,sign);
  a.heading=axis===0?[sign,0]:[0,sign];a.steps++;
  a.load=b.load;a.lift=b.lift;a.pace=(drive.speed||spec.speed)/(1+.55*b.load/b.lift);
  return '';
}
function helmTick(dt,forward,right){
  const a=sailing;
  if(!a)return '';
  a.clock=Math.max(0,a.clock-dt);
  if(Math.hypot(forward,right)<.18||a.clock>0)return '';
  const x=Math.sin(player.yaw)*forward+Math.cos(player.yaw)*right;
  const z=-Math.cos(player.yaw)*forward+Math.sin(player.yaw)*right;
  const axis=Math.abs(x)>Math.abs(z)?0:2;
  const issue=seaStep(axis,Math.sign(axis===0?x:z));
  a.clock=issue?.5:1/a.pace;
  if(issue)a.pace=0;
  return issue;
}
// A hand net samples the actual water under the boat. Respect bin capacity
// and reserves, including during a single-batch ship-to-shore transfer.
function boatCatch(b){
  if(!b.boxes?.length)return '収納箱を甲板に置いてください';
  if(!inventory[NET]&&!free)return '漁網をかばんに入れてください';
  const [x,,z]=cabinCell(),w=wetColumn(x,b.lo[1]-1,z);
  if(!w||!waterLife(w).fish||!waterCount(w))return '魚群が戻るのを待ってください';
  const id=catchIds[waterLife(w).fish];
  const box=b.boxes.find(c=>stockRoom(chests.get(c.key),id)>0);
  if(!box||b.cargo>=b.cap)return '積載量か収納上限に達しました';
  if(!chests.has(box.key))chests.set(box.key,Array(materials.length).fill(0));
  const n=Math.min(3,waterCount(w),stockRoom(chests.get(box.key),id),b.cap-b.cargo);
  chests.get(box.key)[id]+=n;changeShoal(w,n);
  return materials[id][0]+' ×'+n+' を船倉へ';
}
function dockTrade(b,load){
  if(!b.boxes?.length)return '船上に収納箱が必要です';
  let total=0;
  for(const c of b.boxes)for(const face of horizontalPorts){
    const near=freightNext({x:c.pos[0],y:c.pos[1],z:c.pos[2]},face);
    if(!near||!isBox(near.id)||b.cells.has(near.key))continue;
    const [from,to]=load?[near.key,c.key]:[c.key,near.key];
    const src=chests.get(from);if(!src)continue;
    for(const id of itemIds){
      const n=Math.min(stockOut(src,id),stockRoom(chests.get(to),id),load?b.cap-b.cargo-total:Infinity);
      if(n<=0)continue;
      if(!chests.has(to))chests.set(to,Array(materials.length).fill(0));
      src[id]-=n;chests.get(to)[id]+=n;total+=n;
    }
  }
  return total?(load?'積み込み ':'荷下ろし ')+total+'個':'船上と岸の箱を横に隣接させ、在庫設定を確認してください';
}

// A pair of opposite stick blocks marks the rowlocks. Save their local
// coordinates only during steering, so docks and rebuilds are always rescanned.
const localBoatPoint=(b,p)=>p.map((n,i)=>n-b.lo[i]);
function rowlocks(b){
  for(const {id,pos:p} of b.cells.values())if(id===STICK){
    for(const axis of [0,2]){
      if(p[axis]!==b.lo[axis]||p[axis]===b.hi[axis])continue;
      const q=p.slice();q[axis]=b.hi[axis];
      if(b.cells.get(index(...q))?.id===STICK)return {axis,pins:[p,q].map(v=>localBoatPoint(b,v))};
    }
  }
}
boatPlans.push({
  name:'手漕ぎ舟',speed:2.4,width:3,length:4,
  fit:[[0,0,2,STICK],[2,0,2,STICK]],
  hint:'左右の外縁に木の棒を同じ高さで向かい合わせに置く',
  ready:b=>!!rowlocks(b),rig:rowlocks,
  status:a=>'漕ぎ '+a.steps+'回　荷重 '+a.load+'/'+a.lift
});
