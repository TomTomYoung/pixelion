'use strict';
function startNewRealm(body){
  if(mode!=='title')return;
  const used=new Set(savedWorlds().map(w=>w.seed));
  if(currentWorld)used.add(currentWorld.seed);
  let {seed}=randomWorld();while(used.has(seed))seed=(seed+1)>>>0;
  chooseWorld({version:15,seed,span:64,density:75},false,body);
}
$('magicStart').onclick=()=>startNewRealm(6);
$('techStart').onclick=()=>startNewRealm(7);
$('civilHud').onclick=$('civilPause').onclick=()=>openCivil();
const realmSelection={body:0,school:0,id:null,history:[],world:''};
function civilTarget(d){
  const b=planet.bodies[d.body];
  const hub=b.hubs[d.school>=0?d.school:realmHere()?.body===d.body?localSchool():0];
  const [a,c]=d.school<0?[11,d.slot===0?11:d.magic?10:12]:planet.realms.offsetFor(d.slot);
  const x=hub.x+a,z=hub.z+c;
  const dx=x-Math.floor(player.x),dz=z-Math.floor(player.z);
  const dir=(dx?(dx>0?'東':'西')+Math.abs(dx):'')+(dz?' '+(dz>0?'南':'北')+Math.abs(dz):'');
  return {x,z,hub,dir:dir.trim()||'足元'};
}
function civilHud(){
  const button=$('civilHud'),w=realmHere();
  button.hidden=!planet?.realms||!!vessel?.flying||!!sailing||(!w&&planet.zone(player.x)!==0);
  if(button.hidden)return;
  if(!w){
    if(button.dataset.stamp!=='home'){
      button.dataset.stamp='home';button.dataset.star='0';button.textContent='三文明工房'+(touch?'':'　I');
    }
    return;
  }
  const target=civilItem(realmProgress.focus),energy=Math.floor(realmProgress.power[w.body]);
  const label='文明'+(touch?'':' I')+'　'+(w.magic?'ルミナ':'ギアス')+'　'+(free?'∞':w.energy+' '+energy);
  const guide=target?.body===w.body?target.name+'　'+civilTarget(target).dir:'';
  const job=!free&&!w.magic&&realmProgress.job;
  const a=realmProgress.workshops;
  const live=free?'':w.magic?(a.bud?'燐草 '+Math.floor(a.bud.progress*100)+'%':''):
    a.circuit?(circuitState(a.circuit).wait||'自動運転中'):'';
  const stamp=label+guide+live+(job?job.left:'');
  if(button.dataset.stamp===stamp)return;
  button.dataset.stamp=stamp;button.dataset.star=w.body;
  button.textContent=label+(job?'　加工残 '+job.left:'');
  if(live||guide){
    const small=document.createElement('small');small.textContent=[live,guide].filter(Boolean).join('　');button.append(small);
  }
}
function openCivil(id){
  if(!planet?.realms||vessel?.flying||sailing)return;
  const here=realmHere(),chosen=civilItem(id),a=realmSelection;
  if(magItem(id)||(!here&&!chosen))return openMagitech(id);
  const w=civilizations.worlds[chosen?.body]||here||civilizations.worlds[6];
  const region=localSchool();
  if(chosen||w.body!==a.body||a.world!==worldKey()||a.region!==region){
    a.world=worldKey();a.body=w.body;a.region=region;
    a.school=chosen?.school>=0?chosen.school:w===here?region:0;
    a.id=chosen?.id||w.schools[a.school].made[6];
  }
  a.history.length=0;
  showPage('civil');
  if(!free&&here===w&&region===0){
    const station=w.schools[0].made[6];
    if(id===station||(!id&&!w.magic&&realmProgress.workshops.circuit))return openWorkshop(station,true);
    if(!id&&!realmProgress.learned.has(station))return openWorkshop(firstWorkshopItem(w));
    if(!id&&workshopKey(w.body)!==null&&a.school===0)return openWorkshop(station,true);
  }
  renderCivil();
}
function civilSelect(id,remember=true){
  const a=realmSelection,d=civilItem(id);
  if(remember&&id!==a.id)a.history.push(a.id);
  if(d.school>=0)a.school=d.school;
  a.id=id;a.body=d.body;renderCivil();
}
function renderCivil(message=''){
  const a=realmSelection,w=civilizations.worlds[a.body],s=w.schools[a.school],root=$('civil');
  const d=civilItem(a.id),p=realmProgress,here=realmHere()===w;
  const learned=w.recipes.filter(t=>p.learned.has(t.id)).length;
  const groups=['基礎','建築',w.magic?'魔術':'制御','生活','設備',w.magic?'奥義':'超科学','天然素材'];
  const page=d.raw?6:Math.floor(d.slot/6);
  const icon=id=>'<img alt="" src="'+cubeIcon(id)+'">';
  const tag=id=>materials[id][0],onHand=id=>free?'∞':inventory[id];
  const power=Math.floor(p.power[w.body]);
  const reason=orderProblem(a.id),native=here&&!free&&localProcess(d),batch=workshopYield(d);
  const home=planet.bodies[a.body].hubs[a.school];
  const target=d.raw?civilTarget(d):null;
  const unlocked=!d.raw&&p.learned.has(d.id);
  const canUse=!d.raw&&[18,19,20,31].includes(d.slot);
  const returnGate=Number.isSafeInteger(p.returnGate)&&civilItem(blockAt(p.returnGate));
  root.dataset.star=w.body;
  $('heading').textContent='文明開発';
  root.innerHTML=magTabs(a.body)+
    '<div class="civilInfo"><b>'+(here?'滞在中':'遠隔閲覧')+'　'+w.energy+' '+(free?'∞':power+' / 100')+'</b><span>開発 '+learned+' / 612</span></div>'+
    '<div class="civilProgress"><i style="width:'+learned/6.12+'%"></i></div>'+
    '<div class="civilPick"><select id="civilSchool" aria-label="分野と産地">'+w.schools.map(t=>
      '<option value="'+t.index+'"'+(s===t?' selected':'')+'>'+t.name+' ・ '+t.zone+'　'+t.made.filter(k=>p.learned.has(k)).length+'/36</option>').join('')+'</select>'+
    '<button id="civilBack" '+(a.history.length?'':'disabled')+'>前の品</button></div>'+
    '<div id="civilPlan" hidden></div>'+
    '<div class="civilLayout"><div class="civilShelf"><div class="civilGroups">'+groups.map((t,i)=>'<button data-cat="'+i+'" aria-pressed="'+(page===i)+'">'+t+'</button>').join('')+'</div>'+
    '<div class="civilTiles'+(page===6?' smallTiles':'')+'">'+(page===6?s.raw.concat(w.common):s.made.slice(page*6,page*6+6)).map(id=>
      '<button data-pick="'+id+'" aria-pressed="'+(id===a.id)+'">'+icon(id)+'<span>'+tag(id)+'</span><small>'+(p.learned.has(id)?'習得済':'所持 '+onHand(id))+'</small></button>').join('')+'</div></div>'+
    '<div class="civilDetail"><div class="civilIdentity">'+icon(d.id)+'<div><strong>'+tag(d.id)+'</strong><small>'+(d.raw?'天然素材':('第'+d.depth+'段階　'+(unlocked?'開発済み':free?'試用':'未開発')))+' ・ 所持 '+onHand(d.id)+'</small></div></div>'+
    '<p>'+realmEffect(d)+'</p><div id="civilNeeds"></div>'+
    (d.raw?'<p>'+target.hub.name+'　X '+target.x+'　Z '+target.z+(here?'　'+target.dir:'')+'<br>露頭がなくなったら周囲や地下を探します。</p>':
    '<small>1回で '+batch.output+' 個　'+(batch.power?w.energy+' −'+batch.power:'動力不要')+'</small>')+
    '<div id="civilActions"></div><div id="civilNotice" role="status"></div></div></div>'+
    '<div class="civilGuide"><span>'+s.zone+'　X '+home.x+'　Z '+home.z+'</span><span>'+(w.magic?'魔力は自然回復。夜間は回復が速まります。':'電池を使うか、充電器の近くで電力を回復します。')+'</span></div>'+
    '<div id="civilFoot"><button id="civilClose">ゲームに戻る</button></div>';
  function navigate(id){civilSelect(id);document.querySelector('.scroll').scrollTop=0;}
  if(!free){
    const plan=civilForecast(s),panel=$('civilPlan');
    panel.hidden=false;
    const more=plan.materialsNeeded.length;
    panel.innerHTML='<details><summary>'+s.name+'の開発計画　'+(plan.next?'不足素材 '+more+'種 ・ '+w.energy+' '+plan.energy:'全36件開発済み')+'</summary>'+
      '<p>残りの開発に必要な分を手持ちから差し引いて表示。設備の設置、修理、移動や再使用の費用は含みません。</p>'+
      '<div class="planItems"></div><p class="planPower"></p></details>';
    for(const [id,q] of plan.materialsNeeded.concat(plan.external.map(id=>[id,0]))){
      const btn=document.createElement('button');
      btn.textContent=tag(id)+(q?' × '+q:' を先に開発');
      btn.onclick=()=>navigate(id);panel.querySelector('.planItems').append(btn);
    }
    panel.querySelector('.planPower').textContent=plan.next?
      (plan.extra?'回復を待たずに進める場合は追加で'+tag(s.made[18])+'を'+plan.extra+'個用意。':'今の動力と手持ち・開発予定の補給品で足ります。'):'';
    if(plan.next&&plan.next!==d.id){
      const btn=document.createElement('button');
      btn.id='civilNext';btn.textContent='次の工程';btn.title=tag(plan.next);
      btn.onclick=()=>navigate(plan.next);panel.append(btn);
    }
  }
  const needs=$('civilNeeds');
  function line(label,list){
    if(!list.length)return;
    const name=document.createElement('small');name.textContent=label;needs.append(name);
    for(const [id,info,ok] of list){
      const button=document.createElement('button');button.dataset.need=id;
      button.innerHTML=icon(id)+'<span>'+tag(id)+'</span><b>'+info+'</b>';
      button.classList.toggle('missing',!ok);button.onclick=()=>navigate(id);needs.append(button);
    }
  }
  if(!d.raw){
    line('必要素材　選択して入手方法を表示',d.cost.map(([k,n])=>[k,onHand(k)+' / '+n,free||inventory[k]>=n]));
    if(d.station){
      const near=here&&nearFixture(t=>t.id===d.station);
      line('作業設備',[ [d.station,near?'設置済':'6マス以内',near||free] ]);
    }
    line('前提となる開発',d.requires.map(id=>[id,p.learned.has(id)?'開発済':'未開発',p.learned.has(id)||free]));
  }else{
    line('この素材を使う開発',w.recipes.filter(t=>t.cost.some(([k])=>k===d.id)).slice(0,3).map(t=>[t.id,'開く',true]));
  }
  const notice=$('civilNotice');
  notice.textContent=message||(!here?'現地で開発できます。母星からは宇宙船で渡航してください。':d.raw?'':reason||'開発できます');
  function button(name,label,fn,disabled=false,primary=false,foot=false){
    const el=document.createElement('button');el.id=name;el.textContent=label;el.disabled=disabled;el.classList.toggle('primary',primary);
    el.onclick=fn;$(foot?'civilFoot':'civilActions').append(el);
  }
  function done(note,close=false){
    sfx('craft');updateHud();
    if(!storeGame())note='このブラウザに保存できませんでした';
    if(close){start();toast(note,2600);}else renderCivil(note);
  }
  if(here&&!free&&a.school===0){
    button('fieldDesk',w.magic?'土地の魔法':'自動運転',()=>openWorkshop(d.id,true),false,false,true);
  }
  if(d.raw){
    if(here)button('civilTrack','産地を案内',()=>{p.focus=d.id;done(tag(d.id)+'の露頭を案内します',true);},false,true);
  }else{
    if(native)button('civilMake',w.magic?'魔法陣で作る':'機械を組み立てる',()=>openWorkshop(d.id),false,true);
    else if(!free)button('civilMake','開発する',()=>{
      const problem=realmCraft(d.id);
      if(problem){renderCivil(problem);return;}
      done(d.name+' × '+d.output+' を作成'+(d.block?'　手に持ちました':''));
    },!!reason,true);
    if(canUse&&here)button('civilUse',d.slot===31?(w.magic?'詠唱する':'実行する'):'使う',()=>{
      const problem=consumeCivil(d.id);if(problem){renderCivil(problem);return;}
      done(d.name+'を使いました',true);
    },!free&&!inventory[d.id]);
  }
  function note(text){
    const el=document.createElement('small');el.textContent=text;$('civilNotice').append(el);
  }
  if(here&&!free&&!d.raw&&batch.power>p.power[w.body]){
    const supply=w.schools.find(t=>inventory[t.made[18]])||s;
    const fuel=supply.made[18];
    if(inventory[fuel])button('civilSupply',tag(fuel)+'を使う',()=>{
      const error=consumeCivil(fuel);
      if(error)return renderCivil(error);
      done(w.energy+'を40回復しました');
    });
    else button('civilSupply',tag(fuel)+'を作るには',()=>navigate(fuel));
  }
  if(here&&!free&&!d.raw&&d.slot===35&&unlocked&&s.index<16){
    note(tag(s.made[30])+'を'+s.zone+'に設置して R で'+w.schools[s.index+1].zone+'へ。');
    button('civilRoute',tag(s.made[30])+'を見る',()=>navigate(s.made[30]));
  }
  if(here&&!free&&d.raw&&d.magic&&d.school>=0){
    note(tag(s.made[6])+'の隣に同じ素材を昼2個、夜は最大3個生成。素材1個と魔力12を消費。');
    button('civilBloom','結晶を育てる',()=>{
      const error=bloomCrystal(d.id);if(error)return renderCivil(error);
      done('祭壇の脇に'+d.name+'が育ちました',true);
    },!inventory[d.id]||p.power[6]<12);
  }
  if(here&&!free&&!p.job&&!p.workshops.circuit&&canAutomate(d)&&unlocked){
    note(tag(s.made[6])+'の近くで2秒ごとに1回、最大5回。毎回、上記の材料と電力'+(d.power+1)+'で'+d.output+'個作ります。');
    button('civilAuto','自動加工 × 5',()=>{
      const error=startAssembly(d.id);if(error)return renderCivil(error);
      done(tag(d.id)+'の自動加工を開始しました',true);
    });
  }
  if(p.workshops.circuit&&!free){
    const c=p.workshops.circuit;
    note(tag(c.id)+'　'+(circuitState(c).wait||'自動運転中'));
    button('stopCircuit','自動運転を停止',()=>{p.workshops.circuit=null;done('自動運転を停止しました');},false,false,true);
  }
  if(p.job&&!free){
    const status=assemblyProblem(p.job.id);
    note(tag(p.job.id)+'　残り'+p.job.left+'回　'+(status?'一時停止　'+status:'加工予約中'));
    button('civilCancel','自動加工を中止',()=>{p.job=null;done('自動加工を中止しました');},false,false,true);
  }
  if(d.block&&(free||inventory[d.id]))button('civilEquip','手に持つ',()=>{equip(d.id);done(d.name+'　'+(touch?'置く':'右クリックで設置'),true);},false,free);
  if(p.focus)button('civilStop','案内を終了',()=>{p.focus=null;done('案内を終了しました');},false,false,true);
  if(returnGate&&returnGate.body!==realmHere()?.body)button('civilReturn','元の星へ',()=>{
    if(civilReturn())done('星間移動で帰還しました',true);else renderCivil('帰還地点を確認してください');
  },false,false,true);
  if(free)button('civilVisit','産地へ移動',()=>{
    if(realmLanding(w.body,s.index))done(s.zone+'に到着しました',true);
    else renderCivil('着陸地点が塞がっています');
  },false,false,true);
  $('civilClose').onclick=start;
  $('magTab').onclick=()=>openMagitech();
  $('civilBack').onclick=()=>civilSelect(a.history.pop(),false);
  $('civilSchool').onchange=e=>navigate(w.schools[+e.target.value].made[6]);
  for(const el of root.querySelectorAll('[data-body]'))el.onclick=()=>navigate(civilizations.worlds[+el.dataset.body].schools[0].made[6]);
  for(const el of root.querySelectorAll('[data-cat]'))el.onclick=()=>navigate(+el.dataset.cat===6?s.raw[0]:s.made[6*+el.dataset.cat]);
  for(const el of root.querySelectorAll('[data-pick]'))el.onclick=()=>civilSelect(+el.dataset.pick);
}
// These are visual effects of the central crystal/rotor. Mining its core
// stops the effect. Collision and block selection still use the voxel map.
function drawRealmLife(g,t,eye){
  drawMagitech(g,t,eye);
  const w=realmHere();if(!w)return;
  drawWorkshop(g,t,w);
  for(const b of planet.bodies[w.body].hubs){
    const x=b.x+.5,z=b.z+.5;
    if(Math.hypot(eye[0]-x,eye[2]-z)>62)continue;
    if(w.magic){
      if(get(b.x,b.h+9,b.z-17)!==w.common[1])continue;
      for(let i=0;i<46;i++){
        const a=i*2.4+t*(.25+(i%4)*.08),r=4+Math.sin(i+t)*1.6;
        const h=3+(i*3.5+t*1.9)%13;
        g.cuboid(x+r*Math.sin(a),b.h+h,z-13+r*.6*Math.cos(a),.13,.22,.13,i%2?'#fdf3be':'#aaffee',a,1);
      }
    }else{
      if(get(b.x,b.h+11,b.z-10)!==w.schools[b.school].raw[2])continue;
      for(let i=0;i<6;i++){
        const a=t*.58+i*Math.PI/3;
        g.cuboid(x+2.1*Math.cos(a),b.h+11.5+2.1*Math.sin(a),z-8.6,3.3,.52,.52,'#7c9fb3',a+.15);
        g.cuboid(x+3.7*Math.cos(a),b.h+11.5+3.7*Math.sin(a),z-8.6,.5,.6,.6,'#ffdb75',a+.15,1);
      }
      g.cuboid(x,b.h+11.5,z-8.5,1.5,1.5,.8,'#64e8f4',t*.58,1);
    }
  }
}
