'use strict';
const MAX_LEVEL=9999,BASE_HP=100,MAX_NEED=100;
const needs={water:6,food:9}; // seconds per point, in active play only
const maxHP=(level=player.level)=>BASE_HP+level-1;
const nextLevel=level=>8+2*Math.floor(Math.log2(level));
const modeName=()=>free?'クリエイト':'サバイバル';
let alternateBelt=null;
function setGameMode(creative){
  if(free===creative)return;
  resetLinkedAction();
  const old={belt:belt.slice(),chosen};
  const next=alternateBelt||{belt:defaultBelt,chosen:0};
  belt.splice(0,belt.length,...next.belt);chosen=next.chosen;
  alternateBelt=old;
  free=creative;
  if(!free){
    calendar.override='';
    if(player.fly){player.fly=false;player.vy=0;player.grounded=false;}
  }
  bobber=null;zoomed=false;
}
function toggleFlight(){
  if(!free||vessel?.flying||sailing)return false;
  player.fly=!player.fly;player.vy=0;player.grounded=false;
  return true;
}
function loadSurvival(save){
  const p=save?.player;
  const bounded=(key,max,min=0)=>Number.isFinite(p?.[key])?clamp(p[key],min,max):max;
  const level=Number.isInteger(p?.level)?clamp(p.level,1,MAX_LEVEL):1;
  // Old saves used a flat 100 HP and a linear XP curve. Keep both fractions
  // without turning past gathering rewards into extra combat levels.
  const legacy=save?.growthVersion!==2,need=nextLevel(level);
  const hp=legacy?bounded('hp',BASE_HP)*maxHP(level)/BASE_HP:bounded('hp',maxHP(level));
  const oldXP=Number.isSafeInteger(p?.xp)?p.xp:0;
  const xp=legacy?Math.floor(oldXP*need/(40+5*(level-1))):oldXP;
  Object.assign(player,{hp,water:bounded('water',MAX_NEED),food:bounded('food',MAX_NEED),
    level,fly:free&&p?.fly===true,xp:level===MAX_LEVEL?0:clamp(xp,0,need-1)});
  loadPractice(legacy?null:save.practice);
  if(p?.fly&&!free){player.grounded=false;player.vy=0;}
  alternateBelt=null;
  const other=save?.alternateBelt;
  if(Array.isArray(other?.belt)&&other.belt.length===belt.length){
    const ids=other.belt.map((id,i,a)=>Number.isInteger(id)&&(skillAllowed(id,!free)||collectible(id))&&a.indexOf(id)===i?id:AIR);
    alternateBelt={belt:ids,chosen:clamp(other.chosen|0,0,ids.length-1)};
  }
}
function awardXP(n){
  if(free||player.level>=MAX_LEVEL||!Number.isSafeInteger(n)||n<=0)return '';
  const before=player.level;
  player.xp+=n;
  while(player.level<MAX_LEVEL&&player.xp>=nextLevel(player.level)){
    player.xp-=nextLevel(player.level++);
  }
  if(player.hp>0)player.hp=Math.min(maxHP(),player.hp+player.level-before);
  if(player.level===MAX_LEVEL)player.xp=0;
  return '　＋'+n+' XP';
}
function hurtPlayer(amount){
  if(!free&&Number.isFinite(amount)&&amount>0)player.hp=Math.max(0,player.hp-amount);
}
function advanceSurvival(dt){
  if(free||!Number.isFinite(dt)||dt<0)return false;
  // Integrate only the part of the frame spent empty or well-fed.
  const percent=maxHP()/100;
  if(planet?.realms)dt=Math.max(0,dt-realmProgress.freeze);
  const healthy=Math.min(dt,Math.max(0,Math.min((player.water-70)*needs.water,(player.food-70)*needs.food)));
  if(player.hp>0)player.hp=Math.min(maxHP(),player.hp+healthy*percent/4);
  for(const key of ['water','food']){
    const seconds=player[key]*needs[key]-dt;
    player[key]=seconds<1e-8?0:seconds/needs[key];
    if(seconds<0)hurtPlayer(-seconds*percent);
  }
  if(player.hp>1e-8)return false;
  if(vessel?.flying)endPilot(!!planet?.zone(player.x));
  if(!realmHere()||!realmLanding(planet.zone(player.x)))goHome();
  clearBite();bobber=null;mealTime=0;
  Object.assign(player,{hp:maxHP(),food:50,water:50});
  return true;
}
// Cups, meals and raw supplies share the same replenishment rules.
function nutrition(id){
  if(id===village.water)return {water:50,food:0};
  if(id===village.milk)return {water:25,food:15};
  const meal=village.byId[id]?.meal;
  if(meal)return {water:meal.water,food:meal.food};
  if(id===RAIN_JAR||id===DEW)return {water:50,food:0};
  if(id===MILK)return {water:30,food:12};
  if(id===BERRY)return {water:8,food:12};
  if(id===HONEY)return {water:0,food:16};
  if(!isDish(id))return null;
  if(forms[id]==='cup')return {water:45,food:5};
  if(id===SOUP||forms[id]==='stew')return {water:28,food:32};
  if(id===BERRY_ICE)return {water:24,food:16};
  if(cafeTreats.includes(id)||forms[id]==='dessert')return {water:0,food:20};
  return {water:0,food:35};
}
function replenish({water,food}){
  if(free)return;
  player.water=Math.min(MAX_NEED,player.water+water);
  player.food=Math.min(MAX_NEED,player.food+food);
}
function consumeSupply(id){
  const meal=nutrition(id);
  if(free||!meal||!inventory[id])return false;
  if(isDish(id))return eatDish(id);
  if(!(meal.water&&player.water<MAX_NEED||meal.food&&player.food<MAX_NEED))return false;
  inventory[id]--;replenish(meal);return true;
}
function freshWaterInReach(){
  const w=waterAim(3);
  return w?.zone==='run'||w?.zone==='pool';
}
function drinkFromWorld(){
  if(free||player.water>=MAX_NEED||!freshWaterInReach())return false;
  replenish({water:40,food:0});return true;
}
