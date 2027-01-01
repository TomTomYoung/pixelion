'use strict';
// A blueprint contains dimensions and materials only. Resolve terrain, shared
// slots, actor bounds and costs afresh for every placement, including redo.
const buildMaterials=[WOOD,BRICK,WHITE,TILE,PANE,LOG,ROCK,DARK,CYAN,PARQUET,MARBLE,SAKURA,STAINED,ROAD,
  CLAY,CELADON,LATTICE,STARRY,MOSS_ROAD,IRON,COPPER,MOSS,GRASS,SOIL,SAND,...treeIds,...boardIds,...rockIds,...village.groups[3][1],village.awning,village.banner];
const buildFaces=[FENCE,BOARD,WINDOW,BARS,OAK_WINDOW,STEEL_WINDOW];
const buildShapes={
  house:['小屋',5,4,3], floor:['床',5,4,1], wall:['壁',5,1,3],
  post:['柱',1,1,4],frame:['骨組み',5,4,4],stairs:['階段',2,5,1],
  roof:['切妻屋根',5,4,1],bridge:['橋',3,6,1],panel:['柵・窓',5,1,1],
  furniture:['家具',1,1,1],rig:['動力実演機',4,3,4],
  door:['開き戸',1,1,2],lift:['跳ね橋',2,3,1],sluice:['水門',2,1,2]
};
const buildThemes=[
  ['赤瓦',BRICK,WOOD,WHITE,PANE,TILE],['桜の家',PARQUET,SAKURA,WHITE,LATTICE,DARK],
  ['山小屋',ROCK,LOG,WOOD,PANE,CYAN],['白亜の家',MARBLE,BRICK,WHITE,STAINED,CELADON],
  ['木組みの農家',WOOD,village.beam,village.plaster,LATTICE,village.shingle],
  ['石造りの商館',village.path,village.beam,village.masonry,village.arch,village.slate]
];
const buildDirections=[[0,-1],[1,0],[0,1],[-1,0]];
function buildLimits(kind){
  if(kind==='rig')return [[4,4],[3,3],[4,4]];
  if(kind==='furniture')return [[1,1],[1,1],[1,1]];
  if(kind==='door')return [[1,1],[1,1],[1,4]];
  if(kind==='lift')return [[1,6],[1,6],[1,1]];
  if(kind==='sluice')return [[1,6],[1,1],[1,5]];
  if(kind==='house')return [[5,13],[4,12],[3,8]];
  if(kind==='frame')return [[3,16],[3,16],[2,16]];
  if(kind==='roof')return [[3,16],[1,16],[1,1]];
  const [one,len]=[[1,1],[1,16]];
  return [kind==='post'?one:len,['wall','post','panel'].includes(kind)?one:len,
    ['wall','post','panel'].includes(kind)?len:one];
}
function blueprint(data={}){
  const kind=Object.hasOwn(buildShapes,data?.kind)?data.kind:'house';
  const defaults=buildShapes[kind],limits=buildLimits(kind);
  const dim=(v,i)=>clamp(Number.isInteger(v)?v:defaults[i+1],...limits[i]);
  const factory=kind==='rig'&&data?.factory===true;
  return {kind,factory,w:factory?6:dim(data?.w,0),d:factory?2:dim(data?.d,1),h:factory?2:dim(data?.h,2),
    turn:[0,1,2,3].includes(data?.turn)?data.turn:0,
    material:buildMaterials.includes(data?.material)?data.material:kind==='roof'?TILE:kind==='wall'?WHITE:WOOD,
    face:buildFaces.includes(data?.face)?data.face:FENCE,
    theme:buildThemes[data?.theme]&&Number.isInteger(data.theme)?data.theme:0,
    piece:isFurniture(data?.piece)?data.piece:CHAIR,
    automatic:!factory&&kind==='rig'&&data?.automatic===true,
    door:data?.door===true,flip:data?.flip===true,metal:data?.metal===true,
    rail:data?.rail!==false,opening:data?.opening===true};
}
function buildBearing(){
  const [axis,sign]=ahead();
  return axis===0?(sign>0?1:3):(sign>0?2:0);
}
function buildOffset([x,y,z],turn,u,v,h=0){
  const [dx,dz]=buildDirections[turn];
  return [x-dz*u+dx*v,y+h,z+dx*u+dz*v];
}
function buildTarget(hit=aim()){
  return hit?.adj?.slice()||buildOffset([player.x,player.y,player.z].map(Math.floor),buildBearing(),0,3);
}
function planBuild(spec,origin){
  const plan=blueprint(spec),{kind,w,d,h,turn,material,face,theme,rail,opening}=plan;
  const cells=[],panels=[],conflicts=new Map(),cost=new Map(),clearance=[];
  const center=Math.floor((w-1)/2),at=(i,j,y)=>buildOffset(origin,turn,i-center,j,y);
  const charge=id=>cost.set(id,(cost.get(id)||0)+1);
  let error='',reused=0,plants=0;
  function block(pos,why){conflicts.set(pos.join(),pos);error||=why;}
  const valid=p=>inside(...p)&&p[1]>BOTTOM;
  const occupied=p=>takenNode(p)||occupiedByStock(p)||occupiedByStock(shiftCell(p,1,-1));
  function cube(pos,id,layer='body'){
    const key=index(...pos),before=streams.has(key)?AIR:get(...pos);
    const item={pos,id,layer,before,edited:changes.has(key)};
    cells.push(item);
    if(!valid(pos))block(pos,'建築範囲の外です');
    else if(before===id){item.same=true;reused++;return;}
    else if(solid(before))block(pos,'地形・建物と重なります');
    else if(overlaps(...pos))block(pos,'自分と重なります');
    else if(occupied(pos))block(pos,'生き物がいます');
    else if(crops.has(index(...shiftCell(pos,1,-1))))block(pos,'作物があります');
    else if(details.panels.size&&boxSlots(pos).faces.some(k=>details.panels.has(k)&&
      solid(get(...shiftCell(pos,...buildSide(k,pos))))))block(pos,'既存の面が埋まります');
    if(grassOrFlower(before))plants++;
    charge(id);
  }
  function panel(pos,dir,id){
    const [dx,dz]=buildDirections[dir%4],axis=dx?0:2;
    const key=gridSide(pos,axis,dx+dz>0),kit=panelKit(...faceItems[id]);
    panels.push({pos,key,id,kit});
    const issue=details.checkPanel(key,kit);
    if(!valid(pos)||!validSlot(key))block(pos,'建築範囲の外です');
    else if(solid(get(...pos)))block(pos,'柵・窓と地形が重なります');
    else if(blocksBody(key))block(pos,'自分と重なります');
    else if(occupied(pos))block(pos,'生き物がいます');
    else if(issue)block(pos,issue);
    charge(id);
  }
  function passage(pos){
    clearance.push(pos);
    if(!valid(pos)||solid(get(...pos)))block(pos,'通り道が塞がっています');
  }
  function leaf(style,anchor,width,length){
    const metal=plan.metal&&kind!=='house';
    for(const item of hingedPanels(style,anchor,turn,width,length,plan.flip,metal)){
      const {pos,key,kit}=item;
      const issue=details.checkPanel(key,kit);
      if(!valid(pos)||!validSlot(key))block(pos,'建築範囲の外です');
      else if(solid(get(...pos)))block(pos,'地形・建物と重なります');
      else if(blocksBody(key))block(pos,'自分と重なります');
      else if(occupied(pos))block(pos,'生き物がいます');
      else if(issue)block(pos,issue);
      panels.push(item);charge(WOOD);
      if(metal&&!kit.hinge.j)charge(IRON);
    }
  }
  const [,base,beam,wall,glass,roof]=buildThemes[theme];
  if(kind==='house'&&plan.door)leaf('door',at(center,0,1),1,2);
  if(plan.factory){
    // Wood turns right to the assembly line. All other stock exits behind.
    [HOPPER,SORTER,CONVEYOR,ASSEMBLER,HANDLER,CHEST].forEach((id,i)=>cube(at(i,0,0),id));
    cube(at(0,0,1),CHEST);cube(at(1,1,0),CHEST);
    const wind=at(3,1,0);cube(wind,WIND);
    if(wind[1]<0||wind[1]>=BAND||surface(wind[0],wind[2])>wind[1])
      block(wind,'風力発電機は地上で上空の開いた場所に設置してください');
    if(reused)error||='実演機は空いた場所に設置してください';
  }else if(kind==='rig'){
    // The wheel row drives a parallel crankshaft two cells behind it.
    // The fourth level is free space for the timber, not a placed block.
    const drive=plan.automatic?[WIND,MAG_CLUTCH]:[WHEEL,CLUTCH];
    [...drive,MAINSPRING,PULLEY].forEach((id,i)=>cube(at(i,0,0),id));
    if(plan.automatic){
      const wind=at(0,0,0);
      if(wind[1]<0||wind[1]>=BAND||surface(wind[0],wind[2])>wind[1])
        block(wind,'風力発電機は地上で上空の開いた場所に設置してください');
      cube(at(0,2,0),PROXIMITY);cube(at(1,2,0),TIMER);
      cube(at(0,1,1),LEVER);cube(at(0,1,0),RELAY);cube(at(1,1,0),LOGIC);
    }
    cube(at(3,1,0),DRIVE_BELT);cube(at(3,2,0),PULLEY);
    cube(at(2,2,0),CRANK);cube(at(2,2,1),PISTON);cube(at(2,2,2),WOOD);
    const top=at(2,2,3);passage(top);
    if(get(...top)!==AIR||occupied(top)||overlaps(...top))block(top,'木板の上を空けてください');
    if(reused)error||='実演機は空いた場所に設置してください';
  }else if(kind==='furniture'){
    const id=plan.piece,amount=id===BED?2:1;
    for(let j=0;j<amount;j++){
      const q=at(0,j,0);cube(q,id);
      if(id===CHAIR){passage(shiftCell(q,1));passage(shiftCell(q,1,2));}
    }
    // Spend finished pieces first. Craft missing units from the same recipe
    // used in the pack. All furniture recipes yield one and have no tool gate.
    const n=cost.get(id)||0,ready=free?n:Math.min(n,inventory[id]);
    if(n>ready){
      if(!ready)cost.delete(id);else cost.set(id,ready);
      for(const [mat,count] of recipes.find(r=>r[0]===id)[2])cost.set(mat,count*(n-ready));
    }
  }else if(['door','lift','sluice'].includes(kind)){
    const [x,z]=buildDirections[turn];
    leaf(kind,at((x||-z)>0?0:w-1,0,0),w,kind==='lift'?d:h);
  }else for(let i=0;i<w;i++)for(let j=0;j<d;j++){
    const pos=y=>at(i,j,y),side=i===0||i===w-1,end=j===0||j===d-1;
    const ridge=Math.min(i,w-1-i);
    if(kind==='house'){
      cube(pos(0),base);
      if(side&&end){
        // Downward stilts adapt the four corners to slopes and shallow water.
        for(let y=-1;y>=-3&&!solid(get(...pos(y)));y--)cube(pos(y),beam);
      }
      for(let y=1;y<=h;y++){
        if(!(side||end)||(j===0&&i===center&&y<=2)){passage(pos(y));continue;}
        const window=y===2&&!(side&&end)&&
          (end?Math.abs(i-center)<=1:Math.abs(j-(d-1)/2)<=1);
        cube(pos(y),side&&end?beam:window?glass:wall);
      }
      if(end)for(let y=0;y<ridge;y++)cube(pos(h+1+y),beam,'gable');
      cube(pos(h+1+ridge),roof,'roof');
    }else if(kind==='roof')cube(pos(ridge),material,'roof');
    else if(kind==='panel'){
      for(let y=0;y<h;y++)panel(pos(y),turn,face);
    }else if(kind==='bridge'||kind==='stairs'){
      const y=kind==='stairs'?j:0;
      cube(pos(y),material);
      passage(pos(y+1));passage(pos(y+2));
      if(kind==='bridge'&&rail){
        if(i===0)panel(pos(1),turn+3,FENCE);
        if(i===w-1)panel(pos(1),turn+1,FENCE);
      }
    }else{
      for(let y=0;y<h;y++){
        if(kind==='frame'&&!(side&&end||y===h-1&&(side||end)))continue;
        if(kind==='wall'&&opening&&i===center&&y<2){passage(pos(y));continue;}
        cube(pos(y),material);
      }
    }
  }
  // Avoid burying a freestanding panel between two new neighbours.
  if(details.panels.size){
    const added=new Set(cells.filter(c=>!c.same).map(c=>c.pos.join()));
    for(const {pos} of cells)if(added.has(pos.join())){
      for(const key of boxSlots(pos).faces)if(details.panels.has(key)&&
        added.has(shiftCell(pos,...buildSide(key,pos)).join()))block(pos,'既存の面が埋まります');
    }
    for(const pos of clearance)if(boxSlots(pos).faces.some(k=>details.panels.get(k)?.pass.person===false))
      block(pos,'通り道に面があります');
  }
  if(vessel?.flying)error='操縦中は建築できません';
  if(!cost.size)error||='すでに設置されています';
  const missing=[...cost].filter(([id,n])=>!free&&inventory[id]<n);
  return {plan,origin:origin.slice(),cells,panels,cost,reused,plants,conflicts,error,missing,
    ok:!error&&!missing.length,count:cells.length+panels.length-reused};
}
function buildSide(key,pos){
  const [axis,...corner]=gridParts(key);
  return [axis,corner[axis]>pos[axis]?1:-1];
}
// Search horizontally around the target. Never alter the chosen site on commit.
function buildSite(spec,origin){
  for(let r=0;r<=5;r++)for(const dy of [0,1,-1])for(let v=r;v>=-r;v--)for(let u=-r;u<=r;u++){
    if(Math.max(Math.abs(u),Math.abs(v))!==r)continue;
    const pos=buildOffset(origin,spec.turn,u,v,dy);
    if(!solid(get(...shiftCell(pos,1,-1))))continue;
    // Leave the controls accessible when choosing a work site on a slope.
    if(spec.kind==='rig'&&(spec.factory?[-2,-1,0,1,2,3]:[-1,0,1,2]).some(u=>[0,1].some(h=>
      solid(get(...buildOffset(pos,spec.turn,u,-1,h))))))continue;
    const p=planBuild(spec,pos);
    if(!p.error&&!p.reused)return pos;
  }
  return null;
}
// Local history is valid only until the world or build mode changes. Undo never
// uses mining drops or the panel rack and therefore cannot mint extra items.
function buildHistory(){
  const past=[],future=[];
  let stamp;
  const revision=()=>[worldKey(),free,hullRevision,details.rev].join('/');
  function valid(){
    if(stamp!==revision())past.length=future.length=0;
    return stamp===revision();
  }
  function flush(p){
    if(typeof invalidate==='function'){
      const columns=new Set();
      for(const {pos:[x,,z],same} of p.cells)if(!same&&!columns.has(z*mapWidth()+x)){
        columns.add(z*mapWidth()+x);invalidate(x,z);
      }
    }
    stamp=revision();storeGame();
  }
  function execute(spec,origin,repeat=false){
    valid();
    const p=planBuild(spec,origin);
    if(!p.ok)return p;
    for(const c of p.cells)if(!c.same){
      setBlock(...c.pos,c.id);
      if(p.plan.kind==='rig'&&rotary(c.id)){
        const d=devices.get(index(...c.pos));
        d.axis=p.plan.turn%2?2:0;
        if(d.id===CRANK)d.angle=-Math.PI/2;
        if(d.id===PULLEY)d.large=true;
      }
      if(p.plan.factory&&isFreight(c.id)){
        const d=devices.get(index(...c.pos));
        d.exitFace=horizontalPorts[(p.plan.turn+1)%4];
        if(c.id===SORTER){d.exitFace=horizontalPorts[p.plan.turn];d.filterId=WOOD;}
        if(c.id===ASSEMBLER)setOrder(d,CHEST);
      }
      if(p.plan.automatic&&isControl(c.id)&&c.id!==MAG_CLUTCH){
        const d=devices.get(index(...c.pos)),turn=p.plan.turn;
        // Lever down into relay. Two parallel inputs feed AND towards the clutch.
        d.port=d.id===LEVER?0:d.id===TIMER||d.id===LOGIC?[4,3,5,2][turn]:[2,4,3,5][turn];
        if(d.id===LEVER)d.on=true;
        if(d.id===TIMER)d.repeat=true;
      }
      if(isFurniture(c.id))devices.get(index(...c.pos)).turn=p.plan.turn;
    }
    for(const f of p.panels)details.attach(f.key,f.kit,loose);
    if(!free)for(const [id,n] of p.cost)inventory[id]-=n;
    past.push(p);if(past.length>12)past.shift();
    if(repeat)future.pop();else future.length=0;
    flush(p);
    return p;
  }
  function undo(){
    if(!valid()||!past.length)return null;
    const p=past.at(-1);
    if(p.cells.some(c=>!c.same&&(boxTotal(index(...c.pos))||freightMass(devices.get(index(...c.pos))))))return null;
    past.pop();
    for(const f of p.panels){
      const owner=panelParent(f.key);
      for(const k of squareSlots(f.key).edges)details.release(details.edges,k,owner,true);
      details.panels.delete(f.key);details.rev++;
    }
    for(const c of p.cells)if(!c.same){
      setBlock(...c.pos,c.before);
      if(!c.edited)changes.delete(index(...c.pos));
    }
    if(!free)for(const [id,n] of p.cost)inventory[id]+=n;
    future.push(p);flush(p);return p;
  }
  function redo(){
    if(!valid()||!future.length)return null;
    const last=future.at(-1);
    return execute(last.plan,last.origin,true);
  }
  return {place:(spec,origin)=>execute(spec,origin),undo,redo,
    canUndo:()=>valid()&&past.length>0,canRedo:()=>valid()&&future.length>0};
}
