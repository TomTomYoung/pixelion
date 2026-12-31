'use strict';
// Manual crafting uses the usual nearby station. A furnace batch reserves raw
// materials once, then works on its own. Process IDs stay stable across saves.
const programs=new Map();
function registerHeat(key,station,item,threshold,seconds,output,input=null,tools=[]){
  const recipe=recipes.find(r=>r[0]===item);
  if(programs.has(key)||!recipe)throw Error('Invalid process '+key);
  programs.set(key,{key,station,item,threshold,seconds,output,input:input||recipe[2],tools});
}
registerHeat('bloom',TATARA,KERA,65,12,3);
registerHeat('jewel',TATARA,TAMA,75,9,3,null,[MALLET]);
registerHeat('iron',FORGE,FE,60,10,5);
registerHeat('bloomIron',FORGE,FE,55,8,4,[[KERA,2]]);
registerHeat('plates',FORGE,IRON,50,6,5,null,[MALLET]);
registerHeat('steel',FORGE,STEEL,80,14,5);
registerHeat('pig',BLAST,PIG_IRON,90,15,7);
registerHeat('refine',CONVERTER,BILLET,80,12,5);
registerHeat('billetSteel',FORGE,STEEL,70,8,4,[[BILLET,2]]);
registerHeat('arcSteel',EAF,STEEL,85,8,2,[[SCRAP,6]]);
registerHeat('arcPot',EAF,FE,65,6,1,[[IRON_POT,2]]);
registerHeat('arcPan',EAF,FE,65,6,1,[[PAN,4]]);
registerHeat('bisque',KILN,BISQUE,45,8,3);
registerHeat('bowl',KILN,BOWL,70,9,2);
registerHeat('plate',KILN,PLATE,75,10,2);
registerHeat('cup',KILN,TEACUP,70,9,2);
registerHeat('crock',KILN,STORAGE_JAR,85,15,2);
function needsAir(d){return d.id===BLAST||d.id===CONVERTER;}
function furnaceState(d){
  return d.heat??={temperature:0,air:0,key:'',left:0,progress:0,ready:0};
}
// One partially filled tray per process. A complete set moves into the
// same 16-batch queue as a hand-loaded charge. Tooling remains in the tray.
const heatRoom=(h,p)=>16-h.left-Math.ceil(h.ready/p.output);
function startHeatLine(d,key){
  const p=programs.get(key),h=furnaceState(d);
  if(!p||p.station!==d.id||h.auto||h.left||h.ready&&h.key!==key)return false;
  h.key=key;h.auto=true;h.tray={};return true;
}
function heatLimit(p,id){
  return p.tools.includes(id)?1:p.input.find(([m])=>m===id)?.[1]||0;
}
function heatAccepts(d,id){
  const h=d.heat;
  if(!h?.auto)return false;
  const p=programs.get(h.key);
  return heatRoom(h,p)>0&&(h.tray[id]||0)<heatLimit(p,id);
}
function receiveHeat(d,id){
  if(!heatAccepts(d,id))return false;
  const h=d.heat,p=programs.get(h.key);
  h.tray[id]=(h.tray[id]||0)+1;
  if(p.tools.every(t=>h.tray[t])&&p.input.every(([m,n])=>h.tray[m]===n)){
    for(const [m] of p.input)delete h.tray[m];
    h.left++;
  }
  return true;
}
function stopHeatLine(d){
  const h=furnaceState(d);
  if(!h.auto)return;
  for(const [id,n] of Object.entries(h.tray)){
    moveWear(h.tray,inventory,+id,n);inventory[id]+=n;
  }
  h.tray={};h.auto=false;emptyHeat(d,true);
}
function furnaceCargo(h){
  if(!h)return 0;
  const p=programs.get(h.key);
  return p?h.ready+h.left*p.input.reduce((a,[,n])=>a+n,0)+
    Object.values(h.tray||{}).reduce((a,b)=>a+b,0):0;
}
function furnaceBusy(key){
  const h=devices.get(key)?.heat;
  return !!furnaceCargo(h);
}
function heatAvailable(d,p){
  if(!p||p.station!==d.id||!p.tools.every(id=>free||inventory[id]))return 0;
  const h=furnaceState(d);
  if(h.auto||h.key&&h.key!==p.key)return 0;
  return Math.min(heatRoom(h,p),...p.input.map(([id,n])=>Math.floor(inventory[id]/n)));
}
function loadHeat(d,key,all=false){
  const p=programs.get(key),count=Math.min(heatAvailable(d,p),all?16:1);
  if(count<1)return 0;
  for(const [id,n] of p.input)inventory[id]-=count*n;
  const h=furnaceState(d);
  h.key=key;h.left+=count;
  return count;
}
function emptyHeat(d,cancel=false){
  const h=furnaceState(d),p=programs.get(h.key);
  if(!p)return 0;
  const qty=cancel?h.left:h.ready;
  if(cancel){
    for(const [id,n] of p.input)inventory[id]+=qty*n;
    h.left=0;h.progress=0;
  }else{
    inventory[p.item]+=qty;h.ready=0;
  }
  if(!h.auto&&!h.left&&!h.ready)h.key='';
  return qty;
}
function saveHeat(){
  return [...devices.values()].filter(d=>d.heat).map(d=>[d.key,d.id,d.heat,saveWear(d.heat.tray)]);
}
function restoreHeat(records){
  if(!Array.isArray(records))return;
  for(const row of records){
    if(!Array.isArray(row))continue;
    const [key,id,h]=row,d=devices.get(key);
    if(!d||d.id!==id||!isFurnace(id)||!h)continue;
    const p=programs.get(h.key),state=furnaceState(d);
    if(Number.isFinite(h.temperature))state.temperature=clamp(h.temperature,0,100);
    if(Number.isFinite(h.air))state.air=clamp(h.air,0,15);
    if(!p||p.station!==id||!Number.isInteger(h.left)||!Number.isInteger(h.ready)||
       h.left<0||h.ready<0||h.left+Math.ceil(h.ready/p.output)>16||!(h.ready||h.left||h.auto===true))continue;
    if(h.auto===true){
      state.auto=true;state.tray={};
      for(const id of [...p.tools,...p.input.map(([m])=>m)]){
        const n=h.tray?.[id];
        if(Number.isInteger(n)&&n>0&&n<=heatLimit(p,id))state.tray[id]=n;
      }
      loadWear(state.tray,row[3]);
      if(h.left&&p.tools.some(t=>!state.tray[t])){state.auto=false;state.tray={};continue;}
    }
    Object.assign(state,{key:h.key,left:h.left,ready:h.ready,
      progress:h.left&&Number.isFinite(h.progress)?clamp(h.progress,0,p.seconds):0});
  }
}
function heatSource(d){return d.id===EAF?poweredLoads.has(d.key):fires.has(d.key);}
function canBlow(d){return d.id===BLOWER&&Math.abs(d.rpm)>=20&&Math.abs(d.rpm)<=120&&!d.jam;}
function blastTargets(d){
  return axes.flatMap(axis=>[-1,1].map(s=>neighbour(d,axis,s))).filter(b=>b&&isFurnace(b.id)&&b.id!==EAF&&b.id!==KILN);
}
function airSource(d){
  return d.id!==EAF&&d.id!==KILN&&axes.some(axis=>[-1,1].some(s=>{
    const b=neighbour(d,axis,s);return b&&canBlow(b);
  }));
}
function blowerLabel(d){
  if(!canBlow(d))return !d.rpm?'停止中':Math.abs(d.rpm)<20?'増速が必要':'減速が必要';
  const n=blastTargets(d).length;
  return n?n+'基に送風中':'隣に炉が必要';
}
function heatStatus(d){
  const h=furnaceState(d),p=programs.get(h.key);
  if(!heatSource(d))return d.id===EAF?'未通電':'消火中';
  if(h.left&&h.temperature<p.threshold)return '予熱中';
  if(h.left&&needsAir(d)&&!h.air&&!airSource(d))return '送風待ち';
  if(h.left)return '加工 '+Math.floor(100*h.progress/p.seconds)+'%';
  if(h.ready)return '完成 '+h.ready+'個';
  if(h.auto){
    const missing=p.tools.find(m=>!h.tray[m])||p.input.find(([m,n])=>!(h.tray[m]>=n))?.[0];
    if(missing)return materials[missing][0]+'待ち';
  }
  return '投入待ち';
}
function tickHeat(dt){
  updateGrid();
  for(const d of devices.values()){
    if(!isFurnace(d.id))continue;
    const h=furnaceState(d);
    if(!heatSource(d)){
      h.temperature=Math.max(0,h.temperature-7*dt);h.air=Math.max(0,h.air-dt);continue;
    }
    const powered=airSource(d);
    const boost=powered?dt:Math.min(dt,h.air);
    h.air=Math.max(0,h.air-dt);
    heatStep(h,boost,powered?2:1.5);
    heatStep(h,dt-boost,1,!needsAir(d));
  }
}
function heatStep(h,dt,multiplier,advancing=true){
  if(!dt)return;
  const p=programs.get(h.key),before=h.temperature,rate=5*multiplier;
  h.temperature=Math.min(100,before+dt*rate);
  if(!advancing||!h.left||!p)return;
  h.progress+=Math.max(0,dt-Math.max(0,p.threshold-before)/rate)*multiplier;
  while(h.left&&h.progress+1e-8>=p.seconds){
    h.progress=Math.max(0,h.progress-p.seconds);h.left--;h.ready+=p.output;
  }
  if(!h.left)h.progress=0;
}
