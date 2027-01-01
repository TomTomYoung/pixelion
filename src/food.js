'use strict';
// Foot positions are cell centres. Never use the highest terrain surface to
// follow a walker into a tunnel or under a bridge.
const foodTypes={
  tuna:'まぐろ',salmon:'サーモン',egg:'たまご',shrimp:'えび',roe:'いくら',tofu:'豆腐'
};
const foodHomes=[
  ['tuna',64,26,85],['salmon',62,26,85],['egg',65,26,86],
  ['tofu',67,26,85],['shrimp',60,26,87],['roe',67,26,90],
  ['tofu',59,26,90],['tuna',70,26,89],['egg',69,25,83],
  ['salmon',74,24,78],['shrimp',65,24,79],['roe',71,25,82],
  ['tofu',73,25,81]
];
const foodActors=[],foodEffects=[],foodSounds=[];
const tofuRadius=4.5, fuseSeconds=2.6, biteSeconds=.85;
let mealEffect='speed',secondEffect=null;
function beginMeal(effect,seconds,second=null){
  mealEffect=effect;mealTime=seconds;secondEffect=second;
}
function mealActive(effect){return !!effect&&(mealTime>0&&(mealEffect===effect||secondEffect===effect)||blessingActive(effect));}
function servingWare(id){
  if(forms[id]==='cup')return TEACUP;
  return id===SOUP||forms[id]==='riceSea'||forms[id]==='stew'||id===age.riceBall||id===age.friedRice?BOWL:PLATE;
}
function servedNearby(id){
  const ware=servingWare(id);
  for(const d of devices.values())if(d.id===ware&&Math.hypot(player.x-d.x-.5,player.z-d.z-.5,player.y-d.y)<=2.5&&
    clearSight([d.x+.5,d.y+.25,d.z+.5],eyePos(),'person'))return true;
  return false;
}
function eatDish(id){
  if(!isDish(id)||(!free&&!inventory[id]))return false;
  if(!free){inventory[id]--;replenish(nutrition(id));}
  beginMeal(dishes[id].effect,dishes[id].seconds*(servedNearby(id)?1.5:byTable()?1.25:1));
  return true;
}
let mealTime=0,knockX=0,knockZ=0,bite=null;
const foodSteps=[[1,0],[-1,0],[0,1],[0,-1]];
function clearBite(){bite=null;}
function nodeFits([x,y,z]){
  return inside(x,y,z)&&y>BOTTOM&&!solid(get(x,y,z))&&get(x,y,z)!==WATER;
}
function foodFloor(node){
  const [x,y,z]=node;
  return nodeFits(node)&&(solid(get(x,y-1,z))||!details.allows(gridKey(1,node),'person'));
}
function foodStep(a,b){
  if(Math.abs(a[0]-b[0])+Math.abs(a[2]-b[2])!==1||Math.abs(a[1]-b[1])>1||!foodFloor(b))return false;
  const axis=a[0]===b[0]?2:0,upper=Math.max(a[1],b[1]);
  if(a[1]!==b[1]){
    const low=a[1]<b[1]?a:b;
    const head=[low[0],upper,low[2]];
    if(!nodeFits(head)||!details.allows(gridKey(1,head),'person'))return false;
  }
  const across=[a[0],upper,a[2]];
  return details.allows(gridSide(across,axis,b[axis]>a[axis]),'person');
}
function foodNeighbors(a){
  const out=[];
  for(const [dx,dz] of foodSteps)for(const dy of [0,1,-1]){
    const b=[a[0]+dx,a[1]+dy,a[2]+dz];
    if(foodStep(a,b)){out.push(b);break;}
  }
  return out;
}
function takenNode(b,except){
  return foodActors.some(o=>o!==except&&!o.gone&&[o.node,o.to].some(a=>a&&a.every((v,i)=>v===b[i])));
}
function freeNode(home,o){
  const [x,y,z]=home;
  for(let r=0;r<=5;r++)for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){
    if(Math.max(Math.abs(i),Math.abs(j))!==r)continue;
    for(const dh of [0,1,-1,2,-2,3,-3]){
      const a=[x+i,y+dh,z+j];
      if(foodFloor(a)&&!takenNode(a,o))return a;
    }
  }
  return null;
}
function positionFood(o,a){
  o.node=a;o.to=null;o.progress=0;
  o.x=a[0]+.5;o.y=a[1];o.z=a[2]+.5;
}
function resetFood(o,home){
  const a=freeNode(home,o);
  if(!a){o.gone=2;return;}
  positionFood(o,a);
  o.gone=0;o.beacon=null;o.chill=0;o.call=0;o.fuse=0;o.joy=0;o.pause=.5+o.id*.17;o.walk=0;o.scared=0;
}
function saveFood(){
  return {mealTime,mealEffect,secondEffect,knockX,knockZ,list:foodActors.map(o=>({
    kind:o.kind,node:o.node,to:o.to,progress:o.progress,yaw:o.yaw,bond:o.bond,stay:o.stay,
    gone:o.gone,fuse:o.fuse,pause:o.pause,chill:o.chill,call:o.call,beacon:o.beacon
  }))};
}
function loadFood(data){
  foodActors.length=foodEffects.length=foodSounds.length=0;clearBite();
  const num=(v,lo,hi,def=0)=>Number.isFinite(v)?clamp(v,lo,hi):def;
  const valid=a=>Array.isArray(a)&&a.length===3&&a.every(Number.isInteger)&&inside(...a);
  mealEffect=Object.hasOwn(dishEffects,data?.mealEffect)?data.mealEffect:'speed';
  secondEffect=Object.hasOwn(dishEffects,data?.secondEffect)&&data.secondEffect!==mealEffect?data.secondEffect:null;
  mealTime=num(data?.mealTime,0,300);knockX=num(data?.knockX,-16,16);knockZ=num(data?.knockZ,-16,16);
  for(const [id,[kind,...home]] of foodHomes.entries()){
    const o={id,kind,home,tofu:kind==='tofu',node:home,to:null,bond:0,stay:false,yaw:0,
      step:id*3,progress:0,walk:0,joy:0,scared:0,fuse:0,pause:0,gone:0,turns:0};
    const record=data?.list?.[id],r=record?.kind===kind?record:null;
    resetFood(o,valid(r?.node)&&foodFloor(r.node)?r.node:home);
    if(!o.gone&&r){
      o.gone=num(r.gone,0,60);
      o.bond=o.tofu||o.gone?0:Math.floor(num(r.bond,0,3));
      o.stay=o.bond===3&&!!r.stay;
      o.chill=o.tofu&&!o.gone?num(r.chill,0,12):0;
      o.call=!o.tofu&&!o.stay&&!o.gone?num(r.call,0,10):0;
      if(o.call&&Array.isArray(r.beacon)&&r.beacon.length===3&&r.beacon.every(Number.isFinite)&&inside(...r.beacon.map(Math.floor)))o.beacon=r.beacon;
      o.fuse=o.tofu&&!o.gone&&!o.chill?num(r.fuse,0,fuseSeconds):0;
      o.pause=num(r.pause,0,8);
      if(!o.gone&&valid(r.to)&&foodStep(o.node,r.to)&&!takenNode(r.to,o)){
        o.to=r.to;o.progress=num(r.progress,0,1);locateWalker(o);
      }
    }
    o.yaw=num(r?.yaw,-Math.PI,Math.PI,o.gone?0:Math.atan2(spawn.x-o.x,spawn.z-o.z));
    if(!r&&id===0&&!o.gone&&foodStep(o.node,[64,26,86]))o.to=[64,26,86];
    foodActors.push(o);
  }
}
function clearSight(from,to,channel='person'){
  const delta=to.map((v,i)=>v-from[i]),d=Math.hypot(...delta);
  return d<.01||!raycast(from,delta.map(v=>v/d),d-.005,channel);
}
function foodCentre(o){return [o.x,o.y+.41,o.z];}
function foodTarget(hit=aim()){
  const e=eyePos(),dir=look(player.yaw,player.pitch);
  let best=null,depth=hit?.distance??reach;
  for(const o of foodActors){
    if(o.gone)continue;
    const p=foodCentre(o),dx=p[0]-e[0],dy=p[1]-e[1],dz=p[2]-e[2];
    const d=dx*dir[0]+dy*dir[1]+dz*dir[2];
    if(d<=0||d>depth+.05||Math.hypot(dx,dy,dz)>(o.tofu?5.6:3.85))continue;
    if(Math.hypot(dx-d*dir[0],dy-d*dir[1],dz-d*dir[2])>.54)continue;
    if(!clearSight(e,p,'edit'))continue;
    best=o;depth=d;
  }
  return best;
}
function foodDistance(o){return Math.hypot(o.x-player.x,o.y-player.y,o.z-player.z);}
function foodVisible(o){
  return clearSight(foodCentre(o),[player.x,player.y+.55,player.z]);
}
// Bounded breadth-first search. Replan at each landing so a gate that just
// closed cannot leave a stale path through a wall. Never teleport to catch up.
function chaseStep(o,goal=player){
  const start=o.node,score=n=>sq(n[0]+.5-goal.x)+sq(n[2]+.5-goal.z)+sq(n[1]-goal.y);
  const q=[{n:start,first:null}],seen=new Set([index(...start)]);
  let best=score(start),step=null;
  for(let i=0;i<q.length&&i<380;i++){
    const {n,first}=q[i];
    if(first&&score(n)<=1.8&&clearSight([n[0]+.5,n[1]+.45,n[2]+.5],[goal.x,goal.y+.55,goal.z]))return first;
    const adj=foodNeighbors(n).sort((a,b)=>score(a)-score(b));
    for(const b of adj){
      const k=index(...b);
      if(seen.has(k)||(!first&&takenNode(b,o)))continue;
      seen.add(k);
      if(score(b)<best){best=score(b);step=first||b;}
      q.push({n:b,first:first||b});
    }
  }
  return step;
}
function wanderStep(o){
  const candidates=foodNeighbors(o.node).filter(n=>{
    if(o.tofu&&Math.hypot(n[0]+.5-player.x,n[1]-player.y,n[2]+.5-player.z)<4.1)return false;
    if(takenNode(n,o)||overlaps(...n))return false;
    return Math.hypot(n[0]-o.home[0],n[2]-o.home[2])<=(o.tofu?1.5:3.5);
  });
  const pick=hash(o.id,++o.turns,36);
  if(o.scared>0)candidates.sort((a,b)=>Math.hypot(b[0]-o.fearX,b[2]-o.fearZ)-Math.hypot(a[0]-o.fearX,a[2]-o.fearZ));
  return candidates[o.scared>0?0:Math.floor(pick*candidates.length)];
}
function locateWalker(o){
  const u=o.progress,a=o.node,b=o.to;
  o.x=mix(a[0],b[0],u)+.5;o.z=mix(a[2],b[2],u)+.5;
  const up=b[1]>a[1],s=clamp(up?u*5:(u-.8)*5,0,1);
  o.y=mix(a[1],b[1],s*s*(3-2*s));
}
function foodEffect(o,kind){
  foodEffects.push({x:o.x,y:o.y,z:o.z,kind,age:0,food:o.kind});
}
// The bell requests a path. It neither teleports sushi nor overrides a stay command.
function useCreatureTool(id){
  if((id!==SUSHI_BELL&&id!==CHILLER)||heldTool()!==id)return 0;
  let count=0;
  for(const o of foodActors){
    if(o.gone)continue;
    if(id===SUSHI_BELL){
      if(o.tofu||o.stay||foodDistance(o)>12)continue;
      o.call=10;o.beacon=null;o.pause=0;
    }else{
      if(!o.tofu||foodDistance(o)>6||!foodVisible(o))continue;
      o.chill=12;o.fuse=0;
    }
    count++;
  }
  if(count)recordUse(id);
  return count;
}
function armTofu(o){
  if(!o.tofu||o.gone||o.fuse>0||o.chill>0)return false;
  if(o.to&&o.node[1]!==o.to[1])positionFood(o,o.progress>.5?o.to:o.node);
  o.fuse=fuseSeconds;foodSounds.push('warn');return true;
}
function interactFood(o){
  if(!o||o.gone)return '';
  if(o.tofu){
    if(o.chill>0)return '冷却中です';
    armTofu(o);return '豆腐が爆発します！　離れてください';
  }
  o.pause=1.2;o.joy=.64;
  if(o.bond<3){
    o.bond++;foodEffect(o,'heart');foodSounds.push('pet');
    return o.bond===3?foodTypes[o.kind]+'がなつきました！':foodTypes[o.kind]+'をなでました　'+o.bond+' / 3';
  }
  o.stay=!o.stay;o.call=0;foodSounds.push('tap');
  return foodTypes[o.kind]+(o.stay?'はここで待ちます':'がついてきます');
}
function beginBite(o){
  if(!o||o.gone||o.tofu||bite)return false;
  bite={o,age:0};return true;
}
function advanceBite(dt,target){
  if(!bite)return false;
  const {o}=bite;
  if(o!==target||o.gone||o.tofu){clearBite();return false;}
  bite.age+=dt;
  if(bite.age<biteSeconds)return false;
  clearBite();foodEffect(o,'crumbs');foodSounds.push('eat');
  replenish({food:25,water:5});
  o.gone=35;o.bond=0;o.stay=false;o.to=null;beginMeal('speed',30);
  return true;
}
function tofuBlast(o){
  o.gone=45;o.fuse=0;o.to=null;foodEffect(o,'burst');
  const d=foodDistance(o);
  if(d<16)foodSounds.push('burst');
  const hit=d<tofuRadius&&foodVisible(o);
  if(hit){
    const power=1-d/tofuRadius,armor=absorbImpact(o);
    hurtPlayer(Math.ceil(24*power*armor));
    let dx=player.x-o.x,dz=player.z-o.z;
    if(Math.hypot(dx,dz)<.02){dx=-Math.sin(player.yaw);dz=Math.cos(player.yaw);}
    const scale=armor*(4+12*power)/Math.hypot(dx,dz);
    knockX=dx*scale;knockZ=dz*scale;
    if(!player.fly){player.vy=Math.max(player.vy,armor*(4+7*power));player.grounded=false;}
  }
  for(const other of foodActors){
    if(other.gone||Math.hypot(other.x-o.x,other.y-o.y,other.z-o.z)>=tofuRadius||
       !clearSight(foodCentre(o),foodCentre(other)))continue;
    if(other.tofu){if(armTofu(other))other.fuse=1.3;}
    else{
      other.scared=1.15;other.fearX=o.x;other.fearZ=o.z;other.pause=0;
    }
  }
  return hit;
}
function moveBlast(dt){
  if(Math.abs(knockX)+Math.abs(knockZ)<.02){knockX=knockZ=0;return;}
  const decay=Math.exp(-3.7*dt),step=(1-decay)/3.7;
  if(!collides(player.x+step*knockX,player.y,player.z))player.x+=step*knockX;
  else knockX=0;
  if(!collides(player.x,player.y,player.z+step*knockZ))player.z+=step*knockZ;
  else knockZ=0;
  knockX*=decay;knockZ*=decay;
}
function walkFood(o,dt,focus){
  if(!foodFloor(o.node)){
    // The support was mined or built over. Fall to the next dry floor first.
    const [x,y,z]=o.node;
    let floor=y;
    while(floor>BOTTOM+1&&nodeFits([x,floor-1,z])&&!foodFloor([x,floor,z]))floor--;
    const dest=freeNode([x,floor,z],o);
    if(!dest){o.gone=2;return;}
    positionFood(o,dest);
  }
  if(o.to&&!foodStep(o.node,o.to))positionFood(o,o.node);
  const dist=foodDistance(o),close=dist<3.8,friend=o.bond===3;
  o.pause=Math.max(0,o.pause-dt);o.joy=Math.max(0,o.joy-dt);o.scared=Math.max(0,o.scared-dt);
  const goal=o.beacon&&o.call?{x:o.beacon[0],y:o.beacon[1],z:o.beacon[2]}:player;
  const chasing=goal!==player?Math.hypot(goal.x-o.x,goal.z-o.z)>1.35:(friend||o.call>0)&&!o.stay&&(dist>1.75||!foodVisible(o));
  const stalking=o.tofu&&!o.fuse&&!o.chill&&dist<3.55&&foodVisible(o);
  if(!o.to&&o.pause<=0&&!o.fuse&&!o.chill&&bite?.o!==o&&!o.stay){
    if(chasing||stalking){
      if(dist<36)o.to=chaseStep(o,goal);
      if(!o.to)o.pause=.45;
    }else if(!friend&&!o.call&&(o.scared>0||(focus!==o&&dist>(o.tofu?3.8:2.1)))){
      o.to=wanderStep(o);
      o.pause=.4+hash(o.id,87,o.turns)*1.3;
    }
    o.progress=0;
  }
  const greeting=o.id===0&&o.node[0]===64&&o.node[2]===85&&o.to?.[2]===86;
  const looking=focus===o&&!o.tofu&&!friend&&!o.call&&!greeting&&!o.scared;
  const midStep=o.to&&o.node[1]!==o.to[1];
  const stepping=!!o.to&&!o.fuse&&!o.chill&&bite?.o!==o&&!!(midStep||(!o.stay&&!looking));
  const dx=stepping?o.to[0]-o.node[0]:player.x-o.x,dz=stepping?o.to[2]-o.node[2]:player.z-o.z;
  if(stepping||close||focus===o){
    const delta=Math.atan2(dx,dz)-o.yaw;
    o.yaw+=clamp(Math.atan2(Math.sin(delta),Math.cos(delta)),-dt*8,dt*8);
    o.yaw=Math.atan2(Math.sin(o.yaw),Math.cos(o.yaw));
  }
  o.walk=mix(o.walk,+stepping,Math.min(1,12*dt));
  if(stepping){
    const speed=friend?clamp(dist*1.25,2,5.7):o.scared>0?3.1:stalking?1.65:(o.tofu ? .81 : 1.15);
    const f=dt*speed/(o.node[1]===o.to[1]?1:1.6);
    o.progress=Math.min(1,o.progress+f);o.step+=Math.min(21*dt,f*10.4);locateWalker(o);
    if(o.progress>=1)positionFood(o,o.to);
  }
}
function tickFood(dt,focus){
  let save=false;
  for(let i=foodEffects.length-1;i>=0;i--)if((foodEffects[i].age+=dt)>1)foodEffects.splice(i,1);
  for(const o of foodActors){
    if(o.gone){
      o.gone=Math.max(0,o.gone-dt);
      if(!o.gone){
        const d=Math.hypot(o.home[0]+.5-player.x,o.home[1]-player.y,o.home[2]+.5-player.z);
        if(d<(o.tofu?4.8:1.8))o.gone=3;
        else resetFood(o,o.home);
      }
      continue;
    }
    o.call=Math.max(0,o.call-dt);o.chill=Math.max(0,o.chill-dt);
    if(!o.fuse&&foodDistance(o)>36)continue;
    walkFood(o,dt,focus);
    if(!o.tofu||o.gone||o.chill)continue;
    if(!o.fuse&&foodDistance(o)<=2.05&&foodVisible(o))save=armTofu(o)||save;
    if(o.fuse>0){
      const prev=o.fuse;o.fuse-=dt;
      if(o.fuse<=0){tofuBlast(o);save=true;}
      else if(Math.floor(prev*3)!==Math.floor(o.fuse*3)&&foodDistance(o)<12)foodSounds.push('warn');
    }
  }
  return save;
}
