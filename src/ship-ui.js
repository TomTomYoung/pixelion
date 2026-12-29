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
