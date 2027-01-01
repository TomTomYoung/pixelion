'use strict';
function shipLine(tag,text,cls=''){
  const e=document.createElement(tag);e.textContent=text;e.className=cls;$('ship').append(e);return e;
}
function shipAction(id,label,fn,off=false){
  const e=shipLine('button',label);e.id=id;e.disabled=off;e.onclick=fn;return e;
}
let inspectedThruster=null;
function openShip(device){
  if(sailing)return dropAnchor();
  // A registered hull also satisfies deckBounds on dry land. Give an
  // onboard pilot the launch controls; the boat panel is still one tap away.
  const aboardShip=inVessel(cabinCell())&&shipDevices(THRUSTER).length>0;
  if(!aboardShip&&!vessel?.flying&&!device?.id&&!vessel?.moored&&
    (waterAim()||swimming()||!deckBounds().error))return marinePanel();
  inspectedThruster=device?.id===THRUSTER?device:null;
  if(mode!=='ship')showPage('ship');
  leakTrace=null;shipPanel();
}
function shipPanel(message=''){
  $('heading').textContent='船室の点検';
  $('ship').replaceChildren();
  document.querySelector('.scroll').scrollTop=0;
  if(message)shipLine('div',message,'shipMsg').setAttribute('role','status');
  if(vessel?.flying){pilotPanel();return;}
  shipAction('openMarine','水上の船 ・ 造船と航行',()=>marinePanel());
  const aboard=inVessel(cabinCell());
  if(inspectedThruster&&!aboard)propellantPanel([inspectedThruster],false);
  if(!aboard&&vessel?.moored&&vessel.berth&&planet?.zone(vessel.berth[0])){
    shipAction('boardRemote','停泊中の船室に戻る ・ '+planet.bodies[planet.zone(vessel.berth[0])].name,()=>{
      const msg=boardMooredShip();if(msg)return shipPanel(msg);
      storeGame();shipPanel('船室に戻りました');
    }).className='primary';
  }
  if(!vessel)blueprintPanel();
  const air=checkCabin();
  const loc=vessel?'船体 '+hullSize(vessel.lo,vessel.hi).join(' × ')+(inVessel(cabinCell())?'　搭乗中':'　船外'):'現在地を点検';
  shipLine('strong',loc);
  shipLine('div',air.sealed?'気密良好　'+air.cells.size+'マス':air.reason,air.sealed?'good':'bad');
  if(air.opening){
    const [axis,...p]=gridParts(air.opening),f=details.panels.get(air.opening);
    shipLine('p',(f?panelKinds[f.kind]+' ・ ':'')+'XYZ'[axis]+'面　'+p.join(', ')+'　'+(f?'門を閉じるか、B の面設定で空気を止めます。':'光る経路をたどって隙間を塞いでください。'),'note');
    shipAction('findLeak','漏れの経路を15秒表示',()=>{
      leakTrace={path:air.path,opening:air.opening,until:performance.now()+15000,rev:details.rev};start();
    });
  }
  if(vessel){
    launchPanel();
    cabinHatches().forEach((pair,i)=>{
      const open=pair.some(k=>details.panels.get(k).pass.person);
      shipAction('hatch'+i,'ハッチ '+(i+1)+(open?' を閉める':' を開ける'),()=>{
        const error=toggleHatch(pair);storeGame();shipPanel(error);
      });
    });
    powerPanel();lifePanel();
  }
  if(!vessel)shipLine('p','自作の船はねじジャッキを手に持ち、対角のブロック2個を R で指定して「船体に登録」。','note');
  else shipAction('releaseVessel',vessel.moored?'船体の登録と帰路を消去':'船体の登録だけを解除',()=>{vessel=null;storeGame();shipPanel('建物と積荷はそのままです');});
  shipAction('returnShip','ゲームに戻る',start).className='primary';
}
function drawLeak(g){
  if(!leakTrace)return;
  if(performance.now()>leakTrace.until||details.rev!==leakTrace.rev){leakTrace=null;return;}
  for(const key of leakTrace.path){
    const [a,...v]=gridParts(key);
    g.cuboid(...v.map((x,i)=>x+(i===a?0:.5)),.085,.085,.085,'#ffe479',0,1);
  }
  markPanel(g,leakTrace.opening,'#ff6849');
}
$('shipButton').onclick=openShip;
function powerPanel(){
  const cells=shipDevices(SHIP_CELL);
  if(!cells.length){
    shipLine('p','「宇宙船」で船内電源を作り、登録範囲に置きます。発電機と電源の頂点に銅端子を付け、銅の線でつないでください。','note');return;
  }
  updateGrid();
  const count=cells.filter(d=>poweredLoads.has(d.key)).length;
  const link=vessel.isolated?'切り離し中':count?'給電中 '+count+'台':'給電なし';
  shipLine('strong','蓄電　'+Math.floor(storedEnergy(cells))+' / '+cells.length*CELL_MAX+'　'+link);
  const meter=shipLine('progress','');meter.max=cells.length*CELL_MAX;meter.value=storedEnergy(cells);
  meter.setAttribute('aria-label','蓄電量');
  shipAction('isolate',vessel.isolated?'地上電源につなぐ':'地上電源を切り離す',()=>{
    vessel.isolated=!vessel.isolated;storeGame();shipPanel();
  });
  shipLine('p',vessel.isolated?'船内の端子と銅の線だけで給電します。':count?'ゲームに戻ると1台あたり毎秒30充電します。':'発電機の稼働と、別々の頂点に付けた銅端子を確認してください。','note');
}
function lifePanel(){
  if(!shipDevices(AIR_UNIT).length){
    shipLine('p','船室の壁に空気循環器を置き、船内電源の頂点から銅の線と端子で結びます。','note');return;
  }
  const supply=airSupply();
  shipLine('div','空気　'+Math.floor(vessel.oxygen)+'%　'+(supply.error||'循環中 ・ 電力 −1/秒'),supply.error?'bad':'good');
  shipLine('p','船内警告　空気20％以下で高い音が2回、電力10％以下で低く下がる音が1回。補充中・充電中は該当する警告が止まります。','note');
  shipAction('pump',vessel.pump?'循環を止める':'循環を再開',()=>{
    vessel.pump=!vessel.pump;storeGame();shipPanel();
  });
}
function blueprintPanel(){
  shipLine('strong','一人乗りの試験艇');
  shipLine('p','ここに船と風力発電機を組み、搭乗します。惑星へ行くときは燃料を装填し、充電後に「宇宙へ自動上昇」で高度80へ。','note');
  shipAction('buildSkiff',free?'試験艇を建造して乗る':'材料を使って建造・搭乗',()=>{
    const error=buildSkiff();
    if(error)return shipPanel(error);
    storeGame();start();toast('充電開始　約10秒後に船室で電力を確認',3400);
  }).className='primary';
  if(!free){
    if(planet?.realms&&planet.zone(player.x)===0)preparationPanel();
    const bill=shipLine('details','','note');
    const title=document.createElement('summary');title.textContent='試験艇の建造に使う部品を見る';bill.append(title);
    bill.append([...skiffLayout().bill].map(([id,n])=>materials[id][0]+' ×'+n).join('、'));
  }
}
function preparationPanel(){
  const {raw,jobs}=skiffPreparation(),well=nearestOil(player);
  const panel=shipLine('details','','note departure');
  const title=document.createElement('summary');
  title.id='launchSummary';
  title.textContent='試験艇・燃料・工房　'+(raw.size?'不足原料 '+raw.size+'種':jobs.size?'残りの製作 '+jobs.size+'種':'準備完了');
  panel.append(title);
  function line(s){
    const p=document.createElement('p');p.textContent=s;panel.append(p);
  }
  if(jobs.size){
    line('手持ちと4マス以内の炉・石油設備から計算した目安です。採取道具、修理、追加の薪は別に用意します。');
    if(raw.size){
      const list=document.createElement('ul');panel.append(list);
      for(const [id,n] of raw){
        const row=document.createElement('li');row.textContent=materials[id][0]+' ×'+n;list.append(row);
      }
    }else line('原料はそろいました。残りの部品を製作します。');
    const work=document.createElement('details'),label=document.createElement('summary');
    label.textContent='残りの製作・加工回数を見る（'+jobs.size+'種）';
    work.append(label,[...jobs].map(([i,n])=>materials[i][0]+' ×'+n+'回').join('、'));
    panel.append(work);
    if(raw.has(MUD))line('粘土は土2個で1個。沈殿槽の側面・底のうち2面を池の水に接して置くと3秒でできます。');
    if(jobs.has(PROPELLANT)){
      if(well&&jobs.has(CRUDE))line('最寄りの油田　X '+well.x+'　Z '+well.z+'　原油をあと'+jobs.get(CRUDE)+'個採取。');
      line('精製塔で精製油とナフサを作り、化学反応槽で合成樹脂と合成ゴムを作ります。燃料を8個充填したら風力発電機を回収して建造に使えます。');
    }
    line('三文明工房の母星部品6種も含みます。母星で作って技術を覚え、帰還まで取っておきましょう。');
  }else line('試験艇を建造したら、船室で燃料を装填しましょう。');
}
function ascentControl(){
  if(vessel.ascending){
    shipAction('holdHeight','自動上昇を止める',()=>{vessel.ascending=false;storeGame();start();});
    return;
  }
  const a=ascentInfo();
  if(!a.steps||!a.required||vessel.returning)return;
  const hint=a.energy<a.required?'電力 '+a.energy+' / '+a.required:'推進・帰路・循環の目安　電力 '+a.required;
  shipLine('p','宇宙まで '+a.steps+'マス　'+hint,'note');
  if(a.transit)shipLine('p','惑星航行の電力12と帰航中の空気循環を含みます。','note');
  else if(keepJumpFuel())shipLine('p','惑星へ行くには上昇前に燃料を4個以上装填してください。','bad');
  if(a.error){
    if(a.energy<a.required)shipLine('p','ゲームに戻って充電してください。容量が足りない場合は電源を増設します。','note');
    return;
  }
  const orbitOnly=keepJumpFuel()&&!a.transit;
  const label=orbitOnly?'電力だけで宇宙へ自動上昇':vessel.isolated?'宇宙へ自動上昇':'地上電源を切り離して宇宙へ自動上昇';
  shipAction('ascend',label,()=>{
    const msg=beginAscent();if(msg)return shipPanel(msg);
    player.pitch=-.06;zoomed=false;storeGame();start();
    toast('自動上昇中　移動操作で手動に戻ります');
  }).className=orbitOnly?'':'primary';
}
function spaceBearing(){
  if(planet?.zone(player.x))return planet.bodies[planet.zone(player.x)].name+'上空　船室で航行先を選択';
  const r=closestRock(),[x,y,z]=r.delta;
  const angle=Math.atan2(x,-z)-player.yaw;
  const dir=Math.hypot(x,z)<1?'真上か真下':['前方','右前','右','右後ろ','後方','左後ろ','左','左前'][(Math.round(angle*4/Math.PI)+8000)%8];
  return r.name+'　'+dir+' '+Math.ceil(r.distance)+'マス　'+(y===0?'同じ高度':(y>0?'上':'下')+Math.abs(y));
}
function propellantPanel(tanks,aboard){
  if(!tanks.length)return;
  const total=tanks.reduce((n,d)=>n+(d.propellant||0),0),capacity=tanks.length*tankSize;
  shipLine('div','ロケット燃料　'+total+' / '+capacity+'　手元 '+inventory[PROPELLANT],'good');
  if(free&&total<capacity)shipAction('testFuel','クリエイトで推進器を満タンにする',()=>{
    for(const d of tanks)addPropellant(d,tankSize);
    storeGame();shipPanel('推進器に燃料を補給しました');
  });
  const load=shipAction('loadPropellant','燃料を装填',()=>{
    const n=transferPropellant(tanks);storeGame();shipPanel(n+'個を装填しました');
  },total>=capacity||!inventory[PROPELLANT]);
  if(aboard&&planet?.realms&&!free){
    if(keepJumpFuel()&&total<legFuel&&!load.disabled)load.className='primary';
    ascentControl();
  }
  shipAction('unloadPropellant','燃料を取り出す',()=>{
    const n=transferPropellant(tanks,true);storeGame();shipPanel(n+'個を回収しました');
  },!total);
  if(aboard){
    if(planet?.realms&&!free){
      const keep=keepJumpFuel();
      shipAction('reserveFuel','惑星航行用に4個確保 ・ '+(keep?'オン':'オフ'),()=>{
        vessel.reserveFuel=!keep;storeGame();shipPanel();
        $('reserveFuel').focus();
      }).setAttribute('aria-pressed',String(keep));
      shipLine('p',keep?'高度80で船室から惑星へ。通常の飛行には4個を超えた分だけ使います。':
        '燃料併用がオンだと上昇中に惑星航行用の燃料も使います。','note');
    }else if(planet?.bodies.length>1)shipLine('p','高度80で船室から別の天体へ。燃料併用をオフにして上昇すれば航行用の4個を残せます。','note');
    const on=vessel.boost!==false;
    shipAction('useBoost',on?'燃料併用 ・ オン':'燃料併用 ・ オフ',()=>{
      vessel.boost=!on;storeGame();shipPanel();
    }).setAttribute('aria-pressed',String(on));
    const plan=flightPlan(true);
    if(plan.bus&&total>plan.loaded)shipLine('p','操縦系統に接続した推進器の燃料 '+plan.loaded+'個だけ使用できます。','note');
  }
  shipLine('p','往路1マスに燃料1個と往復分の電力2。併用分がなくなると電力だけで飛びます。推進器に搬送アームでも補給できます。','note');
}
function launchPanel(){
  if(!inVessel(cabinCell()))return;
  if(vessel.moored){
    shipAction('resumeRoute','停泊を解いて自動帰航　'+vessel.route.length+'区間',()=>{
      const msg=resumeReturn();if(msg)return shipPanel(msg);
      storeGame();start();
    });
  }
  if(!planet?.realms||free)ascentControl();
  propellantPanel(shipDevices(THRUSTER),true);
  const plan=flightPlan();
  if(plan.bus)shipLine('div','積荷 '+plan.cargo+'個　1マス往復 '+plan.cost*2+'　最大片道 '+plan.range+'マス','note');
  if(plan.error)shipLine('p',!vessel.isolated?'手動で飛ぶ場合は地上電源を切り離します。':plan.error,'note');
  else shipAction('launch','操縦開始',()=>{
    const msg=beginPilot();if(msg)return shipPanel(msg);
    player.pitch=-.21;zoomed=false;storeGame();start();
    toast(touch?'上昇で離陸。船室で帰航':'Space で離陸　V で視点　H で帰航');
  }).className='primary';
}
function voyagePanel(plan){
  const current=planet.zone(player.x);
  shipLine('strong',planet.bodies[current].name+'から惑星航行');
  const pick=shipLine('select','');pick.id='routeBody';pick.setAttribute('aria-label','航行先');
  planet.bodies.forEach((b,i)=>{if(i!==current)pick.add(new Option(b.name+'　'+(i?b.history.at(-1).label:'出発群島'),i));});
  shipLine('p','自動着陸と帰路の確保にロケット燃料4個と電力12を使います。燃料併用がオフでも消費します。','note');
  shipAction('transit','選んだ天体へ移動して着陸',()=>{
    const target=+pick.value,msg=jumpWorld(target);
    if(msg){shipPanel(msg);if($('routeBody'))$('routeBody').value=target;return;}
    storeGame();start();toast(planet.bodies[target].name+'に着陸　船室で停泊すると降りられます',3700);
  },!!plan.error||plan.loaded<legFuel||storedEnergy(plan.bus.cells)<legEnergy).className='primary';
}
function pilotPanel(){
  const plan=flightPlan(),n=vessel.route.length;
  const space=inSpace(cabinCell()[1]);
  shipLine('strong',vessel.returning?'出発地点へ帰航中':(space?'宇宙空間':vessel.ascending?'自動上昇中':'操縦中')+'　高度 '+cabinCell()[1]);
  if(space)shipLine('p',(planet?.zone(player.x)?'':'最寄りの小惑星　')+spaceBearing(),'note');
  shipLine('div','電力 '+Math.floor(storedEnergy(shipDevices(SHIP_CELL)))+'　空気 '+Math.floor(vessel.oxygen)+'%　帰り '+n+'区間確保','good');
  if(plan.bus)shipLine('p','ロケット燃料 '+plan.loaded+'個　'+(plan.fuel?'燃料併用':'電力のみ')+
    (plan.reserved?'　航行用 '+plan.reserved+'個確保':''),'note');
  if(plan.error)shipLine('div',plan.error,'bad');
  else shipLine('p','積荷 '+plan.cargo+'個　最大片道 あと'+plan.range+'マス（循環の電力を除く）','note');
  if(space&&!vessel.returning&&planet?.bodies.length>1)voyagePanel(plan);
  shipAction('retrace',vessel.returning?'帰航を中断':'来た道を自動で戻る',()=>{
    vessel.ascending=false;vessel.returning=!vessel.returning;storeGame();start();
  },!n);
  ascentControl();
  const keep=space||vessel.route.some(k=>k.jump);
  shipAction('park',keep?'帰路を残して停泊する':'ここで操縦を終える',()=>{
    endPilot(keep);storeGame();shipPanel(vessel.moored?'停泊しました。船室から帰航できます。':'停泊しました。帰りの経路を消去しました。');
  });
  shipLine('p',keep?'停泊中も空気循環には電力を使います。帰航用の電力は確保済みです。障害物があれば手前で停止します。':'操縦を終えると船はその位置に留まり、確保した帰りの経路は消えます。障害物がある場合はその手前で帰航を止めます。','note');
  shipAction('returnShip','操縦に戻る',start).className='primary';
}
function pilotHud(){
  const flight=!!vessel?.flying,aboard=inVessel(cabinCell())&&shipDevices(SHIP_CELL).length>0;
  const hud=$('hud');
  if(hud.classList.contains('aboard')&&!aboard){
    hud.classList.remove('aboard');updateHud();return;
  }
  if(!flight)$('orbitNav').hidden=true;
  hud.classList.toggle('piloting',flight);
  hud.classList.toggle('aboard',aboard);
  const view=flight?vessel.external?'船外':'船内':cameraLabel();
  if($('viewName').textContent!==view){
    $('viewName').textContent=view;
    $('viewToggle').setAttribute('aria-label',flight?vessel.external?'船内から見る':'船外から見る':nextCameraLabel());
  }
  if(!aboard)return;
  const energy=Math.floor(storedEnergy(shipDevices(SHIP_CELL)));
  $('task').hidden=false;
  const icon=cubeIcon(flight?THRUSTER:SHIP_CELL);
  if($('taskIcon').src!==icon)$('taskIcon').src=icon;
  const readout='電力 '+energy+'　空気 '+Math.floor(vessel.oxygen)+'%';
  if($('mission').textContent!==readout)$('mission').textContent=readout;
  const y=cabinCell()[1],space=inSpace(y);
  const connected=!flight&&!vessel.isolated&&shipDevices(SHIP_CELL).some(d=>poweredLoads.has(d.key));
  const launch=connected?ascentInfo():null;
  const source=space?'宇宙 ・ 停泊':vessel.isolated?'船内電源':!connected?'給電なし':
    launch.required&&!launch.error?'宇宙へ出発可':launch.required&&launch.energy<launch.required?'充電中 '+Math.floor(100*launch.energy/launch.required)+'%':'地上給電';
  const auto=vessel.ascending?'宇宙まで '+(SPACE_Y-y)+'マス':vessel.returning?'帰航 あと'+vessel.route.length+'区間':'';
  const hint=flight?auto||(space?'宇宙 ':'高度 ')+y+'　帰路 '+vessel.route.length:source+(touch?'　船室へ':'　H 船室');
  const nav=$('orbitNav');
  nav.hidden=!flight||!space||vessel.returning;
  if(!nav.hidden){
    const line=spaceBearing();
    if(nav.textContent!==line)nav.textContent=line;
  }
  if($('hint').textContent!==hint)$('hint').textContent=hint;
  if(flight){
    if($('up').textContent!=='上昇')$('up').textContent='上昇';$('down').hidden=false;$('fly').hidden=true;
  }
}
function pilotCamera(){
  const {yaw,pitch}=player;
  const first={eye:eyePos(),yaw,pitch,showAvatar:false};
  if(!vessel.external)return first;
  const center=axes.map(i=>(vessel.lo[i]+vessel.hi[i]+1)*.5);
  const radius=Math.hypot(...hullSize(vessel.lo,vessel.hi))*.5;
  const distance=radius*(innerWidth<innerHeight?4.1:2.65);
  const dir=look(yaw,pitch);
  let eye=null;
  for(let r=0;r<=distance;r+=.15){
    const p=center.map((v,i)=>v-r*dir[i]);
    if(inVessel(p.map(Math.floor)))continue;
    if(cameraBlocked(p))break;
    eye=p;
  }
  return eye?{eye,yaw,pitch,showAvatar:false}:first;
}
function engineGlow(g,t){
  const drive=flightDrive();
  if(!drive)return;
  for(const d of drive.tanks){
    const assisted=drive.step?.assisted;
    if(d.y<1||get(d.x,d.y-1,d.z)!==AIR)continue;
    const x=d.x+.5,y=d.y,z=d.z+.5;
    const flame=.32+.08*Math.sin(t*30)+.58*drive.power;
    g.cuboid(x,y-.09,z,.84,.18,.84,'#27374e',0);
    g.cuboid(x,y-.22,z,.70,.1,.70,'#8eeeff',0,1);
    const colors=assisted?['#fffcd5','#ffed96','#ffaf49','#ff662f']:['#edfff4','#a9ffff','#36c9ff','#297cdb'];
    for(let i=0;i<4;i++){
      const w=.54-.11*i;
      g.cuboid(x,y-.28-(i+.5)*flame*.19,z,w,flame*.19,w,colors[i],0,1);
    }
  }
}
$('pilotShortcut').onclick=openShip;
