'use strict';
const $=id=>document.getElementById(id);
const iconsSVG={
  play:'M5 3h3v2h3v2h3v2h3v2h3v3h-3v2h-3v2h-3v2H8v2H5z',
  book:'M1 4h3V2h6v2h4V2h6v2h4v16h-9v2h-4v-2H1zm3 2v11h5v1h2V7H9V6zm10 1v11h1v-1h5V6h-5v1z',
  gear:'M9 1h6v3h3V3h2v2h2v3h-2v2h3v5h-3v2h2v2h-2v2h-3v-2h-2v4H9v-4H7v2H4v-2H2v-2h2v-2H1v-5h3V8H2V5h2V3h3v1h2zm1 7v1H8v6h2v1h4v-1h2V9h-2V8z',
  sound:'M1 9h4V7h3V5h2V3h2v18h-2v-2H8v-2H5v-2H1zm14-2h2v2h2v6h-2v2h-2v-3h1v-4h-1zm3-4h2v2h2v3h1v8h-1v3h-2v2h-2v-3h2v-3h1V9h-1V6h-2z',
  mute:'M1 9h4V7h3V5h2V3h2v18h-2v-2H8v-2H5v-2H1zm13-1h2v2h2v1h1v-1h2V8h2v3h-2v2h2v3h-2v-2h-2v-1h-1v1h-2v2h-2v-3h2v-2h-2z',
  full:'M2 2h8v3H5v5H2zm12 0h8v8h-3V5h-5zm5 12h3v8h-8v-3h5zM2 14h3v5h5v3H2z',
  close:'M3 3h3v2h2v2h2v2h4V7h2V5h2V3h3v3h-2v2h-2v2h-2v4h2v2h2v2h2v3h-3v-2h-2v-2h-2v-2h-4v2H8v2H6v2H3v-3h2v-2h2v-2h2v-4H7V8H5V6H3z',
  bag:'M8 1h8v3h3v2h2v15H3V6h2V4h3zm2 2v2h4V3zM6 10v2h12v-2zm0 5v4h12v-4h-5v2h-2v-2z',
  pause:'M5 3h5v18H5zm9 0h5v18h-5z',
  save:'M3 2h15v2h2v2h2v16H2V2zm4 2v6h10V4h-2v4h-3V4zm0 10v6h10v-6z',
  home:'M1 11h2V9h2V7h2V5h2V3h2V1h2v2h2v2h2v2h2v2h2v2h2v3h-3v8h-6v-8h-4v8H4v-8H1z',
  sun:'M10 0h4v4h-4zm0 20h4v4h-4zM0 10h4v4H0zm20 0h4v4h-4zM3 3h3v3H3zm15 0h3v3h-3zM3 18h3v3H3zm15 0h3v3h-3zM9 6h6v2h3v8h-3v2H9v-2H6V8h3z',
  moon:'M8 2h5v2h-3v9h2v2h8v-2h2v4h-2v2h-2v2H8v-2H5v-2H3V7h2V5h3z'
};
const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="'+iconsSVG[k]+'"/></svg>';
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
function logo(){
  const c=$('logo');c.width=408;c.height=92;
  const g=c.getContext('2d');
  const alphabet={
    P:[30,31,27,31,30,24,24],I:[27,27,27,27,27,27,27],
    X:[17,27,14,14,14,27,17],E:[31,31,24,30,24,31,31],
    L:[24,24,24,24,24,31,31],O:[14,31,27,27,27,31,14],
    N:[17,25,29,31,23,19,17]
  };
  const pixels=[];
  let x=28;
  for(const letter of 'PIXELION'){
    const w=letter==='I'?2:5;
    for(let y=0;y<7;y++) for(let k=0;k<w;k++)
      if(alphabet[letter][y]&(16>>k))pixels.push([x+8*k,10+y*8]);
    x+=(w+1)*8;
  }
  function layer(dx,dy,pad,col){
    g.fillStyle=col;
    for(let [a,b] of pixels)g.fillRect(a+dx-pad,b+dy-pad,8+pad*2,8+pad*2);
  }
  for(let i=0;i<=12;i++)layer(0,i,5,'#10263c');
  layer(0,9,1,'#1e5365');layer(0,6,1,'#36838d');
  layer(0,3,0,'#ce954a');
  const grad=g.createLinearGradient(0,9,0,66);
  grad.addColorStop(0,'#fff');grad.addColorStop(.58,'#fffbe5');grad.addColorStop(.585,'#ffedac');grad.addColorStop(1,'#ffdb77');
  layer(0,0,0,grad);
  function star(a,b,r){
    for(let i=0;i<2;i++){
      g.fillStyle=i?'#ffda42':'#15283b';
      const p=i?0:3;
      [1,1,3,7,3,1,1].forEach((w,j)=>g.fillRect(a-r*w/2-p,b+(j-3)*r-p,r*w+2*p,r+2*p));
    }
    g.fillStyle='#fffcd2';g.fillRect(a-r/2,b,r,r);
  }
  star(16,59,3);star(387,20,4);star(399,49,1.5);
}
logo();
const touch=matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints>0 && innerWidth<1024;
document.body.classList.toggle('touch',touch);
const controlRows=touch?[
  ['移動・視点','左スティック・画面をなぞる'],['採掘・設置','「掘る」長押し・「置く」'],
  ['アイテムを選ぶ','下の枠をタップ'],['スロット切替','⇄ をタップ'],['道具の一覧','右上の「道具」'],['部品の一覧','右上の「部品」'],['部品を取り付ける','右の「取付」'],['取付先を切り替える','左上の「取付先」'],['手に持つ道具を使う','右の「使う」'],['持ち物・工作','かばん'],['一人称・三人称','右上の FPS ／ TPS'],['使う','照準を合わせて表示ボタンをタップ'],['細部編集','右上の「細部」'],['ステータス・補給','左上のゲージ'],['飛行中（クリエイト）','上昇・下降ボタン']
]:[
  ['移動・ダッシュ','W A S D ・ Shift'],['視点','マウス移動／ドラッグ'],['足場の端で止まる','C を押しながら移動'],
  ['掘る・置く','左長押し・右クリック'],['ジャンプ・水面へ','Space'],
  ['アイテムを選ぶ','1〜9、0、-、^ ／ ホイール'],['スロット切替','\\（¥）'],['持ち物・工作','E'],['道具の一覧','T'],['スキルの一覧','Z'],['部品の一覧','G'],['部品を取り付ける','右クリック'],['取付先を切り替える','Q'],['手に持つ道具を使う','右クリック'],['一人称・三人称','V'],['細部編集','B'],['使う・スイッチ','R'],['ステータス・補給','U'],['自由飛行（クリエイト）','F'],
  ['飛行中の上昇・下降','Space ・ C'],['メニュー','Esc ／ P']
];
$('controls').innerHTML=controlRows.map(([a,b])=>'<div>'+a+'<strong>'+b+'</strong></div>').join('');
$('sample').src=cubeIcon(LIGHT);
let mode='title',previous='title',tab='items',toastUntil=0,tipUntil=0;
let firstRun=true;
function toast(msg,ms=1900){
  $('toasts').textContent=msg;toastUntil=performance.now()+ms;
}
function tip(msg,ms=7200){
  $('tip').textContent=msg;tipUntil=performance.now()+ms;
}
function lifeNumbers(id,stock=inventory){
  return durableItems[id]&&stock[id]&&!free?toolLife(id,stock)+'/'+durableItems[id].life:'';
}
function lifeText(id,stock=inventory){
  const value=lifeNumbers(id,stock);
  return value?'　耐久 '+value:'';
}
function showWear(el,id){
  if(!durableItems[id]||!inventory[id]||free)return;
  const bar=document.createElement('i'),ratio=toolLife(id)/durableItems[id].life;
  bar.className='lifeBar';bar.setAttribute('aria-hidden','true');
  bar.style.setProperty('--fill',Math.ceil(ratio*100)+'%');
  bar.style.setProperty('--life',ratio<=.2?'#ff795b':ratio<=.5?'#ffd04b':'#7be7aa');
  el.append(bar);
}
function slots(which) {
  const panel=which==='packBelt',link=linkedAction();
  const parent=$(which),button=$(panel?'packSwitch':'beltSwitch');
  button.querySelector('b').textContent=beltName();
  button.dataset.page=beltName();
  button.title='スロット '+beltName()+' → '+(beltPage?'A':'B')+(touch?'':'　\\（¥）');
  button.setAttribute('aria-label',button.title+' に切替');
  parent.setAttribute('aria-label','ホットバー '+beltName());
  parent.replaceChildren();
  belt.forEach((id,i)=>{
    const el=document.createElement('button');
    const skill=skillBook.get(id),empty=!bindingReady(id);
    el.title=empty?'空き枠':bindingName(id)+(skill?'　'+skillGearLabel(skill):lifeText(id));el.setAttribute('aria-label',beltName()+' '+(i+1)+'番 '+slotKeys[i]+'キー '+el.title);
    el.className='slot'+(i===chosen?' current':'')+(empty?' empty':'');
    el.innerHTML='<kbd>'+slotKeys[i]+'</kbd>'+(empty?'':'<img alt="" src="'+cubeIcon(id)+'"><b>'+(skill?'技':free?'∞':inventory[id])+'</b>');
    if(skill){
      el.classList.add('skillSlot');el.style.setProperty('--accent',skillColors[skill.school]);
    }
    if(link&&i!==chosen&&[link.source?.slot,link.skillSlot,link.ammo?.slot].includes(i))el.classList.add('skillSource');
    showWear(el,id);
    el.onclick=e=>{if(panel&&e.shiftKey)return returnToBag(i);selectSlot(i);};
    if(panel){
      stockSource(el,empty?AIR:id,i);stockDrop(el,i);
      el.oncontextmenu=e=>{e.preventDefault();returnToBag(i);};
    }
    parent.append(el);
  });
}
function updateHud(){
  civilHud();skillDiscovery();
  if(bobber&&heldTool()!==bobber.id)bobber=null;
  slots('belt');
  const id=belt[chosen];
  const tool=heldTool();
  const rank=tool&&!free?'　熟練度 '+masteryRank(practiceKey(tool)):'';
  const link=linkedAction();
  $('itemTitle').textContent=bindingReady(id)?bindingName(id)+lifeText(id)+rank:'素手';
  if(tool!==SCOPE)zoomed=false;
  const shield=wearing('shield');
  if(shield)$('wornShield').src=cubeIcon(shield);
  const status=$('kitCondition');status.replaceChildren();
  if(!free)for(const piece of [shield,wearing('armor'),...fashionSlots.map(wearing)]){
    if(!piece)continue;
    const d=equipment[piece],left=toolLife(piece),label=document.createElement('span');
    label.setAttribute('aria-label',materials[piece][0]+lifeText(piece));
    label.innerHTML='<img alt="" src="'+cubeIcon(piece)+'"><span>'+wearSlots[d.slot]+' </span>'+left+'<span>/'+d.life+'</span>';
    label.classList.toggle('low',left<=d.life*.2);
    status.append(label);
  }
  $('build').textContent=link?(link.skill?.charge?'ためる':link.school==='magic'&&!link.skill?'打つ':'発動'):!id||!free&&!inventory[id]?'調べる':weapon(id)?(equipment[id].style==='spear'?'突く':'斬る'):wearable(id)?'装備':isGun(id)?'撃つ':isBow(id)?'射る':isDish(id)?forms[id]==='cup'?'飲む':'食べる':isCookware(id)?'料理':isPart(id)?'取付':isTool(id)?'使う':'置く';
  $('mount').hidden=!!link?.ammo||!isGun(tool)&&!isBow(tool)&&(!isPart(id)||id===SWITCH||(!free&&!inventory[id]));
  $('mountName').textContent=isGun(tool)?'弾を替える':isBow(tool)?'矢を替える':'取付先　'+mountNames[mountMode];
  $('toolAction').hidden=!link&&(!free&&!inventory[id]||!isTool(id)&&!isPart(id)&&!isDish(id)&&!isCookware(id));
  if(link)skillActionLabel(link);
  $('task').hidden=tool===COMPASS;
  $('bearing').hidden=tool!==COMPASS;
  if(tool||isPart(id)||selectedSkillWeapon())$('heldSprite').src=cubeIcon(selectedSkillWeapon()||id);
  $('mission').textContent=modeName()+(player.fly?' ・ 飛行中':'');
  $('taskIcon').src=cubeIcon(WOOD);
  $('hint').textContent=free?(touch?'「飛行」で':'F で')+(player.fly?'着地':'飛行')+(player.fly&&!touch?'　Space ↑　C ↓':''):'';
  $('fly').hidden=!free;$('up').textContent=player.fly?'上昇':'跳ぶ';$('down').hidden=!player.fly;
  updateVitals();
  pilotHud();depthHud();
}
let group=-1,openBox=null,wholeStack=false;
function switchView(){
  zoomed=false;
  if(vessel?.flying){
    vessel.external=!vessel.external;pilotHud();storeGame();return;
  }
  cancelWork();action=null;clearBite();
  setCameraMode({first:'back',back:'front',front:'first'}[cameraMode()]);
  syncOptions();sfx('tap');
  toast({first:'一人称視点（FPS）',back:'背面視点（TPS）',front:'正面視点'}[cameraMode()],1200);
  if(loaded)storeGame();
}
function actionName(id,hit){
  if(village.stations.has(id))return townActionName(id);
  if(magItem(id)?.block)return magItem(id).action;
  const d=civilItem(id);
  if(d&&!d.raw&&realmHere()?.body===d.body){
    if([6,24,26].includes(d.slot))return '文明開発';
    if(d.slot===21)return '給水';
    if(d.slot===29)return '産地案内';
    if(d.slot===30){
      const target=relayTarget(d);
      return target<0?'移動条件を確認':realmHere().schools[target].zone+'へ';
    }
    if(d.slot===35)return d.school===16?'星間移動':'起動';
  }
  if(hobbyStations.includes(id))return hobbyLabels[id];
  if(id===CHAIR)return '座る';
  if(id===BED)return '朝まで休む';
  if(id===TABLE)return isDish(belt[chosen])?'食べる':'料理';
  if(isShipDevice(id))return '船室';
  if(isCannon(id))return !free&&hit&&devices.get(heatKey(hit))?.condition===0?'修理':'照準';
  if(isFurnace(id))return '炉を開く';
  if(isFreight(id))return '物流';
  if(isControl(id))return '制御';
  if(rotary(id)||isMotion(id))return '機構';
  if(hearths.includes(id))return '燃料追加';
  if(id===TRANSFER)return '転送';
  if(id===BRONZE_BELL)return '鳴らす';
  if([GEO_GEN,WIND,WEATHER,WATERWHEEL,SENSOR].includes(id))return '調べる';
  return id===CART?'荷車':isBox(id)?'開ける':id===CLOCK?'時刻変更':id===GATE?'帰還':'';
}
function resumeRear(){
  if(vessel?.flying||cameraMode()!=='front')return false;
  action=null;setCameraMode('back');syncOptions();storeGame();toast('背面視点に戻りました');return true;
}
function activateTarget(){
  if(sailing)return dropAnchor();
  if(mode==='playing'&&resumeRear())return;
  if(vessel?.flying)return openShip();
  if(mode!=='playing')return;
  if(inChair()){seated=null;toast('立ち上がりました');return;}
  if(holdingJack())return selectHull();
  const hit=aim(),animal=foodTarget(hit);
  if(animal){useFood(animal);return;}
  const visitor=fieldTarget(hit);
  if(visitor)return contactVisitor(visitor);
  const pet=stockTarget(hit);if(pet)return openCare(pet);
  const specimen=specimenTarget(hit);
  if(specimen){
    toast(collectSample(specimen),1700);sfx('tap');updateHud();storeGame();return;
  }
  if(!hit?.panel&&village.stations.has(hit?.id))return openTown(hit.id);
  if(magHit(hit)){
    const m=magitech;
    if([m.bench,m.motor,m.lamp,m.gate].includes(hit.id))return openMagitech(hit.id,hit);
    const error=useMagitech(hit);
    if(error)return toast(error);
    updateHud();toast(storeGame()?materials[hit.id][0]+'を使用しました':'保存できませんでした');return;
  }
  if(civilItem(hit?.id)&&actionName(hit.id)){
    const d=civilItem(hit.id);
    if([6,24,26].includes(d.slot))return openCivil(hit.id);
    const error=activateCivil(hit);
    if(error)return toast(error);
    const note=d.slot===30?realmHere().schools[localSchool()].zone+'に到着しました':d.name+'を使用しました';
    updateHud();toast(storeGame()?note:'保存できませんでした');return;
  }
  const bedCatch=bottomCatch();
  if(bedCatch||fishWorks(hit?.id)){
    toast(bedCatch?harvestBed(bedCatch):useFishery(devices.get(heatKey(hit))),2000);
    sfx('tap');updateHud();storeGame();return;
  }
  if(hit?.id===WEATHER)return openSky(hit);
  if(hit?.id===PIPE){
    const message=tapPipe(hit);
    sfx('tap');storeGame();return toast(message);
  }
  if(hobbyStations.includes(hit?.id))return openHobby(devices.get(heatKey(hit)));
  if(hit?.id===CHAIR){
    const error=sitDown(devices.get(heatKey(hit)));
    if(!error){sfx('tap');updateHud();storeGame();}
    return toast(error||'着席中 ・ 移動で立ち上がります');
  }
  if(hit?.id===BED){
    restUntilMorning();sfx('craft');storeGame();return toast('朝7時まで休みました');
  }
  if(hit?.id===TABLE)return isDish(belt[chosen])?interact('place'):showPage('pack',PAN);
  if(isShipDevice(hit?.id))return openShip(devices.get(heatKey(hit)));
  if(isCannon(hit?.id))return openPiece(devices.get(heatKey(hit)));
  if(isFurnace(hit?.id))return openFurnace(devices.get(heatKey(hit)));
  if(isFreight(hit?.id)||isControl(hit?.id)||rotary(hit?.id)||isMotion(hit?.id))return openDrive(devices.get(heatKey(hit)));
  if(hit?.panel)return useButton();
  if(cropUnderAim(hit)){toast(harvest(hit));updateHud();storeGame();return;}
  if(isBurning(hit)){putOut(hit);toast('消火しました');storeGame();return;}
  const picked=gatherNature(hit);
  if(picked){toast(picked);updateHud();storeGame();sfx('tap');return;}
  if(hit&&!usable(hit.id)&&actionName(hit.id)){
    toast(useDevice(hit));updateHud();sfx('tap');storeGame();return;
  }
  if(!usable(hit?.id)){toast('収納箱・空時計・帰還石・スイッチに照準を合わせてください');return;}
  sfx('tap');
  if(isBox(hit.id)){
    openBox=index(hit.x,hit.y,hit.z);wholeStack=false;
    showPage('storage');refreshBox();
    return;
  }
  if(hit.id===CLOCK)toast('時刻を '+nextSkyTime()+' 時に変更しました');
  if(hit.id===GATE){resetInput();goHome();updateHud();toast('帰還石で最初の場所に戻りました');}
  storeGame();
}
function refreshBox(message=''){
  const box=chests.get(openBox)||[],cart=blockAt(openBox)===CART;
  if(isFurniture(blockAt(openBox)))$('heading').textContent=materials[blockAt(openBox)][0]+' ・ '+boxTotal(openBox)+'個';
  if(blockAt(openBox)===STORAGE_JAR)$('heading').textContent='絵付けの保存壺 ・ '+boxTotal(openBox)+'個';
  const controls=$('haul');controls.replaceChildren();controls.hidden=!cart;
  if(cart){
    const d=devices.get(openBox),team=cartTeam(d)[0],active=hauling?.key===openBox;
    $('heading').textContent='荷車 ・ '+boxTotal(openBox)+'個';
    const control=(id,name,fn)=>{
      const b=document.createElement('button');b.id=id;b.textContent=name;
      b.onclick=()=>{const result=fn();storeGame();refreshBox(result);};
      controls.append(b);
    };
    if(active)control('parkCart','牽引をやめる',()=>{unhitch();return 'ここに停めました';});
    else{
      const start=who=>hitch(openBox,who)?'移動すると荷車が続きます':'足場を確認し、荷車に付けた部品を外してください';
      control('pullCart','手で引く',()=>start(-1));
      if(team)control('hitchCart',gameSpecies[team.species][0]+'に引かせる',()=>start(herd.indexOf(team)));
    }
    message||=active?'移動すると荷車が続きます':'手引きは平地用。5マス以内の飼育中の馬や牛なら1段の坂も登れます。';
  }
  $('warehouse').hidden=true;
  $('manageStock').setAttribute('aria-expanded','false');
  $('manageStock').classList.remove('current');
  $('contents').hidden=$('boxMessage').hidden=false;
  $('one').classList.toggle('current',!wholeStack);
  $('stack').classList.toggle('current',wholeStack);
  $('boxMessage').textContent=message||(free?'冒険で集めた分だけを出し入れします。':'預けるか取り出すかを選びます。');
  const rows=$('contents');rows.replaceChildren();
  for(const id of itemIds){
    if(!inventory[id]&&!box[id])continue;
    const row=document.createElement('div'),name=materials[id][0];
    row.innerHTML='<img alt="" src="'+cubeIcon(id)+'"><b>'+name+'<small>手元 '+inventory[id]+'　箱 '+(box[id]||0)+'</small></b>';
    if(durableItems[id]&&box[id])row.querySelector('small').append(lifeText(id,box));
    const rule=stockRules.get(box)?.get(id);
    if(rule)row.querySelector('small').append(' ・ '+stockLabel(rule));
    for(const deposit of [true,false]){
      const b=document.createElement('button');
      b.textContent=deposit?'預ける':'取り出す';
      b.setAttribute('aria-label',name+'を'+b.textContent);
      b.disabled=deposit?!inventory[id]:!box[id];
      b.onclick=()=>{
        const n=transferStack(openBox,id,deposit,wholeStack);
        if(!n)return;
        sfx('tap');
        refreshBox(storeGame()?name+'を'+n+'個'+(deposit?'預けました':'取り出しました'):'自動保存できませんでした');
      };
      row.append(b);
    }
    rows.append(row);
  }
  if(!rows.children.length)rows.textContent='手元も収納箱も空です。';
}
function stockLabel(rule){
  return '残す '+rule.min+'　上限 '+(rule.max??'なし');
}
function showStock(message=''){
  const id=+$('stockPick').value;
  $('stockDetails').hidden=!id;
  if(!id){$('stockSummary').textContent='該当する品目がありません';return;}
  const {total,available,rows}=stockReport(openBox,id),{rule,count}=rows[0];
  $('stockSummary').textContent='ここ '+count+'個　全収納 '+total+'個　搬出可 '+available+'個';
  $('stockMin').value=rule?.min??0;
  $('stockMax').value=rule?.max??'';
  $('resetStock').disabled=!rule;
  $('stockMessage').textContent=message;
  const list=$('stockPlaces');list.replaceChildren();
  for(const row of rows){
    const [x,y,z]=cellAt(row.key),line=document.createElement('div');
    const name=document.createElement('strong'),place=document.createElement('small');
    const here=row.key===openBox;
    name.textContent=(here?'ここ ・ ':'')+materials[blockAt(row.key)][0]+'　'+row.count+'個';
    place.textContent='X '+x+'　Y '+geologicalY(y)+'　Z '+z+'　搬出可 '+row.out;
    line.append(name,place);
    if(row.rule){
      const {min,max}=row.rule,limit=document.createElement('small');
      const state=row.count<min?'不足 '+(min-row.count)+'個':max!=null&&row.count>=max?'搬入停止':'';
      limit.textContent=stockLabel(row.rule)+(state?' ・ '+state:'');
      if(state)limit.className='stockAlert';
      line.append(limit);
    }
    list.append(line);
  }
}
function filterStock(selected=0,message=''){
  const pick=$('stockPick'),box=chests.get(openBox),rules=stockRules.get(box);
  const query=$('stockSearch').value.trim().replaceAll('盾','楯').replaceAll('ネジ','ねじ');
  const pending=new Set(itemIds.filter(id=>materials[id][0].includes(query)));
  pick.replaceChildren();
  function add(name,ids){
    const group=document.createElement('optgroup');group.label=name;
    for(const id of ids)if(pending.delete(id))group.append(new Option(materials[id][0],id));
    if(group.children.length)pick.append(group);
  }
  if(rules)add('この収納で設定中',rules.keys());
  add('この収納にある品',itemIds.filter(id=>box?.[id]));
  for(const [name,ids] of itemGroups)add(name,ids);
  pick.disabled=!pick.options.length;
  if(selected)pick.value=selected;
  showStock(message);
}
function changeStock(reset){
  const id=+$('stockPick').value;
  const read=(el,fallback)=>{
    const v=$(el).value.trim().normalize('NFKC');
    return reset||!v?fallback:/^\d+$/.test(v)?Number(v):NaN;
  };
  const min=read('stockMin',0),max=read('stockMax',null);
  if(!setStockRule(openBox,id,min,max)){
    $('stockMessage').textContent=validCount(min)&&validCount(max)&&max<min?
      '搬入上限は残す数以上にしてください。':'0〜999999の整数を入力してください。';
    return;
  }
  const saved=storeGame();
  filterStock(id,saved?materials[id][0]+(reset?'の設定を解除しました':'の設定を保存しました'):'反映しましたが、保存できませんでした。');
}
$('manageStock').onclick=()=>{
  if(!$('warehouse').hidden)return refreshBox();
  $('warehouse').hidden=false;
  $('contents').hidden=$('boxMessage').hidden=$('haul').hidden=true;
  for(const id of ['one','stack','manageStock'])$(id).classList.toggle('current',id==='manageStock');
  $('manageStock').setAttribute('aria-expanded','true');
  $('stockSearch').value='';filterStock();
};
$('stockSearch').oninput=()=>filterStock();
$('stockPick').onchange=()=>showStock();
$('applyStock').onclick=()=>changeStock(false);
$('resetStock').onclick=()=>changeStock(true);
$('one').onclick=()=>{wholeStack=false;refreshBox();};
$('stack').onclick=()=>{wholeStack=true;refreshBox();};
$('viewToggle').onclick=switchView;
$('toolShortcut').onclick=()=>{sfx('tap');showPage('pack',PICK);};
$('partShortcut').onclick=()=>{sfx('tap');showPage('pack',FENCE);};
function cycleMount(){
  if($('mount').hidden)return;
  if(isGun(heldTool())){
    const id=selectRound(true);
    if(!id){showPage('pack',MATCH_GUN);return;}
    sfx('tap');updateHud();toast(materials[id][0]+'　'+itemInfo(id));storeGame();return;
  }
  if(isBow(heldTool())){
    const id=chooseAmmo(1);
    if(!id){showPage('pack',BOW);return;}
    sfx('tap');updateHud();toast(materials[id][0]+'　'+itemInfo(id));storeGame();return;
  }
  mountMode=(mountMode+1)%mountNames.length;
  sfx('tap');updateHud();
  toast(['狙った面・本体を自動で選びます','ボクセルに直接取り付けます','親を持たずに置きます'][mountMode],1150);
}
$('mount').onclick=cycleMount;
$('thirdPerson').onchange=e=>{setCameraMode(e.target.value);syncOptions();if(loaded)storeGame();};
function itemInfo(id,preview=false){
  if(id===SETTLER&&planet?.realms)return '水の横か真上に設置。土2個を粘土1個に。側面と底のうち2面以上が池の水に接すると6秒から3秒に短縮。';
  if(touch&&id===SPRING)return '上に乗ると約5段分跳ねる';
  const tool=durableItems[id];
  const mastery=!free&&isTool(id)?'　熟練度 '+masteryRank(practiceKey(id))+'/'+MAX_MASTERY:'';
  if(!tool)return (itemHelp[id]||'')+nutritionLabel(id)+mastery;
  const life=preview?tool.life:lifeNumbers(id)||tool.life;
  return (itemHelp[id]||'')+(workTools[id]||weapon(id)?'　攻撃力 '+attackPower(handAttack(id))+'　破壊力 '+blockPower(id).power+'（'+workActions[blockPower(id).shape]+'）':'')+(tool.speed?'　速度 ×'+tool.speed:'')+'　耐久 '+life+mastery+
    (tool.fabric||(catchTools[id]||rangedItems[id])&&!preview?'　修理用素材　'+materials[tool.repair][0]:'');
}
function workLabel(id,plan,hit){
  if(!hit||hit.panel||hit.y===BOTTOM)return plan.hint;
  const barrier=masteryBarrier(id,hit.id);
  if(barrier)return barrier;
  const price=(ms,wear)=>free?'':' '+(ms/1000).toFixed(2)+'秒 −'+Math.min(toolLife(id),wear);
  const cost=workCost(id,hit.id),count=plan.cells.length;
  if(handWork){
    const {which,plan:p}=handWork;
    return (which==='dig'?'採掘中':isHoe(id)?'耕作中':p.cells.length+'マス作業中')+
      price(p.ms,p.wear)+(p.wear>=toolLife(id)?' 破損注意':'');
  }
  const left=(touch?'掘る':'左長押し')+price(cost.ms,cost.wear)+(free?'':'　'+workActions[cost.shape]+'耐性 '+cost.resist+'%');
  if(!count)return left+(cost.fit||free?'':' 不向き')+(isHoe(id)?' ／ '+plan.hint:'');
  const right=(touch?'使う':'右')+' '+(isHoe(id)?count+'マス耕す':count+'マス')+price(plan.ms,plan.wear);
  return left+' ／ '+right+(plan.breaks?' 破損注意':'');
}
function showToolState(cam,plan,t,part,hit){
  const link=linkedAction(),id=selectedSkillWeapon()||heldTool(),scoped=magnified();
  $('scopeMask').hidden=!scoped;
  const left=$('wornShield');
  left.hidden=!wearing('shield')||cam.showAvatar||scoped;
  if(!left.hidden)left.classList.toggle('parry',guardFlash>0);
  const sprite=$('heldSprite');
  sprite.hidden=!(id||part&&(free||inventory[part.id]))||cam.showAvatar||scoped;
  if(!sprite.hidden){
    const age=(t-swingTime)*useRate(id),swipe=age<.26?Math.sin(Math.PI*age/.26):0;
    const spin=activeTechnique?.skill.spin?activeTechnique.elapsed/activeTechnique.duration:0;
    sprite.style.transform=chargeStart?'translate(-12%,-20%) rotate(-42deg)':spin?'rotate('+Math.round(360*spin)+'deg) translateX(-32%)':weapon(id)?(equipment[id].style==='spear'?'translate('+(-32*swipe)+'%,'+(-22*swipe)+'%) rotate(8deg)':'translateX('+(-73*swipe)+'%) rotate('+(-13-78*swipe)+'deg)'):'translateY('+(walking*Math.sin(stride)*6+swipe*12)+'px) rotate('+(-12-swipe*32)+'deg)';
  }
  if(link){skillActionLabel(link);return;}
  if(part){
    const empty=!free&&!inventory[part.id];
    const label=empty?(touch?'残り0　「部品」で工作':'残り0　G で工作'):part.error||(part.merged?'結合・':'')+mountLabel(part)+(touch?'':'　右クリック');
    if($('toolAction').textContent!==label)$('toolAction').textContent=label;
    $('toolAction').classList.toggle('invalid',!!part.error);
    return;
  }
  $('toolAction').classList.remove('invalid');
  if(isDish(belt[chosen])||isCookware(belt[chosen]))$('toolAction').textContent=(touch?'':'右クリック　')+itemInfo(belt[chosen]);
  if(!isTool(belt[chosen]))return;
  let desc='';
  if(id===COMPASS){
    const {angle,distance,name,arrived}=compassReading();
    $('destination').textContent=name;
    $('distance').textContent=arrived?'到着しました':'水平距離 '+distance+' マス';
    $('needle').style.transform='rotate('+angle+'rad)';
    $('dial').classList.toggle('arrived',arrived);
  }
  if(plan&&workTools[id]){
    const msg=workLabel(id,plan,hit);
    $('toolAction').classList.toggle('invalid',!!plan.breaks||msg.includes('不向き')||!!masteryBarrier(id,hit?.id));
    if($('toolAction').textContent!==msg)$('toolAction').textContent=msg;
    return;
  }
  if(!id)desc='手元にありません';
  else if(isRod(id)&&bobber){
    const left=bobber.wait+catchTools[id].window-bobber.age;
    desc=rodReady()?'ヒット！ あと'+Math.max(.1,Math.ceil(left*10)/10)+'秒 ・ 引く':'当たり待ち ・ 巻き取る';
  }
  else if(weapon(id)){
    const d=equipment[id],hits=meleeTargets(id);
    const names=hits.map(({a})=>(a.beast?.name||gameSpecies[a.species][0])+' '+a.hp).join('・');
    const msg=(touch?'':'右クリック　')+(d.style==='spear'?'突く':'斬る')+'　'+d.range+'マス'+(names?'　'+names:'');
    if($('toolAction').textContent!==msg)$('toolAction').textContent=msg;
    return;
  }
  else if(isGun(id))desc=gunLabel(id);
  else if(isBow(id)){
    const ammo=chooseAmmo();
    desc=ammo?materials[ammo][0]+' × '+(free?'∞':inventory[ammo]):'矢がありません';
    if(shotDelay>0)desc+='　あと'+(Math.ceil(shotDelay*100)/100).toFixed(2)+'秒';
  }
  else if(plan){
    const n=plan.cells.length;
    desc=!n?plan.hint:id===HAMMER?'木板を'+n+'枚敷く':n+'マス掘る';
  }else desc=scoped?'3倍を解除':toolHint[id];
  const label=(id&&(plan?.cells.length||!plan)?(touch?(isGun(id)?'撃つ':isBow(id)?'射る':'使う'):'右クリック')+'　':'')+desc;
  if($('toolAction').textContent!==label)$('toolAction').textContent=label;
}
function refreshPack(message=''){
  slots('packBelt');
  if(free&&(tab==='craft'||tab==='repair'))tab='items';
  const fitting=tab==='kit',crafting=tab==='craft',repairing=tab==='repair';
  fitPanel(fitting);
  $('skillList').hidden=tab!=='skills';
  $('skillsTab').classList.toggle('current',tab==='skills');
  $('repairTab').hidden=free;
  $('repairTab').classList.toggle('current',repairing);
  $('repairList').hidden=!repairing;
  $('itemsTab').classList.toggle('current',tab==='items');
  $('craftTab').classList.toggle('current',crafting);
  $('craftTab').hidden=free;
  $('items').hidden=$('stockBar').hidden=tab!=='items';
  $('craft').hidden=!crafting;
  const toolsSelected=!fitting&&!repairing&&itemGroups[group]?.[1].includes(PICK);
  const arrowTab=itemGroups[group]?.[1].includes(BOW),gunTab=itemGroups[group]?.[1].includes(MATCH_GUN);
  showAmmoTypes(!fitting&&!repairing&&(arrowTab||gunTab),arrowTab);
  const ammoPage=ammoCatalog[ammoFilter];
  $('toolTypes').hidden=!toolsSelected;
  if(!toolsSelected)toolFilter='';
  if(tab==='skills'){
    showAmmoTypes(false);$('toolTypes').hidden=true;
    renderSkills(message);return;
  }
  if(fitting){showFittings(message);return;}
  if(repairing){showRepairs(message);return;}
  if(toolsSelected)showToolTypes();
  const partsSelected=itemGroups[group]?.[1].includes(FENCE);
  const farming=itemGroups[group]?.[1].includes(FLOUR);
  const cooking=itemGroups[group]?.[1].includes(PAN);
  $('packHint').textContent=ammoPage?
    (ammoFilter==='shell'?'砲ごとに弾を選択できます。':crafting?'工作すると選択中の弾が切り替わります。':'矢・弾を枠に登録。武器の右側に置くと、その武器から使えます。')+' 素材によって効果が変わります。':
    !crafting&&group===-2?(touch?'下の枠を選び、入れたいアイテムをタップ。':'下の枠を選んでクリック、またはアイテムにカーソルを置いて 1〜9、0、-、^。Shift＋クリックで移動。'):farming?'作物を土の上面に植えます。培養土と水辺で早く成長。':cooking?(free?'料理を選び、食べて効果を試せます。':nearbyFire(CAMP)?'焚き火あり。鍋・フライパンは繰り返し使えます。':'焚き火台に点火して4マス以内で調理。鍋は携帯。'):arrowTab?(touch?'「射る」で発射。「矢を替える」で切替。':'右クリックで発射。Q で矢を切替。'):
    gunTab?(touch?'銃を持って「撃つ」。弾は「弾を替える」で切り替えます。':'銃を持ち右クリックで発射。Q で弾を切替。的は命中で弾を返します。'):
    itemGroups[group]?.[1].includes(IGNITER)?'火打ち具で点火。設備から4マス以内で工作。':
    partsSelected?(touch?'「取付」で設置。「取付先」で親を変更。':'右クリックで設置。Q で取付先を変更。'):
    toolsSelected&&rangedSets[toolFilter]?(free?'クリエイト中は耐久を消費しません。':
      toolFilter==='cannon'?'設置後も耐久を保持。砲の画面か回収後の修理欄で直せます。':'発射ごとに耐久 −1。かばんの「修理」で素材を確認できます。'):
    toolsSelected&&catchSets[toolFilter]?(touch?'「使う」で':'右クリックで')+
      (toolFilter==='rod'?'水面に投げ、当たりでもう一度引きます。':toolFilter==='fishNet'?'近くの水面に投げます。船上でも使えます。':'虫を捕獲します。')+(free?'':'成功で耐久 −1。'):
    toolsSelected?(touch?'「掘る」長押しで1マス。「使う」で範囲作業や耕作。':'左長押しで1マス。右クリックで範囲作業や耕作。')+(free?'':'適した道具ほど速く長持ちします。'):
    crafting?'素材は所持数 / 必要数。作ると手に持ちます。':'下の枠を選び、入れるアイテムを選びます。';
  const held=belt[chosen];
  $('packMessage').textContent=message||((chosen+1)+' 番　'+(skillBook.has(held)?bindingName(held)+'　'+skillGearLabel(skillBook.get(held)):bindingReady(held)?bindingName(held)+'　'+itemInfo(held):'空き枠'));
  const link=linkedAction();
  if(!message&&link)$('packMessage').textContent=slotSummary(link)+(linkedProblem(link)?'　'+linkedProblem(link):'');
  const raw=commonMaterial(held);
  if(raw&&inventory[held]&&!free){
    const b=document.createElement('button');
    b.textContent='1個を'+materials[raw][0]+'に加工';
    b.onclick=()=>{if(convertSample(held)){refreshPack(materials[raw][0]+'を入手');updateHud();storeGame();}};
    $('packMessage').append(' ',b);
  }
  stockFilters(crafting);
  function match(id,recipe){
    if(!matchesStockName(id))return false;
    if(group===-2)return inBackpack(id);
    if(group===-3)return solid(id)&&!isTool(id)&&!wearable(id)&&!isDish(id);
    if(group<0)return true;
    if(farming&&plant[id])return true;
    if(cooking&&(isDish(id)||id===POT))return true;
    if(toolsSelected||ammoPage)return true; // toolCatalog already filtered the family
    if(partsSelected)return isPart(id);
    if(crafting&&group===0)return canMake(recipe);
    return itemGroups[group][1].includes(id);
  }
  const items=$('items'), craft=$('craft');items.replaceChildren();craft.replaceChildren();
  const catalog=ammoPage?.ids||(toolsSelected?toolCatalog():itemIds);
  const learned=tab==='items'&&group<0&&group!==-3?[...learnedSkills].filter(id=>
    (group!==-2||!belt.includes(id))&&bindingName(id).includes($('findItem').value.trim())):[];
  if(!crafting)for(const i of stockPage([...learned,...catalog.filter(id=>match(id))])){
    const button=document.createElement('button');
    button.className='tile'+(belt[chosen]===i?' current':'');
    if(skillBook.has(i)){
      const skill=skillBook.get(i);
      button.title=skill.name+'　'+skillGearLabel(skill);
      button.innerHTML='<img alt="" src="'+cubeIcon(i)+'"><span>'+skill.name+'</span><small>技</small>';
      button.onclick=e=>placeSkill(i,e.shiftKey);stockSource(button,i);items.append(button);continue;
    }
    button.disabled=!packedGoods(i)&&!free&&!inventory[i];
    button.title=materials[i][0]+'　'+itemInfo(i);
    button.setAttribute('aria-label',materials[i][0]+' '+(free?'∞':inventory[i])+lifeText(i));
    button.innerHTML='<img alt="" src="'+cubeIcon(i)+'"><span>'+materials[i][0]+'</span><small>'+(free&&!packedGoods(i)?'∞':inventory[i])+'</small>';
    showWear(button,i);
    stockSource(button,i);
    button.onclick=e=>{
      if((civilItem(i)||magItem(i))&&packedGoods(i))return openCivil(i);
      if(packedGoods(i))return refreshPack(itemInfo(i));
      if(wearable(i)){
        equip(i);sfx('tap');refreshPack(storeGame()?materials[i][0]+'を装備しました':'保存できませんでした');return;
      }
      if(shellRound(i)){refreshPack(materials[i][0]+'　'+itemInfo(i)+'　砲の画面で選択');return;}
      if(ammoSchool(i)&&skillSchool(belt[chosen])===ammoSchool(i)&&!belt.includes(i)&&!e.shiftKey){
        const next=belt.findIndex((id,j)=>j>chosen&&!bindingReady(id));
        if(next<0)return refreshPack('右側の枠を選んでから矢・弾を登録してください。');
        return assignStack(i,next);
      }
      assignStack(i,chosen,e.shiftKey);
    };
    items.append(button);
  }
  const order=ammoPage?catalog:toolsSelected?(catchSets[toolFilter]||rangedSets[toolFilter]?catalog:[STICK,...catalog]):cooking?[IRON_POT,PAN,FRIED_EGG,HOTPOT,POT,SOUP,...itemIds.filter(i=>(isDish(i)||itemGroups[group][1].includes(i))&&![IRON_POT,PAN,POT,SOUP,FRIED_EGG,HOTPOT].includes(i))]:arrowTab?[CORD,BOW,STICK,SHAFT,WOOD_ARROW,FLETCH,TARGET,...rangedSets.bow.ids.slice(1),...ammoIds.slice(1)]:null;
  if(crafting)for(const r of order?order.map(i=>recipes.find(r=>r[0]===i)).filter(Boolean):recipes){
    if(order?!matchesStockName(r[0]):!match(r[0],r))continue;
    const [id,n,cost]=r,button=document.createElement('button');
    button.dataset.recipe=id;
    const desc=cost.map(([t,k])=>materials[t][0]+' '+inventory[t]+'/'+k).join('　');
    const need=(requires[id]||[]).map(m=>(gearReady(m)?'✓ ':'必要　')+materials[m][0]+(village.stations.has(m)?'（設置・4マス）':hearths.includes(m)?'（点火・近く）':'（携帯）')).join('　');
    button.className='recipe';button.disabled=!canMake(r);
    button.innerHTML='<img alt="" src="'+cubeIcon(id)+'"><span>'+materials[id][0]+' × '+n+'<small>'+desc+'</small>'+(need?'<small class="gear">'+need+'</small>':'')+'<small class="effect">'+itemInfo(id,true)+'</small></span><span class="plus">'+(button.disabled?'不足':isDish(id)?'調理':'作る')+'</span>';
    button.onclick=()=>{
      if(make(r)){sfx('craft');refreshPack(materials[id][0]+' × '+n+' を作りました。'+(wearable(id)?wearSlots[equipment[id].slot]+'に装備中':shellRound(id)?'砲の照準画面から選択':gunRound(id)?'使用する弾に設定しました':isArrow(id)?isBow(heldTool())?'弓にセット':'弓も作ってください':(chosen+1)+' 番に装備中'));}
    };
    craft.append(button);
  }
  if(!crafting)finishStockGrid();
  if(crafting&&!craft.children.length)craft.textContent='作れるものがありません。「すべて」で必要な素材を確認できます。';
}
function syncOptions(){
  document.body.classList.toggle('thirdPerson',settings.thirdPerson);
  $('thirdPerson').value=cameraMode();
  $('viewName').textContent=cameraLabel();
  $('viewToggle').setAttribute('aria-label',nextCameraLabel());
  $('music').checked=settings.music;
  $('musicVolume').value=settings.musicVolume;$('musicLevel').value=settings.musicVolume+'%';
  $('musicVolume').disabled=!settings.music;
  $('soundVolume').value=settings.soundVolume;$('soundLevel').value=settings.soundVolume+'%';
  $('soundVolume').disabled=!settings.audio;syncEffects();
  $('sound').checked=settings.audio;$('audio').innerHTML=icon(settings.audio?'sound':'mute');
  $('audio').setAttribute('aria-label',settings.audio?'効果音を切る':'効果音を入れる');
  $('speed').value=settings.sensitivity;$('cycle').checked=settings.cycle;$('spread').checked=settings.spread;
  $('quality').value=settings.quality;syncGameMode();
}
function showPage(next,filterItem=0){
  if(sailing)sailing=null;
  previous=mode;mode=next;mixScore();
  resetInput();
  if(document.pointerLockElement)document.exitPointerLock();
  $('overlay').hidden=false;$('corner').hidden=true;$('hud').hidden=true;
  $('panel').classList.remove('fitting');
  $('panel').classList.toggle('wide',next==='pack'||next==='civil'||next==='town');
  $('panel').classList.toggle('civilPanel',next==='civil');
  $('panel').classList.toggle('editing',next==='editor');
  $('editFoot').hidden=next!=='editor';
  $('heading').textContent={town:'母星の村づくり',civil:'文明開発',status:'ステータス',visitor:'村で話す',sky:'空と自然',ship:'船室の点検',geo:'大陸地図と地質年表',atlas:'群島図',worlds:'世界を選ぶ',artillery:'砲の照準',furnace:'炉の操作',works:'動力機構',hobby:'趣味・文化',care:'動物の世話',guide:'遊び方',prefsPage:'設定',pause:'冒険を一時停止',pack:'かばん',storage:'収納箱',editor:'細部編集'}[next];
  document.querySelectorAll('.page').forEach(el=>el.hidden=el.id!==next);
  $('findItem').hidden=next!=='pack';
  $('packBar').hidden=$('packFoot').hidden=next!=='pack';
  if(next==='pack'){
    $('findItem').value='';packPage=0;ammoFilter='';
    group=filterItem?itemGroups.findIndex(([,ids])=>ids.includes(filterItem)):free?-1:-2;
    tab=filterItem==='skills'?'skills':filterItem==='kit'?'kit':!free&&filterItem?'craft':'items';
    if(tab==='skills')chooseSkillFilter();
    refreshPack();
  }
  if(next==='prefsPage')syncOptions();
  if(next==='pause'){
    $('buildPause').disabled=!!vessel?.flying;
    $('townPause').hidden=!atHome();
    $('townPause').textContent='村づくり ・ '+townNames[town.stage]+(touch?'':'　O');
    $('civilPause').hidden=!planet?.realms||!!vessel?.flying;
    $('mapInfo').textContent=worldName(currentWorld)+'　全'+islands.length+'島 ・ '+localRegion();
    $('mapButton').textContent=planet?'地図 ・ 地質年表':'群島図 ・ 海と地底';
    $('progress').textContent=modeName()+'　Lv.'+player.level;
    $('statusButton').textContent=(free?'ステータス':'ステータスと補給')+(touch?'':'　U');
    $('saveState').textContent=storeGame()?'このブラウザに保存しました':'保存できません。ブラウザの保存設定をご確認ください。';
    $('quit').disabled=!saveOK;
  }
  document.querySelector('.scroll').scrollTop=0;
}
function start(){
  const fromTitle=mode==='title',fromShip=mode==='ship';
  if(fromTitle)lastShownLevel=player.level;
  mode='playing';$('home').hidden=$('shade').hidden=$('corner').hidden=$('overlay').hidden=true;
  $('hud').hidden=false;
  updateHud();resetInput(fromShip);lockMouse();syncEffects();playScore();
  if(fromTitle){
    sfx('craft');
    if(firstRun && !touch)tip('WASD 移動　左長押し 掘る　右 使う・置く　E かばん　O 村づくり　T 道具　V 視点　R 調べる　Esc メニュー',11000);
    firstRun=false;
    if(!storeGame())toast('このブラウザでは自動保存ができません',5000);
  }
}
function title(){
  mode='title';stopScore();clearInsight();
  $('home').hidden=$('shade').hidden=$('corner').hidden=false;
  $('overlay').hidden=$('hud').hidden=true;
  $('worldName').textContent=worldName(currentWorld);
  $('startLabel').textContent=loaded?'つづきから':'冒険をはじめる';
  syncOptions();
}
function back(){
  if(mode==='hobby')storeGame();
  if((mode==='town'||mode==='civil')&&previous==='pause')return showPage('pause');
  if(mode==='geo')return planet?.zone(player.x)?(previous==='pause'?showPage('pause'):start()):openAtlas();
  if(mode==='worlds')return title();
  if((mode==='status'||mode==='ship'||mode==='atlas'||mode==='sky')&&previous==='pause')return showPage('pause');
  if(mode==='editor'){closeEditor();return;}
  sfx('tap');
  if(mode==='guide'||mode==='prefsPage'){
    if(previous==='title'){if(loaded)storeGame();title();}else showPage('pause');
  }else start();
}
$('start').onclick=start;
$('audio').onclick=()=>{settings.audio=!settings.audio;syncOptions();sfx('tap');if(loaded)storeGame();};
$('full').hidden=!document.fullscreenEnabled;
$('full').onclick=async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}
  catch{$('full').hidden=true;}
};
document.addEventListener('fullscreenchange',()=>$('full').setAttribute('aria-label',document.fullscreenElement?'全画面を終了':'全画面表示'));
for(const [button,page] of Object.entries({guideButton:'guide',configButton:'prefsPage',help:'guide',prefs:'prefsPage',pauseButton:'pause',bag:'pack'})){
  $(button).onclick=()=>{sfx('tap');showPage(page);};
}
$('resume').onclick=$('done').onclick=$('close').onclick=back;
$('return').onclick=()=>{if(vessel?.flying)endPilot(!!planet?.zone(player.x));goHome();start();toast('最初の場所に戻りました');};
$('quit').onclick=()=>{if(storeGame())title();else showPage('pause');};
$('speed').oninput=e=>settings.sensitivity=+e.target.value;
$('spread').onchange=e=>{settings.spread=e.target.checked;if(!settings.spread)stopSpread();if(loaded)storeGame();};
$('cycle').onchange=e=>settings.cycle=e.target.checked;
$('quality').onchange=e=>settings.quality=+e.target.value;
$('music').onchange=e=>{
  settings.music=e.target.checked;syncOptions();playScore();if(loaded)storeGame();
};
$('musicVolume').oninput=e=>{
  settings.musicVolume=+e.target.value;$('musicLevel').value=settings.musicVolume+'%';
  playScore();
};
$('musicVolume').onchange=()=>{if(loaded)storeGame();};
$('sound').onchange=e=>{settings.audio=e.target.checked;syncOptions();sfx('tap');if(loaded)storeGame();};
$('soundVolume').oninput=e=>{
  settings.soundVolume=+e.target.value;$('soundLevel').value=settings.soundVolume+'%';syncEffects();
};
$('soundVolume').onchange=()=>{sfx('hit',WOOD);if(loaded)storeGame();};

