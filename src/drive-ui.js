'use strict';
function openDrive(d){
  showPage('works');
  const root=$('works');
  function label(text,tag='p'){
    const n=document.createElement(tag);n.textContent=text;root.append(n);return n;
  }
  function action(id,text,fn,disabled=false){
    const n=label(text,'button');n.id=id;n.disabled=disabled;
    n.onclick=()=>{const msg=fn();storeGame();refresh(msg);};return n;
  }
  function refresh(message=''){
    solveDrive();root.replaceChildren();
    label(materials[d.id][0]+'　'+driveLabel(d),'h3');
    label('軸の向き ・ 両端を同じ向きの部品や動力源に接続します。');
    for(const axis of axes)action('axis'+axis,axisNames[axis],()=>{d.axis=axis;},d.axis===axis);
    if(gearTeeth(d.id)){
      const meshed=driveLinks(d).filter(([b,k])=>b!==d&&k<0).length;
      label(gearTeeth(d.id)+'歯 ・ かみ合い '+meshed+'個。同軸は等速、横は大小を交互に。');
    }
    screwControls(d,label,action);
    if(processing[d.id])machinePanel(d,label,action);
    if(d.id===WHEEL)action('handCrank',d.hand?'手回しを止める （残り'+Math.ceil(d.hand)+'秒）':'手で回す ・ 20秒',()=>{d.hand=d.hand?0:20;});
    label(message||(d.jam?'大歯車同士の干渉、動力の競合、360 rpm 超過を確認してください。':itemHelp[d.id])).setAttribute('role','status');
    const done=label('ゲームに戻る','button');done.className='primary';done.id='finishWorks';done.onclick=back;
  }
  refresh();
}
function machinePanel(d,label,action){
  const p=millRecipe(d),b=bins(d),raw=materials[p.raw][0],out=materials[p.out][0];
  if(d.id===POWER_HAMMER)action('hammerMode',d.billet?'鉄板に切替':'鋼に切替',()=>{
    switchHammer(d);return '材料と回転数を確認してから始めてください。';
  },machineBusy(d.key));
  const have=inventory[p.raw],full=b.stock>=32*p.need;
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
