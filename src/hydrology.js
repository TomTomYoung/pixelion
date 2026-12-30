'use strict';
// Only player-built intakes release water. Flow is a derived overlay on air:
// it never becomes a source, a mined resource or a permanent terrain edit.
const streams=new Set(),pipeHead=new Map();
let waterClock=0,waterStamp='',fronts=[];
function resetWater(){
  streams.clear();pipeHead.clear();waterStamp='';waterClock=0;fronts=[];
}
function saveWater(){
  const rows=[];
  for(const d of devices.values())if(d.id===PIPE&&d.outlet!=null)rows.push([d.key,d.outlet]);
  return rows;
}
function loadWater(rows){
  if(!Array.isArray(rows))return;
  for(const row of rows){
    const d=Array.isArray(row)&&devices.get(row[0]);
    if(d?.id===PIPE&&Number.isInteger(row[1])&&row[1]>=0&&row[1]<6)d.outlet=row[1];
  }
}
const pipeNames=['下','上','東','西','南','北'];
const pointOf=d=>[d.x,d.y,d.z];
const waterNext=(p,i)=>p.map((n,j)=>n+facesAround[i][j]);
function canFlow(p,i){
  return details.allows(gridSide(p,[1,0,2][i>>1],i===1||i===2||i===4),'water');
}
function reservoir(p){
  return get(...p)===WATER&&!streams.has(index(...p));
}
function intake(d,natural=false){
  const p=pointOf(d);
  return facesAround.some((v,i)=>i!==1&&canFlow(p,i)&&
    (natural?reservoir(waterNext(p,i)):get(...waterNext(p,i))===WATER));
}
function pipeLabel(d){
  if(!d)return '';
  const h=pipeHead.get(d.key),s=h==null?'水源なし':h>d.y?'通水中 ↑'+(h-d.y):'通水中';
  if(d.outlet==null)return s;
  const p=pointOf(d),q=waterNext(p,d.outlet),side=pipeNames[d.outlet];
  if(!canFlow(p,d.outlet)||solid(get(...q)))return side+'側が塞がっています';
  if(h==null)return side+'側を開栓 ・ 水源なし';
  return q[1]>h?'水圧不足 ・ 揚水ねじが必要':side+'へ放水中';
}
function tapPipe(hit){
  const d=devices.get(heatKey(hit));
  if(d?.id!==PIPE)return '陶管を狙ってください';
  if(d.outlet!=null){
    delete d.outlet;waterStamp='';return '放水を止めました';
  }
  const p=pointOf(d),i=facesAround.findIndex(v=>v.every((n,j)=>p[j]+n===hit.adj?.[j]));
  if(i<0||!inside(...hit.adj)||!canFlow(p,i)||
    (get(...hit.adj)!==AIR&&!streams.has(index(...hit.adj))))return '放水できる空いた面を狙ってください';
  d.outlet=i;waterStamp='';
  return pipeLabel(d);
}
// Head denotes the highest reachable Y. A low branch cannot prime a crest
// above this level. Keep the strongest feed at a junction, even in a loop.
function supplyPipes(pumps){
  pipeHead.clear();
  const queue=[];
  function offer(p,h){
    if(p[1]>h||get(...p)!==PIPE)return;
    const k=index(...p);
    if((pipeHead.get(k)??-Infinity)>=h)return;
    pipeHead.set(k,h);queue.push([p,h]);
  }
  for(const d of devices.values())if(d.id===PIPE){
    const p=pointOf(d);
    if(facesAround.some((v,i)=>i>=2&&canFlow(p,i)&&reservoir(waterNext(p,i))))offer(p,d.y);
  }
  for(const d of pumps){
    const p=pointOf(d);
    for(let i=0;i<6;i++)if(canFlow(p,i))offer(waterNext(p,i),d.y+2);
  }
  for(let n=0;n<queue.length;n++){
    const [p,h]=queue[n];
    if(pipeHead.get(index(...p))!==h)continue;
    for(let i=0;i<6;i++)if(canFlow(p,i))offer(waterNext(p,i),h);
  }
}
function fedByPipe(d){
  const p=pointOf(d);
  return facesAround.some((v,i)=>{
    const q=waterNext(p,i);
    return get(...q)===PIPE&&canFlow(p,i)&&(pipeHead.get(index(...q))??-Infinity)>=d.y;
  });
}
function planWater(pumps){
  supplyPipes(pumps);
  const queue=[],reach=new Set();
  const empty=p=>inside(...p)&&p[1]>BOTTOM&&(get(...p)===AIR||streams.has(index(...p)));
  function pour(p,step=0,side=0){
    if(!empty(p)||reach.size>=3072)return;
    const k=index(...p);
    if(!reach.has(k)){
      reach.add(k);queue.push({p,step,side});
    }
  }
  for(const d of devices.values())if(d.id===PIPE&&d.outlet!=null&&pipeHead.has(d.key)){
    const p=pointOf(d),q=waterNext(p,d.outlet);
    if(canFlow(p,d.outlet)&&q[1]<=pipeHead.get(d.key))pour(q);
  }
  for(const [key,f] of details.panels){
    const h=f.hinge;
    if(h?.style!=='sluice')continue;
    const aperture=leafKey(leafRoot(key,h),{...h,open:false});
    if(!details.allows(aperture,'water'))continue;
    const [axis,...a]=gridParts(aperture),b=shiftCell(a,axis,-1);
    if(reservoir(a))pour(b);
    if(reservoir(b))pour(a);
  }
  // Gravity first. A falling column spreads again only when it meets a floor.
  // The queue is breadth-first so every layer can be drawn in a single tick.
  fronts=[];
  for(let n=0;n<queue.length;n++){
    const {p,step,side}=queue[n],k=index(...p);
    if(!streams.has(k))(fronts[step]??=[]).push(p);
    if(step>=22)continue;
    const below=waterNext(p,0);
    if(canFlow(p,0)&&(empty(below)||reservoir(below))){
      pour(below,step+1,side);continue;
    }
    if(side<6)for(let i=2;i<6;i++)if(canFlow(p,i))pour(waterNext(p,i),step+1,side+1);
  }
  for(const k of streams)if(!reach.has(k)){
    streams.delete(k);
    if(blockAt(k)===WATER)waterCell(cellAt(k),AIR);
  }
  fronts=fronts.filter(Boolean);
}
function waterCell([x,y,z],id){
  put(x,y,z,id);
  if(typeof invalidate==='function')invalidate(x,z);
}
function tickWater(dt){
  waterClock+=dt;
  if(waterClock<.15)return;
  const count=Math.floor(waterClock/.15);
  waterClock-=count*.15;
  const pumps=[];
  for(const d of devices.values())if(d.id===SCREW_PUMP&&pumping(d)&&intake(d,true))pumps.push(d);
  const stamp=[hullRevision,details.rev,...pumps.map(d=>d.key)].join('/');
  if(waterStamp!==stamp){waterStamp=stamp;planWater(pumps);}
  for(let n=0;n<count&&fronts.length;n++)for(const p of fronts.shift()){
    if(get(...p)!==AIR)continue;
    waterCell(p,WATER);streams.add(index(...p));
  }
}
