'use strict';
const hobbyLabels={[TEA_TRAY]:'喫茶'};
function openHobby(d){
  if(!d||!hobbyLabels[d.id])return;
  showPage('hobby');
  $('heading').textContent=materials[d.id][0];
  const root=$('hobby');
  root.replaceChildren();
  if(d.id===TEA_TRAY)cafePanel(root);
}
function cafePanel(root){
  root.innerHTML='<div class="hobbyLine"><b>本日の一服</b><span id="cafeLog"></span></div>'+
    '<div class="teaSet"><img alt="" id="cupArt"><span>＋</span><img alt="" id="sweetArt"></div>'+
    '<label>飲み物<select id="drink"></select></label><label>お菓子<select id="treat"></select></label>'+
    '<div class="hobbyCard" id="teaBuff"></div><button id="serveTea" class="primary"></button>'+
    '<p id="cafeNote" role="status"></p>';
  function list(el,ids,mark){
    const current=+el.value;
    el.replaceChildren(...ids.map(id=>new Option((mark?.(id)?'✓ ':'')+materials[id][0]+(free?'':'　× '+inventory[id]),id)));
    el.value=ids.includes(current)?current:ids.find(id=>free||inventory[id])||ids[0];
  }
  function refresh(note){
    list($('drink'),cafeDrinks);
    const a=+$('drink').value;
    list($('treat'),cafeTreats,id=>tasted.has(cafeMenu(a,id).key));
    const b=+$('treat').value,menu=cafeMenu(a,b);
    $('cupArt').src=cubeIcon(a);$('sweetArt').src=cubeIcon(b);
    $('cafeLog').textContent='味わった組み合わせ　'+tasted.size+' / '+(cafeDrinks.length*cafeTreats.length);
    $('teaBuff').textContent=mealLabel(menu.a,menu.b)+'　'+menu.seconds+'秒';
    const missing=[a,b].filter(id=>!free&&!inventory[id]);
    $('serveTea').disabled=!!missing.length;
    $('serveTea').textContent=free?'試食する':'一つずつ味わう';
    $('cafeNote').textContent=note||(missing.length?'料理で用意　'+missing.map(id=>materials[id][0]).join('、'):'同じ効果なら180秒。違う効果なら両方とも120秒。前の食事の効果は終了します。');
  }
  $('drink').onchange=$('treat').onchange=()=>refresh();
  $('serveTea').onclick=()=>{
    const a=+$('drink').value,b=+$('treat').value;
    if(!serveTea(a,b))return refresh();
    storeGame();sfx('eat');updateHud();
    refresh(materials[a][0]+'と'+materials[b][0]+'を楽しみました。');
  };
  refresh();
}
