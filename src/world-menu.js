'use strict';
function worldName(w){return w?(w.version===1?'旧群島':w.version===2?'群島':'惑星 v'+w.version)+'　'+w.seed:'固定の14島';}
function savedWorlds(){
  const list=[];
  try{
    for(let i=0;i<localStorage.length;i++){
      const w=parseWorldKey(localStorage.key(i));
      if(w)list.push(w);
    }
  }catch{}
  return list.sort((a,b)=>b.version-a.version||a.seed-b.seed);
}
function chooseWorld(w){
  if(worldKey(w)!==worldKey()){
    if(loaded&&!storeGame()){
      $('seedNote').textContent='今の世界を保存できませんでした。空き容量をご確認ください。';return;
    }
    hullSelection=null;movingGates.clear();dust.length=0;destination=0;zoomed=false;
    restoreGame(w);firstRun=!loaded;
    if(!loaded)player.pitch=-.5;
    lastIsland=-1;setupLandscape();drawAt=0;
  }
  title();draw(0);
}
function seedCandidate(){
  const value=$('seedBox').value.trim();
  return /^\d{1,10}$/.test(value)&&Number(value)<=4294967295?{version:+$('worldMode').value||newestWorld,seed:Number(value)}:null;
}
function checkSeed(){
  const w=seedCandidate(),exists=w&&savedWorlds().some(o=>worldKey(o)===worldKey(w));
  $('openSeed').disabled=!w;
  $('openSeed').textContent=exists?'保存した世界を選ぶ':'このシードで生成';
  $('seedNote').textContent=!w?'0〜4294967295の整数を入力してください。':exists?'保存した建物や持ち物から再開します。':w.version>=3?'群島の東と南に大陸が広がります。M で地図と地質年表を開けます。':'別の世界として保存します。同じシードからは同じ地形ができます。';
}
function rollSeed(){
  $('seedBox').value=randomWorld().seed;checkSeed();
}
$('worldButton').onclick=()=>{
  showPage('worlds');rollSeed();
  const root=$('savedSeeds');root.replaceChildren();
  const list=savedWorlds();
  if(list.length){
    const h=document.createElement('strong');h.textContent='保存した世界';root.append(h);
    for(const w of list){
      const b=document.createElement('button');
      b.textContent=worldName(w)+(worldKey(w)===worldKey()?'　選択中':'');
      b.onclick=()=>chooseWorld(w);root.append(b);
    }
  }
};
$('rollSeed').onclick=rollSeed;
$('worldMode').onchange=checkSeed;
$('seedBox').oninput=checkSeed;
$('seedBox').onkeydown=e=>{if(e.key==='Enter')$('openSeed').click();};
$('openSeed').onclick=()=>{const w=seedCandidate();if(w)chooseWorld(w);};
$('fixedMap').onclick=()=>chooseWorld(null);
