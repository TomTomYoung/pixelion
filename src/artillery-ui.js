'use strict';
function openPiece(d){
  showPage('artillery');
  const root=$('artillery'),a=train(d),spec=pieces[d.id];
  root.replaceChildren();
  $('heading').textContent=materials[d.id][0]+' ・ 照準';
  function add(tag,parent,text=''){
    const e=document.createElement(tag);e.textContent=text;parent.append(e);return e;
  }
  function button(parent,key,name,fn){
    const e=add('button',parent,name);e.id=key;e.onclick=fn;return e;
  }
  const header=add('div',root),icon=add('img',header);
  icon.alt='';icon.src=cubeIcon(d.id);
  const readout=add('strong',header);
  button(header,'followYaw','視線に合わせる',()=>{a.yaw=bearing(player.yaw*360/TAU);refresh();});
  const wear=add('div',root);wear.id='pieceWear';wear.hidden=free;
  const life=add('strong',wear);life.setAttribute('aria-live','polite');
  const repair=button(wear,'repairPiece','修理',()=>{
    if(!repairPiece(d))return refresh();
    sfx('craft');updateHud();refresh();
  });
  const plot=add('canvas',root);plot.width=920;plot.height=160;
  plot.setAttribute('role','img');plot.setAttribute('aria-label','予想弾道の断面。左右が水平距離、上下が高さ');
  const aimInfo=add('p',root);aimInfo.setAttribute('aria-live','polite');
  function control(key,title,min,max){
    const row=add('div',root),label=add('label',row,title);
    label.htmlFor='aim'+key;
    function adjust(step){a[key]=key==='yaw'?bearing(a[key]+step):clamp(a[key]+step,min,max);refresh();}
    button(row,'minus'+key,'−',()=>adjust(-1)).ariaLabel=title+'を1度下げる';
    const slider=add('input',row);slider.type='range';slider.id=label.htmlFor;slider.min=min;slider.max=max;slider.step=1;
    slider.oninput=()=>{a[key]=Number(slider.value);refresh();};
    button(row,'plus'+key,'＋',()=>adjust(1)).ariaLabel=title+'を1度上げる';
    return slider;
  }
  const yaw=control('yaw','方位',0,359),angle=control('angle','仰角',spec.low,spec.high);
  const rounds=add('div',root);rounds.id='shellPicker';
  const swatch=add('img',rounds);swatch.alt='';
  const ammo=add('select',rounds);ammo.id='pieceAmmo';ammo.setAttribute('aria-label','砲弾と所持数');
  for(const id of shellAmmoIds)ammo.add(new Option(materials[id][0]+'　× '+(free?'∞':inventory[id]),id));
  ammo.onchange=()=>{a.round=Number(ammo.value);refresh();};
  const effect=add('p',root);effect.id='shellEffect';
  const status=add('p',root);status.setAttribute('role','status');
  const foot=add('div',root);
  button(foot,'closeSight','戻る',back);
  const fire=button(foot,'firePiece','発射',()=>{
    if(!firePiece(d))return;
    storeGame();back();sfx('salvo');updateHud();toast(!free&&!pieceLife(d)?'砲が破損しました　設置したまま修理できます':materials[a.round][0]+'を発射');
  });
  fire.className='primary';
  function refresh(){
    yaw.value=a.yaw;angle.value=a.angle;
    readout.textContent=compassNames[Math.round(a.yaw/45)%8]+' '+a.yaw+'°　'+a.angle+'°';
    const {path,range,name}=previewShell(d);
    const high=Math.max(.7,...path.map(p=>p[1])),low=Math.min(-.7,...path.map(p=>p[1]));
    const x=r=>24+r*868/Math.max(.1,range),y=h=>139-(h-low)*120/(high-low);
    const ctx=plot.getContext('2d');ctx.clearRect(0,0,920,160);
    ctx.fillStyle='#102437';ctx.fillRect(0,0,920,160);
    ctx.fillStyle='#294357';
    for(let i=0;i<=8;i++)ctx.fillRect(24+i*108.5,0,2,160);
    ctx.fillRect(0,y(0),920,2);ctx.strokeStyle=materials[a.round][1];ctx.lineWidth=5;
    ctx.beginPath();for(const [r,h] of path)ctx.lineTo(x(r),y(h));ctx.stroke();
    for(const [r,h] of [path[0],path.at(-1)]){
      ctx.fillStyle='#fff1cc';ctx.beginPath();ctx.arc(x(r),y(h),10,0,TAU);ctx.fill();
    }
    aimInfo.textContent='予測　'+name+' ・ 水平 '+range.toFixed(1)+'マス';
    ammo.value=a.round;swatch.src=cubeIcon(a.round);
    effect.textContent=itemHelp[a.round];
    const empty=!free&&!inventory[a.round];
    const quote=pieceRepairQuote(d),broken=!!quote&&!quote.left;
    life.textContent=(broken?'破損　':'')+'耐久 '+pieceLife(d)+'/'+rangedItems[d.id].life;
    repair.hidden=!quote;repair.disabled=!quote?.ready;
    if(quote)repair.textContent='修理　'+quote.parts.map(m=>materials[m][0]+' '+inventory[m]+'/1').join('　');
    fire.disabled=empty||a.wait>0||broken;
    status.textContent=broken?'破損しています。修理すると再び使えます。':a.wait>0?'装填中 ・ 戻ってあと'+(Math.ceil(a.wait*10)/10).toFixed(1)+'秒':empty?'弾切れ ・ かばんの「銃・砲」で工作':'';
    status.hidden=!status.textContent;
    storeGame();
  }
  refresh();
}
