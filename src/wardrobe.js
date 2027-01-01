'use strict';
// Project the explorer's colored quads from the front, independently of camera,
// time of day, flight and whatever is behind the player in the world.
function portrait(c=$('portrait'),look=wearing){
  const ctx=c.getContext('2d'),mesh=new Geometry();
  explorer(mesh,0,0,0,1,true,look);
  // Depth-test the actual faces: painter ordering by face center hides small
  // details such as the eyes when their larger parent is at an angle.
  const points=[],v=mesh.v,w=c.width,h=c.height;
  let xmin=-.82,xmax=.82,ymax=1.91;
  for(let i=0;i<v.length;i+=9){
    const x=v[i],y=v[i+1],z=v[i+2],a=.32*x-.947*z;
    const u=-.947*x-.32*z,b=.987*y-.16*a;
    points.push([u,b,a*.987+y*.16]);
    xmin=Math.min(xmin,u);xmax=Math.max(xmax,u);ymax=Math.max(ymax,b);
  }
  const scale=Math.min((w-24)/(xmax-xmin),(h-36)/(ymax+.08)),bottom=h-21;
  const x0=w/2-(xmax+xmin)*scale/2;
  ctx.clearRect(0,0,w,h);ctx.fillStyle='#051a28a6';
  ctx.beginPath();ctx.ellipse(x0,bottom,scale*.49,scale*.079,0,0,Math.PI*2);ctx.fill();
  const image=ctx.getImageData(0,0,w,h),depth=new Float32Array(w*h).fill(-Infinity);
  for(const p of points){p[0]=x0+p[0]*scale;p[1]=bottom-p[1]*scale;}
  for(let i=0;i<mesh.idx.length;i+=3){
    const k=mesh.idx[i],[x,y,z]=points[k],b=points[mesh.idx[i+1]],d=points[mesh.idx[i+2]];
    const dx=b[0]-x,dy=b[1]-y,ex=d[0]-x,ey=d[1]-y,area=dx*ey-dy*ex;
    if(Math.abs(area)<.001)continue;
    const left=Math.max(0,Math.floor(Math.min(x,b[0],d[0]))),right=Math.min(w,Math.ceil(Math.max(x,b[0],d[0])));
    const top=Math.max(0,Math.floor(Math.min(y,b[1],d[1]))),low=Math.min(h,Math.ceil(Math.max(y,b[1],d[1])));
    for(let py=top;py<low;py++)for(let px=left;px<right;px++){
      const u=((px-x)*ey-(py-y)*ex)/area,vv=((py-y)*dx-(px-x)*dy)/area;
      if(u<0||vv<0||u+vv>1)continue;
      const a=py*w+px,t=z+u*(b[2]-z)+vv*(d[2]-z);
      if(t<=depth[a])continue;
      depth[a]=t;
      for(let j=0;j<3;j++)image.data[a*4+j]=v[k*9+3+j]*290;
      image.data[a*4+3]=255;
    }
  }
  ctx.putImageData(image,0,0);
}
let kitSlot='hand',armStyle='sword';
function fitPanel(active){
  $('panel').classList.toggle('fitting',active);
  $('kitTab').classList.toggle('current',active);
  $('wardrobe').hidden=!active;
  for(const k of ['packBelt','packSwitch','groups','packHint'])$(k).hidden=active;
  $('heading').textContent=active?'装備':'かばん';
  $('findItem').placeholder=active?'装備名で検索':'アイテム名で検索';
}
function chooseKitSlot(slot,style){
  const held=equipment[wearing('hand')];
  if(slot==='hand')armStyle=style||held?.style||armStyle;
  kitSlot=slot;
  $('findItem').value='';refreshPack();
  $('kitList').scrollTop=0;
}
function showFittings(message){
  const search=$('findItem').value.trim().replaceAll('盾','楯');
  const active=wearing(kitSlot);
  const apparelHint=free?'クリエイトでは耐久が減りません。':
    wearSlots[kitSlot]+'は移動'+apparelStride[kitSlot]+'マスで耐久 −1。水泳向けの品は水中で長持ちします。';
  $('packMessage').textContent=message||(search?'全部位を検索中':kitSlot==='hand'?'剣は横斬り、槍は突き。右クリックか「斬る」「突く」。':
    kitSlot==='shield'?'猪の反撃と豆腐の爆風は、正面を向けると自動で防御。':
    kitSlot==='armor'?'上衣の上に重ね着できます。衝撃が小さいほど吹き飛びません。':apparelHint);
  const slots=$('kitSlots');slots.replaceChildren();
  for(const [slot,name] of Object.entries(wearSlots)){
    const id=wearing(slot),btn=document.createElement('button');
    const state=lifeNumbers(id);
    if(state)btn.title=materials[id][0]+'　耐久 '+state;
    btn.dataset.slot=slot;btn.setAttribute('aria-pressed',slot===kitSlot&&!search);
    btn.innerHTML=(id?'<img alt="" src="'+cubeIcon(id)+'">':'<i></i>')+'<span><small>'+name+(state?' '+state:'')+'</small>'+(id?materials[id][0]:'未装備')+'</span>';
    btn.onclick=()=>chooseKitSlot(slot);
    slots.append(btn);
  }
  portrait();
  const pct=n=>Math.round(100*n)+'%';
  $('kitStats').innerHTML=[['正面軽減',1-impactRatio(true)],['背面軽減',1-impactRatio(false)],['歩速',kitMultiplier('walk')],['泳速',kitMultiplier('swim')],['跳躍初速',kitMultiplier('jump')]]
    .map(([k,v])=>'<span>'+k+'<b>'+pct(v)+'</b></span>').join('');
  $('kitLabel').textContent=search?'検索結果':wearSlots[kitSlot];
  $('weaponTabs').hidden=!!search||kitSlot!=='hand';
  for(const style of ['sword','spear'])$(style+'List').setAttribute('aria-pressed',style===armStyle);
  $('removeKit').hidden=!!search||!active;
  $('removeKit').onclick=()=>{
    takeOff(kitSlot);sfx('tap');refreshPack(storeGame()?materials[active][0]+'を外しました':'保存できませんでした');
  };
  const list=$('kitList');list.replaceChildren();
  const ids=Object.keys(equipment).map(Number).filter(i=>{
    if(search)return matchesStockName(i)||equipment[i].era.includes(search);
    return equipment[i].slot===kitSlot&&(kitSlot!=='hand'||equipment[i].style===armStyle);
  });
  const rank=id=>equipment[id].order??equipment[id].tier??Number.MAX_SAFE_INTEGER;
  if(!search)ids.sort((a,b)=>rank(a)-rank(b));
  // Keep rows stable on craft/equip. In particular a second tap cannot buy the next row.
  if(!ids.length)list.textContent='該当する装備がありません。検索欄を空にしてください。';
  for(const i of ids){
    const d=equipment[i],owned=free||inventory[i]>0,selected=wearing(d.slot)===i;
    const recipe=recipes.find(r=>r[0]===i),row=document.createElement('button');
    const available=owned||canMake(recipe);
    row.className='kitChoice';row.dataset.id=i;row.disabled=selected||!available;
    row.setAttribute('aria-pressed',selected);
    const cost=recipe[2].map(([t,n])=>materials[t][0]+' '+inventory[t]+'/'+n);
    for(const t of requires[i]||[])cost.push((gearReady(t)?'✓ ':'必要 ')+materials[t][0]+(hearths.includes(t)?'（点火・近く）':''));
    const low=d.life&&owned&&!free&&toolLife(i)<=d.life*.2;
    const condition=d.life?'<small class="condition'+(low?' low':'')+'">耐久 '+(lifeNumbers(i)||d.life)+'</small>':'';
    const material=d.fabric?d.fabric+'・'+d.era:d.era;
    row.title=d.era+(d.fabric?'　修理用素材　'+materials[d.repair][0]:'');
    row.innerHTML='<img alt="" src="'+cubeIcon(i)+'"><span><b>'+materials[i][0]+'</b> <em>'+material+'</em>'+condition+'<small>'+gearDescription(d)+'</small>'+
      (owned?'':'<small class="cost">'+cost.join('　')+'</small>')+'</span><strong>'+(selected?'装備中':owned?'装備':available?'作って装備':'不足')+'</strong>';
    showWear(row,i);
    row.onclick=()=>{
      if(owned)equip(i);else if(!make(recipe))return;
      kitSlot=d.slot;if(weapon(i))armStyle=d.style;
      sfx(owned?'tap':'craft');
      refreshPack(storeGame()?materials[i][0]+(owned?'を装備しました':'を作って装備しました'):'保存できませんでした');
    };
    list.append(row);
  }
}
$('kitTab').onclick=()=>{tab='kit';chooseKitSlot(kitSlot);};
for(const style of ['sword','spear'])$(style+'List').onclick=()=>chooseKitSlot('hand',style);
