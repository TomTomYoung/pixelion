// node --test tests/world.test.cjs
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const code=['nature-catalog','biomes','locations','civilizations','magitech','realm-terrain','geology','world','boundaries','climate','play','warehouse','equipment','tools','work','skills','linked-actions','survival','realm-workshops','realm-play','magitech-play','village-play','parts','camera','food','artillery','shots','field-ammo','frontier','husbandry','haul','metallurgy','machines','screws','mechanisms','signals','assembler','gather','freight','drive','assembly','cabin','pilot','waters','ecology','interior','leisure','painting','hydrology','hinges','construction','marine','encounters','fieldlife','sound','nature-audio','ambience','creature-voices','creature-audio','workshop-voices','workshop-audio','vehicle-voices','cabin-voices','cabin-audio','flight-audio','vehicle-audio'].map(f=>fs.readFileSync(path.join(__dirname,'../src/'+f+'.js'),'utf8')).join('\n');
// The survival runner keeps the original yield/price assertions by choosing
// the grower's pact and hand power. Explicitly configure each native order.
function fieldOrder(id){
  const d=civilItem(id),spec=localProcess(d),a=realmProgress.workshops;
  if(!spec)return realmCraft(id);
  if(!d.magic){
    a.head=spec[1];a.motor=false;
    return realmCraft(id);
  }
  if(a.pact===null)assert.equal(bindSpirit(2),'');
  const from=a.runes.findIndex((n,i)=>n>0&&i!==spec[0]);
  assert.notEqual(from,-1);
  return realmCraft(id,from);
}
const testGame=(name,body,options,helpers=[])=>test(name,()=>{
  const store=new Map();
  const localStorage={setItem:(k,v)=>store.set(k,v),getItem:k=>store.get(k)};
  // Isolate each world in a fresh function scope. Keep globals local, including
  // the CommonJS guard, so terrain generation can use native Math operations.
  const run=vm.compileFunction(code+'\n'+fieldOrder.toString()+'\n'+helpers.join('\n')+'\nrestoreGame();\n('+body.toString()+')()',
    ['assert','localStorage','production','module','scenario'],{filename:name});
  for(const config of Array.isArray(options)?options:[options])run(assert,localStorage,require('../production.cjs'),undefined,config);
});
testGame('Spawn, boundaries, terrain, accessible windmill and starter resources',()=>{
  assert(!collides(player.x,player.y,player.z));
  assert.equal(surface(64,88),26);
  assert.equal(get(78,25,62),AIR);
  assert.equal(get(78,32,63),DARK);
  assert.equal(get(61,27,83),ORE);
  assert.equal(get(55,27,84),LOG);
  assert.equal(get(68,24,81),ORE);
  assert.equal(get(-1,1,1),AIR);
  assert(collides(-1,30,1));
  assert.equal(get(61,21,70),WATER);
  const head=[64.5,27.62,88.5];
  const hit=raycast(head,[-3/Math.sqrt(34),0,-5/Math.sqrt(34)]);
  assert.equal(hit.id,ORE);
  assert.deepEqual(hit.adj,[61,27,84]);
  assert.equal(raycast(head,[0,1,0]),null);
});
testGame('Mine and replace, including reload with the same selected slot',()=>{
  const hit=raycast([64.5,27.62,88.5],[0,-1,0]);
  const n=inventory[GRASS];
  assert.equal(hit.id,GRASS);
  assert.equal(place(hit),'少し離れてください');
  assert.equal(inventory[GRASS],n);
  assert(dig(hit)); assert(!dig(hit));
  assert.equal(inventory[GRASS],n+1);
  assert.equal(get(64,25,88),AIR);
  chosen=1;
  assert.equal(place(raycast([64.5,27.62,88.5],[0,-1,0])),'');
  assert.equal(get(64,25,88),WOOD);
  assert.equal(inventory[WOOD],31);
  assert(storeGame());chosen=0;
  restoreGame();
  assert.equal(chosen,1);
  assert.equal(get(64,25,88),WOOD);
  assert.equal(inventory[WOOD],31);
});
testGame('Spend only owned ingredients. Star lights are lighting only, even in a legacy save',()=>{
  assert(!make(recipes[0]));
  for(const [x,y,z] of [[61,26,83],[61,27,83],[68,24,81],[55,26,84],[55,27,84],[55,28,84]])
    assert(dig({x,y,z}));
  for(let i=0;i<3;i++){
    assert(make(recipes[0]));
    assert.equal(belt[chosen],LIGHT);
    assert.equal(place({adj:[63+i,26,86]}),'');
    assert(!toggleFlight());
  }
  assert.equal(inventory[LOG]+inventory[ORE]+inventory[LIGHT],0);
  assert.equal(lights.size,3);
  assert.equal(place({adj:[67,26,86]}),'星灯りがありません');
  assert(dig({x:64,y:26,z:86}));
  assert.equal(lights.size,2);
  assert(storeGame());
  const old=JSON.parse(localStorage.getItem(worldKey()));
  old.earned=true;old.player.fly=true;delete old.gameMode;
  localStorage.setItem(worldKey(),JSON.stringify(old));
  lights.clear();restoreGame();
  assert.equal(lights.size,2);assert(!player.fly&&!toggleFlight());
  setGameMode(true);assert(toggleFlight());
  for(let i=0;i<100;i++)move(1/120,0,0,1,false);
  assert(player.y>31);
});
testGame('Jump, step, low ceiling, braking at edges and falling into the sea',()=>{
  const run=(n,f=0,up=0,safe=false)=>{for(let i=0;i<n;i++)move(1/120,f,0,up,false,safe);};
  run(1,0,1);run(30);assert(player.y>27);
  run(110);assert.equal(player.y,26);
  put(64,28,88,WOOD);
  run(1,0,1);run(7);assert(player.y<=26.23 && !collides(player.x,player.y,player.z));
  put(64,28,88,AIR);run(30);
  put(64,26,87,ROCK);run(16,1);
  assert.equal(player.y,27);
  run(150,1,0,true);assert(player.z>86.69 && player.z<87);
  assert.equal(player.y,27);
  run(80,1);assert(player.y<27);
  Object.assign(player,{x:4,y:2,z:4});run(80);assert.equal(player.x,4);assert(swimming());assert(player.y<0);
  assert(!collides(player.x,player.y,player.z));
});
testGame('Step up: a supported body, eyes and picking stay in sync while the rise finishes at rest',()=>{
  Object.assign(player,{x:64.5,y:45,z:88.31,yaw:0,pitch:0,grounded:true});
  setBlock(64,44,88,ROCK);setBlock(64,45,87,WOOD);
  setBlock(64,46,84,ROCK);setBlock(64,47,84,IRON);
  move(1/120,1,0,0,false);
  assert.equal(player.y,46);assert(player.grounded);
  assert(!collides(player.x,player.y,player.z));
  assert(stepHeight()>45&&stepHeight()<45.1);
  assert.equal(aim().id,ROCK);
  assert(storeGame());
  const saved=JSON.parse(localStorage.getItem(worldKey()));
  assert.equal(saved.player.y,46);
  assert(!('stepMotion' in saved.player));
  let prev=45;
  for(let i=0;i<16;i++){
    const height=stepHeight();
    assert(height>=prev&&height-prev<.13);
    assert.equal(eyePos()[1],height+1.62);
    assert.deepEqual(followCamera(aim()).eye,eyePos());
    prev=height;
    for(let j=0;j<2;j++)move(1/120,0,0,0,false);
  }
  assert.equal(stepHeight(),46);assert.equal(aim().id,IRON);
  assert.equal(stepMotion,null);
});
testGame('Step up: walls, low ceilings and jumps do not trigger a rise, and relocations clear it',()=>{
  setBlock(64,44,88,ROCK);setBlock(64,45,87,WOOD);
  const approach=()=>Object.assign(player,{x:64.5,y:45,z:88.31,yaw:0,pitch:0,vy:0,grounded:true});
  for(const pos of [[64,46,87],[64,47,88]]){
    approach();setBlock(...pos,ROCK);
    move(1/120,1,0,0,false);
    assert.equal(player.y,45);assert.equal(stepMotion,null);
    setBlock(...pos,AIR);
  }
  move(1/120,0,0,1,false);
  assert(player.y>45);assert.equal(stepHeight(),player.y);
  for(const relocate of [()=>{player.z+=8;},goHome,()=>{assert(storeGame());restoreGame();}]){
    approach();move(1/120,1,0,0,false);
    assert(stepHeight()<player.y);
    relocate();assert.equal(stepHeight(),player.y);assert.equal(stepMotion,null);
  }
});
testGame('Step up: smooth FPS, rear and front views through six treads at walking and running speeds',()=>{
  for(let i=-9;i<14;i++)for(let y=44;y<=44+clamp(i,0,6);y++)put(62,y,90-i,ROCK);
  for(const [view,pitch] of [['first',0],['back',0],['back',-.5],['back',-.85],['back',-1.35],['front',0]]){
    for(const fast of [false,true]){
      setCameraMode(view);
      Object.assign(player,{x:62.5,y:45,z:95.5,vy:0,grounded:true,yaw:0,pitch});
      let previous=null,feet=45;
      for(let i=0;player.z>82&&i<200;i++){
        const hit=aim(),cam=trackingCamera(hit,1.6,i/60);
        assert.equal(cam.showAvatar,view!=='first',view+' at '+i);
        assert(!cameraBlocked(cam.eye));
        if(previous){
          const change=Math.hypot(...cam.eye.map((v,k)=>v-previous.eye[k]));
          assert(change<(fast?.4:.26),view+' '+pitch+' at '+i+' moved '+change);
          assert(Math.abs(cam.pitch-previous.pitch)<.09);
        }
        if(hit&&view==='back'){
          const dir=look(cam.yaw,cam.pitch);
          const point=eyePos().map((v,k)=>v+look(player.yaw,player.pitch)[k]*hit.distance);
          const dist=Math.hypot(...point.map((v,k)=>v-cam.eye[k]));
          assert(dir.every((v,k)=>Math.abs(cam.eye[k]+v*dist-point[k])<1e-8));
        }
        const height=stepHeight();
        assert(height>=feet&&height-feet<(fast?.21:.13));
        previous=cam;feet=height;
        for(let j=0;j<2;j++)move(1/120,1,0,0,fast);
      }
      assert.equal(player.y,51);assert.equal(feet,51);
    }
  }
});
testGame('Step up: a waterline exit uses the actual fractional ledge height',()=>{
  Object.assign(player,{x:4.5,y:-.32,z:4.31,yaw:0,vy:5,grounded:false});
  setBlock(4,0,3,WOOD);
  move(1/120,1,0,1,false);
  assert(player.y>=1);assert(stepHeight()>-.32&&stepHeight()<0);
  for(let i=0;i<60;i++)move(1/120,i<18?1:0,0,0,false);
  assert.equal(stepHeight(),1);assert(player.grounded);
});
testGame('Step down: six treads stay grounded with smooth body, first, rear and front views',()=>{
  for(let i=-11;i<17;i++)for(let j=38;j<=44-clamp(i,0,6);j++)put(62,j,90-i,ROCK);
  for(const [view,pitch] of [['first',0],['back',.25],['back',0],['back',-.85],['front',0]]){
    for(const fast of [false,true]){
      setCameraMode(view);
      Object.assign(player,{x:62.5,y:45,z:94.5,vy:0,grounded:true,yaw:0,pitch});
      let last=null,feet=45;
      for(let n=0;n<195&&player.z>80;n++){
        const hit=aim(),cam=trackingCamera(hit,1.6,n/60),height=stepHeight();
        assert(player.grounded&&player.vy===0&&!collides(player.x,player.y,player.z));
        assert(height<=feet&&feet-height<(fast?.21:.13));
        assert.equal(eyePos()[1],height+1.62);
        assert.equal(cam.showAvatar,view!=='first');
        assert(!cameraBlocked(cam.eye));
        if(last){
          const delta=Math.hypot(...cam.eye.map((v,i)=>v-last.eye[i]));
          assert(delta<(fast?.33:.23),view+' moved '+delta+' at '+n);
        }
        if(view==='back'&&hit){
          const sight=look(player.yaw,player.pitch),dir=look(cam.yaw,cam.pitch);
          const point=eyePos().map((v,i)=>v+sight[i]*hit.distance);
          const range=Math.hypot(...point.map((v,i)=>v-cam.eye[i]));
          assert(dir.every((v,i)=>Math.abs(cam.eye[i]+range*v-point[i])<1e-8));
        }
        last=cam;feet=height;
        for(let i=0;i<2;i++)move(1/120,1,0,0,fast);
      }
      assert.equal(feet,39);
    }
  }
});
testGame('Step down: stop on a tread, reverse, and restore the supported position',()=>{
  setBlock(62,44,90,WOOD);setBlock(62,43,89,ROCK);
  const step=f=>move(1/120,f,0,0,false);
  const lip=()=>Object.assign(player,{x:62.5,y:45,z:89.71,vy:0,grounded:true,yaw:0,pitch:0});
  lip();step(1);
  assert.equal(player.y,44);assert(stepHeight()>44.9&&stepHeight()<45);
  assert(storeGame());restoreGame();assert.equal(stepHeight(),44);assert.equal(stepMotion,null);
  lip();step(1);
  for(let i=0;i<6;i++)step(0);
  const h=stepHeight();step(-1);
  assert.equal(player.y,45);assert(stepHeight()>=h&&stepHeight()-h<.07);
  for(let i=0;i<26;i++)step(0);
  assert.equal(stepHeight(),45);
  step(1);for(let i=0;i<25;i++)step(0);
  assert.equal(stepHeight(),44);assert.equal(stepMotion,null);
});
testGame('Step down: careful edging, jumping, missing floors, deep drops and water stay independent',()=>{
  put(62,44,90,WOOD);put(62,43,89,ROCK);
  const approach=(up=0,safe=false)=>{
    Object.assign(player,{x:62.5,y:45,z:89.703,vy:0,grounded:true,yaw:0,pitch:0});
    move(1/120,1,0,up,false,safe);
    assert.equal(stepMotion,null);
  };
  approach(0,true);assert.equal(player.z,89.703);assert.equal(player.y,45);
  approach(1);assert(player.y>45&&!player.grounded);
  put(62,44,89,WATER);approach();assert(!player.grounded&&player.y>44.9);
  put(62,44,89,AIR);put(62,43,89,AIR);put(62,42,89,WOOD);
  approach();assert(!player.grounded&&player.y>44.9);
  put(62,44,90,AIR);put(62,43,89,ROCK);
  approach();assert(!player.grounded&&player.y>44.9);
});
testGame('Free build preserves inventory and does not unlock adventure flight',()=>{
  free=true;equip(LIGHT);
  for(let x=62;x<66;x++)assert.equal(place({adj:[x,26,86]}),'');
  assert.equal(lights.size,4);assert(!player.fly);
  dig({x:62,y:26,z:86});assert.equal(inventory[LIGHT],0);
});
testGame('Six faces, twelve edges, eight points. Opposite face slots have identical keys',()=>{
  const cell=[13,35,17],slots=boxSlots(cell);
  assert.deepEqual([slots.faces.length,slots.edges.length,slots.points.length],[6,12,8]);
  for(const a of axes){
    const k=gridSide(cell,a,true),next=shiftCell(cell,a);
    assert.equal(k,gridSide(next,a,false));
    const side=squareSlots(k);
    assert.equal(side.edges.length,4);
    for(const part of ['edges','points'])for(const key of side[part]){
      assert(slots[part].includes(key));
      assert(boxSlots(next)[part].includes(key));
    }
  }
  const edge=gridKey(0,cell),point=gridKey(3,cell);
  for(const x of [12,13])for(const y of [34,35])for(const z of [16,17]){
    const c=[x,y,z];
    assert(boxSlots(c).points.includes(point));
    details.claim(details.points,point,'iron',cellParent(c));
    if(x===13){
      assert(boxSlots(c).edges.includes(edge));
      details.claim(details.edges,edge,'wood',cellParent(c));
    }
  }
  assert.equal(details.edges.get(edge).parents.size,4);
  assert.equal(details.points.get(point).parents.size,8);
});
testGame('Framed blocks merge four shared edges or reject the whole installation without charging',()=>{
  const a=[35,48,31],b=[36,48,31];
  assert.equal(installBlock(a,WOOD,'wood'),'');
  const n=inventory[BRICK],before=JSON.stringify(details.serialize());
  assert.equal(installBlock(b,BRICK,'iron'),slotError);
  assert.equal(inventory[BRICK],n);assert.equal(get(...b),AIR);
  assert.equal(JSON.stringify(details.serialize()),before);
  assert.equal(installBlock(b,WOOD,'wood'),'');
  assert.equal(details.edges.size,20);
  assert.equal([...details.edges.values()].filter(x=>x.parents.size===2).length,4);
  assert(dig({x:a[0],y:a[1],z:a[2]}));
  assert.equal(details.edges.size,12);
  for(const p of details.edges.values())assert.deepEqual([...p.parents],[cellParent(b)]);
});
testGame('Panel keeps its children when detached. Shared edges and pins stay on block',()=>{
  const cell=[64,25,88],owner=cellParent(cell),key=gridSide(cell,1,true);
  const {edges,points}=squareSlots(key),kit=panelKit('glass','wood');
  kit.button=[.3,.7];kit.points[2]='iron';kit.pass.water=true;
  details.claim(details.edges,edges[0],'wood',owner);
  details.claim(details.points,points[2],'iron',owner);
  assert.equal(details.attach(key,kit,owner),'');
  assert.equal(details.edges.size,4);
  assert.equal(details.edges.get(edges[0]).parents.size,2);
  assert.equal(details.attach(key,kit,owner),faceError);
  assert(storeGame());restoreGame();
  assert.deepEqual(details.take(key),kit);
  assert.equal(details.edges.size,1);
  assert.deepEqual([...details.edges.get(edges[0]).parents],[owner]);
  assert.deepEqual([...details.points.get(points[2]).parents],[owner]);
  assert(storeGame());restoreGame();
  const newKey=gridSide(cell,0,false);
  assert.equal(details.reattach(newKey,0,loose),'');
  assert.equal(details.rack.length,0);
  assert.equal(details.panels.get(newKey).parent,loose);
  assert.deepEqual(details.take(newKey),kit);
});
testGame('Conflict on the fourth side or last corner leaves the entire face and rack unchanged',()=>{
  const a=gridSide([20,44,22],2,true),b=gridSide([30,47,30],1,true);
  const kit=panelKit('board','wood');kit.points[3]='wood';
  details.attach(a,kit);details.take(a);
  for(const kind of ['edges','points']){
    const key=squareSlots(b)[kind][3];
    details.claim(details[kind],key,'iron',loose);
    const before=JSON.stringify(details.serialize());
    assert.equal(details.reattach(b,0,loose),slotError);
    assert.equal(JSON.stringify(details.serialize()),before);
    assert(!details.panels.has(b));assert.equal(details.rack.length,1);
    details.release(details[kind],key,loose);
  }
  assert.equal(details.reattach(b,0,loose),'');
});
testGame('Two panels and a free line can coexist, removal releases only the selected claim',()=>{
  const c=[10,30,10],a=gridSide(c,0,true),b=gridSide(c,2,false);
  const shared=squareSlots(a).edges.find(k=>squareSlots(b).edges.includes(k));
  details.claim(details.edges,shared,'iron',loose);
  for(const key of [a,b])assert.equal(details.attach(key,panelKit('fence','iron'),cellParent(c)),'');
  assert.equal(details.edges.get(shared).parents.size,3);
  details.take(a);assert.equal(details.edges.get(shared).parents.size,2);
  details.removeCell(c);
  assert.equal(details.edges.size,1);assert.equal(details.rack.length,2);
  assert.deepEqual([...details.edges.get(shared).parents],[loose]);
});
testGame('A fence stops walking in either direction without auto-stepping. Water and shots have separate filters',()=>{
  const c=[64,26,87],k=gridSide(c,2,true);
  assert.equal(details.attach(k,panelKit('fence')),'');
  assert.equal(details.edges.size,0);
  for(let i=0;i<50;i++)move(1/120,1,0,0,false);
  assert(player.z>=88+radius-1e-5 && player.z<88.36 && player.y===26);
  const eye=[64.5,26.5,88.5],dir=[0,0,-1];
  assert.equal(raycast(eye,dir,1).panel,k);
  assert.equal(raycast(eye,dir,1,'water'),null);
  assert.equal(raycast(eye,dir,1,'bullet'),null);
  const face=details.panels.get(k);face.pass.bullet=false;
  assert.equal(raycast(eye,dir,1,'bullet').panel,k);
  assert.equal(raycast(eye,dir,1,'water'),null);
  face.pass.person=true;
  for(let i=0;i<25;i++)move(1/120,1,0,0,false);
  assert(player.z<87.695);face.pass.person=false;
  for(let i=0;i<35;i++)move(1/120,-1,0,0,false);
  assert(player.z<=87.6951 && player.z>87.64);
  put(...c,ROCK);
  assert.equal(raycast(eye,dir,1,'water').id,ROCK);
});
testGame('Horizontal floor panel supports a falling player, and an independent face survives mining',()=>{
  const cell=[64,28,88],floor=gridSide(cell,1,false);
  details.attach(floor,panelKit('board'));
  player.y=29.5;
  for(let i=0;i<90;i++)move(1/120,0,0,0,false);
  assert(player.grounded);assert.equal(player.y,28);
  details.panels.get(floor).pass.person=true;
  for(let i=0;i<90;i++)move(1/120,0,0,0,false);
  assert.equal(player.y,26);
  const k=gridSide([64,25,88],1,true);
  details.attach(k,panelKit('fence','wood'));
  assert(dig({x:64,y:25,z:88}));
  assert(details.panels.has(k));assert.equal(details.edges.size,4);
});
testGame('Six attached skins are restored intact. Old save format has no slot data',()=>{
  const c=[45,51,42];
  assert.equal(installBlock(c,WOOD,null,'board'),'');assert.equal(details.panels.size,6);
  assert(storeGame());const save=JSON.parse(localStorage.getItem(SAVE_KEY));
  restoreGame();assert.equal(details.panels.size,6);
  assert(dig({x:45,y:51,z:42}));assert.equal(details.rack.length,6);
  delete save.details;localStorage.setItem(SAVE_KEY,JSON.stringify(save));
  restoreGame();assert(!details.panels.size&&!details.rack.length);
  assert.equal(get(...c),WOOD);
});
testGame('Pick the near pin or freestanding trim, never a part hidden behind a block',()=>{
  const start=[64.5,26,88.5],dir=[0,0,-1],line=gridKey(0,[64,26,86]);
  details.claim(details.edges,line,'wood',loose);
  assert.equal(pickDetail(start,dir,reach).key,line);
  const pin=gridKey(3,[64,26,86]);
  details.claim(details.points,pin,'iron',loose);
  assert.equal(pickDetail([64,26,88.5],dir,reach).key,pin);
  put(64,26,87,ROCK);
  const hit=raycast(start,dir);
  assert.equal(hit.id,ROCK);
  assert.equal(pickDetail(start,dir,hit.distance),null);
});
testGame('860 items in 44 groups, with 592 blocks (including legacy nets), 84 tools, 22 arrows and 25 parts. All recipes debit correctly',()=>{
  assert.equal(itemGroups.length,44);
  const ids=itemGroups.flatMap(([,group])=>group).sort((a,b)=>a-b);
  assert.equal(ids.length,860);assert.equal(ids.filter(isPart).length,25);assert.equal(ids.filter(solid).length,592);assert.equal(ids.filter(isTool).length,84);
  assert.deepEqual(ids,itemIds);
  assert.equal(recipes.length,644);
  assert.equal(ids.filter(isArrow).length,22);
  const reachable=new Set(blocks);
  for(const id of production.forage){assert(wildSources[id]);reachable.add(id);}
  const enable=id=>{
    if(village.stations.has(id)){setBlock(64,27,89,id);return;}
    if(!hearths.includes(id)){inventory[id]++;return;}
    const x=61+hearths.indexOf(id);
    inventory[FUEL]++;setBlock(x,27,88,id);assert(fireState({x,y:27,z:88,id},true));
  };
  const {rows}=production;
  // Clothing can consume plant outputs. Visit both kinds of production together.
  const paths=[...recipes,...Array.from(processes.keys(),id=>[id])];
  for(const r of paths.sort((a,b)=>rows[a[0]].depth-rows[b[0]].depth)){
    if(processes.has(r[0])){
      const {id,station,inputs}=processes.get(r[0]);
      assert(reachable.has(station));for(const [m] of inputs)assert(reachable.has(m));
      assert(!recipes.some(r=>r[0]===id));assert(!workOrders.has(id));assert.equal(solid(id),[ACRYLIC,BRAKE_MAT].includes(id));
      reachable.add(id);continue;
    }
    const [id,count,cost]=r;
    assert(collectible(id));
    for(const [material] of cost)assert(reachable.has(material));
    reachable.add(id);
    inventory.fill(0);
    assert(!make(r));
    for(const [t,n] of cost)inventory[t]=n;
    const gear=requires[id]||[];
    for(const m of gear){assert(reachable.has(m));enable(m);}
    const prev=belt[chosen];
    assert(make(r));
    if(shellRound(id))assert.equal(belt[chosen],prev);
    else assert.equal(gunRound(id)?chosenRound:isArrow(id)?selectedArrow:wearable(id)?wearing(equipment[id].slot):belt[chosen],id);
    assert.equal(inventory[id],count);
    assert.equal(inventory.reduce((a,b)=>a+b),count+gear.filter(m=>!hearths.includes(m)&&!village.stations.has(m)).length);
  }
  for(const id of itemIds)assert(reachable.has(id),materials[id][0]);
  for(let id=WATER;id<=BELL;id++)assert(!solid(id));
});
testGame('Three accessible veins, and an unsupported furnishing survives digging below it',()=>{
  for(const [x,y,z,id] of [[47,23,73,IRON_ORE],[48,22,69,COPPER_ORE],[47,22,65,AZURE]]){
    const hit=raycast([x+.5,y+2.6,z+.5],[0,-1,0]);
    assert.equal(hit.id,id);assert(dig(hit));assert.equal(inventory[id],1);
  }
  setBlock(60,51,67,WOOD);setBlock(60,52,67,BOOKS);
  assert(dig({x:60,y:51,z:67}));assert.equal(get(60,52,67),BOOKS);
});
testGame('Chests have independent contents and cannot be destroyed until empty',()=>{
  const k=index(64,26,86),k2=index(65,26,86);
  const hit={x:64,y:26,z:86};
  assert.equal(transferStack(k,WOOD,true,true),0);
  setBlock(64,26,86,CHEST);setBlock(65,26,86,CHEST);
  assert.equal(transferStack(k,WOOD,true,false),1);
  assert.equal(transferStack(k2,WOOD,true,true),31);
  assert.equal(transferStack(k2,WOOD,true,true),0);
  assert(!dig(hit));free=true;assert(!dig(hit));free=false;
  assert(storeGame());restoreGame();
  assert.equal(get(64,26,86),CHEST);assert.equal(boxTotal(k),1);
  assert.equal(boxTotal(k2),31);assert.equal(inventory[WOOD],0);
  assert.equal(transferStack(k,WOOD,false,true),1);
  assert(dig(hit));assert(!chests.has(k));assert.equal(inventory[CHEST],1);
  assert.equal(transferStack(k2,WOOD,false,true),31);
  assert.equal(inventory[WOOD],32);
});
testGame('Spring launches about five blocks, crouching suppresses bounce, dash expires',()=>{
  setBlock(64,25,88,SPRING);
  const step=careful=>move(1/120,0,0,0,false,careful);
  step(true);assert(player.grounded);
  let top=26;
  for(let i=0;i<200;i++){step(false);top=Math.max(top,player.y);if(player.grounded)break;}
  assert(top>31&&top<31.3);assert(player.grounded);
  setBlock(64,25,88,DASH);step(false);assert.equal(dashTime,2);
  setBlock(64,25,88,GRASS);
  const prev=player.z;
  move(1/120,1,0,0,false);
  assert(Math.abs(prev-player.z-4.75*1.65/120)<1e-8);
  for(let i=0;i<241;i++)step(false);
  assert.equal(dashTime,0);
});
testGame('Clock phases and colored lamps never enable flight',()=>{
  assert.deepEqual([nextSkyTime(),nextSkyTime(),nextSkyTime(),nextSkyTime()],[12,18,22,7]);
  [BLUE_LAMP,LANTERN,FIREPLACE,LIGHT].forEach((id,i)=>{
    inventory[id]=1;assert.equal(installBlock([42+i,50,60],id),'');
  });
  assert(storeGame());restoreGame();
  assert.equal(litBlocks.size,4);assert.equal(lights.size,1);assert(!toggleFlight());
  assert(dig({x:42,y:50,z:60}));assert.equal(litBlocks.size,3);
});
testGame('Both cameras converge at the original hit without extending reach, including portrait',()=>{
  player.pitch=0;setBlock(64,27,84,IRON);
  const hit=aim();assert.equal(hit.id,IRON);
  assert.deepEqual(followCamera(hit).eye,eyePos());
  settings.thirdPerson=true;
  for(const aspect of [1.78,.46]){
    const cam=followCamera(hit,aspect);assert(cam.showAvatar);
    const ray=raycast(cam.eye,look(cam.yaw,cam.pitch),16);
    assert.equal(ray.id,IRON);
    assert.deepEqual(ray.adj,hit.adj);
    assert.deepEqual(aim(),hit);
  }
  setBlock(64,27,84,AIR);setBlock(64,27,80,IRON);
  assert.equal(aim(),null);
  assert(storeGame());settings.thirdPerson=false;restoreGame();assert(settings.thirdPerson);
});
testGame('Camera retracts against a wall, yields to a thin fence, and returns in open space',()=>{
  settings.thirdPerson=true;player.pitch=0;
  const full=followCamera(aim());assert(full.showAvatar);
  setBlock(64,28,91,ROCK);
  const short=followCamera(aim());
  assert(short.showAvatar&&short.eye[2]<90.87&&short.eye[2]>89);
  setBlock(64,28,91,AIR);
  const k=gridSide([64,27,88],2,true);
  assert.equal(details.attach(k,panelKit('fence')),'');
  assert.deepEqual(followCamera(aim()).eye,eyePos());
  assert(settings.thirdPerson);
  details.panels.get(k).pass.person=true;
  assert.deepEqual(followCamera(aim()),full);
});
testGame('Prior inventory and world IDs, edits, and selected slot survive the upgrade',()=>{
  const old={inventory:inventory.slice(0,24),chosen:2,belt,changes:[[index(47,23,73),WOOD],[index(48,22,69),AIR]]};
  localStorage.setItem(SAVE_KEY,JSON.stringify(old));restoreGame();
  assert.equal(get(47,23,73),WOOD);assert.equal(get(48,22,69),AIR);
  assert.equal(inventory[WOOD],32);assert.equal(inventory[IRON_ORE],0);
  assert.equal(belt[chosen],BRICK);assert.equal(settings.thirdPerson,false);
  assert.equal(get(61,21,70),WATER);assert.equal(chests.size,0);
});
testGame('Near chest stays visible in portrait and very close work falls back to the eyes',()=>{
  player.pitch=-.67;settings.thirdPerson=true;
  setBlock(64,26,86,CHEST);
  const hit=aim(),cam=followCamera(hit,.46);assert(cam.showAvatar);
  const dir=look(cam.yaw,cam.pitch),chest=raycast(cam.eye,dir,16);
  assert.equal(chest.id,CHEST);
  assert.equal(cam.eye[0],player.x);assert.equal(cam.yaw,player.yaw);
  const above=cam.eye[1]+dir[1]*(player.z-cam.eye[2])/dir[2]-player.y;
  assert(above>1.85);
  player.pitch=0;setBlock(64,27,87,CHEST);
  assert.deepEqual(followCamera(aim(),.46).eye,eyePos());
  assert.equal(aim().id,CHEST);
});
testGame('A tool is a reusable stack, never terrain. Storage and slot survive reload',()=>{
  const chestKey=index(62,26,86);
  setBlock(62,26,86,CHEST);
  for(const id of itemIds.filter(isTool)){
    inventory[id]=1;equip(id);
    assert.equal(heldTool(),id);
    assert(installBlock([60,51,70],id));
    assert.equal(get(60,51,70),AIR);
    assert.equal(transferStack(chestKey,id,true,true),1);
    assert.equal(heldTool(),0);
  }
  assert(storeGame());restoreGame();
  assert.equal(boxTotal(chestKey),itemIds.filter(isTool).length);
  assert.equal(belt[chosen],itemIds.filter(isTool).at(-1));
  equip(COMPASS);
  assert.equal(transferStack(chestKey,COMPASS,false,false),1);
  assert.equal(heldTool(),COMPASS);
  assert.equal(installBlock([60,51,70],COMPASS),'設置できない素材です');
  free=true;equip(PICK);assert.equal(heldTool(),PICK);
  assert.equal(inventory[PICK],0);
});
testGame('Craft hammer from starter supplies. The surveyed span matches cost, reach and reload',()=>{
  assert(make(recipes.find(r=>r[0]===HAMMER)));
  assert.equal(heldTool(),HAMMER);
  player.pitch=-Math.atan(1.62/3);
  const hit=aim(),plan=planTool(hit);
  assert.deepEqual(plan.cells,[[64,25,84],[64,25,83],[64,25,82]]);
  assert.equal(inventory[WOOD],30);assert.equal(inventory[BRICK],22);
  const result=applyTool(hit);assert.equal(result.changed.length,3);
  assert.equal(inventory[WOOD],27);
  assert.equal(inventory[HAMMER],1);
  for(const cell of plan.cells)assert.equal(get(...cell),WOOD);
  assert.equal(applyTool(hit).changed.length,0);assert.equal(inventory[WOOD],27);
  assert(storeGame());restoreGame();
  assert.equal(heldTool(),HAMMER);assert.equal(get(64,25,82),WOOD);
});
testGame('Bridge stops at walls, railings, the player, low ceilings and available supply',()=>{
  Object.assign(player,{y:43,x:60.5,z:80.5,yaw:Math.PI/2});
  inventory[HAMMER]=1;equip(HAMMER);
  const hit={x:61,y:42,z:80};put(61,42,80,BRICK);
  assert.equal(planTool(hit).cells.length,5);
  put(64,44,80,ROCK);
  assert.equal(planTool(hit).cells.length,2);
  put(64,44,80,AIR);put(64,42,80,ROCK);
  assert.equal(planTool(hit).cells.length,2);put(64,42,80,AIR);
  const fence=gridSide([62,43,80],0,true);
  assert.equal(details.attach(fence,panelKit('fence')),'');
  assert.equal(planTool(hit).cells.length,1);
  details.take(fence);
  player.yaw=-Math.PI/2;
  assert.equal(planTool({x:61,y:43,z:80}).cells.length,0);
  player.yaw=Math.PI/2;
  inventory[WOOD]=2;
  assert.equal(applyTool(hit).changed.length,2);
  assert.equal(inventory[WOOD],0);
  assert.equal(applyTool({x:63,y:42,z:80}).changed.length,0);
  free=true;
  assert.equal(applyTool({x:63,y:42,z:80}).changed.length,3);
  assert.equal(inventory[WOOD],0);
});
testGame('Pick follows the struck normal and stops at a panel, gap or incompatible material',()=>{
  Object.assign(player,{y:43,x:60.5,z:80.5,yaw:0,pitch:0});
  inventory[PICK]=1;equip(PICK);
  for(const [i,id] of [ROCK,IRON_ORE,COPPER_ORE,AZURE].entries())put(60,44,79-i,id);
  const target=aim(),fence=gridSide([60,44,78],2,false);
  assert.equal(planTool(target).cells.length,3);
  put(60,44,78,AIR);assert.equal(planTool(target).cells.length,1);
  put(60,44,78,WOOD);assert.equal(planTool(target).cells.length,1);
  put(60,44,78,IRON_ORE);
  assert.equal(details.attach(fence,panelKit('fence')),'');
  assert.equal(applyTool(target).changed.length,2);
  assert.equal(get(60,44,77),COPPER_ORE);
  assert.equal(inventory[ROCK],1);assert.equal(inventory[IRON_ORE],1);
  assert.equal(inventory[PICK],1);assert(aim().panel);assert.equal(applyTool(aim()).changed.length,0);
});
testGame('Axe cuts upwards, respects pins on a trunk and leaves canopy and nearby logs',()=>{
  Object.assign(player,{x:58.5,y:26,z:86.5});inventory[AXE]=1;equip(AXE);
  const start={x:55,y:26,z:84};
  assert.equal(planTool(start).cells.length,5);
  const cell=[55,29,84],key=boxSlots(cell).points[0];
  assert.equal(details.claim(details.points,key,'iron',cellParent(cell)),'');
  assert.equal(applyTool(start).changed.length,3);
  assert.equal(inventory[LOG],3);assert.equal(inventory[AXE],1);
  assert.equal(get(...cell),LOG);assert.equal(get(55,31,84),BLOOM);
  assert(details.points.get(key).parents.has(cellParent(cell)));
});
testGame('Spade digs across the view, counting soil separately and protecting edged blocks',()=>{
  player.pitch=-.67;inventory[SPADE]=1;equip(SPADE);
  const target=aim();assert.equal(target.id,SAND);
  assert.equal(planTool(target).cells.length,3);
  const cell=[63,25,86];
  assert.equal(details.fitBlock(cell,'wood'),'');
  assert.equal(applyTool(target).changed.length,2);
  assert.equal(inventory[SOIL],1);assert.equal(inventory[SAND],1);
  assert.equal(get(...cell),SAND);assert.equal(details.edges.size,12);
  assert.equal(inventory[SPADE],1);
});
testGame('Spyglass magnification changes the view only. Compass bearings cycle relative to yaw',()=>{
  inventory[SCOPE]=1;equip(SCOPE);settings.thirdPerson=true;
  const before=aim();assert(followCamera(before).showAvatar);
  assert(advanceTool(SCOPE));assert(magnified());assert(!followCamera(aim()).showAvatar);
  assert.deepEqual(aim(),before);assert(advanceTool(SCOPE));assert(followCamera(aim()).showAvatar);
  assert(!advanceTool(COMPASS));inventory[COMPASS]=1;equip(COMPASS);
  assert(compassReading().arrived);assert(advanceTool(COMPASS));
  const first=compassReading();
  assert.equal(first.name,'西の洞窟');assert.equal(first.distance,23);assert(first.angle<0);
  player.yaw+=first.angle;assert(Math.abs(compassReading().angle)<.0001);
  advanceTool(COMPASS);assert.equal(compassReading().name,'風車');
  advanceTool(COMPASS);assert(compassReading().arrived);
});
testGame('New building blocks persist. The lattice has holes, and pink light cannot grant flight',()=>{
  free=true;
  for(const [i,id] of [PARQUET,CLAY,CELADON,LATTICE,STARRY,BLOSSOM_LAMP].entries()){
    assert.equal(installBlock([20+i,45,42],id),'');
  }
  assert(storeGame());restoreGame();
  for(let i=0;i<6;i++)assert.equal(get(20+i,45,42),PARQUET+i);
  assert(!opaque(LATTICE));assert(solid(LATTICE));
  assert.equal(litBlocks.size,1);assert.equal(lights.size,0);
});
testGame('All non-voxel parts can be crafted, equipped, stored and recovered',()=>{
  assert.equal(itemIds.filter(isPart).length,25);
  assert.equal(recipes.filter(([id])=>isPart(id)).length,25);
  assert(make(recipes.find(([id])=>id===CHEST)));
  assert.equal(installBlock([63,26,86],CHEST),'');
  const key=index(63,26,86);
  for(const r of recipes.filter(([id])=>isPart(id))){
    for(const gear of requires[r[0]]||[])inventory[gear]=1;
    const [id,count,materials]=r;
    assert(!solid(id));
    for(const [m,n] of materials)inventory[m]=n;
    assert(make(r));assert.equal(belt[chosen],id);
    assert.equal(transferStack(key,id,true,true),count);
    assert.equal(inventory[id],0);
    assert(installBlock([64,26,86],id));
  }
  assert(storeGame());restoreGame();
  assert.equal(belt[chosen],THREADED_BAR);
  for(const [id,n] of recipes.filter(([id])=>isPart(id)))assert.equal(transferStack(key,id,false,true),n);
});
testGame('Automatic ground placement selects the far rim or aimed side. Explicit modes lay the panel flat',()=>{
  player.pitch=-Math.atan(1.62/2);
  assert(make(recipes.find(([id])=>id===FENCE)));
  const hit=aim(),p=placement(hit);
  assert.equal(p.key,'2:64:26:86');assert.equal(p.parent,loose);
  assert.equal(placement(hit,1).parent,'B:64:25:86');
  assert.equal(placement(hit,2).key,'1:64:26:86');assert.equal(placement(hit,2).parent,loose);
  for(const [u,v,key] of [[.5,.9,'2:64:26:87'],[.9,.5,'0:65:26:86'],[.5,.1,'2:64:26:86'],[.1,.5,'0:64:26:86']])
    assert.equal(standingPanel(hit,u,v),key);
  assert.equal(installPart(hit).error,'');assert.equal(inventory[FENCE],3);
  assert.equal(installPart(hit).error,faceError);assert.equal(inventory[FENCE],3);
  assert.equal(details.edges.size,0);assert.equal(details.points.size,0);
  details.removeCell([64,25,86]);assert.equal(details.panels.get(p.key).kind,'fence');
});
testGame('A preframed window shares a voxel rail. Conflicts on the last edge cost nothing',()=>{
  player.pitch=-Math.atan(1.62/1.65);
  const cell=[64,25,86],face=gridSide(cell,1,true),slots=squareSlots(face);
  assert(make(recipes.find(([id])=>id===OAK_RAIL)));
  assert.equal(installPart(aim()).key,slots.edges[0]);
  assert.equal(inventory[OAK_RAIL],7);
  assert(make(recipes.find(([id])=>id===WINDOW)));
  assert(make(recipes.find(([id])=>id===OAK_WINDOW)));
  const last=slots.edges[3];
  details.claim(details.edges,last,'iron',loose);
  const before=JSON.stringify(details.serialize()),rev=details.rev;
  assert.equal(installPart(aim(),1).error,slotError);
  assert.equal(JSON.stringify(details.serialize()),before);assert.equal(details.rev,rev);
  assert.equal(inventory[OAK_WINDOW],1);
  details.release(details.edges,last,loose);
  const fitted=installPart(aim(),1);
  assert.equal(fitted.error,'');assert(fitted.merged);
  assert.equal(inventory[OAK_WINDOW],0);assert.equal(details.edges.size,4);
  const line=details.edges.get(slots.edges[0]);
  assert.deepEqual(line.parents,new Set([cellParent(cell),panelParent(face)]));
  assert.equal(details.take(face).edges.filter(Boolean).length,4);
  assert.deepEqual(line.parents,new Set([cellParent(cell)]));
  assert.equal(details.edges.size,1);assert.equal(inventory[OAK_RAIL],3);
  assert(dig(aim()));assert.equal(inventory[OAK_RAIL],4);
});
testGame('A rail aimed at a panel can also belong to the solid behind it or stand free',()=>{
  player.pitch=-Math.atan(1.62/1.65);
  inventory[BOARD]=1;equip(BOARD);
  const face=installPart(aim(),1).key;
  assert.equal(aim().panel,face);
  inventory[STEEL_RAIL]=2;equip(STEEL_RAIL);
  const p=installPart(aim());
  assert.equal(p.parent,panelParent(face));assert.equal(inventory[STEEL_RAIL],1);
  assert(installPart(aim()).error);
  const second=installPart(aim(),1);assert(second.merged&&!second.charge);
  assert.equal(second.parent,'B:64:25:86');
  assert(installPart(aim(),2).merged);assert.equal(inventory[STEEL_RAIL],1);
  assert.equal(details.edges.get(p.key).parents.size,3);
  const kit=details.take(face);
  assert.equal(kit.edges[0],'iron');assert(kit.stock.edges[0]);
  assert.equal(inventory[STEEL_RAIL],1);
  details.removeCell([64,25,86]);assert.deepEqual(details.edges.get(p.key).parents,new Set([loose]));
  assert.equal(inventory[STEEL_RAIL],1);
});
testGame('Face-local pins and switch move on the rack across axes and reload, and refund once',()=>{
  player.pitch=-Math.atan(1.62/2);
  inventory[BARS]=1;equip(BARS);
  const key=installPart(aim()).key;
  player.pitch=-Math.atan(.81/2.5);player.x=64.21;
  assert.equal(aim().panel,key);
  inventory[STEEL_PIN]=1;equip(STEEL_PIN);
  assert(placement(aim(),1).error);
  const pin=installPart(aim());assert.equal(pin.key,squareSlots(key).points[0]);
  assert.equal(pin.parent,panelParent(key));assert.equal(inventory[STEEL_PIN],0);
  inventory[SWITCH]=2;equip(SWITCH);
  const click=installPart(aim());assert.equal(click.error,'');
  assert(Math.abs(click.uv[0]-.21)<1e-6&&Math.abs(click.uv[1]-.81)<1e-6);
  assert(installPart(aim()).error);assert.equal(inventory[SWITCH],1);
  details.take(key);assert.equal(details.points.size,0);
  assert(storeGame());restoreGame();
  const next='0:63:26:85';
  assert.equal(details.reattach(next,0,loose),'');assert.equal(details.rack.length,0);
  assert(storeGame());restoreGame();
  assert.deepEqual(details.panels.get(next).button,click.uv);
  const k=squareSlots(next).points[0];
  assert(details.release(details.points,k,panelParent(next)));
  assert(!details.release(details.points,k,panelParent(next)));
  assert.equal(inventory[STEEL_PIN],1);
  assert(details.removeButton(next));assert(!details.removeButton(next));assert.equal(inventory[SWITCH],2);
});
testGame('A sliding gate stops walking in either direction, protects the player and preserves independent filters',()=>{
  player.pitch=-Math.atan(1.62/2);
  assert(make(recipes.find(([id])=>id===SLIDER)));
  const {key,error}=installPart(aim());
  assert(!error);assert.equal(inventory[SLIDER],0);
  assert.equal(inventory[WOOD],29);assert.equal(inventory[BRICK],23);
  const walk=n=>{for(let i=0;i<n;i++)move(1/120,1,0,0,false);};
  walk(80);assert(player.z>86.30&&player.z<86.35);
  assert(details.allows(key,'water'));assert(details.allows(key,'bullet'));
  assert.equal(changePass(key,'bullet'),'');assert.equal(changePass(key,'person'),'');
  walk(8);assert(blocksBody(key));
  assert.equal(changePass(key,'person'),bodyError);assert(details.allows(key,'person'));
  walk(15);assert(player.z<85.7);assert.equal(changePass(key,'person'),'');
  player.yaw=Math.PI;walk(30);assert(player.z>85.6&&player.z<85.7);
  assert(storeGame());restoreGame();
  assert.deepEqual(details.panels.get(key).pass,{person:false,water:true,bullet:false,air:false});
});
testGame('Editor and free placements never create inventory. Unheld, obstructed or distant parts cannot be spent',()=>{
  player.pitch=-Math.atan(1.62/2);
  equip(OAK_PIN);assert(installPart(aim()).error);
  free=true;const pin=installPart(aim());assert(!pin.error);
  free=false;details.removeCell([64,25,86]);assert.equal(inventory[OAK_PIN],0);
  const key='2:64:26:86',kit=panelKit('board','wood');kit.button=[.5,.5];
  assert.equal(details.attach(key,kit),'');
  assert(details.removeButton(key));assert.equal(inventory[SWITCH],0);
  assert(details.release(details.edges,squareSlots(key).edges[0],panelParent(key)));
  assert.equal(inventory[OAK_RAIL],0);
  inventory[SWITCH]=1;equip(SWITCH);assert(installPart(aim()).error);
  assert.equal(inventory[SWITCH],1);
  inventory[WINDOW]=1;equip(WINDOW);player.z=87.15;
  assert.equal(installPart({x:64,y:25,z:86,adj:[64,26,86],distance:0}).error,bodyError);
  assert.equal(inventory[WINDOW],1);
  assert(!slotInReach('3:64:27:80','points'));
  assert(slotInReach('2:64:27:81','panels'));
  assert(slotInReach('2:64:27:80','edges'));
});
testGame('Five sushi types and tofu walk on real floors. Aiming is occluded by panels and blocks',()=>{
  assert.deepEqual([...new Set(foodActors.map(o=>o.kind))].sort(),['egg','roe','salmon','shrimp','tofu','tuna']);
  for(const o of foodActors){assert(!o.gone);assert(foodFloor(o.node));}
  player.pitch=-.50;
  const tuna=foodActors[0],z=tuna.z;
  assert.equal(foodTarget(),tuna);
  for(let i=0;i<60;i++)tickFood(1/60,foodTarget());
  assert(tuna.z>z+.9);assert.equal(foodTarget(),tuna);
  settings.thirdPerson=true;assert.equal(foodTarget(),tuna);
  const k='2:64:26:87';
  assert.equal(details.attach(k,panelKit('board')),'');
  assert.equal(foodTarget(),null);details.take(k);
  put(64,26,87,ROCK);assert.equal(foodTarget(),null);
  put(64,26,87,AIR);assert.equal(foodTarget(),tuna);
});
testGame('A pet responds after three strokes, waits, follows and keeps its bond after reload',()=>{
  const tuna=foodActors[0];
  positionFood(tuna,[64,26,86]);
  for(let i=1;i<=3;i++){interactFood(tuna);assert.equal(tuna.bond,i);}
  assert.equal(tuna.stay,false);assert.equal(foodEffects.length,3);
  interactFood(tuna);assert(tuna.stay);
  player.z=91.5;
  for(let i=0;i<45;i++)tickFood(.05,null);
  assert.equal(tuna.z,86.5);assert(storeGame());
  restoreGame();const pet=foodActors[0];
  assert(pet.stay);assert.equal(pet.bond,3);
  interactFood(pet);assert(!pet.stay);
  for(let i=0;i<80;i++)tickFood(.05,null);
  assert(foodDistance(pet)<1.8);assert(pet.z>89.5);
});
testGame('Followers find a detour, respect sliding gates, and cross a one-block step but not a wall',()=>{
  const o=foodActors[0];foodActors.splice(1);o.bond=3;
  positionFood(o,[64,26,86]);
  const k='2:64:26:87';
  details.attach(k,panelKit('slider'));
  assert(!foodStep(o.node,[64,26,87]));
  assert.notEqual(chaseStep(o)[0],64);
  changePass(k,'person');assert(foodStep(o.node,[64,26,87]));
  assert.deepEqual(chaseStep(o),[64,26,87]);
  o.to=chaseStep(o);tickFood(.03,null);
  changePass(k,'person');tickFood(.02,null);
  assert.equal(o.z,86.5);
  for(let i=0;i<60;i++){
    tickFood(.05,null);assert(!(Math.abs(o.x-64.5)<.48&&Math.abs(o.z-87)<.4));
  }
  assert(foodDistance(o)<1.8);
  put(65,26,86,BRICK);assert(foodStep([64,26,86],[65,27,86]));
  put(65,27,86,BRICK);assert(!foodStep([64,26,86],[65,28,86]));
  put(65,27,86,AIR);put(64,27,86,BRICK);assert(!foodStep([64,26,86],[65,27,86]));
});
testGame('Eating requires the same sushi for the entire hold. The meal boosts speed and expires',()=>{
  const [a,b,,tofu]=foodActors;
  assert(!beginBite(tofu));assert(beginBite(a));assert(!advanceBite(.5,a));
  assert(!advanceBite(.5,b));assert(!a.gone&&!b.gone&&!bite);
  assert(beginBite(a));clearBite();assert(!advanceBite(1,a));assert(!mealTime);
  for(let n=0;n<3;n++)interactFood(a);
  assert(beginBite(a));assert(advanceBite(.86,a));
  assert(!bite&&a.gone===35&&a.bond===0);assert(!beginBite(a));assert.equal(mealTime,30);
  const before=player.z;move(1/120,1,0,0,false);
  assert(Math.abs(before-player.z-4.75*1.4/120)<1e-7);
  assert(storeGame());restoreGame();
  assert(foodActors[0].gone>34&&mealTime>29);
  for(let n=0;n<3601;n++)move(1/120,0,0,0,false);
  assert.equal(mealTime,0);
  foodActors[0].gone=.01;tickFood(.1,null);
  assert(!foodActors[0].gone&&foodActors[0].bond===0);
});
testGame('Armed tofu warns, saves the fuse, then knocks the player back without terrain damage',()=>{
  const tofu=foodActors[3];
  positionFood(tofu,[65,26,87]);
  const untouched=blocks.slice();
  assert(tickFood(.1,null));assert(tofu.fuse>2&&tofu.fuse<2.6);
  const remain=tofu.fuse;
  assert(!armTofu(tofu));assert.equal(tofu.fuse,remain);assert(!knockX);
  assert(storeGame());restoreGame();
  assert.equal(foodActors[3].fuse,remain);
  for(let n=0;n<24;n++)tickFood(.1,null);
  assert(!foodActors[3].gone);tickFood(.11,null);
  assert(foodActors[3].gone);assert(knockX<0&&knockZ>0&&player.vy>0);
  assert(foodEffects.some(e=>e.kind==='burst'));
  for(let n=0;n<35;n++)move(1/120,0,0,0,false);
  assert(player.y>26.8&&player.x<63.8&&player.z>89.2);
  assert.deepEqual(blocks,untouched);assert.equal(changes.size,0);
});
testGame('Walls shield against tofu. Distance, panel filters, chain ignition and respawn',()=>{
  const a=foodActors[3],b=foodActors[6];
  positionFood(a,[64,26,87]);positionFood(b,[63,26,87]);
  const barrier='2:64:26:88';details.attach(barrier,panelKit('fence'));
  tickFood(.1,null);assert(!a.fuse);assert(!foodVisible(a));
  assert(!tofuBlast(a));assert(!knockZ);assert(b.fuse>0);
  assert(!details.allows(barrier,'person'));assert(details.allows(barrier,'water'));
  assert(details.allows(barrier,'bullet'));
  positionFood(b,[64,26,94]);assert(!tofuBlast(b));assert(!knockX&&!knockZ);
  player.x=58;player.z=88;a.gone=.05;tickFood(.06,null);
  assert(!a.gone&&!a.fuse&&foodFloor(a.node));
});
testGame('Old saves acquire walkers. Invalid walker records cannot bypass floors, restore a bite or arm a sushi',()=>{
  assert(storeGame());
  const save=JSON.parse(localStorage.getItem(SAVE_KEY));delete save.food;
  localStorage.setItem(SAVE_KEY,JSON.stringify(save));restoreGame();
  assert.equal(foodActors.length,foodHomes.length);assert(!mealTime);
  assert(beginBite(foodActors[0]));
  loadFood({mealTime:-2,list:[{kind:'tuna',node:[3,63,2],to:[0,444,0],bond:77,fuse:1,stay:true}]});
  assert(!bite&&!mealTime);assert(!foodActors[0].fuse);assert(foodActors[0].bond<=3);
  assert(!foodActors[0].gone&&foodFloor(foodActors[0].node));
});
testGame('New materials place, persist, and emit light without counting as objective lights',()=>{
  for(let t=REEL;t<=STAR_LAMP;t++){
    inventory[t]=1;
    assert.equal(installBlock([42+t-REEL,50,60],t),'');
    assert.equal(inventory[t],0);
  }
  assert(storeGame());restoreGame();
  for(let t=REEL;t<=STAR_LAMP;t++)assert.equal(get(42+t-REEL,50,60),t);
  assert(!opaque(LENS)&&solid(LENS));
  assert.equal(litBlocks.size,3);assert.equal(lights.size,0);
  assert(!solid(CHILLER)&&!solid(SUSHI_BELL));
});
testGame('Bell calls wild sushi on foot, honours stay and cannot tame them',()=>{
  equip(SUSHI_BELL);
  assert.equal(useCreatureTool(SUSHI_BELL),0);
  inventory[SUSHI_BELL]=1;
  const [wild,pet,far,tofu]=foodActors;
  positionFood(wild,[64,26,84]);pet.bond=3;pet.stay=true;positionFood(far,[64,26,101]);
  assert(useCreatureTool(SUSHI_BELL)>0);
  assert(wild.call===10&&!pet.call&&!tofu.call&&!far.call);
  assert.equal(wild.z,84.5);
  for(let i=0;i<15;i++)tickFood(.1,wild);
  assert(wild.z>84.5);assert.equal(wild.bond,0);
  const left=wild.call;assert(storeGame());restoreGame();
  assert.equal(foodActors[0].call,left);
  for(let i=0;i<100;i++)tickFood(.1,null);
  assert(!foodActors[0].call&&!foodActors[0].bond);
  assert.equal(inventory[SUSHI_BELL],1);
});
testGame('Chiller requires line of sight, cancels a fuse and delays chain ignition for 12 seconds',()=>{
  const a=foodActors[3],b=foodActors[6];
  positionFood(a,[64,26,87]);positionFood(b,[64,26,95]);
  equip(CHILLER);inventory[CHILLER]=1;assert(armTofu(a));
  const barrier='2:64:26:88';details.attach(barrier,panelKit('fence'));
  assert.equal(useCreatureTool(CHILLER),0);assert(a.fuse);
  details.restore(null);assert.equal(useCreatureTool(CHILLER),1);
  assert.equal(a.chill,12);assert(!a.fuse&&!b.chill);assert(!armTofu(a));
  positionFood(b,[63,26,87]);tofuBlast(b);assert(!a.fuse);
  assert(storeGame());restoreGame();
  const saved=foodActors[3];assert.equal(saved.chill,12);
  for(let n=0;n<119;n++)tickFood(.1,null);
  assert(!saved.gone&&!saved.fuse&&saved.chill>0);
  tickFood(.14,null);assert(!saved.chill&&saved.fuse>0);
  assert.equal(inventory[CHILLER],1);
});
testGame('All natural sources in the tree exist on a new island and feed recipes',()=>{
  const {rows,natural}=production;
  assert.equal(natural.length,60);
  for(const id of natural){
    const [where,x,y,z]=rows[id].site;
    assert(where&&rows[id].uses.length&&!rows[id].cost);
    assert.equal(get(x,y,z),id);
    assert.equal(get(x,y+1,z),AIR);
  }
});
testGame('Execute every production plan in game, including shared ingredients and surplus',()=>{
  const {rows,plan}=production;
  for(const goal of [...recipes.map(([id])=>id),...processes.keys()])for(const n of [1,2,3,9,99]){
    const {raw,steps,order,stock,tools}=plan(rows,goal,n);
    for(let x=61;x<61+hearths.length;x++)setBlock(x,27,88,AIR);
    for(let x=61;x<=67;x++)setBlock(x,27,89,AIR);
    inventory.fill(0);
    for(const [id,qty] of Object.entries(raw)){
      assert(itemGroups[0][1].includes(+id)||production.forage.includes(+id));
      inventory[id]=qty;
    }
    for(const id of order){
      if(processes.has(id)){
        const {station,seconds,output}=processes.get(id);
        assert(inventory[station]>0,rows[station].name);
        const d={id:station};
        if(station===OIL_RIG){
          // Start with fresh fields for every independent shopping list.
          for(const field of oilFields.values())field.left=field.capacity;
          for(let k=0;k<steps[id];k++){
            const field=nearestOil(spawn);assert(field);
            Object.assign(d,{x:field.x,y:field.y,z:field.z});
            runGatherer(d,seconds);assert.equal(d.parcel,CRUDE);
            inventory[d.parcel]++;d.parcel=0;
          }
        }else{
          assert(setOrder(d,id));
          for(let k=0;k<steps[id];k++){
            assert(supplyOrder(d,1));runOrder(d,seconds);
            assert.equal(d.job.ready,output);collectOrder(d);
          }
        }
        continue;
      }
      const recipe=recipes.find(([t])=>t===id);
      for(let k=0;k<steps[id];k++)assert(make(recipe),rows[id].name);
      if(tools.includes(id)&&village.stations.has(id)){
        const x=61+[...village.stations].indexOf(id);
        assert.equal(installBlock([x,27,89],id),'');
      }
      if(tools.includes(id)&&hearths.includes(id)){
        const x=61+hearths.indexOf(id);
        assert.equal(installBlock([x,27,88],id),'');
        equip(IGNITER);assert(heldTool());useNewTool(IGNITER,{x,y:27,z:88,id});
      }
    }
    for(const id of itemIds)assert.equal(inventory[id],(stock[id]||0)+(id===goal?n:0)+(tools.includes(id)&&!hearths.includes(id)&&!village.stations.has(id)?1:0),rows[id].name);
  }
  const bell=plan(rows,SUSHI_BELL,1);
  assert(bell.tools.includes(FORGE));assert(bell.raw[LOG]>1&&bell.raw[IRON_ORE]>=2);
  assert.equal(plan(rows,CHILLER,1).raw[SAND],2);
  assert.equal(plan(rows,STAR_LAMP,1).raw[SAND],3);
});
testGame('Every arrow follows a ballistic arc. A target scores and refunds once, even for gold',()=>{
  Object.assign(player,{y:45,pitch:0,yaw:0});equip(BOW);inventory[BOW]=1;
  for(const y of [45,46])setBlock(64,y,82,TARGET);
  for(const id of ammoIds){
    inventory[id]=1;armArrow(id);
    assert(launch());assert.equal(inventory[id],0);assert.equal(flights.length,1);
    assert.equal(launch(),'');
    tickFrontier(.1);assert(flights[0].p[1]<eyePos()[1]);assert.equal(flights[0].id,id);
    tickFrontier(.4);assert(!flights.length&&bestScore>0);
    assert.equal(inventory[id],1,materials[id][0]);inventory[id]=0;
  }
  assert(launch().includes('矢がありません'));
  storeGame();restoreGame();assert(bestScore&&selectedArrow===ammoIds.at(-1));
  free=true;equip(LAMINATED);launch();tickFrontier(.5);
  assert(ammoIds.every(id=>!inventory[id]));
});
testGame('Shots respect bullet filters, hit switches and cannot close a panel on the player',()=>{
  Object.assign(player,{y:45,pitch:0,yaw:0});
  const key='2:64:46:87',kit=panelKit('fence');kit.button=[.5,.6];details.attach(key,kit);
  const face=details.panels.get(key);setBlock(64,46,84,TARGET);
  equip(BOW);inventory[BOW]=1;inventory[WOOD_ARROW]=3;
  launch();tickFrontier(.4);assert(bestScore>0);
  face.pass.bullet=false;bestScore=0;
  launch();tickFrontier(.4);assert.equal(bestScore,0);assert(!face.pass.person);
  inventory[COPPER_ARROW]=3;armArrow(COPPER_ARROW);face.pass.bullet=true;
  launch();tickFrontier(.4);assert(face.pass.person);
  player.z=87.1;launch();tickFrontier(.4);assert(face.pass.person);
});
testGame('Light, return, fragile and recoverable arrows have distinct impact behaviour',()=>{
  Object.assign(player,{y:45,pitch:0,yaw:0});
  setBlock(64,46,84,ROCK);equip(BOW);inventory[BOW]=1;
  for(const id of [BLACK_ARROW,GOLD_ARROW,LIGHT_ARROW,IRON_ARROW]){
    inventory[id]=1;armArrow(id);launch();tickFrontier(.45);
  }
  assert.equal(landed.length,2);assert.equal(inventory[GOLD_ARROW],1);assert(!inventory[BLACK_ARROW]);
  assert.equal(deviceLights().length,1);storeGame();restoreGame();
  assert.equal(landed.length,2);
  player.z=85.65;tickFrontier(.1);assert.equal(inventory[IRON_ARROW],1);
  tickFrontier(30);assert(!landed.length&&!deviceLights().length);
});
testGame('Ignition tool, fire arrow, ice arrow, distance from station, save and removal',()=>{
  Object.assign(player,{y:45,pitch:0,yaw:0});
  setBlock(64,46,85,CAMP);inventory[FUEL]=10;inventory[IGNITER]=1;equip(IGNITER);
  const recipe=recipes.find(([id])=>id===COAL);
  assert(!make(recipe));assert.equal(inventory[FUEL],10);
  useNewTool(IGNITER,aim());assert(make(recipe));assert.equal(inventory[COAL],4);
  player.x+=5;assert(!make(recipe));player.x-=5;
  inventory[BOW]=inventory[ICE_ARROW]=inventory[FIRE_ARROW]=1;equip(BOW);
  armArrow(ICE_ARROW);launch();tickFrontier(.4);assert(!fires.size&&!litBlocks.size);
  armArrow(FIRE_ARROW);launch();tickFrontier(.4);assert(nearbyFire(CAMP));
  storeGame();restoreGame();assert(nearbyFire(CAMP)&&litBlocks.size===1);
  assert(dig(aim()));assert(!fires.size&&!devices.size&&!litBlocks.size);
});
testGame('Fire and ice hit tofu, whistling attracts sushi to the impact, waiting and tamed sushi survive',()=>{
  const [tuna,pet,,tofu]=foodActors;
  pet.bond=3;pet.stay=true;
  positionFood(tofu,[64,26,86]);positionFood(tuna,[61,26,86]);
  player.pitch=-.5;equip(BOW);inventory[BOW]=inventory[FIRE_ARROW]=inventory[ICE_ARROW]=1;
  armArrow(FIRE_ARROW);launch();tickFrontier(.4);assert(tofu.fuse);
  armArrow(ICE_ARROW);launch();tickFrontier(.4);assert(!tofu.fuse&&tofu.chill===12);
  const p=[61.5,26,88.5];hitArrow({id:WHISTLE_ARROW,p},{});
  assert(!pet.call&&pet.stay&&pet.bond===3);assert.deepEqual(tuna.beacon,p);
  storeGame();restoreGame();assert.deepEqual(foodActors[0].beacon,p);
  tickFood(.1,null);assert(foodActors[0].to);assert.equal(foodActors[0].to[2],87);
});
testGame('Hunting, fishing, bellows, electricity, transfers and resource protection',()=>{
  const a=herd[0];hunt(a,5);assert(inventory[BONE]&&inventory[HIDE]&&inventory[SINEW]&&inventory[ANTLER]);assert(a.gone);
  free=true;hunt(herd[1],5);assert(!inventory[TUSK]);free=false;
  Object.assign(player,{x:64.5,y:45,z:88.5,pitch:-.5});
  setBlock(64,45,86,WATER);inventory[ROD]=1;equip(ROD);
  useNewTool(ROD,null);assert.equal(inventory[FISH],0);assert(bobber);
  tickRod(bobber.wait+.05);useNewTool(ROD,null);assert.equal(inventory[FISH],2);
  useNewTool(ROD,null);assert.equal(inventory[FISH],2);
  setBlock(64,45,86,WIND);setBlock(65,45,86,SENSOR);assert.equal(deviceLights().length,0);
  for(const x of [64,65])details.claim(details.points,gridKey(3,[x,46,86]),'copper',loose);
  details.claim(details.edges,gridKey(0,[64,46,86]),'copper',loose);
  assert.equal(deviceLights().length,1);
  setBlock(64,48,86,ROCK);assert(!deviceLights().length);
  setBlock(64,45,86,TRANSFER);setBlock(68,45,86,TRANSFER);
  setBlock(68,46,86,ROCK);const t={x:64,y:45,z:86,id:TRANSFER};
  assert(useDevice(t).includes('空けて'));assert.equal(player.x,64.5);
  setBlock(68,46,86,AIR);useDevice(t);assert.equal(player.x,68.5);
});
testGame('Tent kit: real panel, rope edge and bone pin persist, detach and refund by original type',()=>{
  const ground={x:64,y:25,z:86,id:GRASS,adj:[64,26,86],distance:2};
  player.pitch=-Math.atan(1.62/2);
  for(const id of [CANVAS_FACE,WEB_FACE,BONE_FACE,MIRROR_FACE]){
    equip(id);inventory[id]=1;
    const p=installPart(ground);assert(!p.error);
    assert.equal(details.allows(p.key,'bullet'),[WEB_FACE,BONE_FACE].includes(id));
    assert(!details.allows(p.key,'person'));details.take(p.key);
  }
  for(const id of [BONE_PIN,ROPE_PIN,CU_PIN,BONE_EDGE,ROPE_EDGE,CU_EDGE,WOOD_SCREW,BOLT,THREADED_BAR]){
    equip(id);inventory[id]=1;
    const p=installPart(ground,1);assert(!p.error);assert(!inventory[id]);
    assert.equal(details[p.group].get(p.key).type,p.type);
    details.release(details[p.group],p.key,p.parent);
    assert.equal(inventory[id],1);
  }
});

testGame('Fuel is consumed once, paused, saved, refilled and depleted',()=>{
  const h={id:CAMP,x:64,y:27,z:86},k=heatKey(h);setBlock(h.x,h.y,h.z,h.id);
  assert(!fireState(h,true));inventory[FUEL]=2;inventory[COAL]=1;
  assert(fireState(h,true));assert(fireState(h,true));assert.equal(inventory[FUEL],1);
  tickFuel(13);fireState(h,false);tickFuel(4);storeGame();restoreGame();
  assert.equal(fuelSeconds.get(k),47);assert(!fires.has(k));
  equip(COAL);useDevice(h);assert.equal(inventory[COAL],0);
  assert(fireState(h,true));assert.equal(fuelSeconds.get(k),227);
  tickFuel(227);assert(!nearbyFire(CAMP)&&!litBlocks.has(k));assert.equal(inventory[FUEL],1);
  fireState(h,true);setBlock(h.x,h.y,h.z,AIR);assert(!fuelSeconds.has(k));
  setBlock(h.x,h.y,h.z,CAMP);free=true;assert(fireState(h,true));assert.equal(inventory[FUEL],0);
});

testGame('Wildfire spreads across faces once, respects panels, water and parents, cools and saves',()=>{
  const at=(x,y=45,z=86)=>({x,y,z,id:WOOD});
  for(const x of [60,61,62,63,64])setBlock(x,45,86,WOOD);
  setBlock(62,46,86,WOOD);setBlock(61,45,87,WOOD);
  setBlock(62,46,85,WATER);
  const wall=gridKey(0,[62,45,86]);
  assert.equal(details.attach(wall,panelKit('fence')),'');
  hitArrow({id:FIRE_ARROW,p:[62,45,86]},at(62));assert(isBurning(at(62)));
  tickSpread(3);storeGame();restoreGame();put(62,46,85,WATER);assert.equal(burning.size,1);
  tickSpread(1.1);assert(isBurning(at(63)));assert.equal(burning.size,2);
  assert(!isBurning(at(61))&&!isBurning(at(62,46))&&!isBurning(at(61,45,87)));
  tickSpread(4.1);assert(isBurning(at(64)));
  tickSpread(4);assert.equal(get(62,45,86),ASH);
  hitArrow({id:ICE_ARROW,p:[63,45,86]},at(63));assert(!burning.size);
  useNewTool(IGNITER,at(60));assert(isBurning(at(60)));useNewTool(IGNITER,at(60));assert(!burning.size);
  details.claim(details.edges,gridKey(0,[60,45,86]),'wood',cellParent([60,45,86]));assert(!kindle(at(60)));
  assert(kindle(at(61)));settings.spread=false;tickSpread(1);assert(!burning.size&&!kindle(at(61)));
  setBlock(61,45,86,CHEST);settings.spread=true;assert(!kindle(at(61)));
});

testGame('Grid requires two copper terminals, follows turns beyond eight cells and disconnects immediately',()=>{
  const source={x:50,y:45,z:85,id:STEAM},lamp={x:64,y:45,z:86,id:SENSOR};
  Object.assign(player,{x:64.5,y:45,z:88.5});inventory[FUEL]=1;
  setBlock(50,45,85,STEAM);setBlock(64,45,86,SENSOR);fireState(source,true);
  const wire=(a,x,z,t='copper')=>details.claim(details.edges,gridKey(a,[x,46,z]),t,loose);
  for(let x=51;x<64;x++)wire(0,x,85);
  wire(2,64,85);wire(2,64,86);wire(0,64,86);wire(0,64,87);wire(2,65,86);
  const pin=x=>gridKey(3,[x,46,x===51?85:86]);
  details.claim(details.points,pin(51),'copper',loose);
  assert(!deviceLights().length);assert(liveEdges.size>10);
  details.claim(details.points,pin(64),'copper',loose);assert.equal(deviceLights().length,1);
  storeGame();restoreGame();assert.equal(deviceLights().length,1);
  const cut=gridKey(0,[54,46,85]);details.release(details.edges,cut,loose);
  assert(!deviceLights().length);wire(0,54,85,'iron');assert(!deviceLights().length);
  details.release(details.edges,cut,loose);wire(0,54,85);assert.equal(deviceLights().length,1);
  tickFuel(61);assert(!deviceLights().length&&!liveEdges.size);
  setBlock(50,45,85,WATERWHEEL);assert(!deviceLights().length);put(49,45,85,WATER);assert.equal(deviceLights().length,1);
  details.release(details.points,pin(51),loose);assert(!deviceLights().length);
});

testGame('Cooking consumes ingredients, requires a nearby fire and the correct pan, and saves effects',()=>{
  const h={id:CAMP,x:64,y:27,z:86};setBlock(h.x,h.y,h.z,h.id);inventory[FUEL]=1;
  const egg=recipes.find(([t])=>t===FRIED_EGG);
  inventory[EGG]=2;inventory[IRON_POT]=1;assert(!make(egg));
  fireState(h,true);assert(!make(egg));inventory[PAN]=1;assert(make(egg));
  assert.equal(inventory[EGG],1);assert.equal(inventory[PAN],1);
  assert(eatDish(FRIED_EGG));assert(!eatDish(FRIED_EGG));assert(mealActive('jump'));
  storeGame();restoreGame();assert.equal(mealTime,35);assert(mealActive('jump'));
  inventory[PUDDING]=1;assert(eatDish(PUDDING));assert.equal(deviceLights().length,1);
  assert(!mealActive('jump'));tickFuel(61);assert(!make(egg));
  assert(!solid(PUDDING)&&!solid(PAN));assert(collectible(PAN));
});

testGame('All thirteen crops plant, grow, reload, harvest once and respect occupied soil and creative mode',()=>{
  const h={x:60,y:45,z:84,id:SOIL,adj:[60,46,84]};
  setBlock(60,45,84,SOIL);assert.equal(Object.keys(plant).length,17);
  for(const id of Object.keys(plant).map(Number)){
    inventory[id]=1;sow(h,id);assert.equal(inventory[id],0);
    assert(cropUnderAim(h));tickCrops(2);harvest(h);assert.equal(inventory[id],0);
    assert(installBlock(h.adj,WOOD));tickCrops(100);harvest(h);harvest(h);assert.equal(inventory[id],3);
  }
  h.id=SOIL_RICH;setBlock(60,45,84,SOIL_RICH);sow(h,RICE);tickCrops(5);storeGame();restoreGame();
  assert.equal(cropUnderAim(h).age,10);put(61,45,84,WATER);tickCrops(14);harvest(h);assert.equal(inventory[RICE],6);
  free=true;sow(h,WHEAT);tickCrops(100);free=false;harvest(h);assert.equal(inventory[WHEAT],3);
  sow(h,WHEAT);dig(h);assert.equal(inventory[WHEAT],3);assert(!cropUnderAim(h));
  setBlock(60,45,84,MAT);storeGame();restoreGame();assert.equal(get(60,45,84),MAT);assert(MAT>255);
});

testGame('All 70 pieces equip in the right slot, layer, save and respect stock, legacy saves and creative mode',()=>{
  const ids=Object.keys(equipment).map(Number);
  assert.equal(ids.length,70);
  for(const id of ids){
    const {slot}=equipment[id];inventory[id]=1;equip(id);assert.equal(wearing(slot),id);
    assert.equal(inventory[id],1);
    if(id!==LEATHER_COAT)assert(!solid(id));
    takeOff(slot);assert.equal(wearing(slot),0);
  }
  const set=[age.bronzeSword,age.bronzeShield,age.woolJacket,age.silkPants,LEATHER_COAT,age.clogs];
  set.forEach(equip);storeGame();restoreGame();
  assert.deepEqual(Object.keys(wearSlots).map(wearing),set);
  assert(kitMultiplier('walk')<1&&kitMultiplier('jump')>1);
  free=true;equip(age.springBoots);free=false;assert.equal(wearing('feet'),age.clogs);
  setBlock(60,45,85,CHEST);const box=index(60,45,85);
  transferStack(box,age.bronzeShield,true,true);assert(!wearing('shield'));
  transferStack(box,age.bronzeShield,false,true);assert(!wearing('shield'));
  loadOutfits([{armor:age.clogs,shield:999,feet:age.flippers}]);assert(!wearing('armor')&&!wearing('shield'));
  loadOutfits(null);assert.equal(wearing('armor'),LEATHER_COAT);takeOff('armor');
  storeGame();restoreGame();assert(!wearing('armor'));
});

testGame('Sword sweep, cooldown, line of sight and nearest-only spear thrust. Fishing yields one fish',()=>{
  Object.assign(player,{x:64.5,y:45,z:88.5,yaw:0,pitch:-.55});
  const [left,right]=herd;positionFood(left,[63,45,86]);positionFood(right,[65,45,86]);
  inventory[age.woodSword]=1;equip(age.woodSword);
  assert.equal(meleeTargets(heldTool()).length,2);
  const initial=equipment[age.woodSword].life;
  assert.equal(toolLife(heldTool()),initial);
  useNewTool(heldTool());useNewTool(heldTool());assert.equal(left.hp,2);assert.equal(right.hp,3);
  assert.equal(toolLife(heldTool()),initial-1); // Multiple hits, then blocked by cooldown.
  tickCounters(.7);setBlock(64,46,87,ROCK);assert.equal(meleeTargets(heldTool()).length,0);
  useNewTool(heldTool());assert.equal(toolLife(heldTool()),initial-1);tickCounters(.7);
  setBlock(64,46,87,AIR);
  const fence='2:64:46:88';details.attach(fence,panelKit('fence'));
  assert(details.allows(fence,'bullet'));assert.equal(meleeTargets(heldTool()).length,0);details.take(fence);
  positionFood(left,[64,45,85]);positionFood(right,[64,45,84]);player.pitch=-.34;
  inventory[age.steelSpear]=1;equip(age.steelSpear);
  const hit=meleeTargets(heldTool());assert.equal(hit.length,1);assert.equal(hit[0].a,left);
  useNewTool(heldTool());assert(left.gone);assert.equal(right.hp,3);
  tickCounters(1);right.gone=1;setBlock(64,45,86,WATER);player.pitch=-.5;
  useNewTool(heldTool());assert.equal(inventory[FISH],1);
  const life=equipment[age.steelSpear].life-2;
  assert.equal(toolLife(heldTool()),life);
  tickCounters(1);useNewTool(heldTool());assert.equal(toolLife(heldTool()),life);
});

testGame('Shield faces the impact, armor works from either side. A missed boar counter has no impulse',()=>{
  Object.assign(player,{x:64.5,y:45,z:88.5,yaw:0,pitch:-.5});
  const boar=herd[1];positionFood(boar,[64,45,86]);
  for(const id of [age.boardShield,LEATHER_COAT,age.woodSword]){inventory[id]=1;equip(id);}
  assert.equal(absorbImpact(boar),.35);player.yaw=Math.PI;assert.equal(absorbImpact(boar),.5);
  assert.equal(toolLife(age.boardShield),equipment[age.boardShield].life-1);
  assert.equal(toolLife(LEATHER_COAT),equipment[LEATHER_COAT].life-2);
  player.yaw=0;useNewTool(heldTool());assert(boar.counter);
  assert(!tickCounters(.6));assert(!knockZ);
  assert(tickCounters(.3).includes('楯'));assert(Math.abs(knockZ-4.2)<.00001);
  knockZ=0;boar.counter=.2;player.z+=1;tickCounters(.3);assert(!knockZ);
  player.z--;boar.counter=.2;setBlock(64,45,87,ROCK);tickCounters(.3);assert(!knockZ);
  const tofu=foodActors.find(o=>o.tofu);positionFood(tofu,[64,45,86]);setBlock(64,45,87,AIR);
  tofuBlast(tofu);const guarded=knockZ;takeOff('shield');takeOff('armor');tofuBlast(tofu);
  assert(guarded>0&&Math.abs(guarded/knockZ-.35)<.00001);
});

testGame('Footwear changes ground speed, jump and swimming. Walking modifiers do not leak into flight',()=>{
  function probe(id,water=false,fly=false){
    takeOff('feet');if(id){inventory[id]=1;equip(id);}
    Object.assign(player,{x:60.5,y:46,z:84.5,fly,grounded:true,yaw:0,vy:0});
    put(60,45,84,SOIL);put(60,46,84,water?WATER:AIR);
    move(.025,1,0,1,false);
    return [84.5-player.z,player.vy];
  }
  assert(probe(age.flippers,true)[0]>probe(0,true)[0]);
  assert(probe(age.flippers)[0]<probe(0)[0]);
  assert(probe(age.springBoots)[1]>probe(0)[1]);
  assert(probe(age.clothShoes)[0]>probe(0)[0]);
  setGameMode(true);
  const airborne=probe(age.clothShoes,false,true);
  assert(player.fly);assert.equal(airborne[1],7);
  assert.deepEqual(airborne,probe(0,false,true));
});
testGame('Husbandry preserves wild lineage through feeding, birth, time and saves until explicit conversion',()=>{
  for(let x=61;x<=69;x++)for(let z=83;z<=88;z++)setBlock(x,44,z,ROCK);
  for(const [i,j,from,to,feed] of [[1,7,1,8,LEAF],[12,14,6,9,FISH]]){
    const a=herd[i],b=herd[j];positionFood(a,[63,45,86]);positionFood(b,[65,45,86]);
    inventory[feed]=10;assert(feedStock(a));assert(!convertStock(a,to));assert(feedStock(b));
    for(let k=0;k<5;k++)assert(feedStock(a));
    assert.equal(a.species,from);assert.equal(a.bond,3);hunt(a,99);assert(!a.gone);
    assert(breedStock(a));assert(!breedStock(a));assert.equal(inventory[feed],1);
    tickHerd(70);assert.equal(herd.at(-1).species,from);assert.equal(herd.at(-1).growth,0);
    orderStock(a,'follow');stockHerd(JSON.parse(JSON.stringify(saveFrontier().herd)));
    assert.equal(herd[i].order,'follow');assert.equal(herd[i].species,from);assert.equal(herd.at(-1).species,from);
    assert(!convertStock(herd[i],10));assert(convertStock(herd[i],to));
    stockHerd(saveFrontier().herd);assert.equal(herd[i].species,to);assert.equal(herd[j].species,from);
  }
  stockHerd([{hp:2,gone:3}]);assert.equal(herd[0].hp,2);assert.equal(herd[7].species,1);
});
testGame('Husbandry gives wool, fresh milk and eggs with a recovery interval',()=>{
  inventory[LEAF]=2;inventory[WHEAT]=3;
  for(const i of [2,3,4])assert(feedStock(herd[i]));
  assert(!collectStock(herd[4]));feedStock(herd[4]);feedStock(herd[4]);assert(convertStock(herd[4],10));
  for(const i of [2,3,4]){assert(collectStock(herd[i]));assert(!collectStock(herd[i]));}
  assert.equal(inventory[FLEECE],1);assert.equal(inventory[EGG],1);assert(mealActive('guard'));
  tickHerd(45);assert(collectStock(herd[2]));
});
testGame('Cart hauls persistent cargo without tunnelling through a fence or duplicating a load',()=>{
  for(let z=82;z<=89;z++)setBlock(64,44,z,ROCK);
  Object.assign(player,{x:64.5,y:45,z:88.5});
  setBlock(64,45,83,CART);const k=index(64,45,83);
  inventory[LOG]=13;assert.equal(transferStack(k,LOG,true,true),13);
  assert(setStockRule(k,LOG,8,20));
  assert(!dig({x:64,y:45,z:83}));assert(hitch(k));rollCart(.02);
  const next=index(64,45,84);assert.equal(hauling.key,next);assert(!boxTotal(k));assert.equal(boxTotal(next),13);
  const gate=gridKey(2,[64,45,85]);assert.equal(details.attach(gate,panelKit('fence'),loose),'');
  rollCart(1);assert.equal(hauling.key,next);
  storeGame();restoreGame();assert.equal(hauling.key,next);assert.equal(boxTotal(next),13);
  assert.deepEqual(saveLimits(),[[next,LOG,8,20]]);
  details.take(gate);setBlock(64,45,85,ROCK);rollCart(.5);assert.equal(hauling.key,next);
  const a=herd[13];positionFood(a,[64,46,85]);inventory[WHEAT]=1;feedStock(a);
  positionFood(a,[64,45,82]);assert(hitch(next,13));positionFood(a,[64,45,87]);
  rollCart(1);assert.equal(hauling.key,index(64,46,85));
  unhitch();assert.equal(a.order,'stay');assert.equal(transferStack(index(64,46,85),LOG,false,true),13);
  assert.equal(inventory[LOG],13);
});
testGame('Rotary axes transmit power only end to end, remember axes, stop on disconnection and incompatible inputs',()=>{
  const part=(x,id)=>{setBlock(x,45,85,id);return devices.get(index(x,45,85));};
  const input=part(61,WIND),a=part(62,AXLE),b=part(63,AXLE),c=part(64,WHEEL);
  turnDrive(.25);assert.equal(c.rpm,60);assert(Math.abs(c.angle-Math.PI/2)<1e-6);
  b.axis=1;turnDrive(.25);assert.equal(a.rpm,60);assert.equal(b.rpm,0);assert.equal(c.rpm,0);
  setBlock(63,46,85,AXLE);const y=devices.get(index(63,46,85));y.axis=1;
  setBlock(63,44,85,WATERWHEEL);setBlock(63,44,86,WATER);solveDrive();assert.equal(y.rpm,45);
  c.hand=20;turnDrive(.25);assert.equal(c.rpm,30);storeGame();restoreGame();
  const out=devices.get(c.key);assert.equal(out.hand,19.75);assert.equal(devices.get(b.key).axis,1);
  devices.get(b.key).axis=0;solveDrive();assert(out.jam);assert.equal(out.rpm,0);
  setBlock(61,46,85,ROCK);solveDrive();assert.equal(out.rpm,30);assert(!out.jam);
  turnDrive(20);assert.equal(out.rpm,0);setBlock(61,46,85,AIR);
  setBlock(63,45,85,AIR);solveDrive();assert.equal(out.rpm,0);
});
testGame('Gears reverse speed by tooth ratio across parallel shafts and preserve it along the same axis',()=>{
  const part=(x,z,id)=>{setBlock(x,45,z,id);return devices.get(index(x,45,z));};
  part(60,85,WIND);const a=part(61,85,PINION),b=part(61,86,BULL_GEAR),c=part(62,86,AXLE),e=part(61,87,PINION);
  turnDrive(.125);assert.equal(a.rpm,60);assert.equal(b.rpm,-30);assert.equal(c.rpm,-30);assert.equal(e.rpm,60);
  assert(Math.abs(b.angle*2+a.angle)<1e-7);
  c.axis=2;solveDrive();assert.equal(c.rpm,0);b.axis=1;solveDrive();assert.equal(e.rpm,0);
  b.axis=0;part(61,87,BULL_GEAR);solveDrive();assert(b.jam);assert.equal(a.rpm,0);
  setBlock(61,45,87,AIR);const small=part(61,86,PINION);solveDrive();assert.equal(small.rpm,0);
  const big=part(61,85,BULL_GEAR);solveDrive();assert.equal(small.rpm,-120);assert.equal(big.rpm,60);
  part(60,86,WIND);solveDrive();assert(big.jam);assert.equal(small.rpm,0);
  setBlock(60,45,86,AIR);solveDrive();assert.equal(small.rpm,-120);
});
testGame('Machine batches pause, persist, resume and pay exactly once; no progress with wrong speed or missing stock',()=>{
  setBlock(62,45,86,WHEEL);setBlock(63,45,86,AXLE);setBlock(64,45,86,MILL);
  const k=index(64,45,86),crank=()=>devices.get(index(62,45,86)),mill=()=>devices.get(k);
  inventory[WHEAT]=5;crank().hand=20;turnDrive(7);assert.equal(bins(mill()).work,0);
  assert.equal(feedMachine(mill(),true),4);assert.equal(inventory[WHEAT],1);
  turnDrive(3);assert.equal(mill().bin.work,1.5);assert(!dig(mill()));
  setBlock(63,45,86,AIR);turnDrive(3);assert.equal(mill().bin.work,1.5);
  storeGame();restoreGame();assert.equal(mill().bin.stock,4);assert.equal(mill().bin.work,1.5);
  setBlock(63,45,86,WIND);turnDrive(1);assert.equal(machineState(mill()),'減速が必要');
  setBlock(63,45,86,AXLE);turnDrive(3);assert.equal(mill().bin.ready,4);assert.equal(mill().bin.stock,2);
  assert.equal(unloadMachine(mill(),true),2);assert(!dig(mill()));
  assert.equal(unloadMachine(mill()),4);assert.equal(unloadMachine(mill()),0);assert.equal(inventory[FLOUR],4);
  assert.equal(inventory[WHEAT],3);assert(dig(mill()));
});
testGame('Powered mill accepts a geared input, stops on conflict and runs from a copper-fed motor',()=>{
  const add=(x,z,id)=>{setBlock(x,45,z,id);return devices.get(index(x,45,z));};
  add(50,85,WIND);const m=add(60,85,MOTOR);
  add(61,85,PINION);add(61,86,BULL_GEAR);const mill=add(62,86,MILL);
  for(let x=51;x<60;x++)details.claim(details.edges,gridKey(0,[x,46,85]),'copper',loose);
  for(const x of [51,60])details.claim(details.points,gridKey(3,[x,46,85]),'copper',loose);
  inventory[WHEAT]=2;feedMachine(mill);turnDrive(2);
  assert.equal(m.rpm,60);assert.equal(mill.rpm,-30);assert.equal(mill.bin.work,1);
  const cut=gridKey(0,[53,46,85]);details.release(details.edges,cut,loose);turnDrive(3);
  assert.equal(mill.bin.work,1);assert.equal(m.rpm,0);
  details.claim(details.edges,cut,'copper',loose);add(63,86,WIND);turnDrive(4);
  assert(mill.jam);assert.equal(mill.bin.work,1);add(63,86,AIR);turnDrive(4);assert.equal(mill.bin.ready,4);
});
testGame('Spinning and weaving exchange goods via storage; sawmill speed and finite buffers are enforced',()=>{
  const add=(x,y,id)=>{setBlock(x,y,85,id);return devices.get(index(x,y,85));};
  const box=y=>{add(62,y,CHEST);return index(62,y,85);};
  const input=box(47),pass=box(45),output=box(43);
  const spin=add(62,46,SPINNER),loom=add(62,44,LOOM);
  add(61,46,WIND);add(60,44,WIND);add(61,44,AXLE);
  inventory[COTTON]=2;transferStack(input,COTTON,true,true);
  turnDrive(4);assert.equal(boxTotal(input),2);
  bins(spin).auto=bins(loom).auto=true;
  for(let i=0;i<22;i++)turnDrive(1);
  assert.equal(boxTotal(input),0);assert.equal(chests.get(pass)[COTTON_YARN],1);assert.equal(chests.get(output)[CLOTH],9);
  const saw=add(66,44,SAWMILL);add(65,44,WHEEL).hand=20;inventory[LOG]=40;
  assert.equal(feedMachine(saw,true),32);turnDrive(1);assert.equal(machineState(saw),'増速が必要');
  add(65,44,WIND);turnDrive(200);assert.equal(saw.bin.ready,192);assert.equal(saw.bin.stock,0);
  assert.equal(feedMachine(saw),1);turnDrive(10);assert.equal(saw.bin.work,0);assert.equal(saw.bin.stock,1);
});
testGame('Hand winding and steam expiry stop production exactly at the cutoff',()=>{
  setBlock(61,45,84,WHEEL);setBlock(62,45,84,MILL);inventory[WHEAT]=4;
  const mill=devices.get(index(62,45,84));feedMachine(mill,true);
  devices.get(index(61,45,84)).hand=1.5;turnDrive(10);
  assert.equal(mill.bin.work,.75);assert.equal(mill.rpm,0);
  setBlock(61,45,84,STEAM);setBlock(62,45,84,SAWMILL);
  const k=index(61,45,84),saw=devices.get(index(62,45,84));inventory[LOG]=1;feedMachine(saw);
  fuelSeconds.set(k,.01);fireState(devices.get(k),true);tickFrontier(.1);
  assert(Math.abs(saw.bin.work-.015)<.00001);assert.equal(saw.rpm,0);
});
testGame('Iron plate always needs a live forge within reach, including a legacy recipe request',()=>{
  const r=recipes.find(([id])=>id===IRON);
  const old=[IRON,4,[[IRON_ORE,2],[ROCK,1]]];
  inventory[IRON_ORE]=2;inventory[ROCK]=1;inventory[FUEL]=1;
  assert(!make(old));assert(!make(r));
  for(const [id,n] of r[2])inventory[id]=n;
  const h={x:64,y:26,z:86,id:FORGE};
  for(const id of requires[IRON])if(id!==FORGE)inventory[id]=1;
  assert(!make(r));setBlock(h.x,h.y,h.z,h.id);assert(!make(r));
  assert(fireState(h,true));player.x+=6;assert(!make(r));player.x-=6;
  fireState(h,false);assert(!make(r));
  assert.equal(inventory[IRON],0);assert(fireState(h,true));assert(!make(old));assert(make(r));assert.equal(inventory[IRON],4);
  for(const [id] of r[2])assert.equal(inventory[id],0);
});
testGame('Ironworks tatara heats, accepts hand blast, pauses without fuel and refunds only unfinished batches',()=>{
  const k=index(61,45,80),getF=()=>devices.get(k);setBlock(61,45,80,TATARA);
  inventory[IRON_SAND]=6;inventory[COAL]=3;inventory[FUEL]=1;
  assert.equal(loadHeat(getF(),'bloom',true),3);assert.equal(inventory[IRON_SAND],0);
  assert.equal(loadHeat(getF(),'bogus'),0);assert(!dig(getF()));
  tickHeat(50);assert.equal(getF().heat.temperature,0);assert(fireState(getF(),true));
  getF().heat.air=15;tickHeat(15);assert.equal(getF().heat.progress,9.5);
  tickHeat(3);assert.equal(getF().heat.ready,3);assert.equal(getF().heat.left,2);
  fireState(getF(),false);tickHeat(10);assert.equal(getF().heat.progress,.5);
  storeGame();restoreGame();assert.equal(getF().heat.progress,.5);
  assert.equal(emptyHeat(getF(),true),2);assert.equal(inventory[IRON_SAND],4);assert.equal(inventory[COAL],2);
  assert(!dig(getF()));assert.equal(emptyHeat(getF()),3);assert(!emptyHeat(getF()));assert(dig(getF()));
});
testGame('Ironworks smelter accepts both ore and bloom, requires a mallet for plates and never refunds finished steel',()=>{
  const {rows,plan}=production;
  const route=plan(rows,IRON,4);assert(route.tools.includes(TATARA)&&route.tools.includes(FORGE));
  assert(route.raw[IRON_SAND]&&route.raw[IRON_ORE]);
  setBlock(63,45,81,FORGE);const d=devices.get(index(63,45,81));
  inventory[FUEL]=2;inventory[KERA]=2;inventory[COAL]=2;inventory[IRON_ORE]=2;
  assert(fireState(d,true));assert(loadHeat(d,'bloomIron'));assert(!loadHeat(d,'iron'));
  tickHeat(19);assert.equal(emptyHeat(d),4);
  assert(!loadHeat(d,'plates'));inventory[MALLET]=1;assert(loadHeat(d,'plates'));
  tickHeat(8);assert.equal(emptyHeat(d),5);
  assert(loadHeat(d,'steel'));tickHeat(14);assert(!emptyHeat(d,true));assert.equal(emptyHeat(d),5);
  assert(loadHeat(d,'iron'));tickHeat(10);assert.equal(emptyHeat(d),5);assert(!inventory[COAL]);
});
testGame('Ironworks blast furnace waits for air after heating and conserves charge on a fuel cutoff',()=>{
  setBlock(65,45,80,BLAST);const d=devices.get(index(65,45,80));
  inventory[IRON_ORE]=3;inventory[LIME]=1;inventory[COAL]=2;inventory[FUEL]=1;
  assert(loadHeat(d,'pig'));assert(fireState(d,true));tickHeat(23);assert.equal(heatStatus(d),'送風待ち');
  d.heat.air=4;tickHeat(9);assert.equal(d.heat.progress,6);assert.equal(heatStatus(d),'送風待ち');
  fuelSeconds.set(d.key,.05);d.heat.air=15;tickFrontier(.1);
  assert(Math.abs(d.heat.progress-6.075)<1e-8);assert(!heatSource(d));assert(!emptyHeat(d));
  inventory[FUEL]=1;fireState(d,true);tickHeat(6);assert.equal(emptyHeat(d),7);assert(!emptyHeat(d,true));
});
testGame('Ironworks converter blows pig iron into billets and hot forge finishes the same stock',()=>{
  setBlock(63,45,83,CONVERTER);setBlock(64,45,83,FORGE);
  const d=devices.get(index(63,45,83)),f=devices.get(index(64,45,83));
  inventory[FUEL]=2;inventory[PIG_IRON]=3;inventory[SCRAP]=1;inventory[LIME]=1;
  assert(!loadHeat(f,'refine'));assert(loadHeat(d,'refine'));fireState(d,true);fireState(f,true);
  tickHeat(20);assert.equal(heatStatus(d),'送風待ち');d.heat.air=15;tickHeat(8);
  assert.equal(emptyHeat(d),5);assert.equal(loadHeat(f,'billetSteel',true),2);
  tickHeat(16);assert.equal(emptyHeat(f),8);assert.equal(inventory[BILLET],1);
});
testGame('Ironworks electric furnace runs only on a complete live copper circuit and melts scrap without charcoal',()=>{
  setBlock(52,45,85,WIND);setBlock(60,45,85,EAF);
  const k=index(60,45,85),arc=()=>devices.get(k);
  inventory[FUEL]=1;inventory[COAL]=1;inventory[SCRAP]=6;
  assert(!fireState(arc(),true));assert(loadHeat(arc(),'arcSteel'));tickHeat(30);
  assert.equal(arc().heat.temperature,0);
  for(let x=53;x<60;x++)details.claim(details.edges,gridKey(0,[x,46,85]),'copper',loose);
  for(const x of [53,60])details.claim(details.points,gridKey(3,[x,46,85]),'copper',loose);
  tickHeat(20);assert.equal(arc().heat.progress,3);
  const cut=gridKey(0,[55,46,85]);details.release(details.edges,cut,loose);
  tickHeat(40);assert.equal(arc().heat.progress,3);assert.equal(heatStatus(arc()),'未通電');
  storeGame();restoreGame();details.claim(details.edges,cut,'copper',loose);tickHeat(22);
  assert.equal(emptyHeat(arc()),2);assert.equal(inventory[STEEL],2);
  assert.equal(inventory[FUEL],1);assert.equal(inventory[COAL],1);
  // Recasting utensils should cost at least the three plates made from one iron lump at a powered hammer.
  inventory[IRON_POT]=1;assert(!loadHeat(arc(),'arcPot'));assert.equal(inventory[IRON_POT],1);
  inventory[PAN]=3;assert(!loadHeat(arc(),'arcPan'));assert.equal(inventory[PAN],3);
  inventory[PAN]=4;assert(loadHeat(arc(),'arcPan'));tickHeat(6);assert.equal(emptyHeat(arc()),1);assert(!inventory[PAN]);
});
testGame('Ironworks bellows need speed and face adjacency, hammer needs a lit forge and switches stock safely',()=>{
  const add=(x,z,id)=>{setBlock(x,45,z,id);return devices.get(index(x,45,z));};
  add(61,83,WIND);const fan=add(62,83,BLOWER),blast=add(62,84,BLAST),stove=add(63,84,FORGE);
  inventory[FUEL]=3;fireState(blast,true);fireState(stove,true);
  inventory[IRON_ORE]=3;inventory[COAL]=2;inventory[LIME]=1;loadHeat(blast,'pig');
  solveDrive();assert(airSource(blast));assert(!airSource(stove));assert.equal(blowerLabel(fan),'1基に送風中');
  tickHeat(12);assert.equal(blast.heat.progress,6);
  fan.axis=2;solveDrive();tickHeat(10);assert(!airSource(blast));assert.equal(blast.heat.progress,6);
  fan.axis=0;solveDrive();tickHeat(5);assert.equal(emptyHeat(blast),7);
  add(65,85,WIND);add(64,85,AXLE);const press=add(63,85,POWER_HAMMER);
  inventory[FE]=2;assert.equal(feedMachine(press),2);assert(!switchHammer(press));
  fireState(stove,false);turnDrive(10);assert.equal(press.bin.work,0);
  fireState(stove,true);turnDrive(5);assert.equal(unloadMachine(press),6);assert.equal(inventory[IRON],6);
  assert(switchHammer(press));inventory[BILLET]=2;feedMachine(press);turnDrive(3);
  storeGame();restoreGame();const loaded=devices.get(press.key);assert(loaded.billet);assert.equal(loaded.bin.work,3);
  turnDrive(3);assert.equal(unloadMachine(loaded),6);assert.equal(inventory[STEEL],6);
});
testGame('Ironworks pottery wheel, bisque, glaze, functional dishes and full storage jar survive reload',()=>{
  setBlock(61,45,84,WIND);setBlock(62,45,84,POTTER_WHEEL);
  const wheel=devices.get(index(62,45,84));inventory[MUD]=1;feedMachine(wheel);turnDrive(3);
  assert.equal(unloadMachine(wheel),4);
  setBlock(63,45,85,KILN);const kiln=devices.get(index(63,45,85));
  inventory[FUEL]=1;fireState(kiln,true);assert.equal(loadHeat(kiln,'bisque',true),2);tickHeat(25);
  assert.equal(emptyHeat(kiln),6);assert(!loadHeat(kiln,'bowl'));inventory[GLAZE]=1;
  assert(loadHeat(kiln,'bowl'));tickHeat(9);assert.equal(emptyHeat(kiln),2);
  const k=index(65,45,84);setBlock(65,45,84,STORAGE_JAR);assert.equal(transferStack(k,BOWL,true,true),2);
  assert(!dig({x:65,y:45,z:84}));storeGame();restoreGame();assert.equal(transferStack(k,BOWL,false,true),2);
  Object.assign(player,{x:64.5,y:45,z:88.5});
  inventory[age.teaCup]=2;inventory[SOUP]=1;inventory[FRIED_EGG]=1;
  setBlock(64,45,87,BOWL);assert(eatDish(SOUP));assert.equal(mealTime,30);
  assert(eatDish(age.teaCup));assert.equal(mealTime,40);
  setBlock(64,45,87,TEACUP);assert(eatDish(age.teaCup));assert.equal(mealTime,60);
  setBlock(64,45,87,PLATE);assert(eatDish(FRIED_EGG));assert.equal(mealTime,52.5);
});
testGame('Workshop worm mesh is reversible, orthogonal and independent of placement order',()=>{
  const add=(x,y,id,axis=0)=>{setBlock(x,y,81,id);const d=devices.get(index(x,y,81));d.axis=axis;return d;};
  const wheel=add(63,46,PINION,2),w=add(63,45,WORM);add(62,45,WIND);
  solveDrive();assert.equal(w.rpm,60);assert.equal(wheel.rpm,5);
  wheel.axis=0;solveDrive();assert.equal(wheel.rpm,0);
  const big=add(63,46,BULL_GEAR,2);solveDrive();assert.equal(big.rpm,2.5);
  const other=add(63,44,PINION,2);solveDrive();assert.equal(other.rpm,-5);
});
testGame('Workshop screw pitch and travel survive reload, jack cannot crush or shift a chest',()=>{
  const add=(x,id)=>{setBlock(x,45,83,id);return devices.get(index(x,45,83));};
  add(62,WIND);const feed=add(63,LEAD_SCREW),jack=add(64,JACK);
  screwSetting(feed).pitch=1;setBlock(64,46,83,CHEST);
  turnDrive(10);assert.equal(feed.feed.travel,10);assert.equal(get(64,46,83),CHEST);assert(jack.obstacle);
  setBlock(64,46,83,WOOD);setBlock(64,47,83,ROCK);turnDrive(10);assert.equal(get(64,46,83),WOOD);
  setBlock(64,47,83,AIR);turnDrive(10);assert.equal(get(64,47,83),WOOD);assert.equal(get(64,46,83),AIR);
  assert(storeGame());restoreGame();
  const f=devices.get(feed.key),j=devices.get(jack.key);
  assert.equal(f.feed.travel,30);assert(j.feed.raised);j.feed.reverse=f.feed.reverse=true;
  turnDrive(10);assert.equal(f.feed.travel,20);assert.equal(get(64,46,83),WOOD);assert.equal(get(64,47,83),AIR);
});
testGame('Workshop water screw needs a permeable intake and powers only nearby crops',()=>{
  setBlock(62,45,82,WIND);setBlock(63,45,82,SCREW_PUMP);setBlock(63,44,82,WATER);
  const d=devices.get(index(63,45,82)),c={x:65,y:47,z:82};
  solveDrive();assert(pumping(d));assert.equal(cropRate(c),1.5);assert.equal(cropRate({...c,y:48}),1);
  const key=gridSide([63,45,82],1,false);
  details.panels.set(key,{pass:{water:false}});assert(!pumping(d));assert.equal(cropRate(c),1);
  details.panels.get(key).pass.water=true;assert(pumping(d));
  setBlock(62,45,82,AIR);solveDrive();assert.equal(cropRate(c),1);
});
testGame('Workshop oil press and machine tools consume stock only at completion',()=>{
  for(const id of [OIL_PRESS,LATHE,DRILL_PRESS,MILLING]){
    const d={id,rpm:60},p=processing[id];
    inventory[p.raw]=p.need;assert.equal(feedMachine(d),p.need);
    runMachine(d,p.turns-.5);assert.equal(d.bin.ready,0);runMachine(d,.5);
    assert.equal(unloadMachine(d),p.give);assert.equal(d.bin.stock,0);
  }
});
testGame('Firearms share the bullet filter and target scoring but cannot duplicate a round',()=>{
  Object.assign(player,{y:45,pitch:0,yaw:0});
  const key='2:64:46:87';details.attach(key,panelKit('fence'));setBlock(64,46,84,TARGET);
  inventory[MATCH_GUN]=1;equip(MATCH_GUN);assert(fireGun(MATCH_GUN).includes('弾切れ'));assert(!flights.length);
  inventory[SPARK_SHOT]=1;assert(fireGun(MATCH_GUN));assert(!inventory[SPARK_SHOT]);assert(!fireGun(MATCH_GUN));
  tickFrontier(.21);assert(bestScore>0);assert.equal(inventory[SPARK_SHOT],1);assert(!landed.length);
  storeGame();restoreGame();assert(!fireGun(MATCH_GUN));tickFrontier(1.61);
  details.panels.get(key).pass.bullet=false;bestScore=0;
  assert(fireGun(MATCH_GUN));tickFrontier(.25);assert.equal(bestScore,0);assert(!inventory[SPARK_SHOT]);assert(!landed.length);
});
testGame('Firearms five shot lock, cold rounds, free mode and selected ammunition survive changes',()=>{
  Object.assign(player,{y:45,pitch:0,yaw:0});
  inventory[REPEATER]=1;inventory[SPARK_SHOT]=5;equip(REPEATER);
  for(let n=0;n<5;n++){
    assert(fireGun(REPEATER));assert(!fireGun(REPEATER));tickShots(.25);
  }
  assert.equal(flights.length,5);assert.equal(inventory[SPARK_SHOT],0);
  inventory[SPARK_SHOT]=1;inventory[FROST_SHOT]=1;assert.equal(selectRound(true),FROST_SHOT);
  storeGame();restoreGame();assert.equal(chosenRound,FROST_SHOT);assert(!fireGun(REPEATER));
  tickShots(1.75);assert(fireGun(REPEATER));const a=flights.pop(),o={tofu:true,fuse:1,chill:0};
  impactGun(a,{actor:o});assert.equal(o.chill,12);assert(!o.fuse);
  assert.equal(inventory[FROST_SHOT],0);assert.equal(selectRound(),SPARK_SHOT);
  free=true;tickShots(1);assert(fireGun(REPEATER));assert.equal(inventory[SPARK_SHOT],1);
  const pet={species:0,bond:1,hp:3};impactGun(flights.pop(),{actor:pet});assert.equal(pet.hp,3);
});
testGame('Artillery firing, predicted contact, target credit, cooldown and ammunition persistence',()=>{
  const key=index(64,45,86);
  setBlock(64,45,86,FIELD_GUN);setBlock(64,46,78,TARGET);
  const d=devices.get(key),a=train(d),p=previewShell(d);
  assert.equal(p.h.id,TARGET);assert.equal(p.name,materials[TARGET][0]);assert(!firePiece(d));
  inventory[CANNON_BALL]=2;assert(firePiece(d));assert(!firePiece(d));
  assert.equal(inventory[CANNON_BALL],1);tickFrontier(.5);
  assert(bestScore>0);assert.equal(inventory[CANNON_BALL],2);assert(!flights.length);
  a.angle=21;a.yaw=92;a.round=QUARRY_BALL;
  storeGame();restoreGame();assert(!firePiece(d));
  const q=devices.get(key);assert.deepEqual(train(q),{angle:21,yaw:92,wait:2.5,round:QUARRY_BALL});
  free=true;assert(!firePiece(q));tickFrontier(2.51);assert(firePiece(q));assert.equal(inventory[QUARRY_BALL],0);
});
testGame('Artillery arc clears a wall, respects panel filters and cannot leak an impact through a wall',()=>{
  setBlock(64,45,86,FIELD_GUN);const key=index(64,45,86),d=devices.get(key);
  const k=gridSide([64,45,86],2,false),cover=panelKit('fence');
  details.attach(k,cover);details.panels.get(k).pass.bullet=false;
  assert.equal(previewShell(d).h.panel,k);details.panels.get(k).pass.bullet=true;
  for(let y=44;y<49;y++)setBlock(64,y,83,ROCK);
  assert.equal(previewShell(d).h.id,ROCK);
  setBlock(64,45,86,MORTAR);const high=previewShell(devices.get(key));
  assert(high.range>10&&Math.max(...high.path.map(t=>t[1]))>10);
  const wild={species:0,hp:10,x:64.5,y:45,z:82.7},friend={...wild,z:84.6,bond:1};
  herd.splice(0,herd.length,wild,friend);
  impactShell({p:[64.5,45.6,84],v:[0,0,-10],id:CANNON_BALL},{x:64,y:45,z:83,id:ROCK});
  assert.equal(wild.hp,10);assert.equal(friend.hp,10);assert.equal(get(64,45,83),ROCK);
});
testGame('Artillery quarry shells collect only unmodified exposed resources with no paid attachments',()=>{
  const x=64,y=45,z=82,h={x,y,z,id:ROCK};
  put(x,y,z,ROCK);
  for(const [a,b,c] of facesAround)put(x+a,y+b,z+c,IRON_ORE);
  setBlock(x+1,y,z,ROCK);setBlock(x-1,y,z,CHEST);
  const face=gridSide([x,y,z],1,true);
  details.attach(face,panelKit('board'));
  const initial=inventory[IRON_ORE];
  assert.equal(quarryHit(h),4);assert.equal(inventory[IRON_ORE]-initial,3);
  assert.equal(get(x,y+1,z),IRON_ORE);assert.equal(get(x+1,y,z),ROCK);assert.equal(get(x-1,y,z),CHEST);
  assert.equal(quarryHit(h),0);assert.equal(quarryHit({...h,x:x+1}),0);
  assert.equal(quarryHit({panel:face}),0);
});
testGame('Before iron, a waterside settler replenishes clay; filters, power, bins and work survive saving',()=>{
  const k=blocks.findIndex((v,i)=>v===WATER&&blocks[i+1]===AIR);
  assert(k>0);const [x,y,z]=shiftCell(cellAt(k),1);
  const at=[x,y,z],key=index(...at);
  inventory[ROCK]=2;inventory[SOIL]=40;inventory[MUD]=0;
  assert(make(recipes.find(([id])=>id===SETTLER)));
  assert.equal(installBlock(at,SETTLER),'');
  let d=devices.get(key);
  assert.equal(feedMachine(d,true),40);
  const bottom=gridSide(at,1,false);
  assert.equal(details.attach(bottom,panelKit('board')),'');
  turnDrive(10);assert.equal(d.bin.work,0);
  details.panels.get(bottom).pass.water=true;
  turnDrive(3);assert.equal(d.bin.work,1.5);
  assert(!dig(d));assert(storeGame());restoreGame();d=devices.get(key);
  turnDrive(3);assert.equal(d.bin.ready,1);
  d.rpm=60;runMachine(d,2);assert.equal(d.bin.ready,2);
  turnDrive(108);assert.equal(unloadMachine(d),20);assert.equal(inventory[MUD],20);
  assert.equal(unloadMachine(d),0);assert.equal(inventory[SOIL],0);
  assert.equal(production.plan(production.rows,EAF,1).raw[MUD],19);
});
testGame('Assembly shifts overlapping volumes, riders, storage, lit devices, crop, copper and paid attachments, then reloads',()=>{
  const a=[60,44,85],b=[63,45,86];
  for(let x=60;x<=63;x++)for(let z=85;z<=86;z++)setBlock(x,44,z,WOOD);
  const p=[61,45,86],k=index(...p),c=[60,45,86],f=[62,45,86],m=[63,45,86];
  setBlock(...c,CHEST);inventory[IRON]=7;transferStack(index(...c),IRON,true,true);
  setBlock(...p,LIGHT);setBlock(...f,FORGE);inventory[FUEL]=1;assert(fireState(devices.get(index(...f)),true));
  const heat=furnaceState(devices.get(index(...f)));heat.temperature=51;
  setBlock(...m,SETTLER);inventory[SOIL]=4;feedMachine(devices.get(index(...m)),true);
  const face=gridSide(p,1,true),kit=panelKit('board');kit.button=[.3,.6];kit.paidButton=true;
  assert.equal(details.attach(face,kit,cellParent(p)),'');
  const edge=squareSlots(face).edges[0],pt=squareSlots(face).points[0];
  details.claim(details.edges,edge,'copper',cellParent(p),true);
  details.claim(details.edges,edge,'copper',panelParent(face));
  details.claim(details.points,pt,'copper',panelParent(face),true);
  const h={x:63,y:44,z:85,adj:[63,45,85]};setBlock(63,44,85,SOIL);inventory[RICE]=1;sow(h,RICE);
  Object.assign(player,{x:60.5,y:45,z:85.5,fly:false});positionFood(foodActors[0],[61,45,85]);
  const verify=(dy)=>{
    const n=v=>shiftCell(v,1,dy),id=v=>index(...n(v));
    assert.equal(player.y,45+dy);assert.deepEqual(foodActors[0].node,[61,45+dy,85]);
    assert.equal(chests.get(id(c))[IRON],7);assert.equal(chests.size,1);assert(lights.has(id(p)));
    assert(fires.has(id(f))&&litBlocks.has(id(f)));assert.equal(fuelSeconds.get(id(f)),60);
    assert.equal(devices.get(id(f)).heat.temperature,51);assert.equal(devices.get(id(m)).bin.stock,4);
    assert.equal(crops.get(index(63,44+dy,85)).id,RICE);
    const key=gridSide(n(p),1,true),slots=squareSlots(key);
    assert.deepEqual(details.panels.get(key).button,[.3,.6]);assert.equal(details.panels.get(key).parent,cellParent(n(p)));
    const part=details.edges.get(slots.edges[0]);
    assert.deepEqual(part.parents,new Set([cellParent(n(p)),panelParent(key)]));assert(part.paid.has(cellParent(n(p))));
    assert(details.points.get(slots.points[0]).paid.has(panelParent(key)));
  };
  assert.equal(shiftHull(a,b,1,1),'');assert(!lights.has(k));verify(1);
  storeGame();restoreGame();verify(1);
  assert.equal(shiftHull(shiftCell(a,1),shiftCell(b,1),1,-1),'');verify(0);
});
testGame('Assembly rejects shared parents, collisions, low clearance and out-of-world moves without mutation',()=>{
  const p=[64,44,85],q=[65,44,85];setBlock(...p,WOOD);setBlock(...q,WOOD);
  const edge=boxSlots(p).edges.find(k=>boxSlots(q).edges.includes(k));
  for(const v of [p,q])details.claim(details.edges,edge,'iron',cellParent(v));
  const rejects=(a,b,i,s)=>{
    const snap=()=>{storeGame();return localStorage.getItem(SAVE_KEY);},before=snap();
    assert(shiftHull(a,b,i,s));assert.equal(snap(),before);
  };
  rejects(p,p,1,1);setBlock(66,44,85,ROCK);rejects(p,q,0,1);
  setBlock(66,44,85,AIR);Object.assign(player,{x:64.5,y:45,z:85.5,fly:false});
  setBlock(64,47,85,WOOD);rejects(p,q,1,1);
  setBlock(64,47,85,AIR);assert.equal(shiftHull(p,q,0,1),'');assert.equal(player.x,65.5);
  assert.equal(get(...p),AIR);assert.equal(get(...q),WOOD);
  const top=[64,H-1,86];setBlock(...top,WOOD);rejects(top,top,1,1);
});
testGame('An empty cabin cannot scoop up another build or carry a rider through a fixed panel',()=>{
  const a=[60,44,85],b=[62,44,85];setBlock(...a,WOOD);setBlock(...b,WOOD);
  setBlock(61,44,84,CHEST);
  assert(shiftHull(a,b,2,-1));assert.equal(get(...a),WOOD);
  setBlock(61,44,84,AIR);
  Object.assign(player,{x:60.5,y:45,z:85.5,fly:false});
  const k=gridSide([60,45,85],2,false);
  assert.equal(details.attach(k,panelKit('board')),'');
  assert(shiftHull(a,b,2,-1));assert.equal(get(...b),WOOD);
  details.take(k);assert.equal(shiftHull(a,b,2,-1),'');assert.equal(player.z,84.5);
});
testGame('Fixed terrain stays identical before and after deterministic random generation',()=>{
  function fingerprint(){
    let n=0;for(const t of blocks.subarray(0,slabSize))n=Math.imul(n^t,16777619);return n;
  }
  assert.equal(fingerprint(),1104418520);
  const first={version:1,seed:42};generate(first);
  assert.equal(fingerprint(),1833163580);assert.equal(islands.length,13);
  const sites=JSON.stringify(sources);
  generate({version:1,seed:0});assert.notEqual(fingerprint(),1833163580);
  generate(first);assert.equal(fingerprint(),1833163580);assert.equal(JSON.stringify(sources),sites);
  generate();assert.equal(fingerprint(),1104418520);assert.equal(islands.length,14);
});
testGame('Existing save and generated worlds retain separate edits, inventory, player state and details',()=>{
  const a={version:1,seed:42},b={version:1,seed:4294967295};
  setBlock(64,44,88,CHEST);inventory[MUD]=16;free=true;storeGame();
  const old=JSON.parse(localStorage.getItem(SAVE_KEY));delete old.world;localStorage.setItem(SAVE_KEY,JSON.stringify(old));
  assert.equal(initialWorld(),null);
  restoreGame(a);assert(!loaded&&!free&&!inventory[MUD]);assert.equal(get(64,44,88),AIR);
  setBlock(64,44,88,LIGHT);inventory[MUD]=4;details.attach('1:64:45:88',panelKit('glass'));
  assert(storeGame());assert.deepEqual(initialWorld(),a);
  restoreGame(b);assert(!details.panels.size&&!lights.size);setGameMode(true);storeGame();
  restoreGame(a);assert.equal(get(64,44,88),LIGHT);assert.equal(inventory[MUD],4);assert(!free);assert.equal(details.panels.size,1);
  restoreGame(null);assert(free);assert.equal(get(64,44,88),CHEST);assert.equal(inventory[MUD],16);
  assert(!validWorld({version:1,seed:-1}));assert(!validWorld({version:1,seed:2**32}));
  assert.equal(parseWorldKey(WORLD_PREFIX+'1.0001'),undefined);
});
testGame('Random island starts retain a clear landing, water, all raw resources and a way into the mill',()=>{
  for(const seed of [0,1,123456,4294967295]){
    restoreGame({version:1,seed});assert(!collides(player.x,player.y,player.z));
    assert.equal(surface(64,88),26);assert.equal(get(78,25,62),AIR);
    assert(blocks.includes(WATER));const found=new Set(blocks);
    for(const id of itemGroups[0][1])assert(found.has(id),materials[id][0]);
    for(const id of resourceIds)assert.equal(get(...sources[id].slice(1)),id);
    assert(islands.length>6&&islands.length<=16);
  }
});
testGame('Biome generation guarantees distinct surface resources, landmarks, creatures and navigation per island',()=>{
  for(const seed of [0,42,6666,4294967295]){
    restoreGame({version:2,seed});
    assert.equal(new Set(regions).size,7);assert.equal(islandAt(spawn.x,spawn.z),0);
    assert.equal(islandAt(-1,2),-1);assert.equal(islandAt(N,3),-1);
    assert.equal(habitatHomes.length,islands.length-1);assert.equal(herd.length,homes.length+habitatHomes.length);
    assert.equal(destinations.length,islands.length+2);
    const resources=regions.map(()=>new Set());
    for(let x=0;x<N;x++)for(let z=0;z<N;z++){
      const i=islandAt(x,z);if(i<1)continue;
      resources[i].add(get(x,surface(x,z,true)-1,z));
    }
    for(let i=1;i<regions.length;i++){
      const [x,z]=islands[i],kind=regions[i],h=habitats[kind];
      assert.equal(islandAt(x,z),i);
      assert.equal(herd[homes.length+i-1].species,h.animal);
      assert.equal(destinations[i+2].x,x+.5);
      for(const id of h.focus)assert(resources[i].has(id),seed+' '+h.name+' '+materials[id][0]);
      if(kind==='marsh')assert(resources[i].has(WATER));
      if(kind==='dune')assert(resources[i].has(SAND));
      if(kind==='cherry')assert(resources[i].has(BLOOM));
      if(kind==='taiga')assert(resources[i].has(LEAF));
    }
  }
});
testGame('Habitat saves retain tame wolves, player edits and region IDs without touching earlier generator saves',()=>{
  const seed=42;
  restoreGame({version:1,seed});inventory[MUD]=1;storeGame();
  restoreGame({version:2,seed});assert.equal(inventory[MUD],0);
  const list=regions.slice(),wolf=homes.length+regions.indexOf('taiga')-1;
  assert.equal(herd[wolf].species,6);herd[wolf].bond=3;
  setBlock(62,44,85,WOOD);inventory[MUD]=8;storeGame();
  restoreGame({version:1,seed});assert.equal(inventory[MUD],1);assert.equal(get(62,44,85),AIR);
  restoreGame({version:2,seed});assert.deepEqual(regions,list);
  assert.equal(get(62,44,85),WOOD);assert.equal(inventory[MUD],8);
  assert.equal(herd[wolf].bond,3);assert.equal(herd[wolf].species,6);
  restoreGame(null);assert.equal(regions.length,0);assert.equal(destinations.length,3);
});
testGame('Airtight cabin flood fill tracks a second cell, porous panels, doors, holes and water independently',()=>{
  const a=[61,45,83],b=shiftCell(a,1),v={lo:a,hi:b};
  for(const p of [a,b])for(const k of boxSlots(p).faces)if(k!==gridSide(a,1,true))details.attach(k,panelKit('board'));
  const test=()=>checkCabin(a,v);
  assert(test().sealed);assert.equal(test().cells.size,2);
  const top=gridSide(b,1,true);details.take(top);assert.equal(test().opening,top);
  details.attach(top,panelKit('fence'));assert(!test().sealed);
  changePass(top,'air');assert(test().sealed&&details.allows(top,'water'));
  details.take(top);details.attach(top,panelKit('slider'));assert(test().sealed);
  changePass(top,'person');assert(!test().sealed);changePass(top,'person');assert(test().sealed);
  setBlock(...b,WATER);assert.equal(test().reason,'浸水');
  setBlock(...b,AIR);details.take(top);setBlock(...shiftCell(b,1),WOOD);
  assert(checkCabin(a).sealed);assert(!test().sealed);
});
testGame('Legacy panels and loose stored panels keep switches and air defaults; hull registration persists and moves',()=>{
  const p=[63,43,80],k=gridSide(p,1,true);
  setBlock(...p,WOOD);assert.equal(registerVessel(p,p),'');
  const f=panelKit('fence');delete f.pass.air;f.button=[.2,.6];
  const r=panelKit('board');delete r.pass.air;
  details.restore({version:1,panels:[[k,{kind:'fence',button:f.button,pass:f.pass,parent:loose}]],rack:[r]});
  assert(details.allows(k,'air'));assert.equal(details.rack[0].pass.air,false);
  changePass(k,'air');assert(storeGame());restoreGame();assert(!details.allows(k,'air'));
  assert.deepEqual(details.panels.get(k).button,f.button);
  assert.equal(shiftHull(p,p,1,1),'');assert.deepEqual(vessel.lo,shiftCell(p,1));
  assert(!checkCabin([75,51,90]).sealed);
});
testGame('Ship charger uses real pins, wind and a separate breaker. Energy moves and cannot duplicate',()=>{
  const p=[63,48,83],key=index(...p);
  setBlock(...p,SHIP_CELL);setBlock(61,48,83,WIND);
  assert.equal(registerVessel(p,p),'');
  for(const x of [61,62])details.claim(details.edges,gridKey(0,[x,48,83]),'copper',cellParent([61,48,83]));
  const pin=x=>details.claim(details.points,gridKey(3,[x,48,83]),'copper',cellParent([61,48,83]));
  pin(61);tickVessel(1);assert.equal(storedEnergy(shipDevices(SHIP_CELL)),0);
  pin(63);tickVessel(2);assert.equal(devices.get(key).charge,60);assert.equal(shipCircuit().length,0);
  vessel.isolated=true;tickVessel(1);assert.equal(devices.get(key).charge,60);
  assert(!drawEnergy(shipDevices(SHIP_CELL),61));assert(drawEnergy(shipDevices(SHIP_CELL),10));
  assert(storeGame());restoreGame();assert(vessel.isolated);
  assert.equal(shiftHull(p,p,1,1),'');assert.equal(storedEnergy(shipDevices(SHIP_CELL)),50);
  assert.equal(shiftHull(vessel.lo,vessel.hi,1,-1),'');
  vessel.isolated=false;tickVessel(100);assert.equal(devices.get(key).charge,CELL_MAX);
  setBlock(...p,AIR);setBlock(...p,SHIP_CELL);assert.equal(storedEnergy(shipDevices(SHIP_CELL)),0);
});
testGame('Life support needs an exposed vent and a sealed, wired room. Loss, reserve and air persist',()=>{
  const p=[61,43,88],q=shiftCell(p,1);
  for(const a of [p,q])for(const k of boxSlots(a).faces)
    if(k!==gridSide(p,1,true)&&!(a===p&&gridParts(k)[0]===0))details.attach(k,panelKit('board'));
  setBlock(60,43,88,SHIP_CELL);setBlock(62,43,88,AIR_UNIT);
  const cell=devices.get(index(60,43,88));cell.charge=10;
  Object.assign(player,{x:61.5,y:43,z:88.5});
  assert.equal(registerVessel([60,43,88],[62,44,88]),'');vessel.isolated=true;
  for(const x of [61,62])details.claim(details.points,gridKey(3,[x,43,88]),'copper',loose);
  tickVessel(2);assert.equal(vessel.oxygen,0);assert.equal(cell.charge,10);
  const link=gridKey(0,p);details.claim(details.edges,link,'copper',loose);
  tickVessel(5);assert.equal(vessel.oxygen,100);assert.equal(cell.charge,5);
  const vent=gridSide(p,0,true);
  details.attach(vent,panelKit('board'));tickVessel(1);assert.equal(vessel.oxygen,98);
  details.take(vent);tickVessel(1);assert.equal(vessel.oxygen,100);
  vessel.pump=false;tickVessel(1);assert.equal(vessel.oxygen,98);
  assert(storeGame());restoreGame();assert.equal(vessel.oxygen,98);assert(!vessel.pump);
  vessel.pump=true;tickVessel(7);assert.equal(vessel.oxygen,94);
  assert.equal(storedEnergy(shipDevices(SHIP_CELL)),0);
  details.take(gridSide(q,1,true));tickVessel(.1);assert.equal(vessel.oxygen,0);
});
testGame('Skiff bills materials exactly, rejects obstructions atomically and charges from a stationary wind turbine',()=>{
  Object.assign(player,{x:61.5,y:43,z:88.5});
  assert.match(buildSkiff(),/足りない/);
  for(const [id,n] of skiffLayout().bill)inventory[id]=n;
  setBlock(62,45,88,WOOD);assert.match(buildSkiff(),/空間/);
  assert.equal(inventory[HELM],1);assert.equal(get(61,43,88),AIR);
  setBlock(62,45,88,AIR);assert.equal(buildSkiff(),'');
  for(const [id] of skiffLayout().bill)assert.equal(inventory[id],0);
  assert(checkCabin().sealed);assert.equal(shipCircuit().length,1);assert.equal(shipCircuit()[0].parts.length,4);
  assert.equal(storedEnergy(shipDevices(SHIP_CELL)),0);
  tickVessel(5);assert.equal(vessel.oxygen,100);assert.equal(storedEnergy(shipDevices(SHIP_CELL)),145);
  assert.match(beginPilot(),/地上/);vessel.isolated=true;
  const door=cabinHatches()[0];assert.equal(toggleHatch(door),'');assert(!checkCabin().sealed);
  assert.match(beginPilot(),/気密/);toggleHatch(door);tickVessel(3);
  assert.equal(beginPilot(),'');assert.equal(pilotStep(1,1),'');assert.equal(player.y,45);
  assert.equal(get(59,44,88),WIND);assert.equal(get(61,44,88),THRUSTER);
  const power=storedEnergy(shipDevices(SHIP_CELL));
  tickVessel(1);assert.equal(storedEnergy(shipDevices(SHIP_CELL)),power-1);
});
testGame('Manual flight carries cargo and wiring, rejects a wall, resumes and retraces with a depleted battery',()=>{
  free=true;Object.assign(player,{x:65.5,y:45,z:86.5});
  assert.equal(buildSkiff(),'');tickVessel(10);vessel.isolated=true;
  const empty=flightPlan();assert.equal(empty.error,'');
  setBlock(66,45,87,CHEST);const cargo=materials.map(()=>0);cargo[ROCK]=280;
  chests.set(index(66,45,87),cargo);assert(flightPlan().cost>empty.cost);
  assert.equal(beginPilot(),'');
  const atStart=storedEnergy(shipDevices(SHIP_CELL));
  setBlock(65,49,86,WOOD);assert.match(pilotStep(1,1),/塞がって/);
  assert.equal(storedEnergy(shipDevices(SHIP_CELL)),atStart);assert.equal(vessel.route.length,0);
  setBlock(65,49,86,AIR);const cost=flightPlan().cost;
  assert.equal(steerVessel(.25,0,0,1),'');assert.equal(steerVessel(.25,1,0,0),'');
  assert.equal(storedEnergy(shipDevices(SHIP_CELL)),atStart-4*cost);
  assert.equal(player.z,85.5);assert.equal(player.y,47);assert(checkCabin().sealed);
  assert.deepEqual(vessel.route,[2,-3]);assert(storeGame());restoreGame();
  assert(vessel.flying);assert.deepEqual(vessel.route,[2,-3]);
  tickVessel(700);assert.equal(vessel.oxygen,0);assert.match(pilotStep(1,1),/残量/);
  vessel.returning=true;assert.equal(steerVessel(1,0,0,0),'');assert.match(steerVessel(1,0,0,0),/帰着/);
  assert(!vessel.flying);assert.equal(player.z,86.5);assert.equal(player.y,46);
  assert.equal(chests.get(index(66,45,87))[ROCK],280);assert(checkCabin().sealed);
  vessel.isolated=false;tickVessel(5);assert.equal(storedEnergy(shipDevices(SHIP_CELL)),145);
});
testGame('A broken bus, disconnected helm or outside wiring cannot substitute for an onboard circuit',()=>{
  free=true;Object.assign(player,{x:65.5,y:45,z:86.5});
  assert.equal(buildSkiff(),'');tickVessel(6);vessel.isolated=true;
  const link=gridKey(0,cabinCell()),owner=cellParent([65,46,85]);
  assert(details.release(details.edges,link,owner));assert.match(beginPilot(),/配線/);
  details.claim(details.edges,link,'copper',cellParent([63,46,86]));assert.match(beginPilot(),/配線/);
  details.release(details.edges,link,cellParent([63,46,86]));details.claim(details.edges,link,'copper',owner);
  setBlock(65,46,85,WHITE);assert.match(beginPilot(),/操縦盤/);
  setBlock(65,46,85,HELM);setBlock(65,45,86,WHITE);assert.match(beginPilot(),/推進器/);
});
testGame('Starter skiff clears flowers at the fixed spawn and flies from the island on its own power',()=>{
  free=true;const flower=get(62,26,88);assert(grassOrFlower(flower));
  assert.equal(buildSkiff(),'');assert.equal(get(62,26,88),flower);
  tickFrontier(6);assert(vessel.oxygen>=20);vessel.isolated=true;assert.equal(beginPilot(),'');
  for(let i=0;i<5;i++)assert.equal(pilotStep(1,1),'');
  for(let i=0;i<3;i++)assert.equal(pilotStep(2,-1),'');
  vessel.returning=true;
  for(let i=0;i<8;i++)steerVessel(.25,0,0,0);
  assert(!vessel.flying);assert.equal(player.y,28);
  assert.equal(get(62,26,88),flower);assert(checkCabin().sealed);
});
testGame('A hand-built cabin with independent panels and a custom bus can fly without the trial layout',()=>{
  const p=[70,45,87],head=shiftCell(p,1);
  setBlock(69,45,87,SHIP_CELL);setBlock(71,45,87,AIR_UNIT);
  setBlock(70,44,87,THRUSTER);setBlock(70,45,88,HELM);
  for(const key of boxSlots(head).faces)if(key!==gridSide(head,1,false))details.attach(key,panelKit('board'));
  details.attach(gridSide(p,2,false),panelKit('glass'));
  for(const x of [70,71])details.claim(details.points,gridKey(3,[x,45,88]),'copper',loose);
  details.claim(details.edges,gridKey(0,[70,45,88]),'copper',loose);
  Object.assign(player,{x:70.5,y:45,z:87.5});
  assert.equal(registerVessel([69,44,87],[71,46,88]),'');
  const d=shipDevices(SHIP_CELL)[0];d.charge=90;vessel.isolated=true;tickVessel(3);
  assert.equal(beginPilot(),'');
  const part=gridKey(3,[72,48,89]);details.claim(details.points,part,'wood',loose);
  assert.match(pilotStep(1,1),/部品/);assert.equal(d.charge,87);
  details.release(details.points,part,loose);
  assert.equal(pilotStep(1,1),'');assert.equal(pilotStep(0,-1),'');
  assert.equal(player.x,69.5);assert.equal(player.y,46);assert(checkCabin().sealed);assert.equal(flightPlan().error,'');
  shipDevices(SHIP_CELL)[0].charge=300;
  assert.equal(beginAscent(),'');
  for(let i=0;i<90;i++){steerVessel(.1,0,0,0);tickVessel(.1);}
  assert.equal(player.y,SPACE_Y);assert(checkCabin().sealed);assert.equal(flightPlan().error,'');
});
testGame('Orbit extends the old save address space without moving cells or aliasing either slab',()=>{
  const original=(x,y,z)=>(z*144+x)*72+y;
  for(const x of [0,64,143])for(const z of [0,87,143])for(const y of [0,1,70,71,72,73,80,143]){
    assert.deepEqual(cellAt(index(x,y,z)),[x,y,z]);
    if(y<72)assert.equal(index(x,y,z),original(x,y,z));
    else assert(index(x,y,z)>=144*144*72);
  }
  const chest=original(65,45,88),items=[];items[ROCK]=7;
  storeGame();
  const old=JSON.parse(localStorage.getItem(SAVE_KEY));
  old.changes=[[chest,CHEST],[original(65,71,88),WOOD]];old.chests=[[chest,items]];delete old.vessel;
  localStorage.setItem(SAVE_KEY,JSON.stringify(old));restoreGame();
  assert.equal(get(65,45,88),CHEST);assert.equal(chests.get(chest)[ROCK],7);
  setBlock(65,72,88,IRON);setBlock(65,117,88,HELM);storeGame();restoreGame();
  assert.equal(get(65,71,88),WOOD);assert.equal(get(65,72,88),IRON);
  assert.equal(get(65,45,88),CHEST);assert.equal(get(65,117,88),HELM);
  assert.equal(surface(65,88),72);assert.equal(surface(65,88,false,H),118);
});
testGame('Five solid asteroid deposits vary by seed, keep mined cells and never shade a ground wind turbine',()=>{
  const world={version:2,seed:42};restoreGame(world);
  const orbit=blocks.slice(slabSize,oceanBase);
  assert.equal(asteroids.length,5);
  for(const a of asteroids){
    assert(solid(get(...a.pos)));assert.equal(get(...a.pos),a.ore);
    const [x,y,z]=a.pos;assert(surface(x,z)<SPACE_Y);
    assert(surface(x,z,false,H)>y);
  }
  const [x,y,z]=asteroids[0].pos;
  setBlock(x,60,z,WIND);assert(activePower(devices.get(index(x,60,z))));
  setBlock(x,y,z,AIR);storeGame();restoreGame({version:2,seed:43});
  assert.notDeepEqual(blocks.slice(slabSize,oceanBase),orbit);
  restoreGame(world);assert.equal(get(x,y,z),AIR);
  setBlock(x,y,z,ORE);assert.deepEqual(blocks.slice(slabSize,oceanBase),orbit);
});
testGame('Automatic ascent is interruptible, checks energy up front and stops on real obstructions',()=>{
  free=true;assert.equal(buildSkiff(),'');tickVessel(4);
  const need=ascentInfo();assert(need.energy<need.required);
  assert.match(beginAscent(),/電力/);assert(!vessel.flying&&!vessel.isolated);
  tickVessel(15);assert.equal(beginAscent(),'');
  assert(vessel.flying&&vessel.ascending&&vessel.isolated);
  steerVessel(.1,0,0,0);steerVessel(.3,0,1,0);assert(!vessel.ascending);
  assert.equal(player.x,65.5);assert.equal(beginAscent(),'');
  const above=shiftCell(vessel.hi,1),energy=storedEnergy(shipDevices(SHIP_CELL));
  setBlock(...above,WOOD);assert.match(steerVessel(.3,0,0,0),/塞がって/);
  assert.equal(storedEnergy(shipDevices(SHIP_CELL)),energy);assert(!vessel.ascending);
  assert.equal(get(...above),WOOD);assert(vessel.flying);
});
testGame('Flight through the old ceiling preserves a cargo hold, seal, circuitry and prepaid return across saves',()=>{
  free=true;assert.equal(buildSkiff(),'');const start=cabinCell(),floor=vessel.lo.slice();
  setBlock(...floor,CHEST);const box=materials.map(()=>0);box[MUD]=7;chests.set(index(...floor),box);
  tickVessel(20);assert.equal(beginAscent(),'');
  function tickShip(){steerVessel(.1,0,0,0);tickVessel(.1);}
  for(let i=0;i<110&&player.y<71;i++)tickShip();
  assert.equal(player.y,71);assert(storeGame());restoreGame();
  assert(vessel.flying&&vessel.ascending);assert(checkCabin().sealed);
  for(let i=0;i<50;i++)tickShip();
  assert.equal(player.y,SPACE_Y);assert(!vessel.ascending&&vessel.flying);assert(closestRock().distance>0);
  assert.equal(get(62,28,88),WIND);assert.equal(get(...floor),AIR);
  assert.equal(chests.get(index(...vessel.lo))[MUD],7);assert(checkCabin().sealed);
  assert.equal(pilotStep(0,1),'');assert.equal(pilotStep(1,1),'');
  const loc=cabinCell(),energy=storedEnergy(shipDevices(SHIP_CELL)),route=[...vessel.route];
  assert(storeGame());restoreGame();
  assert.deepEqual(cabinCell(),loc);assert.deepEqual(vessel.route,route);assert(vessel.flying);
  assert.equal(storedEnergy(shipDevices(SHIP_CELL)),energy);assert.equal(flightPlan().error,'');
  endPilot(true);assert(vessel.moored);tickVessel(700);assert.equal(vessel.oxygen,0);
  assert(storeGame());restoreGame();assert(vessel.moored);
  assert.equal(resumeReturn(),'');for(let i=0;i<20;i++)tickShip();storeGame();restoreGame();
  assert(vessel.returning);for(let i=0;i<200;i++)tickShip();
  assert.deepEqual(cabinCell(),start);assert.deepEqual(vessel.lo,floor);
  assert.equal(chests.get(index(...floor))[MUD],7);assert.equal(chests.size,1);
  assert.equal(vessel.route.length,0);assert(!vessel.flying);assert(checkCabin().sealed);
  vessel.isolated=false;tickVessel(2);assert(storedEnergy(shipDevices(SHIP_CELL))>0);
});
testGame('Manual space flight collides with asteroids, preserves reserve and has a hard top',()=>{
  free=true;Object.assign(player,{x:55.5,y:45,z:65.5});
  assert.equal(buildSkiff(),'');tickVessel(20);vessel.isolated=true;
  assert.equal(beginPilot(),'');let blocked='';
  for(let i=0;i<65&&!blocked;i++)blocked=pilotStep(1,1);
  assert.match(blocked,/塞がって/);assert.equal(get(55,86,65),ORE);
  const e=storedEnergy(shipDevices(SHIP_CELL));assert(pilotStep(1,1));assert.equal(storedEnergy(shipDevices(SHIP_CELL)),e);
  assert.equal(pilotStep(1,-1),'');assert.equal(shiftHull(vessel.lo,vessel.hi,1,1),'操縦を終えてから移動してください');
  restoreGame();free=true;assert.equal(buildSkiff(),'');tickVessel(25);vessel.isolated=true;
  assert.equal(beginPilot(),'');while(vessel.hi[1]<H-1)assert.equal(pilotStep(1,1),'');
  assert.match(pilotStep(1,1),/範囲/);assert.equal(vessel.hi[1],H-1);
});
testGame('In survival a skiff built from inventory flies from spawn and can make a round trip based at altitude 80',()=>{
  assert(!free);
  for(const [id,n] of skiffLayout().bill)inventory[id]=n;
  assert.equal(buildSkiff(),'');
  for(let i=0;i<90;i++)tickVessel(.1);
  assert.equal(beginAscent(),'');
  for(let i=0;i<120;i++){steerVessel(.1,0,0,0);tickVessel(.1);}
  assert.equal(player.y,80);assert(vessel.flying);assert.equal(vessel.route.length,52);
  endPilot();assert.equal(beginPilot(),'');
  assert.equal(pilotStep(1,-1),'');assert.equal(player.y,79);
  vessel.returning=true;
  assert.match(steerVessel(.25,0,0,0),/帰着/);
  assert.equal(player.y,80);assert(!vessel.flying);assert.equal(vessel.route.length,0);
});
testGame('Survival never allows personal flight, creative flight reaches space',()=>{
  Object.assign(player,{fly:true,y:69.98,vy:0});
  for(let i=0;i<50;i++)move(.01,0,0,1,false);
  assert(!player.fly&&player.y<69.98);
  setGameMode(true);assert(toggleFlight());
  const y=player.y;
  for(let i=0;i<200;i++)move(.01,0,0,1,false);
  assert(Math.abs(player.y-y-14)<1e-6);assert(inSpace(player.y));
});
testGame('127 blocks of relief from the water surface to an immutable bottom share the original save',()=>{
  assert.equal(geologicalY(0),63);assert.equal(geologicalY(BOTTOM),-64);
  assert.equal(-BOTTOM,127);
  for(const x of [0,64,143])for(const z of [0,38,143])for(let y=BOTTOM;y<0;y++){
    const key=index(x,y,z);
    assert(key>=oceanBase&&key<blocks.length);
    assert.deepEqual(cellAt(key),[x,y,z]);
  }
  for(let x=0;x<N;x++)for(let z=0;z<N;z++)assert.equal(get(x,BOTTOM,z),ROCK);
  assert(!inside(65,BOTTOM-1,127));assert(inside(65,BOTTOM,127));
  Object.assign(player,{x:65.5,y:BOTTOM+1,z:127.5});
  assert(!collides(player.x,player.y,player.z));
  const hit=raycast(eyePos(),[0,-1,0]);assert.equal(hit.y,BOTTOM);
  for(const mode of [true,false]){
    free=mode;assert(!dig(hit));setBlock(hit.x,BOTTOM,hit.z,AIR);assert.equal(get(65,BOTTOM,127),ROCK);
    inventory[PICK]=1;equip(PICK);assert.equal(planTool(hit).cells.length,0);
  }
});
testGame('Both ocean swimming controls work, including floating, diving, surfacing and climbing onto dry shore',()=>{
  Object.assign(player,{x:4.5,y:2,z:4.5,vy:0,fly:false,grounded:false});
  function go(n,f=0,up=0){for(let i=0;i<n;i++)move(1/120,f,0,up,false);}
  go(110);assert(swimming());assert.equal(player.vy,0);
  go(55,0,-1);assert(player.y<-2);const y=player.y;
  go(55);assert.equal(player.y,y);go(80,0,1);assert(player.y>-.3);
  Object.assign(player,{x:65.5,y:-.4,z:105.5,yaw:Math.PI,vy:0});
  assert(swimming());go(60,1);go(50);
  assert(!swimming());assert.equal(player.y,0);assert(player.z>106);
});
testGame('The nine switchbacks are walkable both ways from the ocean to the first layer above bedrock',()=>{
  Object.assign(player,{x:65.5,y:0,z:111.5,yaw:Math.PI,vy:0,fly:false,grounded:true});
  const path=[[65,111,0]];
  for(let n=0;n<9;n++){
    const x=n%2?69:65,z=n%2?111:127,y=-14*(n+1);
    path.push([x,z,y]);if(n<8)path.push([134-x,z,y]);
  }
  for(const [x,z,y] of [...path,...path.slice(0,-1).reverse()]){
    const dx=x+.5-player.x,dz=z+.5-player.z;
    player.yaw=Math.atan2(dx,-dz);
    for(let i=0;i<500&&Math.hypot(x+.5-player.x,z+.5-player.z)>.025;i++)move(1/120,1,0,0,false);
    for(let i=0;i<60;i++)move(1/120,0,0,0,false);
    assert(Math.hypot(x+.5-player.x,z+.5-player.z)<.04,'walk to '+[x,z,y]+' got '+[player.x,player.z,player.y]);
    assert.equal(player.y,y);assert(player.grounded&&!swimming());
  }
});
testGame('Shaft landings have open passages and side ore deposits across seeds',()=>{
  for(const world of [null,{version:1,seed:77},{version:2,seed:0},{version:2,seed:42},{version:2,seed:4294967295}]){
    generate(world);
    for(let n=2;n<=9;n++){
      const y=-14*n,z=n%2?127:111;
      for(let x=51;x<=84;x++){
        assert(solid(get(x,y-1,z)),[x,y,z]);
        for(let h=0;h<2;h++)assert.equal(get(x,y+h,z),AIR,[x,y,z]);
      }
      const ore=[COPPER_ORE,IRON_ORE,TIN_ORE,NICKEL_ORE,SILVER_ORE,CHROME_ORE,TITAN_ORE,ORE][n-2];
      assert(Array.from({length:40},(_,i)=>get(80+i,y,z)).includes(ore));
    }
    assert.equal(get(65,0,111),AIR);
    assert.equal(get(64,-127,127),ROCK);
  }
});
testGame('Seafloor and mine edits, underground inventory and shared slots persist separately per world',()=>{
  const a={version:2,seed:42},b={version:2,seed:7};
  restoreGame(a);
  const bottom=blocks.slice(oceanBase);
  const p=[64,-56,111],q=[64,-56,110],face=gridSide(q,2,false);
  setBlock(...q,CHEST);inventory[ORE]=9;
  assert.equal(transferStack(index(...q),ORE,true,true),9);
  assert.equal(details.attach(face,panelKit('glass')),'');
  let y=-1;while(get(1,y,1)===WATER)y--;
  assert(dig({x:1,y,z:1}));
  setBlock(55,0,84,WOOD);setBlock(55,-1,84,BRICK);
  Object.assign(player,{x:p[0]+.5,y:p[1],z:p[2]+.5});assert(storeGame());
  restoreGame(b);assert.notDeepEqual(blocks.slice(oceanBase),bottom);
  restoreGame(a);assert.equal(player.y,-56);
  assert.equal(get(1,y,1),AIR);assert.equal(get(55,-1,84),BRICK);assert.equal(get(55,0,84),WOOD);
  assert.equal(chests.get(index(...q))[ORE],9);assert.equal(details.panels.get(face).kind,'glass');
});
test('The ocean marker on the atlas is selectable by map position and guides the compass in fixed and generated worlds',()=>{
  const ctx=new Proxy({},{get:(t,k)=>k==='createLinearGradient'?()=>({addColorStop(){}}):()=>{}});
  const el={atlasMap:{width:720,height:720,getContext:()=>ctx,getBoundingClientRect:()=>({left:0,top:0,width:720,height:720})}};
  const $=id=>el[id]??={style:{},append(){},replaceChildren(){}};
  const atlas=fs.readFileSync(path.join(__dirname,'../src/atlas.js'),'utf8');
  const run=vm.compileFunction(code+'\n'+atlas+'\n'+String.raw`
    const document={createElement:()=>({append(){}})},Image=class{},cubeIcon=()=>'',worldName=()=>'',showPage=()=>{},start=()=>{},toast=()=>{};
    for(const world of [null,{version:2,seed:42}]){
      restoreGame(world);free=true;
      openAtlas();assert.equal(atlasSelection,0);
      $('atlasMap').onclick({currentTarget:$('atlasMap'),clientX:mineMouth.x*5,clientY:mineMouth.z*5});
      assert.equal(atlasSelection,islands.length);assert.match($('isleName').textContent,/潮見坑/);
      $('setCourse').onclick();assert.equal(compassReading().distance,23);
      selectIsland(1);$('setCourse').onclick();assert.notEqual(destinations[destination],mineMouth);
      $('seaGuide').onclick();$('setCourse').onclick();assert.equal(destinations[destination],mineMouth);
      assert.equal(destinations.filter(p=>p===mineMouth).length,1);
    }`,['assert','$','localStorage','module']);
  run(assert,$,{getItem:()=>null},undefined);
});

testGame('Building: starter house avoids the sushi, has a usable door, consumes stock and persists',()=>{
  player.pitch=-.50;
  const spec=blueprint(),aimed=buildTarget(),h=buildHistory(),stock=inventory.slice();
  assert.match(planBuild(spec,aimed).error,/生き物/);
  const site=buildSite(spec,aimed);
  assert(site);assert.notDeepEqual(site,aimed);
  const p=h.place(spec,site);
  assert(p.ok,p.error);assert.equal(p.cost.get(BRICK),20);assert.equal(p.cost.get(TILE),20);
  assert.equal(p.cost.get(WHITE),19);assert.equal(p.cost.get(PANE),9);
  for(const [id,n] of p.cost)assert.equal(inventory[id],stock[id]-n);
  const [x,y,z]=site;
  assert(!collides(x+.5,y+1,z+.5));assert(!collides(x+.5,y+1,z-.5));
  assert(collides(x+1.5,y+1,z+.5));
  assert.equal(get(x,y+6,z),TILE);assert.equal(get(x-1,y+2,z),PANE);
  const paid=inventory.slice();restoreGame();
  for(const c of p.cells)assert.equal(get(...c.pos),c.id);
  assert.deepEqual(inventory,paid);assert(!h.canUndo());
});
testGame('Building: shapes, rotation, openings, stairs and bounded blueprint data',()=>{
  const o=[42,48,42];
  for(const [kind,n] of Object.entries({floor:20,wall:15,post:4,stairs:10,roof:20,frame:26,bridge:30,panel:5})){
    const p=planBuild({kind},o);
    assert.equal(p.count,n,kind);
    assert.equal(new Set(p.cells.map(c=>c.pos.join())).size,p.cells.length);
    assert(p.cells.every(c=>solid(c.id)));
  }
  const stairs=planBuild({kind:'stairs',w:1,d:4,turn:1},o);
  assert.deepEqual(stairs.cells.map(c=>c.pos),[o,[43,49,42],[44,50,42],[45,51,42]]);
  const wall=planBuild({kind:'wall',opening:true,turn:2},o);
  assert.equal(wall.count,13);assert(!wall.cells.some(c=>c.pos[0]===42&&c.pos[1]<50));
  assert.equal(planBuild({kind:'bridge',rail:false},o).panels.length,0);
  const forged=blueprint({kind:'floor',material:CHEST,turn:-4,w:1e9,d:-4,h:16});
  assert.deepEqual([forged.w,forged.d,forged.h,forged.material,forged.turn],[16,1,1,WOOD,0]);
  assert.equal(blueprint({kind:'__proto__'}).kind,'house');
  assert.equal(blueprint({kind:'panel',face:LIGHT}).face,FENCE);
});
testGame('Building: all or nothing at cliffs, hard rock, crops, player, blocked passage and insufficient stock',()=>{
  const h=buildHistory(),o=[40,48,40],spec={kind:'floor',w:1,d:3},a=[40,48,38];
  const refused=(s,p)=>{
    const inv=inventory.slice(),diff=[...changes],rev=details.rev;
    assert(!h.place(s,p).ok);
    assert.deepEqual(inventory,inv);assert.deepEqual([...changes],diff);assert.equal(details.rev,rev);
  };
  refused(spec,[40,BOTTOM,40]);refused(spec,[40,48,1]);refused(spec,[64,26,88]);
  refused({kind:'post',h:4},[40,H-2,40]);
  inventory[WOOD]=2;refused(spec,o);inventory[WOOD]=3;
  setBlock(...a,ROCK);refused(spec,o);setBlock(...a,AIR);
  crops.set(index(40,47,38),{});refused(spec,o);crops.clear();
  setBlock(40,50,38,ROCK);refused({...spec,kind:'bridge',rail:false},o);
  inventory[WOOD]=0;free=true;
  assert(h.place(spec,o).ok);assert.equal(inventory[WOOD],0);
  free=false;assert.equal(h.undo(),null);
});
testGame('Building: a bridge uses real independent, permeable fences and refunds only its new floor',()=>{
  const o=[32,48,32],spec={kind:'bridge',w:1,d:3},h=buildHistory();
  setBlock(...o,WOOD);inventory[FENCE]=5;
  const initial=inventory.slice(),rev=details.rev;
  assert(!h.place(spec,o).ok);assert.equal(details.rev,rev);assert.deepEqual(inventory,initial);
  inventory[FENCE]++;
  const p=h.place(spec,o);
  assert(p.ok);assert.equal(p.reused,1);assert.equal(p.cost.get(WOOD),2);
  assert.equal(inventory[FENCE],0);assert.equal(p.panels.length,6);
  for(const {key} of p.panels){
    assert.equal(details.panels.get(key).parent,loose);
    assert(!details.allows(key,'person'));assert(details.allows(key,'water'));assert(details.allows(key,'bullet'));
  }
  assert(!h.place(spec,o).ok);
  assert(h.undo());assert.equal(inventory[FENCE],6);assert.equal(inventory[WOOD],initial[WOOD]);
  assert.equal(get(...o),WOOD);assert.equal(get(32,48,31),AIR);assert.equal(details.rack.length,0);
  assert(h.redo().ok);restoreGame();
  for(const {key} of p.panels)assert.equal(details.panels.get(key).kind,'fence');
});
testGame('Building: window rows merge identical shared edges, retain parents and reject conflicts before writes',()=>{
  const spec={kind:'panel',face:OAK_WINDOW,w:2},o=[32,48,32],h=buildHistory();
  inventory[OAK_WINDOW]=2;
  const [a,b]=planBuild(spec,o).panels.map(p=>p.key);
  const common=squareSlots(a).edges.find(k=>squareSlots(b).edges.includes(k));
  details.claim(details.edges,common,'iron',loose);
  assert(!h.place(spec,o).ok);assert(!details.panels.has(a));assert.equal(inventory[OAK_WINDOW],2);
  details.release(details.edges,common,loose);details.claim(details.edges,common,'wood',loose,true);
  assert(h.place(spec,o).ok);
  assert.deepEqual(details.edges.get(common).parents,new Set([loose,panelParent(a),panelParent(b)]));
  h.undo();
  assert.deepEqual(details.edges.get(common).parents,new Set([loose]));
  assert(details.edges.get(common).paid.has(loose));assert.equal(inventory[OAK_WINDOW],2);
  h.redo();details.take(a);
  assert.equal(h.undo(),null);assert(details.panels.has(b));assert.equal(inventory[OAK_WINDOW],0);
});
testGame('Building: undo restores flowers, water and sparse edits, redo cannot bypass new costs',()=>{
  const o=[35,48,35],a=[35,48,34],h=buildHistory(),spec={kind:'floor',w:1,d:2};
  put(...o,HERB);put(...a,WATER);
  const stock=inventory[WOOD],c=[...changes];
  assert.equal(h.place(spec,o).plants,1);
  h.place(spec,[36,48,35]);h.undo();h.undo();
  assert.deepEqual([...changes],c);assert.equal(get(...o),HERB);assert.equal(get(...a),WATER);
  assert.equal(inventory[WOOD],stock);
  inventory[WOOD]=1;assert(!h.redo().ok);assert.equal(get(...a),WATER);
  inventory[WOOD]=stock;assert(h.redo().ok);
  h.place(spec,[37,48,35]);assert(!h.canRedo());
  setBlock(...a,ROCK);assert(!h.canUndo());assert.equal(get(...a),ROCK);
});

testGame('Hinge: two-tile doors relocate the seal, collision and projectile barrier in every orientation',()=>{
  free=true;
  for(const turn of [0,1,2,3])for(const flip of [false,true]){
    details.restore(null);
    const h=buildHistory(),p=h.place({kind:'door',turn,flip},[45,60,45]);
    assert(p.ok);const [a,b]=p.panels.map(f=>f.key);
    for(const c of channels)assert(!details.allows(a,c));
    const before=[...details.edges.keys()].sort();
    assert.equal(swingLeaf(b),'');assert(!details.panels.has(a));assert(!details.panels.has(b));
    const now=[...details.panels.keys()];
    assert.equal(now.length,2);assert.deepEqual([...details.edges.keys()].sort(),before);
    for(const c of channels){assert(details.allows(a,c));assert(!details.allows(now[1],c));}
    assert.equal(swingLeaf(now[0]),'');assert(details.panels.has(b));assert(!h.canUndo());
  }
  details.restore(null);const p=buildHistory().place({kind:'house',door:true},[50,54,50]);
  assert(p.ok);assert(checkCabin([50,55,49]).sealed);
  assert.equal(swingLeaf(p.panels[0].key),'');assert(!checkCabin([50,55,49]).sealed);
  assert.equal(raycast([50.5,55.5,51.5],[0,0,-1],2,'bullet'),null);
  assert.equal(raycast([50.5,55.5,50.5],[-1,0,0],1,'bullet').panel,'0:50:55:50');
});
testGame('Hinge: paid trim, point, custom button and shared claims rotate and survive reload',()=>{
  const key='2:51:60:51',dst='0:51:60:50',owner=panelParent(key),kit=panelKit('fence','wood');
  kit.button=[.25,.75];kit.paidButton=true;
  details.attach(key,kit);
  const slot=squareSlots(key),pin=slot.points[1],bar=slot.edges[1];
  details.claim(details.edges,bar,'wood',loose);details.claim(details.edges,bar,'wood',owner,true);
  details.claim(details.points,pin,'copper',owner,true);
  assert.equal(pinPanel(key,3,-1),'');
  const snapshot=()=>JSON.stringify(details.serialize());
  const end=squareSlots(dst).edges[3];
  details.claim(details.edges,end,'iron',loose);const before=snapshot();
  assert.equal(swingLeaf(key),slotError);assert.equal(snapshot(),before);
  details.release(details.edges,end,loose);
  assert.equal(swingLeaf(key),'');
  assert.deepEqual(details.panels.get(dst).button,[.75,.75]);
  assert.deepEqual(details.edges.get(bar).parents,new Set([loose]));
  assert(details.edges.get(end).paid.has(panelParent(dst)));
  assert(details.points.get(squareSlots(dst).points[0]).paid.has(panelParent(dst)));
  assert(details.allows(dst,'bullet'));assert(details.allows(dst,'water'));
  storeGame();restoreGame();
  assert.equal(swingLeaf(dst),'');assert.deepEqual(details.panels.get(key).button,kit.button);
  assert(details.points.get(pin).paid.has(owner));assert(details.edges.get(bar).parents.has(loose));
  assert.equal(inventory[OAK_RAIL],0);assert.equal(inventory[CU_PIN],0);
});
testGame('Hinge: raised bridge opens a gap, protects the swept volume and does not split in a jack',()=>{
  const h=buildHistory(),p=h.place({kind:'lift'},[42,55,42]);
  assert(p.ok);const k=p.panels[0].key;assert.equal(p.panels.length,6);
  assert(foodFloor([42,55,42]));assert(collides(42.5,54.99,42.5));
  Object.assign(player,{x:42.5,y:55,z:41.5});
  const refuse=()=>{const r=details.rev;assert(swingLeaf(k));assert.equal(details.rev,r);assert(details.panels.has(k));};
  refuse();Object.assign(player,spawn);
  setBlock(42,56,41,ROCK);refuse();setBlock(42,56,41,AIR);
  const o=foodActors[0],old=o.to;o.to=[43,56,41];refuse();o.to=old;
  details.attach('2:42:55:42',panelKit('glass'));refuse();details.take('2:42:55:42');
  setBlock(42,54,42,WOOD);
  assert.match(inspectHull([42,54,42],[42,55,42]).error,/蝶番/);
  setBlock(42,54,42,AIR);
  assert.equal(swingLeaf(k),'');assert(!foodFloor([42,55,42]));
  assert(!details.allows('2:42:57:43','person'));assert(details.allows(k,'person'));
  assert.equal(swingLeaf('2:42:57:43'),'');assert(foodFloor([42,55,42]));
});
testGame('Hinge: water gate stops water intake, retains orientation in transit, undo restores the bill',()=>{
  const h=buildHistory(),spec={kind:'sluice',metal:true};
  assert(!h.place(spec,[50,54,50]).ok);inventory[IRON]=2;
  const stock=inventory.slice(),p=h.place(spec,[50,54,50]);
  assert(p.ok);assert.equal(inventory[IRON],0);assert.equal(inventory[WOOD],stock[WOOD]-4);
  h.undo();assert.deepEqual(inventory,stock);assert.equal(details.edges.size,0);assert(h.redo().ok);
  setBlock(50,53,50,WOOD);
  assert.equal(shiftHull([50,53,50],[51,55,50],0,1),'');
  assert.equal(details.panels.size,4);const k='2:51:54:51';
  assert(!details.allows(k,'water'));assert.equal(swingLeaf(k),'');
  assert(details.allows(k,'water'));assert(!details.allows('1:51:54:50','water'));
});

testGame('Interior: place from stock, craft shortfall and undo both costs; save facing',()=>{
  const h=buildHistory(),o=[32,48,32],spec={kind:'furniture',piece:BED,turn:1};
  inventory[BED]=1;const wood=inventory[WOOD];
  assert(!h.place(spec,o).ok);assert.equal(get(...o),AIR);assert.equal(inventory[BED],1);
  inventory[COTTON]=1;assert(h.place(spec,o).ok);
  assert.equal(inventory[WOOD],wood-2);assert.equal(inventory[COTTON],0);assert.equal(inventory[BED],0);
  const ends=()=>[32,33].map(x=>bedEnds(devices.get(index(x,48,32))));
  assert.deepEqual(ends(),[[false,true],[true,false]]);
  h.undo();assert.equal(inventory[WOOD],wood);assert.equal(inventory[COTTON],1);assert.equal(inventory[BED],1);
  h.redo();restoreGame();assert.deepEqual(ends(),[[false,true],[true,false]]);
  day=.66;restUntilMorning();assert.equal(Math.floor((day+.25)*24),7);
});
testGame('Interior: sitting respects walls, headroom and movement; table bonus never stacks with dishes',()=>{
  const o=[42,48,42],p=[42,48,43];
  setBlock(...o,CHAIR);setBlock(42,47,43,WOOD);
  const d=devices.get(index(...o));
  assert(sitDown(d));Object.assign(player,{x:42.5,y:48,z:43.5});
  const wall=gridSide(p,2,false);details.attach(wall,panelKit('board'));
  assert(sitDown(d));details.take(wall);setBlock(42,50,42,WOOD);assert(sitDown(d));
  setBlock(42,50,42,AIR);assert.equal(sitDown(d),'');assert(inChair());
  assert(eyePos()[1]<50);assert(!collides(player.x,player.y,player.z));
  move(.01,0,0,0,false);assert(inChair());move(.01,1,0,0,false);assert(!inChair());
  setBlock(42,48,44,TABLE);inventory[SOUP]=2;
  assert(eatDish(SOUP));assert.equal(mealTime,dishes[SOUP].seconds*1.25);
  setBlock(42,49,44,BOWL);assert(eatDish(SOUP));assert.equal(mealTime,dishes[SOUP].seconds*1.5);
});
testGame('Interior: filled shelves and drawers preserve stock and direction on transport',()=>{
  const h=buildHistory();
  for(const [j,id] of [SHELF,DRESSER].entries()){
    const c=[42+j,55,42];assert(h.place({kind:'furniture',piece:id,turn:2},c).ok);
    assert.equal(transferStack(index(...c),BRICK,true,false),1);
    assert(!dig({x:c[0],y:c[1],z:c[2]}));
  }
  assert.equal(shiftHull([42,55,42],[43,55,42],0,1),'');
  storeGame();restoreGame();
  for(const x of [43,44]){
    const k=index(x,55,42);assert.equal(boxTotal(k),1);assert.equal(devices.get(k).turn,2);
    assert.equal(transferStack(k,BRICK,false,true),1);
  }
});

testGame('Water: branch pressure, face valves, settling and persisted spout on a natural pond',()=>{
  const tap={x:63,y:21,z:79,adj:[63,21,80]};
  assert.equal(get(63,21,76),WATER);
  for(let z=77;z<=79;z++)setBlock(63,21,z,PIPE);
  setBlock(63,21,80,AIR);setBlock(63,20,80,ROCK);
  setBlock(64,21,78,SETTLER);setBlock(62,21,78,PIPE);setBlock(62,22,78,PIPE);
  const basin=devices.get(index(64,21,78));
  tickWater(.2);assert.equal(pipeHead.size,4);assert.equal(settlingRate(basin),.5);
  assert(!pipeHead.has(index(62,22,78)));
  const valve='2:63:21:78';
  details.attach(valve,panelKit('board'));tickWater(.2);
  assert.equal(settlingRate(basin),0);assert.equal(pipeHead.size,1);
  assert.match(tapPipe(tap),/開栓/);tickWater(.2);assert.equal(get(...tap.adj),AIR);
  details.take(valve);tickWater(.2);assert.equal(get(...tap.adj),WATER);
  assert.equal(changes.get(index(...tap.adj)),AIR);
  storeGame();restoreGame();assert.equal(get(...tap.adj),AIR);
  tickWater(.2);assert.equal(get(...tap.adj),WATER);
  assert.match(tapPipe(tap),/止め/);tickWater(.2);assert.equal(get(...tap.adj),AIR);
  assert.equal(get(63,21,76),WATER);assert.equal(streams.size,0);
});
testGame('Water: screw head limits, drive interruption and no self-feeding loop',()=>{
  setBlock(40,54,40,WIND);setBlock(41,54,40,SCREW_PUMP);setBlock(41,53,40,WATER);
  for(let y=55;y<=57;y++)setBlock(41,y,40,PIPE);
  setBlock(42,56,40,PIPE);setBlock(42,55,40,PIPE);
  const pump=devices.get(index(41,54,40)),tap={x:42,y:56,z:40,adj:[43,56,40]};
  solveDrive();assert.equal(pump.rpm,60);tickWater(.2);
  assert.equal(pipeHead.size,4);assert(!pipeHead.has(index(41,57,40)));
  tapPipe(tap);tickWater(.2);assert.equal(get(...tap.adj),WATER);
  setBlock(40,54,40,AIR);solveDrive();tickWater(.2);assert.equal(streams.size,0);
  pump.rpm=121;tickWater(.2);assert.equal(pipeHead.size,0);
  pump.rpm=20;tickWater(.2);assert.equal(pipeHead.size,4);
  setBlock(41,53,40,AIR);tickWater(.2);
  assert.equal(pipeHead.size,0);assert.equal(streams.size,0);
});
testGame('Water: sluice releases a bounded stream that falls before spreading and drains when closed',()=>{
  const h=buildHistory();
  assert(h.place({kind:'sluice',w:1,h:1},[50,54,50]).ok);
  const gate='2:50:54:51',flat='1:50:54:50';
  setBlock(50,54,51,WATER);
  for(let z=38;z<=52;z++)for(let x=48;x<=52;x++)setBlock(x,52,z,ROCK);
  tickWater(.3);assert(!streams.size);assert.equal(swingLeaf(gate),'');
  tickWater(.15);assert.equal(get(50,54,50),WATER);assert.equal(get(50,54,49),AIR);
  tickWater(.15);assert.equal(get(50,54,49),WATER);assert.equal(get(50,53,49),AIR);
  tickWater(.15);assert.equal(get(50,53,49),WATER);assert.equal(get(50,54,48),AIR);
  tickWater(3);assert.equal(get(50,53,44),WATER);assert.equal(get(50,53,43),AIR);
  setBlock(50,53,49,BRICK);tickWater(.3);
  assert.equal(swingLeaf(flat),'');tickWater(.3);
  assert.equal(get(50,53,49),BRICK);assert.equal(get(50,54,51),WATER);assert(!streams.size);
});
testGame('Water: fence filters, irrigation, no permanent terrain from construction undo or pipe intakes',()=>{
  const tap={x:39,y:49,z:39,adj:[40,49,39]},p=tap.adj;
  setBlock(38,49,39,WATER);setBlock(39,49,39,PIPE);
  setBlock(41,49,39,PIPE);setBlock(40,48,39,SOIL);
  const soil={x:40,y:48,z:39};
  const k=gridSide(p,0,false);
  details.attach(k,panelKit('fence'));tapPipe(tap);tickWater(.2);
  assert.equal(cropRate(soil),1.5);assert(!pipeHead.has(index(41,49,39)));
  details.panels.get(k).pass.water=false;details.rev++;
  tickWater(.2);assert.equal(cropRate(soil),1);assert.equal(get(...p),AIR);
  details.take(k);tickWater(.2);
  const h=buildHistory();assert(h.place({kind:'floor',w:1,d:1,material:WOOD},p).ok);
  assert.equal(get(...p),WOOD);h.undo();assert.equal(get(...p),AIR);
  tickWater(.2);assert.equal(get(...p),WATER);
  setBlock(38,49,39,AIR);tickWater(.2);assert(!streams.size);
});

testGame('Motion: straight belts in all planes, diameters, broken spans and crossing refusal',()=>{
  const add=(p,id,axis=0)=>{setBlock(...p,id);const d=devices.get(index(...p));d.axis=axis;return d;};
  for(const axis of axes){
    const along=(axis+1)%3,origin=[25+axis*10,51,27],at=i=>shiftCell(origin,along,i);
    const drive=add(shiftCell(origin,axis,-1),WHEEL,axis);
    drive.hand=20;
    const a=add(origin,PULLEY,axis),b=add(at(9),PULLEY,axis);
    for(let i=1;i<9;i++)add(at(i),DRIVE_BELT);
    b.large=true;solveDrive();assert.equal(b.rpm,15);assert(a.span);
    b.large=false;a.large=true;solveDrive();assert.equal(b.rpm,60);
    b.axis=along;solveDrive();assert.equal(b.rpm,0);
    b.axis=axis;const k=gridSide(at(5),along,true);details.attach(k,panelKit('board'));
    solveDrive();assert.equal(b.rpm,0);details.take(k);solveDrive();assert.equal(b.rpm,60);
    setBlock(...at(5),AIR);solveDrive();assert(!a.span);assert.equal(b.rpm,0);
  }
  for(const x of [59,61])add([x,51,41],PULLEY,1);
  for(const z of [40,42])add([60,51,z],PULLEY,1);
  const mid=add([60,51,41],DRIVE_BELT);solveDrive();
  assert(mid.crossing&&!mid.span);
  setBlock(61,51,41,AIR);solveDrive();assert(!mid.crossing&&mid.span);
});
testGame('Motion: clutch separates conflicting drives in both directions; preserve open state',()=>{
  const at=x=>devices.get(index(x,48,42));
  for(const [n,id] of [WHEEL,AXLE,CLUTCH,AXLE,WIND].entries())setBlock(35+n,48,42,id);
  at(35).hand=10;solveDrive();assert(at(36).jam&&at(38).jam);
  at(37).disengaged=true;turnDrive(1);
  assert.deepEqual([36,37,38].map(x=>at(x).rpm),[30,0,60]);
  assert(storeGame());restoreGame();solveDrive();assert(at(37).disengaged);
  assert.deepEqual([36,37,38].map(x=>at(x).rpm),[30,0,60]);
  setBlock(38,48,42,AIR);setBlock(38,48,42,WIND);solveDrive();assert.equal(at(36).rpm,30);
  at(37).disengaged=false;solveDrive();assert(at(36).jam);
});
testGame('Motion: spring stores finite turns, cannot charge another spring, mill stops at exact depletion',()=>{
  const at=x=>devices.get(index(x,52,42));
  for(const [n,id] of [WIND,CLUTCH,MAINSPRING,MAINSPRING,MILL].entries())setBlock(32+n,52,42,id);
  turnDrive(18);assert.equal(at(34).charge,12);
  at(34).release=true;at(35).charge=0;turnDrive(1);
  assert(at(34).jam);assert.equal(at(34).charge,12);
  at(33).disengaged=true;
  inventory[WHEAT]=12;feedMachine(at(36),true);
  turnDrive(5);assert.equal(at(34).charge,9.5);assert.equal(at(35).charge,0);
  assert(storeGame());restoreGame();assert(at(34).release);
  turnDrive(50);assert.equal(at(34).charge,0);assert.equal(at(34).rpm,0);
  assert(!at(34).release);assert.equal(at(35).charge,0);
  assert.equal(bins(at(36)).ready,16);assert.equal(bins(at(36)).stock,4);
});
testGame('Motion: rig material bill, undo, rotation, mid-stroke save and restore, and full cycle',()=>{
  for(let turn=0;turn<4;turn++){
    const origin=[30+10*turn,55,41],at=(u,v,h=0)=>buildOffset(origin,turn,u-1,v,h);
    const spec={kind:'rig',turn},h=buildHistory();
    inventory[MAINSPRING]=0;assert(!h.place(spec,origin).ok);assert.equal(get(...origin),AIR);
    const cost=planBuild(spec,origin).cost;
    assert.equal(cost.get(PULLEY),2);assert.equal(cost.get(DRIVE_BELT),1);
    for(const [id,n] of cost)inventory[id]=n;
    assert(h.place(spec,origin).ok);assert(h.undo());assert.equal(inventory[PULLEY],2);
    assert(h.redo().ok);assert.equal(inventory[PULLEY],0);
    const driver=devices.get(index(...at(0,0)));driver.hand=2;
    turnDrive(1);assert.equal(get(...at(2,2,3)),WOOD);assert.equal(get(...at(2,2,2)),AIR);
    assert.equal(devices.get(index(...at(3,0))).large,true);
    assert(storeGame());restoreGame();turnDrive(1);
    assert.equal(get(...at(2,2,3)),AIR);assert.equal(get(...at(2,2,2)),WOOD);
    assert.equal(devices.get(index(...at(2,0))).charge,1);
  }
});
testGame('Motion: slider crank is phase-correct in reverse, stops at obstacles and ignores natural terrain',()=>{
  const arm=[60,50,45],rod=[60,50,46],near=[60,50,47],far=[60,50,48];
  setBlock(...arm,CRANK);setBlock(...rod,PISTON);solveDrive();
  const c=devices.get(index(...arm)),p=devices.get(index(...rod));
  assert(Math.abs(rodReach(0)-rodReach(Math.PI)-.49)<1e-10);
  const half=()=>{c.rpm=-30;advancePistons(c,1);c.angle-=Math.PI;};
  put(...near,ROCK);half();assert.equal(get(...near),ROCK);assert.equal(get(...far),AIR);half();
  setBlock(...near,BRICK);setBlock(...far,CHEST);half();assert(p.obstacle);half();
  setBlock(...far,AIR);Object.assign(player,{x:60.5,y:50,z:48.5});half();assert(p.obstacle);half();goHome();
  const k=gridSide(near,2,true);details.attach(k,panelKit('board'));half();assert(p.obstacle);half();
  details.take(k);half();assert.equal(get(...far),BRICK);
  setBlock(...near,WOOD);half();assert.equal(get(...near),WOOD);assert.equal(get(...far),BRICK);
  setBlock(...near,AIR);half();half();assert.equal(get(...near),BRICK);assert.equal(get(...far),AIR);
  c.rpm=60;advancePistons(c,4);assert.equal(get(...near),BRICK);
});
testGame('Motion: isolate, translate and restart a loaded drive without duplicating cargo',()=>{
  free=true;
  const h=buildHistory();assert(h.place({kind:'rig'},[55,47,50]).ok);
  const at=(x,z)=>devices.get(index(x,47,z));
  at(54,50).hand=10;turnDrive(1);
  at(55,50).disengaged=true;solveDrive();
  assert.equal(get(56,50,48),WOOD);assert.equal(at(56,50).charge,.5);
  assert.equal(shiftHull([54,47,48],[57,50,50],0,1),'');
  assert.equal(get(57,50,48),WOOD);assert.equal(get(56,50,48),AIR);
  assert(storeGame());restoreGame();assert(at(56,50).disengaged);
  at(57,50).release=true;turnDrive(3);
  assert.equal(get(57,50,48),AIR);assert.equal(get(57,49,48),WOOD);
  assert.equal(at(57,48).rpm,0);assert.equal(at(57,50).charge,0);
});

testGame('Signals: all logic truth tables, inverted contacts, orientation and invalid inputs',()=>{
  const part=(x,z,id,port=2)=>{setBlock(x,52,z,id);return Object.assign(devices.get(index(x,52,z)),{port});};
  const gate=part(51,51,LOGIC),a=part(50,51,LEVER),b=part(51,52,LEVER,5);
  const relay=part(52,51,RELAY),clutch=part(53,51,MAG_CLUTCH);
  relay.invert=true;
  for(const l of [true,false])for(const r of [true,false]){
    a.on=l;b.on=r;
    for(const [i,out] of [l&&r,l||r,l!==r].entries()){
      gate.gate=i;solveDrive();
      assert.equal(gate.signal,out);assert.equal(relay.signal,!out);
      assert.equal(clutch.disengaged,out);
    }
    gate.gate=3;solveDrive();assert(gate.fault);assert(clutch.disengaged);
    b.port=0;solveDrive();assert.equal(gate.signal,!l);assert.equal(clutch.disengaged,!l);
    b.port=5;
  }
  gate.port=3;solveDrive();assert.equal(relay.fault,'入力なし');assert(clutch.disengaged);
});
testGame('Signals: branched buses, deduplicated inputs, insulated faces and feedback isolation',()=>{
  const part=(x,z,id,port=2)=>{setBlock(x,52,z,id);return Object.assign(devices.get(index(x,52,z)),{port});};
  const gate=part(53,50,LOGIC),other=part(54,50,MAG_CLUTCH);
  const tap=part(52,49,MAG_CLUTCH);
  const bus=part(52,50,SIGNAL_BUS);
  part(52,51,SIGNAL_BUS);part(53,51,SIGNAL_BUS);
  const source=part(51,50,LEVER);source.on=true;
  solveDrive();assert.equal(gate.inputs,1);assert(gate.fault);assert(other.disengaged);assert(!tap.disengaged);
  const key=gridSide(pointOf(bus),2,false);
  details.attach(key,panelKit('board'));solveDrive();assert(tap.disengaged);
  details.take(key);solveDrive();assert(!tap.disengaged);
  part(53,49,LEVER,4).on=true;solveDrive();assert(other.signal);
  // The gate drives the wire feeding its own input via a relay.
  part(54,50,RELAY,4);part(54,51,SIGNAL_BUS);solveDrive();
  assert.equal(gate.fault,'循環配線');assert(!bus.signal);assert(tap.disengaged);
  assert(source.signal);
  setBlock(54,52,51,AIR);solveDrive();assert(gate.signal);assert(!tap.disengaged);
});
testGame('Signals: delay, reset, repeat and exact work across many transitions',()=>{
  const putAt=(x,id)=>{setBlock(x,50,47,id);return devices.get(index(x,50,47));};
  const lever=putAt(49,LEVER),clock=putAt(50,TIMER),clutch=putAt(51,MAG_CLUTCH);
  setBlock(51,50,46,WIND);setBlock(51,50,48,MAINSPRING);
  const spring=devices.get(index(51,50,48));spring.axis=clutch.axis=2;
  lever.on=true;turnDrive(1.25);
  for(let i=0;i<10;i++){solveDrive();updateGrid();deviceLights();}
  assert.equal(clock.phase,1.25);assert.equal(spring.charge??0,0);
  lever.on=false;turnDrive(2);assert.equal(clock.phase,0);
  lever.on=true;turnDrive(2.25);assert.equal(spring.charge,.25);
  lever.on=false;turnDrive(1);clock.repeat=true;clock.seconds=.5;turnDrive(1);
  assert.equal(spring.charge,.25);assert(!clock.signal);assert(clutch.disengaged);
  lever.on=true;turnDrive(8.75);assert.equal(spring.charge,4.75);assert(clutch.disengaged);
  spring.charge=.25;clock.phase=0;
  for(let i=0;i<875;i++)turnDrive(.01);
  assert(Math.abs(spring.charge-4.75)<1e-8);assert(clutch.disengaged);
});
testGame('Signals: timer save, resume, moving structure and rejection of invalid saved settings',()=>{
  const dev=x=>devices.get(index(x,52,50));
  for(const [i,id] of [LEVER,TIMER,MAG_CLUTCH].entries())setBlock(55-i,52,50,id);
  Object.assign(dev(55),{port:3,on:true});Object.assign(dev(54),{port:3,repeat:true,seconds:5});
  turnDrive(3.25);storeGame();restoreGame();solveDrive();
  assert.equal(dev(54).phase,3.25);assert(dev(53).signal);
  assert.equal(shiftHull([53,52,50],[55,52,50],0,1),'');
  turnDrive(1.75);assert.equal(dev(55).phase,5);assert(dev(54).disengaged);
  turnDrive(5);assert.equal(dev(55).phase,0);assert(!dev(54).disengaged);
  loadSignals([{key:dev(55).key,id:TIMER,phase:-1,port:99,seconds:-1},null]);
  assert.equal(dev(55).seconds,5);assert.equal(dev(55).port,3);assert.equal(dev(55).phase,0);
  setBlock(56,52,50,AIR);turnDrive(.5);assert(dev(54).disengaged);
});
testGame('Signals: daylight, proximity and water respect surface, range and impermeable faces',()=>{
  const putAt=(x,id)=>{setBlock(x,51,60,id);return devices.get(index(x,51,60));};
  const sun=putAt(43,PHOTO),human=putAt(44,PROXIMITY),water=putAt(45,WATER_PROBE);
  day=0;solveDrive();assert(sun.signal);assert(!human.signal);assert(!water.signal);
  setBlock(43,53,60,ROCK);solveDrive();assert(!sun.signal);setBlock(43,53,60,AIR);
  day=.5;Object.assign(player,{x:44.5,y:51,z:63.5});putAt(46,WATER);
  solveDrive();assert(!sun.signal);assert(human.signal);assert(water.signal);
  human.radius=2;
  const key=gridSide(pointOf(water),0,true);
  details.attach(key,panelKit('board'));solveDrive();assert(!human.signal);assert(!water.signal);
  details.take(key);details.attach(key,panelKit('fence'));solveDrive();assert(water.signal);
  setBlock(46,51,60,AIR);solveDrive();assert(!water.signal);
});
testGame('Signals: copper power detector, relay isolation and existing motor and lamp supply',()=>{
  const putAt=(x,z,id)=>{setBlock(x,45,z,id);return devices.get(index(x,45,z));};
  putAt(50,85,WIND);
  const probe=putAt(54,85,VOLT_PROBE),m=putAt(60,85,MOTOR),lamp=putAt(62,85,SENSOR);
  for(let x=51;x<62;x++)details.claim(details.edges,gridKey(0,[x,46,85]),'copper',loose);
  for(const x of [51,54,60,62])details.claim(details.points,gridKey(3,[x,46,85]),'copper',loose);
  solveDrive();assert(probe.signal);assert.equal(m.rpm,60);assert(poweredLoads.has(lamp.key));
  const r=putAt(60,86,RELAY);r.port=5;
  const l=putAt(62,86,RELAY);l.port=5;
  const lever=putAt(59,87,LEVER);
  for(let x=60;x<=62;x++)putAt(x,87,SIGNAL_BUS);
  solveDrive();assert.equal(m.rpm,0);assert(!poweredLoads.has(lamp.key));assert(probe.signal);
  lever.on=true;solveDrive();assert.equal(m.rpm,60);assert(poweredLoads.has(lamp.key));
  const cut=gridKey(0,[53,46,85]);details.release(details.edges,cut,loose);solveDrive();
  assert(!probe.signal);assert(r.signal);assert.equal(m.rpm,0);assert(!poweredLoads.has(lamp.key));
  details.claim(details.edges,cut,'copper',loose);solveDrive();assert(probe.signal);assert.equal(m.rpm,60);
  lever.on=false;solveDrive();assert.equal(m.rpm,0);putAt(60,86,AIR);solveDrive();assert.equal(m.rpm,60);
});
testGame('Signals: automatic rig works in all four rotations, pays once, stops on exit and resumes',()=>{
  for(let turn=0;turn<4;turn++){
    const origin=[25+turn*15,51,42],at=(u,v,h=0)=>buildOffset(origin,turn,u-1,v,h);
    const getD=(...a)=>devices.get(index(...at(...a))),history=buildHistory(),spec={kind:'rig',automatic:true,turn};
    setBlock(...at(0,0,5),ROCK);assert(planBuild(spec,origin).error);setBlock(...at(0,0,5),AIR);
    const p=planBuild(spec,origin);assert.equal(p.count,14);assert.equal(p.cost.size,13);
    for(const [id,n] of p.cost)inventory[id]=n;
    inventory[TIMER]=0;assert(!history.place(spec,origin).ok);assert.equal(inventory[LOGIC],1);
    inventory[TIMER]=1;assert(history.place(spec,origin).ok);assert(history.undo());assert(history.redo().ok);
    for(const [id] of p.cost)assert.equal(inventory[id],0);
    const arm=getD(2,2),lever=getD(0,1,1),t=getD(1,2);
    solveDrive();assert.equal(arm.rpm,0);
    const [x,y,z]=at(0,3);Object.assign(player,{x:x+.5,y,z:z+.5});
    tickFrontier(.5);assert.equal(get(...at(2,2,3)),WOOD);assert.equal(arm.rpm,60);
    tickFrontier(1.5);assert.equal(arm.rpm,0);assert.equal(get(...at(2,2,2)),WOOD);
    tickFrontier(2);assert.equal(arm.rpm,60);lever.on=false;solveDrive();assert.equal(arm.rpm,0);
    lever.on=true;turnDrive(.25);assert.equal(arm.rpm,60);
    goHome();solveDrive();assert.equal(arm.rpm,0);assert.equal(t.phase,0);
  }
});

testGame('Freight: a powered belt conserves its parcel through a panel, blocked exit, save, translation and stop',()=>{
  const at=x=>devices.get(index(x,50,44));
  setBlock(50,50,43,WIND);setBlock(50,50,44,CONVEYOR);setBlock(51,50,44,CONVEYOR);
  inventory[WOOD]=2;assert(loadParcel(at(50),WOOD));assert(!loadParcel(at(50),WOOD));assert.equal(inventory[WOOD],1);
  const wall=gridSide([50,50,44],0,true);details.attach(wall,panelKit('board'));
  turnDrive(1);assert(at(50).blocked);assert(!dig(at(50)));details.take(wall);
  turnDrive(.5);assert.equal(at(51).parcel,WOOD);assert(!at(50).parcel);
  turnDrive(.25);storeGame();restoreGame();
  assert.equal(at(51).travel,.25);assert.equal(shiftHull([50,50,43],[51,50,44],0,1),'');
  turnDrive(.25);assert.equal(at(52).parcel,WOOD);assert(at(52).blocked);
  setBlock(53,50,44,CHEST);setBlock(51,51,43,ROCK);turnDrive(5);
  assert.equal(boxTotal(index(53,50,44)),0);
  setBlock(51,51,43,AIR);turnDrive(2);assert.equal(boxTotal(index(53,50,44)),1);
  assert(!at(52).parcel);assert.equal(inventory[WOOD],1);
});
testGame('Freight: rotating axle, relay and manual stop gate a corner without producing free inventory',()=>{
  const part=(x,z,id)=>{setBlock(x,53,z,id);return devices.get(index(x,53,z));};
  const beltA=part(54,52,CONVEYOR),beltB=part(55,52,CONVEYOR);beltB.exitFace=4;
  part(55,53,CHEST);part(52,52,WIND);const axle=part(53,52,AXLE);
  const relay=part(54,51,RELAY);relay.port=4;const lever=part(54,50,LEVER);lever.port=4;
  free=true;assert(!loadParcel(beltA,FE));inventory[FE]=1;assert(loadParcel(beltA,FE));
  turnDrive(1);assert(beltA.inhibited);assert(!beltB.parcel);
  lever.on=true;axle.axis=2;turnDrive(1);assert(!beltA.driven);axle.axis=0;turnDrive(.5);
  beltB.paused=true;turnDrive(1);assert.equal(beltB.parcel,FE);beltB.paused=false;turnDrive(.5);
  assert.equal(chests.get(index(55,53,53))[FE],1);assert.equal(inventory[FE],0);
});

testGame('Freight: gravity hopper takes turns across stock, never pulls through closed faces or into a full cell',()=>{
  const part=(y,id)=>{setBlock(54,y,52,id);return devices.get(index(54,y,52));};
  const top=index(54,55,52),bottom=index(54,53,52);
  part(55,CHEST);const h=part(54,HOPPER);part(53,STORAGE_JAR);
  for(const id of [LOG,WOOD]){inventory[id]=3;transferStack(top,id,true,true);}
  const lid=gridSide(pointOf(h),1,true);
  details.attach(lid,panelKit('board'));turnDrive(1);assert.equal(boxTotal(top),6);
  details.take(lid);h.exitFace=2;turnDrive(4);assert.equal(boxTotal(top),5);assert.equal(h.parcel,LOG);assert(h.blocked);
  h.exitFace=0;turnDrive(.5);assert.equal(h.parcel,WOOD);assert.equal(boxTotal(bottom),1);
  h.paused=true;storeGame();restoreGame();turnDrive(2);assert.equal(boxTotal(top),4);
  devices.get(h.key).paused=false;turnDrive(3);
  assert.equal(boxTotal(top),0);assert.equal(chests.get(bottom)[WOOD],3);assert.equal(chests.get(bottom)[LOG],3);
});

testGame('Freight: sorter follows both relative branches, feeds power around a bend and holds blocked matches',()=>{
  const part=(x,z,id)=>{setBlock(x,49,z,id);return devices.get(index(x,49,z));};
  const d=part(50,50,SORTER);d.filterId=LOG;
  for(const face of horizontalPorts)for(const left of [true,false]){
    d.exitFace=face;d.left=left;
    const [a,,b]=facesAround[face];
    assert.deepEqual(facesAround[sortExit(d)],[left?b||0:-b||0,0,left?-a||0:a||0]);
  }
  d.exitFace=2;d.left=false;
  part(49,50,WIND);part(51,50,CHEST);part(50,51,CONVEYOR);part(50,52,CHEST);
  const east=index(51,49,50),south=index(50,49,52);
  const belt=devices.get(index(50,49,51));belt.exitFace=4;
  putParcel(d,LOG);turnDrive(1);assert.equal(chests.get(south)[LOG],1);
  putParcel(d,WOOD);turnDrive(.5);assert.equal(chests.get(east)[WOOD],1);
  d.left=true;putParcel(d,LOG);turnDrive(2);assert(d.blocked);assert.equal(boxTotal(east),1);
  storeGame();restoreGame();part(50,49,CHEST);turnDrive(.5);
  assert.equal(chests.get(index(50,49,49))[LOG],1);assert.equal(boxTotal(east),1);
});

testGame('Freight: two powered handlers deliver to and remove from a mill without bypassing speed or receipts',()=>{
  const part=(x,z,id)=>{setBlock(x,52,z,id);return devices.get(index(x,52,z));};
  const input=index(48,52,52),out=index(52,52,52);
  part(48,52,CHEST);part(49,52,HANDLER);part(49,51,WIND);
  const mill=part(50,52,MILL);mill.axis=2;
  part(51,52,HANDLER);part(51,51,WIND);part(52,52,CHEST);
  for(const id of [SOIL,WHEAT]){inventory[id]=2;transferStack(input,id,true,true);}
  turnDrive(1);assert.equal(bins(mill).stock,1);assert.equal(chests.get(input)[SOIL],2);
  storeGame();restoreGame();turnDrive(10);
  const b=bins(devices.get(mill.key));assert.equal(b.stock,2);assert.equal(b.ready,0);
  const wheel=part(50,51,WHEEL);wheel.hand=20;turnDrive(1);assert.equal(b.work,0);
  wheel.axis=2;turnDrive(6);assert.equal(b.ready,3);
  assert.equal(devices.get(index(51,52,52)).parcel,FLOUR);
  storeGame();restoreGame();turnDrive(4);assert.equal(chests.get(out)[FLOUR],4);
  assert.equal(boxTotal(input),2);assert.equal(boxTotal(out),4);
});
testGame('Freight: handlers limit intake, preserve a reserved item on disconnection and respect mill capacity',()=>{
  const part=(x,z,id)=>{setBlock(x,52,z,id);return devices.get(index(x,52,z));};
  const src=index(42,52,49);part(42,49,CHEST);const arm=part(43,49,HANDLER);
  part(43,48,WIND);const saw=part(44,49,SAWMILL),b=bins(saw);
  inventory[LOG]=2;transferStack(src,LOG,true,true);arm.filterId=WOOD;
  turnDrive(1);assert(!arm.parcel);arm.filterId=0;b.stock=32;
  turnDrive(1);assert.equal(boxTotal(src),2);b.stock=31;
  turnDrive(.5);assert.equal(arm.parcel,LOG);part(44,49,AIR);turnDrive(1);
  assert(!dig(arm));assert.equal(boxTotal(src),1);assert(arm.blocked);
  part(44,49,CHEST);turnDrive(.5);assert.equal(boxTotal(saw.key),1);assert.equal(arm.parcel,LOG);
});

testGame('Freight: each automatic order uses actual crafting inputs, returns reusable tools and produces one real batch',()=>{
  const at=[65,49,62];setBlock(...at,ASSEMBLER);setBlock(64,49,62,WIND);
  const d=devices.get(index(...at));
  assert.equal(workOrders.size,recipes.length);
  for(const [id,n,cost] of recipes){
    assert(setOrder(d,id));inventory.fill(0);
    for(const [m,q] of cost)inventory[m]=q;
    const gear=requires[id]||[],tools=gear.filter(t=>!hearths.includes(t)&&!village.stations.has(t));
    for(const t of gear.filter(t=>village.stations.has(t)))setBlock(65,49,63,t);
    for(const t of tools)inventory[t]=1;
    for(const [i,t] of gear.filter(t=>hearths.includes(t)).entries()){
      const pos=[66+i,49,62];setBlock(...pos,t);inventory[FUEL]++;assert(fireState(devices.get(index(...pos)),true));
    }
    supplyOrder(d);assert.equal(orderWait(d),'',materials[id][0]);
    assert.equal(inventory.reduce((a,b)=>a+b),0);
    turnDrive(1.99);assert.equal(d.job.ready,0);
    turnDrive(.01);assert.equal(d.job.ready,n,materials[id][0]);
    collectOrder(d,true);assert.equal(inventory[id],n);
    for(const t of tools)assert.equal(inventory[t],1);
    assert.equal(inventory.reduce((a,b)=>a+b),n+tools.length);
  }
});
testGame('Freight: iron plate requires a local lit forge and installed mallet even in free build, pause resumes without duplication',()=>{
  free=true;
  const pos=[53,51,58],getBench=()=>devices.get(index(...pos));
  setBlock(...pos,ASSEMBLER);setBlock(52,51,58,WIND);setOrder(getBench(),IRON);
  const forge=[57,51,58];setBlock(...forge,FORGE);
  const light=()=>fireState(devices.get(index(...forge)),true);
  inventory[FE]=2;supplyOrder(getBench());turnDrive(4);
  assert.equal(getBench().job.seconds,0);assert(light());turnDrive(4);assert.equal(getBench().job.ready,0);
  inventory[MALLET]=1;supplyOrder(getBench());turnDrive(.75);
  assert.equal(getBench().job.seconds,.75);assert(!setOrder(getBench(),WOOD));assert(!dig(getBench()));
  fireState(devices.get(index(...forge)),false);turnDrive(10);assert.equal(getBench().job.seconds,.75);
  assert(storeGame());restoreGame();assert(light());turnDrive(1.25);
  assert.equal(getBench().job.ready,4);collectOrder(getBench(),true);collectOrder(getBench(),true);
  assert.equal(inventory[IRON],4);assert.equal(inventory[FE],0);assert.equal(inventory[MALLET],1);
});
testGame('Freight: logistics blueprint rotates, charges parts, separates stock and ships a chest made from four planks',()=>{
  for(let turn=0;turn<4;turn++){
    const origin=[32+turn*16,52,49],at=(x,z=0,y=0)=>buildOffset(origin,turn,x-2,z,y);
    const spec={kind:'rig',factory:true,turn},p=planBuild(spec,origin),h=buildHistory();
    assert.equal(p.cost.get(CHEST),3);assert.equal(p.count,9);
    for(const [id,q] of p.cost)inventory[id]=q;
    inventory[HANDLER]=0;assert(!h.place(spec,origin).ok);inventory[HANDLER]=1;
    assert(h.place(spec,origin).ok);assert(h.undo());assert(h.redo().ok);
    const top=index(...at(0,0,1)),side=index(...at(1,1)),end=index(...at(5));
    for(const [id,q] of [[WOOD,4],[GRASS,2]]){inventory[id]=q;transferStack(top,id,true,true);}
    assert(!h.undo());turnDrive(2.25);assert(storeGame());restoreGame();
    turnDrive(15);assert.equal(boxTotal(top),0);
    assert.equal(chests.get(side)[GRASS],2);assert.equal(boxTotal(side),2);
    assert.equal(chests.get(end)[CHEST],1);assert.equal(boxTotal(end),1);
    assert.equal(freightLine.reduce((n,d)=>n+freightMass(d),0),0);
  }
});
testGame('Freight: feed a ship part from a mixed box, stop on power loss and move the occupied assembler intact',()=>{
  const putAt=(x,id)=>{setBlock(x,51,55,id);return devices.get(index(x,51,55));};
  putAt(45,CHEST);const input=index(45,51,55),out=index(49,51,55);
  putAt(46,HANDLER);const a=putAt(47,ASSEMBLER);putAt(48,HANDLER);putAt(49,CHEST);
  setOrder(a,THRUSTER);setBlock(47,51,54,WIND);
  for(const [id,n] of [[SOIL,3],...workOrders.get(THRUSTER).materials]){
    inventory[id]=n;transferStack(input,id,true,true);
  }
  turnDrive(4);assert.equal(boxTotal(input),3);
  setBlock(47,52,54,ROCK);const t=a.job.seconds;turnDrive(5);
  assert.equal(a.job.seconds,t);assert.equal(workMass(a),6);
  setBlock(47,52,54,AIR);assert.equal(shiftHull([45,51,54],[49,51,55],2,1),'');
  turnDrive(6);assert.equal(boxTotal(out),0);
  assert.equal(chests.get(index(49,51,56))[THRUSTER],1);
  assert.equal(boxTotal(index(45,51,56)),3);
});
testGame('Freight: output saturation, single-batch supply, unloading and two sources competing for one merge',()=>{
  const add=(x,z,id)=>{setBlock(x,52,z,id);return devices.get(index(x,52,z));};
  const a=add(55,55,ASSEMBLER);add(55,54,WIND);setOrder(a,WOOD);
  inventory[LOG]=18;assert.equal(supplyOrder(a,1),1);assert.equal(supplyOrder(a,1),0);
  assert.equal(supplyOrder(a,8),7);turnDrive(17);assert.equal(a.job.ready,32);assert.equal(supplyOrder(a,8),8);
  turnDrive(20);assert.equal(a.job.stock[LOG],8);assert.equal(a.job.ready,32);assert.equal(a.job.seconds,0);
  collectOrder(a);turnDrive(2);assert.equal(a.job.ready,4);collectOrder(a,true);
  assert.equal(inventory[LOG],9);assert.equal(inventory[WOOD],68);
  const b=add(57,54,CONVEYOR),c=add(58,53,CONVEYOR),merge=add(58,54,CONVEYOR);
  add(56,54,WIND);add(59,54,CHEST);c.exitFace=4;
  putParcel(b,GRASS);putParcel(c,WOOD);turnDrive(.5);
  assert(merge.parcel);assert.equal([b,c].filter(d=>d.parcel).length,1);turnDrive(2);
  const box=chests.get(index(59,52,54));assert.equal(box[GRASS],1);assert.equal(box[WOOD],1);
});

testGame('Gather: drill excavates real terrain, feeds a belt and separates ore, conserving the save across a stop',()=>{
  const at=(x,z,id)=>{setBlock(x,28,z,id);return devices.get(index(x,28,z));};
  const drill=at(61,83,MINER),key=drill.key;
  assert.equal(get(61,27,83),ORE);
  at(61,82,WIND);at(62,83,CONVEYOR);at(63,83,SORTER).filterId=ORE;
  at(63,84,CHEST);at(64,83,CHEST);
  const dest=index(63,28,84),waste=index(64,28,83);
  turnDrive(4);assert(drill.paused);assert(!putParcel(drill,WOOD));assert(!drill.parcel);
  drill.depth=32;drill.paused=false;turnDrive(1.5);at(61,82,AIR);turnDrive(2);
  assert.equal(get(61,27,83),ORE);assert(storeGame());restoreGame();
  assert.equal(devices.get(key).depth,32);at(61,82,WIND);turnDrive(.5);
  assert.equal(get(61,27,83),AIR);assert.equal(devices.get(key).parcel,ORE);
  devices.get(key).paused=true;turnDrive(3);assert.equal(boxTotal(dest),0);
  devices.get(key).paused=false;turnDrive(1.5);assert.equal(chests.get(dest)[ORE],1);
  assert.equal(boxTotal(waste),0);assert.equal(inventory[ORE],0);
  assert(storeGame());restoreGame();assert.equal(get(61,27,83),AIR);assert.equal(boxTotal(dest),1);
});

testGame('Gather: a blocked outlet holds the actual drop and stops excavation until cleared',()=>{
  const x=46,y=54,z=64,key=index(x,y,z);
  setBlock(x,y,z,MINER);setBlock(x-1,y,z,WIND);
  const d=devices.get(key);d.paused=false;
  put(x,y-1,z,IRON_ORE);put(x,y-2,z,ROCK);turnDrive(20);
  assert.equal(d.parcel,IRON_ORE);assert(d.blocked);assert.equal(get(x,y-2,z),ROCK);
  assert(!dig(d));assert.equal(freightMass(d),1);
  setBlock(x+1,y,z,HANDLER);setBlock(x+2,y,z,CHEST);
  const arm=devices.get(index(x+1,y,z));arm.filterId=ROCK;turnDrive(3);
  assert.equal(d.parcel,IRON_ORE);arm.filterId=IRON_ORE;turnDrive(1);
  assert.equal(chests.get(index(x+2,y,z))[IRON_ORE],1);
  turnDrive(2);assert.equal(d.parcel,ROCK);assert(storeGame());restoreGame();
  assert.equal(devices.get(key).parcel,ROCK);
  assert.equal(chests.get(index(x+2,y,z))[IRON_ORE],1);
});

testGame('Gather: bedrock, shafts through air, water, placed blocks, crops, shared fittings and depth limits',()=>{
  const p=[39,52,51];setBlock(...p,MINER);
  const d=devices.get(index(...p)),pos=[39,43,51],key=index(...pos);
  for(let y=42;y<52;y++)put(39,y,51,AIR);
  put(...pos,TITAN_ORE);assert(drillTarget(d).reason);d.depth=32;
  assert.equal(drillTarget(d).id,TITAN_ORE);
  const lid=gridSide([39,48,51],1,true);details.attach(lid,panelKit('board'));
  assert(drillTarget(d).reason);details.take(lid);
  put(39,45,51,WATER);assert(drillTarget(d).reason);put(39,45,51,AIR);
  details.claim(details.edges,boxSlots(pos).edges[0],'copper',loose,true);
  assert(drillTarget(d).reason);details.edges.clear();
  put(...pos,SOIL);crops.set(key,{x:39,y:43,z:51,id:WHEAT,paid:true,age:0});
  assert(drillTarget(d).reason);setBlock(...pos,ROCK);assert(drillTarget(d).reason);
  put(...pos,AIR);put(39,42,51,LOG);assert(drillTarget(d).reason);
  d.depth=0;assert.equal(drillTarget({...d,y:BOTTOM+1}).reason,'岩盤に到達');
  assert.equal(get(39,BOTTOM,51),ROCK);
});

testGame('Gather: harvest one natural cherry trunk, save the stump, protect its airspace and grow exactly the cut logs back',()=>{
  const p=[55,25,84],key=index(...p),dest=index(58,25,84);
  const at=(x,z,id)=>{setBlock(x,25,z,id);return devices.get(index(x,25,z));};
  const d=at(56,84,LOGGER),wheel=at(56,83,WHEEL);wheel.axis=2;wheel.hand=20;
  at(57,84,CONVEYOR);at(58,84,CHEST);
  d.paused=false;assert.equal(treeTarget(d).remaining,5);
  turnDrive(1.5,true);assert.equal(d.parcel,LOG);assert.equal(get(55,30,84),AIR);
  assert(storeGame());restoreGame();turnDrive(10,true);
  assert.equal(chests.get(dest)[LOG],5);assert.equal(get(...p),LOG);assert.equal(get(55,26,84),AIR);
  assert.equal(stumps.get(key).cut,5);
  devices.get(d.key).paused=true;tickCrops(30);assert(storeGame());restoreGame();
  const left=60-stumps.get(key).age;tickCrops(left-.01);assert.equal(get(55,26,84),AIR);
  Object.assign(player,{x:55.5,y:26,z:84.5});tickCrops(1);assert.equal(get(55,26,84),AIR);
  Object.assign(player,spawn);setBlock(55,26,84,WOOD);tickCrops(10);
  assert.equal(get(55,26,84),WOOD);assert.equal(get(55,27,84),AIR);
  setBlock(55,26,84,AIR);tickCrops(.5);
  assert(!stumps.has(key));assert.equal(get(55,30,84),LOG);assert.equal(get(55,31,84),BLOOM);
  assert(storeGame());restoreGame();assert.equal(treeTarget(devices.get(d.key)).remaining,5);
  assert.equal(chests.get(dest)[LOG],5);
});

testGame('Gather: powered sawmill accepts cut logs from an arm and ships six boards per log',()=>{
  const at=(x,z,id)=>{setBlock(x,24,z,id);return devices.get(index(x,24,z));};
  const d=at(48,93,LOGGER);at(49,93,HANDLER);
  const saw=at(50,93,SAWMILL);saw.axis=2;at(51,93,HANDLER);at(52,93,CHEST);
  for(const x of [48,50,51]){
    const engine=at(x,92,STEAM);inventory[FUEL]++;assert(fireState(engine,true));
  }
  assert.equal(treeTarget(d).remaining,3);d.paused=false;tickFrontier(24);
  assert.equal(saw.rpm,90);assert.equal(chests.get(index(52,24,93))[WOOD],18);
  assert.equal(get(47,24,93),LOG);assert.equal(get(47,25,93),AIR);
});

testGame('Gather: loggers respect protected details, player timbers and other cutters, and never revive uprooted trees',()=>{
  const p=[55,25,84],key=index(...p);
  setBlock(56,25,84,LOGGER);setBlock(54,25,84,LOGGER);
  const d=devices.get(index(56,25,84)),e=devices.get(index(54,25,84));e.exitFace=3;
  const face=gridSide([55,27,84],0,true);
  details.attach(face,panelKit('board'));assert(treeTarget(d).reason);details.take(face);
  cutTimber(d);cutTimber(e);assert.equal(stumps.get(key).cut,2);
  assert.equal(get(55,28,84),LOG);assert.equal(get(55,29,84),AIR);
  setBlock(55,27,84,LOG);assert(treeTarget(d).reason);tickCrops(61);
  assert(!stumps.has(key));assert.equal(get(55,29,84),AIR);
  setBlock(55,25,84,AIR);tickCrops(100);assert.equal(get(...p),AIR);
  setBlock(55,25,84,LOG);assert(treeTarget(e).reason);
});

testGame('Gather: every crop grows on real soil, keeps one seed and exports only the surplus, with irrigation and repeated harvest',()=>{
  const at=(x,z,id)=>{setBlock(x,57,z,id);return devices.get(index(x,57,z));};
  const d=at(40,40,FARM),dest=index(42,57,40),key=index(39,56,40);
  at(40,39,WIND);at(41,40,CONVEYOR);at(42,40,CHEST);
  d.paused=false;free=true;
  assert.equal(Object.keys(plant).length,17);
  for(const id of Object.keys(plant).map(Number))for(const soil of [SOIL,SOIL_RICH]){
    setBlock(39,56,40,soil);
    put(39,56,41,soil===SOIL_RICH?WATER:AIR);
    assert(selectSeed(d,id));inventory[id]=1;
    assert.equal(supplySeeds(d),1);assert.equal(supplySeeds(d),0);assert.equal(inventory[id],0);
    assert(!selectSeed(d,MAIZE));assert(!dig(d));
    const prev=boxTotal(dest);
    turnDrive(1,true);let c=crops.get(key);assert.equal(c.id,id);assert(c.paid);assert.equal(d.seeds,0);
    const rate=soil===SOIL_RICH?3:1,n=soil===SOIL_RICH?3:2;
    assert.equal(cropRate(c),rate);
    const time=Math.ceil(plant[id].seconds/rate);
    turnDrive(time-1,true);assert(!d.parcel);assert.equal(boxTotal(dest),prev);
    turnDrive(1,true);assert.equal(freightMass(d),n);assert.equal(crops.get(key).age,0);
    // Claims rotate at each tick. Count the belt and sender while the
    // destination drains, including a tick where the belt is still full.
    const beltDevice=devices.get(index(41,57,40));
    const check=total=>{
      for(let step=0;step<8;step++){
        assert.equal(boxTotal(dest)+freightMass(d)+freightMass(beltDevice),total);
        turnDrive(.5,true);
      }
      assert.equal(boxTotal(dest),total);assert.equal(freightMass(d),0);
    };
    check(prev+n);
    turnDrive(time-4,true);check(prev+2*n);assert.equal(inventory[id],0);
    assert.equal(crops.get(key).id,id);
  }
});

testGame('Gather: arms select seeds from mixed stock, plant nine reachable plots in every direction, skip unpaid and foreign crops',()=>{
  const at=(x,z,id)=>{setBlock(x,56,z,id);return devices.get(index(x,56,z));};
  const d=at(41,41,FARM);
  for(let x=38;x<=44;x++)for(let z=38;z<=44;z++)setBlock(x,55,z,SOIL);
  for(const i of horizontalPorts){
    d.exitFace=i;
    const f=scanField(d),[a,,b]=facesAround[i];
    assert.equal(new Set(f.open.map(t=>t.key)).size,9);
    for(const t of f.open)assert((41-t.x)*a+(41-t.z)*b>=1);
    const panel=gridSide(pointOf(d),i<4?0:2,i===3||i===5);details.attach(panel,panelKit('bars'));
    assert.equal(scanField(d).open.length,0);details.take(panel);
  }
  d.exitFace=2;const src=index(41,56,43);at(41,43,CHEST);
  const arm=at(41,42,HANDLER);arm.exitFace=5;at(41,40,WIND);at(42,41,CHEST);
  assert(selectSeed(d,SOY));d.paused=false;
  for(const id of [SOY,WOOD,RICE]){inventory[id]=9;transferStack(src,id,true,true);}
  turnDrive(12,true);
  assert.equal(scanField(d).growing,9);assert.equal(chests.get(src)[SOY],0);
  assert.equal(boxTotal(src),18);assert(!arm.parcel);assert.equal(d.seeds,0);
  const [a,b]=[...crops.values()];a.paid=false;b.id=RICE;
  turnDrive(70,true);assert.equal(scanField(d).other,2);
  assert.equal(chests.get(index(42,56,41))[SOY],14);assert.equal(a.age,plant[SOY].seconds);
  assert.equal(b.age,plant[RICE].seconds);
});

testGame('Gather: tilling is opt-in, exports hemp, saves the output and seeds, and waits through a jam and loss of drive',()=>{
  const at=(x,z,id)=>{setBlock(x,57,z,id);return devices.get(index(x,57,z));};
  const d=at(62,62,FARM),key=index(61,56,62);
  at(62,61,WIND);setBlock(61,56,62,GRASS);d.paused=false;
  inventory[MAIZE]=12;assert(selectSeed(d,MAIZE));assert.equal(supplySeeds(d),9);assert.equal(inventory[MAIZE],3);
  assert(!receiveSeed(d,MAIZE));turnDrive(3,true);assert.equal(get(61,56,62),GRASS);
  d.till=true;turnDrive(1,true);assert.equal(d.parcel,HEMP);assert.equal(d.seeds,8);
  assert.equal(crops.get(key).id,MAIZE);assert.equal(get(61,56,62),SOIL);
  turnDrive(60,true);assert(d.blocked);assert.equal(freightMass(d),9);assert(storeGame());restoreGame();
  const farm=devices.get(d.key);assert.equal(farm.parcel,HEMP);assert(farm.till);assert.equal(farm.seeds,8);
  at(63,62,CHEST);turnDrive(1.5,true);
  assert.equal(farm.parcel,MAIZE);assert.equal(farm.extra,1);assert.equal(freightMass(farm),10);
  turnDrive(.5,true);assert.equal(farm.extra,0);assert.equal(farm.parcel,MAIZE);
  at(62,61,AIR);turnDrive(60,true);assert.equal(boxTotal(index(63,57,62)),2);
  assert(storeGame());restoreGame();at(62,61,WIND);turnDrive(.5,true);
  const box=chests.get(index(63,57,62));assert.equal(box[MAIZE],2);assert.equal(box[HEMP],1);
});

testGame('Gather: supply from a hopper, mill farm wheat, save a partial batch without recreating a seed',()=>{
  const at=(x,y,z,id)=>{setBlock(x,y,z,id);return devices.get(index(x,y,z));};
  const farm=at(50,52,52,FARM),source=index(50,54,52),out=index(54,52,52);
  at(49,51,52,SOIL);at(50,53,52,HOPPER);at(50,54,52,CHEST);inventory[WHEAT]=1;
  assert.equal(transferStack(source,WHEAT,true,true),1);
  at(51,52,52,HANDLER);const mill=at(52,52,52,MILL);mill.axis=2;
  at(53,52,52,HANDLER);at(54,52,52,CHEST);
  at(50,52,51,WIND);at(53,52,51,WIND);
  farm.paused=false;turnDrive(50,true);
  assert.equal(boxTotal(source),0);assert.equal(crops.get(index(49,51,52)).id,WHEAT);
  assert.equal(bins(mill).stock,2);assert.equal(boxTotal(out),0);assert(storeGame());restoreGame();
  const wheel=at(52,52,51,WHEEL);wheel.axis=2;wheel.hand=20;
  turnDrive(10,true);
  assert.equal(chests.get(out)[FLOUR],4);assert.equal(inventory[WHEAT],0);assert.equal(boxTotal(source),0);
});

testGame('Gather: relay freezes an in-flight harvest, moving a loaded farm never duplicates seeds, crops or output',()=>{
  const at=(x,z,id)=>{setBlock(x,57,z,id);return devices.get(index(x,57,z));};
  const farm=at(46,43,FARM);farm.paused=false;
  at(46,44,WIND);const relay=at(46,42,RELAY);relay.port=4;
  const lever=at(46,41,LEVER);lever.port=4;
  setBlock(45,56,43,SOIL_RICH);inventory[WHEAT]=3;supplySeeds(farm);
  turnDrive(5,true);assert(farm.inhibited);assert.equal(farm.seeds,3);
  lever.on=true;turnDrive(24,true);assert.equal(farm.parcel,WHEAT);assert.equal(farm.extra,2);
  lever.on=false;at(47,43,CHEST);turnDrive(3,true);assert.equal(freightMass(farm),5);
  assert.equal(shiftHull([46,57,41],[47,57,44],0,1),'');
  assert.equal(farm.x,47);assert.equal(freightMass(farm),5);
  assert.equal(crops.size,1);assert(crops.has(index(45,56,43)));
  assert(storeGame());restoreGame();
  const moved=devices.get(index(47,57,43));
  assert.equal(freightMass(moved),5);assert.equal(moved.extra,2);
  devices.get(index(47,57,41)).on=true;turnDrive(2,true);
  assert.equal(chests.get(index(48,57,43))[WHEAT],3);
  assert.equal(freightMass(moved),2);assert.equal(crops.size,1);
});

testGame('Factory: 17 thermal processes across six stations take real materials and retain installed tools',()=>{
  assert.equal(programs.size,17);
  for(const p of programs.values()){
    setBlock(52,45,61,p.station);const d=devices.get(index(52,45,61));
    assert(!heatAccepts(d,p.input[0][0]));assert(startHeatLine(d,p.key));
    assert(!startHeatLine(d,p.key));assert(!receiveHeat(d,LOG));
    const h=d.heat;free=true;
    for(const [m,n] of p.input)for(let i=0;i<n;i++)assert(receiveHeat(d,m));
    if(p.tools.length)assert.equal(h.left,0);
    for(const t of p.tools){assert(receiveHeat(d,t));assert(!receiveHeat(d,t));}
    assert.equal(h.left,1);
    tickHeat(50);assert.equal(h.ready,0);assert.equal(h.progress,0);
    if(d.id!==EAF)assert(fireState(d,true));
    else{
      setBlock(49,45,61,WIND);
      for(const x of [50,51])details.claim(details.edges,gridKey(0,[x,46,61]),'copper',loose);
      for(const x of [50,52])details.claim(details.points,gridKey(3,[x,46,61]),'copper',loose);
    }
    h.temperature=100;
    if(needsAir(d)){tickHeat(60);assert.equal(h.ready,0);h.air=15;}
    tickHeat(p.seconds);
    assert.equal(h.ready,p.output,p.key);assert.equal(emptyHeat(d),p.output);
    assert.equal(h.key,p.key);assert(h.auto);
    for(const t of p.tools)assert.equal(h.tray[t],1);
    stopHeatLine(d);assert(!h.auto);assert.equal(h.key,'');assert(!furnaceBusy(d.key));
    setBlock(49,45,61,AIR);details.restore(null);
  }
});
testGame('Factory: mixed ore chest to smelter and arm discharge, save between individual ingots',()=>{
  const putAt=(x,z,id)=>{setBlock(x,46,z,id);return devices.get(index(x,46,z));};
  const src=index(59,46,60),dest=index(63,46,60);
  putAt(59,60,CHEST);putAt(60,60,HANDLER);putAt(60,59,WIND);
  const d=putAt(61,60,FORGE);putAt(62,60,HANDLER);putAt(62,59,WIND);putAt(63,60,CHEST);
  for(const [m,n] of [[IRON_ORE,4],[COAL,2],[WOOD,3]]){inventory[m]=n;transferStack(src,m,true,true);}
  assert(startHeatLine(d,'iron'));inventory[FUEL]=1;fireState(d,true);
  tickFrontier(22.5);assert(d.heat.ready>0&&d.heat.ready<5);assert.equal(d.heat.left,1);
  assert.equal(boxTotal(src),3);assert(storeGame());restoreGame();
  const f=devices.get(d.key);assert(f.heat.auto);tickFrontier(15.5);
  assert.equal(chests.get(dest)[FE],10);assert.equal(f.heat.key,'iron');assert.equal(inventory[FE],0);
  assert.equal(fuelSeconds.get(f.key),22);assert.equal(chests.get(src)[WOOD],3);
});
testGame('Factory: partial furnace tray, full output limit, cancellation and saved tool ownership',()=>{
  setBlock(64,46,62,FORGE);const k=index(64,46,62),d=devices.get(k);
  assert(startHeatLine(d,'plates'));assert(receiveHeat(d,MALLET));assert(receiveHeat(d,FE));assert(!dig(d));
  assert.equal(freightMass(d),2);assert(storeGame());restoreGame();
  const f=devices.get(k),h=f.heat;
  for(let i=1;i<32;i++)assert(receiveHeat(f,FE));
  assert(!receiveHeat(f,FE));assert.equal(h.left,16);
  inventory[FUEL]=3;fireState(f,true);tickFrontier(17);
  assert.equal(h.ready,5);assert.equal(h.left,15);
  h.ready--;assert(!receiveHeat(f,FE));assert.equal(emptyHeat(f),4);
  assert(receiveHeat(f,FE));stopHeatLine(f);
  assert.equal(inventory[FE],31);assert.equal(inventory[MALLET],1);assert.equal(inventory[IRON],4);
  stopHeatLine(f);assert.equal(inventory[FE],31);assert.equal(freightMass(f),0);
});
testGame('Factory: miner and hopper feed different ingredients through separate ports for automatic iron',()=>{
  const part=(x,y,z,id)=>{setBlock(x,y,z,id);return devices.get(index(x,y,z));};
  const m=part(50,49,55,MINER);m.paused=false;part(50,49,54,WIND);
  put(50,48,55,IRON_ORE);put(50,47,55,IRON_ORE);put(50,46,55,ROCK);
  part(51,49,55,CONVEYOR);const f=part(52,49,55,FORGE);
  part(52,50,55,HOPPER);part(52,51,55,CHEST);
  part(53,49,55,HANDLER);part(53,49,54,WIND);part(54,49,55,CHEST);
  inventory[COAL]=1;transferStack(index(52,51,55),COAL,true,true);
  inventory[FUEL]=1;fireState(f,true);startHeatLine(f,'iron');
  tickFrontier(30);
  assert.equal(chests.get(index(54,49,55))[FE],5);
  assert.equal(boxTotal(index(52,51,55)),0);assert.equal(fuelSeconds.get(f.key),30);
  assert.equal(devices.get(index(51,49,55)).parcel,ROCK);
});

testGame('Factory: a fuel hopper primes one cold hearth, never lights it and handles long frames and a manual stop',()=>{
  const at=(y,id)=>{setBlock(42,y,47,id);return devices.get(index(42,y,47));};
  const d=at(46,FORGE),h=at(47,HOPPER),src=index(42,48,47);at(48,CHEST);
  inventory[FUEL]=4;inventory[ROCK]=1;for(const id of [FUEL,ROCK])transferStack(src,id,true,true);
  assert(setFuelPort(h,true));tickFrontier(3);assert.equal(fuelSeconds.get(d.key),60);
  assert(!fires.has(d.key));assert.equal(boxTotal(src),4);
  fireState(d,true);tickFrontier(115);assert.equal(fuelSeconds.get(d.key),65);
  assert.equal(chests.get(src)[FUEL],1);assert.equal(chests.get(src)[ROCK],1);
  fireState(d,false);tickFrontier(70);assert.equal(fuelSeconds.get(d.key),65);assert(!fires.has(d.key));
  fireState(d,true);tickFrontier(35.5);assert.equal(h.parcel,FUEL);
  fireState(d,false);tickFrontier(10);assert.equal(h.parcel,FUEL);assert(!fires.has(d.key));
  assert(storeGame());restoreGame();const feeder=devices.get(h.key);
  assert(feeder.fuelMode);assert.equal(feeder.parcel,FUEL);
  assert(fireState(devices.get(d.key),true));tickFrontier(1);
  assert.equal(fuelSeconds.get(d.key),88.5);assert.equal(boxTotal(src),1);
});
testGame('Factory: fuel and material charcoal are separate; two lines cannot spend the same fuel slot twice',()=>{
  const at=(x,z,id)=>{setBlock(x,51,z,id);return devices.get(index(x,51,z));};
  const d=at(60,60,FORGE),west=at(59,60,CONVEYOR),north=at(60,59,CONVEYOR);
  at(58,60,WIND);at(60,58,WIND);north.exitFace=4;startHeatLine(d,'iron');
  putParcel(west,IRON_ORE);assert(!setFuelPort(west,true));tickFrontier(.5);
  putParcel(west,COAL);tickFrontier(.5);assert.equal(d.heat.tray[COAL],1);assert(!fuelSeconds.has(d.key));
  for(const f of [west,north]){assert(setFuelPort(f,true));assert(!putParcel(f,IRON_ORE));assert(putParcel(f,COAL));}
  tickFrontier(1);assert.equal(fuelSeconds.get(d.key),180);assert.equal(freightMass(west)+freightMass(north),1);
  assert(receiveHeat(d,IRON_ORE));fireState(d,true);tickFrontier(151);
  assert.equal(d.heat.ready,5);assert.equal(fuelSeconds.get(d.key),209);
  assert.equal(freightMass(west)+freightMass(north),0);
});
testGame('Factory: filtered arm only removes fuel on demand; partitions, disconnected outlets and arc furnaces block fuel',()=>{
  const at=(x,z,id)=>{setBlock(x,51,z,id);return devices.get(index(x,51,z));};
  const src=index(58,51,60);at(58,60,CHEST);
  const d=at(59,60,HANDLER);at(59,59,WIND);at(60,60,EAF);
  inventory[WOOD]=4;inventory[COAL]=4;
  for(const m of [COAL,WOOD])transferStack(src,m,true,true);
  assert(setFuelPort(d,true));tickFrontier(5);assert.equal(boxTotal(src),8);
  const steam=at(60,60,STEAM),wall=gridSide(pointOf(d),0,true);
  details.attach(wall,panelKit('board'));tickFrontier(2);assert.equal(boxTotal(src),8);
  details.take(wall);tickFrontier(.5);assert.equal(d.parcel,COAL);at(60,60,CHEST);tickFrontier(2);
  assert.equal(boxTotal(steam.key),0);assert.equal(d.parcel,COAL);
  at(60,60,STEAM);tickFrontier(2);assert.equal(boxTotal(src),7);
  assert.equal(fuelSeconds.get(steam.key),180);
  for(const id of hearths){
    const b=at(60,60,id);
    assert(takeFuel(b,FUEL));assert.equal(fuelSeconds.get(b.key),60);assert(!fires.has(b.key));
  }
});

testGame('Factory: reserve two ore, cap three ingots, then release both gates without losing any output',()=>{
  const at=(x,z,id)=>{setBlock(x,46,z,id);return devices.get(index(x,46,z));};
  const src=index(59,46,60),end=index(63,46,60);
  at(59,60,CHEST);at(60,60,HANDLER);at(60,59,WIND);
  const d=at(61,60,FORGE);at(62,60,HANDLER);at(62,59,WIND);at(63,60,CHEST);
  for(const [id,n] of [[IRON_ORE,4],[COAL,2]]){inventory[id]=n;transferStack(src,id,true,true);}
  assert(setStockRule(src,IRON_ORE,2,null));assert(setStockRule(end,FE,0,3));
  inventory[COAL]=1;assert(startHeatLine(d,'iron'));assert(fireState(d,true));
  tickFrontier(45);
  assert.equal(chests.get(src)[IRON_ORE],2);assert.equal(chests.get(end)[FE],3);
  assert.equal(d.heat.ready,2);assert.equal(stockReport(src,IRON_ORE).available,0);
  assert(storeGame());restoreGame();
  assert.equal(stockOut(chests.get(src),IRON_ORE),0);
  assert.equal(stockRoom(chests.get(end),FE),0);
  assert(setStockRule(src,IRON_ORE,0,null));assert(setStockRule(end,FE,0,null));
  tickFrontier(35);
  assert.equal(boxTotal(src),0);assert.equal(boxTotal(end),10);
  assert.equal(devices.get(d.key).heat.ready,0);assert.deepEqual(saveLimits(),[]);
});
testGame('Factory: two belts compete at one cap, retain blocked cargo across reload and honor manual overrides',()=>{
  const at=(x,z,id)=>{setBlock(x,51,z,id);return devices.get(index(x,51,z));};
  const k=index(60,51,60);at(60,60,SHELF);
  const west=at(59,60,CONVEYOR),north=at(60,59,CONVEYOR);
  at(58,60,WIND);at(60,58,WIND);north.exitFace=4;
  assert(setStockRule(k,LOG,1,1));
  for(const d of [west,north])assert(putParcel(d,LOG));
  turnDrive(2);assert.equal(boxTotal(k),1);assert.equal(freightMass(west)+freightMass(north),1);
  const waiting=west.parcel?west:north;
  assert.equal(freightStatus(waiting),'搬入上限に到達');
  inventory[LOG]=5;assert.equal(transferStack(k,LOG,true,true),5);
  assert.equal(stockRoom(chests.get(k),LOG),0);assert.equal(stockReport(k,LOG).available,5);
  assert(storeGame());restoreGame();turnDrive(2);assert.equal(boxTotal(k),6);
  assert.equal(transferStack(k,LOG,false,true),6);turnDrive(2);assert.equal(boxTotal(k),1);
  assert.equal(freightMass(devices.get(waiting.key)),0);assert.equal(inventory[LOG],6);
});
testGame('Factory: gravity skips disabled stock, preserves reserves for fuel, counts only the active world',()=>{
  const at=(y,id)=>{setBlock(42,y,47,id);return devices.get(index(42,y,47));};
  const src=index(42,48,47),dst=index(42,46,47);
  at(48,DRESSER);const h=at(47,HOPPER);at(46,STORAGE_JAR);
  for(const id of [FUEL,COAL,ROCK]){inventory[id]=4;transferStack(src,id,true,true);}
  setStockRule(src,FUEL,4,null);setStockRule(src,COAL,3,null);
  setStockRule(dst,COAL,0,0);setStockRule(dst,ROCK,0,2);
  tickFrontier(9);assert.equal(chests.get(dst)[ROCK],2);assert(!h.parcel);
  const r=stockReport(dst,ROCK);assert.equal(r.total,4);assert.equal(r.rows.length,2);assert.equal(r.rows[0].key,dst);
  assert.equal(transferStack(dst,ROCK,false,true),2);
  const d=at(46,FORGE);setFuelPort(h,true);tickFrontier(5);
  assert.equal(fuelSeconds.get(d.key),180);assert.equal(chests.get(src)[COAL],3);
  fireState(d,true);tickFrontier(200);assert(!fires.has(d.key));
  assert.equal(boxTotal(src),9);assert.equal(stockReport(src,FUEL).available,0);
  assert(storeGame());restoreGame({version:newestWorld,seed:380});
  assert.deepEqual(saveLimits(),[]);restoreGame(null);assert.equal(saveLimits().length,2);
});
testGame('Factory: direct sawmill link respects source reserve and splits a batch at the receiving limit',()=>{
  const add=(x,y,id)=>{setBlock(x,y,85,id);return devices.get(index(x,y,85));};
  const input=index(62,47,85),output=index(62,45,85);
  add(62,47,CHEST);add(62,45,CHEST);add(61,46,WIND);
  const saw=add(62,46,SAWMILL);bins(saw).auto=true;
  inventory[LOG]=3;transferStack(input,LOG,true,true);
  setStockRule(input,LOG,2,null);setStockRule(output,WOOD,0,4);turnDrive(30);
  assert.equal(boxTotal(input),2);assert.equal(boxTotal(output),4);assert.equal(bins(saw).ready,2);
  setStockRule(output,WOOD,0,null);turnDrive(10);
  assert.equal(boxTotal(output),6);assert.equal(bins(saw).ready,0);
});
testGame('Factory: validate limits, keep empty bins through a move and a reload, discard rules on demolition',()=>{
  const p=[64,44,85],k=index(...p),q=index(64,45,85);setBlock(...p,CHEST);
  for(const [id,min,max] of [[LOG,-1,3],[LOG,1,0],[LOG,0,2.7],[LOG,0,1000000],[LOG,null,null],[AIR,0,0],[LOG,0,undefined]]){
    assert(!setStockRule(k,id,min,max));
  }
  assert(setStockRule(k,LOG,3,7));assert.equal(boxTotal(k),0);
  assert.equal(shiftHull(p,p,1,1),'');assert.deepEqual(saveLimits(),[[q,LOG,3,7]]);
  assert(storeGame());restoreGame();assert.deepEqual(saveLimits(),[[q,LOG,3,7]]);
  setBlock(64,45,85,AIR);setBlock(64,45,85,CHEST);assert.deepEqual(saveLimits(),[]);
  const data=JSON.parse(localStorage.getItem(worldKey()));delete data.limits;
  localStorage.setItem(worldKey(),JSON.stringify(data));restoreGame();assert.equal(stockRoom(chests.get(q),LOG),Infinity);
  loadLimits([{},null,[q,LOG,1],[q,LOG,9,8],[k,LOG,1,2]]);
  assert.deepEqual(saveLimits(),[]);
});
testGame('Industry: shared field, wind pump, storage cap, blocked output, exhaustion and world persistence',()=>{
  const at=(x,z,id)=>{setBlock(x,26,z,id);return devices.get(index(x,26,z));};
  const a=at(66,86,OIL_RIG),dst=index(67,26,86);at(67,86,CHEST);at(66,85,WIND);
  const f=oilSite(a).field;assert.equal(f.capacity,80);assert(a.paused);
  turnDrive(5);assert.equal(f.left,80);
  a.paused=false;setStockRule(dst,CRUDE,0,1);turnDrive(10);
  assert.equal(chests.get(dst)[CRUDE],1);assert.equal(a.parcel,CRUDE);assert.equal(f.left,78);
  assert(!dig(a));assert(storeGame());restoreGame();
  const b=devices.get(a.key),field=oilSite(b).field;
  assert.equal(field.left,78);assert.equal(b.parcel,CRUDE);turnDrive(10);assert.equal(field.left,78);
  setStockRule(dst,CRUDE,0,null);turnDrive(.5);assert.equal(boxTotal(dst),2);
  const c=at(65,86,OIL_RIG);assert.equal(oilSite(c).field,field);
  field.left=1;c.paused=false;turnDrive(5);
  assert.equal(field.left,0);assert.equal(boxTotal(dst)+freightMass(c),3);
  at(66,86,AIR);assert(oilSite(at(66,86,OIL_RIG)).reason.includes('枯渇'));
  assert(storeGame());restoreGame({version:newestWorld,seed:23});assert(oilFields.size);
  assert([...oilFields.values()].every(x=>x.capacity===x.left));restoreGame(null);
  assert.equal(oilSite(devices.get(a.key)).field.left,0);
});
testGame('Industry: survey seeded terrain, protect builds and partitions, plan a real pump for extracted barrels',()=>{
  for(const world of [null,{version:1,seed:43},{version:newestWorld,seed:872}]){
    restoreGame(world);
    const site=nearestOil(spawn);assert(site);
    const {x,y,z}=site;setBlock(x,y,z,OIL_RIG);const d=devices.get(index(x,y,z));
    assert(!oilSite(d).reason);d.paused=false;turnDrive(20);assert(!d.parcel);
    const lid=gridSide([x,y-1,z],1,true);details.attach(lid,panelKit('board'));
    assert(oilSite(d).reason);details.take(lid);setBlock(x,y-1,z,GRASS);
    assert(oilSite(d).reason);assert(oilSite({x:0,y:1,z:0}).reason);
  }
  const p=production.plan(production.rows,CRUDE,9);
  assert.equal(p.steps[OIL_RIG],1);assert.equal(p.steps[CRUDE],9);assert(p.raw[IRON_ORE]>0);
});
testGame('Industry: raw oil to tower to fuel arm, staged handoff and restoration during separation',()=>{
  const at=(x,z,id)=>{setBlock(x,26,z,id);return devices.get(index(x,26,z));};
  const rig=at(66,86,OIL_RIG);at(66,85,WIND);rig.paused=false;
  const tower=at(67,86,REFINERY),arm=at(68,86,HANDLER),forge=at(69,86,FORGE);
  assert(setOrder(tower,REFINED));assert(setFuelPort(arm,true));
  assert(!receivePart(tower,REFINED));assert(!setOrder(tower,WOOD));
  turnDrive(11);assert.equal(tower.job.stock[CRUDE],2);assert(tower.job.seconds>0);
  assert(!setOrder(tower,NAPHTHA));assert(storeGame());restoreGame();
  const t=devices.get(tower.key);assert.equal(t.job.seconds,tower.job.seconds);
  turnDrive(6);assert.equal(fuelSeconds.get(forge.key),240);assert(!fires.has(forge.key));
  assert.equal(t.job.ready,1);assert.equal(t.job.stock[CRUDE],1);
  turnDrive(1);assert.equal(t.job.stock[CRUDE],2);
  collectOrder(t,true);assert.equal(inventory[REFINED],1);assert.equal(inventory[CRUDE],2);
  assert.equal(oilSite(rig).field.left,76);
});
testGame('Industry: naphtha is tower-only, stops without power, honors the eight batch output cap',()=>{
  const at=(x,z,id)=>{setBlock(x,46,z,id);return devices.get(index(x,46,z));};
  const t=at(53,60,REFINERY);
  assert(setOrder(t,NAPHTHA));inventory[CRUDE]=18;assert.equal(supplyOrder(t,8),16);
  turnDrive(10);assert(!t.job.seconds);assert(!t.job.ready);
  at(53,59,WIND);turnDrive(48);assert.equal(t.job.ready,24);
  assert.equal(supplyOrder(t,1),2);turnDrive(7);assert.equal(t.job.stock[CRUDE],2);
  const a=at(54,60,HANDLER);at(55,60,CHEST);
  turnDrive(17);assert.equal(chests.get(index(55,46,60))[NAPHTHA],27);assert(!freightMass(t));assert(!a.parcel);
  const p=production.plan(production.rows,NAPHTHA,5);
  assert.equal(p.steps[CRUDE],4);assert.equal(p.steps[REFINERY],1);assert.equal(p.stock[NAPHTHA],1);
});
testGame('Industry: refining through a powered arm into polymer production, then export to a reserve box',()=>{
  const at=(x,z,id)=>{setBlock(x,46,z,id);return devices.get(index(x,46,z));};
  const src=index(59,46,60),dst=index(65,46,60);
  at(59,60,CHEST);at(60,60,HANDLER);at(60,59,WIND);
  const tower=at(61,60,REFINERY);at(62,60,HANDLER);
  const c=at(63,60,CHEM_PLANT);at(64,60,HANDLER);at(65,60,CHEST);
  assert(setOrder(tower,NAPHTHA));assert(setOrder(c,RESIN));
  inventory[CRUDE]=4;transferStack(src,CRUDE,true,true);
  setStockRule(dst,RESIN,2,8);turnDrive(30);
  assert.equal(boxTotal(src),0);assert.equal(chests.get(dst)[RESIN],8);
  assert.equal(freightMass(c),1);assert.equal(stockOut(chests.get(dst),RESIN),6);
  assert(!setOrder(c,ACRYLIC));assert(!dig(c));assert(storeGame());restoreGame();
  assert.equal(devices.get(c.key).job.ready,1);assert.equal(transferStack(dst,RESIN,false,true),8);
  turnDrive(2);assert.equal(boxTotal(dst),1);assert(!freightMass(devices.get(c.key)));
});
testGame('Industry: both chemical lines make functional glazing and braking floors; no ingredient shortcuts',()=>{
  setBlock(62,47,85,CHEM_PLANT);setBlock(62,47,84,WIND);
  const c=devices.get(index(62,47,85));
  assert(!setOrder(c,REFINED));assert(!setOrder(c,WOOD));
  inventory[NAPHTHA]=3;inventory[COAL]=1;inventory[IRON]=1;inventory[WOOD]=1;
  for(const id of [RESIN,SYNTH_RUBBER,ACRYLIC,BRAKE_MAT]){
    const spec=processes.get(id);assert(setOrder(c,id));assert(!receivePart(c,ROCK));
    assert(supplyOrder(c,1));turnDrive(spec.seconds-.5);assert(!c.job.ready);assert(!setOrder(c,id));
    turnDrive(.5);assert.equal(c.job.ready,spec.output);collectOrder(c);
  }
  assert.equal(inventory[NAPHTHA]+inventory[COAL]+inventory[IRON]+inventory[WOOD],0);
  assert.equal(inventory[RESIN],1);assert.equal(inventory[SYNTH_RUBBER],1);
  const pos=[58,46,60];
  for(const axis of axes)for(const sign of [-1,1])setBlock(...shiftCell(pos,axis,sign),ACRYLIC);
  assert(!opaque(ACRYLIC));assert(checkCabin(pos).sealed);
  setBlock(60,44,60,BRAKE_MAT);Object.assign(player,{x:60.5,y:45,z:60.5,grounded:true});
  dashTime=1.9;move(.02,0,0,0);assert.equal(dashTime,0);
  assert(storeGame());restoreGame();assert.equal(get(60,44,60),BRAKE_MAT);assert(checkCabin(pos).sealed);
});
testGame('Industry: one well through both refinery programs and polymers to eight rocket fuel units, no raw shortcut',()=>{
  const at=(x,z,id)=>{setBlock(x,26,z,id);return devices.get(index(x,26,z));};
  const d=at(66,86,OIL_RIG);at(66,85,WIND);d.paused=false;
  const tower=at(67,86,REFINERY);at(68,86,HANDLER);at(69,86,CHEST);
  const dest=index(69,26,86);assert(setOrder(tower,REFINED));turnDrive(9);d.paused=true;turnDrive(8);
  assert.equal(transferStack(dest,REFINED,false,true),2);
  assert(setOrder(tower,NAPHTHA));d.paused=false;turnDrive(9);d.paused=true;turnDrive(9);
  assert.equal(transferStack(dest,NAPHTHA,false,true),3);assert.equal(oilSite(d).field.left,76);
  const plant=at(67,86,CHEM_PLANT);inventory[COAL]=1;
  for(const m of [RESIN,SYNTH_RUBBER]){
    assert(setOrder(plant,m));assert(supplyOrder(plant,1));turnDrive(8);
    assert.equal(transferStack(dest,m,false,true),processes.get(m).output);
  }
  const fill=at(67,86,FUEL_PLANT);assert(setOrder(fill,PROPELLANT));
  assert(!receivePart(fill,CRUDE));assert.equal(supplyOrder(fill,1),4);
  turnDrive(10);assert.equal(fill.job.seconds,0);assert(!boxTotal(dest));
  inventory[ORE]=1;assert.equal(supplyOrder(fill,1),1);turnDrive(13);
  assert.equal(transferStack(dest,PROPELLANT,false,true),8);
  assert.equal(inventory[RESIN],2);assert.equal(inventory[SYNTH_RUBBER],1);
  const p=production.plan(production.rows,PROPELLANT,8);
  assert.equal(p.steps[CRUDE],4);assert.equal(p.steps[REFINERY],1);
  assert.equal(p.steps[CHEM_PLANT],1);assert.equal(p.stock[RESIN],2);assert.equal(p.stock[SYNTH_RUBBER],1);
});
testGame('Industry: automatic propellant loading keeps box reserves, tank cap, saved cargo and off-ship unloading',()=>{
  const at=(x,z,id)=>{setBlock(x,48,z,id);return devices.get(index(x,48,z));};
  const k=index(60,48,60);at(60,60,CHEST);at(61,59,WIND);
  const arm=at(61,60,HANDLER),thruster=at(62,60,THRUSTER);
  for(const id of [CRUDE,PROPELLANT]){inventory[id]=70;transferStack(k,id,true,true);}
  setStockRule(k,PROPELLANT,10,null);turnDrive(40);
  assert.equal(thruster.propellant,60);assert.equal(chests.get(k)[PROPELLANT],10);
  setStockRule(k,PROPELLANT,0,null);turnDrive(10);
  assert.equal(thruster.propellant,64);assert.equal(chests.get(k)[PROPELLANT],6);
  assert.equal(chests.get(k)[CRUDE],70);assert(!arm.parcel);assert(!dig(thruster));
  assert(storeGame());restoreGame();const tanks=[devices.get(thruster.key)];
  assert.equal(transferPropellant(tanks,true),64);assert.equal(inventory[PROPELLANT],64);
  assert(dig(thruster));assert(!transferPropellant(tanks));
});
testGame('Industry: step transaction and route reserve, failed thrust, dry fallback, switch and save',()=>{
  free=true;assert.equal(buildSkiff(),'');tickVessel(16);vessel.isolated=true;
  const tanks=shipDevices(THRUSTER);inventory[PROPELLANT]=2;assert.equal(transferPropellant(tanks),2);
  vessel.boost=false;const dry=flightPlan();assert.equal(dry.fuel,0);assert(dry.cost>1);
  assert(storeGame());restoreGame();assert.equal(vessel.boost,false);vessel.boost=true;
  const initial=flightPlan();assert(initial.range>dry.range);assert.equal(initial.cost,1);
  assert.equal(beginPilot(),'');const obstacle=shiftCell(vessel.hi,1),e=storedEnergy(initial.bus.cells);
  setBlock(...obstacle,ROCK);assert(pilotStep(1,1));assert.equal(flightPlan().loaded,2);
  assert.equal(storedEnergy(initial.bus.cells),e);setBlock(...obstacle,AIR);
  assert.equal(pilotStep(1,1),'');assert.equal(flightPlan().loaded,1);assert.equal(storedEnergy(initial.bus.cells),e-2);
  assert(storeGame());restoreGame();assert.equal(flightPlan().fuel,1);
  assert.equal(pilotStep(1,1),'');assert.equal(flightPlan().loaded,0);
  const plain=flightPlan();assert(plain.cost>1);assert.equal(pilotStep(1,1),'');
  const paid=storedEnergy(plain.bus.cells);assert.equal(paid,e-4-plain.cost*2);
  for(let i=0;i<3;i++)assert.equal(pilotStep(1,-1),'');
  assert.equal(storedEnergy(plain.bus.cells),paid);assert.equal(vessel.route.length,0);assert.equal(player.y,28);
});
testGame('Industry: assisted skiff reaches space on a smaller charge and returns with remaining propellant intact',()=>{
  free=true;assert.equal(buildSkiff(),'');tickVessel(6);
  assert(ascentInfo().error);inventory[PROPELLANT]=56;
  assert.equal(transferPropellant(shipDevices(THRUSTER)),56);
  const info=ascentInfo();assert.equal(info.steps,52);assert.equal(info.required,123);
  assert.equal(beginAscent(),'');
  for(let i=0;i<170&&vessel.ascending;i++){steerVessel(.1,0,0,0);tickVessel(.1);}
  assert.equal(player.y,SPACE_Y);assert.equal(flightPlan().loaded,4);
  assert(storeGame());restoreGame();vessel.returning=true;
  for(let i=0;i<170&&vessel.flying;i++){steerVessel(.1,0,0,0);tickVessel(.1);}
  assert.equal(player.y,28);assert(!vessel.flying);assert.equal(shipDevices(THRUSTER)[0].propellant,4);
});
testGame('Industry: unattended three-well factory feeds a thruster from one field plus two supply boxes',()=>{
  const at=(x,z,id,y=26)=>{setBlock(x,y,z,id);return devices.get(index(x,y,z));};
  const feed=(x,z,id)=>{
    at(x,z,HOPPER,27);at(x,z,CHEST,28);
    inventory[id]=16;transferStack(index(x,28,z),id,true,true);
  };
  at(65,86,WIND);
  for(const z of [85,86,87]){
    const rig=at(66,z,OIL_RIG);assert(!oilSite(rig).reason);rig.paused=false;
    assert(setOrder(at(67,z,REFINERY),z===86?REFINED:NAPHTHA));
    at(68,z,HANDLER);
    if(z===86){at(69,z,CONVEYOR);at(70,z,CONVEYOR);}
    else{
      assert(setOrder(at(69,z,CHEM_PLANT),z===85?RESIN:SYNTH_RUBBER));
      at(70,z,HANDLER);at(72,z,CONVEYOR).exitFace=z===85?4:5;
    }
    at(71,z,CONVEYOR);
  }
  const fill=at(72,86,FUEL_PLANT);assert(setOrder(fill,PROPELLANT));
  feed(69,87,COAL);feed(72,86,ORE);at(73,86,HANDLER);
  const tank=at(74,86,THRUSTER);
  tickFrontier(52);assert(tank.propellant>=8);
  assert(storeGame());restoreGame();tickFrontier(73);
  assert.equal(devices.get(tank.key).propellant,64);
  assert.equal(inventory[PROPELLANT],0);
  assert(oilFields.get(fieldKey(66,86)).left<80);
});

testGame('Leisure: tea tray servings are atomic, record 30 pairings, and replace both effects together',()=>{
  const a=ROAST_TEA,b=COOKIE;
  inventory[a]=2;inventory[b]=0;
  assert(!serveTea(a,b));assert(!serveTea(a,a));assert.equal(inventory[a],2);
  inventory[b]=1;assert(serveTea(a,b));assert.equal(inventory[b],0);assert.equal(inventory[a],1);
  assert(mealActive('jump')&&mealActive('speed'));assert.equal(mealTime,120);
  storeGame();loadLeisure(null);restoreGame();assert.equal(tasted.size,1);
  assert(mealActive('jump')&&mealActive('speed'));
  assert(eatDish(a));assert(!mealActive('speed'));assert(mealActive('jump'));
  free=true;
  for(const drink of cafeDrinks)for(const treat of cafeTreats)assert(serveTea(drink,treat));
  assert.equal(tasted.size,30);assert(serveTea(HONEY_LATTE,COOKIE));assert.equal(mealTime,180);
  assert.equal(secondEffect,null);assert.equal(inventory[b],0);
  loadLeisure({tasted:['invalid',null]});assert(!tasted.size);
  loadFood({secondEffect:'bad'});assert.equal(secondEffect,null);
});
testGame('Leisure: hobby furniture uses one voxel, survives saves with rotation and leaves no stale device',()=>{
  for(const id of hobbyStations){
    setBlock(61,46,60,id);const key=index(61,46,60),d=devices.get(key);
    d.turn=2;assert(isFurniture(id)&&solid(id)&&mobileModel(id));assert(furnitureBoxes(id).length>4);
    storeGame();restoreGame();assert.equal(devices.get(key).turn,2);
    setBlock(61,46,60,AIR);assert(!devices.has(key));
  }
});

testGame('Leisure: all 13 star puzzles have shortest hints, undo, bounded history and a resumable score',()=>{
  assert.equal(starMoves[0],19);assert.equal(starMoves[3],140);
  assert.equal(new Set(starLevels).size,13);
  starLevels.forEach((mask,level)=>{
    games.level=level;games.moves=[];
    assert(pressStar(0));games.moves.pop();assert.equal(unlit(),mask);
    while(unlit())assert(pressStar(starHint(unlit())));
    assert(!pressStar(0));assert.equal(games.best[level],1+Math.ceil(level/2));
  });
  games.moves.pop();const old=unlit();storeGame();loadGames(null);restoreGame();
  assert.equal(unlit(),old);assert.equal(games.best.filter(Boolean).length,13);
  loadGames({moves:[-1,NaN],level:88,best:[-1]});assert.equal(unlit(),starLevels[0]);assert.equal(games.best[0],0);
});
testGame('Leisure: stone taking enforces turn size, solo win and loss, local turns and restoration',()=>{
  assert(!playStones(4));assert(!playStones(0));assert.equal(stonesLeft(),17);
  assert(playStones(1));assert.equal(stonesLeft(),15);
  while(stonesLeft())assert(playStones(3));
  assert.equal(games.takes.length%2,1);assert(!playStones(1));
  loadGames(null);while(stonesLeft())assert(playStones(2));
  assert.equal(games.takes.length%2,0);
  games.takes=[];games.duo=games.stones=true;
  for(let i=0;i<5;i++)assert(playStones(3));
  storeGame();restoreGame();assert(games.duo&&games.stones);assert.equal(stonesLeft(),2);
  assert(!playStones(3));assert(playStones(2));assert(!playStones(1));
});

testGame('Leisure: mirror separates preview from wear, saves two wardrobes and never copies or drops items',()=>{
  const a=fashionSets['水兵服'],b=fashionSets['祭り装束'],c=fashionSets['星間飛行服'];
  assert([a,b,c].every(validLook));assert(!wearLook([a[1],b[1],c[2]]));assert(!wearLook(['bad']));
  for(const id of [...a,...b,LEATHER_COAT,age.bronzeShield])inventory[id]=1;
  equip(LEATHER_COAT);equip(age.bronzeShield);assert(wearLook(a));
  inventory[b[1]]=0;
  assert(!wearLook(b));assert.deepEqual(fashionSlots.map(wearing),a);assert.equal(inventory[a[0]],1);
  assert.equal(wearing('armor'),LEATHER_COAT);assert.equal(wearing('shield'),age.bronzeShield);
  favorites[0][1]=b.slice();
  free=true;assert(wearLook(c));favorites[1][1]=c.slice();storeGame();restoreGame();
  assert.deepEqual(fashionSlots.map(wearing),c);assert.deepEqual(favorites[1][1],c);
  free=false;assert.deepEqual(fashionSlots.map(wearing),a);assert.deepEqual(favorites[0][1],b);
  assert(!wearLook(c));assert(!inventory[c[0]]);assert(wearLook([0,a[1],0]));assert(!wearing('feet'));
  loadFavorites([[[-1,a[1],a[2]]]]);assert.equal(favorites[0][0],null);
});

testGame('Leisure: 12 by 12 artwork supports continuous strokes, bounded flood fill and horizontal runs',()=>{
  assert.equal(artColors.length,16);assert(artSamples.every(validArt));
  assert(!validArt('a'.repeat(145)));assert(!validArt('x'.repeat(144)));
  const stripe=artLine(blankArt,5,137,'8');
  const s=artFill(stripe,0,'c');
  for(let y=0;y<12;y++)assert.equal(s.slice(y*12,y*12+12),'ccccc8000000');
  assert.equal(artFill(s,0,'c'),s);
  assert.equal(artLine(blankArt,143,0,'9').split('9').length,13);
  for(const picture of [s,...artSamples,blankArt]){
    const rebuilt=blankArt.split('');
    artworkRuns(picture,(x,y,w,c)=>{
      assert(x+w<=12);rebuilt.fill(artColors.indexOf(c).toString(16),y*12+x,y*12+x+w);
    });
    assert.equal(rebuilt.join(''),picture);
  }
});
testGame('Leisure: distinct framed works and gallery survive overlapping hull moves, reload and disassembly',()=>{
  const [a,b,c]=artSamples,h=buildHistory();
  free=true;
  const at=x=>devices.get(index(x,55,42));
  for(const x of [42,43])assert(h.place({kind:'furniture',piece:ART_FRAME,turn:x%4},[x,55,42]).ok);
  artBook[0]=a;assert(exhibit(at(42),artBook[0]));assert(exhibit(at(43),b));artBook[0]=c;
  assert(!exhibit(at(43),'invalid'));
  assert.equal(shiftHull([42,55,42],[43,55,42],0,1),'');
  storeGame();restoreGame();
  assert(!at(42));assert.equal(at(43).paint,a);assert.equal(at(44).paint,b);
  assert.equal(at(44).turn,3);assert.equal(at(43).turn,2);assert.equal(artBook[0],c);
  const old=at(43);setBlock(43,55,42,AIR);setBlock(43,55,42,ART_FRAME);
  assert(!exhibit(old,b));assert(!at(43).paint);assert.equal(artBook[0],c);
  loadArt({book:['???'],frames:[[at(43).key,'bad'],null]});
  assert(!at(43).paint);assert.equal(artBook[0],null);
});

testGame('Geology: distant chunks, old indices, deferred edits, inventory, cache eviction and world boundaries',()=>{
  const start={version:3,seed:78},p=[319,44,320],home=index(42,-80,50);
  restoreGame(start);assert.equal(home,index(42,-80,50));assert(inside(1023,0,1023));assert(!inside(1024,0,0));
  for(const x of [143,144,319,320,1023])for(const y of [BOTTOM,-1,0,71,72,143]){
    const v=[x,y,320];assert.deepEqual(cellAt(index(...v)),v);
  }
  setBlock(...p,CHEST);const k=index(...p);assert(transferStack(k,WOOD,true,false));
  const sample=get(320,0,320),h=planet.profile(320,320);
  for(let j=0;j<180;j++)get((j%48)*16,0,352+16*Math.floor(j/48));
  assert.equal(planet.resident,planet.limit);assert.equal(get(320,0,320),sample);
  assert.equal(blockAt(k),CHEST);assert.equal(boxTotal(k),1);assert(storeGame());
  restoreGame({version:2,seed:78});assert(!planet);assert(!inside(...p));assert(!validKey(k));
  restoreGame(start);assert.equal(get(...p),CHEST);assert.equal(boxTotal(k),1);
  assert.equal(shiftHull(p,p,0,1),'');assert.equal(boxTotal(index(320,44,320)),1);
  assert.deepEqual(planet.profile(320,320),h);assert(planet.history.length);
});

testGame('Geology: ordered strata, drill, field notes and synthetic samples',()=>{
  restoreGame({version:4,seed:31});
  const x=315,z=441,p=planet.profile(x,z),strata=new Set();
  for(let y=BOTTOM+1;y<p.h-2;y++)strata.add(get(x,y,z));
  for(const id of [SANDSTONE,LIMESTONE,SHALE,GRANITE])assert(strata.has(id)&&drillingStone.has(id));
  assert.equal(get(x,BOTTOM,z),ROCK);assert(planet.history.every((e,i,a)=>!i||e.time<a[i-1].time));
  assert(dig({x,y:-114,z}));storeGame();restoreGame();
  assert.equal(planet.samples.get(GRANITE),index(x,-114,z));
  setBlock(x,58,z,SHALE);assert(dig({x,y:58,z}));assert(!planet.samples.has(SHALE));
});

testGame('Geology: convergent ridges, fracture exposures and reproducible displaced beds',()=>{
  for(const seed of [0,37,4294967295]){
    generate({version:5,seed});
    const site=planet.sites.find(s=>s.name==='断層の露頭');assert(site);
    const {x,z}=site,p=planet.profile(x,z);assert(p.fault);
    assert(Array.from({length:38},(_,n)=>get(x,p.h-n,z)).includes(BRECCIA));
    assert(planet.sites.some(s=>s.name==='造山帯'));
    assert.equal(get(x,BOTTOM,z),ROCK);
  }
});

testGame('Geology: a continuous river descends across chunk boundaries and exposes canyon walls',()=>{
  generate({version:6,seed:107});
  const site=planet.sites.find(s=>s.name==='大峡谷');let z=site.z,level=99;
  for(let x=site.x;x>=186;x--){
    const next=[0,1,-1,2,-2,3,-3].map(v=>planet.profile(x,z+v)).find(p=>p.river&&p.water<=level);
    assert(next);z=next.z;level=next.water;
    assert.equal(get(x,level,z),WATER);assert(solid(get(x,next.h,z)));
  }
  assert(planet.profile(site.x,site.z+21).h-planet.profile(site.x,site.z).h>24);
});

testGame('Geology: sink and spring both open into a through cave with water, headroom and a lake',()=>{
  generate({version:7,seed:71});
  const site=planet.sites.find(s=>s.name==='吸い込み口');
  let calcite=0;
  for(let t=0;t<=180;t++){
    let p;for(let z=site.z-30;z<=site.z+30;z++){p=planet.profile(site.x+t,z);if(p.cave?.r===0)break;}
    assert.equal(p.cave.r,0);const {x,z,cave:{water}}=p;
    assert.equal(get(x,water,z),WATER);assert.equal(get(x,water+3,z),AIR);
    if(t===0||t===180)assert.equal(get(x,p.h,z),AIR);
    if(t===90)assert.equal(get(x,water,z+9),WATER);
    for(let y=water;y<p.h;y++)if(get(x,y,z)===CALCITE)calcite++;
  }
  assert(calcite);
});

testGame('Geology: caldera lake, island and natural vent powering a shaft cannot be duplicated by placement',()=>{
  restoreGame({version:8,seed:68});
  const [lake,s]=['カルデラ湖','噴気地帯'].map(name=>planet.sites.find(q=>q.name===name));
  assert.equal(get(lake.x,19,lake.z),WATER);assert(solid(get(lake.x+19,20,lake.z-10)));
  const {x,z}=s,y=planet.profile(x,z).h;
  assert.equal(get(x,y,z),VENT);setBlock(x,y+1,z,GEO_GEN);
  const d=devices.get(index(x,y+1,z));assert(activePower(d));assert(sourceRPM(d)>0);
  assert(dig({x,y,z}));setBlock(x,y,z,VENT);assert(!activePower(d));
});

testGame('Geology: continental wells share reserves with the pump, and belts follow rock type',()=>{
  restoreGame({version:9,seed:814});
  const {x,z}=planet.wells[0],y=planet.profile(x,z).h+1;
  assert(Array.from({length:20},(_,i)=>get(x,-8-i,z)).includes(OIL_SAND));
  setBlock(x,y,z,OIL_RIG);const d=devices.get(index(x,y,z));
  const cap=oilSite(d).field.left;assert(!oilSite(d).reason);runGatherer(d,4);
  assert.equal(d.parcel,CRUDE);storeGame();restoreGame();assert.equal(oilSite(d).field.left,cap-1);
  let found=false;
  const s=planet.sites.find(s=>s.name==='断層の露頭');
  for(let i=-8;i<=8;i++)for(let y=-30;y<52;y++)if([COPPER_ORE,SILVER_ORE].includes(get(s.x+i,y,s.z)))found=true;
  assert(found);
});

testGame('Geology: glacial trough, leeward dune and sea arch with a solid roof',()=>{
  generate({version:10,seed:2});
  const top=s=>get(s.x,planet.profile(s.x,s.z).h,s.z);
  const pick=name=>planet.sites.find(s=>s.name===name);
  const a=pick('氷河の谷'),b=pick('赤砂の砂丘'),c=pick('海食アーチ');
  assert.equal(top(a),GLACIER);assert.equal(top(b),RED_SAND);
  assert(planet.profile(a.x,a.z+38).h>planet.profile(a.x,a.z).h+15);
  for(let i=-15;i<=15;i++){assert.equal(get(c.x,-1,c.z+i),WATER);assert.equal(get(c.x,5,c.z+i),AIR);assert(solid(get(c.x,14,c.z+i)));}
});

testGame('Geology: five seeded off-world regions have distinct history, orbital separation and editable rock',()=>{
  restoreGame({version:11,seed:72});const saved=[];
  assert.equal(planet.bodies.length,6);
  for(const b of planet.bodies.slice(1)){
    const {x,z}=b,{h,kind}=planet.profile(x,z);
    assert(inside(x,h,z)&&!inside(b.id*1280-15,h,z));
    assert.deepEqual(cellAt(index(x,h,z)),[x,h,z]);assert(b.history.length>=2);
    if(b.id===3){assert.equal(get(x,0,z),WATER);assert.equal(get(x,-20,z),WATER);}
    else assert(solid(get(x,h,z)));
    saved.push([x,z,kind]);setBlock(x,64,z,SALT_LAMP);
  }
  assert.equal(new Set(saved.map(t=>t[2])).size,5);storeGame();restoreGame();
  for(const [x,z,k] of saved){assert.equal(planet.profile(x,z).kind,k);assert.equal(get(x,64,z),SALT_LAMP);}
  generate({version:11,seed:73});assert.notEqual(planet.bodies[1].x,saved[0][0]);
});

testGame('Geology: interplanetary jump preserves cargo, hull, wiring and a saved return from each landing',()=>{
  for(let i=1;i<=5;i++){
    restoreGame({version:11,seed:200+i});free=true;
    assert.equal(buildSkiff(),'');const floor=vessel.lo.slice(),start=cabinCell();
    setBlock(...floor,CHEST);const box=materials.map(()=>0);box[MUD]=7;chests.set(index(...floor),box);
    tickVessel(20);assert.equal(beginAscent(),'');assert.match(jumpWorld(i),/宇宙/);
    for(let k=0;k<100&&vessel.ascending;k++)steerVessel(.3,0,0,0);
    assert.equal(player.y,SPACE_Y);
    const energy=()=>storedEnergy(shipDevices(SHIP_CELL)),e=energy(),lo=vessel.lo.slice(),pad=landingPoint(i);
    assert.match(jumpWorld(i),/燃料/);assert.match(jumpWorld(0),/別の/);
    const tank=shipDevices(THRUSTER)[0];addPropellant(tank,6);vessel.boost=false;
    const obstruction=pad.map(n=>n+1);
    setBlock(...obstruction,WOOD);assert.match(jumpWorld(i),/塞が/);
    assert.deepEqual(vessel.lo,lo);assert.equal(energy(),e);assert.equal(tank.propellant,6);
    setBlock(...obstruction,AIR);
    assert.equal(jumpWorld(i),'');assert.equal(planet.zone(player.x),i);assert.equal(energy(),e-12);
    assert.equal(shipDevices(THRUSTER)[0].propellant,2);assert.equal(get(...lo),AIR);
    assert.deepEqual(vessel.lo,pad);assert(checkCabin().sealed);assert.equal(flightPlan().error,'');
    assert.equal(compassReading().name,'宇宙船');
    assert.equal(pilotStep(1,1),'');assert(validRoute(vessel.route));assert(!validRoute([{jump:lo,land:pad}]));
    assert.equal(pilotStep(1,-1),'');
    endPilot(true);assert(storeGame());restoreGame();
    assert(vessel.moored);assert(checkCabin().sealed);assert.deepEqual(vessel.lo,pad);
    goHome();assert.equal(planet.zone(player.x),0);assert.equal(boardMooredShip(),'');
    assert.equal(planet.zone(player.x),i);
    assert.equal(chests.get(index(...vessel.lo))[MUD],7);chests.get(index(...vessel.lo))[GRANITE]=3;
    assert.equal(resumeReturn(),'');
    setBlock(...lo,WOOD);assert.match(steerVessel(.6,0,0,0),/塞が/);assert(!vessel.returning);
    assert.deepEqual(vessel.lo,pad);setBlock(...lo,AIR);vessel.returning=true;
    for(let k=0;k<100&&vessel.returning;k++)steerVessel(.6,0,0,0);
    assert.deepEqual(cabinCell(),start);assert.deepEqual(vessel.lo,floor);assert(!vessel.flying);
    assert.equal(chests.get(index(...floor))[GRANITE],3);assert.equal(chests.size,1);
    assert.equal(shipDevices(THRUSTER)[0].propellant,2);assert(checkCabin().sealed);
  }
});

testGame('Geology: first specimen is separate per planet and the mesh sees edits after reloading',()=>{
  restoreGame({version:11,seed:912});const keys=[];
  for(const i of [1,4]){
    const {x,z}=planet.bodies[i],y=-70;
    assert.equal(get(x,y,z),BASALT);
    assert.equal(planet.columnView(x,z)[y-BOTTOM],BASALT);
    assert(dig({x,y,z}));assert.equal(planet.columnView(x,z)[y-BOTTOM],AIR);
    keys.push(index(x,y,z));
  }
  assert(storeGame());restoreGame();assert.deepEqual([...planet.samples.values()],keys);
  for(const k of keys)assert.equal(blockAt(k),AIR);
});

testGame('Nature: midnight, seasons, clocks, nonadvancing construction time and local forecasts',()=>{
  for(let i=0;i<24;i++){setHour(i);assert.equal(skyHour(),i);}
  setHour(23);advanceSky(50);assert.equal(calendar.date,1);assert.equal(civilTime(skyHour()),'01:00');
  settings.cycle=false;advanceSky(900);assert.equal(calendar.date,1);settings.cycle=true;
  setHour(22);assert.equal(nextSkyTime(),7);assert.equal(calendar.date,2);
  restUntilMorning();assert.equal(calendar.date,3);assert(daylight(5));assert.equal(sunRise(9),7);
  const forecast=climateAt(74,27,88,4,3);assert(storeGame());restoreGame();
  assert.equal(calendar.date,3);assert.deepEqual(climateAt(74,27,88,4,3),forecast);
  restoreGame({version:11,seed:80});
  const types=new Set();
  for(let i=0;i<96;i++)types.add(climateAt(64,24,88,Math.floor(i/8),i%8*3).kind);
  assert(types.has('clear')&&types.has('rain')&&types.has('cloud')&&types.has('snow'));
  for(const b of planet.bodies.slice(1))for(let h=0;h<24;h+=3)assert(!climateAt(b.x,10,b.z,3,h).rain);
  assert.equal(climateAt(64,80,88).temp,null);
});
testGame('Nature: rain and light respect roofs, permeable sheets, cold and residual moisture',()=>{
  const h={x:56,y:45,z:77,adj:[56,46,77]},f={...h,x:60};
  setBlock(56,45,77,SOIL);setBlock(60,45,77,WOOD);inventory[WHEAT]=1;sow(h,WHEAT);
  assert(kindle(f));free=true;calendar.override='rain';setHour(12);tickSpread(1);assert(!isBurning(f));
  const c=cropUnderAim(h);tickCrops(4);assert.equal(c.age,6);assert.equal(c.moisture,35);
  setBlock(56,49,77,PANE);setBlock(60,49,77,WOOD);assert(kindle(f));
  tickCrops(36);assert.equal(c.moisture,0);assert.equal(cropRate(c),1);assert(storeGame());restoreGame();
  assert.equal(calendar.override,'rain');assert(isBurning(f));assert(!rainedOn(h));
  setBlock(56,49,77,AIR);const side=gridKey(1,[56,48,77]);
  details.attach(side,panelKit('board'),loose);assert(!rainedOn(h));
  details.panels.get(side).pass.water=true;details.rev++;assert(rainedOn(h));
  calendar.override='snow';setHour(22);assert.equal(cropRate(c),.25);
  setBlock(57,46,77,LANTERN);assert.equal(cropRate(c),.5);
});

testGame('Nature: wild growth is local, renewable, seasonal, saved and cannot be farmed by placing blocks',()=>{
  const all=nearbyFlora(64,88).concat(nearbyFlora(55,80),nearbyFlora(81,89));
  const find=kind=>{const p=all.find(p=>p.kind===kind);assert(p,kind);return p;};
  const collect=(h,id)=>{
    assert.equal(foraging(h)?.id,id,materials[id][0]);
    const before=inventory[id];gatherNature(h);gatherNature(h);
    assert.equal(inventory[id],before+1);
  };
  const p=find('berry');
  collect(p,POLLEN);tickNature(24);
  assert(storeGame());restoreGame();
  assert.equal(regrowth.get(p.key),51);tickNature(51);
  calendar.date=3;collect(p,BERRY);collect(find('indigo'),INDIGO);
  const reed=find('reed');collect(reed,REED);
  const moon=find('moon');assert(!foraging(moon).id);
  setHour(22);collect(moon,EVENING);
  tickNature(75);
  for(let i=0;i<9&&climateAt(reed.x,reed.y+1,reed.z).rain;i++)calendar.date=i;
  collect(reed,GLOW_DUST);
  const trunk={x:55,y:27,z:84};collect(trunk,TREE_SAP);
  calendar.date=6;collect({x:55,y:31,z:84},LITTER);
  calendar.date=9;assert.equal(wildProduce('berry',climateAt(64,26,88)),LITTER);
  assert.equal(wildProduce('grass',{rain:true,season:1}),MUSHROOM);
  setBlock(55,27,84,LOG);tickNature(111);assert.equal(foraging(trunk),null);
  for(const [i,id] of [BERRY,REED,INDIGO,EVENING].entries()){
    const h={x:60+i,y:45,z:80,adj:[60+i,46,80]};setBlock(h.x,45,80,SOIL);
    sow(h,id);assert.equal(cropUnderAim(h).id,id);assert.equal(inventory[id],0);
    tickCrops(300);harvest(h);assert.equal(inventory[id],3);
  }
});
testGame('Nature: collector cover, dew window, separate batches, storm, snow, capacity and save',()=>{
  const h={x:60,y:45,z:80},k=heatKey(h);
  setBlock(60,45,80,CATCHER);setBlock(60,48,80,ROCK);
  free=true;calendar.override='storm';tickNature(12);assert(!devices.get(k).binCount);
  setBlock(60,48,80,AIR);tickNature(5);assert(!devices.get(k).binCount);
  assert(storeGame());restoreGame();tickNature(1);
  const d=devices.get(k);assert.equal(d.binCount,1);assert.equal(d.binId,RAIN_JAR);
  calendar.override='snow';tickNature(60);assert.equal(d.binCount,1);assert(!dig(h));
  free=false;gatherNature(h);assert.equal(inventory[RAIN_JAR],1);
  free=true;tickNature(140);assert.equal(d.binCount,8);
  free=false;gatherNature(h);assert.equal(inventory[FRESH_SNOW],8);
  free=true;calendar.override='clear';setHour(9);tickNature(12);assert(!d.binCount);
  calendar.override='mist';setHour(5);tickNature(12);
  free=false;gatherNature(h);assert.equal(inventory[DEW],1);assert(dig(h));
});
testGame('Nature: bees need daylight, warmth and flowers, alternate honey and pollen, yield once per crop',()=>{
  const h={x:60,y:45,z:80},k=heatKey(h),field={x:62,y:45,z:80,adj:[62,46,80]};
  setBlock(60,45,80,APIARY);setBlock(62,45,80,HERBAL_SOIL);
  inventory[BERRY]=1;sow(field,BERRY);setHour(12);free=true;calendar.override='clear';
  tickNature(20);assert(!devices.get(k).binCount);tickCrops(7);assert.equal(cropUnderAim(field).age,14);
  setHour(23);tickNature(24);assert(!cropUnderAim(field).pollinated);
  setHour(12);calendar.override='rain';tickNature(30);assert(!devices.get(k).binCount);
  tickCrops(1);assert.equal(cropUnderAim(field).moisture,90);
  calendar.override='clear';setBlock(61,46,80,WOOD);
  tickNature(20);assert(!cropUnderAim(field).pollinated);assert(!devices.get(k).binCount);
  setBlock(61,46,80,AIR);tickNature(1);assert(cropUnderAim(field).pollinated);
  for(let i=0;i<19;i++)tickNature(1);
  assert.equal(devices.get(k).binId,HIVE);
  assert(storeGame());restoreGame();
  assert.equal(cropYield(cropUnderAim(field)),5);
  free=false;gatherNature(h);assert.equal(inventory[HIVE],1);
  free=true;tickNature(20);free=false;gatherNature(h);assert.equal(inventory[POLLEN],1);
  tickCrops(60);harvest(field);assert.equal(inventory[BERRY],5);
});
testGame('Nature: improve placed blocks in place and consume exactly one material',()=>{
  const h={x:60,y:45,z:80};
  for(const [base,id,out] of [[SOIL,HUMUS,SOIL_RICH],[WOOD,VARNISH,SEAL_BOARD],[LANTERN,GLOW_DUST,FIREFLY_LAMP]]){
    setBlock(60,45,80,base);belt[chosen]=id;inventory[id]=0;
    assert(!improvement(h));inventory[id]=2;
    gatherNature(h);gatherNature(h);assert.equal(get(60,45,80),out);assert.equal(inventory[id],1);
  }
  assert(litBlocks.has(heatKey(h)));assert(storeGame());restoreGame();
  assert.equal(get(60,45,80),FIREFLY_LAMP);assert(litBlocks.has(heatKey(h)));
});
testGame('Nature: grazers share wild patches, droppings expire, fences and ownership protect prey',()=>{
  const p=nearbyFlora(64,88).find(p=>p.kind==='grass');
  const a=stockAnimal(2,[p.x,p.y+1,p.z],{bond:1,order:'stay'});herd.splice(0,herd.length,a);
  tickNature(1);assert(!regrowth.has(p.key));orderStock(a,'graze');tickNature(1);
  assert.equal(regrowth.get(p.key),75);assert.equal(grazeDrops.get(p.key),120);
  assert.equal(foraging(p).id,DROPPINGS);gatherNature(p);assert.equal(inventory[DROPPINGS],1);
  assert(!grazeDrops.has(p.key));tickNature(76);assert(grazeDrops.has(p.key));
  for(let x=62;x<=65;x++)setBlock(x,44,88,GRASS);
  const wolf=stockAnimal(6,[63,45,88]),boar=stockAnimal(1,[64,45,88]);
  herd.splice(0,1,wolf,boar);setHour(12);tickNature(120);assert(!grazeDrops.has(p.key));assert(wolf.sleeping);
  setHour(22);const wall=gridSide(wolf.node,0,true);assert.equal(details.attach(wall,panelKit('fence')),'');
  tickNature(1);assert(!boar.gone);details.take(wall);
  boar.bond=1;tickNature(1);assert(!boar.gone);assert.equal(boar.species,1);
  boar.bond=0;wolf.bond=1;tickNature(1);assert(!boar.gone);assert.equal(wolf.species,6);
  wolf.bond=0;tickNature(1);assert.equal(boar.gone,55);assert.equal(wolf.satiety,45);
  assert(!inventory[HIDE]);tickHerd(55);assert.equal(boar.gone,0);
});
testGame('Nature: v12 woods across chunk edges, roaming population survives reload, older worlds remain bare',()=>{
  const w={version:12,seed:42};restoreGame(w);
  let root;
  for(let x=206;x<740&&!root;x+=16)for(let z=207;z<690&&!root;z++){
    const h=planet.profile(x,z).h;
    if(get(x,h+1,z)===LOG)root=[x,h+1,z];
  }
  assert(root);const [x,y,z]=root;
  assert([1,2,3,4,5].some(j=>naturalCrown(get(x+2,y+j,z))));
  Object.assign(player,{x,y,z});for(let i=0;i<12;i++)tickNature(1);
  const wild=()=>herd.filter(a=>a.roaming);
  assert(wild().length>0&&wild().length<=6);
  const nodes=wild().map(a=>a.node);
  assert(storeGame());restoreGame(w);assert.deepEqual(wild().map(a=>a.node),nodes);
  assert.equal(get(...root),LOG);
  restoreGame({...w,version:11});assert.notEqual(get(...root),LOG);assert(!wild().length);
});
testGame('Nature: pollinated auto farm replants one, saves the full surplus and moves all four along a belt',()=>{
  const at=(x,z,id)=>{setBlock(x,57,z,id);return devices.get(index(x,57,z));};
  const d=at(40,40,FARM),dest=index(42,57,40),key=index(39,56,40);
  at(40,39,WIND);at(41,40,CONVEYOR);at(42,40,CHEST);at(37,40,APIARY);
  setBlock(39,56,40,HERBAL_SOIL);
  d.paused=false;free=true;calendar.override='clear';calendar.date=3;setHour(12);
  assert(selectSeed(d,BERRY));inventory[BERRY]=1;assert.equal(supplySeeds(d),1);
  turnDrive(1,true);turnDrive(7,true);tickNature(1);assert(crops.get(key).pollinated);
  turnDrive(16,true);assert.equal(freightMass(d),4);assert(!crops.get(key).pollinated);
  assert(storeGame());restoreGame();assert.equal(freightMass(devices.get(d.key)),4);
  turnDrive(6,true);assert.equal(chests.get(dest)[BERRY],4);
});

testGame('Water: real pond, reef, open ocean, an estuary and a mountain stream have distinct communities',()=>{
  const all=new Set(),zones=new Map();
  const sample=(x,y,z)=>{
    const w=wetColumn(x,y,z);if(!w||zones.get(w.zone)?.length>160) return;
    if(!zones.has(w.zone))zones.set(w.zone,[]);
    zones.get(w.zone).push(w);
    for(const date of [0,3,9])for(const hour of [6,12,22]){
      const s={season:dateSeason(date),date,light:hour<18,rain:false,hour};
      const life=waterLife(w,s);
      for(const key of [life.fish,life.floor,life.weed])if(key){assert(fauna[key][2].includes(w.zone));all.add(key);}
    }
  };
  for(let x=0;x<N;x++)for(let z=0;z<N;z++){sample(x,-1,z);sample(x,21,z);}
  assert(zones.has('pool')&&zones.has('reef')&&zones.has('sea'));
  restoreGame({version:12,seed:173});
  for(const x of [174,178,208,335,402,538])for(let z=40;z<300;z++){
    const p=planet.profile(x,z);if(p.river)sample(x,p.water,z);
  }
  assert(zones.has('mouth')&&zones.has('run'));
  restoreGame({version:14,seed:173,span:32,density:100});
  const trench=planet.sites.find(s=>s.name==='東の深海溝');
  for(let z=trench.z-60;z<trench.z+60;z++)for(let dx=-4;dx<=4;dx+=4)sample(trench.x+dx,-1,z);
  assert(zones.has('trench'));
  assert.deepEqual(Object.keys(fauna).filter(k=>!all.has(k)),[]);
  const w=zones.get('mouth')[0];assert.equal(waterLife(w,{rain:true,light:true}).fish,'eel');
  assert.equal(waterLife(w,{date:0,hour:12,light:true}).fish,'bass');
  assert.equal(waterLife(w,{date:0,hour:6,light:true}).fish,'sardine');
});
testGame('Water: harvesting one school leaves distant schools intact, persists and recruits faster by a seaweed bed',()=>{
  let w;
  for(let x=1;x<N&&!w;x++)for(let z=1;z<N&&!w;z++){
    const q=wetColumn(x,-1,z);if(q&&waterLife(q).weed)w=q;
  }
  assert(w);changeShoal(w,8);assert.equal(waterCount(w),0);assert.equal(waterStocks.size,1);
  tickWaters(15);assert(!waterCount(w));assert(storeGame());restoreGame();tickWaters(1);
  assert.equal(waterCount(w),1);tickWaters(120);assert.equal(waterCount(w),8);
  setBlock(65,45,88,WATER);assert.equal(wetColumn(65,45,88).zone,'canal');
  assert(!waterLife(wetColumn(65,45,88)).fish);
});

testGame('Fishery: species, cast net, spear stock, ebb-tide doubles shellfish and hand harvest saves',()=>{
  let w;
  for(let x=1;x<140&&!w;x++)for(let z=1;z<140&&!w;z++){
    const h=wetColumn(x,-1,z);
    if(h&&h.depth<=4&&get(x,0,z)===AIR&&waterLife(h).floor==='clam')w=h;
  }
  setHour(6);Object.assign(player,{x:w.x+.5,y:0,z:w.z+.5,yaw:0,pitch:-1.57});
  const a=bottomCatch();assert.equal(a.id,catchIds.clam);harvestBed(a);
  assert.equal(inventory[catchIds.clam],2);assert(!bottomCatch());
  const id=catchIds[waterLife(w).fish];inventory[NET]=1;
  equip(NET);useNewTool(NET);assert.equal(inventory[id],3);assert.equal(waterCount(w),5);
  assert(storeGame());restoreGame();assert.equal(fishDelay,4);assert.equal(waterCount(w),5);assert(!bottomCatch());
  fishDelay=0;catchFish(SPEAR,w);assert.equal(inventory[id],4);assert.equal(waterCount(w),4);
  tickNature(101);assert.equal(bottomCatch().id,catchIds.clam);
});
testGame('Fishery: net stops on a species change, respects a floor panel and a full inventory, farm saves and refunds',()=>{
  let w;
  for(let x=1;x<140&&!w;x++)for(let z=1;z<140&&!w;z++){
    const h=wetColumn(x,-1,z);
    if(h&&h.zone==='reef'&&h.depth>=3&&get(x,0,z)===AIR)w=h;
  }
  const {x,z}=w,k=index(x,0,z);
  setBlock(x,0,z,TRAP_NET);setHour(12);tickNature(20);
  let d=devices.get(k);assert.equal(d.binCount,1);assert(!dig(d));setHour(22);
  tickNature(20);assert.equal(d.binCount,1);
  useFishery(d);const key=gridSide([x,0,z],1,false);
  assert.equal(details.attach(key,panelKit('board')),'');tickNature(60);assert(!d.binCount);
  details.take(key);tickNature(120);assert.equal(d.binCount,6);assert.equal(d.binId,catchIds.squid);
  useFishery(d);assert.equal(inventory[catchIds.squid],6);
  setBlock(x,0,z,FISH_PEN);d=devices.get(k);
  assert(!farmAccepts(d,catchIds.trout));assert(!farmAccepts(d,catchIds.wakame));
  belt[chosen]=catchIds.squid;useFishery(d);tickNature(60);assert(!d.grow);
  inventory[FISH_FEED]=1;belt[chosen]=FISH_FEED;useFishery(d);assert(!inventory[FISH_FEED]);
  tickNature(37);assert(storeGame());restoreGame();d=devices.get(k);assert.equal(d.grow,37);
  tickNature(23);assert.equal(d.binCount,3);useFishery(d);assert.equal(inventory[catchIds.squid],8);
  belt[chosen]=catchIds.squid;useFishery(d);belt[chosen]=NET;useFishery(d);
  assert(d.spawnId);inventory[NET]=1;useFishery(d);assert(!repairQuote(NET));
  assert.equal(inventory[catchIds.squid],8);assert.equal(freightMass(d),0);
  for(const [gear,seed,n] of [[SHELL_BED,catchIds.oyster,3],[ALGA_LINE,catchIds.kelp,4]]){
    setBlock(x,0,z,gear);d=devices.get(k);assert(addFarmInput(d,seed));tickNature(75);
    if(gear===ALGA_LINE){assert(!d.binCount);setHour(10);tickNature(40);}
    assert.equal(d.binCount,n);assert.equal(d.binId,seed);
  }
});
testGame('Fishery: conveyor feeds a pen and a handler exports one real harvest at a time',()=>{
  let x=4,z=4;
  for(;x<137;x++){
    const w=wetColumn(x,-1,z);
    if(w&&w.zone==='sea')break;
  }
  const at=(i,id)=>{setBlock(x+i,0,z,id);return devices.get(index(x+i,0,z));};
  const src=at(-1,CONVEYOR),pen=at(0,FISH_PEN),arm=at(1,HANDLER);at(2,CHEST);
  for(const id of [catchIds.tuna,FISH_FEED]){
    assert(putParcel(src,id));assert(sendParcel(src));clearParcel(src);
  }
  tickNature(60);assert.equal(pen.binCount,3);
  for(let i=0;i<3;i++){
    fetchParcel(arm);assert.equal(arm.parcel,catchIds.tuna);assert(sendParcel(arm));clearParcel(arm);
  }
  assert.equal(freightMass(pen),0);assert.equal(boxTotal(index(x+2,0,z)),3);
});

testGame('Seafood: every species has a use, catches feed legacy recipes, board consumes once, new meals and lights',()=>{
  const h={x:60,y:45,z:80};setBlock(60,45,80,FISH_BOARD);
  for(const [kind,id] of Object.entries(catchIds)){
    assert(production.rows[id].uses.length,kind);
    const out=schoolFish.includes(kind)?FISH:['clam','oyster'].includes(kind)?SHELL:0;
    belt[chosen]=id;inventory[id]=1;const n=inventory[out];gatherNature(h);gatherNature(h);
    assert.equal(inventory[id],out?0:1);if(out)assert.equal(inventory[out],n+1);
    assert.equal(get(60,45,80),FISH_BOARD);
  }
  assert.equal(aquaticMeals.length,18);assert.equal(Object.keys(dishes).length,57);
  for(const id of aquaticMeals){
    inventory[id]=1;assert(eatDish(id));assert.equal(inventory[id],0);
    assert.equal(mealTime,dishes[id].seconds);assert.equal(mealEffect,dishes[id].effect);
    assert.equal(servingWare(id),['stew','riceSea'].includes(forms[id])?BOWL:PLATE);
  }
  setBlock(60,45,80,SOIL);inventory[FISH_MANURE]=1;belt[chosen]=FISH_MANURE;gatherNature(h);
  assert.equal(get(60,45,80),SOIL_RICH);assert.equal(inventory[FISH_MANURE],0);
  setBlock(60,46,80,NACRE_LAMP);assert(litBlocks.has(index(60,46,80)));
  const last=dishes[aquaticMeals.at(-1)];
  assert(storeGame());restoreGame();assert.equal(mealEffect,last.effect);assert.equal(mealTime,last.seconds);
});

testGame('Camera: exact rear centering, frontal framing and view persistence at arbitrary yaw',()=>{
  Object.assign(player,{x:60.5,y:44,z:82.5});
  for(const yaw of [0,.13,.9,Math.PI/2,2.7,-2.1])for(const pitch of [-1.25,-.6,0,.32,1.24]){
    Object.assign(player,{yaw,pitch});const old=aim();
    setCameraMode('back');
    const cam=followCamera(old);assert(cam.showAvatar);assert.equal(cam.yaw,yaw);
    const dir=look(cam.yaw,cam.pitch);
    const target=look(yaw,pitch).map((q,i)=>eyePos()[i]+q*reach-cam.eye[i]);
    assert(target.every((v,i)=>Math.abs(v-dir[i]*Math.hypot(...target))<1e-9));
    setCameraMode('front');
    const portrait=followCamera(aim());assert(portrait.front);assert.equal(portrait.yaw,yaw+Math.PI);
    const ray=look(portrait.yaw,portrait.pitch),centre=[player.x,player.y+1,player.z];
    const depth=Math.hypot(...portrait.eye.map((x,i)=>centre[i]-x));
    assert(ray.every((v,i)=>Math.abs(portrait.eye[i]+v*depth-centre[i])<1e-9));
    assert.deepEqual(aim(),old);
  }
  assert(storeGame());setCameraMode('first');restoreGame();assert.equal(cameraMode(),'front');
  setCameraMode('first');assert(!followCamera(aim()).showAvatar);
});
testGame('Camera: natural canopies pass, placed logs and panels stop the boom, extension is gradual',()=>{
  Object.assign(player,{x:64.5,y:44,z:88.5,yaw:0,pitch:0});setCameraMode('back');
  const full=trackingCamera(null,1,0);
  put(64,46,91,LOG);put(64,47,91,LEAF);put(64,46,92,BLOOM);
  assert.deepEqual(trackingCamera(null,1,.01),full);
  assert.equal(raycast([64.5,46.5,89.5],[0,0,1]).id,LOG);
  setBlock(64,46,91,LOG);const wall=trackingCamera(null,1,.02);assert(wall.ratio<1);
  setBlock(64,46,91,AIR);const mid=trackingCamera(null,1,.04);
  assert(mid.ratio>wall.ratio&&mid.ratio<1);
  for(let i=1;i<=20;i++)trackingCamera(null,1,.04+i*.03);
  assert.deepEqual(trackingCamera(null,1,.65),full);
  setCameraMode('front');setBlock(64,45,87,ROCK);assert(!followCamera(null).showAvatar);
  setBlock(64,45,87,AIR);assert(followCamera(null).front);
});

testGame('Music: independent level, saved mute, silent migration and range checks',()=>{
  settings.audio=false;settings.music=true;settings.musicVolume=27;
  assert.ok(storeGame());
  settings.music=false;settings.musicVolume=90;restoreGame();
  assert.equal(settings.music,true);assert.equal(settings.audio,false);assert.equal(settings.musicVolume,27);
  const save=JSON.parse(localStorage.getItem(worldKey()));
  delete save.settings.music;delete save.settings.musicVolume;
  localStorage.setItem(worldKey(),JSON.stringify(save));restoreGame();
  assert.equal(settings.music,false);assert.equal(settings.musicVolume,35);
  save.settings.audio=true;save.settings.musicVolume=314;
  localStorage.setItem(worldKey(),JSON.stringify(save));restoreGame();
  assert.equal(settings.music,true);assert.equal(settings.musicVolume,100);
  settings.music=false;settings.musicVolume=0;assert.ok(storeGame());restoreGame();
  assert.equal(settings.music,false);assert.equal(settings.musicVolume,0);
});

testGame('Marine: floating surface, dive, suspended dive, climb to a placed deck and jump ashore',()=>{
  Object.assign(player,{x:4.5,y:2,z:4.5,yaw:0,fly:false,grounded:false,vy:0});
  const go=(n,f,u)=>{for(let i=0;i<n;i++)move(1/120,f,0,u,false);};
  go(155,0,0);assert(Math.abs(player.y+.85)<.01);assert(swimming());
  go(60,0,-1);const y=player.y;go(50,0,0);assert.equal(player.y,y);
  setBlock(4,0,3,WOOD);go(78,0,1);go(31,1,1);assert.ok(player.y>=1);
  go(140,0,0);assert.equal(player.y,1);assert(player.grounded);
  go(1,0,1);assert(player.vy>8);
});
testGame('Marine: six planks launch, a hand-built deck carries a fishing net, a full box and crew; dock and reload',()=>{
  Object.assign(player,{x:8.5,y:1,z:10.5,yaw:0,fly:false,grounded:true});
  const w=wetColumn(8,-1,8);
  inventory[WOOD]=5;assert.match(layBoat(boatPlans[0],w),/あと/);assert.equal(inventory[WOOD],5);
  inventory[WOOD]++;assert.equal(layBoat(boatPlans[0],w),'');assert.equal(inventory[WOOD],0);
  player.z=8.5;setBlock(7,1,8,CHEST);setBlock(6,0,8,TRAP_NET);
  inventory[NET]=1;
  let b=surveyBoat();assert.equal(b.error,'');assert.equal(b.cells.size,8);
  const id=catchIds[waterLife(w).fish];
  assert(setStockRule(index(7,1,8),id,1,2));assert.match(boatCatch(b),/×2/);
  assert.equal(waterCount(w),6);tickFishery(21);
  const net=devices.get(index(6,0,8));assert.equal(net.binCount,1);
  assert.equal(launchBoat(0),'');assert.equal(helmTick(.1,1,0),'');assert.equal(player.z,7.5);
  assert.equal(devices.get(index(6,0,7)),net);assert.equal(net.binCount,1);
  assert.equal(get(8,0,8),AIR);assert.equal(get(8,-1,8),WATER);
  sailing=null;setBlock(7,0,8,ROCK);setBlock(7,-1,8,ROCK);setBlock(7,1,8,CHEST);
  b=surveyBoat();assert.match(dockTrade(b,false),/1個/);assert.equal(boxTotal(index(7,1,8)),1);
  assert.match(dockTrade(b,true),/1個/);assert.equal(boxTotal(index(7,1,7)),2);
  assert.ok(storeGame());restoreGame();assert.equal(sailing,null);
  assert.equal(boxTotal(index(7,1,7)),2);assert.equal(get(7,0,7),WOOD);
});
testGame('Marine: loaded draft, dry shore and collision abort without moving a single block',()=>{
  Object.assign(player,{x:4.5,y:1,z:4.5,fly:false,grounded:true});
  setBlock(4,0,4,LOG);setBlock(3,0,4,WOOD);setBlock(3,1,4,CHEST);
  const cargo=Array(materials.length).fill(0);chests.set(index(3,1,4),cargo);
  cargo[WOOD]=110;assert.match(launchBoat(0),/積み過ぎ/);
  cargo[WOOD]=50;assert.equal(launchBoat(0),'');
  setBlock(4,-2,3,ROCK);assert.match(seaStep(2,-1),/水深/);
  setBlock(4,-1,3,ROCK);assert.match(seaStep(2,-1),/浅瀬/);
  setBlock(4,1,5,ROCK);assert.match(seaStep(2,1),/塞が/);
  assert.equal(get(4,0,4),LOG);assert.equal(player.z,4.5);assert.equal(sailing.steps,0);
});

testGame('Marine: opposed rowlocks, build cost, one stroke per step, loss of a rowlock and no wind required',()=>{
  const spec=boatPlans[1];
  Object.assign(player,{x:9.5,y:1,z:14.5,yaw:0,fly:false,grounded:true});
  inventory[WOOD]=8;inventory[STICK]=2;
  assert.equal(layBoat(spec,wetColumn(9,-1,11)),'');
  assert.equal(inventory[WOOD]+inventory[STICK],0);
  player.z=11.5;assert.equal(launchBoat(1),'');
  assert.equal(sailing.rig.axis,0);
  assert.equal(helmTick(.01,1,0),'');assert.equal(sailing.steps,1);
  assert(sailing.pace>2);
  helmTick(.1,1,0);assert.equal(sailing.steps,1);
  helmTick(.5,1,0);assert.equal(sailing.steps,2);
  setBlock(8,0,8,WOOD);assert.match(seaStep(0,1),/木の棒/);
  sailing=null;assert.match(launchBoat(1),/木の棒/);
  assert.equal(launchBoat(0),'');
});

testGame('Marine: a canvas on two logs, following wind, calm, reefing, beating and shoreline collision',()=>{
  const spec=boatPlans[2];assert.equal(boatShape(spec).cost.get(WOOD),13);
  Object.assign(player,{x:9.5,y:1,z:14.5,yaw:0,fly:false,grounded:true});
  free=true;assert.equal(layBoat(spec,wetColumn(9,-1,11)),'');player.z=11.5;
  const weather={wind:0,speed:5,kind:'clear'};
  assert.match(sailDrive(weather,0,-1).error,/向かい風/);
  assert(sailDrive(weather,0,1).speed>sailDrive(weather,1,0).speed);
  assert(sailDrive(weather,0,1).speed>sailDrive({...weather,kind:'storm'},0,1).speed);
  assert(sailDrive(weather,0,1).speed>sailDrive({...weather,speed:1},0,1).speed);
  setHour(8);assert.equal(launchBoat(2),'');
  const wind=sailingWeather().wind;
  player.yaw=wind*Math.PI/4;
  assert.match(helmTick(.1,1,0),/向かい風/);assert.equal(sailing.steps,0);
  player.yaw=0;
  if(wind===7||wind===1)player.yaw=Math.PI;
  assert.equal(helmTick(1,1,1),'');assert.equal(helmTick(2,1,1),'');
  assert.equal(Math.abs(player.x-9.5),1);assert.equal(Math.abs(player.z-11.5),1);
  const pos=sailing.rig.map((n,i)=>n+sailing.lo[i]);
  assert.equal(get(...pos),LINEN);
  setBlock(...pos,CLOTH);assert(boatMast(surveyBoat(sailing)));
  assert(storeGame());restoreGame();assert(!sailing);assert.equal(berths.length,1);
  assert.deepEqual(berths[0].rig.map((n,i)=>n+berths[0].lo[i]),pos);
  assert.equal(launchBoat(2),'');assert.equal(berths.length,1);
  setBlock(...pos,WOOD);assert.match(seaStep(0,1),/原木/);
});

testGame('Marine: paddle steamer uses the onboard hearth, accepts logistics, does not spend drive fuel on collision and reloads',()=>{
  Object.assign(player,{x:9.5,y:1,z:14.5,yaw:0,fly:false,grounded:true});
  const spec=boatPlans[3];
  free=true;assert.equal(layBoat(spec,wetColumn(9,-1,11)),'');free=false;
  player.z=11.5;const b=surveyBoat(),d=paddleEngine(b);
  assert.match(launchBoat(3),/点火/);
  assert.equal(takeFuel(d,COAL),true);assert(!fires.has(d.key));
  assert.match(stokeBoat(b),/火打ち/);inventory[IGNITER]=1;assert.match(stokeBoat(b),/燃焼/);
  assert.equal(launchBoat(3),'');
  const k=d.key;setBlock(9,0,6,ROCK);
  assert.match(seaStep(2,-1),/塞が/);assert.equal(fuelSeconds.get(k),180);
  setBlock(9,0,6,AIR);assert.equal(seaStep(2,-1),'');assert.notEqual(k,d.key);
  assert(!fuelSeconds.has(k));assert(fires.has(d.key));assert.equal(fuelSeconds.get(d.key),179.5);
  tickFuel(151);assert.equal(takeFuel(d,FUEL),true);assert.equal(fuelSeconds.get(d.key),88.5);
  assert(storeGame());restoreGame();const newEngine=paddleEngine(surveyBoat());
  assert.equal(fuelSeconds.get(newEngine.key),88.5);
  assert.equal(launchBoat(3),'');tickFuel(89);assert.match(seaStep(0,1),/点火/);
  assert(!fires.has(newEngine.key));sailing=null;
  setBlock(9,2,8,AIR);assert(!paddleRig(surveyBoat()));
});

testGame('Marine: motorboat shaft orientation, reserve-aware fuel, blocked movement, power after reload and battery drive',()=>{
  Object.assign(player,{x:9.5,y:1,z:14.5,yaw:0,fly:false,grounded:true});
  const spec=boatPlans[4];free=true;
  assert.equal(layBoat(spec,wetColumn(9,-1,11)),'');free=false;player.z=11.5;
  const b=surveyBoat(),rig=screwRig(b);
  assert.equal(boatShape(spec).cost.get(WOOD),13);
  assert.equal(rig.axis,2);assert(rig.generator);
  const shaft=mountedAt(b,rig.shaft);shaft.axis=0;assert(!screwRig(b));shaft.axis=2;
  assert.match(launchBoat(4),/電力不足/);
  const key=b.boxes[0].key;assert(setStockRule(key,REFINED,1,2));
  inventory[REFINED]=3;
  assert.match(loadMarineOil(b),/1個/);assert.match(launchBoat(4),/電力不足/);
  assert.match(loadMarineOil(b),/1個/);assert.match(loadMarineOil(b),/空き/);assert.equal(inventory[REFINED],1);
  assert.equal(launchBoat(4),'');setBlock(9,0,5,ROCK);
  assert.match(seaStep(2,-1),/塞が/);assert.equal(boxTotal(key),2);
  setBlock(9,0,5,AIR);assert.equal(seaStep(2,-1),'');assert.equal(seaStep(2,-1),'');
  const d=mountedAt(sailing,rig.cell);assert.equal(d.charge,116);assert.ok(storeGame());restoreGame();
  const restored=surveyBoat();
  assert.equal(boxTotal(restored.boxes[0].key),1);assert.equal(motorSupply(restored).energy,116);
  assert.equal(launchBoat(4),'');assert.equal(seaStep(0,-1),'');
  assert.equal(mountedAt(sailing,rig.cell).charge,114);
});
testGame('Marine: a wired berth charges a watercraft once, holds the cap and stops on disconnection',()=>{
  const p=[9,0,10];
  setBlock(...p,SHIP_CELL);setBlock(7,0,10,WIND);
  const cell=devices.get(index(...p));
  for(const x of [7,9])details.claim(details.points,gridKey(3,[x,0,10]),'copper',loose);
  for(const x of [7,8])details.claim(details.edges,gridKey(0,[x,0,10]),'copper',loose);
  tickFrontier(1);assert.equal(cell.charge,30);
  assert.equal(registerVessel(p,p),'');tickFrontier(1);assert.equal(cell.charge,60);
  vessel=null;tickFrontier(19);assert.equal(cell.charge,CELL_MAX);
  cell.charge=50;details.release(details.edges,gridKey(0,[8,0,10]),loose);tickFrontier(1);
  assert.equal(cell.charge,50);
});

testGame('Marine: on-board traps and racks, chest caps and conservation after one collection',()=>{
  Object.assign(player,{x:9.5,y:1,z:11.5,yaw:0,fly:false,grounded:true});
  setBlock(9,0,11,WOOD);setBlock(10,0,11,WOOD);setBlock(10,1,11,CHEST);
  setBlock(9,0,10,TRAP_NET);setBlock(10,0,10,ALGA_LINE);
  const net=devices.get(index(9,0,10)),line=devices.get(index(10,0,10));
  Object.assign(net,{binId:catchIds.tuna,binCount:3});
  Object.assign(line,{binId:catchIds.kelp,binCount:4});
  const key=index(10,1,11);assert(setStockRule(key,catchIds.tuna,0,2));
  const b=surveyBoat();assert.equal(b.cargo,7);assert.match(landCatch(b),/6個/);
  assert.equal(net.binCount,1);assert.equal(line.binCount,0);assert.equal(line.binId,0);
  assert.equal(surveyBoat().cargo,7);assert.match(landCatch(b),/収納上限/);
  assert.equal(boxTotal(key),6);
});

testGame('Marine: all five layouts launch in all four directions; a blocked construction spends nothing',()=>{
  for(let i=0;i<boatPlans.length;i++)for(let j=0;j<4;j++){
    const z=10+i*9,x=10+j*10,s=boatPlans[i];
    Object.assign(player,{x:x+.5,y:4,z:z+.5,yaw:j*Math.PI/2,fly:false,grounded:true});
    for(let u=x-6;u<=x+6;u++)for(let v=z-6;v<=z+6;v++){
      put(u,-1,v,WATER);put(u,-2,v,WATER);
      for(let h=0;h<5;h++)put(u,h,v,AIR);
    }
    const w=wetColumn(x,-1,z);
    for(const [id,n] of boatShape(s).cost)inventory[id]=n;
    put(x,0,z,ROCK);
    assert(layBoat(s,w));for(const [id,n] of boatShape(s).cost)assert.equal(inventory[id],n);
    put(x,0,z,AIR);assert.equal(layBoat(s,w),'');
    player.y=1;const b=surveyBoat();assert.equal(b.error,'');assert(s.ready(b));
    if(i===3){inventory[IGNITER]=1;inventory[COAL]=1;stokeBoat(b);}
    if(i===4){inventory[REFINED]=1;loadMarineOil(b);}
    assert.equal(launchBoat(i),'');sailing=null;
  }
});
testGame('Expedition: legacy keys and terrain, independent scale, density and saves',()=>{
  const old={version:12,seed:173},rich={version:13,seed:173,span:64,density:100};
  assert.equal(randomWorld().version,12);
  assert.equal(worldKey(old),'pixelion.archipelago.12.173');
  assert.deepEqual(parseWorldKey(worldKey(rich)),rich);
  assert(!validWorld({...old,density:50}));
  assert(!validWorld({...rich,span:1}));
  assert(!validWorld({...rich,density:100.1}));
  assert.equal(parseWorldKey(worldKey(rich)+'.4'),undefined);
  restoreGame(old);
  assert(!planet.exploration);
  const heights=()=>Array.from({length:6},(_,b)=>Array.from({length:42},(_,i)=>planet.profile(1280*b+i*23,208).h));
  function run(){
    let last,now=0,max=0;
    for(let x=1280;x<2304;x++){
      const t=planet.profile(x,208).top;
      now=t===last?now+1:1;last=t;max=Math.max(max,now);
    }
    return max;
  }
  const relief=heights(),island=get(64,25,88);
  assert.equal(run(),706);
  setBlock(64,25,88,BRICK);assert(storeGame());
  restoreGame({...rich,span:0,density:0});
  assert.equal(get(64,25,88),island);assert.deepEqual(heights(),relief);
  assert.equal(planet.exploration.places.length,0);assert.equal(run(),1024);
  restoreGame({...rich,span:512,density:5});
  const sparse=planet.exploration.places;
  assert.equal(run(),1024);assert.equal(sparse.length,70);
  restoreGame(rich);
  assert.deepEqual(heights(),relief);assert.equal(run(),300);
  assert.equal(planet.exploration.places.length,1325);
  for(const s of sparse)assert.equal(planet.exploration.byId.get(s.id)?.name,s.name);
  for(const [span,density] of [[32,100],[64,0]])assert.notEqual(worldKey({...rich,span,density}),worldKey());
  restoreGame(old);
  assert.equal(get(64,25,88),BRICK);
  assert.equal(expedition.active.length+expedition.camps.size+chests.size,0);
});
testGame('Expedition: sites, regional pockets, valid voxels, boundaries and all 50 live species',()=>{
  restoreGame({version:13,seed:173,span:64,density:100});
  const plan=planet.exploration,seen=new Set(),painted=new Set(),pockets=new Set();
  assert.equal(new Set(bestiary.map(b=>b.name)).size,50);
  assert.equal(plan.byId.size,plan.places.length);
  for(const b of bestiary)assert(collectible(b.loot));
  for(const t of plan.treasures)assert(collectible(t.item));
  for(let b=0;b<6;b++)for(let x=0;x<1024;x+=8)for(let z=0;z<1024;z+=8){
    const p=planet.profile(x+b*planet.stride,z);
    if(p.local)pockets.add(p.local);
  }
  assert.equal(pockets.size,7);
  for(const s of plan.places){
    assert(s.x-s.radius>=N||s.z-s.radius>=N);
    for(const d of [-1,1])assert(planet.contains(s.x+d*s.radius,s.z+d*s.radius));
    if(!painted.has(s.name)){
      painted.add(s.name);
      for(let x=(s.x-s.radius)&~15;x<=s.x+s.radius;x+=16)
        for(let z=(s.z-s.radius)&~15;z<=s.z+s.radius;z+=16)
          plan.paint(x,z,(u,h,v,id)=>{
            assert(u>=x&&u<x+16&&v>=z&&v<z+16&&h>BOTTOM&&h<H);
            assert(id===AIR||id===WATER||solid(id),s.name);
          });
    }
    if(s.locals.some(t=>Number.isInteger(t.species)&&!seen.has(t.species))){
      expedition.active.length=0;wakeSite(s);
      for(const a of expedition.active){assert(a.beast);assert(foodFloor(a.node));seen.add(a.species);}
    }
  }
  assert.equal(painted.size,40+3+5);assert.equal(seen.size,50);
  const wreck=plan.places.find(s=>s.type==='wreck');
  assert.equal(get(wreck.x,wreck.y+1,wreck.z),CHEST);
  assert.equal(get(wreck.x,wreck.y+2,wreck.z),WATER);
  assert.equal(get(wreck.x-3,wreck.y+6,wreck.z),LOG);
});
testGame('Expedition: all five dungeons have a clear two-block route to the loot and back',()=>{
  restoreGame({version:13,seed:173,span:64,density:100});
  for(let v=0;v<5;v++){
    const s=planet.exploration.places.find(p=>p.type==='dungeon'&&p.variant===v);
    const {x,y,z}=s;
    const key=index(x+9,y-9,z-6);
    assert.equal(blockAt(key),CHEST);
    assert.equal(chests.get(key)[s.box[3]],s.box[4]);
    const entrance=[x,y+1,z+11],queue=[entrance],visited=new Set([index(...entrance)]);
    let reached=false;
    for(const node of queue){
      const [u,h,w]=node;
      if(h===y-9&&Math.abs(u-x-9)+Math.abs(w-z+6)===1){reached=true;break;}
      for(const n of foodNeighbors(node)){
        const [i,j,k]=n,cell=index(...n);
        if(Math.abs(i-x)>12||Math.abs(k-z)>12||visited.has(cell)||!foodStep(n,node))continue;
        if(collides(i+.5,j,k+.5)||collides(i+.5,Math.max(j,h),k+.5)||collides(u+.5,Math.max(j,h),w+.5))continue;
        visited.add(cell);queue.push(n);
      }
    }
    assert(reached,s.name);
    Object.assign(player,{x:x+.5,y:y+1,z:z+11.5,yaw:0,fly:false,grounded:true,vy:0});
    for(let i=0;i<750&&player.z>z-5.5;i++)move(1/120,1,0,0,false);
    assert(player.z<z-5&&player.y===y-9,s.name);
    for(let i=0;i<750&&player.z<z+11.5;i++)move(1/120,-1,0,0,false);
    assert(player.z>z+11&&player.y===y+1,s.name);
    if(v===1){
      assert.equal(get(x+6,y-8,z+2),PIT_COAL);
      assert.equal(fuelTime.get(PIT_COAL),240);
    }
  }
});
testGame('Expedition: villagers exchange once, discovery, spent loot, damaged and defeated monsters survive reload',()=>{
  const world={version:13,seed:173,span:64,density:100};
  restoreGame(world);
  const plan=planet.exploration,v=plan.places.find(s=>s.type==='village'),d=plan.places.find(s=>s.type==='dungeon');
  const e=expedition,key=index(d.x+9,d.y-9,d.z-6),item=d.box[3];
  assert.equal(stockReport(0,item).total,0);
  assert.equal(savedContainers().length,0);
  Object.assign(player,{x:v.x-2.5,y:v.y+1,z:v.z+5.5});
  scoutSites();
  const guests=e.active.filter(a=>a.site===v);
  assert.equal(guests.length,4);
  const guide=guests[0];inventory[WOOD]=4;inventory[COMPASS]=0;
  free=true;barter(guide);assert.equal(inventory[WOOD],4);
  free=false;barter(guide);barter(guide);
  assert.equal(inventory[WOOD],0);assert.equal(inventory[COMPASS],1);
  Object.assign(player,{x:d.x+.5,y:d.y-9,z:d.z+.5});scoutSites();
  const beasts=e.active.filter(a=>a.site===d);
  assert.equal(beasts.length,3);
  assert(siteLights().length>=3);
  const [a,b]=beasts;
  repelBeast(a,100);repelBeast(b,1);
  assert(transferStack(key,item,false,true)>0);
  assert.equal(savedContainers().length,1);
  const wall=[d.x-2,d.y-9,d.z-3];
  assert.equal(get(...wall),MARBLE);setBlock(...wall,AIR);
  for(let i=0;i<180;i++)get(1280+(i%64)*16,0,Math.floor(i/64)*16);
  assert.equal(get(...wall),AIR);
  assert(storeGame());restoreGame(world);scoutSites();
  assert(e.found.has(v.id)&&e.found.has(d.id));assert(e.seen.has(a.species));
  assert(!e.active.some(o=>o.key===a.key));assert.equal(e.active.find(o=>o.key===b.key).hp,b.hp);
  assert.equal(get(...wall),AIR);assert.equal(boxTotal(key),0);
  assert.equal(inventory[COMPASS],1);
  setBlock(...cellAt(key),AIR);assert(storeGame());restoreGame(world);
  assert.equal(blockAt(key),AIR);assert(!chests.has(key));
});
testGame('Expedition: shy beasts flee, ambushers wait, contact warns before pushing and creative mode is safe',()=>{
  restoreGame({version:13,seed:173,span:64,density:100});
  const e=expedition;
  const site=planet.exploration.places.find(s=>s.type==='dungeon');
  wakeSite(site);
  const a=e.active[0];
  e.active=[a];e.pulse=20;
  function reset(id,dist){
    positionFood(a,a.home);
    Object.assign(a,{beast:bestiary[id],species:id,wait:0,rest:0,wind:0});
    Object.assign(player,{x:a.x,y:a.y,z:a.z+dist});
    e.stun=0;knockX=knockZ=0;
  }
  free=false;
  reset(2,2);tickExpedition(.03);
  assert(a.to&&a.to[2]<a.node[2]);
  reset(3,5);tickExpedition(.03);assert(!a.to);
  reset(1,1);tickExpedition(.03);assert(a.wind>0);assert.equal(knockZ,0);
  for(let i=0;i<30;i++)tickExpedition(.03);
  assert(knockZ>0&&e.stun>0);
  free=true;reset(1,1);tickExpedition(.03);
  assert.equal(a.wind,0);assert.equal(knockZ,0);
});

testGame('Wilds: all 50 distinct timbers and 32 outcrops exist as real blocks, stable across chunk eviction and saves',()=>{
  const config={version:14,seed:173,span:32,density:100};
  restoreGame(config);
  const {anchors}=planet.wild;
  assert.equal(new Set([...treeIds,...boardIds]).size,100);
  assert.equal(new Set(rockIds).size,32);
  const examples=[];
  for(const type of [...nature.species,...nature.rocks]){
    const s=anchors.find(a=>a.type===type);
    assert(s,type.name);assert.equal(type.zone,s.habitat);
    const id=type.log||type.id;
    let found=false;
    for(let y=s.y;y<=s.y+14;y++)if(get(s.x,y,s.z)===id){found=true;examples.push([s.x,y,s.z,id]);break;}
    assert(found,type.name);
    assert(solid(id)&&buildMaterials.includes(id));
    assert(miningMaterials[type.log?AXE:PICK].includes(id));
    if(type.log){
      inventory[type.log]=1;
      assert(make(recipes.find(r=>r[0]===type.board)));
      assert.equal(inventory[type.log],0);
      assert.equal(inventory[type.board],type.yield);
      assert.equal(commonMaterial(type.board),WOOD);
      assert.equal(millRecipe({id:SAWMILL,sawLog:id}).out,type.board);
      assert.equal(woodType(type.board),type);
    }else assert.equal(commonMaterial(id),ROCK);
  }
  assert(anchors.some(a=>a.habitat==='汽水林'&&a.type.form==='prop'&&a.y< -1));
  const root=anchors.find(a=>a.type.form==='pendant');
  assert.equal(get(root.x,root.y+1,root.z),root.type.crown);
  for(const a of anchors.slice(0,400))get(a.x,a.y,a.z);
  assert(planet.resident<=planet.limit);
  for(const [x,y,z,id] of examples.reverse())assert.equal(get(x,y,z),id);
  for(const [x,y,z,id] of [examples[0],examples.at(-1)]){
    assert(dig({x,y,z,id}));assert.equal(inventory[id],1);
    assert.equal(get(x,y,z),AIR);assert(convertSample(id));
  }
  assert(storeGame());restoreGame(config);
  for(const [x,y,z] of [examples[0],examples.at(-1)])assert.equal(get(x,y,z),AIR);
  assert.equal(planet.samples.size,2);
  restoreGame({...config,density:0});
  assert.equal(planet.wild.anchors.length,0);
  restoreGame({...config,version:13});
  assert(!planet.wild);assert.notEqual(worldKey(config),worldKey());
});

testGame('Wilds: hardness, endurance, sawmill output and hull loading depend on species',()=>{
  const balsa=nature.species.find(t=>t.name==='バルサ'),ebony=nature.species.find(t=>t.name==='コクタン');
  assert(hardGrade(balsa.log)<hardGrade(ebony.log));
  assert(burnTime(balsa.board)<burnTime(ebony.board));
  assert(nature.mill[balsa.log].turns<nature.mill[ebony.log].turns);
  setBlock(62,45,84,SAWMILL);const key=index(62,45,84),saw=devices.get(key);
  saw.sawLog=ebony.log;inventory[balsa.log]=2;assert.equal(feedMachine(saw),0);
  inventory[ebony.log]=1;assert.equal(feedMachine(saw),1);assert(machineBusy(key));
  assert(storeGame());restoreGame();
  const d=devices.get(key),p=millRecipe(d);
  assert.equal(p.raw,ebony.log);d.rpm=60;runMachine(d,p.turns);
  assert.equal(unloadMachine(d),p.give);assert.equal(inventory[ebony.board],p.give);
  const plan={lo:[60,45,84],cells:new Map(),edges:new Map(),panels:new Map(),points:new Map()};
  for(const x of [60,61]){
    for(const y of [43,44])put(x,y,84,WATER);
    plan.cells.set(x,{pos:[x,45,84],key:index(x,45,84),id:balsa.log});
  }
  const light=floatTest(plan);assert(!light.error);
  for(const c of plan.cells.values())c.id=ebony.log;
  const dense=floatTest(plan);assert(dense.error&&dense.lift<light.lift);
});

testGame('Wilds: village flowers, observation, line of sight, net, support removal and respawn persist',()=>{
  const world={seed:173,version:14,span:32,density:100};restoreGame(world);
  const s=planet.exploration.places.find(s=>s.group==='village'&&!s.body);
  Object.assign(player,{x:s.x+.5,y:s.y+1,z:s.z+11.5});tickField(.1);
  const insect=field.patches.find(a=>a.bug&&a.key.startsWith('v'));
  const plant=field.patches.find(a=>!a.bug&&a.key.startsWith('v'));
  const walker=field.walkers.find(a=>a.key.startsWith('av'));
  assert(insect&&plant&&walker);collectSample(walker);
  const aimAt=a=>{
    const [x,y,z]=eyePos(),dx=a.x-x,dy=a.y-y,dz=a.z-z;
    player.yaw=Math.atan2(dx,-dz);player.pitch=Math.atan2(dy,Math.hypot(dx,dz));
  };
  aimAt(insect);collectSample(insect);assert.equal(inventory[insect.id],0);
  belt[0]=nature.net;inventory[nature.net]=1;
  const wall=[s.x+1,s.y+2,s.z+10];setBlock(...wall,ROCK);
  assert(!specimenTarget(aim(),true));
  setBlock(...wall,AIR);assert.equal(specimenTarget(aim(),true),insect);
  useNewTool(nature.net,aim());assert.equal(inventory[insect.id],1);
  useNewTool(nature.net,aim());assert.equal(inventory[insect.id],1);
  belt[0]=WOOD;aimAt(plant);assert.equal(specimenTarget(aim()),plant);
  collectSample(plant);assert(convertSample(plant.id));assert.equal(inventory[POLLEN],1);
  assert(storeGame());restoreGame(world);tickField(.1);
  assert(field.seen.has(insect.id)&&field.observed.has(walker.animal.i));
  assert(field.rest.has(plant.key)&&field.rest.has(insect.key));
  tickField(46);assert(!field.rest.has(insect.key)&&field.rest.has(plant.key));
  tickField(46);assert(!field.rest.has(plant.key));
  setBlock(Math.floor(plant.x),s.y,Math.floor(plant.z),AIR);tickField(.02);
  assert(!field.patches.some(a=>a.key===plant.key));
});

testGame('Wilds: the volcanic crater holds water, the trench supports rod fishing and diving below 50 blocks',()=>{
  restoreGame({seed:173,version:14,span:32,density:100});
  const c=planet.sites.find(a=>a.name==='火山島の火口');
  const p=planet.profile(c.x,c.z);
  assert(p.volcanic&&p.crater&&get(c.x,p.h+1,c.z)===WATER);
  const {x,z}=planet.sites.find(a=>a.name==='東の深海溝');
  const w=wetColumn(x,-1,z);assert.equal(w.zone,'trench');assert(w.depth>=60);
  Object.assign(player,{x:x+.5,y:-.8,z:z+.5,pitch:-1.4,grounded:false});assert(swimming());
  const item=catchIds[waterLife(w).fish];belt[0]=ROD;inventory[ROD]=1;
  useNewTool(ROD,aim());assert(bobber);tickRod(bobber.wait+.1);
  assert(useNewTool(ROD,aim()).includes(materials[item][0]));assert.equal(inventory[item],2);
  assert.equal(waterCount(w),6);
  for(let n=0;n<550;n++)move(1/60,0,0,-1,false);
  assert(player.y< -50&&swimming());assert(nearbyWater(eyePos()).some(a=>a.zone==='trench'));
  const deep=player.y;move(1/60,0,0,1,false);assert(player.y>deep);
});

testGame('Wilds: outdoor, tidal and underground communities provide every plant form, bug, and animal',()=>{
  restoreGame({version:14,seed:173,span:32,density:100});
  const animals=new Set(),plants=new Set(),bugs=new Set(),habitats=new Map();
  let hangingFruit=false,pendantVine=false;
  for(const a of planet.wild.anchors){
    if(!wildCommunity[a.habitat]||(habitats.get(a.habitat)||0)>=8)continue;
    habitats.set(a.habitat,1+(habitats.get(a.habitat)||0));
    Object.assign(player,{x:a.x+.5,y:a.y+1,z:a.z+.5});tickField(.03);
    for(const q of field.patches){
      if(q.bug)bugs.add(q.id);
      else{
        plants.add(q.id);
        if(q.kind===2&&q.hanging&&q.length>1)pendantVine=true;
        if(q.kind===1&&q.hanging)hangingFruit=true;
        assert(commonMaterial(q.id));
      }
    }
    for(const b of field.walkers){
      assert(foodFloor(b.node));
      assert(wildCommunity[b.zone][2].includes(b.animal.i));animals.add(b.animal.i);
    }
  }
  assert.equal(animals.size,10);
  assert.deepEqual(nature.bugs.filter(k=>!bugs.has(k)),[]);
  assert.deepEqual(nature.flora.filter(k=>!plants.has(k)),[]);
  assert(hangingFruit&&pendantVine);
});

testGame('Wilds: an automatic logger saves its species parcel and grows the same tall trunk back',()=>{
  const world={version:14,seed:173,span:32,density:100};
  restoreGame(world);
  const s=planet.wild.anchors.find(a=>a.type.name==='スギ'&&get(a.x+1,a.y+1,a.z)===AIR);
  const x=s.x+1,y=s.y+1,z=s.z,key=index(x,y,z);
  setBlock(x,y,z,LOGGER);const logger=devices.get(key);
  const t=treeTarget(logger);
  assert(t.height>8&&t.id===s.type.log);cutTimber(logger);
  assert.equal(logger.parcel,s.type.log);assert.equal(get(t.x,t.y,t.z),AIR);
  assert(storeGame());restoreGame(world);
  assert.equal(devices.get(key).parcel,s.type.log);
  growStumps(61);assert.equal(get(t.x,t.y,t.z),s.type.log);
});

testGame('Inventory: migrate eight slots, swap and stow bindings, number nine persists without copying stock',()=>{
  assert(storeGame());
  const data=JSON.parse(localStorage.getItem(worldKey()));
  data.belt=[GRASS,WOOD,BRICK,TILE,WHITE,PANE,nature.net,ROD];
  data.chosen=7;data.inventory[nature.net]=1;data.inventory[ROD]=1;
  localStorage.setItem(worldKey(),JSON.stringify(data));restoreGame();
  assert(loaded);assert.equal(belt.length,12);assert.deepEqual(belt.slice(8),[AIR,AIR,AIR,AIR]);
  assert.equal(chosen,7);assert.equal(heldTool(),ROD);
  assert.equal(slotIndex(12),0);assert.equal(slotIndex(-1),11);
  const before=inventory.slice();
  assert(bindSlot(ROD,1));assert.equal(belt[7],WOOD);assert.equal(belt[1],ROD);
  assert(swapSlots(8,1));assert.equal(belt[1],AIR);chosen=8;
  assert(!bindSlot(NET,0));assert(!bindSlot(nature.net,-1));assert(!bindSlot(ROD,12));
  assert(!inBackpack(ROD));assert(bindSlot(AIR,6));assert(inBackpack(nature.net));
  assert.equal(belt.filter(i=>i===ROD).length,1);
  assert(storeGame());restoreGame();assert.equal(chosen,8);assert.equal(heldTool(),ROD);
  assert(inBackpack(nature.net));assert.deepEqual(inventory,before);
});

testGame('Inventory: using a rod requires a real held item, a bite and an unbroken line',()=>{
  Object.assign(player,{x:64.5,y:45,z:88.5,pitch:-.5});
  setBlock(64,45,86,WATER);
  inventory[nature.net]=inventory[NET]=inventory[ROD]=1;
  assert(!bobber);useNewTool(ROD);assert(!bobber);
  equip(ROD);useNewTool(ROD);assert(bobber);assert.equal(inventory[FISH],0);
  useNewTool(ROD);assert(!bobber);assert.equal(inventory[FISH],0);
  useNewTool(ROD);tickRod(bobber.wait+3);assert(!rodReady());assert.equal(inventory[FISH],0);
  equip(nature.net);tickRod(.01);assert(!bobber);
  equip(ROD);useNewTool(ROD);assert(bobber);
  setBlock(64,45,86,ROCK);tickRod(.01);assert(!bobber);
  setBlock(64,45,86,WATER);useNewTool(ROD);assert(bobber);
  tickRod(bobber.wait+.2);assert(rodReady());
  useNewTool(ROD);assert(!bobber);assert.equal(inventory[FISH],2);
  assert.equal(inventory[ROD],1);assert.equal(inventory[NET],1);
  fishDelay=0;useNewTool(ROD);assert(bobber);assert(storeGame());restoreGame();
  assert(!bobber);assert.equal(inventory[FISH],2);
});

testGame('Hand work: fit, grade and head material govern both first stroke time and wear',()=>{
  for(const [tool,wrong,target] of [[AXE,PICK,LOG],[PICK,AXE,ROCK],[SPADE,AXE,SAND],[HOE,PICK,LEAF],
    [HORN_PICK,STONE_PICK,MUD],[BRONZE_AXE,HOE,WOOD],[STEEL_PICK,CHOPPER,OBSIDIAN]]){
    const a=workCost(tool,target),b=workCost(wrong,target);
    assert(a.fit&&!b.fit);assert(a.ms>0&&a.ms<b.ms&&a.ms<workCost(AIR,target).ms);
    assert(a.wear>0&&a.wear<b.wear);
    assert.equal(workCost(AIR,target).wear,0);
  }
  for(const m of [ROCK,IRON_ORE,OBSIDIAN]){
    assert(workCost(STEEL_PICK,m).ms<workCost(PICK,m).ms);
    assert(workCost(PICK,m).ms<workCost(STONE_PICK,m).ms);
    assert(workCost(STEEL_PICK,m).wear<workCost(PICK,m).wear);
    assert(workCost(PICK,m).wear<workCost(STONE_PICK,m).wear);
  }
  assert(workCost(SPADE,MUD).ms>workCost(SPADE,SAND).ms);
  assert(workCost(SPADE,MUD).wear>workCost(SPADE,SAND).wear);
  for(const [tool,ids] of [[AXE,treeIds],[AXE,boardIds],[PICK,rockIds]]){
    const costs=ids.map(id=>workCost(tool,id));
    assert(costs.every(c=>c.fit));assert(new Set(costs.map(c=>c.ms)).size>=3);
    assert(new Set(costs.map(c=>c.wear)).size>=2);
  }
  for(const id of Object.keys(workTools).map(Number)){
    assert(isTool(id)&&!solid(id));assert(recipes.some(r=>r[0]===id));
  }
});
testGame('Hand work: single blocks pay only on success, mixing materials sums costs, breaks stop at one copy',()=>{
  Object.assign(player,{y:43,x:60.5,z:80.5,yaw:0,pitch:0});
  inventory[PICK]=2;equip(PICK);
  practice.pick=9;
  for(const [i,id] of [ROCK,IRON_ORE,OBSIDIAN].entries())setBlock(60,44,79-i,id);
  const h=aim(),plan=planTool(h),max=workTools[PICK].life;
  assert.equal(plan.cells.length,3);
  assert.equal(plan.ms,plan.targets.reduce((s,id)=>s+workCost(PICK,id).ms,0));
  assert.equal(plan.wear,plan.targets.reduce((s,id)=>s+workCost(PICK,id).wear,0));
  assert.equal(toolLife(PICK),max);
  setBlock(60,44,78,ROCK);
  assert(!sameWork(plan,planTool(h)));
  assert.equal(workCell(AXE,h),null);
  assert.equal(workCell(PICK,{...h,id:GRASS}),null);
  assert.equal(toolLife(PICK),max);
  const cost=workCost(PICK,ROCK).wear;
  wearHeld(PICK,max-cost-1);
  const last=planTool(h);
  assert(last.breaks);assert.equal(last.cells.length,2);
  const out=applyTool(h);
  assert(out.broken);assert.equal(out.changed.length,2);
  assert.equal(get(60,44,77),OBSIDIAN);assert.equal(inventory[PICK],1);
  assert.equal(toolLife(PICK),max);
  wearHeld(PICK,max-1);
  assert(workCell(PICK,aim()).broken);
  assert.equal(heldTool(),0);assert.equal(inventory[PICK],0);assert.equal(belt[chosen],AIR);
  assert.equal(workCell(PICK,h),null);
});
testGame('Hand work: hoe only tills unoccupied grass in reach, empty and free actions never pay',()=>{
  const h={x:64,y:25,z:88,id:GRASS},cell=[64,25,88];
  inventory[HOE]=1;equip(HOE);
  const max=toolLife(HOE);
  setBlock(64,26,88,ROCK);
  assert(!applyTool(h).changed.length);
  setBlock(64,26,88,AIR);
  const edge=boxSlots(cell).edges[0];
  assert.equal(details.claim(details.edges,edge,'wood',cellParent(cell)),'');
  assert(!applyTool(h).changed.length);details.removeCell(cell);
  assert.equal(toolLife(HOE),max);
  assert.equal(applyTool(h).changed.length,1);
  assert.equal(get(...cell),SOIL);assert.equal(inventory[HEMP],1);
  const left=max-workCost(HOE,GRASS,true).wear;
  assert(!applyTool(h).changed.length);assert.equal(toolLife(HOE),left);
  setBlock(...cell,GRASS);free=true;
  assert.equal(planTool(h).ms,0);assert.equal(applyTool(h).changed.length,1);
  assert.equal(toolLife(HOE),left);assert.equal(inventory[HEMP],1);
  equip(SPADE);assert.equal(applyTool(h).changed.length>0,true);assert.equal(inventory[SPADE],0);
});
testGame('Hand work: partial copies survive hotbar, box, conveyor, save, old save and recipe consumption',()=>{
  const box=index(65,41,88),line=index(64,41,88);
  setBlock(65,41,88,CHEST);setBlock(64,41,88,CONVEYOR);
  inventory[STONE_AXE]=2;equip(STONE_AXE);
  const max=toolLife(STONE_AXE);
  wearHeld(STONE_AXE,7);
  assert(swapSlots(0,8));chosen=8;assert.equal(toolLife(heldTool()),max-7);
  assert(loadParcel(devices.get(line),STONE_AXE));
  assert.equal(toolLife(STONE_AXE),max);
  wearHeld(STONE_AXE,4);assert(storeGame());restoreGame();
  const d=devices.get(line);assert(sendParcel(d));clearParcel(d);
  assert.equal(toolLife(STONE_AXE,chests.get(box)),max-7);
  assert.equal(transferStack(box,STONE_AXE,true,true),1);
  assert(storeGame());restoreGame();
  assert.equal(transferStack(box,STONE_AXE,false,true),2);assert.equal(toolLife(STONE_AXE),max-7);
  inventory[SAND]=1;assert(make(recipes.find(r=>r[0]===POLISHED)));
  assert.equal(toolLife(STONE_AXE),max-4);assert.equal(toolLife(POLISHED),workTools[POLISHED].life);
  assert(storeGame());const data=JSON.parse(localStorage.getItem(worldKey()));
  delete data.wear;localStorage.setItem(worldKey(),JSON.stringify(data));restoreGame();
  assert.equal(toolLife(STONE_AXE),max);
  loadWear(inventory,[[STONE_AXE,[0,-1,max+1]],[AXE,[2]],[WOOD,[1]],null]);
  assert.equal(toolLife(STONE_AXE),max);assert.equal(toolLife(AXE),0);
});
testGame('Hand work: installed tools retain their condition when removed from automatic stations',()=>{
  setBlock(60,44,80,ASSEMBLER);setBlock(62,44,80,FORGE);
  const a=index(60,44,80),f=index(62,44,80);
  inventory[STONE_AXE]=1;equip(STONE_AXE);wearHeld(STONE_AXE,9);
  assert(setOrder(devices.get(a),POLISHED));assert(supplyOrder(devices.get(a),1)>0);
  inventory[MALLET]=1;equip(MALLET);wearHeld(MALLET,5);
  const forge=devices.get(f);
  assert(startHeatLine(forge,'plates'));assert(receiveHeat(forge,MALLET));
  moveWear(inventory,forge.heat.tray,MALLET,1);inventory[MALLET]--;
  assert(storeGame());restoreGame();
  collectOrder(devices.get(a),true);stopHeatLine(devices.get(f));
  assert.equal(toolLife(STONE_AXE),workTools[STONE_AXE].life-9);
  assert.equal(toolLife(MALLET),workTools[MALLET].life-5);
});

testGame('Tool series: craft all 24 heads, scale real work by material and reuse the original IDs',()=>{
  assert.equal(Object.keys(standardTools).length,24);
  assert.equal(new Set(Object.values(toolSets).flatMap(s=>s.ids)).size,24);
  assert.equal(toolSets.axe.ids[1],STONE_AXE);assert.equal(toolSets.axe.ids[3],BRONZE_AXE);
  assert.deepEqual(toolSets.pick.ids.filter((_,i)=>[1,4,5].includes(i)),[STONE_PICK,PICK,STEEL_PICK]);
  assert.equal(toolSets.hoe.ids[1],HOE);assert.equal(toolSets.spade.ids[1],SPADE);
  for(const [shape,set] of Object.entries(toolSets)){
    const target={axe:LOG,pick:ROCK,spade:SAND,hoe:GRASS}[shape];
    let lastTime=Infinity,lastLife=0;
    assert.equal(set.ids.length,6);
    for(const [i,id] of set.ids.entries()){
      const stats=standardTools[id],price=workCost(id,target,shape==='hoe');
      assert(price.fit&&price.ms<lastTime&&stats.life>lastLife,materials[id][0]);
      lastTime=price.ms;lastLife=stats.life;
      assert.equal(stats.repair,[WOOD,ROCK,CU,BRONZE,IRON,STEEL][i]);
      assert.equal(stats.shape,shape);assert(isTool(id)&&!solid(id));
      const recipe=recipes.find(r=>r[0]===id);
      assert.deepEqual(workOrders.get(id).materials,recipe[2]);
      assert.equal(production.rows[id].name,materials[id][0]);assert(production.plan(production.rows,id,1).steps[id]);
      inventory.fill(0);
      for(const [m,n] of recipe[2])inventory[m]=n;
      if(i===3){assert(!make(recipe));inventory[MOLD]=1;}
      assert(make(recipe));assert.equal(heldTool(),id);assert.equal(toolLife(id),stats.life);
      assert(!repairTool(id));
    }
  }
});
testGame('Tool series: all tiers preview and perform exactly the quoted harvest or tilling',()=>{
  Object.assign(player,{x:60.5,y:43,z:80.5,yaw:0,pitch:0});
  const start=[60,44,79];
  for(const [shape,set] of Object.entries(toolSets)){
    const material={axe:LOG,pick:ROCK,spade:SOIL,hoe:GRASS}[shape];
    for(const id of set.ids){
      const t=standardTools[id],n=t.range;
      inventory[id]=1;equip(id);
      for(let j=0;j<7;j++){
        const p=shape==='axe'?shiftCell(start,1,j):shape==='pick'?shiftCell(start,2,-j):shiftCell(start,0,j-3);
        setBlock(...p,material);
        if(shape==='hoe')setBlock(...shiftCell(p,1,1),AIR);
      }
      const h=aim(),plan=planTool(h),one=workCost(id,material,isHoe(id));
      assert.equal(plan.cells.length,n,materials[id][0]);
      assert.equal(plan.ms,n*one.ms);assert.equal(plan.wear,n*one.wear);
      const loot=isHoe(id)?HEMP:material,old=inventory[loot];
      const out=applyTool(h);
      assert.equal(out.changed.length,n);assert.equal(inventory[loot],old+n);
      assert.equal(toolLife(id),t.life-plan.wear);
      for(const cell of plan.cells)assert.equal(get(...cell),isHoe(id)?SOIL:AIR);
    }
  }
});
testGame('Tool series: wide hoe and shovel stop at panels, protected ground, gaps and a breaking head',()=>{
  Object.assign(player,{x:60.5,y:43,z:80.5,yaw:0,pitch:0});
  for(const id of [age.steelHoe,age.steelSpade]){
    const start=[60,44,78],barrier=gridSide(start,0,false);
    inventory[id]=1;equip(id);
    for(let x=58;x<=62;x++)setBlock(x,44,78,GRASS);
    assert.equal(planTool(aim()).cells.length,5);
    assert.equal(details.attach(barrier,panelKit('fence')),'');
    assert.deepEqual(planTool(aim()).cells.map(p=>p[0]),[60,61,62]);
    setBlock(61,44,78,AIR);
    assert.equal(planTool(aim()).cells.length,1);
    setBlock(61,44,78,GRASS);
    if(isHoe(id)){
      crops.set(index(61,44,78),{id:RICE});
      assert.equal(planTool(aim()).cells.length,1);crops.clear();
      setBlock(61,45,78,ROCK);assert.equal(planTool(aim()).cells.length,1);setBlock(61,45,78,AIR);
    }
    wearHeld(id,toolLife(id)-1);
    const out=applyTool(aim());
    assert(out.broken);assert.equal(out.changed.length,1);assert.equal(brokenTools.get(id),1);
    assert.equal(get(61,44,78),GRASS);assert.equal(get(59,44,78),GRASS);details.take(barrier);
  }
});
testGame('Tool repair: all heads require a matching part, broken ones also require a handle and survive saves',()=>{
  for(const [k,tool] of Object.entries(workTools)){
    const id=+k,part=tool.repair;
    inventory.fill(0);inventory[id]=1;equip(id);
    wearHeld(id,1);assert.equal(toolLife(id),tool.life-1);
    assert(!repairTool(id));assert.equal(toolLife(id),tool.life-1);
    inventory[part]=2;
    assert(repairTool(id));assert.equal(toolLife(id),tool.life);
    assert(!repairTool(id));assert.equal(inventory[id],1);assert.equal(inventory[part],1);
    assert(wearHeld(id,tool.life));assert.equal(heldTool(),0);
    assert(!repairTool(id,true));assert.equal(inventory[part],1);
    assert.equal(inventory[id],0);assert(!canBind(id));
  }
  assert(storeGame());restoreGame();
  assert.equal(brokenTools.size,Object.keys(workTools).length);
  for(const [id] of [...brokenTools]){
    const tool=workTools[id];
    inventory[STICK]=1;inventory[tool.repair]=1;
    assert(repairTool(id,true));assert.equal(toolLife(id),tool.life);
    assert.equal(inventory[STICK],0);assert.equal(inventory[tool.repair],0);
    assert.equal(inventory[id],1);assert(!repairTool(id,true));
  }
  assert(!brokenTools.size);assert(storeGame());restoreGame();assert(!brokenTools.size);
});
testGame('Tool repair: multiple copies, storage, free mode and old saves cannot grant duplicate repairs',()=>{
  const id=age.copperAxe,key=index(63,41,83),max=workTools[id].life;
  inventory[id]=3;inventory[CU]=4;inventory[STICK]=1;equip(id);setBlock(63,41,83,CHEST);
  wearHeld(id,14);transferStack(key,id,true,false);
  assert(!repairQuote(id));wearHeld(id,9);transferStack(key,id,false,true);
  assert.equal(repairQuote(id).count,2);
  free=true;assert(!repairTool(id));assert.equal(inventory[CU],4);free=false;
  assert(repairTool(id));assert.equal(toolLife(id),max-14);assert.equal(inventory[CU],3);
  assert(wearHeld(id,max));assert.equal(inventory[id],2);
  wearHeld(id,7);assert(storeGame());restoreGame();
  assert.equal(repairQuote(id).left,max-7);assert.equal(repairQuote(id,true).count,1);
  assert(repairTool(id,true));assert.equal(inventory[id],3);assert.equal(toolLife(id),max-7);
  assert(repairTool(id));assert.equal(toolLife(id),max);assert.equal(inventory[CU],1);
  assert(!repairTool(id,true));assert(!repairTool(id));assert.equal(inventory[CU],1);
  wearHeld(id,max);assert(storeGame());
  const old=JSON.parse(localStorage.getItem(worldKey()));delete old.brokenTools;
  localStorage.setItem(worldKey(),JSON.stringify(old));restoreGame();assert(!brokenTools.size);
  loadBroken([[id,-1],[id,1.5],[WOOD,1],null,[9999,1]]);assert(!brokenTools.size);
});
testGame('Gear sets: six ordered materials, distinct gameplay stats and increasing durability for each slot',()=>{
  assert.equal(new Set(Object.values(gearSets).flat()).size,24);
  for(const [kind,ids] of Object.entries(gearSets)){
    const stats=new Set();
    assert.equal(ids.length,6);
    ids.forEach((id,tier)=>{
      const d=equipment[id];
      assert.equal(weapon(id)?d.style:d.slot,kind);
      assert.equal(d.tier,tier);
      assert.equal(d.repair,[WOOD,ROCK,CU,BRONZE,FE,STEEL][tier]);
      assert(d.life>(equipment[ids[tier-1]]?.life||0));
      assert(recipes.some(r=>r[0]===id)&&workOrders.has(id));
      assert.equal(workTools[id],undefined);
      assert.equal(workCost(id,ROCK).wear,0);
      stats.add(JSON.stringify([d.damage,d.range,d.delay,d.resist,d.walk]));
      if(weapon(id))assert(gearDescription(d).includes(d.delay+'秒'));
    });
    assert.equal(stats.size,6);
  }
});
testGame('Gear repair: all 36 pieces survive destruction, pay once for each repair and reject missing parts',()=>{
  const ids=Object.keys(equipment).map(Number).filter(id=>['hand','shield','armor'].includes(equipment[id].slot));
  assert.equal(ids.length,36);
  for(const id of ids){
    const {slot,life,repair}=equipment[id];
    assert(collectible(repair)&&Number.isInteger(life));
    inventory.fill(0);inventory[id]=1;equip(id);
    assert.equal(toolLife(id),life);assert(!repairQuote(id));
    wearKit(id);assert.equal(toolLife(id),life-1);assert(!repairTool(id));
    inventory[repair]=2;
    assert(repairTool(id));assert(!repairTool(id));assert.equal(inventory[repair],1);
    assert.equal(toolLife(id),life);assert.equal(wearing(slot),id);
    assert(wearHeld(id,life));assert.equal(wearing(slot),0);
    assert.equal(inventory[id],0);assert(!canBind(id));
    assert(!repairTool(id,true));assert.equal(inventory[repair],1);
  }
  assert(storeGame());restoreGame();
  assert.equal(brokenTools.size,36);
  for(const id of ids){
    const {slot,life,repair}=equipment[id],extra=slot==='hand'?STICK:CORD;
    inventory[repair]=inventory[extra]=1;
    assert.deepEqual(repairQuote(id,true).parts,[repair,extra]);
    assert(repairTool(id,true));assert(!repairTool(id,true));
    assert.equal(inventory[id],1);assert.equal(toolLife(id),life);
    assert.equal(inventory[repair]+inventory[extra],0);assert.equal(wearing(slot),0);
  }
  assert(!brokenTools.size);
});
testGame('Gear condition: last point applies, simultaneous breaks keep the hand and replace only available spares',()=>{
  const shield=age.stoneShield,armor=age.copperArmor,hand=age.stoneSword;
  Object.assign(player,{x:64.5,y:45,z:88.5,yaw:0,pitch:-.55});
  for(const id of [hand,armor,shield]){
    inventory[id]=id===shield?2:1;equip(id);
    wearHeld(id,toolLife(id)-1);
  }
  assert(bindSlot(armor,8));
  const front={x:64.5,z:87},before=impactRatio(true);
  assert.equal(before,.60*.52);assert.equal(impactRatio(false),.52);
  assert(!kitDirty);assert.equal(toolLife(armor),1);
  assert.equal(absorbImpact(front),before);
  assert(kitDirty);assert.deepEqual(kitBreaks,[shield,armor]);
  assert.equal(wearing('armor'),0);assert.equal(belt[8],AIR);
  assert.equal(wearing('shield'),shield);assert.equal(toolLife(shield),equipment[shield].life);
  assert.equal(impactRatio(true),.6);assert.equal(heldTool(),hand);
  positionFood(herd[0],[63,45,86]);useNewTool(hand);
  assert.equal(herd[0].hp,1);assert.equal(heldTool(),0);assert.equal(belt[chosen],AIR);
  assert.equal(brokenTools.get(hand),1);
  assert(storeGame());restoreGame();assert(!kitDirty&&!kitBreaks.length);
  assert.equal(brokenTools.size,3);assert.equal(wearing('shield'),shield);
});
testGame('Gear condition: storage, transfers, creative mode, loading older stock and switching slots',()=>{
  const id=age.ironArmor,key=index(63,41,83),max=equipment[id].life;
  setBlock(63,41,83,CHEST);
  inventory[id]=2;equip(id);wearHeld(id,13);transferStack(key,id,true,false);
  assert.equal(wearing('armor'),id);assert.equal(toolLife(id),max);
  wearHeld(id,6);takeOff('armor');wearKit(id);assert.equal(toolLife(id),max-6);
  free=true;equip(id);absorbImpact(player);assert.equal(toolLife(id),max-6);
  assert(!repairQuote(id));free=false;
  assert(storeGame());restoreGame();
  assert.equal(toolLife(id,chests.get(key)),max-13);
  transferStack(key,id,false,true);assert.equal(repairQuote(id).count,2);
  inventory[FE]=1;assert(repairTool(id));assert.equal(toolLife(id),max-13);
  assert.equal(inventory[id],2);equip(id);
  assert(storeGame());
  const old=JSON.parse(localStorage.getItem(worldKey()));
  delete old.wear;delete old.brokenTools;old.inventory.length=age.stoneSword;
  localStorage.setItem(worldKey(),JSON.stringify(old));restoreGame();
  assert.equal(wearing('armor'),id);assert.equal(toolLife(id),max);assert(!repairQuote(id));
  assert.equal(inventory[age.stoneSword],0);
});

testGame('Clothing: seven materials span three slots, 34 distinct pieces have working stats, recipes and repairs',()=>{
  assert.equal(apparelSets.length,7);
  const regular=apparelSets.flatMap(([,part,ids,limits])=>{
    assert.deepEqual(ids.map(id=>equipment[id].slot),fashionSlots);
    assert.deepEqual(ids.map(id=>equipment[id].life),limits);
    assert(ids.every(id=>equipment[id].repair===part));
    return ids;
  });
  assert.equal(new Set(regular).size,21);
  for(const slot of fashionSlots){
    const items=regular.map(id=>equipment[id]).filter(d=>d.slot===slot);
    assert.equal(new Set(items.map(d=>d.life)).size,7);
    assert.equal(new Set(items.map(d=>[d.walk,d.swim,d.jump,d.resist].join())).size,7);
  }
  const ids=itemIds.filter(i=>fashionSlots.includes(equipment[i]?.slot));
  assert.equal(ids.length,34);
  for(const id of ids){
    const {slot,life,repair,fabric}=equipment[id];
    assert(fabric&&Number.isInteger(life)&&life>0);
    assert(workOrders.get(id).materials.some(([i])=>i===repair));
    inventory.fill(0);inventory[id]=1;equip(id);
    assert.equal(toolLife(id),life);assert(!repairQuote(id));
    wearTravel(apparelStride[slot],false,false);
    const worn=repairQuote(id);
    assert.equal(worn.left,life-(id===age.flippers?2:1));
    assert(!repairTool(id));inventory[repair]=2;
    assert(repairTool(id));assert(!repairTool(id));assert.equal(inventory[repair],1);
    assert.equal(wearing(slot),id);assert.equal(toolLife(id),life);
    wearHeld(id,life-1);wearTravel(apparelStride[slot],false,false);
    assert.equal(wearing(slot),0);assert.equal(inventory[id],0);
    assert(!repairTool(id,true));assert.equal(inventory[repair],1);
  }
  assert(storeGame());restoreGame();assert.equal(brokenTools.size,ids.length);
  for(const id of ids){
    const {slot,life,repair}=equipment[id];
    inventory[repair]=inventory[CORD]=1;
    assert(repairTool(id,true));assert(!repairTool(id,true));
    assert.equal(inventory[repair]+inventory[CORD],0);
    assert.equal(inventory[id],1);assert.equal(toolLife(id),life);
    assert.equal(wearing(slot),0);
  }
  assert(!brokenTools.size);
});

testGame('Clothing: ground displacement excludes blocked input, idle, flight, knockback and creative movement',()=>{
  const ids=[age.linenTunic,age.linenPants,age.linenShoes];
  for(const id of ids)inventory[id]=1;
  assert(wearLook(ids));assert.equal(kitMultiplier('walk'),1.27);
  for(let z=29;z<=100;z++)put(60,45,z,SOIL);
  Object.assign(player,{x:60.5,y:46,z:100.5,grounded:true,fly:false,yaw:0,vy:0});
  const dt=.05/(4.75*1.27);
  for(let i=0;i<959;i++)move(dt,1,0,0,false);
  const lost=()=>ids.map(id=>equipment[id].life-toolLife(id));
  assert.deepEqual(lost(),[0,1,2]);
  move(dt,1,0,0,false);assert.deepEqual(lost(),[1,1,3]);
  assert(Math.abs(player.z-52.5)<1e-8);
  const before=ids.map(i=>itemCondition(i));
  assert(Math.abs(before[1]-(equipment[ids[1]].life-1.5))<1e-8);
  put(60,46,51,ROCK);put(60,47,51,ROCK);player.z=52.31;
  for(let i=0;i<30;i++)move(dt,1,0,0,false);
  assert.equal(player.z,52.31);
  knockZ=1;move(.05,0,0,0,false);assert(player.z>52.31);knockZ=0;
  free=true;player.fly=true;move(.04,0,1,1,false);
  player.fly=false;player.grounded=true;assert(wearLook(ids));move(.02,-1,0,0,false);
  free=false;
  assert.deepEqual(ids.map(i=>itemCondition(i)),before);
});

testGame('Clothing: water wear uses actual swims and dives, water gear gets double mileage and fins wear faster on land',()=>{
  const ids=[age.diveShirt,age.divePants,age.flippers];
  for(const id of ids)inventory[id]=1;
  assert(wearLook(ids));assert.equal(kitMultiplier('swim'),1.91);
  for(let z=42;z<=90;z++)for(let y=42;y<=47;y++)put(60,y,z,WATER);
  Object.assign(player,{x:60.5,y:46,z:88.5,yaw:0,vy:0,grounded:false,fly:false});
  for(let n=0;n<310;n++)move(.1/(3*1.91),1,0,0,false);
  assert.equal(toolLife(age.flippers),112);assert(!kitDirty);
  move(1/6,0,0,-1,false);
  assert.equal(player.y,45);assert.equal(toolLife(age.flippers),111);assert(kitDirty);
  assert(Math.abs(itemCondition(age.divePants)-135.5)<1e-7);
  player.y=47.4;
  move(.04,0,0,0,false);assert.equal(toolLife(age.flippers),111);
  assert.equal(itemCondition(age.flippers),111);
  wearTravel(8,false,false);assert.equal(toolLife(age.flippers),110);
});

testGame('Clothing: only boosted jumps and active resistance pay. A broken piece retains its final effect and loads a spare',()=>{
  const ids=[age.silkRobe,age.silkPants,age.silkShoes];
  for(const id of ids){inventory[id]=id===age.silkShoes?2:1;equip(id);wearHeld(id,toolLife(id)-1);}
  const home={x:60.5,y:46,z:84.5,yaw:0,vy:0,grounded:true,fly:false};
  Object.assign(player,home);put(60,45,84,SOIL);put(60,48,84,ROCK);
  move(.04,0,0,1,false);assert(!kitDirty);assert.deepEqual(fashionSlots.map(wearing),ids);
  put(60,48,84,AIR);Object.assign(player,home);move(.02,0,0,1,false);
  assert.equal(player.vy,8.4*1.35);assert.deepEqual(kitBreaks,ids);
  assert.deepEqual(fashionSlots.map(wearing),[0,0,age.silkShoes]);
  assert.equal(kitMultiplier('jump'),1.16);assert.equal(toolLife(age.silkShoes),72);
  move(.02,0,0,1,false);assert.equal(toolLife(age.silkShoes),72);
  const look=[age.leatherJacket,age.woolPants,age.linenShoes];
  for(const id of look){inventory[id]=1;equip(id);wearHeld(id,toolLife(id)-1);}
  const ratio=impactRatio(true);assert.equal(ratio,.75*.84);assert.equal(impactRatio(false),ratio);
  assert.equal(absorbImpact(player),ratio);assert.equal(impactRatio(true),1);
  assert.deepEqual(fashionSlots.map(wearing),[0,0,age.linenShoes]);assert.equal(toolLife(age.linenShoes),1);
});

testGame('Clothing: fractions persist by copy through mirror, chest and save. Repair skips a full-looking first copy',()=>{
  const id=age.boots,key=index(63,41,83),max=equipment[id].life;
  setBlock(63,41,83,CHEST);inventory[id]=2;inventory[LEATHER]=1;
  assert(wearLook([0,0,id]));wearTravel(20,false,false);
  transferStack(key,id,true,false);assert.equal(itemCondition(id,chests.get(key)),max-1.25);
  wearTravel(12,false,false);assert(!repairQuote(id));
  assert(wearLook([0,0,0]));wearTravel(50,false,false);
  assert(wearLook([0,0,id]));assert(storeGame());restoreGame();
  assert.equal(itemCondition(id),max-.75);assert.equal(itemCondition(id,chests.get(key)),max-1.25);
  transferStack(key,id,false,true);
  const quote=repairQuote(id);assert.equal(quote.left,max-1);assert.equal(quote.count,1);assert.equal(quote.offset,1);
  assert(repairTool(id));assert(!repairTool(id));assert.equal(inventory[LEATHER],0);
  assert.equal(itemCondition(id),max-.75);wearTravel(4,false,false);
  assert.equal(itemCondition(id),max-1);
  assert(storeGame());
  const old=JSON.parse(localStorage.getItem(worldKey()));delete old.wear;old.inventory.length=age.leatherJacket;
  localStorage.setItem(worldKey(),JSON.stringify(old));restoreGame();
  assert.equal(wearing('feet'),id);assert.equal(toolLife(id),max);assert.equal(inventory[age.leatherJacket],0);
});

testGame('Catch tools: 18 recipes, matching repairs, spare copies, creative mode and old inventory IDs',()=>{
  assert.equal(Object.keys(catchTools).length,18);
  assert.equal(catchSets.rod.ids[1],ROD);assert.equal(catchSets.fishNet.ids[1],NET);
  assert.equal(catchSets.bugNet.ids[0],nature.net);
  assert.deepEqual(catchFibres.map(f=>f[1]),[CORD,HEMP_YARN,COTTON_YARN,SILK,WEB,SYNTH_LINE]);
  assert(workOrders.get(SYNTH_LINE).materials.some(([m])=>m===RESIN));
  for(const [shape,set] of Object.entries(catchSets)){
    assert.equal(new Set(set.ids.map(id=>catchTools[id].life)).size,6);
    for(const [i,id] of set.ids.entries()){
      const {life,repair}=catchTools[id];
      assert(isTool(id)&&durableItems[id]&&!workTools[id]);assert.equal(catchTools[id].shape,shape);
      assert.equal(repair,catchFibres[i][1]);
      assert(workOrders.get(id).materials.some(([m])=>m===repair));
      inventory.fill(0);inventory[id]=2;equip(id);
      assert.equal(toolLife(id),life);assert(!repairQuote(id));
      free=true;useReport(id,'');assert.equal(toolLife(id),life);free=false;
      useReport(id,'');assert.equal(toolLife(id),life-1);assert(!repairTool(id));
      inventory[repair]=2;
      assert(repairTool(id));assert(!repairTool(id));assert.equal(toolLife(id),life);
      assert.equal(inventory[repair],1);
      wearHeld(id,life-1);assert.match(useReport(id,''),/予備/);
      assert.equal(heldTool(),id);assert.equal(toolLife(id),life);assert.equal(inventory[id],1);
      assert(!repairTool(id,true));assert.equal(inventory[repair],1);
      wearHeld(id,life);assert(!heldTool());assert.equal(brokenTools.get(id),2);
    }
  }
  assert(storeGame());restoreGame();assert.equal(brokenTools.size,18);
  for(const id of [...brokenTools.keys()]){
    const d=catchTools[id];inventory[d.repair]=inventory[STICK]=2;
    assert.deepEqual(repairQuote(id,true).parts,[d.repair,STICK]);
    assert(repairTool(id,true));assert(repairTool(id,true));assert(!repairTool(id,true));
    assert.equal(inventory[d.repair]+inventory[STICK],0);assert.equal(inventory[id],2);
    assert.equal(toolLife(id),d.life);
  }
  assert(storeGame());
  const old=JSON.parse(localStorage.getItem(worldKey()));old.inventory.length=SYNTH_LINE;delete old.wear;
  localStorage.setItem(worldKey(),JSON.stringify(old));restoreGame();
  for(const id of [ROD,NET,nature.net])assert.equal(toolLife(id),catchTools[id].life);
  assert(!inventory[age.synthRod]);
});

testGame('Catch tools: cast range, bite window, rod substitution, water stock and last-point award',()=>{
  Object.assign(player,{x:64.5,y:45,z:88.5,pitch:-.05,yaw:0});
  setBlock(64,45,76,WATER);
  for(const id of catchSets.rod.ids)inventory[id]=1;
  equip(age.grassRod);useRod();assert(!bobber);assert(!repairQuote(age.grassRod));
  equip(ROD);useRod();assert(bobber);tickRod(bobber.wait+.1);assert(rodReady());
  equip(age.synthRod);tickRod(.01);assert(!bobber);assert.equal(inventory[FISH],0);
  assert(!repairQuote(ROD)&&!repairQuote(age.synthRod));
  player.pitch=-.5;setBlock(64,45,86,WATER);
  for(const id of catchSets.rod.ids){
    const d=catchTools[id],start=inventory[FISH];
    fishDelay=0;equip(id);useRod();assert.equal(bobber.id,id);
    assert(bobber.wait>=d.min&&bobber.wait<=d.max);
    tickRod(bobber.wait-.01);useRod();assert(!bobber);assert.equal(toolLife(id),d.life);
    useRod();tickRod(bobber.wait+d.window+.01);assert(!rodReady());assert(!repairQuote(id));
    tickRod(bobber.wait+d.window-.01);assert(rodReady());useRod();
    assert.equal(inventory[FISH],start+d.limit);assert.equal(toolLife(id),d.life-1);
    assert(!bobber);useRod();assert(!bobber);assert.equal(toolLife(id),d.life-1);
  }
  Object.assign(player,{x:8.5,y:0,z:8.5,pitch:-1.56});
  const w=wetColumn(8,-1,8),item=catchIds[waterLife(w).fish];
  fishDelay=0;equip(age.synthRod);useRod();assert(bobber);changeShoal(w,8);
  tickRod(bobber.wait+.1);useRod();assert(!inventory[item]);assert.equal(toolLife(age.synthRod),223);
  waterStocks.clear();changeShoal(w,7);wearHeld(age.synthRod,222);
  useRod();tickRod(bobber.wait+.05);assert.match(useRod(),/破損/);
  assert.equal(inventory[item],1);assert.equal(waterCount(w),0);
  assert.equal(brokenTools.get(age.synthRod),1);assert(!heldTool());
});

testGame('Catch tools: net range and yield, failed casts, real shoal depletion and recovery delay',()=>{
  Object.assign(player,{x:64.5,y:45,z:88.5,pitch:-.14,yaw:0});
  setBlock(64,45,84,WATER);
  inventory[age.grassFishNet]=1;equip(age.grassFishNet);useNewTool(heldTool());
  assert(!inventory[FISH]);assert(!repairQuote(heldTool()));
  inventory[age.synthFishNet]=1;equip(age.synthFishNet);useNewTool(heldTool());
  assert.equal(inventory[FISH],6);assert.equal(fishDelay,2);
  Object.assign(player,{x:8.5,y:0,z:8.5,pitch:-1.56});
  const w=wetColumn(8,-1,8),item=catchIds[waterLife(w).fish];
  for(const id of catchSets.fishNet.ids){
    const d=catchTools[id],start=inventory[item];inventory[id]=1;equip(id);
    const before=toolLife(id);
    const recovery=d.recovery/useRate(id);
    fishDelay=0;waterStocks.clear();useNewTool(id);
    assert.equal(inventory[item],start+d.limit);assert.equal(waterCount(w),8-d.limit);
    assert.equal(fishDelay,recovery);useNewTool(id);
    assert.equal(toolLife(id),before-1);assert.equal(inventory[item],start+d.limit);
    fishDelay=0;changeShoal(w,8);useNewTool(id);assert.equal(toolLife(id),before-1);
  }
  assert(storeGame());restoreGame();assert.equal(toolLife(age.synthFishNet),206);
});

testGame('Catch tools: insect range and radius vary, obstructions and failed captures never debit',()=>{
  restoreGame({seed:173,version:14,span:32,density:100});
  Object.assign(player,{x:64.5,y:45,z:88.5,pitch:0,yaw:0});
  const [x,y,z]=eyePos(),bug={key:'sample',id:nature.bugs[0],x,y,z:z-2,bug:true};
  field.patches=[bug];
  for(const id of catchSets.bugNet.ids){
    const d=catchTools[id];inventory[id]=1;equip(id);field.rest.clear();
    bug.x=x;bug.z=z-d.range-.01;assert(!specimenTarget(null,true));
    bug.z=z-d.range+.01;assert.equal(specimenTarget(null,true),bug);
    bug.z=z-2;bug.x=x+d.radius+.01;useNewTool(id);assert(!repairQuote(id));
    bug.x=x+d.radius-.01;assert.equal(specimenTarget(null,true),bug);
    assert(!specimenTarget({distance:1},true));collectSample(bug);assert(!field.rest.size);
    const before=inventory[bug.id];useNewTool(id);useNewTool(id);
    assert.equal(inventory[bug.id],before+1);assert.equal(toolLife(id),d.life-1);
  }
});

testGame('Catch tools: ship prefers held net, obeys cargo limits and can use a backpack net without rebinding',()=>{
  Object.assign(player,{x:8.5,y:1,z:10.5,yaw:0,fly:false,grounded:true});
  const w=wetColumn(8,-1,8),item=catchIds[waterLife(w).fish],box=index(7,1,8);
  inventory[WOOD]=6;assert.equal(layBoat(boatPlans[0],w),'');player.z=8.5;
  setBlock(7,1,8,CHEST);inventory[age.synthFishNet]=1;inventory[NET]=1;
  equip(NET);assert.equal(boatNet(),NET);assert.match(boatCatch(surveyBoat()),/×3/);
  assert.equal(toolLife(NET),47);assert.equal(toolLife(age.synthFishNet),208);
  assert(setStockRule(box,item,0,3));assert.match(boatCatch(surveyBoat()),/上限/);
  assert.equal(toolLife(NET),47);assert.equal(waterCount(w),5);
  equip(age.synthFishNet);wearHeld(age.synthFishNet,207);
  inventory[ROD]=1;equip(ROD);assert.equal(boatNet(),age.synthFishNet);
  assert(setStockRule(box,item,0,7));assert.match(boatCatch(surveyBoat()),/×4.*破損/);
  assert.equal(heldTool(),ROD);assert.equal(boatNet(),NET);assert.equal(waterCount(w),1);
  assert.equal(chests.get(box)[item],7);assert.equal(brokenTools.get(age.synthFishNet),1);
});

testGame('Ranged items: 18 recipes, material costs, copies, spares and damaged or broken repairs',()=>{
  assert.equal(Object.keys(rangedItems).length,18);
  for(const [shape,set] of Object.entries(rangedSets)){
    assert.equal(new Set(set.ids).size,6);
    assert.equal(new Set(set.life).size,6);
    for(const [i,id] of set.ids.entries()){
      const {base,repair,life}=rangedItems[id];
      assert.equal(base,set.bases[Math.floor(i/3)]);
      assert.equal(isTool(id),shape!=='cannon');assert.equal(solid(id),shape==='cannon');
      assert(!workTools[id]);assert.equal(durableItems[id].life,life);
      if(base!==id)assert.deepEqual(workOrders.get(id).materials,[[base,1],[repair,2]]);
      inventory.fill(0);inventory[id]=2;equip(id);
      assert.equal(toolLife(id),life);assert(!repairTool(id));
      wearStock(id,1);assert(!repairTool(id));inventory[repair]=2;
      assert(repairTool(id));assert(!repairTool(id));assert.equal(toolLife(id),life);
      assert.equal(inventory[repair],1);
      assert(wearStock(id,life));assert.equal(inventory[id],1);assert.equal(toolLife(id),life);
      assert.equal(belt[chosen],id);assert(!repairTool(id,true));assert.equal(inventory[repair],1);
      const extra=shape==='bow'?STICK:ORE;
      inventory[extra]=1;assert(repairTool(id,true));assert(!repairTool(id,true));
      assert.equal(inventory[id],2);assert.equal(inventory[repair]+inventory[extra],0);
    }
  }
});

testGame('Ranged items: accepted bow actions debit one point, keep their delay and honour the last use',()=>{
  for(const id of rangedSets.bow.ids){
    inventory.fill(0);inventory[id]=1;shotDelay=0;equip(AIR);armArrow(WOOD_ARROW);
    assert.equal(heldTool(),id);assert.match(launch(),/矢がありません/);assert(!repairQuote(id));
    inventory[WOOD_ARROW]=3;const {life}=rangedItems[id],delay=rangedItems[id].delay/useRate(id);
    launch();assert.equal(shotDelay,delay);assert.equal(launch(),'');assert.equal(inventory[WOOD_ARROW],2);
    assert.equal(toolLife(id),life-1);assert(storeGame());restoreGame();
    assert.equal(shotDelay,delay);assert.equal(toolLife(id),life-1);assert(!launch());
    shotDelay=0;free=true;launch();free=false;assert.equal(toolLife(id),life-1);assert.equal(inventory[WOOD_ARROW],2);
    shotDelay=0;wearHeld(id,life-2);const n=flights.length;
    assert.match(launch(),/破損/);assert.equal(flights.length,n+1);assert(!heldTool());
    assert.equal(inventory[WOOD_ARROW],1);assert.equal(brokenTools.get(id),1);
  }
});

testGame('Ranged items: each gun preserves its timer, debits only accepted actions and switches to a spare',()=>{
  for(const id of rangedSets.gun.ids){
    const spec=gunSpecs[id],{life}=rangedItems[id];let delay;
    inventory.fill(0);inventory[id]=2;equip(id);
    assert.match(fireGun(id),/弾切れ/);assert(!repairQuote(id));
    inventory[SPARK_SHOT]=spec.count+2;
    for(let i=0;i<spec.count;i++){
      if(i)tickShots(.25);
      delay=rangedItems[id].delay/useRate(id);
      assert(fireGun(id));assert(!fireGun(id));assert.equal(toolLife(id),life-1-i);
    }
    assert.equal(inventory[SPARK_SHOT],2);assert.equal(locks.get(id).delay,delay);
    assert(storeGame());restoreGame();assert.equal(locks.get(id).delay,delay);
    assert.equal(toolLife(id),life-spec.count);assert(!fireGun(id));
    tickShots(delay);free=true;assert(fireGun(id));free=false;assert.equal(inventory[SPARK_SHOT],2);
    assert.equal(toolLife(id),life-spec.count);
    tickShots(rangedItems[id].delay);wearHeld(id,life-spec.count-1);
    assert.match(fireGun(id),/予備/);assert.equal(heldTool(),id);
    assert.equal(inventory[id],1);assert.equal(toolLife(id),life);assert.equal(inventory[SPARK_SHOT],1);
  }
});

testGame('Ranged items: each mounted copy retains wear across moves, save, pickup and reinstallation',()=>{
  const p=[64,45,84],q=[65,45,84],key=index(...p),dest=index(...q);
  for(const id of rangedSets.cannon.ids){
    const {life,delay,repair}=rangedItems[id];
    inventory.fill(0);inventory[id]=2;wearStock(id,3);
    assert.equal(installBlock(p,id),'');const d=devices.get(key);
    assert.equal(pieceLife(d),life-3);assert.equal(toolLife(id),life);
    assert(installBlock(p,id));assert.equal(inventory[id],1);
    assert(!firePiece(d));assert.equal(pieceLife(d),life-3);
    inventory[CANNON_BALL]=3;assert(firePiece(d));assert(!firePiece(d));
    assert.equal(pieceLife(d),life-4);assert.equal(train(d).wait,delay);
    assert.equal(inventory[CANNON_BALL],2);assert(!repairPiece(d));
    assert.equal(shiftHull(p,p,0,1),'');assert.equal(devices.get(dest),d);
    assert(storeGame());restoreGame();const moved=devices.get(dest);
    assert.equal(pieceLife(moved),life-4);assert.equal(train(moved).wait,delay);
    inventory[repair]=1;assert(!repairPiece(d));assert.equal(inventory[repair],1);
    assert(dig({x:q[0],y:q[1],z:q[2]}));assert.equal(inventory[id],2);
    assert.equal(toolLife(id),life-4);assert.equal(installBlock(p,id),'');
    const again=devices.get(key);assert.equal(pieceLife(again),life-4);
    assert(repairPiece(again));assert.equal(pieceLife(again),life);
    assert.equal(inventory[repair],0);assert(!repairPiece(again));
    assert(dig({x:p[0],y:p[1],z:p[2]}));
  }
});

testGame('Ranged items: a broken placed copy remains in the world, charges once and can be retrieved broken',()=>{
  const pos=[64,45,84],key=index(...pos),id=age.lunarCannon,life=rangedItems[id].life;
  setBlock(...pos,id);inventory[CANNON_BALL]=2;
  const d=devices.get(key);d.condition=1;assert(firePiece(d));
  assert.equal(pieceLife(d),0);assert.equal(flights.length,1);
  assert(storeGame());restoreGame();const item=devices.get(key);train(item).wait=0;
  assert.equal(pieceLife(item),0);assert(!firePiece(item));assert.equal(inventory[CANNON_BALL],1);
  assert.equal(brokenTools.size,0);assert.equal(inventory[id],0);
  inventory[REGOLITH]=2;assert(!repairPiece(item));assert.equal(inventory[REGOLITH],2);
  inventory[ORE]=2;free=true;assert(!repairPiece(item));assert(firePiece(item));free=false;
  assert.equal(pieceLife(item),0);assert.equal(inventory[CANNON_BALL],1);
  assert(repairPiece(item));assert(!repairPiece(item));assert.equal(pieceLife(item),life);
  assert.equal(inventory[ORE]+inventory[REGOLITH],2);
  item.condition=0;assert(dig({x:64,y:45,z:84}));assert(!repairPiece(item));
  assert(!inventory[id]);assert.equal(brokenTools.get(id),1);assert(storeGame());restoreGame();
  assert(repairTool(id,true));assert.equal(inventory[id],1);assert.equal(toolLife(id),life);
  assert.equal(inventory[ORE]+inventory[REGOLITH],0);
});

testGame('Ranged items: legacy saves retain numeric IDs and default to full durability',()=>{
  const pos=[64,45,84],key=index(...pos);setBlock(...pos,FIELD_GUN);
  for(const set of Object.values(rangedSets))for(const id of set.bases)inventory[id]=1;
  assert(storeGame());const old=JSON.parse(localStorage.getItem(worldKey()));
  old.inventory.length=age.glowBow;delete old.wear;delete old.frontier.shotDelay;
  old.frontier.pieces[0].length=3;delete old.frontier.shots.locks[age.glowGun];
  localStorage.setItem(worldKey(),JSON.stringify(old));restoreGame();
  for(const set of Object.values(rangedSets))for(const id of set.bases)assert.equal(toolLife(id),rangedItems[id].life);
  assert.equal(pieceLife(devices.get(key)),rangedItems[FIELD_GUN].life);
  assert.equal(shotDelay,0);assert.equal(locks.get(age.glowGun).delay,0);
  assert(!inventory[age.glowBow]);
});

testGame('Ranged items: box transfers and material upgrades preserve untouched copies',()=>{
  const box=index(60,45,80);setBlock(60,45,80,CHEST);
  for(const id of [BOW,MATCH_GUN,FIELD_GUN]){
    inventory[id]=2;wearStock(id,9);
    assert.equal(transferStack(box,id,true,false),1);
    assert.equal(toolLife(id),rangedItems[id].life);
    wearStock(id,3);
    assert(storeGame());restoreGame();
    assert.equal(transferStack(box,id,false,false),1);
    inventory[GLOWSTONE]=2;
    const next=rangedSets[rangedItems[id].shape].ids[1];
    assert(make(recipes.find(r=>r[0]===next)));
    assert.equal(toolLife(id),rangedItems[id].life-9);
    assert.equal(toolLife(next),rangedItems[next].life);
    assert.equal(inventory[GLOWSTONE],0);
  }
});

testGame('Field ammo: 24 utility items, three lists, shared crafting, storage and persisted selections',()=>{
  assert.deepEqual([ammoIds.length,gunAmmoIds.length,shellAmmoIds.length],[22,10,10]);
  assert.equal(new Set([...ammoIds,...gunAmmoIds,...shellAmmoIds]).size,42);
  assert.equal(Object.keys(fieldAmmo).length,24);
  const box=index(60,55,88);
  setBlock(60,55,88,CHEST);
  for(const row of spellRows){
    const [name,,material]=row;
    for(const [n,suffix] of ['Arrow','Shot','Shell'].entries()){
      const id=age[name+suffix],d=fieldAmmo[id],recipe=recipes.find(r=>r[0]===id);
      assert.equal(d.material,material);assert.equal(d.value,row[4][n]);
      assert([ammoIds,gunAmmoIds,shellAmmoIds][n].includes(id));
      assert(!canBind(id)&&!solid(id)&&!isTool(id));
      assert.deepEqual(workOrders.get(id).materials,recipe[2]);assert(itemHelp[id]);
      inventory.fill(0);
      for(const [t,k] of recipe[2])inventory[t]=k;
      assert(make(recipe));assert.equal(inventory[id],recipe[1]);
      assert.equal(transferStack(box,id,true,true),recipe[1]);
    }
  }
  const pos=[61,55,88];setBlock(...pos,FIELD_GUN);
  const other=[62,55,88];setBlock(...other,MORTAR);
  train(devices.get(index(...pos))).round=age.echoShell;
  train(devices.get(index(...other))).round=age.rainShell;
  assert(storeGame());restoreGame();
  assert.equal(selectedArrow,age.webArrow);assert.equal(chosenRound,age.webShot);
  assert.equal(train(devices.get(index(...pos))).round,age.echoShell);
  assert.equal(train(devices.get(index(...other))).round,age.rainShell);
  assert.equal(selectRound(),0);
  for(const id of gunAmmoIds.slice(2))assert.equal(transferStack(box,id,false,true),4);
  for(const id of gunAmmoIds.slice(2))assert.equal(selectRound(true),id);
  inventory[chosenRound]=0;assert.equal(selectRound(),gunAmmoIds[2]);
  free=true;assert.deepEqual(availableAmmo(),ammoIds);
  assert.deepEqual(new Set(gunAmmoIds.map(()=>selectRound(true))),new Set(gunAmmoIds));
});

testGame('Field ammo: refund at the scoring block, no effects on actors, panels or in previews',()=>{
  const actor={tofu:true,fuse:0,chill:0},h={x:64,y:46,z:82,id:TARGET,adj:[64,46,83]};
  for(const key of Object.keys(fieldAmmo)){
    const id=+key,a={id,p:[64.5,46.5,83],paid:true};
    const impact=isArrow(id)?hitArrow:gunRound(id)?impactGun:impactShell;
    assert.match(impact(a,h),/返却/);assert.equal(inventory[id],1);
    impact({...a,paid:false},h);impact(a,{actor});impact(a,{panel:'wall'});
    assert.equal(inventory[id],1);assert.equal(actor.fuse,0);assert(!fieldRings.length);
  }
  const pos=[64,45,86];setBlock(...pos,FIELD_GUN);setBlock(64,46,78,ROCK);
  const d=devices.get(index(...pos));
  train(d).round=age.fireflyShell;inventory[age.fireflyShell]=1;
  assert(previewShell(d).h);assert(!fireflyMarks.length);assert.equal(pieceLife(d),96);
  assert(firePiece(d));assert(!firePiece(d));tickFrontier(.6);
  assert.equal(fireflyMarks.length,1);assert.equal(inventory[age.fireflyShell],0);assert.equal(pieceLife(d),95);
});

testGame('Field ammo: flowering, moisture and monthly growth persist, silk harvest pays exactly once',()=>{
  const plot=(x,id,stage)=>{
    const h={x,y:45,z:80,id:SOIL,adj:[x,46,80]};
    setBlock(x,45,80,SOIL);inventory[id]++;sow(h,id);
    cropUnderAim(h).age=plant[id].seconds*stage;return h;
  };
  const a=plot(60,SOY,.65),b=plot(63,COTTON,.4),c=plot(64,SOY,.05),other=plot(61,WHEAT,.4);
  const cast=id=>fieldImpact({id,p:[60.5,46,80.5]},a);
  cast(age.pollenArrow);assert(cropUnderAim(a).pollinated);assert(!cropUnderAim(b).pollinated);
  cast(age.pollenShot);cast(age.pollenShell);
  assert(cropUnderAim(b).pollinated);assert(!cropUnderAim(c).pollinated);assert(!cropUnderAim(other).pollinated);
  cast(age.rainArrow);assert.equal(cropUnderAim(a).moisture,35);assert(!cropUnderAim(c).moisture);
  cast(age.rainShell);assert.equal(cropUnderAim(c).moisture,35);
  cast(age.moonShell);assert.equal(cropUnderAim(a).age,plant[SOY].seconds);
  assert(storeGame());restoreGame();assert(cropUnderAim(a).pollinated);assert.equal(cropUnderAim(c).moisture,35);
  free=true;cast(age.silkArrow);free=false;assert(cropUnderAim(a));assert(!inventory[SOY]);
  cast(age.silkArrow);cast(age.silkArrow);assert.equal(inventory[SOY],4);assert(!cropUnderAim(a));
  assert(cropUnderAim(b));cropUnderAim(b).age=plant[COTTON].seconds;
  cast(age.silkShot);assert(cropUnderAim(b));
  cast(age.silkShell);assert(!cropUnderAim(b));assert.equal(inventory[COTTON],4);
});

testGame('Field ammo: walls block field effects, rain clears nearby spread and growth respects stump space',()=>{
  const h={x:60,y:45,z:80,id:SOIL,adj:[60,46,80]},p=[60.5,46,80.5];
  setBlock(60,45,80,SOIL);setBlock(62,45,80,SOIL);
  const c={x:62,y:45,z:80,age:1,id:SOY,paid:true};crops.set(heatKey(c),c);
  setBlock(61,46,80,ROCK);fieldImpact({id:age.moonShell,p},h);assert.equal(c.age,1);
  setBlock(61,46,80,AIR);fieldImpact({id:age.moonArrow,p},h);assert.equal(c.age,11);
  const fire={x:59,y:45,z:80,id:WOOD};setBlock(59,45,80,WOOD);
  burning.set(heatKey(fire),fire);fieldImpact({id:age.rainShot,p},h);assert(!isBurning(fire));
  const key=index(60,45,79),s={key,height:3,cut:2,age:45};
  put(60,44,79,GRASS);put(60,45,79,LOG);put(60,48,79,LEAF);
  setBlock(60,46,79,AIR);setBlock(60,47,79,AIR);stumps.set(key,s);
  fieldImpact({id:age.moonShot,p},h);assert.equal(s.age,regrowSeconds);
  setBlock(60,47,79,WOOD);growStumps(.1);assert.equal(get(60,47,79),WOOD);assert(stumps.has(key));
  setBlock(60,47,79,AIR);growStumps(.1);assert.equal(get(60,47,79),LOG);assert(!stumps.has(key));
});

testGame('Field ammo: kelp meets the real water surface, restores only a natural shoal and caps at eight',()=>{
  const w=wetColumn(8,-1,8);changeShoal(w,7);
  for(const [id,n] of [[age.kelpArrow,2],[age.kelpShot,4],[age.kelpShell,8]]){
    const a={id,p:[8.5,.2,8.5],v:[0,-2,0],life:2,paid:true};
    if(gunRound(id))a.gun=MATCH_GUN;
    if(shellRound(id))a.cannon=FIELD_GUN;
    const result=advanceArrow(a,.2);
    assert(result.done);assert.match(result.message,/魚群/);assert.equal(waterCount(w),n);
    assert.equal(inventory[id],0);
  }
  assert(!waterStocks.has(w.key));
  const id=age.kelpShell,p=[60.5,46,80.5];setBlock(60,45,80,WATER);
  assert.match(fieldImpact({id,p},{x:60,y:45,z:80,id:WATER}),/自然/);assert(!waterStocks.size);
  const a={id:WOOD_ARROW,p:[8.5,.2,8.5],v:[0,-2,0],life:2};
  assert(!stepProjectile(a,.2));assert(a.p[1]<0);
});

testGame('Field ammo: glowing markers expire, scan ignores placed ores, tracks location and vanishes on collection',()=>{
  const h={x:47,y:23,z:73,id:IRON_ORE,adj:[47,24,73]},p=[47.5,24,73.5];
  setBlock(47,24,73,ORE);
  fieldImpact({id:age.echoShot,p},{...h,y:24,id:ORE,adj:[47,25,73]});
  assert.equal(oreEcho.id,IRON_ORE);assert.equal(oreEcho.key,index(47,23,73));
  assert.match(echoLabel(),/鉄鉱石/);
  for(const id of [age.fireflyArrow,age.fireflyShot,age.fireflyShell])fieldImpact({id,p},h);
  assert.equal(fireflyMarks.length,3);assert(deviceLights().includes(fireflyMarks[0].p));
  tickMagic(12);assert(storeGame());restoreGame();assert.equal(oreEcho.life,18);
  assert.deepEqual(fireflyMarks.map(b=>b.life),[33,63,108]);
  setBlock(47,23,73,AIR);tickMagic(.1);assert.equal(echoLabel(),'');
  tickMagic(34);assert.equal(fireflyMarks.length,2);tickMagic(75);assert(!fireflyMarks.length);
  loadMagic({lights:[null,{id:age.fireflyShot,life:999,p},{id:age.kelpShell,life:3,p}],echo:{key:-1,id:ORE,life:5}});
  assert.equal(fireflyMarks.length,1);assert.equal(fireflyMarks[0].life,75);assert(!oreEcho);
  for(let n=0;n<12;n++)fieldImpact({id:age.fireflyArrow,p},h);
  assert.equal(fireflyMarks.length,8);assert(storeGame());restoreGame();assert.equal(fireflyMarks.length,8);
});

testGame('Field ammo: web recovers paid loose arrows in sight, never duplicates or collects light markers',()=>{
  const p=[60.5,46.5,80.5];
  for(const [id,dx,paid] of [[WOOD_ARROW,1,true],[WOOD_ARROW,6,true],[WOOD_ARROW,10,true],[LIGHT_ARROW,2,true],[BONE_ARROW,2,false]]){
    landed.push({id,p:[p[0]+dx,p[1],p[2]],v:[1,0,0],life:10,paid});
  }
  free=true;gatherArrows(p,12);free=false;assert.equal(landed.length,5);
  const cast=id=>fieldImpact({id,p},{x:60,y:46,z:80,id:ROCK});
  cast(age.webArrow);assert.equal(inventory[WOOD_ARROW],1);
  setBlock(64,46,80,ROCK);cast(age.webShell);assert.equal(inventory[WOOD_ARROW],1);
  setBlock(64,46,80,AIR);cast(age.webShot);assert.equal(inventory[WOOD_ARROW],2);
  cast(age.webShell);cast(age.webShell);assert.equal(inventory[WOOD_ARROW],3);
  assert.equal(landed.length,2);assert(!inventory[BONE_ARROW]);assert(!inventory[LIGHT_ARROW]);
});

testGame('SFX: block voices cover timber, rock, foliage and distinct impacts, chips and splashes',()=>{
  const ids=[WOOD,ROCK,IRON,PANE,SOIL,GRASS,SAND,LEAF];
  assert.equal(new Set(ids.map(soundSurface)).size,8);
  for(const tree of nature.species){
    assert.equal(soundSurface(tree.log),'wood');assert.equal(soundSurface(tree.board),'wood');
  }
  for(const rock of nature.rocks)assert.equal(soundSurface(rock.id),'stone');
  const ctx={createBuffer:(channels,n,hz)=>{
    assert.equal(channels,1);assert.equal(hz,24000);
    const data=new Float32Array(n);return {getChannelData:()=>data};
  }};
  function check(name,mat){
    const samples=makeEffect(ctx,name,mat).getChannelData(0);
    assert(samples.every(n=>Number.isFinite(n)&&Math.abs(n)<=1));
    assert(samples.some(n=>Math.abs(n)>.7));assert(Math.abs(samples.at(-1))<.01);
  }
  for(const mat of Object.keys(surfaceVoices))for(const action of Object.keys(impactLevels))check(action,mat);
  for(const id of Object.keys(waterLevels))check(id);
});
testGame('SFX: insight has two separate pops and a longer ring with a clean tail',()=>{
  const ctx={createBuffer:(channels,n,rate)=>{
    assert.equal(channels,1);assert.equal(rate,24000);
    const data=new Float32Array(n);return {getChannelData:()=>data};
  }};
  const samples=makeEffect(ctx,'insight').getChannelData(0);
  assert(samples.every(v=>Number.isFinite(v)&&Math.abs(v)<=1));
  const peak=(from,to)=>Math.max(...samples.slice(Math.round(from*24000),Math.round(to*24000)).map(Math.abs));
  assert(peak(0,.055)>.4);assert(peak(.08,.09)<.02);
  assert(peak(.092,.15)>.4);assert(peak(.18,insightRingAt)<.02);
  assert(peak(insightRingAt,insightRingAt+.04)>.9);
  assert(peak(.45,.5)>.04);assert(peak(.8,.85)<.01);
});
testGame('SFX: real travel triggers steps and landings, wading, swimming, diving and resurfacing',()=>{
  const events=[],record=(name,id)=>events.push([name,id]);
  const pulse=(distance,props={})=>{
    const before=soundContact();Object.assign(player,props);
    travelSounds(1/60,distance,before,record);
  };
  Object.assign(player,{x:62.5,y:45,z:90.5,grounded:true,vy:0});
  put(62,44,90,WOOD);
  shoreWait=100;
  for(let i=0;i<20;i++)pulse(0);
  assert.equal(events.length,0);
  pulse(.75);pulse(.85);pulse(0,{grounded:false,vy:8});
  pulse(0,{vy:-7});pulse(0,{grounded:true,vy:0});
  assert.deepEqual(events,[['foot',WOOD],['jump',undefined],['land',WOOD]]);
  events.length=0;
  Object.assign(player,{x:4.5,y:.25,z:4.5,vy:-5,grounded:false});
  pulse(0,{y:-.85,vy:0});
  for(let i=0;i<35;i++)pulse(.05);
  pulse(0,{y:-2});pulse(0,{y:-.85});pulse(0,{y:.25});
  assert.deepEqual(events.map(e=>e[0]),['splash','swim','dive','surface','wade']);
  events.length=0;shoreSound(record);assert.equal(events[0][0],'shore');
  Object.assign(player,{x:62.5,y:45,z:90.5});
  events.length=0;shoreSound(record);assert.equal(events.length,0);
  put(63,44,90,WATER);streams.add(index(63,44,90));
  shoreSound(record);assert.equal(events[0][0],'stream');
});
testGame('SFX: level is independent from BGM, clamped, and defaults for previous saves',()=>{
  settings.musicVolume=27;settings.soundVolume=0;settings.audio=false;assert(storeGame());restoreGame();
  assert.equal(settings.soundVolume,0);assert.equal(settings.musicVolume,27);assert(!settings.audio);
  const save=JSON.parse(localStorage.getItem(worldKey()));
  delete save.settings.soundVolume;localStorage.setItem(worldKey(),JSON.stringify(save));restoreGame();
  assert.equal(settings.soundVolume,80);assert(!settings.audio);
  save.settings.soundVolume=214;localStorage.setItem(worldKey(),JSON.stringify(save));restoreGame();
  assert.equal(settings.soundVolume,100);
});
testGame('Ambience: sunrise, summer days, warm evenings and winter change the chorus',()=>{
  free=true;calendar.override='clear';
  function at(date,hour,zone='桜林'){
    return natureMix(climateAt(64,21,88,date,hour),zone,0).calls;
  }
  assert(at(0,6).bird>at(0,13).bird);
  assert(at(3,5).bird>at(3,10).bird);
  assert(!at(0,5).bird&&!at(3,3).bird);
  assert(at(3,13).cicada&&!at(0,13).cicada);
  assert(at(3,22).cricket&&at(3,22).owl&&!at(3,22).bird);
  assert(at(6,20).bellbug&&!at(6,20).cicada);
  assert.deepEqual(at(9,22),{});
  assert(!at(3,22,'乾燥地').cricket);
  assert(at(0,8,'海岸').gull&&!at(0,8,'海岸').bird);
  assert(at(3,19,'河畔').frog&&!at(3,19,'草原').frog);
  calendar.override='rain';
  assert(at(3,12,'湿地').frog&&!at(3,12,'湿地').cicada);
  calendar.override='snow';
  assert.deepEqual(at(3,12),{});
});
testGame('Ambience: wind follows the listener, thunder requires a storm and alien skies have no fauna',()=>{
  free=true;calendar.override='rain';
  const rain=climateAt(64,26,88,3,14);rain.wind=2;
  const a=natureMix(rain,'温帯',0),b=natureMix(rain,'温帯',Math.PI);
  assert(a.pan>0&&b.pan<0&&a.rain>0&&!a.calls.thunder);
  assert(natureMix(rain,'山地',0).wind>a.wind);
  calendar.override='storm';
  const storm=natureMix(climateAt(64,26,88,3,14),'温帯',0);
  assert(storm.wind>a.wind&&storm.rain>a.rain);
  assert.deepEqual(storm.calls,{thunder:1});
  restoreGame({version:14,seed:173,span:32,density:100});
  for(const {x,z} of planet.bodies.slice(1)){
    Object.assign(player,{x,y:55,z});
    const local=listenerMix();
    if(climateAt(x,55,z).kind==='vacuum')assert.equal(local,null);
    else {assert(local.wind>0);assert.deepEqual(local.calls,{});}
  }
  player.y=SPACE_Y;assert.equal(listenerMix(),null);
});
testGame('Ambience: fixed islands, old archipelagos and current terrain use their local habitats',()=>{
  assert.equal(soundZone(64,26,88),'温帯');assert.equal(soundZone(4,0,4),'海岸');
  restoreGame({version:2,seed:42});
  for(const [key,zone] of [['marsh','湿地'],['taiga','寒帯'],['dune','乾燥地'],['cherry','桜林']]){
    const [x,z]=islands[regions.indexOf(key)];
    assert.equal(soundZone(x,surface(x,z),z),zone);
  }
  restoreGame({version:14,seed:173,span:32,density:100});
  const found=new Set();
  for(const {x,z} of planet.wild.anchors){
    const zone=planet.wild.zone(planet.profile(x,z));
    if(found.has(zone))continue;
    assert.equal(soundZone(x,24,z),zone);found.add(zone);
  }
  for(const zone of ['山地','草原','雨林','乾燥地','海岸','火山'])assert(found.has(zone),zone);
});
testGame('Ambience: roof, foliage, waterproof panels, deep rock, immersion and resurfacing',()=>{
  free=true;calendar.override='storm';
  Object.assign(player,{x:62.5,y:42,z:90.5});
  const open=listenerMix();
  assert.equal(open.level,1);
  setBlock(62,52,90,LEAF);
  const leaves=listenerMix();
  setBlock(62,52,90,WOOD);
  const indoor=listenerMix();
  assert(open.level>leaves.level&&leaves.level>indoor.level);
  assert(indoor.cutoff<leaves.cutoff&&indoor.calls.thunder);
  for(let y=44;y<=49;y++)setBlock(62,y,90,ROCK);
  assert.equal(listenerMix(),null);
  for(let y=44;y<=52;y++)setBlock(62,y,90,AIR);
  assert.deepEqual(listenerMix(),open);
  const panel=gridKey(1,[62,45,90]);
  details.attach(panel,panelKit('board'),loose);
  assert(listenerMix().level<open.level);
  Object.assign(player,{x:4.5,y:-2,z:4.5});
  assert.equal(listenerMix(),null);player.y=.25;
  assert(listenerMix().rain>0);
});
testGame('Ambience: procedural stereo rain, wind, rolls and calls are finite, distinct and click-free at call boundaries',()=>{
  const ctx={createBuffer:(c,n,r)=>{
    const channels=Array.from({length:c},()=>new Float32Array(n));
    return {getChannelData:i=>channels[i],numberOfChannels:c,sampleRate:r};
  }};
  for(const name of ['rain','wind',...Object.keys(natureIntervals)]){
    const b=makeNatureSound(ctx,name),s=b.getChannelData(0);
    assert.equal(b.numberOfChannels,name==='rain'?2:1);
    for(let i=0;i<b.numberOfChannels;i++){
      const wave=b.getChannelData(i);
      assert(wave.every(x=>Number.isFinite(x)&&Math.abs(x)<=1),name);
      assert(wave.some(x=>Math.abs(x)>.16),name);
    }
    if(name==='rain')assert(s.some((x,i)=>x!==b.getChannelData(1)[i]));
    if(natureIntervals[name]){
      assert(Math.abs(s[0])<.001&&Math.abs(s.at(-1))<.001,name);
      assert(natureLevels[name]>0);
    }
  }
});
testGame('Ambience: storms roll at intervals, clear weather cancels pending thunder and muting stops every layer',()=>{
  const starts=[],stops=[];
  function node(){
    const value={value:0,setTargetAtTime(n){this.value=n;}};
    return {connect:next=>next,gain:value,Q:value,playbackRate:value,
      start(){starts.push(this);},stop(){stops.push(this);}};
  }
  const ctx=audioContext={currentTime:1,createGain:node,createBiquadFilter:node,createBufferSource:node};
  for(const key of ['wind0','rain0','thunder0','thunder1'])effectBuffers.set(key,key);
  const bus=ambience=startAmbience(ctx);
  bus.rain=natureSource(ctx,bus.low,'rain',true);bus.rain.source.start();
  const storm={thunder:1};
  updateNatureCalls(ctx,bus,storm,1);assert.equal(starts.length,2);
  updateNatureCalls(ctx,bus,storm,3.1);assert.equal(starts.length,3);
  assert(starts[2].buffer.startsWith('thunder'));
  updateNatureCalls(ctx,bus,storm,9);assert.equal(starts.length,3);
  updateNatureCalls(ctx,bus,{},.2);
  assert.deepEqual(stops,[starts[2]]);assert.deepEqual(bus.waits,{});
  starts[2].onended();assert.equal(bus.voices.size,0);
  updateNatureCalls(ctx,bus,storm,.1);assert.equal(starts.length,3);
  updateNatureCalls(ctx,bus,storm,4);assert.equal(starts.length,4);
  settings.audio=false;syncEffects();quietWorld();
  assert.equal(ambience,null);assert.equal(stops.length,4);
  assert(starts.every(s=>stops.includes(s)));
});
testGame('Creature audio: livestock, wildlife, food walkers and all 50 monsters have playable voices and gaits',()=>{
  const all=[...gameSpecies.map((_,species)=>({species})),...wildAnimals.map(animal=>({animal})),
    ...bestiary.map((beast,species)=>({beast,species})),...foodActors];
  const timbres=new Set(),samples=new Set();
  const ctx={createBuffer:(c,n,r)=>{
    assert.equal(c,1);assert.equal(r,24000);assert(n>0&&n<=2*r);
    const data=new Float32Array(n);return {getChannelData:()=>data};
  }};
  for(const a of all){
    const p=creatureTimbreFor(a);
    assert(p&&p.range>0&&p.level>0&&p.weight>0);
    const pitch=creaturePitch(a,p);
    assert(pitch>.4&&pitch<2);
    if(a.beast)timbres.add(p.call+'/'+pitch);
    for(const name of [p.call,p.gait]){
      if(samples.has(name))continue;
      samples.add(name);
      const buffer=creatureSample(ctx,name);
      assert.equal(creatureSample(ctx,name),buffer);
      const data=buffer.getChannelData(0);
      assert(data.every(x=>Number.isFinite(x)&&Math.abs(x)<=1),name);
      assert(data.some(x=>Math.abs(x)>.75),name);
      assert(Math.abs(data[0])<.001&&Math.abs(data.at(-1))<.01,name);
    }
  }
  assert.equal(timbres.size,50);
  assert.equal(creatureTimbreFor({role:1}),undefined);
  assert.equal(creatureTimbreFor({beast:bestiary[10]}).gait,'flap');
  assert.equal(creatureTimbreFor({beast:bestiary[30]}).gait,'drift');
  assert(creaturePitch({growth:20},stockTimbres[2])>creaturePitch({growth:0},stockTimbres[2]));
});
testGame('Creature audio: stereo follows view heading, depth, height, walls, open gates and water',()=>{
  const ear=[62.5,46.5,90.5];
  const listen=(x,z,yaw=0,y=0,wet=false)=>spatialMix(ear,yaw,[ear[0]+x,ear[1]+y,ear[2]+z],20,wet);
  const right=listen(4,0),left=listen(-4,0),front=listen(0,-4),rear=listen(0,4);
  assert(right.pan>.9&&left.pan<-.9&&left.level===right.level);
  assert(listen(4,0,Math.PI).pan<-.9&&Math.abs(listen(4,0,Math.PI/2).pan)<.001);
  assert(front.pan===0&&rear.pan===0&&rear.level<front.level&&rear.cutoff<front.cutoff);
  assert(listen(0,-2).level>front.level&&front.level>listen(0,-15).level);
  assert.equal(listen(0,-20).level,0);
  assert(listen(4,0,0,9).level<right.level);
  assert.equal(listen(0,0).pan,0);assert.equal(listen(0,0).level,1);
  assert(listen(4,0,0,0,true).cutoff<right.cutoff);
  setBlock(64,46,90,ROCK);
  const wall=listen(4,0);
  assert(wall.level<right.level*.5&&wall.cutoff<right.cutoff&&wall.pan===right.pan);
  setBlock(64,46,90,AIR);
  const panel=gridKey(0,[64,46,90]);
  details.attach(panel,panelKit('board'),loose);
  assert.equal(listen(4,0).level,wall.level);
  details.panels.get(panel).pass.person=true;
  assert.deepEqual(listen(4,0),right);
});
testGame('Creature audio: walking follows real strides, not waiting, blocked movement, respawns or sleep',()=>{
  herd.length=foodActors.length=0;
  Object.assign(player,{x:62.5,y:45,z:90.5});
  for(let x=62;x<=70;x++)setBlock(x,44,90,WOOD);
  const a=stockAnimal(7,[65,45,90],{bond:1});
  herd.push(a);
  const events=[],record=(actor,p,step)=>events.push(step?p.gait:p.call);
  const advance=n=>{for(let i=0;i<n;i++){tickHerd(1/60);creatureEvents(1/60,record);}};
  advance(8*60);assert.deepEqual(events,['neigh']);
  events.length=0;a.to=[66,45,90];advance(46);
  assert.equal(a.x,66.5);assert.deepEqual(events,['hoof','hoof']);
  a.to=[67,45,90];setBlock(67,45,90,ROCK);advance(15);
  assert.equal(events.length,2);
  positionFood(a,[64,45,90]);advance(1);assert.equal(events.length,2);
  a.sleeping=true;advance(1500);assert.equal(events.length,2);assert.equal(creatureTracks.size,0);
  a.sleeping=false;a.gone=12;advance(60);assert.equal(creatureTracks.size,0);
  positionFood(a,[104,45,90]);a.gone=0;advance(60);assert.equal(creatureTracks.size,0);
  quietWorld();assert.equal(creatureTime,0);
});
testGame('Creature audio: nearby calls win in a crowd and alert transitions do not repeat each frame',()=>{
  herd.length=foodActors.length=0;
  Object.assign(player,{x:62.5,y:45,z:90.5});
  const far=stockAnimal(3,[72,45,90]),near=stockAnimal(3,[64,45,90]);
  herd.push(far,near);
  const heard=[],listen=(a,p,step)=>heard.push([a,p.call,step]);
  creatureEvents(.05,listen);
  for(const state of creatureTracks.values())state.callAt=0;
  creatureEvents(.05,listen);
  assert.deepEqual(heard,[[near,'moo',false]]);
  quietWorld();herd.length=0;
  const visitor={role:1},a={beast:bestiary[35],wind:.5,phase:0};
  positionFood(a,[64,45,90]);positionFood(visitor,[65,45,90]);expedition.active.push(visitor,a);
  for(let i=0;i<75;i++)creatureEvents(1/60,listen);
  assert.deepEqual(heard.slice(1),[[a,'boulder',false]]);
  assert.equal(creatureTracks.size,1);
  a.gone=true;creatureEvents(.05,listen);
  assert.equal(creatureTracks.size,0);
});
testGame('Creature audio: spawned dungeon residents and field walkers use the same actors as the renderer',()=>{
  restoreGame({version:14,seed:173,span:32,density:100});
  const s=planet.exploration.places.find(s=>s.group==='dungeon');
  Object.assign(player,{x:s.x+.5,y:s.y-9,z:s.z+.5});
  tickExpedition(.1);creatureEvents(.1,()=>{});
  const residents=expedition.active.filter(a=>a.beast&&foodDistance(a)<10);
  assert(residents.length>=2);
  for(const a of residents)assert.equal(creatureTracks.get(a).profile,beastTimbres[a.beast.form]);
  for(const anchor of planet.wild.anchors){
    Object.assign(player,{x:anchor.x+.5,y:anchor.y+1,z:anchor.z+.5});tickField(.05);
    if(field.walkers.some(a=>foodDistance(a)<8))break;
  }
  creatureEvents(.05,()=>{});
  assert(field.walkers.some(a=>creatureTracks.has(a)));
  for(const a of residents)assert(!creatureTracks.has(a));
});
testGame('Creature audio: a fast follower finishing a single step has one landing',()=>{
  herd.length=foodActors.length=0;
  Object.assign(player,{x:62.5,y:45,z:90.5});
  for(let x=62;x<=66;x++)setBlock(x,44,90,WOOD);
  const horse=stockAnimal(7,[65,45,90],{bond:1,order:'follow'});
  horse.to=[64,45,90];herd.push(horse);
  const steps=[],record=(a,p,step)=>{if(step)steps.push(p.gait);};
  creatureEvents(.05,record);
  for(let i=0;i<4;i++){tickHerd(.05);creatureEvents(.05,record);}
  assert.equal(horse.x,64.5);assert(horse.phase<Math.PI);
  assert.deepEqual(steps,['hoof']);
});
testGame('Workshop audio: fire, heat, hand and driven bellows, independent electric heat and fuel cutoff',()=>{
  const add=(x,z,id)=>{setBlock(x,45,z,id);return devices.get(index(x,45,z));};
  free=true;calendar.override='clear';
  const camp=add(59,87,CAMP),forge=add(62,86,BLAST),engine=add(65,86,STEAM);
  const fan=add(62,85,BLOWER),arc=add(67,86,EAF);
  for(const d of [camp,forge,engine]){
    feedFire(d);assert.equal(workshopProfile(d),null);
    assert(fireState(d,true));
  }
  assert.equal(workshopProfile(camp).bed,'embers');
  assert.equal(workshopProfile(engine).cycle,'steam');
  assert.equal(workshopProfile(engine).rate,1.5);
  assert.equal(workshopProfile(arc),null);
  poweredLoads.add(arc.key);assert.equal(workshopProfile(arc).bed,'arc');
  poweredLoads.delete(arc.key);assert.equal(workshopProfile(arc),null);
  const start=workshopProfile(forge);assert(!forge.heat);
  tickHeat(8);const hotter=workshopProfile(forge);
  assert(hotter.speed>start.speed&&hotter.volume>start.volume);
  forge.heat.air=4;const blown=workshopProfile(forge);
  assert(blown.volume>hotter.volume);forge.heat.air=0;
  add(61,85,WIND);solveDrive();
  assert.equal(workshopProfile(fan).cycle,'bellows');
  assert.equal(workshopProfile(forge).volume,blown.volume);
  fan.axis=2;solveDrive();assert.equal(workshopProfile(fan),null);
  assert.deepEqual(workshopProfile(forge),hotter);
  fireState(forge,false);assert.equal(workshopProfile(forge),null);
  tickFuel(60);assert.equal(workshopProfile(camp),null);assert.equal(workshopProfile(engine),null);
  const log={x:60,y:45,z:90};add(60,90,WOOD);assert(kindle(log));
  const nearby=()=>audibleWorkshops([60.5,46,90]).filter(v=>v.s.bed==='embers');
  assert.equal(nearby().length,1);putOut(log);assert.equal(nearby().length,0);
  add(60,90,FIREPLACE);assert.equal(nearby().length,1);add(60,90,AIR);assert.equal(nearby().length,0);
});
testGame('Workshop audio: gear pitch follows speed, tooth cadence matches both sides in reverse and stops on a jam',()=>{
  const part=(x,z,id)=>{setBlock(x,45,z,id);return devices.get(index(x,45,z));};
  const contacts=d=>{
    const s=workshopProfile(d);
    return s.rate*Number(s.cycle.slice(5));
  };
  part(60,85,WIND);
  let a=part(61,85,PINION),b=part(61,86,BULL_GEAR);
  turnDrive(.1);
  assert.equal(a.rpm,60);assert.equal(b.rpm,-30);
  assert.equal(contacts(a),12);assert.equal(contacts(b),12);
  const normal=workshopProfile(a);
  a=part(61,85,BULL_GEAR);b=part(61,86,PINION);solveDrive();
  assert.equal(b.rpm,-120);assert.equal(contacts(a),24);assert.equal(contacts(b),24);
  assert(workshopProfile(b).speed>normal.speed);
  part(60,86,WIND);solveDrive();assert(a.jam);assert(!workshopProfile(a)&&!workshopProfile(b));
  for(const rpm of [2.5,5,15,30,45,60,90,120,180,360])for(const id of [PINION,BULL_GEAR]){
    assert.equal(contacts({id,rpm:-rpm}),gearTeeth(id)*rpm/60);
  }
});
testGame('Workshop audio: processing requires input, output room, drive speed and furnace heat',()=>{
  const add=(x,z,id)=>{setBlock(x,45,z,id);return devices.get(index(x,45,z));};
  const wheel=add(61,85,WHEEL),mill=add(62,85,MILL);
  wheel.hand=20;turnDrive(.1);
  assert(!workshopProfile(mill));inventory[WHEAT]=2;feedMachine(mill);
  assert.equal(workshopProfile(mill).bed,'grind');
  mill.bin.ready=128;assert(!workshopProfile(mill));mill.bin.ready=0;
  add(61,85,WIND);turnDrive(.1);assert.equal(mill.rpm,60);assert(!workshopProfile(mill));
  const saw=add(62,85,SAWMILL);inventory[LOG]=1;feedMachine(saw);turnDrive(.1);
  assert.equal(workshopProfile(saw).bed,'saw');turnDrive(6);assert(!workshopProfile(saw));
  const press=add(62,85,POWER_HAMMER),forge=add(62,86,FORGE);
  inventory[FE]=2;feedMachine(press);solveDrive();
  assert.equal(press.rpm,60);assert(!workshopProfile(press));
  free=true;fireState(forge,true);assert.equal(workshopProfile(press).cycle,'hammer');
  fireState(forge,false);assert(!workshopProfile(press));
});
testGame('Workshop audio: piston, belt and freight follow links, movement, controls and disconnects',()=>{
  const add=(x,z,id)=>{setBlock(x,45,z,id);return devices.get(index(x,45,z));};
  const wheel=add(60,85,WHEEL);wheel.hand=20;
  add(61,85,CRANK);const piston=add(61,86,PISTON);
  const a=add(62,85,PULLEY),belt=add(62,86,DRIVE_BELT);add(62,87,PULLEY);
  solveDrive();assert.equal(workshopProfile(piston).rate,.5);
  assert.equal(workshopProfile(belt).rate,.5);a.large=true;solveDrive();
  assert.equal(workshopProfile(belt).rate,1);
  setBlock(61,45,85,AIR);solveDrive();
  assert(!workshopProfile(piston)&&!workshopProfile(belt));
  const line=add(64,87,CONVEYOR);add(64,86,WIND);solveDrive();assert(!workshopProfile(line));
  inventory[WOOD]=1;assert(loadParcel(line,WOOD));turnDrive(.1);assert(workshopProfile(line));
  line.paused=true;assert(!workshopProfile(line));line.paused=false;
  turnDrive(.5);assert(line.blocked&&!workshopProfile(line));
});
testGame('Workshop audio: solid source does not occlude itself, walls do, and nearby voices are bounded',()=>{
  const ear=[60.5,45.65,90.5],point=[64.5,45.65,90.5];
  const hear=()=>spatialMix(ear,0,point,18,false,true);
  const open=hear();setBlock(64,45,90,FORGE);assert.deepEqual(hear(),open);
  setBlock(62,45,90,ROCK);assert(hear().level<open.level*.5);
  setBlock(62,45,90,AIR);const wall=gridKey(0,[64,45,90]);
  details.attach(wall,panelKit('board'),loose);assert(hear().cutoff<open.cutoff);
  details.take(wall);assert.deepEqual(hear(),open);
  free=true;
  for(let x=61;x<=73;x++){
    setBlock(x,45,90,CAMP);assert(fireState(devices.get(index(x,45,90)),true));
  }
  const group=audibleWorkshops(ear);
  assert.equal(group.length,workshopLimit);
  assert.equal(group[0].d.x,61);assert(!group.find(v=>v.d.x===73));
  assert.equal(audibleWorkshops([100,45,90]).length,0);
});
testGame('Workshop audio: loops are bounded and cached, hammer hits once per bottom crossing in either direction',()=>{
  let count=0;
  const ctx=audioContext={createBufferSource:()=>({connect(){},start(){count++;},playbackRate:{}}),
    createBuffer:(c,n,r)=>{
      assert.equal(c,1);assert.equal(r,24000);
      const data=new Float32Array(n);return {getChannelData:()=>data};
    }};
  for(const name of ['embers','draft','arc','bearing','motor','saw','grind','fan','water','steam',
    'bellows','piston','loom','hammer',...[1,3,6,12,24,48,96].map(n=>'teeth'+n)]){
    const buffer=workshopSample(ctx,name),wave=buffer.getChannelData(0);
    assert.equal(workshopSample(ctx,name),buffer);
    assert(wave.every(x=>Number.isFinite(x)&&Math.abs(x)<=1),name);
    assert(wave.some(x=>Math.abs(x)>.8),name);
  }
  for(const rpm of [30,60,-60,90,-90]){
    count=0;
    const d={angle:0,rpm},v={};
    for(let i=0;i<=80;i++){
      d.angle=i/20*rpm*TAU/60%TAU;
      hammerStroke(d,v);hammerStroke(d,v);
    }
    assert.equal(count,Math.abs(rpm)/15);
  }
});

testGame('Vehicle audio: raft and oars follow actual strokes, including the silent retry clock at a wall',()=>{
  free=true;Object.assign(player,{x:9.5,y:1,z:14.5,yaw:0,fly:false,grounded:true});
  assert.equal(layBoat(boatPlans[1],wetColumn(9,-1,11)),'');player.z=11.5;
  assert.equal(launchBoat(1),'');
  assert.deepEqual(boatSounds(sailing),[]);
  const before=soundContact(),events=[];
  assert.equal(helmTick(.05,1,0),'');
  travelSounds(.05,1,before,k=>events.push(k));assert(!events.includes('wade'));
  const first=boatSounds(sailing);
  assert.deepEqual(first.map(s=>s.name),['wake','oarLeft','oarRight']);
  assert.equal(first[1].speed,sailing.pace);
  assert.equal(first[2].stroke,1);
  const pan=(s,yaw)=>spatialMix(eyePos(),yaw,s.point,s.range,false,true).pan;
  assert(pan(first[1],0)<-.4&&pan(first[2],0)>.4);
  assert(pan(first[1],Math.PI)>.4);
  helmTick(.25/sailing.pace,1,0);
  const [,left,right]=boatSounds(sailing);
  assert(Math.abs(left.phase-.25)<1e-6&&left.point[1]<first[1].point[1]);
  assert.equal(right.stroke,1);
  assert.equal(helmTick(1,1,0),'');assert.equal(boatSounds(sailing)[1].stroke,2);
  setBlock(9,0,5,ROCK);
  assert(helmTick(1,1,0));assert(sailing.clock>0);assert.deepEqual(boatSounds(sailing),[]);
  sailing=null;assert.equal(launchBoat(0),'');assert.equal(helmTick(.1,0,1),'');
  assert.deepEqual(boatSounds(sailing).map(s=>s.name),['wake']);
  helmTick(1,0,0);assert.deepEqual(boatSounds(sailing),[]);
});

testGame('Vehicle audio: wind relative to the sail, reefing, heading and load affect the sound',()=>{
  const a={type:2,rig:[1,3,2],lo:[8,0,7],hi:[10,3,11],pace:3,clock:.2,heading:[0,1]};
  const weather={wind:0,speed:5,kind:'clear'};
  const [wake,following]=boatSounds(a,weather);
  const [,cross]=boatSounds(a,{...weather,wind:2});
  const [,storm]=boatSounds(a,{...weather,wind:2,kind:'storm'});
  assert.equal(cross.name,'canvas');assert(cross.volume>following.volume&&cross.speed>following.speed);
  assert(cross.point[0]<following.point[0]&&storm.volume<cross.volume);
  a.pace=1.5;a.heading=[1,0];
  const [slow]=boatSounds(a,weather);
  assert(wake.speed>slow.speed&&wake.volume>slow.volume);
  assert(wake.point[2]<a.lo[2]&&slow.point[0]<a.lo[0]);
  a.pace=0;assert.deepEqual(boatSounds(a,weather),[]);
});

testGame('Vehicle audio: steam drive replaces idle, follows its chimney and paddles and goes quiet without fire',()=>{
  Object.assign(player,{x:9.5,y:1,z:14.5,yaw:0,fly:false,grounded:true});
  free=true;assert.equal(layBoat(boatPlans[3],wetColumn(9,-1,11)),'');player.z=11.5;
  const b=surveyBoat(),d=paddleEngine(b);
  stokeBoat(b);assert.equal(launchBoat(3),'');
  assert.equal(workshopProfile(d).cycle,'steam');
  assert.equal(helmTick(.05,1,0),'');assert.equal(boatEngine(sailing),d);
  assert(!workshopProfile(d));
  const [wake,stack,l,r]=boatSounds(sailing);
  assert.equal(stack.name,'exhaust');assert.equal(stack.point[2],d.z+.5);
  assert.equal(l.name,'paddles');assert(l.point[0]<stack.point[0]&&r.point[0]>stack.point[0]);
  const start=boatTurns(sailing);
  helmTick(.1,1,0);assert(Math.abs(boatTurns(sailing)-start-l.speed*.1)<1e-6);
  const slow=boatSounds({...sailing,pace:sailing.pace*.8});
  assert(slow[0].speed<wake.speed&&slow[1].speed<stack.speed&&slow[2].speed<l.speed);
  helmTick(.5,0,0);assert(!boatSounds(sailing).length);assert.equal(workshopProfile(d).cycle,'steam');
  fireState(d,false);assert(helmTick(.1,1,0));assert(!boatSounds(sailing).length&&!workshopProfile(d));
});

testGame('Vehicle audio: motor and screw use the mounted drive, including the last paid step and a flat battery',()=>{
  Object.assign(player,{x:9.5,y:1,z:14.5,yaw:0,fly:false,grounded:true});
  free=true;assert.equal(layBoat(boatPlans[4],wetColumn(9,-1,11)),'');player.z=11.5;
  const {cell,cost}=motorSupply(surveyBoat());cell.charge=cost;
  assert.equal(launchBoat(4),'');assert.equal(helmTick(.05,1,0),'');assert.equal(cell.charge,0);
  const [,motor,screw]=boatSounds(sailing),d=boatEngine(sailing);
  assert.equal(d.id,MOTOR);assert.equal(motor.name,'marineMotor');assert.equal(screw.name,'propeller');
  assert.equal(motor.point[0],d.x+.5);assert.equal(motor.point[2],d.z+.5);
  assert(screw.point[2]>sailing.hi[2]+1);
  const slow=boatSounds({...sailing,pace:sailing.pace*.7});
  assert(slow[1].speed<motor.speed&&slow[2].speed<screw.speed&&slow[1].volume<motor.volume);
  assert.match(helmTick(.5,1,0),/電力不足/);assert.deepEqual(boatSounds(sailing),[]);
});

testGame('Vehicle audio: cart position, axle rotations, terrain, cargo, self-occlusion, walls and unhitching',()=>{
  for(let x=57;x<69;x++)setBlock(x,44,90,x===58?GRASS:x===59?WOOD:ROCK);
  Object.assign(player,{x:63.5,y:45,z:90.5,yaw:0});
  setBlock(58,45,90,CART);assert(hitch(index(58,45,90)));
  assert.deepEqual(cartSounds(hauling),[]);rollCart(.02);
  const [axle,trail]=cartSounds(hauling);
  assert.equal(trail.name,'trail');assert.equal(axle.point[0],58.5);
  assert.equal(axle.phase,0);
  const mix=s=>spatialMix(eyePos(),0,s.point,s.range,false,s.cell);
  const open=mix(axle);assert(open.cutoff>5000&&open.pan<0);
  setBlock(61,45,90,ROCK);setBlock(61,46,90,ROCK);
  assert(mix(axle).level<open.level*.5);
  setBlock(61,45,90,AIR);setBlock(61,46,90,AIR);
  rollCart(.2);
  const [rolling,boards]=cartSounds(hauling);
  assert.equal(boards.name,'boards');assert(rolling.point[0]>axle.point[0]);
  assert(Math.abs(rolling.phase-axle.speed*.2)<1e-6);
  inventory[LOG]=8;transferStack(hauling.key,LOG,true,true);
  assert(cartSounds(hauling)[0].volume>axle.volume);
  rollCart(.4);rollCart(.18);assert.equal(cartSounds(hauling)[1].name,'road');
  const a=stockAnimal(7,[61,45,90],{bond:1});herd.push(a);
  assert(hitch(hauling.key,herd.length-1));positionFood(a,[66,45,90]);rollCart(.01);
  assert(cartSounds(hauling)[0].speed>axle.speed);
  unhitch();assert.deepEqual(cartSounds(hauling),[]);
});

testGame('Vehicle audio: cached mono samples, one blade pair per step, continuous wake, range and cleanup',()=>{
  const param=()=>({setTargetAtTime(x){this.value=x;}});
  const node=()=>({gain:param(),pan:param(),frequency:param(),Q:{},connect(){}});
  let starts=0,stops=0;
  const ctx=audioContext={currentTime:0,createGain:node,createBiquadFilter:node,createStereoPanner:node,
    createBufferSource:()=>({...node(),playbackRate:param(),start(){starts++;},stop(){stops++;}}),
    createBuffer:(c,n,r)=>{
      assert.equal(c,1);const data=new Float32Array(n);
      return {duration:n/r,getChannelData:()=>data};
    }};
  for(const name of ['wake','oarLeft','oarRight','canvas','paddles','exhaust','marineMotor','propeller','axle','trail','boards','road']){
    const b=vehicleSample(ctx,name),w=b.getChannelData(0);
    assert.equal(vehicleSample(ctx,name),b);
    assert(w.every(x=>isFinite(x)&&Math.abs(x)<=1)&&w.some(x=>Math.abs(x)>.8),name);
  }
  Object.assign(player,{x:9.5,y:1,z:14.5,yaw:0,fly:false,grounded:true});
  free=true;assert.equal(layBoat(boatPlans[1],wetColumn(9,-1,11)),'');player.z=11.5;
  assert.equal(launchBoat(1),'');
  const tick=dt=>{helmTick(dt,1,0);tickVehicles(0,eyePos(),false);};
  tick(.1);const wake=vehicleVoices.get('wake');
  assert(wake.source.loop&&!vehicleVoices.get('oarLeft').source.loop);
  tick(.05);tick(.05);assert.equal(starts,3);
  tick(.5);assert.equal(starts,5);assert.equal(stops,2);
  assert.equal(wake,vehicleVoices.get('wake'));
  tickVehicles(0,[50,1,50],false);assert.equal(stops,5);assert.equal(vehicleVoices.size,0);
  tick(.01);quietWorld();assert.equal(starts,8);assert.equal(starts,stops);assert(!vehicleVoices.size);
});

testGame('Flight audio: blocked climb is idle, lift and landing fire once, and a prepaid return survives loss of power',()=>{
  free=true;Object.assign(player,{x:65.5,y:45,z:86.5});
  assert.equal(buildSkiff(),'');tickVessel(20);vessel.isolated=true;
  const hear=(dt=.05)=>flightSounds(dt,eyePos(),listenerVacuum());
  assert.deepEqual(hear(),[]);assert.equal(beginPilot(),'');
  assert.deepEqual(hear().map(s=>s.name),['hull']);
  setBlock(65,49,86,WOOD);assert.match(steerVessel(.25,0,0,1),/塞が/);
  assert(vessel.cooldown>0);assert.deepEqual(hear().map(s=>s.name),['hull']);
  setBlock(65,49,86,AIR);assert.equal(steerVessel(.55,0,0,1),'');
  const first=hear();
  assert.deepEqual(first.map(s=>s.name),['liftoff','hull','jet','slipstream']);
  assert.equal(hear()[0].stroke,first[0].stroke);
  assert.equal(steerVessel(.25,0,0,1),'');
  assert.equal(hear()[0].stroke,first[0].stroke);
  steerVessel(1,0,0,0);assert.deepEqual(hear(1).map(s=>s.name),['hull']);
  tickVessel(700);assert.deepEqual(hear(),[]);
  vessel.returning=true;assert.equal(steerVessel(.25,0,0,0),'');
  assert(hear().some(s=>s.name==='jet'));
  assert.match(steerVessel(.25,0,0,0),/帰着/);assert(!vessel.flying);
  quietWorld();assert.deepEqual(hear().map(s=>s.name),['touchdown']);
  assert.deepEqual(hear(1.1),[]);assert.deepEqual(hear(),[]);
});

testGame('Flight audio: speed, direction, payload and the last canister affect drive effort and airflow',()=>{
  free=true;Object.assign(player,{x:65.5,y:45,z:86.5});
  assert.equal(buildSkiff(),'');tickVessel(20);vessel.isolated=true;
  const tank=shipDevices(THRUSTER)[0];addPropellant(tank,1);vessel.boost=false;
  assert.equal(beginPilot(),'');
  const sample=(right,vertical)=>{
    assert.equal(steerVessel(.3,0,right,vertical),'');
    return Object.fromEntries(flightSounds(.3,eyePos(),false).map(s=>[s.name,s]));
  };
  const up=sample(0,1);
  assert.equal(tank.propellant,1);
  const light=flightOutput(flightMotion,24);
  assert(light.power<flightOutput(flightMotion,120).power);
  vessel.boost=true;const boosted=sample(0,1);
  assert.equal(tank.propellant,0);
  assert(boosted.jet.volume>up.jet.volume&&boosted.hull.speed>up.hull.speed);
  assert.equal(beginAscent(),'');
  const auto=sample(0,0);
  assert(auto.slipstream.volume>up.slipstream.volume&&auto.slipstream.speed>up.slipstream.speed);
  const east=sample(1,0),west=sample(-1,0);
  assert(east.slipstream.point[0]>player.x&&west.slipstream.point[0]<player.x);
  const down=sample(0,-1);
  assert(down.jet.speed<east.jet.speed&&east.jet.speed<up.jet.speed);
  assert(!down.touchdown);assert(down.slipstream.point[1]<player.y);
});

testGame('Flight audio: only connected thrusters move with the hull and pan with the camera',()=>{
  free=true;Object.assign(player,{x:65.5,y:45,z:86.5});
  assert.equal(buildSkiff(),'');tickVessel(20);vessel.isolated=true;
  const [x,y,z]=cabinCell();
  setBlock(x-1,y-1,z,THRUSTER);setBlock(x,y-1,z,IRON);setBlock(x+1,y-1,z+1,THRUSTER);
  assert.equal(shipDevices(THRUSTER).length,2);
  assert.equal(beginPilot(),'');steerVessel(.1,0,0,1);
  const jets=()=>flightSounds(.05,eyePos(),false).filter(s=>s.name==='jet');
  const [a,...others]=jets();assert.equal(others.length,0);
  assert.equal(a.point[0],x-.5);
  const mix=(yaw,ear)=>spatialMix(ear,yaw,a.point,a.range,false,true);
  assert(mix(0,eyePos()).pan<0&&mix(Math.PI,eyePos()).pan>0);
  assert(mix(0,eyePos()).level>mix(0,shiftCell(eyePos(),0,18)).level);
  assert.equal(mix(0,shiftCell(eyePos(),0,35)).level,0);
  steerVessel(.25,0,1,0);const [b]=jets();
  assert.equal(a.key,b.key);assert.equal(b.point[0],a.point[0]+1);
});

testGame('Flight audio: atmosphere thins before orbit, external view stays onboard and saves never replay takeoff',()=>{
  free=true;assert.equal(buildSkiff(),'');tickVessel(20);assert.equal(beginAscent(),'');
  const listen=()=>flightSounds(.2,eyePos(),listenerVacuum());
  steerVessel(.2,0,0,0);const first=listen();
  assert.equal(first[0].name,'liftoff');
  assert(storeGame());restoreGame();assert(!flightMotion);
  assert(!listen().some(s=>s.name==='liftoff'));
  for(let i=0;i<70&&player.y<SPACE_Y-1;i++){steerVessel(.2,0,0,0);listen();}
  assert.equal(player.y,SPACE_Y-1);
  const thin=listen().find(s=>s.name==='jet');
  assert(thin.volume>0&&thin.volume<first.find(s=>s.name==='jet').volume*.1);
  assert.match(steerVessel(.2,0,0,0),/宇宙空間/);assert(listenerVacuum());
  for(const external of [true,false]){
    vessel.external=external;const layers=listen();
    assert.deepEqual(layers.map(s=>s.name),['hull']);assert(layers[0].structure);
    const mix=spatialMix(eyePos(),0,layers[0].point,32,false,true,true);
    assert(mix.cutoff<300&&mix.level>0);
  }
  const x=player.x;player.x+=10;assert.deepEqual(listen(),[]);player.x=x;
  assert.match(steerVessel(.25,0,0,-1),/大気圏/);assert(!listenerVacuum());
  assert(listen().some(s=>s.name==='slipstream'));
});

testGame('Flight audio: interplanetary arrival, mooring and departure separate air from structural impulses',()=>{
  for(const target of [1,2]){
    restoreGame({version:11,seed:200+target});free=true;
    assert.equal(buildSkiff(),'');tickVessel(20);assert.equal(beginAscent(),'');
    for(let k=0;k<100&&vessel.ascending;k++)steerVessel(.3,0,0,0);
    assert.equal(player.y,SPACE_Y);
    const hear=()=>flightSounds(.1,eyePos(),listenerVacuum());
    assert.match(jumpWorld(target),/燃料/);assert(!hear().some(s=>s.name==='touchdown'));
    addPropellant(shipDevices(THRUSTER)[0],6);assert.equal(jumpWorld(target),'');
    quietWorld();const arrival=hear();
    assert.equal(listenerVacuum(),target===1);
    assert.equal(arrival[0].name,'touchdown');assert(arrival.every(s=>s.structure));
    endPilot(true);quietWorld();assert.deepEqual(hear(),[]);
    assert.equal(resumeReturn(),'');steerVessel(.6,0,0,0);
    assert(listenerVacuum());const departure=hear();
    assert.equal(departure[0].name,'liftoff');assert(departure.every(s=>s.structure));
  }
});

testGame('Flight audio: all flight timbres are finite and cached and remain distinct',()=>{
  const ctx={createBuffer:(c,n,r)=>{
    assert.equal(c,1);assert.equal(r,24000);
    const wave=new Float32Array(n);return {getChannelData:()=>wave};
  }};
  const samples=new Set();
  for(const name of ['jet','hull','slipstream','liftoff','touchdown']){
    const b=vehicleSample(ctx,name),w=b.getChannelData(0);
    assert.equal(b,vehicleSample(ctx,name));samples.add(b);
    assert(w.every(x=>Number.isFinite(x)&&Math.abs(x)<=1)&&w.some(x=>Math.abs(x)>.8),name);
  }
  assert.equal(samples.size,5);
});

testGame('Flight audio: the underside of a custom hull cannot trigger repeated liftoffs or false landings',()=>{
  free=true;Object.assign(player,{x:65.5,y:45,z:86.5});
  assert.equal(buildSkiff(),'');tickVessel(20);vessel.isolated=true;
  const p=[65,45,86];
  assert.equal(details.attach(gridKey(1,p),panelKit('board'),cellParent(p)),'');
  assert.equal(beginPilot(),'');assert(!onLandingSurface());
  const step=sign=>{
    assert.equal(steerVessel(.3,0,0,sign),'');
    return flightMotion.cue;
  };
  assert.equal(step(1),'liftoff');assert.equal(step(1),'');assert.equal(step(1),'');
  assert.equal(step(-1),'');assert.equal(step(-1),'');assert.equal(step(-1),'touchdown');
  setBlock(65,43,86,ROCK);assert.equal(step(-1),'touchdown');
  assert(onLandingSurface());assert.equal(step(1),'liftoff');
});

testGame('Cabin audio: circulation follows the room, power supply and live alarm thresholds',()=>{
  free=true;Object.assign(player,{x:65.5,y:45,z:86.5});
  assert.equal(buildSkiff(),'');tickVessel(20);vessel.isolated=true;
  const fan=shipDevices(AIR_UNIT)[0],cell=shipDevices(SHIP_CELL)[0];
  const read=()=>cabinLevels(shipSystems());
  assert.deepEqual(read().fans,[fan]);
  const vent=gridSide(cabinCell(),0,true);
  assert.equal(details.attach(vent,panelKit('board')),'');
  assert.equal(read().fans.length,0);details.take(vent);
  assert.deepEqual(read().fans,[fan]);
  vessel.pump=false;
  for(const [air,energy,level] of [[20.1,60.1,0],[20,60,1],[10,30,2],[0,0,2]]){
    vessel.oxygen=air;cell.charge=energy;
    const s=read();assert.equal(s.oxygen,level);assert.equal(s.power,level);assert.equal(s.fans.length,0);
  }
  vessel.pump=true;
  assert.equal(read().fans.length,0);assert.equal(read().oxygen,2);
  cell.charge=1;
  assert.deepEqual(read().fans,[fan]);assert.equal(read().oxygen,0);assert.equal(read().power,2);
  vessel.isolated=false;poweredLoads.add(cell.key);
  assert.equal(read().power,0);
  vessel.isolated=true;assert.equal(read().power,2);
});

testGame('Cabin audio: simultaneous warnings take turns, accelerate and reset after recovery',()=>{
  const timer={gap:0,oxygen:0,power:0};
  const advance=(level,n)=>{
    const cues=[];
    for(let i=0;i<n;i++){
      const name=nextCabinAlarm(timer,{oxygen:level,power:level},.05);
      if(name)cues.push([i,name]);
    }
    for(let i=1;i<cues.length;i++)assert(cues[i][0]-cues[i-1][0]>=17);
    return cues.map(c=>c[1]);
  };
  const pair=['oxygen','power'];
  assert.deepEqual(advance(1,100),pair);
  assert.deepEqual(advance(0,20),[]);
  assert.deepEqual(advance(2,120),[...pair,...pair,...pair]);
  assert.deepEqual(advance(0,150),[]);
  assert.equal(nextCabinAlarm(timer,{oxygen:0,power:1},.05),'power');
});

testGame('Cabin audio: a single moving blower, paired and blocked hatches, one leak per pressure loss',()=>{
  free=true;Object.assign(player,{x:65.5,y:45,z:86.5});
  assert.equal(buildSkiff(),'');tickVessel(20);vessel.isolated=true;
  const param=()=>({setTargetAtTime(x){this.value=x;}});
  const node=()=>({gain:param(),pan:param(),frequency:param(),Q:{},connect(){}});
  const starts=[];
  audioContext={currentTime:0,createGain:node,createBiquadFilter:node,createStereoPanner:node,
    createBufferSource:()=>({...node(),playbackRate:param(),start(){
      starts.push([...effectBuffers].find(([k,b])=>b===this.buffer)[0]);
    },stop(){}}),
    createBuffer:(c,n,r)=>{const w=new Float32Array(n);return {duration:n/r,getChannelData:()=>w};}};
  effectsGain=node();settings.audio=true;settings.soundVolume=80;
  const hear=()=>tickCabinSounds(.05,eyePos(),player.yaw,false);
  const fan=shipDevices(AIR_UNIT)[0];
  hear();const spin=cabinVoices.get(fan);
  assert.equal(beginPilot(),'');assert.equal(steerVessel(.3,0,0,1),'');hear();
  assert.equal(spin,cabinVoices.get(fan));assert.deepEqual(starts,['cabin/blower']);
  const pair=cabinHatches()[0];
  assert(toggleHatch(pair));assert.equal(starts.length,1);
  endPilot();assert.equal(toggleHatch(pair),'');hear();lifeStep(.1);lifeStep(.1);
  const plume=cabinVoices.get('leak');
  assert.equal(vessel.oxygen,0);assert(!cabinVoices.has(fan));
  assert.deepEqual(starts,['cabin/blower','cabin/hatchOpen','cabin/leak']);
  player.z=87;assert.equal(toggleHatch(pair),bodyError);assert.equal(starts.length,3);
  player.z=86.5;assert.equal(toggleHatch(pair),'');assert.equal(starts.at(-1),'cabin/hatchClose');
  assert(!cabinVoices.has('leak'));
  assert.equal(toggleHatch(pair),'');assert.equal(starts.at(-1),'cabin/hatchOpen');
  assert.equal(toggleHatch(pair),'');lifeStep(1);hear();
  assert(cabinVoices.get(fan).speed>spin.speed);
  assert.equal(changePass(pair[0],'person'),'');assert.equal(starts.at(-1),'cabin/hatchOpen');
  lifeStep(.1);hear();
  assert.equal(starts.filter(k=>k==='cabin/leak').length,2);
  assert(cabinVoices.get('leak').volume<plume.volume);
  assert(cabinVoices.get('leak').speed>plume.speed);
  player.x+=6;hear();assert.equal(cabinVoices.size,0);
});

testGame('Cabin audio: opening an interior hatch preserves the supply of a sealed room',()=>{
  free=true;Object.assign(player,{x:65.5,y:45,z:86.5});
  assert.equal(buildSkiff(),'');tickVessel(20);
  const [x,y,z]=cabinCell();
  for(const dy of [0,1])setBlock(x,y+dy,z+1,PANE);
  assert.equal(toggleHatch(cabinHatches()[0]),'');
  assert(shipSystems().room.sealed);assert.equal(vessel.oxygen,100);
});

testGame('Cabin audio: six distinct finite samples are cached and bounded',()=>{
  const ctx={createBuffer:(c,n,r)=>{
    assert.equal(c,1);assert.equal(r,24000);
    const wave=new Float32Array(n);return {getChannelData:()=>wave};
  }};
  const waves=new Set();
  for(const name of ['blower','leak','hatchOpen','hatchClose','oxygen','power']){
    const b=cabinSample(ctx,name),w=b.getChannelData(0);
    assert.equal(b,cabinSample(ctx,name));
    assert(w.every(x=>Number.isFinite(x)&&Math.abs(x)<=1)&&w.some(x=>Math.abs(x)>.8),name);
    waves.add(Buffer.from(w.buffer).toString('base64'));
  }
  assert.equal(waves.size,6);
});

testGame('Survival: one dry meter costs 1 HP/s from the crossing, two cost 2, and meals enable recovery',()=>{
  assert.deepEqual([player.hp,player.water,player.food,player.level,player.xp],[100,100,100,1,0]);
  advanceSurvival(600);
  assert.equal(player.hp,100);assert.equal(player.water,0);assert(Math.abs(player.food-100/3)<1e-8);
  advanceSurvival(2);assert.equal(player.hp,98);
  player.food=1;advanceSurvival(10);assert.equal(player.hp,87);
  advanceSurvival(5);assert.equal(player.hp,77);
  replenish({water:120,food:105});assert.equal(player.food,100);assert.equal(player.water,100);
  advanceSurvival(4);assert.equal(player.hp,78);
  player.hp=50;player.water=1;player.food=1;
  for(let i=0;i<1200;i++)advanceSurvival(.01);
  assert(Math.abs(player.hp-41)<1e-7);
  assert(storeGame());restoreGame();assert(Math.abs(player.hp-41)<1e-7);
  assert.equal(player.water,0);assert.equal(player.food,0);
});

testGame('Survival: exhaustion returns home once, retaining inventory and advancement, even in flight',()=>{
  free=true;Object.assign(player,{x:65.5,y:45,z:86.5});
  assert.equal(buildSkiff(),'');tickVessel(20);vessel.isolated=true;
  assert.equal(beginPilot(),'');free=false;
  awardXP(9);const inv=inventory.slice();
  Object.assign(player,{water:0,food:60,hp:1});
  assert(advanceSurvival(1));assert(!vessel.flying&&!player.fly);
  assert.deepEqual([player.hp,player.water,player.food,player.level,player.xp],[101,50,50,2,1]);
  assert.deepEqual(inventory,inv);assert.equal(player.x,spawn.x);
  assert(!advanceSurvival(.1));assert(player.water<50);
});

testGame('Survival: water, drinks, tea sets, berries and sushi use real stock or nearby fresh water',()=>{
  Object.assign(player,{water:0,food:0,x:65.5,y:45,z:86.5,pitch:-.55,yaw:0});
  assert(!drinkFromWorld());put(65,45,84,WATER);
  assert(drinkFromWorld());assert.equal(player.water,40);
  put(65,45,85,ROCK);assert(!drinkFromWorld());put(65,45,85,AIR);
  setBlock(65,45,84,WATER);assert(!drinkFromWorld());
  inventory[RAIN_JAR]=1;assert(consumeSupply(RAIN_JAR));assert(!consumeSupply(RAIN_JAR));
  assert.equal(player.water,90);assert(!inventory[RAIN_JAR]);
  assert(consumeSupply(age.bread));assert.equal(player.food,35);assert(mealActive('speed'));
  inventory[BERRY]=1;assert(consumeSupply(BERRY));
  assert.equal(player.food,47);assert.equal(player.water,98);
  inventory[COOKIE]=1;assert(serveTea(age.teaCup,COOKIE));
  assert.equal(player.water,100);assert.equal(player.food,72);
  const o=foodActors.find(o=>!o.tofu);assert(beginBite(o));
  assert(advanceBite(biteSeconds,o));assert.equal(player.food,97);
  assert(Object.keys(dishes).every(k=>nutrition(+k)));
  player.food=0;player.water=0;inventory[SOUP]=1;
  assert(eatDish(SOUP));assert.equal(player.food,32);assert.equal(player.water,28);
});

testGame('Survival: creative mode freezes needs, HP, XP, and restores separate hotbars across reloads',()=>{
  equip(WOOD);const slots=belt.slice(),active=chosen,stock=inventory.slice();
  advanceSurvival(180);hurtPlayer(14);awardXP(6);
  setGameMode(true);assert(toggleFlight());equip(LIGHT);assert.equal(place({adj:[63,26,86]}),'');
  advanceSurvival(3600);hurtPlayer(999);awardXP(500);assert(!consumeSupply(age.bread));
  assert.deepEqual([player.hp,player.water,player.food,player.xp],[86,70,80,6]);
  assert.deepEqual(inventory,stock);
  assert(storeGame());restoreGame();assert(free&&player.fly);assert.equal(belt[chosen],LIGHT);
  setGameMode(false);assert(!player.fly);assert(!toggleFlight());
  assert.deepEqual(belt,slots);assert.equal(chosen,active);assert.equal(get(63,26,86),LIGHT);
  assert(storeGame());restoreGame();assert(!free&&!player.fly);
  setGameMode(true);assert.equal(belt[chosen],LIGHT);
  for(const id of itemIds.filter(i=>solid(i)&&!isTool(i)&&!wearable(i)&&!isDish(i))){
    assert(bindSlot(id,chosen));assert.equal(place({adj:[63,46,86]}),'',materials[id][0]);
    setBlock(63,46,86,AIR);
  }
  assert.deepEqual(inventory,stock);
});

testGame('Survival: old and malformed save fields are normalized and worlds never share vitals',()=>{
  assert(storeGame());
  const old=JSON.parse(localStorage.getItem(worldKey()));
  delete old.gameMode;delete old.growthVersion;old.free=false;old.earned=true;old.player.fly=true;
  for(const k of ['hp','water','food','level','xp'])delete old.player[k];
  localStorage.setItem(worldKey(),JSON.stringify(old));restoreGame();
  assert.deepEqual([free,player.fly,player.hp,player.water,player.food,player.level,player.xp],[false,false,100,100,100,1,0]);
  old.free=true;Object.assign(old.player,{hp:420,food:2,water:-1,level:10001,xp:8000});
  localStorage.setItem(worldKey(),JSON.stringify(old));restoreGame();
  assert.deepEqual([free,player.fly,player.hp,player.water,player.food,player.level,player.xp],[true,true,10098,0,2,9999,0]);
  restoreGame({version:2,seed:365});
  assert.deepEqual([player.water,player.food,player.level,free,player.fly],[100,100,1,false,false]);
});

testGame('Survival: mining never awards XP, overflow carries, and progress stops at 9999',()=>{
  const h={x:64,y:25,z:88,id:get(64,25,88)};
  const price=workCost(AIR,h.id);
  assert(workCell(AIR,h));assert.equal(player.xp,0);
  assert.equal(installBlock([h.x,h.y,h.z],h.id),'');
  assert(workCell(AIR,h));assert.equal(player.xp,0);
  assert(!workCell(AIR,h));assert.equal(player.xp,0);
  assert.equal(attackPower(1),1);awardXP(nextLevel(1)+nextLevel(2)+7);
  assert.equal(player.level,3);assert.equal(player.xp,7);
  assert.equal(attackPower(1),1);assert(workCost(AIR,h.id).ms<price.ms);
  player.level=9998;awardXP(90000);awardXP(3000);
  assert.equal(player.level,9999);assert.equal(player.xp,0);assert(storeGame());
  restoreGame();assert.equal(player.level,9999);assert.equal(player.xp,0);
});

testGame('Survival: identical power produces different times through target resistances and action attributes',()=>{
  const pick=workCost(PICK,ROCK),shovel=workCost(SPADE,ROCK);
  assert.equal(pick.power,40);assert.equal(pick.power,shovel.power);
  assert.notEqual(pick.shape,shovel.shape);assert.equal(pick.resist,0);assert.equal(shovel.resist,86);
  assert.equal(shovel.effective,5.6);assert(pick.ms<shovel.ms);
  assert(workCost(PICK,SOIL).ms>workCost(SPADE,SOIL).ms);
  assert(workCost(AIR,ROCK).resist>workCost(AIR,LEAF).resist);
  assert(blockPower(PICK).power>blockPower(AIR).power);
  assert(handAttack(age.stoneSword)>handAttack(AIR));
  for(const id of Object.keys(workTools).map(Number)){
    for(const m of [LOG,SOIL,ROCK,LEAF,PANE]){
      const cost=workCost(id,m);assert(cost.effective>0&&cost.ms>0&&cost.wear>0);
    }
  }
});

testGame('Survival: aimed hand attacks obey cover, cooldown, wear and animal bonds',()=>{
  foodActors.length=herd.length=0;
  Object.assign(player,{x:65.5,y:45,z:86.5,pitch:-.55,yaw:0});
  const a=stockAnimal(0,[65,45,84]);herd.push(a);
  assert.equal(handTarget(aim()),a);
  put(65,46,85,ROCK);assert(!handTarget(aim()));put(65,46,85,AIR);
  a.bond=1;assert(!handTarget(aim()));assert(!handStrike(a));a.bond=0;
  const hp=a.hp;assert(handStrike(a));assert.equal(a.hp,hp-1);assert(!handStrike(a));
  tickCounters(1);inventory[PICK]=1;equip(PICK);
  const life=toolLife(PICK);assert(handStrike(a));assert.equal(toolLife(PICK),life-1);
  assert(a.gone);assert.equal(player.xp,hp);
  const boar=stockAnimal(1,[65,45,84]);herd.push(boar);boar.counter=.1;
  tickCounters(.2);assert.equal(player.hp,88);
  inventory[LEATHER_COAT]=1;equip(LEATHER_COAT);boar.counter=.1;tickCounters(.2);
  assert(player.hp>76&&player.hp<88);
});

testGame('Progression: every one of 9998 levels adds HP, powers advance on milestones and the XP curve is bounded',()=>{
  let total=0;
  const checkpoints={10:104,100:1740,1000:23948,9999:307194};
  player.hp=75;
  for(let level=1;level<MAX_LEVEL;level++){
    assert.equal(player.level,level);
    const before=maxHP(),need=nextLevel(level);
    assert(need>=8&&need<=34);
    awardXP(need-1);assert.equal(player.level,level);
    awardXP(1);total+=need;
    assert.equal(maxHP(),before+1);assert.equal(player.hp,maxHP()-25);
    assert.equal(player.xp,0);
    if(checkpoints[player.level])assert.equal(total,checkpoints[player.level]);
    assert.equal(attackPower(1),1+[5,25,125,625,3125].filter(n=>player.level>=n).length);
    assert.equal(blockPower(AIR).power,10+Math.floor(Math.log2(player.level)));
  }
  assert.equal(maxHP(),10098);assert.equal(attackPower(1),6);assert.equal(blockPower(AIR).power,23);
  player.food=player.water=0;player.hp=maxHP();
  advanceSurvival(10);assert(Math.abs(player.hp-.8*maxHP())<1e-6);
  assert(advanceSurvival(40));assert.equal(player.hp,maxHP());
});

testGame('Progression: only fatal hits grant XP, once per creature, with overflow and no creative rewards',()=>{
  const a=stockAnimal(0,[65,45,84]);
  hunt(a,1);assert.equal(player.xp,0);
  hunt(a,3);assert.equal(player.xp,4);hunt(a,8);assert.equal(player.xp,4);
  const b={beast:{hp:8,loot:BONE,name:'テスト'},species:0,hp:8,key:345};
  repelBeast(b,7);assert.equal(player.xp,4);
  repelBeast(b,1);repelBeast(b,1);
  assert.deepEqual([player.level,player.xp,player.hp],[3,6,102]);
  const pet=stockAnimal(1,[63,45,84]);pet.bond=1;hunt(pet,10);
  setGameMode(true);hunt(stockAnimal(0,[65,45,84]),10);repelBeast({...b,key:456,gone:false,hp:1},9);
  setGameMode(false);assert.deepEqual([player.level,player.xp],[3,6]);
});

testGame('Progression: crafting, farming, gathering, fishing and catching bugs are not kills',()=>{
  for(const [id,n] of recipes[0][2])inventory[id]=n;
  assert(make(recipes[0]));
  const h={x:60,y:45,z:84,id:SOIL,adj:[60,46,84]};
  setBlock(60,45,84,SOIL);inventory[WHEAT]=1;sow(h,WHEAT);tickCrops(120);
  assert.match(harvest(h),/収穫/);
  const bug={key:1,bug:true,id:nature.bugs[0]},berry={key:2,id:BERRY},net=catchSets.bugNet.ids[0];
  field.patches.push(bug,berry);inventory[net]=1;equip(net);
  assert.match(collectSample(bug,net),/捕獲/);collectSample(bug,net);
  assert.equal(practice.bugNet,1);assert.match(collectSample(berry),/採集/);
  Object.assign(player,{x:64.5,y:45,z:88.5,pitch:-.14,yaw:0});setBlock(64,45,84,WATER);
  inventory[age.synthFishNet]=1;equip(age.synthFishNet);useNewTool(heldTool());
  assert.equal(practice.fishNet,1);assert.equal(inventory[FISH],6);
  assert.deepEqual([player.level,player.xp],[1,0]);
});

testGame('Mastery: one use per completed command, no previews, failed attempts, auto training or creative bypass rewards',()=>{
  Object.assign(player,{y:43,x:60.5,z:80.5,yaw:0,pitch:0});
  inventory[PICK]=3;equip(PICK);
  const h={x:60,y:44,z:79,id:OBSIDIAN,adj:[60,44,80]},life=toolLife(PICK);
  put(60,44,79,OBSIDIAN);
  assert.match(planTool(h).hint,/あと9回/);
  assert(!dig({...h,id:ROCK}));assert(!workCell(PICK,h));assert(!applyTool(h).changed.length);
  assert.equal(toolLife(PICK),life);assert.equal(practice.pick,undefined);
  const machine={x:60,y:45,z:79,depth:8};
  assert.match(drillTarget(machine).reason,/熟練/);
  for(let i=0;i<8;i++){
    put(60,44,79,ROCK);assert(workCell(PICK,{...h,id:ROCK}));
  }
  changes.delete(index(60,44,79)); // Simulate fresh natural rock in the same test lane.
  put(60,44,79,OBSIDIAN);assert(!dig(h));assert.match(masteryBarrier(PICK,OBSIDIAN),/あと1回/);
  for(let z=76;z<=78;z++)put(60,44,z,z===76?OBSIDIAN:ROCK);
  const row={...h,z:78,id:ROCK,adj:[60,44,79]};
  assert.equal(planTool(row).cells.length,2);
  assert.equal(applyTool(row).changed.length,2);assert.equal(practice.pick,9);
  assert.equal(get(60,44,76),OBSIDIAN);assert(!masteryBarrier(STONE_PICK,OBSIDIAN));
  assert(masteryBarrier(HORN_PICK,OBSIDIAN));assert(masteryBarrier(AIR,OBSIDIAN));
  assert.equal(drillTarget(machine).id,OBSIDIAN);assert.equal(practice.pick,9);
  assert(workCell(PICK,h));assert.equal(practice.pick,10);
  assert.equal(player.xp,0);setGameMode(true);equip(PICK);
  put(60,44,79,METEOR);assert(workCell(PICK,{...h,id:METEOR}));
  assert.equal(practice.pick,10);assert.equal(useRate(PICK),1);setGameMode(false);
  assert(masteryBarrier(PICK,METEOR));
});

testGame('Mastery: all gates open at the stated rank, initial materials stay accessible and speed gains are modest',()=>{
  for(const id of [ROCK,IRON_ORE,LOG,GRASS,SOIL])assert(!masteryBarrier(AIR,id));
  assert.equal(masteryLocks.size,17);
  for(const [id,[key,rank]] of masteryLocks){
    const tool=key==='pick'?STONE_PICK:AXE;
    assert(miningMaterials[tool].includes(id));assert(workCost(tool,id).fit);
    practice[key]=rank**2-1;assert(masteryBarrier(tool,id));assert(masteryBarrier(0,id,true));
    recordUse(tool);assert(!masteryBarrier(tool,id));assert(!masteryBarrier(0,id,true));
    assert(masteryBarrier(AIR,id));assert(masteryBarrier(SPADE,id));
  }
  loadPractice(null);const start=workCost(STONE_PICK,ROCK);
  for(let i=0;i<3000;i++)recordUse(STEEL_PICK);
  const end=workCost(STONE_PICK,ROCK);
  assert.equal(practice.pick,2500);assert.equal(useRate(PICK),1.05);assert.equal(useRate(AXE),1);
  assert.equal(end.power,start.power);assert.equal(end.wear,start.wear);
  assert(end.ms<start.ms&&Math.abs(start.ms/end.ms-1.05)<.003);
});

testGame('Progression: legacy saves scale once, mastery is bounded, saved and independent per world',()=>{
  assert(storeGame());const save=JSON.parse(localStorage.getItem(worldKey()));
  delete save.growthVersion;Object.assign(save.player,{hp:50,level:5,xp:30});
  localStorage.setItem(worldKey(),JSON.stringify(save));restoreGame();
  assert.deepEqual([player.hp,player.level,player.xp],[52,5,6]);
  loadPractice({fake:19,pick:4,axe:999999,rod:-1,hoe:1.2});recordUse(STONE_PICK);
  assert(storeGame());restoreGame();
  assert.deepEqual([player.hp,player.level,player.xp],[52,5,6]);
  assert.deepEqual({...practice},{pick:5,axe:2500});
  restoreGame({version:2,seed:4242});
  assert.equal(maxHP(),100);assert.deepEqual({...practice},{});
});

testGame('Civilizations: v15 native deposits, landing pads, distant keys and edits survive eviction and saves',()=>{
  const world={version:15,seed:173,density:75,span:64};restoreGame(world);
  assert.deepEqual(parseWorldKey(worldKey()),world);assert.equal(planet.bodies.length,8);
  assert.equal(itemIds.length,860+2*818+18);
  const keys=new Set();
  for(const body of [6,7]){
    const w=civilizations.worlds[body],b=planet.bodies[body];
    assert.equal(w.ids.length,818);assert.equal(w.blocks.length,559);assert.equal(w.raw.length,206);
    assert.equal(w.recipes.length,612);assert.equal(b.hubs.length,17);
    assert.equal(w.ids.filter(solid).length,559);assert(w.ids.every(collectible));
    assert.equal(Math.max(...w.recipes.map(d=>d.depth)),20);
    assert.equal(planet.exploration.places.filter(s=>s.body===body).length,17);
    for(const hub of b.hubs){
      const s=w.schools[hub.school];
      assert.equal(planet.profile(hub.x,hub.z).kind,s.zone);
      assert.equal(get(hub.x+11,hub.h+2,hub.z+11),w.common[0]);
      assert.equal(get(hub.x+11,hub.h+3,hub.z+10),w.common[1]);
      s.raw.forEach((id,n)=>{
        const [i,j]=planet.realms.offsetFor(n);
        assert.equal(get(hub.x+i,hub.h+1,hub.z+j),id);
      });
    }
    assert(realmLanding(body));assert.equal(planet.zone(player.x),body);
    assert(!collides(player.x,player.y,player.z));assert(Number.isFinite(climateAt(player.x,player.y,player.z).temp));
    for(const u of [0,512,1023])for(const z of [0,512,1023]){
      const xyz=[body*1280+u,49,z],k=index(...xyz);
      assert(validKey(k)&&!keys.has(k));keys.add(k);assert.deepEqual(cellAt(k),xyz);
      setBlock(...xyz,w.blocks.at(-1));
    }
  }
  assert(storeGame());restoreGame();
  for(const k of keys)assert.equal(blockAt(k),civilizations.worlds[planet.zone(cellAt(k)[0])].blocks.at(-1));
  assert.equal(planet.zone(player.x),7);
  realmProgress.origin=6;assert(storeGame());restoreGame();goHome();
  assert.equal(planet.zone(player.x),6);
  restoreGame({version:14,seed:173});assert.equal(realmProgress.origin,0);assert.equal(planet.bodies.length,6);assert.equal(itemIds.length,860);
  assert.equal(realmFixtures.size,0);assert.equal(farWidth,8192);
});

testGame('Civilizations: 1224 real orders are reachable from native materials, with station, power and research checks',()=>{
  restoreGame({version:15,seed:4321,span:32,density:0});
  for(const w of Object.values(civilizations.worlds)){
    const reached=new Set(w.raw);
    for(const s of w.schools){
      assert(realmLanding(w.body,s.index));const b=planet.bodies[w.body].hubs[s.index];
      for(const id of s.made){
        const d=civilItem(id);assert(d.cost.every(([k])=>reached.has(k)));
        assert(d.requires.every(k=>reached.has(k)));
        assert(!d.station||reached.has(d.station));
        for(const [k,n] of d.cost)inventory[k]=n;
        if(d.power){
          realmProgress.power[w.body]=0;
          assert.match(realmCraft(id),/不足/);
          for(const [k,n] of d.cost)assert.equal(inventory[k],n);
        }
        realmProgress.power[w.body]=100;
        const spec=localProcess(d),runes=realmProgress.workshops.runes;
        const refund=d.magic&&spec&&runes[spec[0]]===3?3:0;
        const prior=inventory[id];assert.equal(fieldOrder(id),'',d.name);
        assert.equal(inventory[id],prior+d.output);
        for(const [k] of d.cost)assert.equal(inventory[k],0);
        assert.equal(realmProgress.power[w.body],Math.min(100,100-d.power+refund));
        reached.add(id);
        if(d.slot===6){
          const p=[b.x+1,b.h+1,b.z+12];
          assert.match(orderProblem(s.made[14]),/設置/);
          assert.equal(installBlock(p,id),'');assert(nearFixture(t=>t.id===id));
        }
      }
    }
    assert.equal(reached.size,818);
  }
  assert.equal(realmProgress.learned.size,1224);assert.equal(player.xp,0);
  assert(storeGame());restoreGame();assert.equal(realmProgress.learned.size,1224);assert.equal(realmFixtures.size,34);
  assert.match(orderProblem(civilizations.worlds[6].recipes[0].id),/現地/);
  restoreGame(null);assert.equal(realmProgress.learned.size,0);
});

testGame('Civilizations: distinct power economies, live station removal, portal, meals, spells and creative mode',()=>{
  restoreGame({version:15,seed:81});const p=realmProgress;
  const magic=civilizations.worlds[6],tech=civilizations.worlds[7];
  assert(realmLanding(6));
  const [s]=magic.schools;
  p.power[6]=0;realmCycle(5);assert(p.power[6]>0);
  p.power[7]=0;
  inventory[s.made[31]]=1;const before=inventory[s.raw[0]];
  assert.equal(consumeCivil(s.made[31]),'');assert.equal(inventory[s.raw[0]],before+3);
  assert(consumeCivil(s.made[31]));
  const gate=magic.schools[16].made[35],b=planet.bodies[6].hubs[0];
  assert.match(orderProblem(gate),/先に/);
  const h={x:b.x,y:b.h+1,z:b.z+12,id:gate};setBlock(h.x,h.y,h.z,h.id);
  p.power[6]=50;assert.equal(activateCivil(h),'');assert.equal(planet.zone(player.x),7);
  assert.equal(blockAt(p.returnGate),gate);assert.equal(p.power[6],35);
  const t=tech.schools[0],c=planet.bodies[7].hubs[0];
  realmCycle(25);assert.equal(p.power[7],0);
  inventory[t.made[18]]=1;assert.equal(consumeCivil(t.made[18]),'');assert.equal(p.power[7],40);
  player.water=18;player.food=0;inventory[t.made[19]]=1;assert.equal(consumeCivil(t.made[19]),'');
  assert.equal(player.water,53);assert.equal(player.food,40);
  const place=id=>setBlock(c.x,c.h+1,c.z+12,id);
  inventory[t.made[31]]=1;assert.match(consumeCivil(t.made[31]),/端末/);
  place(t.made[26]);assert.equal(consumeCivil(t.made[31]),'');
  place(t.made[28]);realmCycle(6);assert(p.power[7]>40);
  place(AIR);const charge=p.power[7];realmCycle(5);assert.equal(p.power[7],charge);
  const inv=inventory.slice();setGameMode(true);assert.equal(realmCraft(t.made[35]),'');
  assert.equal(heldTool(),0);assert.equal(belt[chosen],t.made[35]);setGameMode(false);
  assert.deepEqual(inventory,inv);assert.equal(p.learned.size,0);
});

testGame('Civilizations: both v15 planets support a real orbital landing, saved route and return',()=>{
  for(const body of [6,7]){
    restoreGame({version:15,seed:123+body,span:64,density:40});free=true;
    assert.equal(buildSkiff(),'');const origin=cabinCell();tickVessel(20);assert.equal(beginAscent(),'');
    for(let k=0;k<100&&vessel.ascending;k++)steerVessel(.3,0,0,0);
    addPropellant(shipDevices(THRUSTER)[0],6);vessel.boost=false;assert.equal(jumpWorld(body),'');
    assert.equal(planet.zone(player.x),body);assert(checkCabin().sealed);assert(validRoute(vessel.route));
    endPilot(true);assert(storeGame());restoreGame();assert.equal(resumeReturn(),'');
    for(let k=0;k<100&&vessel.returning;k++)steerVessel(.6,0,0,0);
    assert.deepEqual(cabinCell(),origin);assert(!vessel.flying);
  }
});

testGame('Civilizations: altar growth prefers night, assembly batches pause on missing power, inputs or station',()=>{
  restoreGame({version:15,seed:612});const p=realmProgress;
  assert(realmLanding(6));
  const b=planet.bodies[6].hubs[0],s=realmHere().schools[0];
  const pos=[b.x,b.h+1,b.z+12],raw=s.raw[1],at=(i,j)=>[pos[0]+i,pos[1],pos[2]+j];
  inventory[raw]=3;
  assert(bloomCrystal(raw));assert.equal(inventory[raw],3);
  setBlock(...pos,s.made[6]);setHour(22,true);
  assert.equal(bloomCrystal(raw),'');assert.equal(p.power[6],28);assert.equal(inventory[raw],2);
  for(const pair of [[1,0],[-1,0],[0,-1]])assert.equal(get(...at(...pair)),raw);
  assert.equal(get(...at(0,1)),AIR);assert(bloomCrystal(raw));assert.equal(p.power[6],28);
  assert(storeGame());restoreGame();assert.equal(get(...at(1,0)),raw);
  for(const pair of [[1,0],[-1,0],[0,-1]])setBlock(...at(...pair),AIR);
  setHour(11,true);assert.equal(bloomCrystal(raw),'');assert.equal(get(...at(0,-1)),AIR);
  assert(realmLanding(7));const c=planet.bodies[7].hubs[0],t=realmHere().schools[0];
  const desk=[c.x,c.h+1,c.z+12],m=t.made[0],r=t.raw[0];
  setBlock(...desk,t.made[6]);inventory[r]=2;
  assert(startAssembly(m));assert.equal(fieldOrder(m),'');assert.equal(startAssembly(m),'');
  assert(startAssembly(m));realmCycle(1);assert(storeGame());restoreGame();realmCycle(1);
  assert.equal(inventory[m],6);assert.equal(p.job.left,4);assert.equal(p.power[7],39);
  realmCycle(10);assert.equal(p.job.left,4);
  inventory[r]=5;setBlock(...desk,AIR);realmCycle(10);assert.equal(inventory[r],5);
  setBlock(...desk,t.made[6]);p.power[7]=0;realmCycle(10);assert.equal(p.job.left,4);
  p.power[7]=4;setGameMode(true);realmCycle(10);assert.equal(p.job.left,4);setGameMode(false);
  realmCycle(8);assert.equal(p.job,null);assert.equal(p.power[7],0);assert.equal(inventory[m],18);
  assert.equal(inventory[r],1);assert.equal(player.xp,0);
  inventory[STONE_PICK]=1;inventory[t.raw[1]]=1;
  assert(wearStock(STONE_PICK,1000));assert(repairTool(STONE_PICK,true));
  assert.equal(inventory[STONE_PICK],1);assert.equal(inventory[r],0);assert.equal(inventory[t.raw[1]],0);
});

testGame('Civilizations: relay unlock, return route, power checks and local production forecast',()=>{
  restoreGame({version:15,seed:19,span:64,density:75});
  assert(startCivilization(7));
  const w=realmHere(),s=w.schools[0],p=realmProgress,m=s.made;
  assert.equal(civilForecast(s).next,m[0]);
  assert.equal(civilForecast(s).materialsNeeded.length,14);
  assert(civilForecast(w.schools.at(-1)).external.length>=16);
  const handle=()=>{
    const b=planet.bodies[7].hubs[localSchool()],h={x:b.x,y:b.h+1,z:b.z+11,id:m[30]};
    setBlock(h.x,h.y,h.z,h.id);
    return h;
  };
  const hit=handle();assert.match(activateCivil(hit),/開発/);
  assert.equal(p.power[7],40);assert.equal(localSchool(),0);
  p.learned.add(m[35]);p.power[7]=9;
  assert.match(activateCivil(hit),/電力/);assert.equal(p.power[7],9);
  p.power[7]=20;
  assert.equal(activateCivil(hit),'');assert.equal(localSchool(),1);
  assert.equal(activateCivil(handle()),'');assert.equal(localSchool(),0);
  assert.equal(p.power[7],0);assert.equal(inventory[STONE_PICK],1);
  assert(storeGame());assert(!startCivilization(6));assert.equal(localSchool(),0);
});

const playCivilization=require('./civilization-run.cjs');
for(const body of [6,7]){
  const seed=Number(process.env.PIXELION_SEED??173);
  const travel=process.env.PIXELION_WALK==='1'?'foot':'relay';
  testGame('Civilizations: full survival campaign '+body+' / '+seed+' / '+travel,
    playCivilization,{seed,travel,body,report:true});
}
testGame('Civilizations: finish both trees in one save across an interstellar transfer and restart',
  playCivilization,[
    {body:6,seed:42,travel:'relay',stay:true},
    {body:7,seed:42,travel:'relay',resume:true}
  ]);

testGame('Expedition: forecast preserves stock and includes oil, one shared generator and mother research',()=>{
  for(const seed of [42,173,667]){
    restoreGame({version:15,seed,span:64,density:75});
    const stock=inventory.slice(),plan=skiffPreparation();
    assert.equal(plan.jobs.get(CRUDE),4);assert.equal(plan.jobs.get(PROPELLANT),1);
    assert.equal(plan.jobs.get(WIND),1);assert.equal(plan.raw.get(MUD),16);
    for(const part of magitech.parts)assert(plan.jobs.has(part));
    assert.deepEqual(skiffPreparation().raw,plan.raw);assert.deepEqual(inventory,stock);
    assert.equal(magState.home.size,0);assert(!vessel);
    assert.match(buildSkiff(),/足りない材料/);assert.deepEqual(inventory,stock);
  }
});

testGame('Expedition: only open pond faces improve settling and the rpm bonus stays additive',()=>{
  restoreGame({version:15,seed:173,span:64,density:75});
  const tank={x:61,y:21,z:76,id:SETTLER},p=pointOf(tank);
  assert.equal(settlingRate(tank),1);
  tank.rpm=60;assert.equal(settlingRate(tank),2);tank.rpm=0;
  const east=gridSide(p,0,true),west=gridSide(p,0,false),north=gridSide(p,2,false);
  assert.equal(details.attach(east,panelKit('board')),'');assert.equal(settlingRate(tank),1);
  assert.equal(details.attach(west,panelKit('board')),'');assert.equal(settlingRate(tank),.5);
  assert.equal(details.attach(north,panelKit('board')),'');assert.equal(settlingRate(tank),0);
  details.panels.get(east).pass.water=true;assert.equal(settlingRate(tank),.5);
  details.panels.get(west).pass.water=true;assert.equal(settlingRate(tank),1);
  streams.add(index(...waterNext(p,2)));assert.equal(settlingRate(tank),.5);
});

testGame('Expedition: jump reserve is optional, persists, respects partial loads and excludes older worlds',()=>{
  // Isolated flight control test. The two campaigns below build and fuel their own ship.
  restoreGame({version:15,seed:173});free=true;
  assert.equal(buildSkiff(),'');tickVessel(12);
  const tank=shipDevices(THRUSTER)[0];addPropellant(tank,3);
  assert.equal(flightPlan(true).reserved,0);free=false;
  assert.equal(flightPlan(true).reserved,3);assert.equal(flightPlan(true).fuel,0);
  assert.equal(ascentInfo().transit,0);
  addPropellant(tank,5);
  const info=ascentInfo();
  assert.equal(info.transit,legEnergy);assert.equal(flightPlan(true).fuel,4);
  vessel.reserveFuel=false;assert.equal(flightPlan(true).fuel,8);
  assert(info.required>ascentInfo().required);
  assert(storeGame());restoreGame();assert(!keepJumpFuel());assert.equal(flightPlan(true).fuel,8);
  vessel.reserveFuel=true;vessel.boost=false;assert(storeGame());restoreGame();
  assert(keepJumpFuel());assert.equal(flightPlan(true).reserved,4);assert.equal(flightPlan(true).fuel,0);
  restoreGame({version:14,seed:174});assert(!keepJumpFuel());
});

testGame('Magitech: mother, ship, both native trees, return and complete all 18 in one survival save',
  ()=>playCivilization(magVoyage),[
    {body:6,seed:173,travel:'relay',stay:true,report:true},
    {body:7,seed:173,travel:'relay',stay:true,resume:true,report:true}
  ],[playCivilization,require('./magitech-run.cjs'),require('./launch-run.cjs')]);

testGame('Magitech: store even the standard starter inventory and reach the three-world gate from an empty pack',
  ()=>playCivilization(magVoyage),[
    {body:6,seed:173,travel:'relay',stay:true,bare:true,report:true},
    {body:7,seed:173,travel:'relay',stay:true,bare:true,resume:true,report:true}
  ],[playCivilization,require('./magitech-run.cjs'),require('./launch-run.cjs')]);

testGame('Magitech: start on Geas with no fixtures, finish Lumina and survey home to open the gate',
  ()=>playCivilization(magVoyage),[
    {body:7,seed:173,travel:'relay',stay:true,colony:true},
    {body:6,seed:173,travel:'relay',stay:true,colony:true,resume:true}
  ],[playCivilization,require('./magitech-run.cjs')]);

testGame('Magitech: every branch draws from all three worlds, all costs and prerequisite failures are atomic',()=>{
  restoreGame({version:15,seed:67,span:64,density:75});
  const m=magitech,p=realmProgress,origins=new Map(),site=[65,26,90];
  assert.equal(m.ids.length,18);assert.equal(m.blocks.length,8);
  assert.equal(new Set(itemIds.map(id=>materials[id][0])).size,new Set(itemIds.slice(0,860).map(id=>materials[id][0])).size+1654);
  for(const id of m.ids){
    const d=magItem(id);assert(collectible(id)&&solid(id)===d.block);
    const sources=new Set();
    for(const [k,n] of d.cost){
      assert(k<id&&n>0);
      for(const b of origins.get(k)||[civilItem(k)?.body||0])sources.add(b);
      if(civilItem(k)||magItem(k)||m.parts.has(k))assert(d.requires.includes(k));
    }
    assert.deepEqual([...sources].sort(),[0,6,7]);origins.set(id,sources);
    assert(d.requires.every(k=>k<id));
    for(const k of d.requires){
      if(civilItem(k))p.learned.add(k);else if(!magItem(k))magState.home.add(k);
    }
    for(const [k,n] of d.cost)inventory[k]=n;
    p.power[6]=p.power[7]=50;
    const fail=()=>{
      const state=JSON.stringify([inventory,saveRealms(),belt,chosen]);
      assert(magCraft(id));assert.equal(JSON.stringify([inventory,saveRealms(),belt,chosen]),state);
    };
    for(const [k,n] of d.cost){inventory[k]--;fail();inventory[k]++;}
    for(const k of d.requires){
      const set=civilItem(k)?p.learned:magItem(k)?magState.learned:magState.home;
      assert(set.delete(k));fail();set.add(k);
    }
    if(d.station){
      setBlock(...site,AIR);fail();
      setBlock(75,26,90,m.bench);fail();
      setBlock(...site,m.bench);
    }
    if(d.energy)for(const b of [6,7]){p.power[b]=d.energy-.1;fail();p.power[b]=50;}
    setGameMode(true);fail();setGameMode(false);
    const held=inventory[id];
    assert.equal(magCraft(id),'');assert.equal(inventory[id],held+d.output);
    assert(d.cost.every(([k])=>inventory[k]===0));
    assert.equal(p.power[6],50-d.energy);assert.equal(p.power[7],50-d.energy);
    assert.equal(player.xp,0);
  }
});

testGame('Magitech: real mother-only learning, origin survey, migration and isolated legacy saves',()=>{
  restoreGame({version:15,seed:701,span:64,density:75});
  assert(startCivilization(7));
  const recipe=recipes.find(r=>r[0]===SWITCH);
  assert(make(recipe));assert(!magKnown(SWITCH));
  for(const id of magitech.finals){assert(!surveyTravel());realmProgress.learned.add(id);}
  assert(storeGame());const old=JSON.parse(localStorage.getItem(worldKey()));
  delete old.civil.magitech;old.inventory.length=magitech.ids[0];
  localStorage.setItem(worldKey(),JSON.stringify(old));restoreGame();
  assert(!magKnown(SWITCH));assert(magitech.ids.every(k=>!inventory[k]));
  assert(surveyTravel());assert.equal(planet.zone(player.x),0);
  setGameMode(true);assert(!make(recipe));assert(!magKnown(SWITCH));
  setGameMode(false);assert(make(recipe));assert(magKnown(SWITCH));assert(storeGame());restoreGame();
  assert(magKnown(SWITCH));assert(surveyTravel());assert.equal(realmHere().body,7);
  assert(surveyTravel());goHome();assert.equal(realmHere().body,7);
  loadMagitech({home:[99,'65',magitech.bench,SWITCH],learned:[-1,SWITCH,'2463'],returnKey:1});
  assert.deepEqual(saveMagitech(),{home:[SWITCH],learned:[],returnKey:null});
  restoreGame({version:14,seed:701,span:64,density:75});
  assert(!magKnown(SWITCH));assert.equal(itemIds.length,860);
  assert(magCraft(magitech.ids[0]));assert(!saveRealms());
});

testGame('Magitech: generator proximity, non-stacking, failed actions and star gate return safety',()=>{
  restoreGame({version:15,seed:173,span:64,density:75});
  const m=magitech,p=realmProgress,cell=[65,26,90],hit={x:65,y:26,z:90,id:m.motor};
  function install(id){setBlock(...cell,id);hit.id=id;magState.learned.add(id);}
  setBlock(...cell,m.motor);realmCycle(1);assert.equal(p.power[6],40);
  install(m.motor);setBlock(66,26,90,m.motor);
  realmCycle(1);assert.deepEqual(p.power,{6:44,7:44});
  setBlock(66,26,90,AIR);setBlock(...cell,AIR);realmCycle(1);assert.equal(p.power[6],44);
  install(m.garden);assert(useMagitech(hit));assert.equal(p.power[7],44);
  install(m.repair);assert(useMagitech(hit));
  install(m.charger);assert(useMagitech(hit));assert.equal(p.power[6],44);
  install(m.vault);assert.equal(useMagitech(hit),'');assert(useMagitech(hit));assert.equal(p.power[7],26);
  assert(!advanceSurvival(15));assert.equal(player.water,100);
  install(m.gate);assert(magTransit(hit,0));assert(magTransit(hit,4));
  p.power[6]=19;assert(magTransit(hit,6));assert.equal(p.power[7],26);
  p.power[6]=20;
  setBlock(...cell,AIR);assert(magTransit(hit,6));assert.equal(p.power[6],20);
  install(m.gate);assert.equal(magTransit(hit,6),'');assert.equal(p.power[6],0);
  assert.equal(p.power[7],6);assert(magTransit(hit,7));
  setBlock(...cell,AIR);assert(!magReturn());assert.equal(planet.zone(player.x),6);
  const hub=planet.bodies[6].hubs[0];
  const gate={x:hub.x,y:hub.h+1,z:hub.z+10,id:m.gate};
  setBlock(gate.x,gate.y,gate.z,m.gate);p.power[6]=p.power[7]=30;
  assert.equal(magTransit(gate,0),'');assert.equal(planet.zone(player.x),0);
  assert(magReturn());assert.equal(planet.zone(player.x),6);assert(!magReturn());
});

testGame('Town: six projects from initial holdings with harvest, cow, market and reload at every stage',
  ()=>runTown(),undefined,[require('./town-run.cjs')]);
testGame('Town: holding, disassembly, distance, machine installation and old save isolation',()=>{
  const v=village;
  assert.equal(v.ids.length,40);assert.equal(v.ids[0],2478);assert.equal(magitech.gate,2477);
  assert.deepEqual(v.groups.flatMap(([,ids])=>ids),v.ids);
  const p=[64,26,86],r=recipes.find(t=>t[0]===v.cheese);
  inventory[v.press]=inventory[v.milk]=1;
  assert(!canMake(r));setBlock(64,26,82,v.press);assert(!canMake(r));
  assert.equal(installBlock(p,v.press),'');assert(canMake(r));assert(townNearby(v.press));
  assert(dig({x:64,y:26,z:86}));assert(!canMake(r));
  assert.equal(installBlock(p,v.press),'');assert(make(r));assert.equal(inventory[v.cheese],2);
  assert(!make(r));assert.equal(inventory[v.milk],0);
  const machine={id:ASSEMBLER,x:64,y:26,z:87};
  assert(setOrder(machine,v.cheese));assert(receivePart(machine,v.milk));
  assert.equal(orderWait(machine),'');setBlock(...p,AIR);assert(orderWait(machine));
  setBlock(...p,v.barn);const k=index(...p);
  assert(transferStack(k,v.cheese,true,true));assert(!dig({x:64,y:26,z:86}));
  assert(storeGame());restoreGame();assert.equal(boxTotal(k),2);assert(townNearby(v.barn));
  assert(transferStack(k,v.cheese,false,true));assert(dig({x:64,y:26,z:86}));
  restoreGame({version:14,seed:531});assert(!townSites.size);assert.equal(town.stage,0);
  readTown({stage:99,orders:[-1,'2',Infinity]});assert.equal(town.stage,0);assert.equal(townDeliveries(),0);
  for(let i=4;i<6;i++){
    const spec=blueprint({kind:'house',theme:i});
    assert.equal(spec.theme,i);assert(buildThemes[i].slice(1).every(t=>buildMaterials.includes(t)));
    const plan=planBuild(spec,[54,50,72]);
    assert(plan.cells.some(c=>c.id===buildThemes[i][3]));assert(plan.cells.some(c=>c.id===buildThemes[i][5]));
  }
});
testGame('Town: transactions are atomic, respect creative and local services, and separate milk from soy',()=>{
  const v=village,act=(k,i)=>townExchange(townOffer(k,i)),cow=herd.find(a=>a.species===3);
  inventory[LEAF]=1;assert(feedStock(cow));assert(!collectStock(cow,true));assert(!cow.produce);
  inventory[v.pail]=1;assert(collectStock(cow,true));assert.equal(inventory[v.milk],2);
  assert.equal(inventory[MILK],0);assert(!collectStock(cow));assert(!collectStock(cow,true));
  tickHerd(45);assert(collectStock(cow));assert.equal(inventory[v.milk],2);
  setBlock(64,26,86,v.well);setBlock(65,26,86,v.board);
  assert(act('draw'));assert.equal(inventory[v.water],3);
  const p=townOffer('project');setBlock(65,26,86,AIR);assert(!townExchange(p));
  assert.equal(inventory[v.water],3);setBlock(65,26,86,v.board);
  free=true;assert(!act('draw'));assert(!townExchange(p));free=false;
  assert(townExchange(p));assert.equal(inventory[v.water],0);assert.equal(inventory[CURRENCY],2);
  assert(!townExchange(p));assert(!act('buy',0));assert(!act('order',1));
  player.water=15;assert(act('drink'));assert.equal(player.water,65);
  setBlock(63,26,86,v.bath);inventory[SOAP]=inventory[FUEL]=1;player.hp=55;
  assert(!act('bathe'));assert.equal(inventory[SOAP],1);assert(act('draw'));assert(act('bathe'));
  assert.equal(player.hp,95);assert.equal(inventory[SOAP],0);
  setBlock(63,26,87,v.inn);assert(!act('rest'));readTown({stage:4});assert(!act('rest'));
  inventory[CURRENCY]=3;assert(act('rest'));assert.equal(player.hp,100);assert.equal(inventory[CURRENCY],0);
  setBlock(64,26,87,v.stall);inventory[CURRENCY]=3;assert(act('buy',0));assert(!act('buy',0));
  assert.equal(inventory[WHEAT],2);assert.equal(inventory[CURRENCY],0);
  assert.equal(player.xp,0);
});

testGame('Skills: insight needs the right family and mastery, rolls once, persists bad luck and caps retries',()=>{
  const sword=age.woodSword,spear=age.steelSpear;
  assert.equal(skillBook.size,24);assert(!canBind(-101));assert(!tryInsight(sword,()=>0));
  assert(!tryInsight(PICK,()=>0));assert.equal(learnedSkills.size,0);
  practice.sword=1;practice.spear=1;
  assert(!tryInsight(sword,()=>.15));assert.equal(insightMisses.get(-101),1);
  practice.sword=9;
  assert.equal(tryInsight(sword,()=>.15).id,-101);assert(!tryInsight(sword,()=>0));
  assert.equal(learnedSkills.size,1);assert(!canBind(-102));assert(canBind(-101));
  assert(!tryInsight(spear,()=>.99));assert.equal(insightMisses.get(-201),1);
  assert(storeGame());restoreGame();
  assert.equal(insightMisses.get(-201),1);assert(learnedSkills.has(-101));assert(!newInsight);
  for(let i=0;i<10;i++)assert(!tryInsight(spear,()=>.99));
  assert.equal(tryInsight(spear,()=>.99).id,-201);
  practice.sword=16;assert.equal(tryInsight(sword,()=>0).id,-102);
  assert(!tryInsight(sword,()=>0));practice.sword=MAX_MASTERY**2;
  assert.equal(tryInsight(sword,()=>0).id,-103);
  assert.equal(learnedSkills.size,4);assert.equal(player.xp,0);
  for(const key of [-104,-105,-106,-107])assert.equal(tryInsight(sword,()=>0).id,key);
  assert(!tryInsight(sword,()=>0));assert.equal(learnedSkills.size,8);
});

testGame('Skills: training from starter wood, actual swings, cooldown, no double training or automatic skill binding',()=>{
  const id=age.woodSword;
  assert(make(recipes.find(r=>r[0]===id)));
  const initial=belt.slice(),start=toolLife(id);
  foodActors.length=herd.length=0;
  Object.assign(player,{x:64.5,y:45,z:88.5,yaw:0,pitch:0});
  assert.equal(aim(),null);assert.match(swingWeapon(id,null),/素振り/);
  assert.equal(practice.sword,1);assert.equal(toolLife(id),start);tickCounters(1);
  setBlock(64,46,86,TARGET);
  for(let n=2;n<=12&&!learnedSkills.size;n++){
    assert.match(useNewTool(id,aim()),/稽古/);assert.equal(practice.sword,n);
    assert(!useNewTool(id,aim()));assert.equal(practice.sword,n);
    tickCounters(1);
  }
  assert.deepEqual([...learnedSkills],[-101]);assert.equal(newInsight.name,'星斬り');
  assert.deepEqual(belt,initial);assert.equal(toolLife(id),start-practice.sword+1);assert.equal(player.xp,0);
  assert(bindSlot(-101,8));chosen=8;assert.equal(vacantSlot(),6);
  assert(useSlotSkill(aim()).ok);assert(!useSlotSkill(aim()).ok);
  assert.equal(chosen,8);assert.equal(belt[8],-101);assert.equal(get(64,46,86),TARGET);
  assert(storeGame());restoreGame();
  assert.equal(skillRemaining(-101),3);assert(!useSlotSkill(aim()).ok);
  tickCounters(3);assert(useSlotSkill(aim()).ok);assert.equal(toolLife(id),start-practice.sword+1);
});

testGame('Skills: only the leftmost live matching binding pays, including slot nine, breaks and swaps',()=>{
  const l=age.woodSword,r=age.ironSword;
  learnedSkills.add(-101);inventory[l]=inventory[r]=inventory[age.steelSpear]=1;
  belt.fill(AIR);bindSlot(age.steelSpear,0);bindSlot(-101,4);chosen=4;
  Object.assign(player,{x:64.5,y:45,z:88.5,yaw:0,pitch:-.55});
  const a=stockAnimal(1,[64,45,86]);a.hp=50;herd.splice(0,herd.length,a);
  const before=()=>[toolLife(l),toolLife(r),a.hp,practice.sword||0,chosen,player.xp];
  const start=before();assert.match(useSlotSkill().message,/別の枠に剣/);
  assert.deepEqual(before(),start);assert.equal(skillRemaining(-101),0);
  assert(bindSlot(r,8));assert(bindSlot(l,1));assert.equal(skillSource(skillBook.get(-101)).slot,1);
  let result=useSlotSkill();assert(result.ok);assert.equal(result.source.id,l);
  assert.deepEqual(before(),[start[0]-1,start[1],46,1,4,0]);
  assert(!useSlotSkill().ok);assert.equal(a.hp,46);assert.equal(belt[4],-101);
  tickCounters(4);assert(swapSlots(1,8));assert.equal(useSlotSkill().source.id,r);
  assert.deepEqual(before(),[start[0]-1,start[1]-1,39,2,4,0]);
  tickCounters(4);wearStock(r,toolLife(r)-1);
  assert.equal(useSlotSkill().source.slot,1);assert.equal(inventory[r],0);assert.equal(belt[1],AIR);
  tickCounters(4);assert.equal(useSlotSkill().source.slot,8);
  assert.equal(toolLife(l),start[0]-2);
  tickCounters(4);belt[1]=r;assert.equal(skillSource(skillBook.get(-101)).id,l);
  a.bond=1;const paid=before();setBlock(64,46,87,ROCK);assert(!useSlotSkill().ok);assert.deepEqual(before(),paid);
  assert(bindSlot(AIR,8));assert(!useSlotSkill().ok);assert.equal(belt[4],-101);assert.equal(chosen,4);
  assert(learnedSkills.has(-101));assert.equal(toolLife(age.steelSpear),equipment[age.steelSpear].life);
});

testGame('Skills: sixteen melee and ranged effects obey family, stock, individual timers, barriers and mode boundaries',()=>{
  const ids={sword:age.ironSword,spear:age.steelSpear,bow:BOW,gun:MATCH_GUN};
  Object.assign(player,{x:64.5,y:45,z:88.5,yaw:0,pitch:-.5,hp:60});
  foodActors.length=0;belt.fill(AIR);chosen=8;
  for(const [i,id] of Object.values(ids).entries()){inventory[id]=1;assert(bindSlot(id,i));}
  for(const [key,s] of skillBook){
    if(s.spell||s.school==='sword'&&s.tier>2)continue;
    const id=ids[s.school];learnedSkills.add(key);assert(bindSlot(key,8));
    const a=stockAnimal(0,[64,45,86]);a.hp=60;herd.splice(0,herd.length,a);
    const b=stockAnimal(0,[64,45,s.circle?90:85]);b.hp=60;herd.push(b);
    const start=toolLife(id),hp=player.hp,n=practice[s.school]||0;
    const ammo=isBow(id)?WOOD_ARROW:SPARK_SHOT;
    if(!weapon(id)){
      inventory[ammo]=0;assert(!useSlotSkill().ok);assert.equal(skillRemaining(key),0);
      inventory[ammo]=2;
    }
    if(weapon(id)){
      setBlock(64,46,87,ROCK);b.bond=1;
      assert(!useSlotSkill().ok);assert.equal(toolLife(id),start);
      setBlock(64,46,87,AIR);b.bond=0;
    }
    const action=useSlotSkill();assert(action.ok,s.name+' '+action.message);
    assert.equal(action.source.id,id);assert.equal(toolLife(id),start-1);assert.equal(practice[s.school],n+1);
    if(!weapon(id)){
      assert.equal(inventory[ammo],1);assert.equal(flights.length,1);flights.length=0;
      assert.equal(player.hp,hp+(s.restore||0));
    }
    else{
      assert.equal(a.hp,60-equipment[id].damage-(s.power||0));
      assert.equal(b.hp<60,!!(s.circle||s.line),s.name);
      assert.equal(player.hp,hp+(s.heal||0));
    }
    if(s.effect)assert(mealActive(s.effect));if(s.extra)assert(mealActive(s.extra));
    assert.equal(skillRemaining(key),s.delay);assert(!useSlotSkill().ok);assert.equal(chosen,8);
    tickCounters(20);tickShots(20);shotDelay=0;
    if(s.effect)assert(!mealActive(s.effect));assert.equal(skillRemaining(key),0);
    assert.equal(player.xp,0);
  }
  assert.equal([...learnedSkills].filter(id=>skillBook.get(id).tier<3).length,12);
});

testGame('Skills: independent mode bindings, old saves, invalid skills and storage cannot create or leak actions',()=>{
  assert(!bindSlot(-101,2));assert(!collectible(-101));assert(!solid(-101));
  const id=age.woodSword;
  inventory[id]=1;bindSlot(id,2);learnedSkills.add(-101);bindSlot(-101,6);chosen=6;
  skillTimers[0].set(-101,2);
  setGameMode(true);assert(canBind(-103));bindSlot(-103,7);bindSlot(id,1);chosen=7;
  assert(!tryInsight(id,()=>0));assert(!learnedSkills.has(-103));assert(!skillRemaining(-101));
  assert(storeGame());restoreGame();assert(free);assert.equal(belt[7],-103);
  setGameMode(false);assert.equal(chosen,6);assert.equal(belt[6],-101);assert.equal(skillRemaining(-101),2);
  assert(!skillAllowed(-103));assert.equal(belt[2],id);
  storeGame();const state=JSON.parse(localStorage.getItem(worldKey()));
  state.belt[0]=-777;state.belt[1]=-103;state.belt[7]=-101;
  state.skills.known.push(123,-777,'-103');state.skills.misses={'-201':10000};
  localStorage.setItem(worldKey(),JSON.stringify(state));restoreGame();
  assert.equal(belt[0],AIR);assert.equal(belt[1],AIR);assert.equal(belt[7],AIR);assert.equal(belt[6],-101);
  assert.deepEqual([...learnedSkills],[-101]);assert.equal(insightMisses.get(-201),11);
  delete state.skills;localStorage.setItem(worldKey(),JSON.stringify(state));restoreGame();
  assert(!learnedSkills.size);assert.equal(belt[6],AIR);assert.equal(belt[2],id);assert(!skillRemaining(-101));
  assert(!insightMisses.size);assert.equal(inventory[id],1);
});

testGame('Skills: all handheld variants match their practice school, no mounted or gathering tools qualify',()=>{
  const totals={sword:0,spear:0,bow:0,gun:0,magic:0};
  for(const id of itemIds){
    const kind=skillSchool(id);if(!kind)continue;
    assert.equal(practiceKey(id),kind);totals[kind]++;
    inventory[id]=1;belt.fill(AIR);chosen=isStaff(id)?8:0;assert(bindSlot(id,8-chosen));
    for(const s of skillBook.values()){
      const slot=skillSource(s);
      assert.equal(slot?.id,s.school===kind?id:undefined);
    }
  }
  assert.deepEqual(totals,{sword:9,spear:8,bow:6,gun:6,magic:2});
  assert(!skillSchool(PICK));assert(!skillSchool(rangedSets.cannon.ids[0]));
});

testGame('Skills: from starter wood to all seven sword skills in open air with no XP or item grants',()=>{
  const id=age.woodSword;
  assert(make(recipes.find(r=>r[0]===id)));
  Object.assign(player,{pitch:1.52});assert.equal(aim(),null);
  const before=inventory.slice(),life=toolLife(id),when=[];
  for(let i=1;i<=351&&learnedSkills.size<7;i++){
    const n=learnedSkills.size;
    assert.match(useNewTool(id,aim()),/素振り/);
    assert(!useNewTool(id,aim()));assert.equal(practice.sword,i);
    if(learnedSkills.size!==n)when.push(i);
    tickCounters(1);
    if(i===20||i===80){storeGame();restoreGame();}
  }
  assert.deepEqual([...learnedSkills],[-101,-102,-103,-104,-105,-106,-107]);assert.deepEqual(inventory,before);
  for(let i=3;i<7;i++){
    const s=skillBook.get(-101-i),first=Math.max(s.rank**2,when[i-1]+1);
    assert(when[i]>=first&&when[i]<first+s.limit,s.name);
  }
  assert(when[0]>=1&&when[0]<=12&&when[1]>=16&&when[1]<=35&&when[2]>=100&&when[2]<=129);
  assert.equal(toolLife(id),life);assert.equal(player.xp,0);assert.equal(player.level,1);
  assert.equal(belt[chosen],id);assert(bindSlot(-102,8));chosen=8;
  assert(useSlotSkill(aim()).ok);assert(mealActive('guard'));assert.equal(toolLife(id),life-1);
  assert(!useSlotSkill(aim()).ok);tickCounters(4.1);assert(!mealActive('guard'));
  assert(!useSlotSkill(aim()).ok);tickCounters(5);assert(useSlotSkill(aim()).ok);
  assert.equal(belt[8],-102);assert.equal(player.xp,0);
  console.log('Sword insight rolls at uses',when.join(', '));
});

testGame('Links: priority and personal selection differ for every arrangement of two staves and two spells',()=>{
  const [a,b]=staffIds,items=[a,b,-501,-503];
  inventory[a]=inventory[b]=1;learnedSkills.add(-501);learnedSkills.add(-503);
  let layouts=0;
  const check=i=>{
    if(i<items.length){
      for(let j=0;j<belt.length;j++)if(!belt[j]){belt[j]=items[i];check(i+1);belt[j]=AIR;}
      return;
    }
    layouts++;
    for(const id of items){
      const slot=belt.indexOf(id),r=linkedAction(slot);
      if(id<0){
        const staffs=[belt.indexOf(a),belt.indexOf(b)].filter(i=>i<slot);
        assert.equal(r.source?.slot,staffs.length?Math.min(...staffs):undefined);
        assert.equal(r.skill.id,id);
      }else{
        const spells=[belt.indexOf(-501),belt.indexOf(-503)].filter(i=>i>slot);
        assert.equal(r.skillSlot,spells.length?Math.min(...spells):-1);
        assert.equal(r.source.slot,slot);
      }
    }
  };
  belt.fill(AIR);check(0);assert.equal(layouts,11880);
  console.log('Staff and spell layouts',layouts,'selections',layouts*4);
});

testGame('Links: A fire B ice, spell-only use, failed spells, left broken staff, melee fallback and reload',()=>{
  const [a,b]=staffIds;
  inventory[a]=inventory[b]=1;belt.fill(AIR);
  for(const id of [-501,-502,-503,-504])learnedSkills.add(id);
  [a,-501,b,-503].forEach((id,i)=>assert(bindSlot(id,i)));
  const lifeA=toolLife(a),lifeB=toolLife(b);
  chosen=3;let result=useSlotSkill();
  assert(result.ok);assert.equal(result.source.slot,0);assert.equal(result.skill.id,-503);
  assert.equal(toolLife(a),lifeA-1);assert.equal(toolLife(b),lifeB);assert.equal(chosen,3);
  chosen=2;assert(!useSlotSkill().ok);assert.equal(toolLife(b),lifeB);
  tickCounters(8);result=useSlotSkill();assert(result.ok);assert.equal(result.skill.id,-503);
  assert.equal(result.source.slot,2);assert.equal(toolLife(b),lifeB-1);assert.equal(chosen,2);
  tickCounters(8);chosen=0;assert.equal(useSlotSkill().skill.id,-501);
  tickCounters(8);bindSlot(-502,3);chosen=2;const before=toolLife(b);
  assert(!useSlotSkill().ok);assert.equal(toolLife(b),before);assert.equal(skillRemaining(-502),0);
  player.hp=40;assert(useSlotSkill().ok);assert.equal(player.hp,60);
  tickCounters(12);chosen=3;wearStock(a,toolLife(a)-1);assert(useSlotSkill().ok);
  assert.equal(player.hp,72);assert.equal(belt[0],AIR);assert.equal(linkedAction().source.slot,2);
  tickCounters(12);bindSlot(AIR,2);assert(!linkedAction().source);
  assert(useSlotSkill().ok);assert.equal(player.hp,80);
  bindSlot(b,8);tickCounters(12);assert(!linkedAction().source);chosen=8;
  Object.assign(player,{x:64.5,y:45,z:88.5,yaw:0,pitch:-.55});
  const enemy=stockAnimal(0,[64,45,86]);enemy.hp=24;herd.splice(0,herd.length,enemy);
  assert(!linkedAction().skill);assert(useSlotSkill().ok);assert.equal(enemy.hp,20);
  tickCounters(1);bindSlot(-504,7);bindSlot(b,5);chosen=7;
  assert(useSlotSkill().ok);assert(mealActive('glow'));
  const count=practice.magic;assert(storeGame());restoreGame();
  assert.equal(chosen,7);assert.equal(belt[7],-504);assert.equal(linkedAction().source.slot,5);
  assert.equal(practice.magic,count);tickCounters(12);assert(mealActive('glow'));
  tickCounters(1.1);assert(!mealActive('glow'));
});

testGame('Links: staff learning from scratch continues after putting it away, all four spells without grants',()=>{
  const id=staffIds[0];const cell=blocks.indexOf(LEAF),[x,y,z]=cellAt(cell);
  assert(dig({x,y,z,id:LEAF}));assert(make(recipes.find(r=>r[0]===id)));
  assert.equal(belt[chosen],id);assert.equal(learnedSkills.size,0);
  herd.length=0;
  for(let i=0;!learnedSkills.size&&i<12;i++){
    assert(useSlotSkill().ok);tickCounters(1);
  }
  assert(learnedSkills.has(-501));assert(bindSlot(-501,chosen));
  for(let i=0;i<100&&learnedSkills.size<4;i++){
    const result=useSlotSkill();assert(result.ok);assert(!result.source);tickCounters(4);
  }
  assert.deepEqual([...learnedSkills],[-501,-502,-503,-504]);assert.equal(player.xp,0);
  assert.equal(skillBook.size,24);assert(storeGame());restoreGame();assert.equal(learnedSkills.size,4);
});

testGame('Links: independent bow and gun slots, direct payload priority, no substitution on delay and save',()=>{
  for(const [kind,ammo,skill1,skill2] of [['bow',ammoIds,-304,-305],['gun',gunAmmoIds,-404,-405]]){
    const [a,b]=rangedSets[kind].ids,[x,y]=ammo;
    inventory[a]=inventory[b]=1;inventory[x]=inventory[y]=5;
    learnedSkills.add(skill1);learnedSkills.add(skill2);
    belt.fill(AIR);[a,x,skill1,b,y,skill2].forEach((id,i)=>assert(bindSlot(id,i)));
    const before=()=>[toolLife(a),toolLife(b),inventory[x],inventory[y]];
    const [la,lb]=before();
    const clear=()=>{tickCounters(18);shotDelay=0;tickShots(18);flights.length=0;};
    chosen=3;const r=useSlotSkill();assert(r.ok);assert.equal(r.skill.id,skill2);assert.equal(flights.at(-1).id,y);
    assert.deepEqual(before(),[la,lb-1,5,4]);assert(!useSlotSkill().ok);assert.equal(chosen,3);
    clear();chosen=4;assert.equal(useSlotSkill().source.id,a);
    assert.equal(flights.at(-1).id,y);assert.deepEqual(before(),[la-1,lb-1,5,3]);
    clear();chosen=5;assert.equal(useSlotSkill().source.id,a);assert.equal(flights.at(-1).id,x);
    assert.deepEqual(before(),[la-2,lb-1,4,3]);
    clear();chosen=0;assert.equal(useSlotSkill().skill.id,skill1);
    assert.deepEqual(before(),[la-3,lb-1,3,3]);
    clear();inventory[y]=0;chosen=4;assert(!useSlotSkill().ok);assert.equal(flights.length,0);
    inventory[y]=2;assert(storeGame());restoreGame();assert.equal(linkedAction().source.id,a);
    assert.equal(linkedAction().ammo.id,y);assert.equal(belt[chosen],y);
    bindSlot(AIR,0);bindSlot(AIR,3);assert(!useSlotSkill().ok);assert.equal(inventory[y],2);
  }
});

testGame('Links: charge scales, two timed hits are paid once and never pierce a new wall, spin reaches behind',()=>{
  const id=age.ironSword;inventory[id]=1;belt.fill(AIR);bindSlot(id,0);
  for(const [i,skill] of [-104,-105,-106].entries()){learnedSkills.add(skill);bindSlot(skill,i+1);}
  Object.assign(player,{x:64.5,y:45,z:88.5,yaw:0,pitch:-.55});
  const a=stockAnimal(0,[64,45,86]),b=stockAnimal(0,[64,45,90]);a.hp=b.hp=100;
  herd.splice(0,herd.length,a,b);
  chosen=0;assert.equal(linkedAction().skill.id,-104);assert(useSlotSkill(null,0).ok);assert.equal(a.hp,94);
  tickCounters(5);chosen=1;assert(useSlotSkill(null,2).ok);assert.equal(a.hp,83);
  tickCounters(5);chosen=2;const before=toolLife(id);
  assert(useSlotSkill().ok);assert.equal(a.hp,78);tickCounters(.21);assert.equal(a.hp,78);
  tickCounters(.02);assert.equal(a.hp,73);assert.equal(toolLife(id),before-1);assert.equal(practice.sword,3);
  tickCounters(6);assert(useSlotSkill().ok);assert.equal(a.hp,68);
  setBlock(64,46,87,ROCK);tickCounters(.3);assert.equal(a.hp,68);setBlock(64,46,87,AIR);
  tickCounters(6);chosen=3;assert(useSlotSkill().ok);assert.equal(a.hp,62);assert.equal(b.hp,94);
  tickCounters(.6);assert(!activeTechnique);assert.equal(player.xp,0);
});

testGame('Links: jump skill only hits on actual landing, one payment and no delayed hit after mode change',()=>{
  const id=age.woodSword;inventory[id]=1;learnedSkills.add(-107);belt.fill(AIR);
  bindSlot(id,2);bindSlot(-107,8);chosen=8;
  Object.assign(player,{x:64.5,y:26,z:88.5,grounded:true,yaw:0,pitch:0});
  const a=stockAnimal(0,[64,26,86]);a.hp=50;herd.splice(0,herd.length,a);
  const life=toolLife(id),start=player.y;let high=start;
  assert(useSlotSkill().ok);assert(!player.grounded);assert(!useSlotSkill().ok);
  for(let i=0;i<160&&!player.grounded;i++){
    move(1/120,0,0,0,false,false);tickCounters(1/120);
    high=Math.max(high,player.y);if(!player.grounded)assert.equal(a.hp,50);
  }
  assert(high>start+1);assert(player.grounded);assert.equal(a.hp,44);
  assert.equal(toolLife(id),life-1);assert.equal(practice.sword,1);
  tickCounters(9);assert(useSlotSkill().ok);setGameMode(true);assert(!activeTechnique);
  player.grounded=true;tickCounters(2);assert.equal(a.hp,44);
});

testGame('Links: two sword presets and a direct skill have distinct sources, with a shared cooldown',()=>{
  const a=age.woodSword,b=age.ironSword;
  inventory[a]=inventory[b]=1;learnedSkills.add(-101);learnedSkills.add(-102);
  belt.fill(AIR);[a,-101,b,-102].forEach((id,i)=>assert(bindSlot(id,i)));
  Object.assign(player,{x:64.5,y:45,z:88.5,yaw:0,pitch:-.55});
  const la=toolLife(a),lb=toolLife(b);
  chosen=2;const r=useSlotSkill();assert(r.ok);assert.equal(r.skill.id,-102);assert.equal(r.source.id,b);
  assert.equal(toolLife(b),lb-1);assert.equal(toolLife(a),la);
  chosen=3;tickCounters(2);assert(!useSlotSkill().ok);
  tickCounters(9);const direct=useSlotSkill();assert(direct.ok);assert.equal(direct.source.id,a);assert.equal(direct.skill.id,-102);
  assert.equal(toolLife(a),la-1);assert.equal(toolLife(b),lb-1);
  chosen=0;tickCounters(1);assert.equal(useSlotSkill().skill.id,-101);
});

testGame('Hotbar: top row physical keys, character fallback and Japanese change key',()=>{
  const codes=['Digit1','Digit2','Digit3','Digit4','Digit5','Digit6','Digit7','Digit8','Digit9','Digit0','Minus','Equal'];
  assert.equal(slotKeys,'1234567890-^');assert.equal(slotKeys.length,belt.length);
  codes.forEach((code,i)=>{
    assert.equal(beltKey({code}),i);
    assert.equal(beltKey({key:slotKeys[i]}),i);
  });
  for(const code of ['IntlYen','Backslash','IntlRo'])assert.equal(beltKey({code}),'switch');
  for(const key of ['\\','¥','￥'])assert.equal(beltKey({code:'Unidentified',key}),'switch');
  assert.equal(beltKey({code:'Numpad0',key:'0'}),-1);assert.equal(beltKey({code:'KeyT'}),-1);
  assert.equal(beltKey({code:'Digit6',key:'^'}),5);
});

testGame('Hotbar: legacy nine-slot pages migrate for both modes and a damaged spare leaves the world intact',()=>{
  assert(storeGame());const old=JSON.parse(localStorage.getItem(worldKey()));
  old.belt=[GRASS,WOOD,BRICK,TILE,WHITE,PANE,AIR,AIR,ROD];old.chosen=8;
  old.inventory[ROD]=1;old.inventory[WOOD]=57;delete old.spareBelt;delete old.beltPage;
  old.alternateBelt={belt:[LIGHT,AIR,AIR,AIR,AIR,AIR,AIR,AIR,-107],chosen:8};
  localStorage.setItem(worldKey(),JSON.stringify(old));restoreGame();
  assert(loaded);assert.equal(beltName(),'A');assert.equal(heldTool(),ROD);assert.equal(chosen,8);
  assert.deepEqual(belt.slice(9),[AIR,AIR,AIR]);assert.equal(inventory[WOOD],57);
  flipBelt();assert(!belt.some(Boolean));assert.equal(chosen,0);setGameMode(true);
  assert.equal(beltName(),'A');assert.equal(belt[8],-107);assert.equal(chosen,8);
  flipBelt();assert(!belt.some(Boolean));assert(bindSlot(-105,11));chosen=11;assert(storeGame());
  restoreGame();assert.equal(beltName(),'B');assert.equal(chosen,11);assert.equal(belt[11],-105);
  flipBelt();assert.equal(belt[8],-107);setGameMode(false);assert.equal(beltName(),'B');
  flipBelt();assert.equal(heldTool(),ROD);assert.equal(chosen,8);
  old.spareBelt={belt:[null],chosen:77};old.beltPage=1;
  localStorage.setItem(worldKey(),JSON.stringify(old));restoreGame();
  assert(loaded);assert.equal(heldTool(),ROD);assert.equal(inventory[WOOD],57);assert.equal(beltName(),'A');
  flipBelt();assert(!belt.some(Boolean));assert.equal(chosen,0);
});

testGame('Hotbar: page-specific loadouts and selections share stock, skill timers and durability',()=>{
  const a=age.woodSword,b=age.ironSword;
  inventory[a]=inventory[b]=1;learnedSkills.add(-101);learnedSkills.add(-102);
  const before=inventory.slice();
  assert(bindSlot(a,9));assert(bindSlot(b,10));assert(bindSlot(-101,11));chosen=11;
  assert.equal(linkedAction().source.id,a);flipBelt();assert.equal(beltName(),'B');
  assert(bindSlot(-101,11));chosen=11;assert(!linkedAction().source);
  assert(bindSlot(b,9));assert(bindSlot(a,10));assert(bindSlot(-102,8));chosen=9;
  assert.equal(linkedAction().skill.id,-101);assert.equal(linkedAction().source.id,b);
  assert.deepEqual(inventory,before);assert(storeGame());restoreGame();
  assert.equal(beltName(),'B');assert.equal(chosen,9);assert.equal(linkedAction().source.id,b);
  Object.assign(player,{x:64.5,y:45,z:88.5,yaw:0,pitch:-.55});
  const life=toolLife(b);assert(useSlotSkill().ok);flipBelt();
  assert.equal(beltName(),'A');assert.equal(chosen,11);assert.equal(toolLife(b),life-1);
  assert.equal(linkedAction().source.id,a);assert(!useSlotSkill().ok);
  assert(wearStock(a,toolLife(a)));assert.equal(belt[9],AIR);assert.equal(linkedAction().source.id,b);
  flipBelt();assert.equal(belt[10],AIR);assert.equal(chosen,9);assert.equal(belt[8],-102);
  assert.equal(inventory[a],0);assert.equal(inventory[b],1);
});

testGame('Workshops: both catalogs, field zero, no unconfigured craft or invalid saved orders',()=>{
  restoreGame({version:15,seed:811});
  const [l,g]=[6,7].map(i=>civilizations.worlds[i]),p=realmProgress;
  assert.deepEqual([l.ids[0],l.ids.at(-1),g.ids[0],g.ids.at(-1),magitech.gate],[824,1641,1642,2459,2477]);
  for(const w of [l,g]){
    assert.equal(w.recipes.filter(localProcess).length,16);
    assert(w.recipes.filter(localProcess).every(d=>d.school===0));
    assert(realmLanding(w.body));
    const s=w.schools[0],id=s.made[0];inventory[s.raw[0]]=1;
    const before=inventory.slice();
    assert(realmCraft(id));assert.deepEqual(inventory,before);assert(!p.learned.has(id));
  }
  assert(storeGame());
  const old=JSON.parse(localStorage.getItem(worldKey()));
  delete old.civil.workshops;
  localStorage.setItem(worldKey(),JSON.stringify(old));restoreGame();
  assert.deepEqual(p.workshops,{pact:null,runes:[2,2,2],head:null,motor:false,bud:null,circuit:null});
  const defaults=JSON.stringify(p.workshops);
  loadWorkshops({runes:[3,0,0],pact:55,head:'1',motor:1,bud:{key:123},circuit:{id:g.schools[0].made[0],goal:999}});
  assert.equal(JSON.stringify(p.workshops),defaults);
  restoreGame({version:14,seed:811});assert(!saveRealms());assert.equal(JSON.stringify(p.workshops),defaults);
});

testGame('Workshops: Lumina choices, all 6 circulating points, failed actions, daylight and forecast',()=>{
  restoreGame({version:15,seed:173});assert(startCivilization(6));
  const w=realmHere(),s=w.schools[0],m=s.made,p=realmProgress,a=p.workshops;
  inventory[s.raw[0]]=10;
  assert.equal(bindSpirit(0),'');assert.equal(p.power[6],40);
  assert(realmCraft(m[0],0));assert(realmCraft(m[0],-1));assert.equal(inventory[s.raw[0]],10);
  assert.equal(realmCraft(m[0],1),'');assert.deepEqual(a.runes,[3,1,2]);assert.equal(inventory[m[0]],4);
  assert.equal(realmCraft(m[0],1),'');assert.deepEqual(a.runes,[2,1,3]);assert.equal(p.power[6],43);
  assert.equal(bindSpirit(1),'');assert.equal(p.power[6],39);
  setHour(12,true);assert.equal(workshopYield(civilItem(m[14])).power,1);
  const dayPlan=civilForecast(s);
  setHour(20,true);assert.equal(workshopYield(civilItem(m[14])).power,0);
  assert(civilForecast(s).energy<dayPlan.energy);
  p.power[6]=0;assert(bindSpirit(2));assert.equal(a.pact,1);
  const before=inventory.slice();assert(realmCraft(m[6],0));assert.deepEqual(inventory,before);
  // Enumerate every legal state, both directions, and all receiver choices.
  for(let x=0;x<=3;x++)for(let y=0;y<=3;y++){
    const z=6-x-y;if(z>3)continue;
    for(let i=0;i<3;i++)for(let j=0;j<3;j++){
      a.runes=[x,y,z];const d=civilItem(m[i]);
      assert.equal(!!workshopCheck(d,j),i===j||!a.runes[j]);
      if(i===j||!a.runes[j])continue;
      circulateRune(d,j);assert.equal(a.runes.reduce((a,b)=>a+b),6);
      assert(a.runes.every(v=>v>=0&&v<=3));
    }
  }
});

testGame('Workshops: real raised terrain, safe delayed leaves, interruption, reload and harvest',()=>{
  restoreGame({version:15,seed:731});assert(startCivilization(6));
  const h=planet.bodies[6].hubs[0],s=realmHere().schools[0],p=realmProgress;
  const at=(x,y,z)=>[h.x+x,h.h+1+y,h.z+11+z],r=s.raw;
  assert.equal(bindSpirit(2),'');inventory[r[0]]=inventory[r[2]]=3;
  assert(landscapeSpell('ridge',0,true));setBlock(...at(0,0,0),s.made[6]);
  assert(landscapeSpell('ridge',2,true)); // Player on the second cell
  setBlock(...at(0,1,-2),BRICK);assert(landscapeSpell('ridge',0,true));
  assert.equal(get(...at(0,0,-1)),AIR);assert.equal(inventory[r[0]],3);assert.equal(p.power[6],40);
  setBlock(...at(0,1,-2),AIR);assert.equal(landscapeSpell('ridge',0,true),'');
  assert.equal(p.power[6],37);assert.equal(get(...at(0,1,-2)),r[1]);assert.equal(get(...at(0,0,-1)),r[0]);
  assert.equal(landscapeSpell('plant',1,true),'');setHour(12,true);realmCycle(3);assert.equal(p.workshops.bud.progress,.5);
  assert(storeGame());restoreGame();assert.equal(p.workshops.bud.progress,.5);
  const stem=at(1,0,0),leaf=at(1,1,0);setBlock(...leaf,BRICK);realmCycle(10);assert.equal(get(...leaf),BRICK);
  setBlock(...leaf,AIR);realmCycle(.1);assert.equal(get(...leaf),r[4]);assert(!p.workshops.bud);
  assert(dig({x:leaf[0],y:leaf[1],z:leaf[2]}));assert.equal(inventory[r[4]],1);
  setBlock(...stem,AIR);assert.equal(landscapeSpell('plant',1,true),'');
  setBlock(...stem,AIR);setBlock(...stem,r[3]);realmCycle(20);assert.equal(get(...leaf),AIR);
  setBlock(...stem,AIR);setHour(21,true);assert.equal(landscapeSpell('plant',1,true),'');
  setGameMode(true);realmCycle(3);assert.equal(p.workshops.bud.progress,0);setGameMode(false);
  realmCycle(3);assert.equal(get(...leaf),r[4]);
});

testGame('Workshops: Geas physical feed, sensors, reservations, reload, disconnect and restart',()=>{
  restoreGame({version:15,seed:749});assert(startCivilization(7));
  const h=planet.bodies[7].hubs[0],s=realmHere().schools[0],p=realmProgress;
  const pos=x=>[h.x+x,h.h+1,h.z+10],key=x=>index(...pos(x));
  const id=s.made[0],raw=s.raw[0],machine=s.made[6],beltId=s.made[23];
  const c={id,west:true,east:true,goal:6,reserve:1,floor:10};
  inventory[raw]=5;p.workshops.head=1;assert(realmCraft(id));assert.equal(inventory[raw],5);
  p.workshops.head=0;assert.equal(realmCraft(id),'');assert.equal(inventory[id],3);
  assert(startCircuit(c));setBlock(...pos(0),machine);assert(startCircuit(c));
  p.workshops.motor=true;assert.equal(realmCraft(id),'');assert.equal(inventory[id],7);assert.equal(p.power[7],38);
  assert.equal(startCircuit(c),'');assert(startAssembly(id));assert(startCircuit(c));
  const state=()=>circuitState(p.workshops.circuit);
  assert.match(state().wait,/西/);realmCycle(10);assert.equal(inventory[raw],3);
  setBlock(...pos(-1),beltId);setBlock(...pos(-2),CHEST);setBlock(...pos(1),CHEST);
  assert.equal(transferStack(key(-2),raw,true,true),3);assert.equal(state().wait,'');
  assert(setStockRule(key(-2),raw,3,null));realmCycle(4);assert.equal(p.power[7],38);
  assert(setStockRule(key(-2),raw,0,null));assert(setStockRule(key(1),id,0,3));
  assert.match(state().wait,/上限/);realmCycle(4);assert.equal(p.power[7],38);
  assert(setStockRule(key(1),id,0,8));p.power[7]=11;realmCycle(4);assert.match(state().wait,/電力/);
  p.power[7]=14;realmCycle(1);assert.equal(p.workshops.circuit.progress,.5);
  assert(storeGame());restoreGame();assert.equal(p.workshops.circuit.progress,.5);
  setBlock(...pos(-1),AIR);realmCycle(2);assert.equal(p.power[7],14);
  setBlock(...pos(-1),beltId);setGameMode(true);realmCycle(2);setGameMode(false);
  assert.equal(p.power[7],14);realmCycle(1);assert.equal(p.power[7],12);
  assert.equal(chests.get(key(1))[id],4);assert.equal(inventory[id],7);
  setBlock(...pos(0),AIR);realmCycle(2);assert.equal(p.power[7],12);
  setBlock(...pos(0),machine);assert(realmLanding(7,1));realmCycle(4);assert.equal(p.power[7],12);
  assert(realmLanding(7));realmCycle(2);assert.equal(chests.get(key(1))[id],8);
  assert.match(state().wait,/目標/);assert.equal(chests.get(key(-2))[raw],1);
  assert.equal(transferStack(key(1),id,false,true),8);
  p.power[7]=100;realmCycle(6);assert.equal(chests.get(key(-2))[raw],1);
  assert.match(state().wait,/取り置き/);assert.equal(inventory[id],15);
  p.workshops.circuit=null;assert.equal(startCircuit({...c,west:false,east:false,goal:24}),'');
  inventory[raw]=2;realmCycle(10);assert.equal(inventory[raw],1);assert.equal(inventory[id],19);
  assert.equal(p.power[7],98);assert.equal(player.xp,0);
});
