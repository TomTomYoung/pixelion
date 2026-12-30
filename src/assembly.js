'use strict';
// An explicit, inclusive build volume. No flood fill into a neighbouring factory.
const hullSize=(a,b)=>axes.map(i=>1+Math.abs(a[i]-b[i]));
function inspectHull(a,b){
  if(![a,b].every(p=>Array.isArray(p)&&p.length===3&&p.every(Number.isInteger)&&inside(...p)))return {error:'島の外です'};
  const lo=axes.map(i=>Math.min(a[i],b[i])),hi=axes.map(i=>Math.max(a[i],b[i]));
  const size=hullSize(a,b);
  if(size.some(n=>n>16))return {error:'各辺を16マス以内にしてください'};
  const within=(p,extra=()=>0)=>axes.every(i=>p[i]>=lo[i]&&p[i]<=hi[i]+extra(i));
  const cells=new Map(),panels=new Map(),edges=new Map(),points=new Map();
  for(let x=lo[0];x<=hi[0];x++)for(let z=lo[2];z<=hi[2];z++)for(let y=lo[1];y<=hi[1];y++){
    const key=index(x,y,z),id=blockAt(key);
    if(id===AIR)continue;
    if(!solid(id)||changes.get(key)!==id)return {error:'地形・水・草を範囲から外してください　'+[x,y,z]};
    if(burning.has(key)||hauling?.key===key)return {error:'消火・荷車の切り離しが必要です'};
    cells.set(key,{key,id,pos:[x,y,z],device:devices.get(key),box:chests.get(key),fuel:fuelSeconds.get(key),
      lit:fires.has(key),crop:crops.get(key)});
  }
  if(!cells.size)return {error:'設置したブロックを選んでください'};
  const owns=p=>p.startsWith('B:')?within(gridParts(p).slice(1)):p.startsWith('F:')&&panels.has(p.slice(2));
  for(const [k,face] of details.panels){
    const [axis,...v]=gridParts(k);
    if(face.parent===loose?within(v,i=>+(i===axis)):owns(face.parent))panels.set(k,face);
  }
  for(const [key,f] of panels)if(f.hinge&&leafMembers(key).some(m=>!panels.has(m.key)))
    return {error:'蝶番でつながる面をすべて選んでください'};
  for(const [group,map] of [['edges',edges],['points',points]])for(const [k,part] of details[group]){
    const [axis,...v]=gridParts(k);
    const selected=[...part.parents].filter(p=>p===loose?within(v,i=>+(i!==axis)):owns(p));
    if(!selected.length)continue;
    if(selected.length!==part.parents.size)return {error:'範囲外と共有する部品を外してください　'+v};
    map.set(k,part);
  }
  return {lo,hi,cells,panels,edges,points};
}
// Plan first. Not even a chest, paid claim or motor cache changes on rejection.
function shiftHull(a,b,axis,step,underPower=false,transfer=null){
  if(vessel?.flying&&!underPower)return '操縦を終えてから移動してください';
  const plan=inspectHull(a,b);
  if(plan.error)return plan.error;
  if(!axes.includes(axis)||Math.abs(step)!==1||!Number.isInteger(step))return '移動方向が不正です';
  const {lo,hi,cells,panels}=plan;
  if(transfer&&(!underPower||!planet||!vessel?.flying||a!==vessel.lo||b!==vessel.hi||
    !Array.isArray(transfer)||transfer.length!==3||!transfer.every(Number.isSafeInteger)||
    planet.zone(lo[0])===planet.zone(lo[0]+transfer[0])))return '天体間の航路が不正です';
  const move=p=>transfer?p.map((n,i)=>n+transfer[i]):shiftCell(p,axis,step);
  if(!inside(...move(lo))||!inside(...move(hi)))return '飛行・建築範囲の端です';
  const translate=k=>{
    const v=k.split(':');
    return [...v.slice(0,-3),...move(v.slice(-3).map(Number))].join(':');
  };
  const owner=p=>p===loose?p:translate(p);
  const wall=k=>details.panels.has(k)&&!panels.has(k);
  const vacated=p=>inside(...p)&&cells.has(index(...p));
  const clear=p=>inside(...p)&&(get(...p)===AIR||vacated(p))&&
    !(p[1]>BOTTOM&&crops.has(index(...shiftCell(p,1,-1)))&&!cells.has(index(...shiftCell(p,1,-1))));
  // Keep the new leading plane empty too. Otherwise a subsequent move
  // would silently pick up a different build inside an empty cabin.
  const [u,v]=panelAxes[axis],front=step>0?hi[axis]:lo[axis];
  if(transfer){
    // A jump has no intervening cells. Check the entire landing volume,
    // including the air in the cabin, before mutating either world.
    for(let x=lo[0];x<=hi[0];x++)for(let y=lo[1];y<=hi[1];y++)for(let z=lo[2];z<=hi[2];z++){
      const p=move([x,y,z]);
      if(!clear(p))return '着陸地点が塞がっています　'+p;
    }
  }else for(let i=lo[u];i<=hi[u];i++)for(let j=lo[v];j<=hi[v];j++){
    const p=[];p[axis]=front;p[u]=i;p[v]=j;
    if(!clear(move(p))||wall(gridSide(p,axis,step>0)))return '範囲の行く先が塞がっています　'+move(p);
  }
  const supported=p=>vacated(shiftCell(p,1,-1))||
    panels.get(gridKey(1,p))?.pass.person===false;
  const riders=[],standing=new Set();
  for(const o of [...foodActors,...herd]){
    if(o.gone||!o.node)continue;
    const nodes=o.to?[o.node,o.to]:[o.node];
    if(nodes.some(supported)){
      if(!nodes.every(supported))return '生き物が乗り降りしています';
      riders.push(o);
    }else for(const n of nodes)standing.add(n.join());
  }
  if(transfer)for(const p of standing)if(inVessel(p.split(',').map(Number),{lo:move(lo),hi:move(hi)}))
    return '着陸地点に生き物がいます';
  for(const o of riders)for(const p of [o.node,o.to].filter(Boolean)){
    const k=gridSide(p,axis,step>0);
    if(!clear(move(p))||standing.has(move(p).join())||!transfer&&wall(k)&&!details.allows(k,'person'))return '生き物の移動先が塞がっています';
  }
  const pos=[player.x,player.y,player.z],feet=[Math.floor(player.x),Math.round(player.y),Math.floor(player.z)];
  const ride=!player.fly&&Math.abs(player.y-feet[1])<.025&&supported(feet);
  if(underPower&&!ride)return '船の床に立ってください';
  const [low,high]=bodyBounds(...(ride?move(pos):pos));
  const hits=p=>axes.every(i=>high[i]>p[i]+1e-5&&low[i]<p[i]+1-1e-5);
  if(ride){
    if(!inside(...low)||!inside(...high))return '乗員が島の外に出ます';
    for(let x=Math.floor(low[0]+1e-5);x<high[0]-1e-5;x++)
      for(let y=Math.floor(low[1]+1e-5);y<high[1]-1e-5;y++)
        for(let z=Math.floor(low[2]+1e-5);z<high[2]-1e-5;z++)
          if(solid(get(x,y,z))&&!vacated([x,y,z])||standing.has([x,y,z].join()))return '乗員の移動先が塞がっています';
    const swept=transfer?[low,high]:bodyBounds();if(!transfer)swept[step>0?1:0][axis]+=step;
    for(const [k,face] of details.panels)if(!panels.has(k)&&!face.pass.person&&intersectsPlane(k,...swept))return '乗員の前に面があります';
  }
  for(const c of cells.values()){
    const q=move(c.pos);
    if(!clear(q)||!transfer&&wall(gridSide(c.pos,axis,step>0))||hits(q)||standing.has(q.join()))return '移動先に障害物があります　'+q;
    if(c.crop){
      const top=shiftCell(q,1);
      if(!clear(top)||wall(gridKey(1,top)))return '作物の上を空けてください';
    }
  }
  if(underPower){
    // A loose part inside the next box would be silently carried on the next step.
    const min=move(lo),max=move(hi);
    for(const group of ['panels','edges','points'])for(const [key,part] of details[group]){
      if(plan[group].has(key)||!transfer&&!(part.parent===loose||part.parents?.has(loose)))continue;
      const [a,...p]=gridParts(key);
      const extra=i=>group==='panels'?+(i===a):+(i!==a);
      if(axes.every(i=>p[i]>=min[i]&&p[i]<=max[i]+extra(i)))return '範囲の行く先に独立した部品があります　'+key;
    }
  }
  const parts=[];
  for(const group of ['panels','edges','points'])for(const [k,part] of plan[group]){
    const dst=translate(k),target=details[group].get(dst);
    if(target&&!plan[group].has(dst)){
      if(underPower)return '地上の部品との干渉　'+dst;
      if(group==='panels'||part.type!==target.type||[...part.parents].some(p=>target.parents.has(owner(p))))
        return '移動先の部品が競合します　'+dst;
    }
    if(group==='panels'){
      if(!part.pass.person&&intersectsPlane(dst,low,high))return '面が乗員に当たります';
      const [normal,...p]=gridParts(dst);
      for(const v of [p,shiftCell(p,normal,-1)])if(inside(...v)&&solid(get(...v))&&!vacated(v)){
        const other=v===p?shiftCell(p,normal,-1):p;
        if(inside(...other)&&solid(get(...other))&&!vacated(other))return '面が壁に埋まります';
      }
    }
    parts.push({group,k,dst,part});
  }
  // Clear every source before installing any destination: translated volumes overlap.
  for(const {group,k} of parts){
    details[group].delete(k);
    if(group==='panels'&&typeof movingGates!=='undefined')movingGates.delete(k);
  }
  for(const {group,dst,part} of parts){
    if(group==='panels')details.panels.set(dst,{...part,parent:owner(part.parent)});
    else for(const p of part.parents)details.claim(details[group],dst,part.type,owner(p),!!part.paid?.has(p));
  }
  details.rev++;
  const write=(p,id)=>{
    setBlock(...p,id);
    if(typeof invalidate==='function')invalidate(p[0],p[2]);
  };
  for(const c of cells.values())write(c.pos,AIR);
  for(const c of cells.values()){
    const q=move(c.pos),[x,y,z]=q,key=index(...q);
    write(q,c.id);
    if(c.device){
      const d=c.device;Object.assign(d,{x,y,z,key});delete d.ports;
      devices.set(key,d);
    }
    if(c.box)chests.set(key,c.box);
    if(c.fuel!==undefined)fuelSeconds.set(key,c.fuel);
    if(c.lit){fires.add(key);litBlocks.set(key,[x+.5,y+.5,z+.5]);}
    if(c.crop)crops.set(key,{...c.crop,x,y,z});
  }
  if(ride){const [x,y,z]=move(pos);Object.assign(player,{x,y,z});}
  for(const o of riders){
    if(o.species!==undefined&&o.home&&supported(o.home))o.home=move(o.home);
    o.node=move(o.node);if(o.to)o.to=move(o.to);
    [o.x,o.y,o.z]=move([o.x,o.y,o.z]);
  }
  shiftRegistration(lo,hi,move);solveDrive();
  return '';
}
