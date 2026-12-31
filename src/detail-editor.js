'use strict';
// Index pairs: positive and negative normals for X, Y, Z.
const sideNames=['東','西','上','下','南','北'];
const edgeLabels=['上辺','右辺','下辺','左辺'];
const pointLabels=['左上','右上','右下','左下'];
const kindLabels={screw:'木ねじ',bolt:'ボルト',thread:'ねじ棒',wood:'木',iron:'鉄',rope:'縄',bone:'骨',copper:'銅'};
const channelLabels={person:'人',water:'水',bullet:'矢・銃弾・砲弾',air:'空気'};
const tabNames=['面','辺','点','本体'];
const coordLabel=c=>c.join(', ');
const solidAt=cell=>solid(get(...cell));
let edit;
function editingKey() {
  return gridSide(edit.cell,edit.side>>1,edit.side%2===0);
}
function defaultOwner(){
  return solidAt(edit.cell)?cellParent(edit.cell):loose;
}
function faceHitSide(hit){
  const pos=[hit.x,hit.y,hit.z];
  const a=pos.findIndex((x,i)=>x!==hit.adj[i]);
  return 2*a+(hit.adj[a]>pos[a]?0:1);
}
function selectClaim(pick,dir) {
  const {group,key,part,base}=pick;
  let best=null;
  // Enumerate incident cells, preferring the original mounting and the
  // orientation looking towards the player. A shared position has one ID.
  for(let mask=0;mask<8;mask++) {
    const cell=base.map((v,i)=>v-((mask>>i)&1));
    if(!inside(...cell))continue;
    for(let side=0;side<6;side++){
      const plane=gridSide(cell,side>>1,side%2===0);
      const index=squareSlots(plane)[group].indexOf(key);
      if(index<0)continue;
      const faceParent=panelParent(plane),voxel=cellParent(cell);
      const owner=part.parents.has(voxel)?voxel:part.parents.has(faceParent)?faceParent:loose;
      const score=(owner===voxel?6:owner===faceParent?4:0)+(details.panels.has(plane)?1:0)
        +(side%2?1:-1)*dir[side>>1];
      if(!best||score>best.score)best={cell,side,tab:group==='points'?2:1,index,owner,score};
    }
  }
  return best;
}
function chooseTarget(){
  const hit=aim();
  const dir=look(player.yaw,player.pitch);
  const pick=pickDetail(eyePos(),dir,hit?.distance??reach);
  if(pick){
    const target=selectClaim(pick,dir);
    if(target)return target;
  }
  if(hit?.panel) {
    const side=2*hit.axis+(hit.positive?0:1);
    const beyond=shiftCell(hit.adj,hit.axis,hit.positive?1:-1);
    if(details.panels.get(hit.panel).parent===cellParent(beyond))
      return {cell:beyond,side:side^1};
    return {cell:hit.adj,side};
  }
  if(hit)return {cell:[hit.x,hit.y,hit.z],side:faceHitSide(hit)};
  // Without a hit, start two cells ahead at foot level.
  const [x,,z]=look(player.yaw,0);
  let cell=[Math.floor(player.x+2*x),Math.floor(player.y),Math.floor(player.z+2*z)];
  if(!inside(...cell))cell=[Math.floor(player.x),Math.floor(player.y),Math.floor(player.z)];
  const side=Math.abs(x)>Math.abs(z)?(x>0?0:1):(z>0?4:5);
  return {cell,side};
}
function openEditor(){
  if(vessel?.flying)return openShip();
  edit={tab:0,index:0,trim:'',armed:false,...chooseTarget()};
  edit.owner??=defaultOwner();
  showPage('editor');
  refreshEditor();
}
function closeEditor(){
  const saved=storeGame();
  start();
  if(!saved)toast('保存できません。ブラウザの空き容量をご確認ください',4200);
}
function note(message,error=false){
  $('editNote').textContent=message;
  $('editNote').classList.toggle('bad',error);
}
function finishAction(error,success){
  if(error){note(error,true);return;}
  sfx('place');edit.armed=false;
  drawAt=0;
  refreshEditor();
  note(storeGame()?success:success+'　ブラウザへの保存に失敗しました',!saveOK);
}
function navigate(cell,side){
  if(!inside(...cell)){note('ワールドの外側には移動できません',true);return;}
  if(Math.hypot(...cell.map((v,i)=>v+.5-eyePos()[i]))>reach+.87){
    note('手の届く範囲を超えます。ゲームに戻って近づいてください',true);return;
  }
  edit.cell=cell;edit.side=side;edit.armed=false;
  edit.owner=defaultOwner();
  refreshEditor();
}
function selectPart(tab,i=0){
  edit.tab=tab;edit.index=i;edit.armed=false;
  refreshEditor();
}
function buttonUnderAim(hit){
  if(!hit?.panel)return false;
  const face=details.panels.get(hit.panel);
  if(face?.hinge||face?.kind==='slider')return true;
  const point=face?.button;
  if(!point)return false;
  const [a,...base]=gridParts(hit.panel);
  return panelAxes[a].every((dim,i)=>Math.abs(hit.spot[dim]-base[dim]-point[i])<=.14);
}
function useHinge(key){
  const face=details.panels.get(key),h=face.hinge;
  if(movingGates.has(key))return;
  const error=swingLeaf(key);
  if(error)return toast(error,1700);
  sfx('tap');
  const state=h.style==='lift'?(h.open?'下ろしました':'上げました'):h.open?'閉めました':'開けました';
  toast(storeGame()?leafNames[h.style]+'を'+state:'自動保存できませんでした');
}
function useButton(){
  const hit=aim();
  if(!buttonUnderAim(hit)){toast('面のスイッチに照準を合わせてください');return;}
  if(details.panels.get(hit.panel).hinge)return useHinge(hit.panel);
  const error=changePass(hit.panel,'person');
  if(error){toast(error);return;}
  const face=details.panels.get(hit.panel);
  sfx('tap');
  if(face.kind==='slider'){
    slideGate(hit.panel,face,elapsed);
    toast(face.pass.person?'門を開けました':'門を閉めました');
  }else toast(face.pass.person?'人を通します':'人を止めます');
  storeGame();
}
function panelArt(kind,face=null){
  let art='';
  const rect=(x,y,w,h,fill)=>{art+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+fill+'"/>';};
  if(kind==='tent'||kind==='mirror'){
    rect(0,0,100,100,kind==='tent'?'#b86639':'#99cde1');
    for(let i=0;i<8;i++)rect(5+12*i,kind==='tent'?90:90-12*i,8,5,'#ffeec1');
  }else if(kind==='net'||kind==='bone'){
    for(let i=2;i<100;i+=15){rect(i,0,5,100,'#ebdcca');if(kind==='net')rect(0,i,100,5,'#cc9d68');}
    if(kind==='bone')for(const y of [22,72])rect(0,y,100,8,'#99583c');
  }else if(kind==='fence'){
    for(const y of [24,69])rect(0,y,100,13,'#96502d');
    for(let i=0;i<5;i++){
      rect(i*20+4,9,12,89,'#eea74c');rect(i*20+4,9,3,89,'#ffd07b');
      rect(i*20+6,5,8,4,'#ffd07b');
      for(const y of [28,73])rect(i*20+8,y,4,4,'#582f29');
    }
  }else if(kind==='bars'||kind==='slider'){
    const gate=kind==='slider',width=face?.pass.person&&gate?18:85;
    for(const y of [15,78])rect(6,y,width,8,'#9db4bf');
    for(let i=0;i<=5;i++){
      const x=6+width*i/5;
      rect(x,6,6,89,gate?'#218576':'#364759');rect(x,6,2,89,gate?'#48cbb0':'#738f9e');
    }
    if(gate){
      for(const x of [0,91]){rect(x,0,9,100,'#115264');rect(x,0,9,7,'#e5ad48');}
      rect(width,35,10,23,'#efa62a');
      rect(width+2,42,6,9,face?.pass.person?'#42ffaf':'#f34922');
    }
  }else if(kind==='board'){
    for(let y=0;y<6;y++){
      rect(0,y*16.67,100,17,y%2?'#ac5037':'#bd6542');
      rect(0,y*16.67,100,2,'#ffac62');
    }
  }else{
    for(const h of [1,47,93]){
      rect(0,h,100,6,'#74dbdc');rect(h,0,6,100,'#369bb1');
    }
    for(const x of [22,69])for(const y of [26,74])rect(x,y-9,4,18,'#cafffe');
  }
  if(face?.button){
    const [x,y]=[face.button[0]*100,100-face.button[1]*100];
    rect(x-9,y-11,18,22,'#22394c');rect(x-6,y-8,12,16,'#ece8c5');
    rect(x-5,y+(face.pass.person?-7:-2),10,9,face.pass.person?'#37de95':'#ff6827');
  }
  return '<svg class="partArt" viewBox="0 0 100 100" aria-hidden="true">'+art+'</svg>';
}
function addButton(el,label,callback,style='',id=''){
  const b=document.createElement('button');b.textContent=label;
  b.className=style;b.onclick=callback;
  if(id)b.id=id;
  el.append(b);return b;
}
function choice(text,tag='small',cls=''){
  const e=document.createElement(tag);
  e.className=cls;e.textContent=text;$('choices').append(e);return e;
}
function options(parent,id,values,current,callback){
  const s=document.createElement('select');s.id=id;
  for(const [key,value] of values)s.add(new Option(value,key));
  s.value=current;s.onchange=()=>callback(s.value);parent.append(s);return s;
}
function parentLabel(parent) {
  if(parent===loose)return '独立';
  if(parent===cellParent(edit.cell))return 'このボクセル';
  if(parent===panelParent(editingKey()))return 'この面';
  if(parent.startsWith('B:'))return '隣のボクセル ('+parent.slice(2).replaceAll(':',', ')+')';
  const [a,...pos]=gridParts(parent.slice(2));
  return '隣の面 ('+coordLabel(pos)+' / '+['X','Y','Z'][a]+')';
}
function chooseParent(withFace){
  const choices=[];
  if(solidAt(edit.cell))choices.push(cellParent(edit.cell));
  if(withFace&&details.panels.has(editingKey()))choices.push(panelParent(editingKey()));
  choices.push(loose);
  if(!choices.includes(edit.owner))edit.owner=choices[0];
  options(choice('取り付け先','label'),'parentChoice',choices.map(k=>[k,parentLabel(k)]),edit.owner,v=>{edit.owner=v;refreshEditor();});
}
function panelTools(key,face) {
  if(!face){
    chooseParent(false);
    options(choice('四辺の枠','label'),'trimChoice',[['','なし'],['wood','木枠'],['iron','鉄枠']],edit.trim,v=>edit.trim=v);
    const row=choice('','div','actions pictures');
    for(const [kind,label] of Object.entries(panelKinds)){
      const b=addButton(row,label,()=>{
        if(blocksBody(key)){note(bodyError,true);return;}
        const merged=edit.trim&&squareSlots(key).edges.some(k=>details.edges.has(k));
        finishAction(details.attach(key,panelKit(kind,edit.trim||null),edit.owner),
          label+'を取り付けました'+(merged?'。重なる辺を自動結合しました':''));
      },'', 'add-'+kind);
      b.insertAdjacentHTML('afterbegin',panelArt(kind));
    }
    choice('木柵・鉄格子・伸縮門は人を止め、水と銃弾を通します。通過条件は変更できます。');
    if(details.rack.length){
      const rack=choice('外した面を使う','label');
      const picker=options(rack,'rack',details.rack.map((kit,i)=>[i,(i+1)+'　'+panelKinds[kit.kind]+'・辺'+kit.edges.filter(Boolean).length+'本'+(kit.button?'・スイッチ':'')]),0,()=>{});
      addButton($('choices'),'ここに付け直す',()=>{
        const i=+picker.value;
        if(blocksBody(key)&&!details.rack[i].pass.person){note(bodyError,true);return;}
        finishAction(details.reattach(key,i,edit.owner),'外した面を部品ごと付け直しました');
      },'accent','reattach');
    }
    return;
  }
  choice((face.hinge?leafNames[face.hinge.style]:panelKinds[face.kind])+'　・　'+parentLabel(face.parent),'b');
  if(face.hinge){
    const h=face.hinge;
    choice('全'+(h.w*h.l)+'面が一緒に動きます。面を狙って R で'+hingeCommand(h)+'。通過条件はこの面に付いて移ります。');
    addButton($('choices'),'連動を解除して固定する',()=>{
      unpinLeaf(key);finishAction('','固定しました。軸の線と各面は残ります');
    },'','unpin');
  }else if(face.parent===loose&&face.kind!=='slider')choice('辺に木か鉄の線を付け、「辺」で蝶番にすると開閉できます。');
  choice('空気を止めた面は船室の気密を保ちます。開いた伸縮門は常に空気を通します。水は取水・水流・配管、弾は飛行中の判定に使います。');
  const filters=choice('','div','filters');
  for(const channel of channels){
    const name=channel==='air'&&face.kind==='slider'?'閉門時の空気':channelLabels[channel],v=face.pass[channel];
    addButton(filters,name+(v?' ✓ 通す':' × 止める'),()=>{
      finishAction(changePass(key,channel),name+'の設定を変更しました');
    },v?'allow':'deny','pass-'+channel);
  }
  if(face.kind==='slider'){
    choice('伸縮門は枠の中を狙って R または画面のボタンで開閉できます。');
  }else if(!face.hinge){
    const buttons=choice('','div','actions');
    addButton(buttons,edit.armed?'位置指定をやめる':(face.button?'スイッチを移す':'スイッチを付ける'),()=>{
      edit.armed=!edit.armed;refreshEditor();
    },edit.armed?'current':'','switchPlace');
    if(face.button)addButton(buttons,'外す',()=>{
      details.removeButton(key);finishAction('','スイッチを外しました');
    },'','switchOff');
    choice(edit.armed?'図でスイッチを置く場所を選んでください。':'スイッチは人の通過を切り替えます。照準を合わせて R またはタッチで操作できます。');
  }
  addButton($('choices'),'面を部品ごと外す',()=>{
    details.take(key);edit.owner=defaultOwner();
    finishAction('','面の子だけを一緒に外しました。「外した面を使う」から再利用できます');
  },'warn','removeFace').disabled=!!face.hinge;
}
function lineTools(key,point) {
  const group=point?'points':'edges';
  const k=squareSlots(key)[group][edit.index],map=details[group],part=map.get(k);
  const title=(point?pointLabels:edgeLabels)[edit.index];
  choice(title+'　・　'+(part?kindLabels[part.type]+(['screw','bolt','thread'].includes(part.type)?'':point?'の留め具':'の線'):'空き'),'b');
  chooseParent(true);
  const row=choice('','div','actions');
  for(const [type,label] of Object.entries(kindLabels)){
    if(['screw','bolt','thread'].includes(type))continue; // Attach paid hardware from the inventory.
    const labelText=label+(point?'の留め具':'の線');
    const b=addButton(row,labelText,()=>{
      finishAction(details.claim(map,k,type,edit.owner),part?'同じ部品を自動結合しました':labelText+'を付けました');
    },part?.type===type?'current':'','claim-'+type);
    b.disabled=part?.parents.has(edit.owner)&&part.type===type;
  }
  if(part){
    choice('取り付け元　'+[...part.parents].map(parentLabel).join(' ＋ '));
    const rm=addButton($('choices'),'選択した取り付け先から外す',()=>{
      details.release(map,k,edit.owner);finishAction('',map.has(k)?'ほかの取り付け元に残っています':'部品を外しました');
    },'warn','release');
    const f=details.panels.get(key);
    const pinned=!point&&f?.hinge&&spindle(leafRoot(key,f.hinge),f.hinge)===k;
    rm.disabled=!part.parents.has(edit.owner)||pinned&&edit.owner===panelParent(key);
    if(pinned)choice('蝶番の軸です。「面」で連動を解除すると外せます。');
    if(!point&&f?.parent===loose&&!f.hinge&&f.kind!=='slider'&&['wood','iron'].includes(part.type)){
      const actions=choice('','div','actions');
      for(const s of [1,-1])addButton(actions,sideNames[2*gridParts(key)[0]+(s<0?1:0)]+'へ開く蝶番',()=>{
        finishAction(pinPanel(key,edit.index,s),'蝶番を付けました。面を狙って R で開閉できます');
      },'accent','hinge'+s);
    }
  }
  choice('図の辺や四隅を押して選択。青緑の印は複数の取り付け元で共有中です。');
}
function blockTools(){
  const cell=edit.cell,filled=solidAt(cell);
  choice(filled?'このブロックに枠を付ける':'枠や外板を備えたブロックを置く','b');
  choice(filled?'同じ種類の辺は結合します。違う種類が1本でもあれば変更しません。':'サバイバルでは表示した本体を1個使います。枠や面などの細部は素材を消費しません。');
  for(const [id,trim,skin] of [[WOOD,'wood',null],[BRICK,'iron',null],[WOOD,null,'board']]){
    const name=trim?kindLabels[trim]+'枠・12辺':'外板・6面';
    const text=(filled?'':materials[id][0]+' ＋ ')+name;
    addButton($('choices'),text,()=>{
      const error=filled?details.fitBlock(cell,trim,skin):installBlock(cell,id,trim,skin);
      if(!error){invalidate(cell[0],cell[2]);edit.owner=cellParent(cell);}
      finishAction(error,text+'を取り付けました');
    },'', 'block-'+(trim||'skin'));
  }
  if(filled){
    choice('本体を掘ると直下の辺・点は消え、子の面は部品ごと保管されます。独立した部品は残ります。');
    addButton($('choices'),'本体を掘る',()=>{
      const [x,y,z]=cell;
      const locked=masteryBarrier(heldTool(),get(x,y,z));
      if(locked){note(locked,true);return;}
      if(dig({x,y,z})){
        invalidate(x,z);edit.owner=loose;
        finishAction('','本体を掘りました');
      }else note('収納箱の中身を先に取り出してください',true);
    },'warn','mineBody');
  }
}
function projection(key,face){
  const slots=squareSlots(key),el=$('parts'),surface=$('surfaceTool');
  el.replaceChildren();
  surface.innerHTML=face?panelArt(face.kind,face):'空き面';
  surface.className=(edit.tab===0?'active ':'')+(edit.armed?'placePoint':'');
  for(let tab=1;tab<=2;tab++){
    const group=tab===1?'edges':'points',labels=tab===1?edgeLabels:pointLabels;
    const locations=tab===1?[[50,0],[100,50],[50,100],[0,50]]:[[0,0],[100,0],[100,100],[0,100]];
    slots[group].forEach((k,i)=>{
      const part=details[group].get(k);
      const kind=tab===1?'edge '+(i%2?'v':'h'):'pin';
      const b=addButton(el,'',()=>selectPart(tab,i),kind,'slot-'+group+'-'+i);
      b.style.left=locations[i][0]+'%';b.style.top=locations[i][1]+'%';
      b.classList.toggle('active',edit.tab===tab&&edit.index===i);
      b.classList.toggle('occupied',!!part);
      b.classList.toggle('joint',part?.parents.size>1);
      if(part)b.style.setProperty('--part',frameColors[part.type]);
      b.title=labels[i]+(tab===2?'の点':'')+'　'+(part?kindLabels[part.type]:'空き');
      b.setAttribute('aria-label',b.title);
    });
  }
}
function refreshEditor(){
  const key=editingKey(),face=details.panels.get(key),cell=edit.cell;
  $('whichCell').textContent=(solidAt(cell)?materials[get(...cell)][0]:'空きマス')+'　('+coordLabel(cell)+')';
  $('direction').value=edit.side;
  $('orient').textContent=['右が南・上が上方','右が東・上が南','右が東・上が上方'][edit.side>>1]+'　両側共通';
  $('choices').replaceChildren();
  Array.from($('editTabs').children).forEach((b,i)=>b.classList.toggle('current',edit.tab===i));
  projection(key,face);
  if(!edit.tab)panelTools(key,face);
  else if(edit.tab<3)lineTools(key,edit.tab===2);
  else blockTools();
  note(edit.armed?'図の中を押してスイッチの位置を決めます。':'方角ボタンでマスを移動。「裏へ」で同じ面を反対側のマスから編集できます。');
}
sideNames.forEach((name,i)=>{
  $('direction').add(new Option(name+'面',i));
  const cellStep=()=>shiftCell(edit.cell,i>>1,i%2?-1:1);
  const b=addButton($('steps'),name+'へ',()=>navigate(cellStep(),edit.side),'','step-'+i);
  b.title=name+'へ1マス移動';
});
tabNames.forEach((name,i)=>addButton($('editTabs'),name,()=>selectPart(i),'','tab-'+i));
$('direction').onchange=e=>navigate(edit.cell,+e.target.value);
$('otherSide').onclick=()=>navigate(shiftCell(edit.cell,edit.side>>1,edit.side%2?-1:1),edit.side^1);
$('surfaceTool').onclick=e=>{
  // Touch browsers sometimes resolve a tap on a narrow border to the large
  // center button. Use its original coordinates to recover the nearest slot.
  if(!edit.armed){
    const r=e.currentTarget.getBoundingClientRect();
    if(e.detail){
      const x=e.clientX-r.left,y=e.clientY-r.top;
      const l=x<=17,t=y<=17,b=y>=r.height-17,h=x>=r.width-17;
      if((l||h)&&(t||b))return selectPart(2,t?(l?0:1):(l?3:2));
      if(t||h||b||l)return selectPart(1,t?0:h?1:b?2:3);
    }
    selectPart(0);return;
  }
  const f=details.panels.get(editingKey());
  const rect=e.currentTarget.getBoundingClientRect();
  f.button=[clamp((e.clientX-rect.left)/rect.width,.12,.88),clamp(1-(e.clientY-rect.top)/rect.height,.12,.88)];
  details.rev++;finishAction('','スイッチを取り付けました');
};
$('editHud').onclick=$('editPause').onclick=()=>openEditor();
$('finishEdit').onclick=closeEditor;
$('useSwitch').onclick=activateTarget;
