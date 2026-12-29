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
    if(d.id===WHEEL)action('handCrank',d.hand?'手回しを止める （残り'+Math.ceil(d.hand)+'秒）':'手で回す ・ 20秒',()=>{d.hand=d.hand?0:20;});
    label(message||(d.jam?'大歯車同士の干渉、動力の競合、360 rpm 超過を確認してください。':itemHelp[d.id])).setAttribute('role','status');
    const done=label('ゲームに戻る','button');done.className='primary';done.id='finishWorks';done.onclick=back;
  }
  refresh();
}
