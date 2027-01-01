// Repeatable player route for the v15 starter island, seed 173. Coordinates
// are waypoints and ray targets, never direct changes to position or stock.
module.exports=function launchFromScratch({sight,mine,walk,elapse,save,stats}){
  assert(!free&&!loaded&&planet.zone(player.x)===0);
  assert.equal(player.level,1);
  assert.deepEqual(inventory.map((n,id)=>n?[id,n]:null).filter(Boolean),[
    [GRASS,20],[WOOD,32],[BRICK,24],[TILE,20],[WHITE,24],[PANE,12],[age.bread,2],[age.teaCup,2]
  ].sort((a,b)=>a[0]-b[0]));
  const name=id=>materials[id][0],where=()=>[player.x,player.y,player.z].map(Math.floor);
  const recipe=id=>recipes.find(r=>r[0]===id);
  let crafted=0;
  function craft(id){
    assert(make(recipe(id)),'cannot craft '+name(id));crafted++;
  }
  function step(x,z){
    walk('x',x);walk('z',z);elapse(.35);
  }
  function digAt(x,y,z){
    assert(mine(x,y,z),'cannot mine '+[x,y,z]+' '+name(get(x,y,z))+' from '+where());
  }
  function shaft(x,z,bottom){
    step(x,z);
    for(let y=Math.floor(player.y)-1;y>=bottom;y--){digAt(x,y,z);elapse(.44);}
  }
  function install(id,x,y,z){
    const h=sight(x,y-1,z,true);
    assert(h&&h.adj[1]===y,'cannot see floor for '+name(id)+' from '+where());
    equip(id);assert.equal(place(h),'');elapse(.2);
    const hit=sight(x,y,z);assert.equal(hit?.id,id,name(id));
    return devices.get(index(x,y,z));
  }
  if(scenario.bare){
    // The first tree pays for the chest. Seal away every starting item,
    // including the panes and white walls that would fit the skiff.
    const starting=inventory.slice();
    step(61,95);digAt(61,26,97);goHome();craft(WOOD);craft(CHEST);
    install(CHEST,60,26,89);
    const key=index(60,26,89);
    starting.forEach((n,i)=>{if(n)assert.equal(transferStack(key,i,true,true),n);});
    assert.deepEqual(chests.get(key),starting);assert(inventory.every(n=>n===0));
    step(61,95);
    for(let y=27;y<=29;y++)digAt(61,y,97);
    goHome();craft(WOOD);
  }
  // Open the copper seam, then make tools for the deeper iron shafts.
  shaft(64,85,18);
  digAt(65,19,85);digAt(65,18,85);digAt(64,17,85);digAt(64,16,85);
  goHome();
  for(const id of [STICK,STONE_PICK,STONE_AXE,SPADE])craft(id);
  for(const [x,z,y] of [[62,86,10],[63,87,12],[63,85,11],[65,86,20],[62,85,10],[65,87,11]]){
    shaft(x,z,y);goHome();
  }
  digAt(61,27,83);digAt(61,26,83);digAt(61,25,84);
  for(const [x,z] of [[65,85],[66,86],[66,88],[64,87],[64,86]])digAt(x,25,z);
  step(67,84);
  digAt(67,24,83);step(67,88);digAt(69,25,91);digAt(69,25,92);
  step(70,88);
  digAt(72,25,88);digAt(73,25,89);digAt(71,32,86);
  if(scenario.bare){
    step(73,87);
    for(let y=26;y<=30;y++)digAt(75,y,85);
    step(73,95);
    for(let y=26;y<=29;y++)digAt(72,y,97);
  }
  goHome();
  step(59,88);
  digAt(59,25,86);digAt(55,25,89);digAt(59,27,93);digAt(59,26,93);
  step(57,86);
  for(let y=26;y<31;y++)digAt(55,y,84);
  digAt(56,30,85);digAt(56,30,84);digAt(52,25,87);
  goHome();
  step(62,99);digAt(59,24,100);digAt(63,24,101);
  assert(masteryRank('pick')>=8);
  digAt(66,24,103);goHome();
  // Gather loose soil for the rest of the clay, without digging up the oil site.
  for(const x of [59,56]){
    shaft(x,90,23);
    for(const [i,z] of [[x+1,90],[x-1,90],[x,91],[x,89]]){
      digAt(i,24,z);digAt(i,23,z);
    }
    goHome();
  }
  step(68,90);digAt(67,26,94);goHome();
  // The shore has small deposits. Run the settling tank off pond water.
  step(64,78);
  digAt(67,22,78);digAt(68,22,78);digAt(67,22,77);
  step(68,76);
  digAt(69,22,75);digAt(70,22,74);
  if(scenario.bare){
    step(70,78);
    for(const [x,y,z] of [[69,22,77],[69,22,76],[70,22,76],[71,22,76],[72,22,76],
      [71,22,77],[72,22,77],[72,22,78],[71,22,78],[71,23,79],[69,23,79]])digAt(x,y,z);
  }
  goHome();
  step(64,78);step(61,77);
  if(scenario.bare)craft(WOOD);
  craft(SETTLER);
  const tank=install(SETTLER,61,21,76);
  assert.equal(settlingRate(tank),1);
  const mud=skiffPreparation().raw.get(MUD);
  assert(inventory[SOIL]>=mud*2);
  for(let n=0;n<mud;n++)assert.equal(feedMachine(tank),2);
  const start=stats.seconds;
  step(55,78);
  step(54,77);digAt(55,21,76);digAt(54,21,76);
  step(52,78);
  digAt(51,23,79);digAt(50,23,78);
  step(52,68);
  digAt(52,21,67);digAt(51,22,65);digAt(54,21,64);digAt(51,22,64);
  goHome();
  step(64,78);step(61,77);
  assert.equal(sight(61,21,76).id,SETTLER);
  const wait=stats.seconds;
  while(tank.bin.ready<mud){assert(stats.seconds-start<45,'settling');elapse(.25);}
  const clayWait=stats.seconds-wait;assert(clayWait<30);
  assert.equal(unloadMachine(tank),mud);
  goHome();
  const plan=skiffPreparation();
  assert.deepEqual([...plan.raw].map(([i,n])=>name(i)+n),[]);
  // Manufacture every intermediate with the real crafting gate. A single
  // firewood batch primes each kiln and furnace from inventory on ignition.
  const firesites=new Map([[CAMP,[66,87]],[KILN,[67,86]],[TATARA,[68,86]],[FORGE,[69,86]]]);
  step(68,88);
  const pending=new Map([...plan.jobs].filter(([id])=>!processes.has(id)));
  while(pending.size){
    for(const [id,count] of pending){
      if(!canMake(recipe(id)))continue;
      craft(id);
      if(count===1)pending.delete(id);else pending.set(id,count-1);
      if(firesites.has(id)){
        const [x,z]=firesites.get(id);
        install(id,x,26,z);
        equip(IGNITER);assert.match(useNewTool(heldTool(),sight(x,26,z)),/点火/);
        assert(nearbyFire(id));
      }
    }
    assert(!pending.size||[...pending.keys()].some(id=>canMake(recipe(id))),
      'blocked '+[...pending.keys()].map(name));
  }
  assert.equal(magState.home.size,6);
  assert.equal(inventory[PROPELLANT],0);
  assert.equal(inventory[WIND],1);
  assert.equal(inventory[CRUDE],0);
  assert(!free&&crafted>100);
  // On this seed, one open-air turbine can power the whole line. Recover
  // that same generator after production for the launch pad.
  step(70,91);
  const well=nearestOil(player);
  assert.deepEqual([well.x,well.z],[68,89]);
  install(WIND,68,26,88);
  const rig=install(OIL_RIG,68,26,89);
  const tower=install(REFINERY,69,26,89);
  const plant=install(CHEM_PLANT,70,26,89);
  const filler=install(FUEL_PLANT,71,26,89);
  function operate(d){
    assert.equal(sight(d.x,d.y,d.z)?.id,d.id,'reach '+name(d.id));
    return devices.get(d.key);
  }
  const startOil=well.left;
  for(const id of [REFINED,NAPHTHA]){
    assert(setOrder(operate(tower),id));
    operate(rig).paused=false;
    for(let i=0;i<110&&tower.job.stock[CRUDE]!==2;i++)elapse(.1);
    operate(rig).paused=true;
    assert.equal(operate(tower).job.stock[CRUDE],2);
    elapse(6);collectOrder(operate(tower));
    assert.equal(inventory[id],processes.get(id).output);
  }
  assert.equal(well.left,startOil-4);
  for(const id of [RESIN,SYNTH_RUBBER,PROPELLANT]){
    const machine=id===PROPELLANT?filler:plant;
    assert(setOrder(operate(machine),id));
    assert(supplyOrder(operate(machine),1));
    elapse(processes.get(id).seconds);
    collectOrder(operate(machine));
    assert.equal(inventory[id],processes.get(id).output);
  }
  step(67,88);digAt(68,26,88);goHome();
  save();
  assert.equal(inventory[PROPELLANT],8);
  assert.equal(skiffPreparation().raw.size,0);
  assert.equal(skiffPreparation().jobs.size,0);
  for(const [id,n] of skiffLayout().bill)assert(inventory[id]>=n,name(id));
  const stock=inventory.slice();
  assert.equal(buildSkiff(),'');
  for(const [id,n] of skiffLayout().bill)assert.equal(inventory[id],stock[id]-n,name(id));
  assert.equal(storedEnergy(shipDevices(SHIP_CELL)),0);
  assert.equal(transferPropellant(shipDevices(THRUSTER)),8);
  assert.equal(inventory[PROPELLANT],0);
  const chargeStart=stats.seconds,until=chargeStart+15;
  while(ascentInfo().error){assert(stats.seconds<until,'charge stalled');elapse(.1);}
  assert.equal(flightPlan(true).reserved,legFuel);
  assert.equal(ascentInfo().transit,legEnergy);
  const charging=+(stats.seconds-chargeStart).toFixed(1),required=ascentInfo().required;
  assert.equal(beginAscent(),'');
  for(let k=0;k<250&&vessel.ascending;k++)elapse(.1);
  assert.equal(player.y,SPACE_Y);
  assert(storedEnergy(shipDevices(SHIP_CELL))>=legEnergy);
  console.log('Launch',JSON.stringify({bare:!!scenario.bare,mined:stats.mined,crafted,repairs:stats.repairs,
    clay: mud,clayWait:+clayWait.toFixed(2),oil:startOil-nearestOil(spawn).left,
    charging,required,fuelAtOrbit:flightPlan().loaded,seconds:+stats.seconds.toFixed(1)}));
  assert.equal(flightPlan().loaded,legFuel);
  assert(jumpWorld(0));assert.equal(flightPlan().loaded,legFuel);
  assert.equal(jumpWorld(scenario.body),'');
  assert.equal(shipDevices(THRUSTER)[0].propellant,0);endPilot(true);
};
