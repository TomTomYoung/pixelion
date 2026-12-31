'use strict';
function marinePanel(message=''){
  if(mode!=='ship')showPage('ship');
  const root=$('ship');root.replaceChildren();
  document.querySelector('.scroll').scrollTop=0;
  $('heading').textContent='造船と航行';
  const b=surveyBoat(),w=waterAim();
  if(message)shipLine('div',message,'shipMsg').setAttribute('role','status');
  const refresh=msg=>{updateHud();marinePanel(storeGame()?msg:msg+' ・ 保存できません');};
  if(b.cells){
    shipLine('strong','船体 '+hullSize(b.lo,b.hi).join(' × ')+'　'+b.cells.size+'ブロック');
    shipLine('p','船荷 '+b.cargo+' / '+b.cap+'個　必要水深 '+b.draft+'　船底下 '+b.minDepth+(b.minDepth===16?'以上':'')+'　箱 '+b.boxes.length,'note');
    if(b.error)shipLine('div',b.error,'bad');
    for(const [i,s] of [...boatPlans.entries()].reverse()){
      if(!s.ready(b))continue;
      const error=s.check?.(b);
      if(s.note)shipLine('p',s.note(b),'note');
      if(error)shipLine('div',error,'bad');
      if(s.service)s.service(b,refresh);
      shipAction('sail'+i,s.name+'で出航',()=>{
        const msg=launchBoat(i);if(msg)return marinePanel(msg);
        hullSelection=null;zoomed=false;player.pitch=clamp(player.pitch,-.54,-.28);
        start();toast(touch?'スティックで航行 ・ 下のボタンで停泊':'WASD 航行 ・ 視点で方角変更 ・ H 停泊');
      },!!(b.error||error)).className='primary';
    }
    if(b.boxes.length){
      const net=boatNet();
      const label=net?materials[net][0]+'　最大'+catchTools[net].limit+'尾'+lifeText(net):'漁網が必要です';
      shipAction('seaNet',label+' → 船倉',()=>refresh(boatCatch(b)),!net);
      if([...b.cells.values()].some(c=>fishWorks(c.id)))shipAction('landCatch','定置網と養殖設備の収穫を船倉へ',()=>refresh(landCatch(b)));
      for(const load of [true,false])shipAction(load?'dockLoad':'dockUnload',load?'岸の箱から積み込む':'岸の箱へ荷下ろし',()=>refresh(dockTrade(b,load)));
    }
    shipLine('p','船底の木材の横に定置網を置くと航行中も漁ができます。船と岸の箱を同じ高さで横に並べると積み下ろしできます。','note');
  }else shipLine('div',b.error,'shipMsg');
  shipLine('strong','水面に組む');
  shipLine('p','水面を狙い H。見本は照準の位置から前方に組みます。自分で木板を水面に置いても構いません。浮上しながら前進して甲板に立ち、もう一度 H。','note');
  for(const [i,s] of boatPlans.entries()){
    const list=[...boatShape(s).cost].map(([id,n])=>materials[id][0]+'×'+n).join('、');
    shipAction('lay'+i,s.name+'を組む　'+s.width+' × '+s.length,()=>{
      const issue=layBoat(s,w);if(issue)return marinePanel(issue);
      start();toast(storeGame()?'甲板で H またはメニューの「船・船室」':'組み立てましたが保存できません');
    },!w);
    shipLine('p',list+'。'+s.hint,'note');
  }
  shipLine('p','面でつながった設置ブロックを各辺16マスまで判定。隣の船がつながる場合はねじジャッキで対角を指定し「船体に登録」。','note');
  shipAction('spacePanel','宇宙船・気密点検',()=>shipPanel());
  shipAction('returnDeck','ゲームに戻る',start);
}
function dropAnchor(panel=true){
  sailing=null;resetInput();updateHud();storeGame();
  if(panel)marinePanel('停泊しました');else toast('停泊しました');
}
$('anchorBoat').onclick=()=>dropAnchor(false);
function boatCamera(){
  const a=sailing,{yaw}=player,pitch=clamp(player.pitch,-1.17,-.22);
  const center=a.lo.map((n,i)=>(n+a.hi[i]+1)/2);
  center[1]=Math.max(center[1],a.lo[1]+1.15);
  const dist=3.6+Math.hypot(...hullSize(a.lo,a.hi))*(innerWidth<innerHeight?1.36:.86);
  const dir=look(yaw,pitch);
  let eye;
  for(let r=.2;r<dist;r+=.13){
    const p=center.map((v,i)=>v-r*dir[i]);
    if(axes.every(i=>p[i]>=a.lo[i]&&p[i]<=a.hi[i]+1))continue;
    if(cameraBlocked(p))break;
    eye=p;
  }
  return eye?{eye,yaw,pitch,showAvatar:true}:{eye:eyePos(),yaw,pitch,showAvatar:false};
}
function drawBerths(g,t,eye){
  for(const a of berths){
    if(a===sailing||Math.hypot(...a.lo.map((n,i)=>n-eye[i]))>42)continue;
    const s=boatPlans[a.type];
    if(a.revision!==hullRevision){
      const b=inspectHull(a.lo,a.hi);
      a.rig=b.error?null:s.rig(b);
      a.revision=hullRevision;
    }
    if(a.rig)s.draw(g,t,false,a);
  }
}
function drawBoat(g,t){
  const a=sailing,s=boatPlans[a.type],moving=a.clock>0&&a.pace>0;
  const [dx,dz]=a.heading;
  const x=(a.lo[0]+a.hi[0]+1)/2,z=(a.lo[2]+a.hi[2]+1)/2,y=a.lo[1];
  const r=(dx?a.hi[0]-a.lo[0]:a.hi[2]-a.lo[2])*.5+.5;
  const beam=(dz?a.hi[0]-a.lo[0]:a.hi[2]-a.lo[2])*.5+.5;
  const part=(u,h,v,w,b,d,c,angle=0)=>g.cuboid(x-dz*u+dx*v,y+h,z+dx*u+dz*v,Math.abs(dx)>.75?d:w,b,Math.abs(dx)>.75?w:d,c,angle);
  if(moving)for(const sign of [-1,1])for(let i=0;i<10;i++){
    const j=(t*1.3+i*.31)%3;
    part(sign*(beam*.7+j*.38),-.04,-r-j,.22,.045,.24,i%3?'#acf2ef':'#ffffff');
  }
  if(s.draw)s.draw(g,t,moving,a);
  const status=s.status?.(a)||'荷重 '+a.load+'/'+a.lift;
  const label=s.name+'　'+status+'　│　停泊'+(touch?'':' H');
  if($('anchorBoat').textContent!==label)$('anchorBoat').textContent=label;
}

