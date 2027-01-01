'use strict';
// The backpack and hotbar are two views of the same stock. Moving a binding
// never edits quantities, even when a craft or a chest emptied a stack.
let packPage=0,dragStack=null;
const pageSize=27;
function changeBinding(fn,slot=chosen){
  if(!fn())return;
  chosen=slot;
  if(bobber&&heldTool()!==bobber.id)bobber=null;
  sfx('tap');
  refreshPack(storeGame()?'':'保存できませんでした');
}
function returnToBag(i){
  if(belt[i])changeBinding(()=>bindSlot(AIR,i));
}
function assignStack(id,slot=chosen,quick=false){
  if(quick&&belt.includes(id))return returnToBag(belt.indexOf(id));
  if(quick){
    slot=vacantSlot();
    if(slot<0){$('packMessage').textContent='ホットバーがいっぱいです。入れ替える枠を選んでください。';return;}
  }
  changeBinding(()=>bindSlot(id,slot),slot);
}
function stockSource(el,id,from=-1){
  el.dataset.stock=id;
  if(from>=0)el.dataset.slot=from;
  const img=el.querySelector('img');
  if(img)img.draggable=false;
  if(!canBind(id)||el.disabled)return;
  el.draggable=true;
  el.ondragstart=e=>{
    dragStack={id,from};e.dataTransfer.effectAllowed='move';
    e.dataTransfer.setData('text/plain',bindingName(id));
  };
  el.ondragend=()=>{dragStack=null;};
}
function stockDrop(el,slot=-1){
  el.ondragover=e=>{
    if(!dragStack||slot<0&&dragStack.from<0)return;
    e.preventDefault();e.dataTransfer.dropEffect='move';el.classList.add('acceptStack');
  };
  el.ondragleave=()=>el.classList.remove('acceptStack');
  el.ondrop=e=>{
    el.classList.remove('acceptStack');
    if(!dragStack)return;
    e.preventDefault();
    const {id,from}=dragStack;dragStack=null;
    if(slot<0){if(from>=0)returnToBag(from);return;}
    if(from>=0)changeBinding(()=>swapSlots(from,slot),slot);
    else assignStack(id,slot);
  };
}
function bindHovered(slot){
  if(tab!=='items'&&tab!=='skills')return false;
  const el=document.querySelector('#items [data-stock]:hover,#skillList [data-stock]:hover,#packBelt [data-stock]:hover');
  if(!el||el.disabled)return false;
  const id=+el.dataset.stock,from=el.dataset.slot;
  if(from!=null)changeBinding(()=>swapSlots(+from,slot),slot);
  else if(canBind(id))assignStack(id,slot);
  else return false;
  return true;
}
const ammoCatalog={
  arrow:{label:'矢',ids:ammoIds},shot:{label:'銃弾',ids:gunAmmoIds},shell:{label:'砲弾',ids:shellAmmoIds}
};
let ammoFilter='';
function showAmmoTypes(active,arrowTab){
  const root=$('ammoTypes');
  root.hidden=!active;
  if(!active){ammoFilter='';return;}
  root.replaceChildren();
  for(const key of ['',...Object.keys(ammoCatalog)]){
    const b=document.createElement('button'),entry=ammoCatalog[key];
    b.textContent=entry?entry.label+' '+entry.ids.length:arrowTab?'弓矢一式':'銃・砲一式';
    b.dataset.ammo=key;b.setAttribute('aria-pressed',key===ammoFilter);
    b.onclick=()=>{
      if(entry)group=itemGroups.findIndex(([,ids])=>ids.includes(entry.ids[0]));
      ammoFilter=key;packPage=0;$('findItem').value='';
      refreshPack();document.querySelector('.scroll').scrollTop=0;
    };
    root.append(b);
  }
}
function choosePackGroup(n){
  ammoFilter='';
  group=n;packPage=0;$('findItem').value='';refreshPack();
  document.querySelector('.scroll').scrollTop=0;
}
function stockFilters(crafting){
  const root=$('groups');root.replaceChildren();
  const filter=(name,n)=>{
    const b=document.createElement('button');
    b.textContent=name;b.setAttribute('aria-pressed',group===n);
    b.onclick=()=>choosePackGroup(n);root.append(b);
  };
  if(planet?.realms){
    const button=document.createElement('button');button.textContent='文明開発';
    button.onclick=()=>openCivil();root.append(button);
  }
  if(!free)filter(crafting?'作れる':'所持品',crafting?0:-2);
  filter('すべて',-1);
  if(free)filter('ブロック',-3);
  filter('道具',itemGroups.findIndex(([,ids])=>ids.includes(PICK)));
  const list=document.createElement('select');
  list.setAttribute('aria-label','アイテムの分類');
  list.add(new Option('分類を選ぶ',''));
  itemGroups.forEach(([label],i)=>{if(!crafting||i&&i<baseGroupCount)list.add(new Option(label,i));});
  list.value=group>=0&&(!crafting||group!==0)?String(group):'';
  list.onchange=()=>choosePackGroup(list.value===''?-1:Number(list.value));
  root.append(list);
}
function stockPage(ids){
  const count=Math.max(1,Math.ceil(ids.length/pageSize));
  packPage=clamp(packPage,0,count-1);
  const first=packPage*pageSize;
  $('stackCount').textContent=(group===-2?'かばんの中　':'一覧　')+ids.length+' 種';
  $('pageLabel').textContent=(packPage+1)+' / '+count;
  $('prevStock').disabled=!packPage;$('nextStock').disabled=packPage===count-1;
  $('pageNav').hidden=count<2;
  return ids.slice(first,first+pageSize);
}
function finishStockGrid(){
  const items=$('items');
  if(!items.children.length)$('stackCount').textContent=group===-2&&!$('findItem').value?'かばんは空です':'該当するアイテムがありません';
  while(items.children.length<pageSize){
    const empty=document.createElement('div');empty.className='bagSpace';items.append(empty);
  }
  stockDrop(items);
  $('stow').disabled=!bindingReady(belt[chosen]);
}
$('stow').onclick=()=>returnToBag(chosen);
for(const [id,step] of [['prevStock',-1],['nextStock',1]])$(id).onclick=()=>{
  packPage+=step;refreshPack();document.querySelector('.scroll').scrollTop=0;
};

