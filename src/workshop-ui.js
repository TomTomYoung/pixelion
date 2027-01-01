'use strict';
// A desk is a view inside the existing civilization page (the game pauses).
// A running controller snapshots its own motor/head and settings.
function firstWorkshopItem(w){
  const m=w.schools[0].made;
  return [m[0],m[1]].find(id=>!inventory[id])||m[6];
}
function openWorkshop(id,field=false){
  const root=$('civil'),w=realmHere(),p=realmProgress,a=p.workshops;
  if(free||!w)return renderCivil();
  const s=w.schools[0],m=s.made,magic=w.magic,station=m[6];
  const label=i=>materials[i][0],name=i=>label(i).replace(/^(星詠の|精工)/,'');
  const icon=i=>'<img src="'+cubeIcon(i)+'" alt="">';
  const first=!p.learned.has(station),line=magic?null:a.circuit;
  const options=[...localProcesses.keys()].map(n=>m[n]);
  const readyParts=()=>options.filter(i=>canAutomate(civilItem(i))&&p.learned.has(i));
  let product=options.includes(id)?id:firstWorkshopItem(w),source=null,side=0,spell='ridge';
  let program={id:readyParts().includes(id)?id:readyParts()[0],west:false,east:false,goal:6,reserve:0,floor:0,...line};
  const scroll=document.querySelector('.scroll');
  scroll.scrollTop=0;
  function save(note=''){
    updateHud();
    return storeGame()?note:'このブラウザに保存できませんでした';
  }
  function leave(note){
    const message=save(note);start();tip(message,7000);
  }
  function catalog(target=product){
    civilSelect(target);scroll.scrollTop=0;
  }
  function draw(note=''){
    const key=workshopKey(w.body),d=civilItem(product),spec=localProcess(d),batch=workshopYield(d);
    const cost=orderProblem(product),problem=cost||workshopCheck(d,source);
    const energy=w.energy+' '+Math.floor(p.power[w.body])+' / 100';
    const handlers=[];
    function btn(text,click,opt={}){
      return '<button data-ws="'+(handlers.push(click)-1)+'" class="'+(opt.css||'')+'"'+
        (opt.off?' disabled':'')+(opt.on==null?'':' aria-pressed="'+opt.on+'"')+'>'+text+'</button>';
    }
    function choose(text,items,current,set,disabled=false){
      return '<label>'+text+'<select aria-label="'+text+'" data-ws="'+(handlers.push(e=>set(+e.target.value))-1)+'"'+
        (disabled?' disabled':'')+'>'+items.map(([v,t])=>'<option value="'+v+'"'+(v===current?' selected':'')+'>'+t+'</option>').join('')+'</select></label>';
    }
    function switchTo(i){
      product=i;source=null;draw();
    }
    function row(controls,css=''){return '<div class="wsRow '+css+'">'+controls.join('')+'</div>';}
    function listItem(i){
      return btn(icon(i)+name(i)+'<small>×'+inventory[i]+'</small>',()=>switchTo(i),{on:i===product});
    }
    function needs(){
      const items=d.cost.map(([i,n])=>btn(icon(i)+label(i)+'　'+inventory[i]+' / '+n,()=>{
        if(options.includes(i))return switchTo(i);
        if(civilItem(i).raw&&inventory[i]<n){
          p.focus=i;leave(label(i)+'の産地を左上に表示します');return;
        }
        catalog(i);
      },{css:inventory[i]<n?'wsMissing':''}));
      return row(items,'wsNeeds');
    }
    function pact(){
      return '<b>契約する精霊</b><small>　'+(a.pact===null?'最初は無料':'変更は魔力4')+'</small>'+
        row(['基礎6品 ＋1個','魔力 −1／夜 −2','地形・栽培 半額'].map((t,i)=>
          btn(runeNames[i]+'の精霊<small>'+t+'</small>',()=>{
            const err=bindSpirit(i);
            draw(err||save(runeNames[i]+'の精霊と契約しました'));
          },{on:i===a.pact,css:'wsStack'})));
    }
    function circle(){
      const to=spec[0],q=a.runes,pts=[[150,43],[239,170],[61,170]];
      const path=source===null?'':'<path class="wsFlow" d="M'+pts[source].join(' ')+' L'+pts[to].join(' ')+'"/>';
      const art='<svg viewBox="0 0 300 216" aria-hidden="true"><g fill="none" stroke="#786ba9">'+
        '<circle cx="150" cy="121" r="93"/><circle cx="150" cy="121" r="84" stroke-dasharray="4 7"/>'+
        '<path d="M150 43 239 170H61Z M150 204 78 79H222Z"/>'+path+'</g></svg>';
      const runes=pts.map((pt,i)=>btn(runeNames[i]+' '+q[i]+'<small>'+(i===to?'受ける':!q[i]?'空':i===source?'送り元':'送る')+'</small>',
        ()=>{source=i;draw();},{on:i===source,off:i===to||!q[i],css:'wsRune rune'+i+(i===to?' wsDest':'')})).join('');
      return '<div class="wsCircle">'+art+runes+'<div class="wsSeal">'+icon(product)+'</div></div>'+
        '<p>光る<b>'+runeNames[to]+'の印</b>へ、別の印を押して1点流します。'+
        (q[to]===3?'今回は4点で共鳴し、魔力が3戻ります。':'4点集まると他の印へ1点ずつ戻り、魔力＋3。')+'</p>';
    }
    function machine(item,locked=false){
      const tool=localProcess(civilItem(item))[1],motor=locked||a.motor,head=locked?tool:a.head;
      const signal=head===tool&&(!field||motor);
      return '<div class="wsMachine '+(signal?'ready':'')+'">'+
        '<div class="wsBus"><span>'+(motor?'電源':'手回し')+'</span><i></i><span>'+(field?'センサー':'直結')+'</span><i></i><span>'+(head===null?'未装着':headNames[head])+'</span></div>'+
        '<div class="wsShaft"><svg viewBox="0 0 240 76" aria-hidden="true"><path fill="none" stroke="#5c879c" stroke-width="4" d="M0 39H240M0 65H240"/>'+
        [70,170].map(x=>'<g transform="translate('+x+' 38)"><circle fill="#0b2431" r="28" stroke="#8baabd" stroke-width="8" stroke-dasharray="10 5"/><circle r="16" fill="#3d6179"/><circle r="8" fill="#102738"/></g>').join('')+
        '</svg>'+icon(item)+'</div></div><b>駆動方式</b>'+
        row(['手回し','モーター'].map((t,i)=>btn(t,()=>{a.motor=!!i;draw(save());},{on:motor===!!i,off:locked||field&&!i})))+
        '<div><b>加工機を取り付ける</b><small>　必要な機械は'+headNames[tool]+'</small></div>'+
        row(headNames.map((t,i)=>btn(t,()=>{a.head=i;draw(save());},{on:head===i,off:locked})))+
        '<p>'+(field?'自動運転にはモーターを使います。':'モーターは電力を2多く使い、複数できる品を1個増やします。')+'</p>';
    }
    function make(){
      const previous=product,error=realmCraft(previous,source);
      if(error)return draw(error);
      sfx('craft');source=null;
      if(previous===station){
        leave(label(station)+'を手に持ちました。平地に'+(touch?'「置く」':'右クリックで設置')+' → '+(touch?'「文明」':'R')+' で'+(magic?'土地の魔法':'自動運転'));
        return;
      }
      const text=label(previous)+' ×'+batch.output+' を作成しました';
      if(first&&[m[0],m[1]].includes(previous))product=firstWorkshopItem(w);
      draw(save(text));
    }
    function craftPanel(){
      const target=magic?runeNames[spec[0]]+'の印':headNames[spec[1]];
      const intro=first?s.zone+'　'+label(station)+'を作って平地に置く':'製作する品を選んでください';
      const shortcuts=row([m[0],m[1],station].map(listItem),'wsShort');
      const picker=choose('製作品',options.map(i=>[i,label(i)+'　所持 '+inventory[i]]),product,switchTo);
      const out='<div class="wsProduct">'+icon(product)+'<div><strong>'+label(product)+' ×'+batch.output+'</strong><small>'+target+'　'+(batch.power?w.energy+' −'+batch.power:w.energy+'不要')+(d.station?'　'+label(station)+'の近くで':'')+'</small></div></div>';
      const info=problem|| (magic?runeNames[source]+' → '+runeNames[spec[0]]+'　魔力を1点移す':'駆動部と加工機が接続されました');
      const action=btn((magic?'詠唱して':'加工して')+name(product)+'を作る',make,{off:!!problem,css:'primary wsMain'});
      return '<div class="wsIntro">'+intro+'</div>'+shortcuts+'<div class="wsCols wsCraft"><div class="wsPane">'+
        (magic?circle():machine(product))+action+'</div><div class="wsPane">'+picker+out+needs()+
        (cost&&d.cost.some(([i,n])=>inventory[i]<n)?'<small>不足している材料を押すと入手先へ進めます。</small>':'')+
        (batch.power>p.power[w.body]?btn(label(m[18])+'で補給',()=>catalog(m[18])):'')+
        (magic?'<div>'+pact()+'</div>':'<p>手回しは追加電力が不要です。組立台を置いたら、センサーをつないで補充を自動化できます。</p>')+
        '<div class="wsStatus">'+info+'</div></div></div>';
    }
    function landPanel(){
      const plant=spell==='plant',r=s.raw,seed=r[plant?2:0],dirs=['北','東','南','西'];
      const price=a.pact===2?3:6,error=landscapeSpell(spell,side);
      const origin=key===null?'近くに祭壇がありません':'祭壇　X '+cellAt(key)[0]+'　Z '+cellAt(key)[2];
      return '<div class="wsCols"><div class="wsPane"><b>'+origin+'</b>'+
        row(['星砂の丘','燐草の栽培'].map((t,i)=>btn(t,()=>{spell=i?'plant':'ridge';draw();},{on:plant===!!i})))+
        '<div class="wsCompass">'+icon(station)+dirs.map((t,i)=>btn(t,()=>{side=i;draw();},{on:side===i,css:'dir'+i})).join('')+'</div>'+
        '<p>祭壇から見た方角を選びます。'+(plant?'隣の空き地に燐草が芽吹き、昼6秒・夜3秒で上に銀葉が育ちます。':'隣から2マスの床に星砂を2個盛り、奥に月晶を1個載せます。')+'</p>'+
        '</div><div class="wsPane"><div>'+pact()+'</div>'+
        (a.bud?'<p>燐草の生長 '+Math.floor(a.bud.progress*100)+'%　上を空けてゲームに戻ると育ちます。</p>':'')+
        row([btn(icon(seed)+label(seed)+'　'+inventory[seed]+' / 1',()=>catalog(seed))])+
        '<div class="wsStatus">'+(error||dirs[side]+'側に詠唱できます')+'</div>'+
        btn((plant?'燐草を育てる':'丘を作る')+'　魔力 −'+price,()=>{
          const err=landscapeSpell(spell,side,true);if(err)return draw(err);
          sfx('craft');leave('祭壇の'+dirs[side]+'側に'+(plant?'燐草が芽吹きました。上を空けて待ちます':'星砂の丘と月晶が現れました'));
        },{off:!!error,css:'primary wsMain'})+'</div></div>';
    }
    function controlPanel(){
      const ready=readyParts();
      if(!program.id)program.id=ready[0];
      if(!ready.length)return '<p>先に精工粉末などの部品を1種類作ってください。</p>'+btn('粉末を作る',()=>{field=false;switchTo(m[0]);});
      const c=program,d=civilItem(c.id),locked=!!line,b=workshopYield(d,true);
      const pick=(title,k,values)=>choose(title,values,c[k],v=>{c[k]=v;draw();},locked);
      const limits=['goal','reserve','floor'].map((k,i)=>pick(['目標在庫','各原料を残す','電力を残す'][i],k,circuitLevels[k].map(n=>[n,n+(i===2?'':'個')]))).join('');
      const route=(k,t)=>btn(t+'　'+(c[k]?(k==='west'?'西の箱':'東の箱'):'手持ち'),()=>{c[k]=!c[k];draw();},{on:c[k],off:locked});
      const err=p.job?'従来の自動加工を先に停止してください':!onWorkshopGround(7)?'鋼鉄の段丘で運転できます':
        key===null?'精工組立台を6マス以内に設置':!a.motor?'モーターを選んでください':workshopCheck(d);
      const scan=line?circuitState(line):key===null?{}:circuitState({...c,key});
      const state=(!line&&err)||scan.wait||'接続済み　2秒ごとに1回加工';
      const report=scan.count===undefined?'':d.cost.map(([i,n])=>label(i)+' '+(scan.from?.[i]||0)+' / '+n).join(' ・ ')+' → 在庫 '+scan.count;
      return '<div class="wsCols"><div class="wsPane">'+machine(c.id,locked)+
        '<p>原料箱は組立台の西隣、製品箱は東隣に収納箱を置きます。間に精工搬送床を各4枚まで挟めます。</p></div>'+
        '<div class="wsPane">'+pick('加工する部品','id',ready.map(i=>[i,label(i)]))+
        row([route('west','原料'),route('east','製品')])+'<div class="wsLimits">'+limits+'</div>'+
        '<p>製品が'+c.goal+'個未満なら、各原料を'+c.reserve+'個、電力を'+c.floor+'残せる時だけ '+name(c.id)+' ×'+b.output+' を搬送。1回で電力 −'+b.power+'。目標を超えた分も保管します。</p>'+
        '<p>'+report+'</p><div class="wsStatus">'+(line?(scan.wait?'待機中　':'運転中　'):'')+state+'</div>'+
        btn(line?'自動運転を停止する':'自動運転を開始して戻る',()=>{
          if(line){a.circuit=null;const message=save('自動運転を停止しました');openWorkshop(c.id,true);root.querySelector('[role=status]').textContent=message;return;}
          const error=startCircuit(c);if(error)return draw(error);
          leave(label(c.id)+'　'+state+'。組立台の6マス以内で運転。'+(touch?'「文明」':'I')+' から停止');
        },{off:!line&&!!err,css:'primary wsMain'})+'</div></div>';
    }
    root.dataset.star=w.body;
    $('heading').textContent=magic?'ルミナ ・ 星詠':'ギアス ・ 精工';
    root.innerHTML='<div class="ws">'+row([
      btn(magic?'魔法陣':'機械の組み立て',()=>{field=false;draw();},{on:!field}),
      btn(magic?'土地の魔法':'自動運転'+(a.circuit?' ●':''),()=>{field=true;draw();},{on:field}),
      btn('全品目・開発計画',()=>catalog()),'<b>'+energy+'</b>'],'wsNav')+
      (field?(magic?landPanel():controlPanel()):craftPanel())+
      row(['<span role="status">'+note+'</span>',btn('ゲームに戻る',start)],'wsFoot')+'</div>';
    for(const el of root.querySelectorAll('[data-ws]'))el[el.tagName==='SELECT'?'onchange':'onclick']=handlers[el.dataset.ws];
  }
  draw();
}

