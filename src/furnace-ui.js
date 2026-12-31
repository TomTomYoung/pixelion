'use strict';
function openFurnace(d){
  solveDrive();showPage('furnace');
  const root=$('furnace'),h=furnaceState(d);
  let selected=h.key||[...programs.values()].find(p=>p.station===d.id).key;
  function el(tag,text,parent=root){
    const n=document.createElement(tag);n.textContent=text;parent.append(n);return n;
  }
  function button(row,id,text,fn,disabled=false){
    const n=el('button',text,row);n.id=id;n.disabled=disabled;
    n.onclick=()=>{const message=fn();sfx('tap');refresh(storeGame()?message:'保存できませんでした');};
    return n;
  }
  function refresh(message=''){
    const p=programs.get(selected),hot=heatSource(d);
    $('heading').textContent=materials[d.id][0]+' ・ '+heatStatus(d);
    root.replaceChildren();
    const head=el('div','');head.className='kilnHead';
    const icon=el('img','',head);icon.src=cubeIcon(d.id);icon.alt='';
    const supply=d.id===EAF?(hot?'通電中':'電源なし'):'燃料 '+Math.ceil(fuelSeconds.get(d.key)||0)+'秒';
    const feeder=freightLine.some(b=>b.fuelMode&&freightNext(b,mainExit(b))?.key===d.key);
    const display=el('div','炉熱 '+Math.floor(h.temperature)+' / 100　' +supply+(feeder?'　自動補給線あり':''),head);
    const progress=el('progress','',display);progress.max=100;progress.value=h.temperature;progress.ariaLabel='炉熱';
    if(d.id===EAF){
      el('p',hot?'電力で予熱・再溶解します。':'発電機と電気炉の頂点に銅端子を付け、銅の線でつないでください。');
    }else{
      const fire=el('div','');
      button(fire,'heatToggle',hot?'消火':'点火',()=>{
        if(!hot&&!free&&!inventory[IGNITER])return '火打ち具を用意してください';
        return fireState(d,!hot)?(hot?'火を止めました':'点火しました'):'薪・木炭・石炭・精製油が必要です';
      });
      button(fire,'heatFuel','燃料追加',()=>feedFire(d));
      if(d.id!==KILN)button(fire,'heatAir',airSource(d)?'動力送風中':h.air?'送風 '+Math.ceil(h.air)+'秒':d.id===CONVERTER?'吹錬する':'ふいごを踏む',()=>{
        h.air=15;return '15秒間、予熱と加工を1.5倍にします';
      },!hot||!!h.air||airSource(d));
    }
    const select=el('select','');select.ariaLabel='炉の加工品';select.id='heatItem';
    for(const plan of programs.values())if(plan.station===d.id){
      const option=el('option',({bloomIron:'鉧 → ',billetSteel:'鋼塊 → ',arcPot:'鉄鍋 → ',arcPan:'フライパン → '}[plan.key]||'')+materials[plan.item][0]+' × '+plan.output+'　炉熱 '+plan.threshold+' 以上 ・ '+plan.seconds+'秒',select);
      option.value=plan.key;
    }
    select.value=selected;select.disabled=!!h.key;
    select.onchange=()=>{selected=select.value;refresh();};
    const mode=el('div','');
    button(mode,'heatAuto',h.auto?'自動停止・材料と工具を戻す':'自動製錬・焼成を開始',()=>{
      if(h.auto){stopHeatLine(d);return '未加工分を返却しました。完成品は炉に残ります。';}
      startHeatLine(d,selected);return '材料を搬入してください。';
    },!h.auto&&!!h.left);
    if(h.auto){
      el('p','搬入中 ・ '+p.input.map(([id,n])=>materials[id][0]+' '+(h.tray[id]||0)+'/'+n).join('　'));
      for(const tool of p.tools)button(mode,'heatTool',materials[tool][0]+(h.tray[tool]?' 装着済み':'を装着'),()=>{
        if(inventory[tool]&&receiveHeat(d,tool)){moveWear(inventory,h.tray,tool,1);inventory[tool]--;}
      },!inventory[tool]||!heatAccepts(d,tool));
    }else{
      el('p',p.input.map(([id,n])=>materials[id][0]+' '+inventory[id]+'/'+n).concat(p.tools.map(id=>materials[id][0]+(inventory[id]||free?' ✓':' 必要'))).join('　'));
      const row=el('div',''),can=heatAvailable(d,p);
      button(row,'heatOne','1回分を投入',()=>loadHeat(d,selected)+'回分を入れました',!can);
      button(row,'heatAll','まとめて投入',()=>loadHeat(d,selected,true)+'回分を入れました',can<2);
    }
    el('p','残り '+h.left+'回　進行 '+Math.floor(h.progress/p.seconds*100)+'%　完成 '+h.ready+'個');
    const out=el('div','');
    button(out,'takeHeat','完成品を受け取る',()=>emptyHeat(d)+'個受け取りました',!h.ready);
    if(!h.auto)button(out,'returnHeat','材料を戻す',()=>emptyHeat(d,true)+'回分の材料を戻しました',!h.left);
    if(h.auto&&!message)message=needsAir(d)&&!airSource(d)?'動力ふいごをつなぐと連続送風できます。':'材料はアーム・コンベア・ホッパーから。完成品は搬送アームで取り出します。';
    el('p',message||(needsAir(d)&&!airSource(d)?'連続加工には送風が必要です。送風を始めてゲームに戻ります。':'ゲームに戻ると炉の時間が進みます。')).setAttribute('role','status');
    const done=el('button','ゲームに戻る');done.id='finishHeat';done.className='primary';done.onclick=back;
  }
  refresh();
}
