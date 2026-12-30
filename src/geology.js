'use strict';
// Sparse 16×16 columns outside the original island map. All decisions depend
// on absolute positions and a private seed, never on chunk visitation order.
function makeGeology(seed,version,ids){
  const {ROCK,WATER,AIR,SAND,SOIL,GRASS,BOTTOM,H,age}=ids;
  const size=1024,stride=1280,span=size,chunk=16,height=H-BOTTOM;
  const cache=new Map(),edits=new Map(),limit=160;
  let recent=-1,data;
  function rand(x,z,s=0){
    let h=seed^Math.imul(x,374761393)^Math.imul(z,668265263)^Math.imul(s,1442695041);
    h=Math.imul(h^(h>>>13),1274126177);
    return ((h^(h>>>16))>>>0)/4294967296;
  }
  const mix=(a,b,k)=>a+(b-a)*k,smooth=t=>t*t*(3-2*t);
  const bound=t=>Math.max(0,Math.min(1,t));
  function noise(x,z,r,s){
    const a=Math.floor(x/r),b=Math.floor(z/r),u=smooth(x/r-a),v=smooth(z/r-b);
    return mix(mix(rand(a,b,s),rand(a+1,b,s),u),mix(rand(a,b+1,s),rand(a+1,b+1,s),u),v);
  }
  const history=[],sites=[];
  function event(time,label,note){history.push({time,label,note});}
  event(4200+Math.floor(rand(3,4)*300),'地殻の形成','海盆と大陸の基盤が固まった。');
  const zone=x=>Math.floor(x/stride);
  function profile(x,z){
    const body=zone(x),u=x-body*stride;
    const coast=smooth(bound((Math.max(x,z)-144)/42));
    const upland=10+(noise(x,z,130,1)-.5)*40+(noise(x,z,39,2)-.5)*15+(noise(x,z,10,3)-.5)*5;
    const p={x,z,u,body,coast,h:upland,water:-1,kind:'丘陵'};
    // Relief passes operate on a continuous height, before voxel rounding.
    p.h=Math.max(-90,Math.min(60,Math.floor(mix(-10,p.h,coast))));
    if(p.h<=-1)p.kind='海底';
    return p;
  }
  const offset=(x,y,z)=>((z&15)*16+(x&15))*height+y-BOTTOM;
  const keyOf=(x,z)=>(z>>4)*512+(x>>4);
  function column(a,x,z){
    const p=profile(x,z),i=offset(x,0,z),h=p.h;
    a.fill(ROCK,i+BOTTOM,i+h+1);
    a.fill(h<=1?SAND:SOIL,i+h-2,i+h+1);
    if(h>1)a[i+h]=GRASS;
    if(h<p.water)a.fill(WATER,i+h+1,i+p.water+1);
    // Subsurface and surface detail passes.
  }
  function fetchChunk(x,z){
    const k=keyOf(x,z);
    if(k===recent)return data;
    let a=cache.get(k);
    if(a)cache.delete(k);
    else{
      a=new Uint16Array(chunk*chunk*height);
      const x0=x&~15,z0=z&~15;
      for(let u=x0;u<x0+chunk;u++)for(let v=z0;v<z0+chunk;v++)column(a,u,v);
      for(const [i,id] of edits.get(k)||[])a[i]=id;
      if(cache.size>=limit)cache.delete(cache.keys().next().value);
    }
    cache.set(k,a);recent=k;data=a;return a;
  }
  function read(x,y,z){return fetchChunk(x,z)[offset(x,y,z)];}
  function write(x,y,z,id){
    const i=offset(x,y,z),k=keyOf(x,z);
    fetchChunk(x,z)[i]=id;
    if(!edits.has(k))edits.set(k,new Map());
    edits.get(k).set(i,id);
  }
  const contains=(x,z)=>x>=0&&x<span&&x%stride<size&&z>=0&&z<size;
  history.sort((a,b)=>b.time-a.time);
  return {read,write,contains,zone,size,stride,span,profile,history,sites,limit,get resident(){return cache.size;}};
}
if(typeof module!=='undefined')module.exports=makeGeology;
