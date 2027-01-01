'use strict';
function openDrive(d){
  showPage('works');
  if(isFreight(d.id))$('heading').textContent='物流・自動化';
  if(isControl(d.id))$('heading').textContent='電気・制御';
  const root=$('works');
  function label(text,tag='p'){
    const n=document.createElement(tag);n.textContent=text;root.append(n);return n;
  }
  function action(id,text,fn,disabled=false){
    const n=label(text,'button');n.id=id;n.disabled=disabled;
    n.onclick=()=>{const msg=fn();refresh(msg);storeGame();};return n;
  }
  function refresh(message=''){
    solveDrive();root.replaceChildren();
    label(materials[d.id][0]+'　'+(isWorkshop(d.id)||isGatherer(d.id)?freightStatus(d):driveLabel(d)),'h3');
    if(isFreight(d.id))freightPanel(d,label,action);
    if(isControl(d.id))signalControls(d,label,action);
    if(isMotion(d.id))motionControls(d,label,action);
    if(rotary(d.id)){
      label('軸の向き ・ 両端を同じ向きの部品や動力源に接続します。');
      for(const axis of axes)action('axis'+axis,axisNames[axis],()=>{d.axis=axis;},d.axis===axis);
    }
    if(gearTeeth(d.id)){
      const meshed=driveLinks(d).filter(([b,k])=>b!==d&&k<0).length;
      label(gearTeeth(d.id)+'歯 ・ かみ合い '+meshed+'個。同軸は等速、横は大小を交互に。');
    }
    screwControls(d,label,action);
    if(processing[d.id])machinePanel(d,label,action);
    if(d.id===WHEEL)action('handCrank',d.hand?'手回しを止める （残り'+Math.ceil(d.hand)+'秒）':'手で回す ・ 20秒',()=>{d.hand=d.hand?0:20;});
    const help=d.jam?(d.id===MAINSPRING?'動力が競合しています。クラッチで別の動力源を切り離してください。':'大歯車同士の干渉、動力の競合、360 rpm 超過を確認してください。'):itemHelp[d.id];
    if(message||!isGatherer(d.id)&&!isWorkshop(d.id)&&![LOGIC,TIMER].includes(d.id))label(message||help).setAttribute('role','status');
    const done=label('ゲームに戻る','button');done.className='primary';done.id='finishWorks';done.onclick=back;
  }
  refresh();
}
function motionControls(d,label,action){
  if(d.id===PULLEY){
    action('resizePulley',d.large?'小径に変更':'大径に変更',()=>{d.large=!d.large;});
    label('小から大は半速、大から小は倍速。同じ径なら等速です。');
  }
  if(d.id===DRIVE_BELT)label(d.span?'ベルトを1本外すと伝動が止まります。':'両端の滑車の軸をそろえ、交差や途中の面を取り除いてください。');
  if(d.id===CLUTCH)action('switchClutch',d.disengaged?'動力をつなぐ':'動力を切る',()=>{d.disengaged=!d.disengaged;});
  if(d.id===MAINSPRING){
    action('unwind',d.release?'放出を止める':'蓄えた動力を使う',()=>{d.release=!d.release;},!d.charge);
    label('車輪などで自動巻き。放出は残り約'+Math.ceil((d.charge||0)*2)+'秒。別の動力源を切ってから放出します。');
  }
  if(d.id===PISTON||d.id===CRANK)label('例　X軸のクランクの上にピストン、その上に木板。さらに上を1マス空けます。');
}
function machinePanel(d,label,action){
  const p=millRecipe(d),b=bins(d),raw=materials[p.raw][0],out=materials[p.out][0];
  if(d.id===SAWMILL){
    label('原木の樹種　材料・完成品を空にすると変更できます');
    const select=freightChoice(label,'原木の樹種',[LOG,...treeIds],p.raw);
    select.disabled=machineBusy(d.key);
    select.onchange=()=>{
      if(!machineBusy(d.key)&&isTrunk(+select.value)){d.sawLog=+select.value;storeGame();}
      openDrive(d);
    };
  }
  if(d.id===POWER_HAMMER)action('hammerMode',d.billet?'鉄板に切替':'鋼に切替',()=>{
    switchHammer(d);return '材料と回転数を確認してから始めてください。';
  },machineBusy(d.key));
  const have=inventory[p.raw],full=b.stock>=32*p.need;
  if(d.id===SETTLER&&planet?.realms)label('側面と底のうち2面以上が池の水に接すると、動力なしで1個3秒。');
  if(d.id===SETTLER)label('土2 → 粘土1　｜　'+(settlingRate(d)?'1個あたり '+(p.turns/settlingRate(d)).toFixed(1)+'秒':'側面か下に水が必要です')+'。画面を閉じると進みます。');
  else label(raw+' '+p.need+' → '+out+' '+p.give+'　｜　'+p.min+'〜'+p.max+' rpm ・ '+p.turns+'回転ごと');
  label('手元 '+have+'　投入済 '+b.stock+'　完成 '+b.ready+'　進行 '+Math.floor(b.work*100/p.turns)+'%');
  action('loadOne',raw+'を'+p.need+'個入れる',()=>feedMachine(d)+'個入れました',full||have<p.need);
  action('loadAll','まとめて入れる',()=>feedMachine(d,true)+'個入れました',full||have<p.need*2);
  action('collectGoods',out+'を受け取る',()=>unloadMachine(d)+'個受け取りました',!b.ready);
  action('unloadGoods','材料を戻す',()=>unloadMachine(d,true)+'個戻しました。加工の進み具合はリセットされます',!b.stock);
  const path=d.axis===1?'西 → 東':'上 → 下';
  action('boxAuto','収納箱連携 ・ '+(b.auto?'オン':'オフ')+' （'+path+'）',()=>{
    b.auto=!b.auto;return b.auto?'隣接する収納箱から材料を取り出し、反対側の箱に完成品を送ります。':'機械の中で加工します。';
  });
}

