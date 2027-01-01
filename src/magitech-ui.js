'use strict';
let magSelection=null,magWorld='';
function magTabs(active){
  return '<div class="starTabs">'+[6,7].map(b=>'<button data-body="'+b+'" aria-pressed="'+(b===active)+'">'+
    civilizations.worlds[b].name+'</button>').join('')+'<button id="magTab" aria-pressed="'+(active===0)+'">三文明工房</button></div>';
}
function openMagitech(id,hit){
  if(!planet?.realms||vessel?.flying||sailing)return;
  if(mode!=='civil')showPage('civil');
  if(magWorld!==worldKey())magSelection=null;
  magWorld=worldKey();
  magSelection=id||magSelection||magPlan().next||magitech.gate;
  renderMagitech('',hit);
  document.querySelector('.scroll').scrollTop=0;
}
function renderMagitech(message='',hit=null){
  const m=magitech,d=magItem(magSelection),root=$('civil'),plan=magPlan();
  const group=Math.floor(d.n/6),power=realmProgress.power,body=planet.zone(player.x);
  const name=i=>materials[i][0],icon=i=>'<img src="'+cubeIcon(i)+'" alt="">';
  const local=b=>b===6?'ルミナ':b===7?'ギアス':'母星';
  const origin=k=>civilItem(k)?local(civilItem(k).body):magItem(k)?'工房':'母星';
  const reason=magProblem(d.id),near=magNearby(m.bench),engine=magNearby(m.motor);
  const done=magState.learned.size,section=g=>m.ids.slice(g*6,g*6+6);
  const transit=hit?.id===m.gate&&magHit(hit);
  $('heading').textContent='文明開発';root.dataset.star='0';
  root.innerHTML=magTabs(0)+
    '<div class="civilInfo"><b>'+(free?'クリエイト':('魔力 '+Math.floor(power[6])+'　電力 '+Math.floor(power[7])))+
    '</b><span>三文明開発　'+done+' / '+m.ids.length+'</span></div>'+
    '<div class="civilProgress"><i style="width:'+done*100/m.ids.length+'%"></i></div>'+
    '<div id="magTravel"></div>'+
    '<div id="civilPlan"><details><summary>持ち帰る品と母星の部品　'+(free?'試用中':'不足 '+plan.missing.length+'種 ・ 未習得 '+plan.tech.length+'件')+'</summary>'+
    '<p>全18品を一度ずつ開発するための不足分です。所持数と生産個数を反映済み。設置済み設備の再製作と運転費は含みません。</p>'+
    '<div class="planItems"></div><p>残りの消費量　魔力・電力 各'+plan.energy+'　／　母星の部品は母星で製作すると習得できます。</p></details></div>'+
    '<div class="civilLayout"><div class="civilShelf"><div class="civilGroups">'+m.groups.map((g,i)=>
      '<button data-stage="'+i+'" aria-pressed="'+(group===i)+'">'+g+' '+section(i).filter(magKnown).length+'/6</button>').join('')+'</div>'+
    '<div class="civilTiles">'+section(group).map(i=>
      '<button data-mag="'+i+'" aria-pressed="'+(d.id===i)+'">'+icon(i)+'<span>'+name(i)+'</span><small>'+
      (magKnown(i)?'開発済':!magProblem(i)?'製作可':free?'試用':'未開発')+' ・ '+(free?'∞':inventory[i])+'</small></button>').join('')+'</div>'+
    '<div class="magStations"></div><div class="magLinks"></div></div>'+
    '<div class="civilDetail"><div class="civilIdentity">'+icon(d.id)+'<div><strong>'+d.name+'</strong><small>1回 '+d.output+
    '個　魔力・電力 各'+d.energy+'</small></div></div><p>'+d.usage+'</p>'+
    '<div id="civilActions"></div><div id="civilNotice" role="status"></div><div id="civilNeeds"></div></div></div>'+
    '<div class="civilGuide">各星の技術は現地で開発。設備を置き、照準を合わせて'+(touch?'操作ボタン':'R')+'で使用します。</div>'+
    '<div id="civilFoot"><button id="civilClose">ゲームに戻る</button></div>';
  function button(parent,label,fn,disabled=false,primary=false){
    const el=document.createElement('button');el.textContent=label;el.disabled=disabled;
    el.classList.toggle('primary',primary);el.onclick=fn;parent.append(el);return el;
  }
  function finished(text,close=false){
    updateHud();sfx('craft');
    if(!storeGame())text='保存できませんでした';
    if(close){start();toast(text,2300);}else renderMagitech(text,hit);
  }
  const notice=$('civilNotice'),actions=$('civilActions'),travel=$('magTravel'),needs=$('civilNeeds');
  notice.textContent=message||(transit?'上の行き先を選択。片道は魔力・電力各20、帰還は無料。':
    reason&&magKnown(d.id)&&!free?'開発済み　／　再製作　'+reason:reason||'開発できます');
  function select(k){
    if(civilItem(k))return openCivil(k);
    if(magItem(k))return openMagitech(k);
    const r=recipes.find(t=>t[0]===k);
    notice.replaceChildren();
    const info=document.createElement('p');
    info.textContent='母星で'+name(k)+' × '+r[1]+' を製作　'+r[2].map(([i,n])=>name(i)+' '+inventory[i]+'/'+n).join('　');
    notice.append(info);
    if(!free)button(notice,body===0?'母星で製作する':'母星で製作できます',()=>{
      if(planet.zone(player.x)===0&&make(r))finished(name(k)+'を製作しました');
    },body!==0||!canMake(r));
    notice.scrollIntoView({block:'nearest'});
  }
  function arrive(ok){
    if(ok)finished('移動しました',true);else renderMagitech('移動先または出発門を確認してください',hit);
  }
  if(transit)for(const b of [0,6,7])if(b!==body){
    button(travel,local(b)+'へ渡る',()=>{
      const error=magTransit(hit,b);
      if(error)return renderMagitech(error,hit);
      arrive(true);
    },false,true).dataset.route=b;
  }
  if(!free&&magFixtures.get(magState.returnKey)===m.gate)button(travel,'出発門へ戻る',()=>arrive(magReturn())).id='magReturn';
  if(magSurvey()&&(body===0||realmHere()))button(travel,body===0?'出発星に戻る':'母星を調査する',()=>arrive(surveyTravel())).id='magSurvey';
  if(realmProgress.origin&&!magSurvey()&&!free){
    const line=document.createElement('small');line.textContent='星を結ぶ大門と恒星間転送環を開発すると、ここから母星を調査できます。';travel.append(line);
  }
  const list=root.querySelector('.planItems');
  for(const [i,n] of plan.missing.concat(plan.tech.filter(i=>!plan.missing.some(([k])=>i===k)).map(i=>[i,0]))){
    button(list,origin(i)+' ・ '+name(i)+(n?' × '+n:'')+(plan.tech.includes(i)?' 未習得':''),()=>select(i));
  }
  const stations=root.querySelector('.magStations');
  for(const [id,ok] of [[m.bench,near],[m.motor,engine]]){
    const text=id===m.bench?'作業可':'回復中';
    const active=ok&&magKnown(id)&&!free;
    button(stations,name(id)+'　'+(active?text:ok?'設置済':magKnown(id)?'要設置':'未開発'),()=>select(id)).classList.toggle('live',active);
  }
  const children=m.ids.filter(i=>magItem(i).requires.includes(d.id));
  if(children.length){
    const links=root.querySelector('.magLinks');
    links.innerHTML='<small>次につながる開発</small>';
    for(const i of children)button(links,name(i),()=>select(i));
  }
  if(!free)button(actions,'開発する',()=>{
    const error=magCraft(d.id);if(error)return renderMagitech(error,hit);
    // Advance the first build only. Repeat orders stay on the chosen product.
    const next=magPlan().next;
    if(!d.block&&plan.next===d.id&&next&&!magProblem(next))magSelection=next;
    finished(d.name+' × '+d.output+' を製作'+(d.block?'。手に持ちました':''));
  },!!reason,true).id='magMake';
  if(d.block&&(free||inventory[d.id]))button(actions,'手に持つ',()=>{
    equip(d.id);finished(d.name+'を手に持ちました',true);
  },false,free).id='magEquip';
  if(!free&&plan.next&&plan.next!==d.id)button(actions,'次の工程',()=>select(plan.next)).id='magNext';
  function row(i,detail,ok){
    const b=button(needs,'',()=>select(i));
    b.dataset.material=i;b.classList.toggle('missing',!ok&&!free);
    b.innerHTML=icon(i)+'<span><small>'+origin(i)+'</small>'+name(i)+'</span><b>'+detail+'</b>';
  }
  needs.innerHTML='<small>消費する材料　選択して製作方法を確認</small>';
  for(const [k,n] of d.cost){
    const unknown=d.requires.includes(k)&&!magKnown(k);
    row(k,free?'∞':(unknown?'未習得　':'')+inventory[k]+' / '+n,inventory[k]>=n&&!unknown);
  }
  const unlocks=d.requires.filter(k=>!d.cost.some(([i])=>i===k));
  if(unlocks.length){
    const label=document.createElement('small');label.textContent='前提技術 ・ 消費なし';needs.append(label);
    for(const k of unlocks)row(k,magKnown(k)?'習得済':'未習得',magKnown(k));
  }
  $('civilClose').onclick=start;
  for(const el of root.querySelectorAll('[data-body]')){
    const b=+el.dataset.body;
    el.onclick=()=>openCivil(civilizations.worlds[b].schools[body===b?localSchool():0].made[6]);
  }
  for(const el of root.querySelectorAll('[data-stage]'))el.onclick=()=>select(section(+el.dataset.stage).find(i=>!magKnown(i))||section(+el.dataset.stage)[0]);
  for(const el of root.querySelectorAll('[data-mag]'))el.onclick=()=>select(+el.dataset.mag);
}
function drawMagitech(g,t,eye){
  for(const [key,id] of magFixtures){
    if(id!==magitech.motor&&id!==magitech.gate)continue;
    const [x,y,z]=cellAt(key);
    if(Math.hypot(eye[0]-x,eye[1]-y,eye[2]-z)>34||get(x,y+1,z)!==AIR)continue;
    const gate=id===magitech.gate;
    for(let k=0;k<8;k++){
      const a=k*Math.PI/4+t*(gate?.8:2),c=Math.cos(a)*.42,s=Math.sin(a)*.42;
      g.cuboid(x+.5+c,y+(gate?1.5+s:1.16),z+.5+(gate?0:s),.11,.13,.11,k%2?'#84ffee':'#ffbf64',a,1);
    }
    g.cuboid(x+.5,y+(gate?1.5:1.16),z+.5,.17,.24,.17,gate?'#bc9eff':'#77fff5',t,1);
  }
}