// The placed blocks remain the authority for collision, harvest and removal.
function drawWorkshop(g,t,w){
  if(free)return;
  const a=realmProgress.workshops;
  if(w.magic){
    if(a.bud){
      const [x,y,z]=cellAt(a.bud.key);
      if(Math.hypot(x-player.x,y-player.y,z-player.z)<24&&get(x,y+1,z)===AIR){
        const growth=.13+.55*a.bud.progress;
        g.cuboid(x+.5,y+1+growth/2,z+.5,.06,growth,.06,'#61ba87');
        for(const k of [-1,1])g.cuboid(x+.5+k*.12,y+1+growth,z+.5,.28,.1,.16,'#b4fbc1',k*.55,1);
      }
    }
    if(a.pact===null)return;
    const key=workshopKey(6);if(key===null)return;
    const [x,y,z]=cellAt(key);if(get(x,y+1,z)!==AIR)return;
    const colors=['#ffe387','#a3ceff','#80f6ba'],h=y+1.44+.06*Math.sin(t*2.3);
    for(let i=0;i<3;i++)for(let k=0;k<a.runes[i];k++){
      const angle=i*TAU/3+k*.28+t*.7;
      g.cuboid(x+.5+.39*Math.sin(angle),y+1.1,z+.5+.39*Math.cos(angle),.065,.065,.065,colors[i],t,1);
    }
    g.cuboid(x+.5,h,z+.5,.19,.19,.15,colors[a.pact],Math.PI/4,1);
    for(const k of [-1,1])g.cuboid(x+.5+.18*k,h+.05,z+.5,.15,.055,.055,'#fffce1',k*(.5+.35*Math.sin(t*9)),1);
  }else if(a.circuit&&realmFixtures.has(a.circuit.key)){
    const c=a.circuit,[x,y,z]=cellAt(c.key);
    if(Math.hypot(x-player.x,y-player.y,z-player.z)>12||get(x,y,z)!==w.schools[0].made[6])return;
    const wait=circuitState(c).wait;
    if(get(x,y+1,z)===AIR)g.cuboid(x+.5,y+1.04,z+.5,.67,.065,.12,wait?'#ffc46b':'#68ffcc',0,1);
    if(wait)return;
    for(const sign of [-1,1]){
      if(sign<0?!c.west:!c.east)continue;
      const end=cellAt(busChest(c.key,sign))[0],u=sign<0?mix(end,x,c.progress):mix(x,end,c.progress);
      if(get(Math.floor(u+.5),y+1,z)===AIR)g.cuboid(u+.5,y+1.15,z+.5,.23,.2,.22,sign<0?'#d6dbe9':'#ffbe67',0,1);
    }
  }
}
