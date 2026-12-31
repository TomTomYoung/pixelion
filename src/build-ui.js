'use strict';
const buildStudio=(()=>{
  const patterns={
    rig:'M1 7h3V4h3V1h6v3h3v3h3v6h-3v3h-3v3H7v-3H4v-3H1zm6 0v6h6V7zM17 17h5v5h-5z',
    furniture:'M4 2h4v9h12v3H8v8H4zm13 13h3v7h-3zM9 2h6v3H9zm0 4h6v3H9z',
    door:'M4 2h16v20h-4V5H8v17H4zm5 4h6v16H9zm3 6v3h2v-3z',
    lift:'M2 17h20v4H2zm0-4L17 2l2 3L4 16zm18-7h2v9h-2z',
    sluice:'M1 2h3v15H1zm19 0h3v15h-3zM5 4h14v4H5zm0 5h14v4H5zm0 6h5v3H5zm6 3h6v3h-6zm7-3h4v3h-4z',
    house:'M1 11h3V8h3V5h3V2h4v3h3v3h3v3h3v3h-3v8h-6v-7h-4v7H4v-8H1z',
    floor:'M2 9l10-5 10 5-10 5zM2 12l10 5 10-5v4l-10 5-10-5z',
    wall:'M2 4h9v4H2zm11 0h9v4h-9zM2 10h4v4H2zm6 0h8v4H8zm10 0h4v4h-4zM2 16h9v4H2zm11 0h9v4h-9z',
    post:'M5 2h14v4H5zM8 7h8v10H8zm-3 11h14v4H5z',
    frame:'M2 3h20v18h-3V7h-5v14h-4V7H5v14H2z',
    stairs:'M1 17h5v-5h5V7h5V2h6v20H1z',
    roof:'M1 16h4v-4h3V8h2V4h4v4h2v4h3v4h4v4h-7v-4h-3v-4h-2v4H8v4H1z',
    bridge:'M1 8h4V5h3v3h8V5h3v3h4v11h-4v-5h-3v-2H8v2H5v5H1z',
    panel:'M1 7h2V3h4v4h3V3h4v4h3V3h4v4h2v3h-2v5h2v3h-2v3h-4v-3h-3v3h-4v-3H7v3H3v-3H1v-3h2v-5H1zm6 3v5h3v-5zm7 0v5h3v-5z'
  };
  const glyph=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="'+patterns[k]+'"/></svg>';
  const compass=['北','東','南','西'],storage='pixelion.blueprints.1';
  const root=$('buildStudio'),dims=['w','d','h'],names=['幅','奥行','高さ'];
  let plan=blueprint({door:true}),origin,aimed,bearing,view,history,preview,cut=false,placed=false,adjusted=false;
  let fromPause=false,slots=[],overwrite=-1,changed=false;
  const label=p=>p.factory?'物流実演機':p.kind==='furniture'?materials[p.piece][0]:buildShapes[p.kind][0];
  const size=p=>p.kind==='furniture'&&p.piece===BED?'1 × 2 × 1':p.kind==='panel'?p.w+' × '+p.h+' 面':[p.w,p.d,p.kind==='stairs'?p.d:p.kind==='roof'?Math.ceil(p.w/2):
    p.kind==='house'?p.h+1+Math.ceil(p.w/2):p.h].join(' × ');
  const moving=p=>['door','lift','sluice'].includes(p.kind);
  const finish=p=>p.factory?'物流実演':p.kind==='rig'?(p.automatic?'自動制御':'手回し'):p.kind==='furniture'?'':moving(p)?(p.metal?'鉄の蝶番':'木の蝶番'):p.kind==='house'?buildThemes[p.theme][0]+(p.door?'・戸付き':''):materials[p.kind==='panel'?p.face:p.material][0];
  function open(){
    if(vessel?.flying)return;
    fromPause=mode==='pause';
    mode='builder';resetInput();
    if(document.pointerLockElement)document.exitPointerLock();
    $('hud').hidden=$('overlay').hidden=true;
    root.hidden=false;$('bLibrary').hidden=true;
    history=buildHistory();cut=placed=changed=adjusted=false;
    view=bearing=buildBearing();aimed=origin=buildTarget();
    plan=blueprint({...plan,turn:bearing});
    if(plan.kind==='house'&&planBuild(plan,origin).error){
      const site=buildSite(plan,aimed);
      if(site){origin=site;adjusted=true;}
    }
    $('bScroll').scrollTop=0;
    refresh();
  }
  function close(){
    root.hidden=true;
    if(fromPause)showPage('pause');else start();
    if(changed&&!saveOK)toast('保存できません。ブラウザの設定をご確認ください',5000);
  }
  function draw(){drawBuildPreview($('bModel'),preview,view,cut);}
  function status(message,bad=false){
    $('bStatus').textContent=message;
    $('bStatus').classList.toggle('danger',bad);
  }
  const money=p=>p.missing.map(([id,n])=>materials[id][0]+' '+(n-inventory[id])).join('、')+' 不足';
  function refresh(message=''){
    const p=preview=placed||planBuild(plan,origin),{kind,theme,turn,face,material,rail,opening}=plan;
    const house=kind==='house',panel=kind==='panel',limits=buildLimits(kind);
    $('bTitle').textContent=label(plan)+'　'+size(plan);
    $('bLocation').textContent='X '+origin[0]+'　Y '+geologicalY(origin[1])+'　Z '+origin[2]+'　／　奥 '+compass[turn];
    $('bCut').hidden=!house;$('bCut').textContent=cut?'全体':'内部';
    $('bView').title='プレビューだけを90°回します';
    $('bView').textContent='視点 '+compass[view]+' ↻';
    for(const btn of root.querySelectorAll('[data-kind]'))btn.setAttribute('aria-pressed',btn.dataset.kind===kind);
    for(const [i,k] of dims.entries()){
      const el=$('bDim'+k),[min,max]=limits[i];
      el.hidden=min===max;el.querySelector('span').textContent=i===1&&kind==='stairs'?'段数':i===2&&house?'壁高':names[i];
      el.querySelector('b').textContent=plan[k];
      el.querySelector('button').disabled=plan[k]<=min;
      el.lastElementChild.disabled=plan[k]>=max;
    }
    const furniture=kind==='furniture';
    const mat=$('bMaterial'),options=furniture?furnishings:moving(plan)?[0,1]:house?buildThemes.map((a,i)=>i):panel?buildFaces:buildMaterials;
    const type=furniture?'家具':moving(plan)?'蝶番':house?'外観':panel?'面の種類':'建材';
    mat.hidden=kind==='rig';
    $('bLabel').htmlFor=mat.hidden?'bOption':'bMaterial';
    $('bLabel').textContent=mat.hidden?finish(plan):type;
    $('bFactory').hidden=kind!=='rig';
    $('bFactory').textContent=plan.factory?'手回しに戻す':'物流実演';
    $('bFactory').setAttribute('aria-pressed',plan.factory);
    if(mat.dataset.type!==type){
      mat.dataset.type=type;
      mat.replaceChildren(...options.map(i=>new Option(moving(plan)?['木の軸','鉄の軸'][i]:house?buildThemes[i][0]:materials[i][0],i)));
    }
    mat.value=furniture?plan.piece:moving(plan)?Number(plan.metal):house?theme:panel?face:material;
    const edit=$('bOption');
    edit.hidden=!['house','door','bridge','wall','rig'].includes(kind);
    edit.textContent=kind==='rig'?(plan.automatic?'手回しに戻す':'自動制御に切替'):house?'開き戸 '+(plan.door?'あり':'なし'):kind==='door'?(plan.flip?'右吊り':'左吊り'):kind==='bridge'?'手すり '+(rail?'あり':'なし'):'入口 '+(opening?'あり':'なし');
    edit.setAttribute('aria-pressed',kind==='rig'?plan.automatic:house?plan.door:kind==='door'?plan.flip:kind==='bridge'?rail:opening);
    $('bStock').textContent=free?'クリエイト ・ 消費なし':'必要数 / 手持ち';
    const costs=p.cost;
    $('bCosts').innerHTML=[...costs].map(([id,n])=>'<div class="'+(!placed&&!free&&inventory[id]<n?'danger':'')+
      '"><img alt="" src="'+cubeIcon(id)+'"><span>'+materials[id][0]+'</span><b>'+n+(free?'':(placed?' 使用':' / '+inventory[id]))+'</b></div>').join('');
    if(placed)$('bStock').textContent=free?'クリエイト ・ 消費なし':'設置した材料';
    const notes=[];
    if(plan.factory)notes.push('左上の箱に木板を4枚入れると右端に収納箱が1個届きます。木板以外は左奥の箱へ。');
    else if(plan.automatic)notes.push('人感センサーの半径6マス以内で2秒運転・2秒停止。左上のレバーを切ると止まります。');
    else if(kind==='rig')notes.push('手前左の車輪で'+(touch?'「機構」':' R ')+'→「手で回す」→ ゲームに戻る。奥の木板が上下します。');
    if(furniture)notes.push(itemHelp[plan.piece]+'。完成品を先に使い、足りない分は材料から作ります。');
    if(p.reused)notes.push('同じ建材 '+p.reused+' 個を再利用');
    if(kind==='house')notes.push('入口は'+compass[(turn+2)%4]+'側。四隅に最大3段の脚。');
    if(moving(plan)||house&&plan.door)notes.push((touch?'面を狙って画面ボタンで開閉。':'面を狙って R で開閉。')+(kind==='lift'?'手前が軸。下ろすと歩けます。':kind==='sluice'?'下辺を軸に奥へ倒します。':'戸は奥へ開きます。'));
    if(kind==='panel'||(kind==='bridge'&&rail))notes.push('面は独立して設置します。通過の設定は細部編集で変更できます。');
    $('bNotes').textContent=notes.join('　');
    $('bPlace').disabled=!!placed||!p.ok;
    const quantity=panel||moving(plan)?p.count+' 面':(p.cells.length-p.reused)+' ブロック'+(p.panels.length?' ＋ '+p.panels.length+' 面':'');
    $('bPlace').textContent=placed?'設置済み':label(plan)+'を設置　'+quantity;
    $('bUndo').disabled=!history.canUndo();$('bRedo').disabled=!history.canRedo();
    if(message)status(message);
    else if(placed)status(plan.factory?'左上の箱に木板4枚 → 右端に収納箱1個':plan.automatic?'建築を閉じ、実演機の左奥に近づいてください':kind==='rig'?'建築を閉じ、手前左の車輪で「手で回す」':'設置しました。移動すると続けて建てられます');
    else if(p.error)status(p.error+(p.conflicts.size?'　'+p.conflicts.size+' か所':''),true);
    else if(p.missing.length)status(money(p),true);
    else status((adjusted?'近くの空き地に設置できます':'設置できます')+(p.plants?' ・ 草花 '+p.plants+' 本を刈ります':''));
    if(changed&&!saveOK)status('自動保存できません。ブラウザの設定をご確認ください',true);
    draw();
  }
  function edit(next={},msg=''){
    plan=blueprint({...plan,...next});placed=false;
    refresh(msg);
  }
  function moveBy(u,v,y){
    const next=buildOffset(origin,view,u,v,y);
    if(next.some((x,i)=>Math.abs(x-aimed[i])>16))return status('照準から16マスまで移動できます',true);
    origin=next;adjusted=false;edit();
  }
  function place(action){
    const p=action==='undo'?history.undo():action==='redo'?history.redo():history.place(plan,origin);
    if(!p)return;
    if(!p.ok){refresh();return status(p.error||money(p),true);}
    changed=true;adjusted=cut=false;
    plan=p.plan;origin=p.origin;placed=action==='undo'?false:p;
    sfx(placed?'place':'tap');
    refresh(placed?'':'設置を取り消しました');
  }
  function showSlots(){
    $('bSlots').replaceChildren();
    slots.forEach((p,i)=>{
      const row=document.createElement('div'),title=document.createElement('span');
      title.innerHTML='<b>0'+(i+1)+'</b> '+(p?label(p)+'　'+finish(p)+'<small>'+size(p)+'　奥 '+compass[p.turn]+'</small>':'空き');
      row.append(title);
      const read=document.createElement('button'),save=document.createElement('button');
      read.textContent='読込';read.disabled=!p;
      read.onclick=()=>{plan=blueprint(p);cut=false;$('bLibrary').hidden=true;edit();};
      save.textContent=p?(overwrite===i?'確定':'上書き'):'保存';
      save.onclick=()=>{
        if(p&&overwrite!==i){overwrite=i;$('bNote').textContent='上書きするには「確定」を押します。';return showSlots();}
        const next=slots.slice();next[i]=blueprint(plan);
        try{localStorage.setItem(storage,JSON.stringify(next));}
        catch{return $('bNote').textContent='保存できません。ブラウザの設定をご確認ください。';}
        slots=next;overwrite=-1;$('bNote').textContent='設計図 0'+(i+1)+' を保存しました。';showSlots();
      };
      row.append(read,save);$('bSlots').append(row);
    });
  }
  $('bPlans').onclick=()=>{
    let saved;try{saved=JSON.parse(localStorage.getItem(storage));}catch{}
    slots=Array.from({length:3},(_,i)=>Object.hasOwn(buildShapes,saved?.[i]?.kind)?blueprint(saved[i]):null);
    overwrite=-1;$('bNote').textContent='';$('bLibrary').hidden=false;showSlots();
    $('bDismiss').focus();
  };
  $('bDismiss').onclick=()=>{$('bLibrary').hidden=true;$('bPlans').focus();};
  $('bMark').innerHTML=glyph('house');
  for(const [kind,[name]] of Object.entries(buildShapes)){
    const el=document.createElement('button');
    el.dataset.kind=kind;el.innerHTML=glyph(kind)+name;
    el.onclick=()=>{
      if(kind===plan.kind)return;
      if(adjusted&&!placed){origin=aimed;adjusted=false;}
      const selected=buildMaterials.includes(belt[chosen])?belt[chosen]:undefined;
      plan=blueprint({kind,turn:plan.turn,door:kind==='house',material:kind==='roof'||kind==='wall'||chosen===0?undefined:selected,
        face:buildFaces.includes(belt[chosen])?belt[chosen]:undefined});
      if(kind==='rig'||(kind==='furniture'&&planBuild(plan,origin).error)){
        const site=buildSite(plan,origin);
        if(site){origin=site;adjusted=true;}
      }
      cut=false;edit();
    };
    if(kind==='furniture')$('bRotate').before(el);
    else if(kind==='rig'){$('bRotate').before(el);el.title=name;el.innerHTML=glyph(kind)+'機械';}
    else $('bShapes').append(el);
  }
  for(const [i,k] of dims.entries()){
    const row=document.createElement('div');row.id='bDim'+k;
    row.innerHTML='<span></span><button aria-label="'+names[i]+'を減らす">−</button><b></b><button aria-label="'+names[i]+'を増やす">＋</button>';
    row.querySelector('button').onclick=()=>edit({[k]:plan[k]-1});
    row.lastElementChild.onclick=()=>edit({[k]:plan[k]+1});
    $('bDims').append(row);
  }
  $('bMaterial').onchange=e=>{
    if(plan.kind==='furniture')edit({piece:+e.target.value});
    else if(moving(plan))edit({metal:!!+e.target.value});
    else edit({[plan.kind==='house'?'theme':plan.kind==='panel'?'face':'material']:+e.target.value});
    e.target.blur();
  };
  function chooseRig(factory,automatic){
    const next=blueprint({...plan,factory,automatic});
    if(!placed){
      const site=buildSite(next,origin);
      if(site){origin=site;adjusted=true;}
    }
    edit(next);
  }
  $('bFactory').onclick=()=>chooseRig(!plan.factory,false);
  $('bOption').onclick=()=>{
    if(plan.kind==='rig')return chooseRig(false,!plan.automatic);
    edit(plan.kind==='house'?{door:!plan.door}:plan.kind==='door'?{flip:!plan.flip}:plan.kind==='bridge'?{rail:!plan.rail}:{opening:!plan.opening});
  };
  $('bRotate').onclick=()=>edit({turn:(plan.turn+1)%4});
  $('bView').onclick=()=>{view=(view+1)%4;refresh();};
  $('bCut').onclick=()=>{cut=!cut;refresh();};
  $('bAim').onclick=()=>{origin=aimed;adjusted=false;edit();};
  $('bFind').onclick=()=>{
    const site=buildSite(plan,aimed);
    if(!site)return status('近くに空き地がありません。位置や寸法を調整してください',true);
    adjusted=true;origin=site;edit();
  };
  for(const [id,offset] of Object.entries({Left:[-1,0,0],Right:[1,0,0],Far:[0,1,0],Near:[0,-1,0],Up:[0,0,1],Down:[0,0,-1]}))
    $('b'+id).onclick=()=>moveBy(...offset);
  $('bPlace').onclick=()=>place('place');
  $('bUndo').onclick=()=>place('undo');$('bRedo').onclick=()=>place('redo');
  $('bClose').onclick=close;
  $('buildShortcut').onclick=$('buildPause').onclick=open;
  new ResizeObserver(()=>{if(mode==='builder'&&preview)draw();}).observe($('bModel'));
  function key(e){
    const k=e.code;
    if(!$('bLibrary').hidden){
      if(k==='Escape'||k==='KeyN')$('bDismiss').click();
      if(k==='Tab'){
        const list=[...$('bLibrary').querySelectorAll('button:enabled')],i=list.indexOf(document.activeElement);
        e.preventDefault();list[(i+(e.shiftKey?-1:1)+list.length)%list.length].focus();
      }
      return;
    }
    if(e.target===$('bMaterial')&&!['KeyN','Escape'].includes(k))return;
    const command=e.ctrlKey||e.metaKey;
    const id=command?(k==='KeyZ'?(e.shiftKey?'Redo':'Undo'):k==='KeyY'?'Redo':''):
      {KeyN:'Close',Escape:'Close',KeyR:'Rotate',KeyE:'Up',KeyQ:'Down',ArrowLeft:'Left',ArrowRight:'Right',
        ArrowUp:'Far',ArrowDown:'Near',Enter:'Place'}[k];
    if(!id||e.altKey)return;
    e.preventDefault();
    if(!e.repeat||['Up','Down','Far','Near','Left','Right'].includes(id))$('b'+id).click();
  }
  return {open,key};
})();