// Rotate the oar about its physical pin. The blade enters on the power
// stroke and lifts for the return. Both oars share one stroke per grid step.
boatPlans[1].draw=(g,t,moving,a)=>{
  const {axis,pins}=a.rig,phase=moving?(1-a.clock*a.pace)*TAU:0;
  const dip=moving?.54+.34*Math.sin(phase):.25,sweep=.52*Math.cos(phase);
  for(const [j,p] of pins.entries()){
    const pivot=p.map((n,i)=>n+a.lo[i]+(i===1?1.08:.5));
    g.cuboid(...pivot,.22,.21,.22,'#cf8634');
    const start=g.v.length;
    g.cuboid(.74,0,0,2.72,.092,.098,'#713923');
    g.cuboid(.74,.04,0,2.7,.04,.086,'#d28b4e');
    g.cuboid(-.52,0,0,.32,.135,.13,'#3c2926');
    g.cuboid(1.9,0,0,.72,.135,.337,'#d68336');
    g.cuboid(2.11,.01,0,.08,.143,.345,'#fae3a2');
    for(let i=start;i<g.v.length;i+=9){
      const x=g.v[i],y=g.v[i+1],z=g.v[i+2];
      const u=x*Math.cos(dip)+y*Math.sin(dip);
      g.v[i+axis]=pivot[axis]+(j?1:-1)*(u*Math.cos(sweep)-z*Math.sin(sweep));
      g.v[i+1]=pivot[1]+y*Math.cos(dip)-x*Math.sin(dip);
      g.v[i+2-axis]=pivot[2-axis]+u*Math.sin(sweep)+z*Math.cos(sweep);
    }
  }
};

