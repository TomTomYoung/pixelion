'use strict';
const cafeDrinks=[age.teaCup,age.coffeeCup,age.milkTea,ROAST_TEA,HONEY_LATTE,SOY_COCOA];
const cafeTreats=[PUDDING,age.chocolate,CASTELLA,COOKIE,DANGO];
const tasted=new Set();
const mealLabel=(a,b)=>b?dishEffects[a]+' ＋ '+dishEffects[b]:dishEffects[a];
function cafeMenu(drink,treat){
  if(!cafeDrinks.includes(drink)||!cafeTreats.includes(treat))return null;
  const a=dishes[drink].effect,b=dishes[treat].effect;
  return {key:drink+'-'+treat,a,b:a===b?null:b,seconds:a===b?180:120};
}
function serveTea(drink,treat){
  const menu=cafeMenu(drink,treat);
  if(!menu||!free&&(!inventory[drink]||!inventory[treat]))return false;
  if(!free){inventory[drink]--;inventory[treat]--;}
  replenish(nutrition(drink));replenish(nutrition(treat));
  tasted.add(menu.key);
  beginMeal(menu.a,menu.seconds,menu.b);
  return true;
}
function saveLeisure(){
  return {tasted:[...tasted],games,favorites,art:saveArt()};
}
function loadLeisure(data){
  loadGames(data?.games);
  loadFavorites(data?.favorites);
  loadArt(data?.art);
  tasted.clear();
  if(Array.isArray(data?.tasted))for(const drink of cafeDrinks)for(const treat of cafeTreats){
    const key=cafeMenu(drink,treat).key;
    if(data.tasted.includes(key))tasted.add(key);
  }
}

// Bits mark unlit squares. Each press is its own inverse, so a breadth-first
// search from all-lit provides one shortest next move for every reachable board.
const starLevels=[2248,4641,19108,17230,31737,64725,54166,50918,1651,21378,24273,53816,18783];
const starMoves=Array.from({length:16},(_,i)=>{
  const b=1<<i;
  return (b|(b<<4)|(b>>4)|(i%4?b>>1:0)|(i%4===3?0:b<<1))&65535;
});
const starHints=new Map([[0,-1]]);
function starHint(mask){
  if(starHints.size===1){
    for(const state of starHints.keys())starMoves.forEach((move,i)=>{
      const next=state^move;
      if(!starHints.has(next))starHints.set(next,i);
    });
  }
  return starHints.get(mask);
}
let games;
function loadGames(data){
  const level=Number.isInteger(data?.level)&&starLevels[data.level]?data.level:0;
  const validMoves=Array.isArray(data?.moves)&&data.moves.length<=128&&data.moves.every(i=>Number.isInteger(i)&&i>=0&&i<16);
  games={level,moves:validMoves?data.moves.slice():[],best:starLevels.map((_,i)=>{
    const n=data?.best?.[i];return Number.isInteger(n)&&n>=1&&n<=128?n:0;
  }),stones:data?.stones===true,duo:data?.duo===true,takes:[]};
  if(Array.isArray(data?.takes))for(const n of data.takes.slice(0,17)){
    if(!takeStones(n))break;
  }
  if(!games.duo&&games.takes.length%2&&stonesLeft())games.takes.pop();
}
const unlit=()=>games.moves.reduce((v,i)=>v^starMoves[i],starLevels[games.level]);
function pressStar(i){
  const mask=unlit();
  if(!mask||games.moves.length>=128||!Number.isInteger(i)||!starMoves[i])return false;
  games.moves.push(i);
  if(!unlit())games.best[games.level]=Math.min(games.moves.length,games.best[games.level]||Infinity);
  return true;
}
const stonesLeft=()=>17-games.takes.reduce((sum,n)=>sum+n,0);
function takeStones(n){
  if(![1,2,3].includes(n)||n>stonesLeft())return false;
  games.takes.push(n);
  return true;
}
function playStones(n){
  if(!takeStones(n))return false;
  if(!games.duo&&stonesLeft())takeStones(stonesLeft()%4||1);
  return true;
}

// The mirror stores combinations, never items or an alternate inventory.
const fashionSets={
  '水兵服':[age.sailor,age.navy,age.deck],
  '祭り装束':[age.happi,age.festival,age.tabi],
  '星間飛行服':[age.pilotJacket,age.pilotLeg,age.orbit]
};
let favorites;
function validLook(ids){
  return Array.isArray(ids)&&ids.length===3&&fashionSlots.every((slot,i)=>{
    const id=ids[i];return id===0||Number.isInteger(id)&&equipment[id]?.slot===slot;
  });
}
function loadFavorites(saved){
  favorites=[0,1].map(mode=>[0,1,2].map(n=>{
    const ids=saved?.[mode]?.[n];return validLook(ids)?ids.slice():null;
  }));
}
function missingLook(ids){return ids.filter(id=>id&&!free&&!inventory[id]);}
function wearLook(ids){
  if(!validLook(ids)||missingLook(ids).length)return false;
  fashionSlots.forEach((slot,i)=>{
    if(ids[i])outfits[+free][slot]=ids[i];else takeOff(slot);
  });
  return true;
}
