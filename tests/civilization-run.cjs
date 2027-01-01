// The voyage hooks add the mother-world stages to the same survival run.
module.exports=function playCivilization(voyage){
  const {body,seed,travel,log}=scenario;
  restoreGame({version:15,seed,span:64,density:75});
  if(scenario.resume)assert(loaded);else if(!voyage||scenario.colony)assert(startCivilization(body));
  assert(!free);assert.equal(player.level,1);
  const w=civilizations.worlds[body],p=realmProgress,book=civilItem;
  const prior=scenario.resume?612:0;
  const stats={body,seed,travel,seconds:0,walk:0,metres:0,dig:0,mined:0,roadCuts:0,
    repairs:0,orders:0,power:0,charges:0,meals:0,wait:0,relays:0,saves:0};
  assert(w.ids.every(id=>inventory[id]===0));
  let hub,school,road=false;
  const controls={sight,mine,walk,elapse,save,stats};
  if(voyage&&!scenario.resume&&!scenario.colony)voyage(controls);
  const before={...stats};
  assert.equal(realmHere().body,body);assert.equal(p.learned.size,prior);
  const say=(...a)=>{if(log)console.error(...a);};
  function frame(dt,forward=0){
    const x=player.x,z=player.z,steps=Math.ceil(dt*120);
    if(vessel?.flying)steerVessel(dt,0,0,0);
    else for(let i=0;i<steps;i++)assert(!move(dt/steps,forward,0,0,true));
    if(voyage&&!scenario.colony){
      tickFrontier(dt);
      tickField(dt);
    }
    stats.seconds+=dt;
    if(forward){stats.walk+=dt;stats.metres+=Math.hypot(player.x-x,player.z-z);}
    tickExpedition(dt);
    if(player.water<33||player.food<30){
      const ration=realmHere()?.schools.find(s=>inventory[s.made[19]]);
      if(ration)assert.equal(consumeCivil(ration.made[19]),'');
      else assert(consumeSupply(player.water<33?age.teaCup:age.bread),'no provisions');
      stats.meals++;
    }
    assert(!advanceSurvival(dt),'respawned');
    advanceSky(dt);realmCycle(dt);
  }
  function elapse(time){
    while(time>1e-8){const dt=Math.min(.1,time);frame(dt);time-=dt;}
  }
  // Real eye ray, including occlusion and reach. No selected cell is edited
  // unless the player can hit it from the current position.
  function sight(x,y,z,top=false){
    const [a,b,c]=eyePos(),dx=x+.5-a,dy=y+(top?.99:.5)-b,dz=z+.5-c;
    player.yaw=Math.atan2(dx,-dz);
    player.pitch=clamp(Math.atan2(dy,Math.hypot(dx,dz)),-1.55,1.55);
    const h=aim();
    return h&&h.x===x&&h.y===y&&h.z===z?h:null;
  }
  function mine(x,y,z){
    const direct=sight(x,y,z),top=!direct,h=direct||sight(x,y,z,true);if(!h)return false;
    const kind=workSurfaces.get(h.id)?.kind;
    const tool=kind==='wood'?STONE_AXE:kind==='earth'&&inventory[SPADE]?SPADE:STONE_PICK;
    if(toolLife(tool)<6&&repairTool(tool,!inventory[tool]))stats.repairs++;
    if(inventory[tool])equip(tool);else equip(AIR);
    const plan=singleWork(h),time=plan.ms/1000+.12;
    assert(!masteryBarrier(heldTool(),h.id));
    const n=inventory[h.id];
    elapse(time);
    const end=sight(x,y,z,top);assert(end&&sameWork(plan,singleWork(end)));
    assert(workCell(heldTool(),end));assert.equal(inventory[h.id],n+1);
    stats.mined++;stats.dig+=time;if(road)stats.roadCuts++;
    return true;
  }
  function walk(axis,target){
    let attempts=0;
    while(Math.abs(target+.5-player[axis])>.025){
      const delta=target+.5-player[axis],sign=Math.sign(delta);
      const x=player.x,z=player.z;
      player.yaw=axis==='x'?sign*Math.PI/2:sign>0?Math.PI:0;
      frame(Math.min(.08,Math.abs(delta)/(4.75*1.72)),1);
      if(Math.abs(player.x-x)+Math.abs(player.z-z)>.001){attempts=0;continue;}
      assert(++attempts<50,'stuck at '+[x,player.y,z,axis,target]);
      if(!player.grounded&&!swimming())continue;
      const i=Math.floor(x),j=Math.floor(z),y=Math.floor(player.y);
      const a=i+(axis==='x'?sign:0),c=j+(axis==='z'?sign:0);
      // Cut steps up steep cliffs, clearing the ceiling before stepping.
      for(const pos of [[a,y+1,c],[i,y+2,j],[a,y+2,c],[a,y,c]]){
        if(solid(get(...pos))&&mine(...pos))break;
      }
    }
  }
  function visit(next){
    road=true;
    walk('z',hub.z+50);walk('x',next.x-51);
    walk('z',next.z+13);walk('x',next.x);
    road=false;elapse(.3);
  }
  function harvest(id,n,points){
    const target=inventory[id]+n;
    for(let pass=0;pass<3&&inventory[id]<target;pass++){
      for(const pos of points){
        if(inventory[id]>=target)break;
        if(get(...pos)===id)mine(...pos);
      }
    }
    assert(inventory[id]>=target,'insufficient '+book(id).name+' '+inventory[id]+'/'+target);
  }
  function supplies(counts){
    const x=hub.x,y=hub.h,z=hub.z;
    walk('x',x+7);walk('z',z+12);elapse(.2);
    const face=w.magic?10:12;
    harvest(w.common[1],counts.get(w.common[1]),[3,4,5].map(h=>[x+11,y+h,z+face]));
    harvest(w.common[0],counts.get(w.common[0]),[2,1].flatMap(h=>[0,-1,1].map(k=>[x+10,y+h,z+11+k])));
    for(let row=0;row<3;row++){
      if(row){walk('x',x+(row===1?-5:5));walk('z',z+12+row*4);}
      for(let col=0;col<4;col++){
        const n=row*4+(row%2?col:3-col),id=school.raw[n];
        const [u,v]=planet.realms.offsetFor(n);
        walk('x',x+u);elapse(.2);
        const cells=[4,3,2].map(h=>[x+u,y+h,z+v]);
        for(const j of [0,1])for(const i of [0,-1,1])cells.push([x+u+i,y+1,z+v+j]);
        harvest(id,counts.get(id),cells);
      }
    }
    walk('x',x);walk('z',z+13);elapse(.25);
    assert.equal(player.y,y+1);
  }
  function install(id,offset){
    const x=hub.x+offset,z=hub.z+10;
    equip(id);const h=sight(x,hub.h,z,true);
    assert(h&&h.adj[1]===hub.h+1,'no floor for '+book(id).name);
    assert.equal(place(h),'');elapse(.4);
    const block=sight(x,hub.h+1,z);assert.equal(block?.id,id);return block;
  }
  function save(){
    const pos=[player.x,player.y,player.z],stock=inventory.slice(),state=JSON.stringify(saveRealms());
    assert(storeGame());restoreGame();stats.saves++;
    assert.deepEqual(inventory,stock);assert.deepEqual([player.x,player.y,player.z],pos);
    assert.equal(JSON.stringify(saveRealms()),state);assert(!free);
  }
  // Back-propagate demand for every product, including one deployed charger
  // as well as the one required by the final recipe. All costs are paid by
  // realmCraft, with surplus carried normally in stock.
  function plan(){
    const counts=new Map(),runs=new Map();
    counts.set(school.made[28],1);
    for(const id of school.made.slice().reverse()){
      const d=book(id),n=Math.max(1,Math.ceil((counts.get(id)||0)/d.output));
      runs.set(id,n);
      for(const [k,q] of d.cost)counts.set(k,(counts.get(k)||0)+q*n);
    }
    counts.set(w.common[1],3);
    counts.set(school.raw[0],counts.get(school.raw[0])+2);
    counts.set(school.raw[1],counts.get(school.raw[1])+1);
    return {counts,runs};
  }
  function craft(id){
    const d=book(id);
    charge(d.power);
    assert.equal(realmCraft(id),'',d.name+' / '+orderProblem(id));
    stats.orders++;stats.power+=d.power;
  }
  function charge(n){
    const battery=school.made[18];
    while(p.power[body]+1e-8<n){
      if(!inventory[battery]&&inventory[w.common[1]])craft(battery);
      if(inventory[battery]){
        assert.equal(consumeCivil(battery),'');stats.charges++;
      }else{
        const start=p.power[body];elapse(1);stats.wait++;
        assert(p.power[body]>start,'no energy source');
      }
    }
  }
  for(const s of w.schools){
    const next=planet.bodies[body].hubs[s.index];
    if(hub&&travel==='foot')visit(next);
    school=s;hub=next;
    assert.equal(planet.profile(Math.floor(player.x),Math.floor(player.z)).hub.school,s.index);
    const {counts,runs}=plan();
    const forecast=civilForecast(s);
    assert.equal(forecast.external.length,0);
    assert.equal(forecast.energy,[...runs].reduce((n,[id,q])=>n+book(id).power*q,0));
    supplies(counts);
    assert.deepEqual(civilForecast(s).materialsNeeded,[]);
    const m=s.made;
    for(const id of m){
      for(let k=0;k<runs.get(id);k++)craft(id);
      if(id===m[6])install(id,-3);
      if(id===m[28])install(id,3);
    }
    install(m[30],-1);install(m[35],1);
    assert(!civilForecast(s).next);
    assert.equal(p.learned.size,prior+(s.index+1)*36);
    say(s.name,Math.round(stats.seconds),Math.round(stats.metres),stats.mined,stats.repairs,stats.charges);
    if(s.index===7||s.index===16)save();
    if(s.index===16){
      // Rations are local to a planet. Eat before leaving for a new world.
      if(voyage&&(player.water<65||player.food<65)){
        const ration=w.schools.find(t=>inventory[t.made[19]]);
        assert(ration);assert.equal(consumeCivil(ration.made[19]),'');stats.meals++;
      }
      charge(15);assert.equal(activateCivil(sight(hub.x+1,hub.h+1,hub.z+10)),'');assert.equal(realmHere().body,13-body);
      save();
      if(!scenario.stay){assert(civilReturn());assert.equal(realmHere().body,body);}
    }else if(travel==='relay'){
      charge(10);
      const power=p.power[body];
      assert.equal(activateCivil(sight(hub.x-1,hub.h+1,hub.z+10)),'');
      assert.equal(p.power[body],power-10);stats.relays++;
    }
  }
  assert(w.recipes.every(d=>p.learned.has(d.id)));
  assert.equal(player.xp,0);assert.equal(player.level,1);
  assert(inventory.every(n=>n>=0));assert(player.hp>0);
  stats.learned=p.learned.size-prior;
  assert.equal(stats.learned,612);assert.equal(stats.saves-before.saves,3);
  if(travel==='relay'){
    assert.equal(stats.relays,16);assert(stats.repairs>0&&stats.meals>0);
    assert.equal(stats.wait,0);assert(stats.orders<765&&stats.mined-before.mined<600);
  }
  if(voyage&&scenario.resume)voyage(controls);
  if(scenario.report)console.log(JSON.stringify(stats));
  return stats;
};