// A jack can be placed as a machine or used in hand to move a build.
let hullSelection=null;
function holdingJack(){return belt[chosen]===JACK&&(free||inventory[JACK]>0);}
function hullCommand(){return hullSelection?.b?'一体移動':hullSelection?'終点':'始点';}
function hullCorner(h){
  if(!h)return null;
  if(!h.panel)return [h.x,h.y,h.z];
  const f=details.panels.get(h.panel);
  if(f?.parent.startsWith('B:'))return gridParts(f.parent).slice(1);
  const [axis,...p]=gridParts(h.panel);
  return [p,shiftCell(p,axis,-1)].find(v=>solid(get(...v)))||null;
}
function hullPrompt(h){
  const p=hullCorner(h),s=hullSelection;
  const tip=s?.b?hullSize(s.a,s.b).join(' × '):s&&p?hullSize(s.a,p).join(' × '):s?'空で取消':'ねじジャッキ';
  return tip+'　'+(touch?'':'R ')+hullCommand();
}
function selectHull(){
  if(mode!=='playing'||!holdingJack())return;
  if(!hullSelection?.b){
    const p=hullCorner(aim());
    if(!p){hullSelection=null;return toast('選択を解除しました');}
    if(!changes.has(index(...p))||!solid(get(...p)))return toast('自分で置いたブロックを選んでください');
    if(!hullSelection){hullSelection={a:p};return toast('対角のブロックを選択 ・ 空を狙って取消');}
    const plan=inspectHull(hullSelection.a,p);
    if(plan.error)return toast(plan.error);
    hullSelection.b=p;
  }
  const s=hullSelection,root=$('works');
  showPage('works');$('heading').textContent='構造物の一体移動';root.replaceChildren();
  const add=(tag,text,id,fn)=>{
    const e=document.createElement(tag);e.textContent=text;
    if(id)e.id=id;if(fn)e.onclick=fn;
    root.append(e);return e;
  };
  const count=inspectHull(s.a,s.b);
  add('h3',hullSize(s.a,s.b).join(' × ')+'　'+(count.error||count.cells.size+'ブロック ・ '+count.panels.size+'面'));
  const label=add('p',''),status=add('p','方向を押すと1マス移動します');
  status.setAttribute('role','status');
  function display(){label.textContent='始点 '+s.a.join(', ')+'　終点 '+s.b.join(', ');drawAt=0;}
  display();
  for(const [name,i,step] of [['西へ',0,-1],['北へ',2,-1],['上げる',1,1],['東へ',0,1],['南へ',2,1],['下げる',1,-1]]){
    add('button',name,'shift'+i+(step>0?'Plus':'Minus'),()=>{
      const error=shiftHull(s.a,s.b,i,step);
      if(error){status.textContent=error;return;}
      s.a=shiftCell(s.a,i,step);s.b=shiftCell(s.b,i,step);display();
      status.textContent=storeGame()?name+' ・ 移動しました':'移動しましたが保存できません';
      sfx('place');
    });
  }
  add('button','船体に登録','registerHull',()=>{
    const error=registerVessel(s.a,s.b);
    if(error){status.textContent=error;return;}
    hullSelection=null;storeGame();openShip();
  });
  add('button','範囲を解除','clearHull',()=>{hullSelection=null;back();});
  add('button','枠を残して戻る','keepHull',back).className='primary';
}
function drawHull(g,hit){
  const s=hullSelection;if(!s)return;
  const a=s.a,b=s.b||hullCorner(hit)||a;
  const size=hullSize(a,b),color=size.some(n=>n>16)?'#ff795e':'#54f6e4';
  for(const axis of axes)for(const u of [-1,1])for(const v of [-1,1]){
    const p=axes.map(i=>(a[i]+b[i]+1)/2),dims=[.035,.035,.035];
    const j=(axis+1)%3,k=(axis+2)%3;
    p[j]+=u*size[j]/2;p[k]+=v*size[k]/2;dims[axis]=size[axis]+.04;
    g.cuboid(...p,...dims,color,0,1);
  }
}

