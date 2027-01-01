// Both routes begin with the normal inventory for their chosen world.
module.exports=function magVoyage(controls){
  const {sight,mine,walk,elapse,save}=controls;
  const m=magitech;
  function homeIndustry(){
    assert.equal(planet.zone(player.x),0);
    function makePart(id){assert(make(recipes.find(r=>r[0]===id)),materials[id][0]);}
    // Hand-dig a shaft to the paired copper deposit. Return via the pause menu.
    assert(mine(64,25,87));
    assert(mine(61,27,83));
    walk('x',65);walk('z',85);walk('x',64);elapse(.3);
    for(let y=25;y>=19;y--){
      assert(mine(64,y,85),'hand dig '+y);elapse(.5);
    }
    assert(mine(65,20,85));assert(mine(65,19,85));goHome();
    assert(surveyTravel());
    for(const id of [COPPER,OAK_RAIL,OAK_PIN,SWITCH,GEARS,REEL,LENS,BOARD,CLOCK])makePart(id);
    assert.equal(magState.home.size,6);
  }
  if(!scenario.resume){
    launchFromScratch(controls);
    const hub=planet.bodies[scenario.body].hubs[0];
    assert.equal(toggleHatch(cabinHatches()[0]),'');
    walk('z',hub.z+13);walk('x',hub.x);elapse(.3);
    return;
  }
  assert.equal(realmProgress.learned.size,1224);
  if(scenario.colony){
    assert(surveyTravel());homeIndustry();
  }else{
    assert.equal(boardMooredShip(),'');
    assert.equal(toggleHatch(cabinHatches()[0]),'');
    assert.equal(resumeReturn(),'');
    for(let i=0;i<300&&vessel.returning;i++)elapse(.1);
    assert(!vessel.flying);assert.equal(planet.zone(player.x),0);
    const energy=storedEnergy(shipDevices(SHIP_CELL));
    console.log('Return',energy.toFixed(1),vessel.oxygen);
    assert(energy>0&&vessel.oxygen>20);
    assert.equal(toggleHatch(cabinHatches()[0]),'');
  }
  walk('z',91);elapse(.35);
  assert.deepEqual(magPlan().missing,[]);assert.deepEqual(magPlan().tech,[]);
  const sites=new Map([[m.bench,[62,92]],[m.motor,[66,92]],[m.lamp,[61,90]],
    [m.garden,[64,94]],[m.repair,[63,93]],[m.charger,[65,90]],[m.vault,[63,90]],[m.gate,[65,92]]]);
  function target(id){
    const [x,z]=sites.get(id),hit=sight(x,26,z);
    assert.equal(hit?.id,id,materials[id][0]+' at '+[x,z]);return hit;
  }
  let wait=0;
  function charge(n){
    while(magPower(n)){assert(wait<55,'engine failed');elapse(.5);wait+=.5;}
  }
  assert.equal(magPlan().energy,114);
  for(const id of m.ids){
    const d=magItem(id);
    assert.equal(magPlan().next,id);
    charge(d.energy);
    assert.equal(magCraft(id),'',d.name+' '+magProblem(id));
    if(!d.block)continue;
    const [x,z]=sites.get(id),floor=sight(x,25,z,true);
    assert(floor,'cannot see floor for '+d.name);
    assert.equal(place(floor),'',d.name);elapse(.35);target(id);
    if(id===m.motor||id===m.charger)save();
    if(id===m.garden){
      const before=player.water;
      charge(8);assert.equal(useMagitech(target(id)),'');assert(player.water>before);
    }
    if(id===m.repair){
      equip(STONE_PICK);assert(toolLife(STONE_PICK)<workTools[STONE_PICK].life);
      charge(12);assert.equal(useMagitech(target(id)),'');assert.equal(toolLife(STONE_PICK),workTools[STONE_PICK].life);
    }
    if(id===m.charger&&!scenario.colony){
      const cell=shipDevices(SHIP_CELL)[0],before=storedEnergy([cell]);
      charge(15);assert.equal(useMagitech(target(id)),'');
      assert.equal(storedEnergy([cell]),Math.min(CELL_MAX,before+120));
    }
    if(id===m.vault){
      charge(18);assert.equal(useMagitech(target(id)),'');assert.equal(realmProgress.freeze,120);
    }
  }
  assert(!magPlan().next);assert.equal(magState.learned.size,18);
  for(const body of [6,7]){
    charge(20);assert.equal(magTransit(target(m.gate),body),'');
    assert.equal(planet.zone(player.x),body);save();
    assert(magReturn());assert.equal(planet.zone(player.x),0);
    assert(!collides(player.x,player.y,player.z));assert(!magReturn());
  }
  save();assert.equal(magState.learned.size,18);
  assert.equal(player.xp,0);assert(!free);assert(inventory.every(n=>n>=0));
  if(scenario.bare){
    const stash=chests.get(index(60,26,89));
    assert.deepEqual([GRASS,WOOD,BRICK,TILE,WHITE,PANE,age.bread,age.teaCup].map(i=>stash[i]),
      [20,32,24,20,24,12,2,2]);
  }
  console.log('Magitech: 18 products, 8 installations, engine wait (s)',wait);
};
