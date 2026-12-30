'use strict';
// Anchor the flower and its harvest prompt to the same ground voxel.
function natureArt(g,t,eye){
  if(eye[1]<-10||eye[1]>BAND+13)return;
  const [ex,ey,ez]=eye,s=climateAt(ex,ey,ez);
  const box=(...args)=>g.cuboid(...args);
  const leaf=['#72b94c','#479e52','#c69837','#ab9372'][s.season];
  const close=(x,y,z,r)=>(x-ex)**2+(y-ey)**2+(z-ez)**2<r*r;
  for(const p of nearbyFlora(ex,ez)){
    const x=p.x+.5,y=p.y+1,z=p.z+.5;
    if(!close(x,y,z,11))continue;
    const wave=Math.sin(t*2.5+p.key)*.05,near=close(x,y,z,7);
    if(regrowth.has(p.key)){
      if(near)box(x,y+.04,z,.14,.08,.1,leaf,.18);
      continue;
    }
    if(p.kind==='reed'){
      for(let i=0;i<(near?3:2);i++){
        const u=x-.16+i*.16,v=z+Math.sin(i*3.9)*.16,h=.78-i*.15;
        box(u,y+h/2,v,.052,h,.052,leaf,wave);
        box(u-wave*h*.5,y+h,v,.09,.18,.09,'#be8042',wave);
      }
      if(wildProduce('reed',s)===GLOW_DUST)for(let j=0;j<3;j++){
        const q=t*1.7+j*2.1+p.key,r=.044+.023*Math.cos(q*2);
        box(x+.36*Math.cos(q),y+.78+.29*Math.sin(q*1.4),z+.32*Math.sin(q),r,r,r,'#dfff67',0,1);
      }
    }else if(p.kind==='berry'){
      box(x,y+.14,z,.58,.26,.51,s.season===3?'#806448':'#39734e');
      box(x,y+.31,z,.4,.18,.37,leaf);
      if(s.season!==3)for(let j=0;j<(near?5:2);j++){
        box(x+.25*Math.cos(j*2),y+.35+.06*Math.cos(j*4),z+.21*Math.sin(j*2),.11,.1,.11,
          !s.season?'#fff3e9':j%2?'#b71d42':'#ff4b45',wave);
      }
    }else if(p.kind==='moon'){
      box(x,y+.23,z,.045,.46,.045,'#6b9742',wave);
      if(near)box(x-.08,y+.2,z,.22,.06,.13,leaf,-.48);
      if(s.light)box(x,y+.46,z,.09,.14,.09,'#a6b948');
      else{
        box(x,y+.48,z,.33,.08,.14,'#ffe574',0,1);
        box(x,y+.48,z,.14,.08,.33,'#fff3ac',0,1);
        box(x,y+.54,z,.105,.07,.105,'#ffb124',0,1);
      }
    }else if(s.season===3){
      box(x,y+.032,z,.32,.045,.14,'#be7243');
      box(x-.13,y+.03,z-.14,.14,.055,.21,'#de983d');
    }else if(p.kind==='indigo'){
      for(const i of [-1,1])box(x+i*.09,y+.14,z,.13,.31,.2,i<0?'#437898':'#246d81',wave-i*.46);
      box(x,y+.31,z,.1,.2,.11,'#719aff');
    }else{
      for(const i of [-1,1])box(x+i*.05,y+.095,z,.07,.22,.085,leaf,wave-i*.48);
      if(s.kind==='mist'||s.rain&&exposed(p)){
        box(x+.12,y+.08,z,.095,.16,.095,'#fff2d2');
        box(x+.12,y+.18,z,.22,.11,.21,'#ac5e37');
      }
    }
  }
  for(const k of grazeDrops.keys()){
    const [x,y,z]=cellAt(k);
    if(close(x,y,z,12))box(x+.32,y+1.07,z+.48,.23,.14,.2,'#64432a');
  }
  for(const d of devices.values()){
    if(!naturalStation(d.id)||!close(d.x,d.y,d.z,19))continue;
    if(d.id===CATCHER&&d.binCount)
      box(d.x+.5,d.y+1.012,d.z+.5,.62,.02+d.binCount*.006,.62,materials[d.binId][1]);
    if(!d.visiting)continue;
    for(let j=0;j<2;j++){
      const q=t*2+d.key+j*2.3,k=.5-.47*Math.cos(q);
      const [x,y,z]=d.visiting.map((v,i)=>(1-k)*[d.x,d.y,d.z][i]+k*v);
      const u=x+.5+.12*Math.sin(3*q),h=y+1.3+.42*Math.sin(k*Math.PI)+Math.sin(6*q)*.06,v=z+.5;
      box(u,h,v,.15,.09,.1,'#f4b530');
      box(u,h,v,.052,.098,.108,'#442a18');
      for(const i of [-1,1])box(u,h+.055+.032*Math.sin(46*t),v+.07*i,.08,.028,.1,'#e7f7ff');
    }
  }
}
function fieldGuide(root,s){
  const add=(tag,text)=>{
    const row=document.createElement(tag);row.textContent=text;root.append(row);return row;
  };
  const note=t=>{add('p',t).className='note';};
  if(s.body||s.temp===null)return;
  waterGuide(add,note);
  if(player.y<0)return;
  const found=new Map(),dist=p=>Math.hypot(p.x+.5-player.x,p.y+1-player.y,p.z+.5-player.z);
  for(const p of nearbyFlora(player.x,player.z)){
    const item=foraging(p)?.id,d=dist(p);
    if(item&&d<13&&(!found.has(item)||dist(found.get(item))>d))found.set(item,p);
  }
  add('b',touch?'周囲の採集地　・　根元を狙って採集':'周囲の採集地　・　根元を狙って R');
  if(found.size)for(const [id,p] of [...found].sort((a,b)=>dist(a[1])-dist(b[1]))){
    const dx=p.x+.5-player.x,dz=p.z+.5-player.z;
    const dir=['東','南東','南','南西','西','北西','北','北東'][(Math.round(Math.atan2(dz,dx)*4/Math.PI)+8)%8];
    note(materials[id][0]+'　'+dir+' '+Math.round(dist(p))+'マス　X '+p.x+'　Z '+p.z);
  }else note('近くに採れる草花はありません。水辺や林の縁を探してみましょう。');
  const local=herd.filter(a=>!a.gone&&foodDistance(a)<24);
  const seen=local.filter(a=>a.alert||a.satiety||a.sleeping).sort((a,b)=>foodDistance(a)-foodDistance(b));
  if(local.length)note('近くの動物 '+local.length+'頭　'+seen.slice(0,3).map(a=>gameSpecies[a.species][0]+'（'+
    (a.alert?(a.species===6?'追跡中':'逃走中'):a.sleeping?'睡眠中':'満腹')+'）').join(' '));
  for(const d of devices.values())if(naturalStation(d.id)&&dist(d)<13)note(materials[d.id][0]+'　'+stationHint(d));
  const tips=add('details',''),title=document.createElement('summary');
  title.textContent='採集・栽培と手入れのコツ';tips.append(title);
  for(const line of [
    '野いちごは春に花粉、夏・秋に実。雨や霧の草むらにはキノコ。夜は月見草が開き、冬と雨天を除く夜のヨシ原に蛍が集まります。',
    'ヨシ・藍の葉・野いちご・月見草は土に植えられます。天然の木は幹から樹液、秋の樹冠から落ち葉を採れます。',
    '集水鉢は屋外で雨水と雪、晴れか霧の朝に朝露を集めます。養蜂箱は晴れか曇りの昼、気温5℃以上で近くの花に蜂を送ります。受粉で収穫が1個増えます。',
    '草食獣のふんと落ち葉で堆肥を作れます。材料を手に持って R で、堆肥は土、樹脂塗料は木板、蛍光粉は角ランタンを改修します。'
  ]){const e=document.createElement('p');e.textContent=line;tips.append(e);}
}