function signalControls(d,label,action){
  if(signalInput(d)){
    const incoming=pipeNames.filter((_,i)=>(d.contacts&(1<<i))&&(!hasOutput(d)||outputFace(d)!==i));
    const sides=incoming.length&&d.id!==SIGNAL_BUS?'　'+incoming.join('・')+'から':'';
    label(d.fault==='循環配線'?'出力が元の入力に戻っています。配線を分けてください。':
      '入力 '+d.inputs+'系統 ・ ON '+d.activeInputs+'系統'+sides);
  }
  if(d.id===LEVER)action('signalSwitch',d.on?'レバーを切る':'レバーを入れる',()=>{d.on=!d.on;});
  if(d.id===PROXIMITY){
    label('検知する半径 ・ 壁越しも含む');
    for(const n of signalRanges)action('range'+n,n+'マス',()=>{d.radius=n;},(d.radius??6)===n);
  }
  if(d.id===LOGIC){
    for(const [i,k] of logicModes.entries())action('logic'+k,k,()=>{d.gate=i;},signalMode(d)===k);
    label(['全入力がオンなら運転','どれかがオンなら運転','オンの入力が奇数なら運転','1入力のオン・オフを反転'][d.gate??0]+'。同じ信号線の分岐は1系統です。');
  }
  if(d.id===RELAY){
    action('relayInvert',d.invert?'通常に戻す':'入力を反転',()=>{d.invert=!d.invert;});
    if(isFreight(d.loadId))label('制御先 ・ '+materials[d.loadId][0]);
    else if(d.loadId)label('制御先 ・ '+materials[d.loadId][0]+'　別途、銅線による送電が必要です。');
  }
  if(d.id===TIMER){
    action('timerMode',d.repeat?'遅延に切替':'反復に切替',()=>{d.repeat=!d.repeat;d.phase=0;});
    label((d.repeat?'オンから開始し、指定時間ごとに反転':'指定時間の経過後にオン')+'。入力が切れるとリセット。');
    for(const n of timerSteps)action('delay'+(n*10),n+'秒',()=>{d.seconds=n;d.phase=0;},period(d)===n);
  }
  if(hasOutput(d)){
    const target=contact(d,outputFace(d));
    const connected=d.loadId||(d.contacts&(1<<outputFace(d)));
    label('出力方向 ・ '+(connected?materials[target.id][0]+' に接続':'接続先なし'));
    for(const i of [5,2,4,3,1,0])action('port'+i,pipeNames[i],()=>{d.port=i;},outputFace(d)===i);
  }
  if(d.id===SIGNAL_BUS||d.id===RELAY||d.id===LOGIC||d.id===TIMER)
    label('緑は出力、水色は入力。仕切りは信号を遮ります。');
}

