'use strict';
const explorationPresets={sparse:[512,5],medium:[128,50],rich:[64,100],max:[32,100]};
function worldName(w){
  if(w?.version>=13){
    const {span,density}=terrainOptions(w);
    return 'v'+w.version+' 大局 '+(span||'単一')+'・局所 '+density+'%　'+w.seed;
  }
  return w?(w.version===1?'旧群島':w.version===2?'群島':'惑星 v'+w.version)+'　'+w.seed:'固定の14島';}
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
function chooseWorld(w,quick=false,body=0){
  let village;
  if(worldKey(w)!==worldKey()){
    if(loaded&&!storeGame()){
      if(mode==='title')$('worldButton').click();
      $('seedNote').textContent='今の世界を保存できませんでした。空き容量をご確認ください。';return;
    }
    hullSelection=null;movingGates.clear();dust.length=0;destination=0;zoomed=false;
    const creative=free;
    restoreGame(w);firstRun=!loaded;
    if(!loaded)setGameMode(creative);
    if(!loaded)player.pitch=-.5;
    if(body&&!loaded){
      for(const id of [STONE_AXE,STONE_PICK,COMPASS])inventory[id]=1;
      equip(STONE_PICK);realmProgress.origin=body;
      if(!realmLanding(body))throw Error('着陸地点がありません');
    }else if(quick&&!loaded){
      // A first survey can begin without returning to the island workbench.
      for(const id of [nature.net,ROD,STONE_AXE,STONE_PICK,SPADE,HOE])inventory[id]=1;
      // Start on the mainland so the new terrain is visible on the first frame.
      village=planet.exploration.places.find(s=>s.body===0&&s.group==='village'&&arriveAtSite(s));
    }
    lastIsland=-1;setupLandscape();drawAt=0;
  }
  if(body){
    start();
    toast(realmHere().name+'　文明開発を開始',2300);
    tip('正面の素材を掘る → '+(touch?'左上の「文明」':'I で文明開発')+'　最初の設備を作ろう',10500);
  }else if(quick){
    start();
    if(saveOK)toast('ドパ最大　'+(village?.name||'出発群島')+'　'+(touch?'かばん':'E かばん')+'に網・竿と作業道具4種',5200);
  }else{title();draw(0);}
}
$('quickExplore').onclick=()=>{
  if(mode!=='title')return;
  const [span,density]=explorationPresets.max;
  const used=new Set(savedWorlds().map(w=>w.seed));
  if(currentWorld)used.add(currentWorld.seed);
  let {seed}=randomWorld();
  while(used.has(seed))seed=(seed+1)>>>0;
  chooseWorld({version:newestWorld,seed,span,density},true);
};
function seedCandidate(){
  const value=$('seedBox').value.trim();
  const version=+$('worldMode').value||standardWorld,seed=Number(value);
  if(!/^\d{1,10}$/.test(value)||seed>4294967295)return null;
  return version>=13?{version,seed,span:+$('landSpan').value,density:+$('localRate').value}:{version,seed};
}
function checkSeed(){
  $('biomeOptions').hidden=!(+$('worldMode').value>=13);
  $('rateLabel').textContent=$('localRate').value+'%';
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
$('pace').onchange=()=>{
  const preset=explorationPresets[$('pace').value];
  if(preset)[$('landSpan').value,$('localRate').value]=preset;
  checkSeed();
};
$('localRate').oninput=$('landSpan').onchange=()=>{
  $('pace').value='custom';checkSeed();
};
$('seedBox').oninput=checkSeed;
$('seedBox').onkeydown=e=>{if(e.key==='Enter')$('openSeed').click();};
$('openSeed').onclick=()=>{const w=seedCandidate();if(w)chooseWorld(w);};
$('fixedMap').onclick=()=>chooseWorld(null);
