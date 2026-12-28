// node --test tests/world.test.cjs
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const code=['world','boundaries','play'].map(f=>fs.readFileSync(path.join(__dirname,'../src/'+f+'.js'),'utf8')).join('\n');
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