function freightChoice(label,title,ids,value){
  const select=label('','select');select.setAttribute('aria-label',title);
  for(const [name,group] of itemGroups){
    const options=document.createElement('optgroup');options.label=name;
    for(const id of group)if(ids.includes(id))options.append(new Option(materials[id][0],id));
    if(options.children.length)select.append(options);
  }
  if(ids.includes(value))select.value=value;
  return select;
}
function freightPanel(d,label,action){
  if(isGatherer(d.id))return gatherPanel(d,label,action);
  action('pauseLine',d.paused?'運転を再開':'一時停止',()=>{d.paused=!d.paused;});
  if(isWorkshop(d.id))return orderPanel(d,label,action);
  if(d.id===HOPPER){
    const src=freightNext(d,1);
    label('取込元 ・ '+(isBox(src?.id)?'上の'+materials[src.id][0]+'　残り'+boxTotal(src.key)+'個':'真上に収納を設置'));
  }
  if(d.id===HANDLER){
    const source=freightNext(d,mainExit(d)^1);
    label('取込元 ・ '+pipeNames[mainExit(d)^1]+'　'+(source?.id?materials[source.id][0]:'接続なし'));
    label('取込条件 ・ '+(d.filterId?materials[d.filterId][0]+'だけ':'自動判定'));
    const select=freightChoice(label,'搬入品',d.fuelMode?[...fuelTime.keys()]:itemIds,d.filterId||d.parcel||belt[chosen]);
    action('pickItem','品目を固定',()=>{d.filterId=+select.value;},!!d.parcel);
    action('pickAny','自動判定に戻す',()=>{d.filterId=0;},!d.filterId||!!d.parcel);
  }
  if(d.id===SORTER){
    label('分岐 ・ '+(d.filterId?materials[d.filterId][0]+'だけ'+pipeNames[sortExit(d)]+'へ':'未指定のため全て直進'));
    const select=freightChoice(label,'仕分け品',itemIds,d.filterId||d.parcel||belt[chosen]);
    action('sortSet','品目を指定',()=>{d.filterId=+select.value;d.blocked=false;});
    action('sortSide',d.left?'右へ分岐に変更':'左へ分岐に変更',()=>{d.left=!d.left;d.blocked=false;});
    action('sortReset','指定解除',()=>{d.filterId=0;d.blocked=false;},!d.filterId);
    label('直進方向 ・ '+pipeNames[mainExit(d)]+'　指定品は'+pipeNames[sortExit(d)]+'へ');
  }
  const target=freightNext(d,parcelExit(d));
  if(fuelPort(d)&&(d.fuelMode||hearths.includes(target?.id))){
    const toggle=action('fuelPort',d.fuelMode?'燃料専用 ・ オン':'燃料専用 ・ オフ',()=>{
      setFuelPort(d,!d.fuelMode);
    },!!d.parcel&&!fuelTime.has(d.parcel));
    toggle.setAttribute('aria-pressed',String(!!d.fuelMode));
    label(d.fuelMode?'残り30秒以下で薪・木炭・石炭・精製油を1個補給。初回は手動で点火。':
      d.parcel&&!fuelTime.has(d.parcel)?'荷物を回収してから切り替えてください。':'燃料を送るときだけオンにします。');
  }
  label('搬送先 ・ '+(target?.id?materials[target.id][0]:'接続なし'));
  for(const i of linePorts(d))action('exit'+i,pipeNames[i],()=>{d.exitFace=i;d.blocked=false;},mainExit(d)===i);
  if(d.parcel)action('takeParcel',materials[d.parcel][0]+'を回収',()=>{
    moveWear(d,inventory,d.parcel,1);inventory[d.parcel]++;clearParcel(d);
  });
  else{
    const ids=itemIds.filter(i=>inventory[i]>0&&(!d.fuelMode||fuelTime.has(i)));
    if(ids.length){
      label('かばんから1個載せる');
      const select=freightChoice(label,'運ぶ品',ids,belt[chosen]);
      action('putParcel','載せる',()=>{loadParcel(d,+select.value);});
    }else label('運べる荷物がありません');
  }
}

function orderPanel(d,label,action){
  const j=d.job,p=jobSpec(d),book=orderBook(d);
  const title=isPlant(d.id)?'加工品':'工作する品';
  label(title+' ・ 全'+book.size+'種');
  const choice=freightChoice(label,title,[...book.keys()],j?.target||book.keys().next().value);
  choice.disabled=!!workMass(d);
  action('setOrder','決定',()=>{setOrder(d,+choice.value);},choice.disabled);
  if(!p){
    if(isPlant(d.id))for(const plan of book.values()){
      label(plan.materials.map(([m,n])=>materials[m][0]+n).join(' ＋ ')+' → '+materials[plan.id][0]+plan.count+'個（'+plan.seconds+'秒）');
    }
    label('品目を決めて材料を入れてください。風力発電機や回転軸の動力で動きます。');return;
  }
  label(p.seconds+'秒で'+materials[p.id][0]+p.count+'個　完成 '+j.ready+'個');
  for(const [m,n] of p.materials)label(materials[m][0]+'　投入 '+(j.stock[m]||0)+' / 1回 '+n+'　手元 '+inventory[m]);
  for(const t of p.tools)label('工具 ・ '+materials[t][0]+'　'+(j.stock[t]?'装着済み':'未装着'));
  for(const id of p.stations)label(materials[id][0]+' ・ '+(village.stations.has(id)?(workStation(d,id)?'設置済み':'4マス以内に設置'):workStation(d,id)?'点火中':'4マス以内で点火'));
  for(const n of [1,8]){
    const disabled=![...p.limits.keys()].some(m=>inventory[m]&&(j.stock[m]||0)<supplyLimit(p,m,n));
    action('supplyOrder'+n,n+'回分まで補充',()=>supplyOrder(d,n)+'個補充しました',disabled);
  }
  action('collectOrder','完成品を回収',()=>{collectOrder(d);},!j.ready);
  action('emptyOrder','すべて取り出す',()=>{collectOrder(d,true);},!workMass(d));
  label(workMass(d)?'品目を変えるときは、中身をすべて取り出します。':'材料はコンベアからも受け取れます。完成品は搬送アームで取り出せます。');
}

