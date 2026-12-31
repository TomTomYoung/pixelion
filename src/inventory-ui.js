'use strict';
// The backpack and hotbar are two views of the same stock. Moving a binding
// never edits quantities, even when a craft or a chest emptied a stack.
let packPage=0,dragStack=null;
const pageSize=27;
function changeBinding(fn,slot=chosen){
  if(!fn())return;
  chosen=slot;
  if(bobber&&heldTool()!==ROD)bobber=null;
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
    e.dataTransfer.setData('text/plain',materials[id][0]);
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
  if(tab!=='items')return false;
  const el=document.querySelector('#items [data-stock]:hover,#packBelt [data-stock]:hover');
  if(!el||el.disabled)return false;
  const id=+el.dataset.stock,from=el.dataset.slot;
  if(from!=null)changeBinding(()=>swapSlots(+from,slot),slot);
  else if(canBind(id))assignStack(id,slot);
  else return false;
  return true;
}
function choosePackGroup(n){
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
  if(!free)filter(crafting?'作れる':'所持品',crafting?0:-2);
  filter('すべて',-1);
  filter('道具',itemGroups.findIndex(([,ids])=>ids.includes(PICK)));
  const list=document.createElement('select');
  list.setAttribute('aria-label','アイテムの分類');
  list.add(new Option('分類を選ぶ',''));
  itemGroups.forEach(([label],i)=>{if(!crafting||i)list.add(new Option(label,i));});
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
  $('stow').disabled=!belt[chosen]||!free&&!inventory[belt[chosen]];
}
$('stow').onclick=()=>returnToBag(chosen);
for(const [id,step] of [['prevStock',-1],['nextStock',1]])$(id).onclick=()=>{
  packPage+=step;refreshPack();document.querySelector('.scroll').scrollTop=0;
};
