'use strict';
const hobbyLabels={[TEA_TRAY]:'喫茶',[PLAY_BOARD]:'遊ぶ',[DRESS_MIRROR]:'試着',[ART_FRAME]:'描く'};
function openHobby(d){
  if(!d||!hobbyLabels[d.id])return;
  showPage('hobby');
  $('heading').textContent=materials[d.id][0];
  const root=$('hobby');
  root.replaceChildren();
  if(d.id===ART_FRAME)paintingPanel(root,d);
  if(d.id===DRESS_MIRROR)mirrorPanel(root);
  if(d.id===PLAY_BOARD)boardPanel(root);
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

function boardPanel(root){
  root.innerHTML='<div class="hobbyRow"><button id="starTab">星灯り</button><button id="stoneTab">石取り</button></div><div id="boardBody"></div>';
  const body=$('boardBody');
  function switchGame(stones){
    games.stones=stones;
    $('starTab').setAttribute('aria-pressed',!stones);
    $('stoneTab').setAttribute('aria-pressed',stones);
    if(stones)stonesPanel(body);else starsPanel(body);
  }
  $('starTab').onclick=()=>switchGame(false);
  $('stoneTab').onclick=()=>switchGame(true);
  switchGame(games.stones);
}
function starsPanel(body){
  body.innerHTML='<label>問題<select id="levelPick"></select><span id="moveCount"></span></label>'+
    '<p>押したマスと上下左右を反転。すべての星を灯そう。</p><div id="starField"></div>'+
    '<div class="hobbyRow"><button id="starUndo">戻す</button><button id="starHint">ヒント</button><button id="starRetry">最初から</button></div>'+
    '<p role="status" id="starStatus"></p><button class="primary" id="nextLevel" hidden>次の問題へ</button>';
  const cells=starMoves.map((_,i)=>{
    const btn=document.createElement('button');
    btn.onclick=()=>{if(pressStar(i)){sfx(unlit()?'tap':'craft');drawStars();}};
    $('starField').append(btn);return btn;
  });
  function drawStars(hint=-1){
    const mask=unlit(),n=games.moves.length;
    $('levelPick').replaceChildren(...games.best.map((best,i)=>new Option('第'+(i+1)+'問'+(best?'　記録 '+best+'手':''),i)));
    $('levelPick').value=games.level;
    $('moveCount').textContent=n+' 手';
    cells.forEach((btn,i)=>{
      const dim=!!(mask&(1<<i));
      btn.textContent=dim?'·':'★';
      btn.className=dim?'':'litStar';
      btn.classList.toggle('hintStar',hint===i);
      btn.disabled=!mask||n>=128;
      btn.setAttribute('aria-label',((i>>2)+1)+'行'+((i%4)+1)+'列 '+(dim?'消灯':'点灯'));
    });
    $('starUndo').disabled=$('starRetry').disabled=!n;
    $('starHint').disabled=!mask||n>=128;
    $('nextLevel').hidden=!!mask||games.level===starLevels.length-1;
    $('starStatus').textContent=(!mask?'全点灯！ '+n+'手で達成。':n>=128?'戻すか最初から遊んでください。':hint>=0?'水色の枠を押そう。':'')+
      ' 達成 '+games.best.filter(Boolean).length+' / '+starLevels.length;
  }
  function pick(i){games.level=i;games.moves=[];drawStars();}
  $('levelPick').onchange=()=>pick(+$('levelPick').value);
  $('nextLevel').onclick=()=>pick(games.level+1);
  $('starRetry').onclick=()=>pick(games.level);
  $('starUndo').onclick=()=>{games.moves.pop();drawStars();};
  $('starHint').onclick=()=>drawStars(starHint(unlit()));
  drawStars();
}
function stonesPanel(body){
  body.innerHTML='<p>交互に1〜3個取ります。最後の石を取ると勝ちです。</p>'+
    '<div class="hobbyLine"><b id="stoneCount"></b><span id="stoneMode"></span></div>'+
    '<div id="stoneField"></div><p id="stoneStatus" role="status"></p><div id="stoneBtns" class="hobbyRow"></div>'+
    '<div class="hobbyRow"><button id="stoneRetry">もう一局</button><button id="stoneChange"></button></div>';
  const btns=[1,2,3].map(n=>{
    const btn=document.createElement('button');btn.textContent=n+'個取る';
    btn.onclick=()=>{if(playStones(n)){sfx(stonesLeft()?'tap':'craft');drawStones();}};
    $('stoneBtns').append(btn);return btn;
  });
  function drawStones(){
    const left=stonesLeft(),n=games.takes.length,who=games.duo?['先手','後手']:['あなた','相手'];
    $('stoneMode').textContent=games.duo?'2人対戦':'対コンピューター';
    $('stoneChange').textContent=games.duo?'1人で始める':'2人で始める';
    $('stoneCount').textContent='残り '+left+' 個';
    $('stoneField').innerHTML='<i></i>'.repeat(left);
    btns.forEach((btn,i)=>btn.disabled=i>=left);
    const last=n?who[(n-1)%2]+'が'+games.takes.at(-1)+'個取りました。':'';
    $('stoneStatus').textContent=last+(left?who[n%2]+'の番です。':who[(n-1)%2]+'の勝ち！');
  }
  $('stoneRetry').onclick=()=>{games.takes=[];drawStones();};
  $('stoneChange').onclick=()=>{games.duo=!games.duo;games.takes=[];drawStones();};
  drawStones();
}

function mirrorPanel(root){
  const book=favorites[+free],sets=Object.entries(fashionSets);
  root.innerHTML='<div class="hobbyRow" id="fashionSets"></div>'+
    '<div class="dressing"><canvas width="300" height="396" id="mirrorAvatar" aria-label="試着姿"></canvas><div id="dressSlots"></div></div>'+
    '<div class="hobbyRow"><button id="dressReset">着用中</button><button class="primary" id="wearLook">着替える</button></div>'+
    '<div class="hobbyRow"><select id="favoritePick" aria-label="登録先"></select><button id="dressSave">登録</button><button id="dressRead">試着</button></div>'+
    '<p role="status" id="dressNote"></p>';
  const selectors=fashionSlots.map(slot=>{
    const label=document.createElement('label'),sel=document.createElement('select');
    label.textContent=wearSlots[slot];sel.id='try-'+slot;sel.add(new Option('なし',0));
    for(const id of itemIds)if(equipment[id]?.slot===slot){
      sel.add(new Option(materials[id][0]+lifeText(id),id));
    }
    label.append(sel);$('dressSlots').append(label);sel.onchange=()=>refresh();
    return sel;
  });
  const ids=()=>selectors.map(sel=>+sel.value),pick=()=>+$('favoritePick').value;
  function refresh(message){
    const selected=ids(),missing=missingLook(selected),index=pick();
    portrait($('mirrorAvatar'),slot=>selected[fashionSlots.indexOf(slot)]||0);
    $('favoritePick').replaceChildren(...book.map((look,i)=>new Option('登録 '+(i+1)+(look?'':'　空き'),i)));
    $('favoritePick').value=index;
    $('dressRead').disabled=!book[index];
    $('dressSave').textContent=book[index]?'上書き':'登録';
    $('wearLook').disabled=!!missing.length;
    $('dressNote').textContent=(message||'')+(missing.length?'未所持　'+missing.map(id=>materials[id][0]).join('、'):
      message?'':'試着中。鎧と楯は外さず、服と履物だけ着替えます。');
  }
  function tryOn(look){
    selectors.forEach((sel,i)=>sel.value=look[i]);refresh();
  }
  for(const [name,look] of sets){
    const btn=document.createElement('button');btn.textContent=name;btn.onclick=()=>tryOn(look);
    $('fashionSets').append(btn);
  }
  $('dressSave').onclick=()=>{book[pick()]=ids();storeGame();refresh('登録 '+(pick()+1)+' に試着中の組み合わせを記録しました。');};
  $('dressRead').onclick=()=>tryOn(book[pick()]);
  $('favoritePick').onchange=()=>refresh();
  $('wearLook').onclick=()=>{
    if(!wearLook(ids()))return refresh();
    storeGame();updateHud();sfx('craft');refresh('着替えました。V で三人称に切り替えられます。');
  };
  $('dressReset').onclick=()=>tryOn(fashionSlots.map(wearing));
  $('dressReset').click();
}