function gatherPanel(d,label,action){
  action('pauseLine',d.paused?'運転開始':'一時停止',()=>{d.paused=!d.paused;});
  if(d.id===OIL_RIG){
    const {reason,field}=oilSite(d),f=field?.left?field:nearestOil(d);
    if(reason)label(reason);
    label(f?'油田中心 ・ X '+f.x+'　Y '+geologicalY(f.y)+'　Z '+f.z+'　残り '+f.left+' / '+f.capacity:'残りの油田なし');
    label('中心と周囲の3×3マスで残量を共有。自然の地面に置き、4秒で原油1個を採取。');
  }
  if(d.id===FARM)farmPanel(d,label,action);
  if(d.id===MINER){
    const t=drillTarget(d);
    label(t.reason||('次の地層 ・ '+materials[t.id][0]+'　Y '+geologicalY(t.y)+'（真下'+(d.y-t.y)+'マス）'));
    label('掘る深さ ・ 本体から下へ');
    for(const n of drillDepths)action('depth'+n,n?n+'マス':'岩盤まで',()=>{
      d.depth=n;d.workTime=0;
    },n===drillLimit(d));
    label('2秒で1個。水・仕切り・設置物の手前で停止。');
  }
  if(d.id===LOGGER){
    const t=treeTarget(d);
    label('伐採側 ・ '+pipeNames[mainExit(d)^1]+'　'+(t.reason||'原木 残り'+t.remaining+'個'));
    label('根元と同じ高さに設置。1.5秒で上から1個切り、切り株と葉が残れば60秒で再生します。');
  }
  const t=freightNext(d,mainExit(d));
  label('搬出 ・ '+pipeNames[mainExit(d)]+'　'+(t?.id?materials[t.id][0]:'箱かコンベアを接続'));
  for(const i of linePorts(d))action('exit'+i,pipeNames[i],()=>{d.exitFace=i;d.blocked=false;},mainExit(d)===i);
  if(d.parcel)action('takeParcel',materials[d.parcel][0]+'を'+(1+(d.extra||0))+'個回収',()=>{
    while(d.parcel){inventory[d.parcel]++;clearParcel(d);}
  });
  const hint=d.id===FARM?(freightMass(d)?'中身を取り出すと作物を変更できます。':'収穫した1個を植え直します。'):'搬出できるまで次の作業を待ちます。';
  label(!d.driven?'発電機か回転軸を接続してください。':hint).setAttribute('role','status');
}

function farmPanel(d,label,action){
  const id=seedType(d),f=scanField(d);
  label('畑 ・ '+pipeNames[mainExit(d)^1]+'側の3×3　足元の土・培養土');
  label('空き '+f.open.length+'　生育 '+f.growing+'　収穫可 '+f.ready.length+'　草地 '+f.grass);
  const select=freightChoice(label,'栽培する作物',Object.keys(plant).map(Number),id);
  select.disabled=!!freightMass(d);
  action('setSeed','作物を決定',()=>{selectSeed(d,+select.value);},select.disabled);
  label('種 ・ '+materials[id][0]+' '+(d.seeds||0)+' / '+seedCapacity+'　手元 '+inventory[id]);
  action('supplySeeds','種を補充',()=>supplySeeds(d)+'個補充しました',!inventory[id]||!acceptsSeed(d,id));
  action('unloadSeeds','種を戻す',()=>{inventory[id]+=d.seeds;d.seeds=0;},!d.seeds);
  action('autoTill',d.till?'草地を耕す ・ オン（麻も搬出）':'草地を耕す ・ オフ',()=>{d.till=!d.till;});
}
