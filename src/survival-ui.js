'use strict';
function syncGameMode(){
  $('survivalMode').setAttribute('aria-pressed',String(!free));
  $('creativeMode').setAttribute('aria-pressed',String(free));
  $('free').value=free?'creative':'survival';
  $('modeHelp').textContent=free?'自由飛行・ブロック無制限。HP・水分・食料・経験値・熟練度と所持数を維持。':
    '水分と食料を補いながら探索。生物を倒すと経験値、道具を使うと熟練度が上がります。';
}
function chooseGameMode(creative){
  if(free===creative)return;
  setGameMode(creative);syncGameMode();toast('',0);sfx('tap');
  if(loaded&&!storeGame())$('modeHelp').textContent='このブラウザに保存できませんでした';
}
$('survivalMode').onclick=()=>chooseGameMode(false);
$('creativeMode').onclick=()=>chooseGameMode(true);
$('free').onchange=e=>chooseGameMode(e.target.value==='creative');

let lastShownLevel=1;
const meterNames={hp:'HP',water:'水分',food:'食料'};
const vitalRows=[...$('vitals').querySelectorAll('[data-stat]')];
const xpPercent=()=>player.level===MAX_LEVEL?100:100*player.xp/nextLevel(player.level);
// Both the meters and the supply buttons should agree on a full reserve.
const shownStat=k=>Math.ceil(player[k]-1e-9);
function emptyNeeds(){
  return (player.water===0?1:0)+(player.food===0?1:0);
}
function updateVitals(){
  const hud=$('hud');
  hud.classList.toggle('survival',!free);
  if($('vitals').hidden!==free)$('vitals').hidden=free;
  if(free)return;
  const loss=emptyNeeds(),warning=$('needLoss');
  if(warning.dataset.rate!==String(loss)){
    warning.dataset.rate=loss;
    warning.hidden=!loss;
    warning.textContent=loss?'HP −'+loss+'%/秒':'';
    $('xpBar').parentElement.hidden=!!loss;
  }
  const stamp=player.level+'-'+player.xp;
  if($('levelTag').dataset.stamp!==stamp){
    if(mode==='playing'&&player.level>lastShownLevel){
      const growth=['最大HP +'+(player.level-lastShownLevel)];
      const atk=attackBonus(player.level)-attackBonus(lastShownLevel);
      const dig=breakingBonus(player.level)-breakingBonus(lastShownLevel);
      if(atk)growth.push('攻撃力 +'+atk);
      if(dig)growth.push('破壊力 +'+dig);
      toast('Lv.'+player.level+'　'+growth.join('　'),2200);
    }
    lastShownLevel=player.level;
    $('levelTag').dataset.stamp=stamp;
    $('levelTag').textContent='Lv.'+player.level;
    $('xpBar').style.width=xpPercent()+'%';
  }
  for(const row of vitalRows){
    const k=row.dataset.stat,value=shownStat(k),max=k==='hp'?maxHP():MAX_NEED;
    const label=value+'/'+max;
    if(row.dataset.last===label)continue;
    row.dataset.last=label;
    row.querySelector('output').textContent=value;
    row.style.setProperty('--value',100*value/max+'%');
    row.classList.toggle('critical',value<=.2*max);
  }
}
function nutritionLabel(id){
  const n=nutrition(id);
  if(!n||free)return '';
  return (n.water?'　水分 +'+n.water:'')+(n.food?'　食料 +'+n.food:'');
}
function hitCreature(a,hit){
  const msg=handStrike(a,hit);
  if(!msg)return;
  toast(kitReport(msg),1400);swingTime=elapsed;sfx('impact');
  updateHud();storeGame();
}
function openStatus(){
  showPage('status');renderStatus();
}
function renderStatus(message=''){
  const xp=player.level===MAX_LEVEL?'MAX':player.xp+' / '+nextLevel(player.level)+' XP';
  const bars=vitalRows.map(row=>{
    const k=row.dataset.stat,n=shownStat(k),max=k==='hp'?maxHP():MAX_NEED;
    return '<div data-stat="'+k+'"><b>'+meterNames[k]+'</b><meter min="0" max="'+max+'" value="'+n+'"></meter><span>'+n+' / '+max+'</span></div>';
  }).join('');
  $('statusSummary').innerHTML='<div class="rank"><strong>'+modeName()+'　Lv.'+player.level+'</strong><small>'+xp+'</small></div>'+
    '<div class="xpTrack"><i style="width:'+xpPercent()+'%"></i></div>'+bars;
  const id=heldTool(),hit=aim(),{shape,power}=blockPower(id);
  let result='';
  if(hit&&!hit.panel){
    const cost=workCost(id,hit.id);
    result=materials[hit.id][0]+'　'+(hit.y===BOTTOM?'破壊不可':masteryBarrier(id,hit.id)||workActions[shape]+'耐性 '+cost.resist+'％　有効破壊力 '+Number(cost.effective.toFixed(1))+
      (free?'　即時': '　'+(cost.ms/1000).toFixed(2)+'秒'));
  }
  const icon=id?'<img alt="" src="'+cubeIcon(id)+'">':'<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="#ab6546" d="M1 4h2V2h9v2h2v2h2v6h-2v2h-3v2H4v-3H2v-2H0V5h1z"/><path fill="#f2b57a" d="M1 5h2v3h1V3h2v5h1V3h2v5h1V4h2v5H6v2h5V9h2V7h2v4h-2v2h-3v2H5v-3H3v-2H1z"/></svg>';
  let training='';
  if(id&&!free){
    const key=practiceKey(id),rank=masteryRank(key);
    const next=rank<MAX_MASTERY?'次まで'+((rank+1)**2-(practice[key]||0))+'回':'MAX';
    training='<div class="training">熟練度 '+rank+' / '+MAX_MASTERY+'　速度 +'+(rank/10).toFixed(1)+'%　'+next+'</div>';
  }
  $('actionStats').innerHTML='<div class="handRow">'+icon+'<div><strong>'+
    (id?materials[id][0]:'素手')+'</strong><div>攻撃力 '+attackPower(handAttack(id))+'　<span class="blockPrefix">ブロック</span>破壊力 '+power+(id?' ・ '+workActions[shape]:'')+'</div></div></div>'+
    training+(result?'<p>'+result+'</p>':'');
  $('reserves').hidden=free;
  if(free)return;
  const loss=emptyNeeds();
  $('needReason').textContent=loss?'再開後 HP −'+loss+'%/秒':'';
  const root=$('provisions');root.replaceChildren();
  function offer(id){
    const b=document.createElement('button');
    const label=id?materials[id][0]:'水辺で飲む';
    b.innerHTML='<img alt="" src="'+cubeIcon(id||RAIN_JAR)+'"><span>'+label+
      '<small>'+(id?nutritionLabel(id).trim():'水分 +40')+'</small></span><b>'+(id?'×'+inventory[id]:'飲む')+'</b>';
    const n=id?nutrition(id):{water:40};
    b.disabled=!(n.water&&shownStat('water')<MAX_NEED||n.food&&shownStat('food')<MAX_NEED);
    b.dataset.item=id;
    b.onclick=()=>{
      if(!(id?consumeSupply(id):drinkFromWorld()))return;
      sfx('eat');updateVitals();
      renderStatus(storeGame()?label+'　補給しました':'保存できませんでした');
    };
    root.append(b);
  }
  if(freshWaterInReach())offer(0);
  inventory.forEach((count,id)=>{if(count&&nutrition(id))offer(id);});
  if(!root.children.length)root.textContent='持ち物に飲み物・食べ物がありません。';
  $('mealResult').textContent=message;
}
$('statusButton').onclick=$('vitals').onclick=openStatus;
$('statusReturn').onclick=start;
