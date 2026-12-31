'use strict';
function syncGameMode(){
  $('survivalMode').setAttribute('aria-pressed',String(!free));
  $('creativeMode').setAttribute('aria-pressed',String(free));
  $('free').value=free?'creative':'survival';
  $('modeHelp').textContent=free?'自由飛行・ブロック無制限。HP・水分・食料・経験値と通常の所持数は維持されます。':
    '水分と食料を補いながら探索。採取や工作、戦闘でレベルが上がります。';
}
function chooseGameMode(creative){
  if(free===creative)return;
  setGameMode(creative);syncGameMode();sfx('tap');
  if(loaded&&!storeGame())$('modeHelp').textContent='このブラウザに保存できませんでした';
}
$('survivalMode').onclick=()=>chooseGameMode(false);
$('creativeMode').onclick=()=>chooseGameMode(true);
$('free').onchange=e=>chooseGameMode(e.target.value==='creative');

let lastShownLevel=1;
const meterNames={hp:'HP',water:'水分',food:'食料'};
const vitalRows=[...$('vitals').querySelectorAll('[data-stat]')];
const xpPercent=()=>player.level===MAX_LEVEL?100:100*player.xp/nextLevel(player.level);
function updateVitals(){
  const hud=$('hud');
  hud.classList.toggle('survival',!free);
  if($('vitals').hidden!==free)$('vitals').hidden=free;
  if(free)return;
  const stamp=player.level+'-'+player.xp;
  if($('levelTag').dataset.stamp!==stamp){
    if(mode==='playing'&&player.level>lastShownLevel)toast('レベルアップ！　Lv.'+player.level,2100);
    lastShownLevel=player.level;
    $('levelTag').dataset.stamp=stamp;
    $('levelTag').textContent='Lv.'+player.level;
    $('xpBar').style.width=xpPercent()+'%';
  }
  for(const row of vitalRows){
    const value=Math.ceil(player[row.dataset.stat]-1e-9);
    if(row.dataset.last===String(value))continue;
    row.dataset.last=value;
    row.querySelector('output').textContent=value;
    row.style.setProperty('--value',value+'%');
    row.classList.toggle('critical',value<=20);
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
    const k=row.dataset.stat,n=Math.ceil(player[k]-1e-9);
    return '<div data-stat="'+k+'"><b>'+meterNames[k]+'</b><meter min="0" max="100" value="'+n+'"></meter><span>'+n+' / 100</span></div>';
  }).join('');
  $('statusSummary').innerHTML='<div class="rank"><strong>'+modeName()+'　Lv.'+player.level+'</strong><small>'+xp+'</small></div>'+
    '<div class="xpTrack"><i style="width:'+xpPercent()+'%"></i></div>'+bars;
  const id=heldTool(),hit=aim(),{shape,power}=blockPower(id);
  let result='';
  if(hit&&!hit.panel){
    const cost=workCost(id,hit.id);
    result=materials[hit.id][0]+'　'+(hit.y===BOTTOM?'破壊不可':workActions[shape]+'耐性 '+cost.resist+'％　有効破壊力 '+Number(cost.effective.toFixed(1))+
      (free?'　即時': '　'+(cost.ms/1000).toFixed(2)+'秒'));
  }
  const icon=id?'<img alt="" src="'+cubeIcon(id)+'">':'<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="#ab6546" d="M1 4h2V2h9v2h2v2h2v6h-2v2h-3v2H4v-3H2v-2H0V5h1z"/><path fill="#f2b57a" d="M1 5h2v3h1V3h2v5h1V3h2v5h1V4h2v5H6v2h5V9h2V7h2v4h-2v2h-3v2H5v-3H3v-2H1z"/></svg>';
  $('actionStats').innerHTML='<div class="handRow">'+icon+'<div><strong>'+
    (id?materials[id][0]:'素手')+'</strong><div>攻撃力 '+attackPower(handAttack(id))+'　ブロック破壊力 '+power+(id?' ・ '+workActions[shape]:'')+'</div></div></div>'+
    (result?'<p>'+result+'</p>':'');
  $('reserves').hidden=free;
  if(free)return;
  const root=$('provisions');root.replaceChildren();
  function offer(id){
    const b=document.createElement('button');
    const label=id?materials[id][0]:'水辺で飲む';
    b.innerHTML='<img alt="" src="'+cubeIcon(id||RAIN_JAR)+'"><span>'+label+
      '<small>'+(id?nutritionLabel(id).trim():'水分 +40')+'</small></span><b>'+(id?'×'+inventory[id]:'飲む')+'</b>';
    const n=id?nutrition(id):{water:40};
    b.disabled=!(n.water&&player.water<MAX_NEED||n.food&&player.food<MAX_NEED);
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
