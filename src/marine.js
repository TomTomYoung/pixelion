'use strict';
// The voxels are the boat. There is no copied hull or shadow cargo store.
// Every loaded world resumes at anchor, including after a save under way.
let sailing=null;
const berths=[];
const boatMoving=a=>a?.clock>0&&a.pace>0;
function boatEngine(a){
  if(a.type===3)return mountedAt(a,a.rig.engine);
  if(a.type===4){
    const {axis,sign,shaft}=a.rig;
    return mountedAt(a,shiftCell(shaft,axis,-sign));
  }
}
// The stroke, paddle wheels and screw follow distance through completed
// grid steps, including the remaining fraction of the current animation.
const turnsPerBlock=a=>(a.type===3?4.6:11)/(TAU*boatPlans[a.type].speed);
function boatTurns(a){
  const step=a.steps-(boatMoving(a)?a.clock*a.pace:0);
  return step*turnsPerBlock(a);
}
function oarPose(a,moving){
  const phase=moving?1-a.clock*a.pace:0;
  const dip=moving?.54+.34*Math.sin(TAU*phase):.25,sweep=.52*Math.cos(TAU*phase);
  return {phase,dip,sweep,pivots:a.rig.pins.map(p=>p.map((n,i)=>n+a.lo[i]+(i===1?1.08:.5)))};
}
function rememberRig(a){
  // Only remember how to draw the fittings. The world blocks, their
  // inventories, and their connections remain the sole authoritative state.
  for(let j=berths.length-1;j>=0;j--){
    const b=berths[j];
    if(axes.every(i=>a.lo[i]<=b.hi[i]&&a.hi[i]>=b.lo[i]))berths.splice(j,1);
  }
  if(a.rig)berths.push(a);
}
function saveBerths(){
  return berths.map(({lo,hi,type})=>[lo,hi,type]);
}
function loadBerths(list){
  berths.length=0;
  if(!Array.isArray(list))return;
  for(const entry of list){
    if(!Array.isArray(entry))continue;
    const [lo,hi,type]=entry,spec=Number.isInteger(type)&&boatPlans[type];
    if(!spec?.rig)continue;
    const plan=inspectHull(lo,hi);
    if(plan.error)continue;
    const rig=spec.rig(plan);if(rig)rememberRig({lo:plan.lo,hi:plan.hi,rig,type});
  }
}
function translateBerths(lo,hi,move){
  for(const a of berths)if(a!==sailing&&inVessel(a.lo,{lo,hi})&&inVessel(a.hi,{lo,hi})){
    a.lo=move(a.lo);a.hi=move(a.hi);
  }
}
const floats=id=>isTrunk(id)||isPlank(id)||[RAFT,DARK,PARQUET,SAKURA].includes(id);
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
    if(id===AXLE)devices.get(index(x,y,z)).axis=dx?0:2;
    if(typeof invalidate==='function')invalidate(x,z);
  }
  if(spec.rig){
    const plan=inspectHull(axes.map(i=>Math.min(...cells.map(c=>c[i]))),axes.map(i=>Math.max(...cells.map(c=>c[i]))));
    if(!plan.error)rememberRig({lo:plan.lo,hi:plan.hi,type:boatPlans.indexOf(spec),rig:spec.rig(plan)});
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
    const timber=woodType(c.id);
    if(c.pos[1]!==plan.lo[1]){weight+=timber?Math.max(1,Math.round(2*timber.sg)):1;continue;}
    const p=shiftCell(c.pos,axis,sign);
    const below=shiftCell(p,1,-1);
    if(!waterWell(...below)||planet?.zone(p[0]))return {error:'岸か浅瀬です。水のある方向へ'};
    const k=gridKey(1,p);
    if((plan.panels.get(gridKey(1,c.pos))?.pass.water===false)||
       (!plan.panels.has(k)&&!details.allows(k,'water')))return {error:'船底に水を遮る面があります'};
    let depth=1;
    while(depth<16&&waterWell(p[0],p[1]-depth-1,p[2]))depth++;
    minDepth=Math.min(minDepth,depth);
    if(floats(c.id)){lift+=timber?Math.round(10*(1-timber.sg)):c.id===LOG?5:4;logs++;}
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
  rememberRig(sailing);
  player.vy=0;player.grounded=true;
  return '';
}
function seaStep(axis,sign,course){
  const a=sailing;
  if(!a||![0,2].includes(axis)||![1,-1].includes(sign))return '進行方向を選んでください';
  const b=surveyBoat(a),spec=boatPlans[a.type];
  if(b.error)return b.error;
  if(!spec.ready(b))return spec.hint;
  const check=floatTest(b,axis,sign);
  if(check.error)return check.error;
  const drive=spec.drive?.(b,axis,sign,course)||{};
  if(drive.error)return drive.error;
  const error=shiftHull(a.lo,a.hi,axis,sign,true);
  if(error)return error;
  drive.pay?.();
  a.lo=shiftCell(a.lo,axis,sign);a.hi=shiftCell(a.hi,axis,sign);
  a.heading=course||(axis===0?[sign,0]:[0,sign]);a.steps++;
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
  const diagonal=boatPlans[a.type].tack&&Math.min(Math.abs(x),Math.abs(z))>.415*Math.max(Math.abs(x),Math.abs(z));
  const axis=diagonal?(a.steps%2?2:0):Math.abs(x)>Math.abs(z)?0:2;
  // A diagonal leg always checks both grid axes, one step at a time.
  const course=diagonal?[Math.sign(x)*Math.SQRT1_2,Math.sign(z)*Math.SQRT1_2]:null;
  const issue=seaStep(axis,Math.sign(axis===0?x:z),course);
  a.clock=issue ? .5 : 1/a.pace;
  if(issue)a.pace=0;
  return issue;
}
// A hand net samples the actual water under the boat. Respect bin capacity
// and reserves, including during a single-batch ship-to-shore transfer.
function boatNet(){
  const held=heldTool();
  if(isFishNet(held))return held;
  // Keep the original backpack shortcut. Prefer the largest net on board.
  return catchSets.fishNet.ids.findLast(id=>free||inventory[id]>0);
}
function boatCatch(b){
  if(!b.boxes?.length)return '収納箱を甲板に置いてください';
  const net=boatNet();
  if(!net)return '漁網をかばんに入れてください';
  const [x,,z]=cabinCell(),w=wetColumn(x,b.lo[1]-1,z);
  if(!w||!waterLife(w).fish||!waterCount(w))return '魚群が戻るのを待ってください';
  const id=catchIds[waterLife(w).fish];
  const box=b.boxes.find(c=>stockRoom(chests.get(c.key),id)>0);
  if(!box||b.cargo>=b.cap)return '積載量か収納上限に達しました';
  if(!chests.has(box.key))chests.set(box.key,Array(materials.length).fill(0));
  const n=Math.min(catchTools[net].limit,waterCount(w),stockRoom(chests.get(box.key),id),b.cap-b.cargo);
  chests.get(box.key)[id]+=n;changeShoal(w,n);
  return useReport(net,materials[id][0]+' ×'+n+' を船倉へ');
}
function landCatch(b){
  let total=0;
  for(const {device:d} of b.cells.values()){
    if(!fishWorks(d?.id)||!d.binCount)continue;
    const id=d.binId;
    for(const box of b.boxes){
      const n=Math.min(d.binCount,stockRoom(chests.get(box.key),id));
      if(!n)continue;
      if(!chests.has(box.key))chests.set(box.key,Array(materials.length).fill(0));
      chests.get(box.key)[id]+=n;total+=n;d.binCount-=n;
      if(!d.binCount){d.binId=0;break;}
    }
  }
  return total?'網・養殖設備から船倉へ '+total+'個':'収穫待ち、または収納上限です';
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
      moveWear(src,chests.get(to),id,n);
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

// A mast is made of authored blocks. The cloth must sit on the actual logs.
function boatMast(b){
  for(const c of b.cells.values())if([LINEN,CLOTH].includes(c.id)){
    const [x,y,z]=c.pos;
    if([1,2].every(k=>isTrunk(b.cells.get(index(x,y-k,z))?.id)))
      return localBoatPoint(b,c.pos);
  }
}
function sailDrive(weather,dx,dz){
  const angle=weather.wind*Math.PI/4;
  const dot=dz*Math.cos(angle)-dx*Math.sin(angle);
  if(dot<-.88)return {error:'向かい風です。斜めに切り返して風上へ'};
  const storm=weather.kind==='storm',area=storm?.45:1;
  const speed=(.8+.72*Math.min(7,weather.speed))*(.72+.28*dot)*area;
  return {speed};
}
const sailingWeather=()=>climateAt(player.x,player.y,player.z);
function sailReport(){
  const s=sailingWeather();
  return ['北','北東','東','南東','南','南西','西','北西'][s.wind]+'風 '+s.speed+' m/s'+(s.kind==='storm'?' ・ 縮帆':'');
}
boatPlans.push({
  name:'帆船',width:3,length:5,tack:true,
  fit:[[1,1,2,LOG],[1,2,2,LOG],[1,3,2,LINEN]],
  hint:'原木2段の上に麻布か綿布を置いて帆柱を作る',
  ready:b=>!!boatMast(b),rig:boatMast,
  note:()=>sailReport()+'。向かい風は斜めに進み、左右に切り返します。',
  status:sailReport,
  drive:(b,axis,sign,course)=>sailDrive(sailingWeather(),...(course||(axis===0?[sign,0]:[0,sign])))
});

// Use the actual hearth, including its ordinary burn clock and fuel ports.
function paddleRig(b){
  for(const c of b.cells.values())if(c.id===STEAM){
    const [x,y,z]=c.pos;
    if(b.cells.get(index(x,y+1,z))?.id!==CHIMNEY)continue;
    for(const axis of [0,2])if([-1,1].every(sign=>{
      const pos=shiftCell(c.pos,axis,sign);
      return b.cells.get(index(...pos))?.id===WHEEL&&!blockedJoint(c.device,axis,sign);
    }))return {axis,engine:localBoatPoint(b,c.pos)};
  }
}
const mountedAt=(a,offset)=>devices.get(index(...offset.map((n,i)=>a.lo[i]+n)));
function paddleEngine(b){
  const rig=paddleRig(b);return rig&&mountedAt(b,rig.engine);
}
function steamCheck(b){
  const d=paddleEngine(b);
  if(!d||!fires.has(d.key))return '蒸気機関に点火してください';
  return fuelSeconds.get(d.key)>=.5?'':'燃料を追加してください';
}
function stokeBoat(b){
  const d=paddleEngine(b);
  if(fires.has(d.key)){fireState(d,false);solveDrive();return '消火しました';}
  if(!free&&!inventory[IGNITER])return '火打ち具を用意してください';
  if(!fireState(d,true))return '薪、木炭、精製油のいずれかを用意してください';
  solveDrive();return heatLabel(d);
}
boatPlans.push({
  name:'蒸気船',width:3,length:5,speed:3.8,
  fit:[[1,1,2,STEAM],[0,1,2,WHEEL],[2,1,2,WHEEL],[1,2,2,CHIMNEY]],
  hint:'蒸気機関の両側に車輪、真上に煙突を置く。燃料と火打ち具が必要',
  ready:b=>!!paddleRig(b),rig:paddleRig,check:steamCheck,
  note:b=>'蒸気機関　'+heatLabel(paddleEngine(b))+'。燃焼時間に加え1マスで0.5秒分を消費。',
  status:a=>{const d=mountedAt(a,a.rig.engine);return d?heatLabel(d):'機関を確認';},
  drive(b){
    const error=steamCheck(b);if(error)return {error};
    const engine=paddleEngine(b);
    // shiftHull updates the device in place. Charge the translated key only.
    return {pay(){
      const left=fuelSeconds.get(engine.key)-.5;
      if(left>0)fuelSeconds.set(engine.key,left);
      else{fuelSeconds.delete(engine.key);fireState(engine,false);solveDrive();}
    }};
  }
});

// A motor drives a horizontal shaft at the rim. The cell is plugged
// directly into the adjacent motor. An optional piston is its oil generator.
function screwRig(b){
  for(const {id,device:d,pos:p} of b.cells.values())if(id===MOTOR){
    for(const axis of [0,2])for(const sign of [-1,1]){
      const q=shiftCell(p,axis,sign),shaft=b.cells.get(index(...q))?.device;
      if(shaft?.id!==AXLE||shaft.axis!==axis||shaft.disengaged||q[axis]!==b[sign>0?'hi':'lo'][axis]||
        q[1]!==b.lo[1]||blockedJoint(d,axis,sign))continue;
      for(const off of facesAround){
        const f=off.findIndex(Boolean),r=shiftCell(p,f,off[f]);
        const cell=b.cells.get(index(...r))?.device;
        if(cell?.id!==SHIP_CELL||blockedJoint(d,f,off[f]))continue;
        const generator=b.cells.get(index(...shiftCell(r,1)))?.id===PISTON&&!blockedJoint(cell,1,1);
        return {cell:localBoatPoint(b,r),shaft:localBoatPoint(b,q),axis,sign,generator};
      }
    }
  }
}
function chargeHarbor(dt){
  // Registered ships are already handled by tickVessel. Loose watercraft
  // can charge their own packs at a wired berth without a space registration.
  for(const key of poweredLoads){
    const d=devices.get(key);
    if(d?.id!==SHIP_CELL||inVessel(pointOf(d))||get(d.x,d.y-1,d.z)!==WATER)continue;
    d.charge=Math.min(CELL_MAX,(d.charge||0)+30*dt);
  }
}
function motorSupply(b){
  const rig=screwRig(b),cell=mountedAt(b,rig.cell);
  const cost=2+Math.floor(b.cargo/64);
  const energy=cell.charge||0;
  const needed=Math.max(0,Math.ceil((cost-energy)/120));
  const supplies=[];
  let remaining=needed;
  if(rig.generator)for(const c of b.boxes){
    if(!remaining)break;
    const box=chests.get(c.key),n=Math.min(remaining,stockOut(box,REFINED));
    if(n){supplies.push([box,n]);remaining-=n;}
  }
  return {cell,supplies,cost,energy,error:!remaining?'':'電力不足です。銅線で充電するか、船内電源の上にピストンを載せて船の箱に精製油を入れてください'};
}
function loadMarineOil(b){
  if(!inventory[REFINED]&&!free)return '精製油を用意してください';
  const box=b.boxes.find(c=>stockRoom(chests.get(c.key),REFINED)>0);
  if(!box||b.cargo>=b.cap)return '船上に空きのある収納箱が必要です';
  if(!chests.has(box.key))chests.set(box.key,Array(materials.length).fill(0));
  chests.get(box.key)[REFINED]++;if(!free)inventory[REFINED]--;
  return '船倉に精製油を1個積み込みました';
}
boatPlans.push({
  name:'動力船',width:3,length:6,speed:5.4,
  fit:[[0,0,5,AXLE],[0,0,4,MOTOR],[0,0,3,SHIP_CELL],[0,1,3,PISTON],[2,1,3,CHEST]],
  hint:'船底の端に外向きの回転軸。電動機と船内電源を順に隣接させる。発電用ピストンは電源の上',
  ready:b=>!!screwRig(b),rig:screwRig,
  check:b=>motorSupply(b).error,
  note(b){
    const {energy,cost}=motorSupply(b);
    const n=b.boxes.reduce((n,c)=>n+stockOut(chests.get(c.key),REFINED),0);
    return '電力 '+Math.floor(energy)+' / '+CELL_MAX+'　1マス '+cost+'　精製油 '+n+'個'+(screwRig(b).generator?' ・ 不足時に自動発電':' ・ 発電用ピストンなし');
  },
  status:a=>'電力 '+Math.floor(mountedAt(a,a.rig.cell)?.charge||0)+' / '+CELL_MAX,
  drive(b){
    const {cell,energy,cost,supplies,error}=motorSupply(b);
    if(error)return {error};
    return {pay(){
      // The stock array and battery travel with their blocks. No energy
      // is withdrawn before a successful move, even on the first step.
      let charge=energy;
      for(const [box,n] of supplies){box[REFINED]-=n;charge+=120*n;}
      cell.charge=charge-cost;
    }};
  }
});
