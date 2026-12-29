'use strict';
function shipLine(tag,text,cls=''){
  const e=document.createElement(tag);e.textContent=text;e.className=cls;$('ship').append(e);return e;
}
function shipAction(id,label,fn,off=false){
  const e=shipLine('button',label);e.id=id;e.disabled=off;e.onclick=fn;return e;
}
function openShip(){
  if(mode!=='ship')showPage('ship');
  leakTrace=null;shipPanel();
}
function shipPanel(message=''){
  $('ship').replaceChildren();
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
  if(vessel){powerPanel();lifePanel();}
  if(message)shipLine('div',message,'shipMsg').setAttribute('role','status');
  if(!vessel)shipLine('p','自作の船はねじジャッキを手に持ち、対角のブロック2個を R で指定して「船体に登録」。','note');
  else shipAction('releaseVessel','船体の登録だけを解除',()=>{vessel=null;storeGame();shipPanel('建物と積荷はそのままです');});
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
  shipAction('pump',vessel.pump?'循環を止める':'循環を再開',()=>{
    vessel.pump=!vessel.pump;storeGame();shipPanel();
  });
}