// Keep the six comparable heads adjacent even where the legacy IDs differ.
function matchesStockName(id){
  const query=$('findItem').value.trim().replaceAll('盾','楯').replaceAll('ネジ','ねじ');
  const name=materials[id][0];
  if(name.includes(query))return true;
  const spell=fieldAmmo[id];
  if(spell&&(materials[spell.material][0].includes(query)||itemHelp[id].includes(query)))return true;
  const d=equipment[id],tier=d?.tier;
  // Also find named variants like 鉄張りの大楯 by their material and slot.
  const compact=query.replaceAll('の','');
  const ranged=rangedItems[id];
  if(ranged){
    const label=rangedSets[ranged.shape].label;
    if((materials[ranged.repair][0]+label).includes(compact)||(name.split('の')[0]+label).includes(compact))return true;
  }
  if(d?.fabric){
    const alias={top:'トップス',bottom:'ボトムス',feet:'靴'}[d.slot];
    if([d.fabric,materials[d.repair][0]].some(s=>(s+wearSlots[d.slot]).includes(compact)||(s+alias).includes(compact)))return true;
  }
  if(tier!=null){
    const label=d.slot==='hand'?(d.style==='spear'?'槍':'剣'):wearSlots[d.slot];
    if((toolHeads[tier].name+label).includes(compact))return true;
  }
  return !!(standardTools[id]||catchTools[id]||ranged||d)&&name.replaceAll('の','').includes(compact);
}
const catalogSets={...toolSets,...catchSets,...rangedSets};
let toolFilter='';
function toolCatalog(){
  if(toolFilter)return catalogSets[toolFilter].ids;
  return [...Object.values(catalogSets).flatMap(s=>s.ids),...itemIds.filter(i=>isTool(i)&&!standardTools[i]&&!catchTools[i]&&!rangedItems[i])];
}
function showToolTypes(){
  const root=$('toolTypes');root.replaceChildren();
  for(const shape of ['',...Object.keys(catalogSets)]){
    const b=document.createElement('button');
    b.textContent=catalogSets[shape]?.label||'全道具';
    b.setAttribute('aria-pressed',toolFilter===shape);
    b.onclick=()=>{
      toolFilter=shape;packPage=0;refreshPack();document.querySelector('.scroll').scrollTop=0;
    };
    root.append(b);
  }
}
function showRepairs(message){
  $('groups').hidden=true;
  $('packHint').textContent='1点ずつ全回復。壊れた品は修理後に持ち物へ戻ります。';
  const list=$('repairList'),held=heldTool();
  list.replaceChildren();
  const quotes=[];
  for(const id of Object.keys(durableItems).map(Number)){
    for(const broken of [false,true]){
      const quote=repairQuote(id,broken);
      if(quote)quotes.push(quote);
    }
  }
  quotes.sort((a,b)=>Number(b.id===held)-Number(a.id===held)||Number(b.ready)-Number(a.ready));
  const n=quotes.reduce((sum,q)=>sum+q.count,0);
  $('packMessage').textContent=message||(n?'修理待ち '+n+'点　素材は所持数 / 必要数':'傷んだ道具・装備はありません。');
  for(const {id,broken,ready,left,count,offset,life,parts} of quotes){
    const name=materials[id][0];
    if(!matchesStockName(id))continue;
    const card=document.createElement('button');
    card.className='recipe repairCard';card.disabled=!ready;
    card.dataset.repair=id;card.dataset.broken=broken;
    const cost=parts.map(m=>materials[m][0]+' '+inventory[m]+'/1').join('　');
    const equipped=!broken&&!offset&&equipment[id]&&wearing(equipment[id].slot)===id;
    const condition=(equipped?'装備中　':'')+(broken?'破損':'耐久 '+left)+' → '+life;
    card.innerHTML='<img alt="" src="'+cubeIcon(id)+'"><span>'+name+(count>1?' × '+count:'')+
      '<small class="'+(broken?'gear':'effect')+'">'+condition+'</small><small>'+cost+
      '</small></span><span class="plus">'+(ready?'修理':'不足')+'</span>';
    card.onclick=()=>{
      if(!repairTool(id,broken))return refreshPack('対象と材料を確認してください。');
      sfx('craft');
      refreshPack(storeGame()?name+'を1点修理しました　耐久 '+life+'/'+life:'修理しましたが保存できませんでした');
    };
    list.append(card);
  }
  if(!list.children.length)list.textContent=quotes.length?'該当する道具・装備がありません。':
    '傷んだ道具・弓・銃・砲・装備がここに並びます。設置した砲はその場でも修理できます。収納箱の品は先に取り出してください。';
}