for(const k of ['items','craft','repair','skills'])$(k+'Tab').onclick=()=>{
  tab=k;
  if(k==='skills')chooseSkillFilter();
  if(!ammoFilter||k==='repair')group=k==='items'&&!free?-2:-1;
  packPage=0;$('findItem').value='';
  sfx('tap');refreshPack();document.querySelector('.scroll').scrollTop=0;
};

// Context actions have separate targets so that a tap can never eat a pet.
function useFood(o){
  if(!o||bite||mode!=='playing')return;
  const text=interactFood(o);
  if(text&&!o.tofu)toast(text,1150);
  if(!storeGame())toast('保存できませんでした');
}
function startEating(){
  if(mode==='playing'&&resumeRear())return;
  if(mode==='playing'&&!beginBite(foodTarget()))toast('近くの寿司に照準を合わせてください',1100);
}
$('petFood').onclick=()=>useFood(foodTarget());
$('eatFood').onpointerdown=e=>{
  e.preventDefault();
  $('eatFood').setPointerCapture(e.pointerId);startEating();
};
$('eatFood').onpointerup=$('eatFood').onlostpointercapture=$('eatFood').onpointercancel=clearBite;
$('eatFood').oncontextmenu=e=>e.preventDefault();
function foodHud(o){
  const text=(id,v)=>{if($(id).textContent!==v)$(id).textContent=v;};
  const warning=foodActors.reduce((w,a)=>a.fuse&&foodDistance(a)<12&&(!w||a.fuse<w.fuse)?a:w,null);
  $('fuse').hidden=!warning;
  if(warning){
    const safe=foodDistance(warning)>=tofuRadius||!foodVisible(warning);
    text('fuse','豆腐爆発まで '+warning.fuse.toFixed(1)+'秒　'+(safe?'範囲外':'離れて！'));
    $('fuse').classList.toggle('safe',safe);
  }
  $('foodPanel').hidden=!o;
  if(!o)return;
  text('foodName',foodTypes[o.kind]);
  $('foodPanel').classList.toggle('isTofu',o.tofu);
  text('friendship',o.tofu?(o.chill?'冷却中 '+Math.ceil(o.chill)+'秒':o.fuse?'爆発寸前':'近づくと爆発'):'♥'.repeat(o.bond)+'♡'.repeat(3-o.bond));
  text('petLabel',o.tofu?'つつく':o.bond<3?'なでる':o.stay?'おいで':'待て');
  $('petFood').hidden=!!(o.fuse||o.chill);
  $('eatFood').hidden=o.tofu;
  $('eatFood').style.setProperty('--bite',(bite&&bite.o===o?bite.age/biteSeconds*100:0)+'%');
}
$('findItem').oninput=()=>{
  packPage=0;group=!$('findItem').value&&tab==='items'&&!free?-2:-1;
  refreshPack();document.querySelector('.scroll').scrollTop=0;
  if(tab==='kit')$('kitList').scrollTop=0;
};
