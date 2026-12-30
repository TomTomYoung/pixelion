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
  tasted.add(menu.key);
  beginMeal(menu.a,menu.seconds,menu.b);
  return true;
}
function saveLeisure(){
  return {tasted:[...tasted]};
}
function loadLeisure(data){
  tasted.clear();
  if(Array.isArray(data?.tasted))for(const drink of cafeDrinks)for(const treat of cafeTreats){
    const key=cafeMenu(drink,treat).key;
    if(data.tasted.includes(key))tasted.add(key);
  }
}
