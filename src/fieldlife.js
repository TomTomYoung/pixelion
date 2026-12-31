'use strict';
// One small working set around the player. Stable keys, not ephemeral poses,
// survive a save. Decorative stems and dots never occupy construction slots.
const field={patches:[],walkers:[],seen:new Set(),observed:new Set(),rest:new Map(),tag:'',time:0};
const wildAnimals=[
  ['ノウサギ','hare','#cbac92',2.5],['ニホンジカ','deer','#ba6e3c',1.7],
  ['キタキツネ','fox','#ef942f',2.1],['リクガメ','shell','#859848',.55],
  ['アマガエル','frog','#88c54d',1.8],['ヤシガニ','crab','#b45042',1.35],
  ['オオサンショウウオ','newt','#655470',.85],['イノシシの子','boar','#824933',1.45],
  ['シロウサギ','hare','#f1f5ed',2.2],['カモノハシ','bill','#966039',1.25]
].map(([name,form,color,speed],i)=>({name,form,color,speed,i}));
// Flora / insects / larger inhabitants. The index in each pool is stable between visits.
const wildCommunity={
  温帯:[[0,1,3,4],[0,4,5,6,8],[0,1,7]],草原:[[0,0,3],[0,1,6,7,9],[0,1]],
  山地:[[0,3,4],[5,9,8],[1,2]],寒帯:[[1,3,4],[6,9],[2,8]],
  桜林:[[0,0,1],[0,1,7,9],[0,1]],丘陵:[[0,3,1],[1,7,8],[0,7]],
  乾燥地:[[3,3,0],[6,9],[3,2]],河畔:[[0,2,4],[2,3,9],[4,9]],
  湿地:[[0,4,3],[2,3,6],[4,9]],汽水林:[[2,1,4],[2,3,8],[4,5]],
  雨林:[[2,1,0,2],[1,4,5,8],[4,7]],海岸:[[0,3,1],[2,9],[3,5]],
  火山:[[3,4],[5,8],[3]],地底:[[5,5,4],[10,11],[6]]
};
function commonMaterial(id){
  if(nature.timber[id])return LOG;
  if(nature.lumber[id])return WOOD;
  if(nature.stone[id])return ROCK;
  if(nature.leaves.includes(id))return LEAF;
  return [POLLEN,BERRY,CORD,STICK,SOIL_RICH,GLOW_DUST][nature.flora.indexOf(id)];
}
function convertSample(id){
  const raw=commonMaterial(id);
  if(!raw||free||!inventory[id]||!stockRoom(inventory,raw))return false;
  inventory[id]--;inventory[raw]++;return true;
}
function saveField(){
  if(planet?.wild)return {rest:[...field.rest],seen:[...field.seen],observed:[...field.observed]};
}
function loadField(data){
  field.time=0;field.tag='';field.patches=[];field.walkers=[];
  field.seen.clear();field.observed.clear();field.rest.clear();
  if(!planet?.wild||!data)return;
  if(Array.isArray(data.rest))for(const row of data.rest){
    if(Array.isArray(row)&&typeof row[0]==='string'&&row[0].length<32&&Number.isFinite(row[1])&&row[1]>0)
      field.rest.set(row[0],Math.min(120,row[1]));
  }
  if(Array.isArray(data.seen))for(const id of data.seen)if(nature.bugs.includes(id))field.seen.add(id);
  if(Array.isArray(data.observed))for(const i of data.observed)if(Number.isInteger(i)&&wildAnimals[i])field.observed.add(i);
}
function specimenTarget(hit,onlyBugs=false){
  if(!planet?.wild)return null;
  const p=eyePos(),dir=look(player.yaw,player.pitch),net=isBugNet(heldTool())?catchTools[heldTool()]:null;
  let best=null,score=Infinity;
  for(const a of [...field.patches,...field.walkers]){
    if(onlyBugs&&!a.bug||field.rest.has(a.key))continue;
    const target=[a.x,a.y+(a.animal?.form==='deer' ? .65 : a.animal ? .32 : 0),a.z];
    const v=target.map((x,i)=>x-p[i]),d=v.reduce((n,x,i)=>n+x*dir[i],0);
    const range=a.bug&&net?net.range:a.animal?6:4.5;
    if(d<=0||d>(hit?.distance??reach)+.04||Math.hypot(...v)>range)continue;
    const error=Math.hypot(...v.map((x,i)=>x-d*dir[i]));
    if(error>(a.bug&&net ? net.radius : a.animal ? .48 : .34)||!clearSight(p,target))continue;
    const rank=error+.08*d-(a.bug&&net?1:0);
    if(rank<score){best=a;score=rank;}
  }
  return best;
}
function sampleCommand(a){return a.animal||a.bug?'観察':'採集';}
function collectSample(a,tool=AIR){
  if(a.animal){field.observed.add(a.animal.i);return a.animal.name+'　'+a.zone+'で観察　'+field.observed.size+' / '+wildAnimals.length;}
  if(a.bug&&(!isBugNet(tool)||heldTool()!==tool))return materials[a.id][0]+'　虫取り網を手に持って使うと捕獲できます';
  if(field.rest.has(a.key)||!field.patches.includes(a))return '採集済みです';
  if(!free&&!stockRoom(inventory,a.id))return '持ち物がいっぱいです';
  if(a.bug)field.seen.add(a.id);
  if(!free){inventory[a.id]++;awardXP(a.bug?4:2);}
  field.rest.set(a.key,a.bug?45:90);
  if(a.bug)return useReport(tool,materials[a.id][0]+'　捕獲 '+field.seen.size+' / '+nature.bugs.length);
  return materials[a.id][0]+'　採集しました';
}
function surveyField(){
  const w=planet.wild,cx=Math.floor(player.x),cz=Math.floor(player.z);
  const plots=new Set(),old=new Map(field.walkers.map(a=>[a.key,a]));
  field.patches=[];field.walkers=[];
  for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)
    for(const a of w.chunks.get(w.chunkKey(cx+i*16,cz+j*16))||[]){
      if(!a.body&&Math.hypot(cx-a.x,cz-a.z)<30&&Math.abs(player.y-a.y)<18)plots.add(a);
    }
  for(const s of planet.exploration.places)if(!s.body&&s.group==='village'&&Math.hypot(cx-s.x,cz-s.z)<36)
    plots.add({x:s.x,y:s.y,z:s.z+7,habitat:'草原',key:'v'+s.id,garden:true});
  const cells=new Set();
  for(const s of plots){
    const zone=s.habitat,community=wildCommunity[zone];
    if(!community)continue;
    const [flora,bugs,animals]=community;
    const roll=n=>weatherHash(s.x,s.z,n+2600),pick=(list,n)=>list[Math.floor(roll(n)*list.length)];
    let seeded=false,critter=false;
    for(let i=0;i<(s.garden?4:5);i++){
      let kind=s.garden?0:pick(flora,i);
      const side=i%2?-1:1;
      let x=s.x+(s.garden?side*(i<2?2:3):side*(2+Math.floor(roll(10+i)*3)));
      let z=s.z+(s.garden?i<2?1:-3:Math.floor(roll(20+i)*7)-3);
      if(!planet.contains(x,z))continue;
      let y=s.garden||zone==='地底'?s.y+1:planet.profile(x,z).h+1;
      if(zone==='地底'&&Math.abs(y-player.y)>9)continue;
      // Hanging fruit and vines must have a real supporting crown.
      let hanging=false,length=1;
      if((kind===2||kind===1)&&s.kind==='tree'){
        for(let u=1;u<=4&&!hanging;u++){
          const ax=s.x+side*u,az=s.z+(i%3-1);
          for(let h=s.y+2;h<=s.y+Math.min(10,s.type.h+2);h++){
            if(get(ax,h,az)!==s.type.crown||get(ax,h-1,az)!==AIR)continue;
            x=ax;z=az;y=h-1;hanging=true;
            if(kind===2)while(length<4&&get(x,y-length,z)===AIR)length++;
            break;
          }
        }
      }
      if(!hanging){
        if(kind===2)kind=4;
        if(!solid(get(x,y-1,z))||changes.has(index(x,y-1,z)))continue;
      }
      if(get(x,y,z)!==AIR||cells.has(index(x,y,z))||protectedCell([x,y,z]))continue;
      if(hanging){
        let blocked=false;
        for(let n=1;n<length;n++)if(protectedCell([x,y-n,z])){blocked=true;break;}
        if(blocked)continue;
      }
      cells.add(index(x,y,z));
      const key=s.key+'/'+i;
      const a={key,id:nature.flora[kind],kind,zone,x:x+.5,z:z+.5,y:y+(hanging?1-length*.5:kind>=4?.075:.32),length,hanging,seed:roll(30+i)};
      field.patches.push(a);
      if(!seeded&&!hanging&&get(x,y+1,z)===AIR&&!protectedCell([x,y+1,z])){
        const bug=pick(bugs,43+i);
        field.patches.push({key:key+'b',id:nature.bugs[bug],bug:true,zone,x:a.x,y:y+.83,z:a.z,home:[a.x,y+.83,a.z],seed:roll(50)});
        seeded=true;
      }
      if(!critter&&!hanging&&(!s.garden||i===1)&&(s.garden||roll(100)<.36)&&roomForVisitor(null,[x,y,z])){
        const key='a'+s.key,home=[x,y,z],animal=wildAnimals[pick(animals,90)];
        let b=old.get(key);
        if(!b||!foodFloor(b.node)){
          b={animal,key,home,zone,yaw:roll(80)*TAU,wait:roll(70),phase:0};
          positionFood(b,home);
        }
        field.walkers.push(b);critter=true;
      }
    }
  }
}
function tickField(dt){
  if(!planet?.wild)return;
  field.time+=dt;
  for(const [k,t] of field.rest)if(t<=dt)field.rest.delete(k);else field.rest.set(k,t-dt);
  const tag=[player.x>>3,player.y>>3,player.z>>3,hullRevision,details.rev].join('/');
  if(field.tag!==tag){surveyField();field.tag=tag;}
  for(const a of field.patches)if(a.bug){
    const u=field.time*1.65+a.seed*23;
    a.x=a.home[0]+.37*Math.sin(u);a.z=a.home[2]+.34*Math.cos(u);
    a.y=a.home[1]+.23*Math.sin(u*1.5);
  }
  for(const a of field.walkers){
    if(a.to){
      if(!foodStep(a.node,a.to)||!roomForVisitor(a,a.to)){positionFood(a,a.node);continue;}
      a.progress=Math.min(1,a.progress+dt*a.animal.speed);a.phase+=dt*10;
      locateWalker(a);if(a.progress===1)positionFood(a,a.to);
    }else if((a.wait-=dt)<=0){
      const nearby=foodDistance(a)<3;
      a.wait=nearby?.18:1+weatherHash(a.home[0],a.home[2],Math.floor(field.time))*2;
      const opts=foodNeighbors(a.node).filter(n=>roomForVisitor(a,n)&&Math.hypot(n[0]-a.home[0],n[2]-a.home[2])<5&&
        !field.walkers.some(b=>b!==a&&[b.node,b.to].some(p=>p&&p.every((v,i)=>n[i]===v))));
      const score=n=>nearby?Math.hypot(n[0]+.5-player.x,n[2]+.5-player.z):weatherHash(n[0],n[2],Math.floor(field.time));
      a.to=opts.sort((l,r)=>score(r)-score(l))[0]||null;
      if(a.to)a.yaw=Math.atan2(a.to[0]-a.node[0],a.to[2]-a.node[2]);
    }
  }
}
