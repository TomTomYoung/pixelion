// node --test tests/world.test.cjs
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const code=['world','play'].map(f=>fs.readFileSync(path.join(__dirname,'../src/'+f+'.js'),'utf8')).join('\n');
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
