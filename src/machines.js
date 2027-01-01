'use strict';
// Raw materials remain in the input bin until a whole batch completes.
// No partial product, no unearned progress from idle or over-speed rotation.
function millRecipe(d){
  if(d.id===SAWMILL&&nature.mill[d.sawLog])return nature.mill[d.sawLog];
  return d.id===POWER_HAMMER&&d.billet?steelPress:processing[d.id];
}
function heatForHammer(d){
  return d.id!==POWER_HAMMER||blastTargets(d).some(b=>b.id===FORGE&&fires.has(b.key));
}
function switchHammer(d){
  if(d.id!==POWER_HAMMER||machineBusy(d.key))return false;
  d.billet=!d.billet;bins(d).work=0;return true;
}
function bins(d){
  return d.bin??={stock:0,ready:0,work:0,auto:false};
}
function machineBusy(key){
  const b=devices.get(key)?.bin;
  return !!(b?.stock||b?.ready);
}
function feedMachine(d,all=false,source=inventory){
  const p=millRecipe(d),b=bins(d);
  const batches=Math.min(Math.floor(stockOut(source,p.raw)/p.need),32-b.stock/p.need,all?32:1);
  if(batches<1)return 0;
  const n=Math.floor(batches)*p.need;
  source[p.raw]-=n;b.stock+=n;return n;
}
function unloadMachine(d,raw=false,dest=inventory){
  const p=millRecipe(d),b=bins(d),key=raw?'stock':'ready',id=raw?p.raw:p.out;
  const n=Math.min(b[key],stockRoom(dest,id));
  b[key]-=n;dest[id]=(dest[id]||0)+n;
  if(raw)b.work=0;
  return n;
}
// Gravity settles particles even with the shaft disconnected. A driven
// paddle supplies additional cycles, without bypassing the water filter.
function settlingRate(d){
  if(!pumpSource(d)&&!fedByPipe(d))return 0;
  // A second unobstructed pond intake halves the early gravity-only wait.
  // Streams and pipes keep the base rate. Never multiply the shaft bonus.
  const p=pointOf(d);
  const dual=planet?.realms&&facesAround.filter((_,i)=>i!==1&&canFlow(p,i)&&reservoir(waterNext(p,i))).length>=2;
  return ((dual?60:30)+(d.jam?0:Math.min(120,Math.abs(d.rpm||0))))/60;
}
function machineState(d){
  const b=bins(d),p=millRecipe(d),rpm=Math.abs(d.rpm);
  if(b.ready+p.give>p.give*32)return '完成品が満杯';
  if(b.stock<p.need)return b.ready?'完成 '+b.ready+'個':'材料待ち';
  if(!heatForHammer(d))return '隣に点火中の製錬炉が必要';
  if(d.id===SETTLER)return !settlingRate(d)?'取水不可 ・ 水の横か真上、または通水中の陶管に接続':'沈殿中 '+Math.floor(100*b.work/p.turns)+'%';
  if(!rpm||d.jam)return '動力待ち';
  if(rpm<p.min)return '増速が必要';
  if(rpm>p.max)return '減速が必要';
  return '加工 '+Math.floor(100*b.work/p.turns)+'%';
}
function pipeBoxes(d){
  // Vertical shafts use a horizontal material path, west to east.
  const axis=d.axis===1?0:1,sign=d.axis===1?-1:1;
  return [sign,-sign].map(s=>{
    const n=shiftCell([d.x,d.y,d.z],axis,s);
    if(get(...n)!==CHEST)return null;
    const k=index(...n);
    if(!chests.has(k))chests.set(k,Array(materials.length).fill(0));
    return chests.get(k);
  });
}
function machineRate(d,p){
  const rpm=Math.abs(d.rpm);
  return d.id===SETTLER?settlingRate(d):d.jam||rpm<p.min||rpm>p.max||!heatForHammer(d)?0:rpm/60;
}
function runMachine(d,dt){
  const p=millRecipe(d),b=bins(d),rate=machineRate(d,p);
  if(!rate)return;
  const [source,dest]=b.auto?pipeBoxes(d):[];
  if(dest&&b.ready)unloadMachine(d,false,dest);
  let available=dt*rate;
  while(available>0){
    if(b.ready+p.give>32*p.give)break;
    if(b.stock<p.need&&source)feedMachine(d,false,source);
    if(b.stock<p.need)break;
    const step=Math.min(available,p.turns-b.work);
    b.work+=step;available-=step;
    if(b.work+1e-8<p.turns)break;
    b.work=0;b.stock-=p.need;b.ready+=p.give;
    if(dest)unloadMachine(d,false,dest);
  }
}
