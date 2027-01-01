// Exercise one actual inventory, including harvest, workshop dependencies,
// purchases and world reload. Select source cells directly, without simulating
// navigation, camera, work duration, hunger or tool wear.
module.exports=function runTown(){
  restoreGame({version:15,seed:173,span:64,density:75});
  const v=village,locations=new Map(),book=new Map(recipes.map(r=>[r[0],r]));
  const supply=new Map(production.natural.map(id=>[id,[]]));
  for(let k=0;k<blocks.length;k++){
    const cells=supply.get(blocks[k]);
    if(cells&&cells.length<120&&cellAt(k)[1]>BOTTOM)cells.push(k);
  }
  let crafts=0,harvests=0,withdrawals=0,buys=0;
  const raw=id=>{
    const stack=supply.get(id);
    assert(stack,materials[id][0]);
    while(stack.length){
      const key=stack.pop(),[x,y,z]=cellAt(key);
      if(get(x,y,z)===id&&dig({id,x,y,z})){withdrawals++;return;}
    }
    assert.fail('supply exhausted: '+materials[id][0]);
  };
  const charge=(kind,i)=>{
    const t=townOffer(kind,i);assert(t);assert.equal(t.reason,'',kind+': '+t.reason);
    assert(townExchange(t));return t;
  };
  function need(id,n=1){
    const recipe=book.get(id);
    for(let j=0;inventory[id]<n;++j){
      assert(j<120,materials[id][0]);
      if(id===v.water){charge('draw');continue;}
      if(id===v.milk){
        const cow=herd.find(a=>a.species===3&&!a.produce);
        assert(cow);
        if(!cow.bond){need(LEAF);assert(feedStock(cow));}
        assert(collectStock(cow,true));continue;
      }
      if(id===INDIGO){
        charge('buy',townStock.findIndex(r=>r[1]===id));buys++;continue;
      }
      if(!recipe){raw(id);continue;}
      for(const k of requires[id]||[]){
        if(hearths.includes(k)||v.stations.has(k))placeSite(k);
        else need(k);
      }
      for(const [k,q] of recipe[2])need(k,q);
      if(canMake(recipe)){assert(make(recipe));crafts++;}
    }
  }
  const cells=[];
  for(let h=0;h<=2;h++)for(let dx=-3;dx<=3;dx++)for(let dz=-3;dz<=3;dz++){
    const p=[64+dx,26+h,88+dz];
    if(Math.hypot(dx,h+.5,dz)<4&&(dx||dz)&&get(...p)===AIR&&!occupiedByStock(p))cells.push(p);
  }
  function placeSite(id){
    if(locations.has(id))return;
    need(id);
    const p=cells.shift();
    assert.equal(installBlock(p,id),'',materials[id][0]);locations.set(id,p);
    if(hearths.includes(id)){
      need(FUEL);
      const [x,y,z]=p;equip(IGNITER);assert(heldTool()===IGNITER);
      useNewTool(IGNITER,{id,x,y,z});assert(nearbyFire(id));
    }
  }
  // Turn one ear into a surplus, always saving the next sowing.
  raw(WHEAT);
  const [x,y,z]=cells.pop();raw(SOIL);assert.equal(installBlock([x,y,z],SOIL),"");
  const bed={x,y,z,adj:[x,y+1,z]};
  for(let i=0;i<9;i++){
    sow(bed,WHEAT);assert(cropUnderAim(bed));tickCrops(1000);
    assert(harvest(bed).includes('収穫'));harvests++;
  }
  need(v.pail);placeSite(v.board);
  const sequence=[0,0,0,0,1,0,1,2];
  for(const [stage,[,sites,items,count]] of townProjects.entries()){
    for(const id of sites)placeSite(id);
    while(townDeliveries()<count){
      const which=sequence[townDeliveries()];
      for(const [id,n] of townOffer('order',which).cost)need(id,n);
      const t=charge('order',which);assert(!townExchange(t));
    }
    for(const [id,n] of items)need(id,n);
    const contract=charge('project');assert(!townExchange(contract));
    assert(storeGame());restoreGame(currentWorld);
    assert.equal(town.stage,stage+1);assert.equal(townDeliveries(),count);
    assert(townNearby(v.board));assert.equal(player.xp,0);assert.equal(player.level,1);
  }
  assert.equal(townOffer('project'),null);assert.equal(townOrders.length,3);
  const next=townOffer('order',0);assert.equal(next.offer[0][1],3);
  assert.equal(buys,1);assert.deepEqual(town.orders,[5,2,1]);
  console.log('Town: recipe runs, digs, wheat harvests, coins',crafts,withdrawals,harvests,inventory[CURRENCY]);
};