// Each strip shares the next strip's edge. Billow along the downwind
// vector, leaving the authored mast and cloth block in the middle.
boatPlans[2].draw=(g,t,moving,a)=>{
  const [x,y,z]=a.rig.map((v,i)=>a.lo[i]+v+.5);
  const s=sailingWeather(),ang=s.wind*Math.PI/4,wx=-Math.sin(ang),wz=Math.cos(ang);
  const reef=s.kind==='storm',drop=reef?1.1:2.12;
  const height=y+.68;
  const vertex=(u,v)=>{
    const bow=.58+Math.sin(v*Math.PI)*(.18+.035*s.speed)+.04*Math.sin(4*t+3*u+5*v);
    const across=u*(1.72+.18*v);
    return [x+wz*across+wx*bow,height-drop*v,z-wx*across+wz*bow];
  };
  g.cuboid(x,y+.77,z,.14,1.6,.14,'#77472e');
  for(const v of [0,1])for(let k=-10;k<=10;k++)
    g.cuboid(...vertex(k/10,v),.205,.105,.205,'#75402b');
  for(let i=-6;i<6;i++)for(let j=0;j<10;j++){
    const pts=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]].map(([u,v])=>vertex(u/6,v/10));
    const trim=j===0||j===9||i===-6||i===5;
    const mark=Math.abs(i+.5)+Math.abs(j-4.5)<=2;
    const tint=rgb(trim?'#18939b':mark?'#e16a32':i%2?'#fff2cd':'#f6dfb3');
    g.quad(pts,flat,tint);g.quad(pts.reverse(),flat,tint);
  }
  for(let j=0;j<10;j++)g.cuboid(x+wx*j*.097,y+1.32+.057*Math.sin(t*6-.7*j),z+wz*j*.097,.14,.34-.024*j,.14,'#fe6434');
};

boatPlans[3].service=(b,refresh)=>{
  const d=paddleEngine(b);
  shipAction('service3',fires.has(d.key)?'蒸気機関を消火':'火打ち具で点火',()=>refresh(stokeBoat(b)));
  shipAction('fuelSteam','燃料を追加',()=>refresh(feedFire(d)));
};
boatPlans[3].draw=(g,t,moving,a)=>{
  const {axis,engine}=a.rig,d=mountedAt(a,engine);
  if(!d)return;
  const x=d.x+.5,y=d.y+.5,z=d.z+.5;
  const turn=moving?t*4.6:0;
  for(const side of [-1,1]){
    const add=(s,u,v,w,h,b,c)=>g.cuboid(x+(axis?v:s*side),y+u,z+(axis?s*side:v),axis?b:w,h,axis?w:b,c);
    add(1.54,-.61,0,.68,.31,.31,'#624031');
    for(let i=0;i<16;i++){
      const angle=turn+i*Math.PI/8,cos=Math.cos(angle),sin=Math.sin(angle);
      add(1.72,cos*.92-.61,sin*.92,.27,.36,.36,'#682d23');
      if(i%2)continue;
      add(1.72,cos*1.04-.61,sin*1.04,.47,.23,.24,'#df973b');
      for(let j=1;j<6;j++)add(1.74,cos*j*.15-.61,sin*j*.15,.16,.151,.151,'#ba5834');
    }
    add(1.96,-.61,0,.14,.3,.3,'#ffe097');
  }
  g.cuboid(x,y+1.45,z,.73,.62,.73,'#483940');
  g.cuboid(x,y+1.69,z,.84,.18,.84,'#be5530');
  if(fires.has(d.key))for(let i=0;i<6;i++){
    const p=(t*.7+i/6)%1,r=.29+.3*p;
    g.cuboid(x+.48*p,y+1.86+p*1.9,z+.35*p,r,r*.77,r,i%2?'#c6d3d3':'#eef6ef',p);
  }
};

boatPlans[4].service=(b,refresh)=>{
  if(screwRig(b).generator)shipAction('service4','船倉へ精製油を1個積む',()=>refresh(loadMarineOil(b)));
};
boatPlans[4].draw=(g,t,moving,a)=>{
  const {axis,sign,shaft,cell,generator}=a.rig;
  const [x,y,z]=shaft.map((n,i)=>n+a.lo[i]+.5);
  const add=(s,u,v,w,h,b,c)=>g.cuboid(x+(axis?v:s*sign),y+u,z+(axis?s*sign:v),axis?b:w,h,axis?w:b,c);
  add(.43,-.18,0,.66,.31,.43,'#164056');
  add(.72,-.39,0,.32,.66,.23,'#235467');
  add(.96,-.56,0,.41,.24,.24,'#e4ac4e');
  for(let i=0;i<3;i++)for(let j=1;j<5;j++){
    const turn=i*TAU/3+(moving?t*11:0)+.105*j;
    add(1.02,Math.cos(turn)*j*.109-.56,Math.sin(turn)*j*.109,.095,.185,.179,j===4?'#fcce70':'#bd731f');
  }
  if(generator){
    const [u,v,w]=cell.map((n,i)=>n+a.lo[i]+.5);
    g.cuboid(u,v+1.45,w,1.06,.21,1.05,'#167084');
    for(let j=-1;j<=1;j++)g.cuboid(u,v+1.59,w+j*.22,.76,.092,.103,'#9bc7c9');
  }
};
