// node --test tests/world.test.cjs
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const code=['world','boundaries','play','tools','camera'].map(f=>fs.readFileSync(path.join(__dirname,'../src/'+f+'.js'),'utf8')).join('\n');
const testGame=(name,body)=>test(name,()=>{
  const store=new Map();
  const localStorage={setItem:(k,v)=>store.set(k,v),getItem:k=>store.get(k)};
  const env=vm.createContext({assert,localStorage});
  vm.runInContext(code+'\nrestoreGame();\n('+body.toString()+')()',env);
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
testGame('Spend only owned ingredients. Three distinct lights unlock permanent flight',()=>{
  assert(!make(recipes[0]));
  for(const [x,y,z] of [[61,26,83],[61,27,83],[68,24,81],[55,26,84],[55,27,84],[55,28,84]])
    assert(dig({x,y,z}));
  for(let i=0;i<3;i++){
    assert(make(recipes[0]));
    assert.equal(belt[chosen],LIGHT);
    assert.equal(place({adj:[63+i,26,86]}),'');
    assert.equal(earned,i===2);
  }
  assert.equal(inventory[LOG]+inventory[ORE]+inventory[LIGHT],0);
  assert.equal(lights.size,3);
  assert.equal(place({adj:[67,26,86]}),'星灯りがありません');
  assert(dig({x:64,y:26,z:86}));
  assert.equal(lights.size,2);
  assert(storeGame());
  earned=false;lights.clear();restoreGame();
  assert.equal(lights.size,2);assert(earned);
  player.fly=true;
  for(let i=0;i<100;i++)move(1/120,0,0,1,false);
  assert(player.y>31);
});
testGame('Jump, step, low ceiling, braking at edges and void recovery',()=>{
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
  Object.assign(player,{x:4,y:2,z:4});run(80);assert.equal(player.x,spawn.x);
  assert(!collides(player.x,player.y,player.z));
});
testGame('Free build preserves inventory and does not unlock adventure flight',()=>{
  free=true;equip(LIGHT);
  for(let x=62;x<66;x++)assert.equal(place({adj:[x,26,86]}),'');
  assert.equal(lights.size,4);assert(!earned);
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
testGame('48 items in four groups, with 42 blocks and six hand tools. All recipes debit correctly',()=>{
  const ids=itemGroups.flatMap(([,group])=>group).sort((a,b)=>a-b);
  assert.equal(ids.length,48);assert.equal(ids.filter(solid).length,42);assert.equal(ids.filter(isTool).length,6);
  assert.deepEqual(ids,itemIds);
  assert.equal(recipes.length,35);
  const reachable=new Set(blocks);
  for(const r of recipes){
    const [id,count,cost]=r;
    assert(collectible(id));
    for(const [material] of cost)assert(reachable.has(material));
    reachable.add(id);
    inventory.fill(0);
    assert(!make(r));
    for(const [t,n] of cost)inventory[t]=n;
    assert(make(r));assert.equal(belt[chosen],id);
    assert.equal(inventory[id],count);
    assert.equal(inventory.reduce((a,b)=>a+b),count);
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
testGame('Clock phases and colored lamps are separate from the flight objective',()=>{
  assert.deepEqual([nextSkyTime(),nextSkyTime(),nextSkyTime(),nextSkyTime()],[12,18,22,7]);
  [BLUE_LAMP,LANTERN,FIREPLACE,LIGHT].forEach((id,i)=>{
    inventory[id]=1;assert.equal(installBlock([42+i,50,60],id),'');
  });
  assert(storeGame());restoreGame();
  assert.equal(litBlocks.size,4);assert.equal(lights.size,1);assert.equal(earned,false);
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
  setBlock(65,27,91,ROCK);
  const short=followCamera(aim());
  assert(short.showAvatar&&short.eye[2]<90.87&&short.eye[2]>89);
  setBlock(65,27,91,AIR);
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
  const shoulder=cam.eye[0]+dir[0]*(player.z-cam.eye[2])/dir[2]-player.x;
  assert(shoulder>.45);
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
  assert.equal(boxTotal(chestKey),6);
  assert.equal(belt[chosen],COMPASS);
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
