'use strict';
// A keeper, an order and a species are independent. Only convertStock writes a new species.
const livestock={
  1:{feed:LEAF,to:8},2:{feed:LEAF,yield:FLEECE,task:'毛を刈る'},
  3:{feed:LEAF,task:'搾って飲む',milk:true},4:{feed:WHEAT,to:10},
  6:{feed:FISH,to:9},7:{feed:WHEAT},8:{feed:LEAF,yield:MUSHROOM,task:'キノコを掘る'},
  9:{feed:FISH,yield:BONE,task:'骨を探す'},10:{feed:WHEAT,yield:EGG,task:'採卵'}
};
const orders={stay:'待て',follow:'おいで',graze:'放牧'};
function stockTarget(hit){
  const a=lineTarget(eyePos(),look(player.yaw,player.pitch),Math.min(hit?.distance??4,4),true)?.actor;
  return a&&livestock[a.species]&&clearSight(eyePos(),foodCentre(a),'edit')?a:null;
}
function stockRecord(a){
  const {species,node,home,hp,gone,bond,order,growth,rest,produce,satiety,roaming}=a;
  return {species,node,home,hp,gone,bond,order,growth,rest,produce,satiety,roaming};
}
function stockAnimal(species,node,record={},i=0){
  const limit=gameSpecies[species][1],n=(x,max,min=0)=>Number.isFinite(x)?clamp(x,min,max):min;
  const valid=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isInteger)&&inside(...p);
  const bond=livestock[species]?Math.floor(n(record.bond,3)):0;
  const a={species,home:valid(record.home)?record.home:node,wait:i*.21,yaw:i,phase:0,
    hp:Number.isInteger(record.hp)?n(record.hp,limit,1):limit,gone:bond?0:n(record.gone,55),
    bond,order:Object.hasOwn(orders,record.order)?record.order:'stay',growth:n(record.growth,60),
    roaming:record.roaming===true,satiety:n(record.satiety,45),
    rest:n(record.rest,90),produce:n(record.produce,45)};
  positionFood(a,valid(record.node)?record.node:node);
  return a;
}
function occupiedByStock(n,a){
  return herd.some(b=>a!==b&&!b.gone&&[b.node,b.to].some(p=>p&&p.every((v,j)=>v===n[j])));
}
function orderStock(a,order){
  if(!a.bond||!Object.hasOwn(orders,order))return false;
  a.order=order;a.home=a.node;a.wait=0;positionFood(a,a.node);return true;
}
function feedStock(a){
  const d=livestock[a.species];
  if(!d||a.gone||(!free&&!inventory[d.feed]))return false;
  if(!free)inventory[d.feed]--;
  a.hp=gameSpecies[a.species][1];a.counter=0;
  if(++a.bond===1)orderStock(a,'stay');
  a.bond=Math.min(3,a.bond);return true;
}
function convertStock(a,to){
  if(!to||livestock[a.species]?.to!==to||a.bond!==3||a.gone||a.growth)return false;
  a.species=to;a.hp=gameSpecies[to][1];return true;
}
function collectStock(a,bottle=false){
  const d=livestock[a.species];
  if(!d?.task||!a.bond||a.gone||a.growth||a.produce)return false;
  if(bottle){
    if(!d.milk||free||!inventory[village.pail])return false;
    inventory[village.milk]+=2;
  }else if(d.milk){beginMeal('guard',45);}
  else if(!free)inventory[d.yield]++;
  a.produce=45;return true;
}
function mateFor(a){
  const ready=b=>b.species===a.species&&b.bond&&!b.gone&&!b.growth&&!b.rest;
  return ready(a)&&herd.find(b=>b!==a&&ready(b)&&Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z)<=4&&clearSight(foodCentre(a),foodCentre(b)));
}
function breedStock(a){
  const b=mateFor(a),id=livestock[a.species]?.feed;
  if(!b||!id||herd.length>=48||(!free&&inventory[id]<2))return false;
  const n=foodNeighbors(a.node).find(p=>!occupiedByStock(p)&&!takenNode(p)&&!(p[0]===Math.floor(player.x)&&p[2]===Math.floor(player.z)));
  if(!n)return false;
  if(!free)inventory[id]-=2;
  a.rest=b.rest=90;
  herd.push(stockAnimal(a.species,n,{bond:1,growth:60}));return true;
}
