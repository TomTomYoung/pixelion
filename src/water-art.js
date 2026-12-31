'use strict';
function waterGuide(add,note){
  const eye=eyePos(),hit=waterAim();
  const dist=w=>Math.hypot(w.x+.5-eye[0],clamp(eye[1],w.bed,w.top+1)-eye[1],w.z+.5-eye[2]);
  const cells=nearbyWater(eye).filter(w=>dist(w)<12).sort((a,b)=>dist(a)-dist(b));
  const w=hit||cells[0];if(!w)return;
  const life=waterLife(w);
  if(!life.fish){note('人工水路　自然の魚群はありません。');return;}
  const sea=['reef','sea','mouth','trench'].includes(w.zone);
  add('b',(hit?'照準の水域':'近くの水域')+'　'+waterNames[w.zone]+' ・ 水深'+w.depth+'マス'+(sea?' ・ '+life.tide:''));
  note(fauna[life.fish][0]+'　魚群 '+waterCount(w)+' / 8　X '+w.x+'　Z '+w.z);
  const found=new Map();
  for(const c of cells)if(c.zone===w.zone){
    const name=waterHarvest(c);if(name&&!found.has(name))found.set(name,c);
  }
  for(const [name,c] of found)note(fauna[name][0]+'　X '+c.x+'　Z '+c.z+'　水深'+c.depth);
  note('魚群は8×8マスの漁場ごとに回復します。近くに藻場を残すと稚魚が育ちます。');
  note('釣り竿は水面に投げ、浮きが沈んだらもう一度使って引きます。漁網は近くの水に使えます。貝や藻は根元を狙って R。深いときは潜ります。干潮のアサリとカキは2個採れます。');
  note('定置網・生け簀・養殖棚・養殖縄は水面に置きます。種苗を持って R、魚には養魚飼料を追加。漁網を持って R で育成を中止できます。');
}
function drawFish(g,t,kind,pos,yaw,k){
  const color=fauna[kind][1],squid=kind==='squid',eel=kind==='eel';
  const tall=kind==='bream'||kind==='carp',h=tall?.31:eel?.12:.205;
  atYaw(g,pos,yaw,()=>{
    const block=(x,y,z,a,b,c,col,r=0)=>g.cuboid(x*k,y*k,z*k,a*k,b*k,c*k,col,r,1);
    if(kind==='angler'){
      block(0,0,0,.6,.45,.39,color);block(.3,.086,0,.09,.11,.42,'#85ffed');
      block(.3,-.074,0,.09,.097,.36,'#170e26');
      block(.18,.31,0,.033,.24,.03,'#dbc5aa');block(.29,.42,0,.25,.03,.03,'#dbc5aa');
      block(.42,.39,0,.119,.117,.12,'#fcff89');
      block(-.38,0,.074*Math.sin(t*6),.21,.28,.058,'#9855bb');return;
    }
    if(kind==='oarfish'){
      for(let i=0;i<13;i++){
        const x=.68-i*.123,z=.13*Math.sin(t*4-i*.43),h=.19-i*.009;
        block(x,0,z,.141,h,.108,color);block(x,h/2,z,.14,i?.045:.27,.05,'#fe5055');
        if(!i)block(x-.02,.02,z,.058,.064,.12,'#143b52');
      }
      return;
    }
    block(.09,0,0,.4,h,.17,color);
    block(.13,-h*.41,0,.29,.052,.167,'#ffefcf');
    block(.21,h*.16,0,.055,.058,.18,'#102d42');
    if(squid){
      block(-.17,0,0,.2,.14,.13,'#f4b6bd');
      for(let i=-1;i<=1;i++)block(.37,.04*i,.04*i,.21,.031,.033,'#f4dddf',.21*Math.sin(6*t+i));
    }else{
      if(!eel){
        block(-.02,h*.55,0,.21,.074,.052,color,-.17);
        block(.03,-.01,0,.1,.07,.235,'#edb44f',.4);
        if(kind==='trout'||kind==='mackerel')for(let i=0;i<3;i++)block(.16-.102*i,.041,0,.038,.1,.175,'#224469');
      }
      const n=eel?6:2;
      let offset=0;
      for(let i=0;i<n;i++){
        offset+=.051*Math.sin(t*8-i*.81);
        block(-.15-i*.095,0,offset,.115,h*(.83-i*.57/n),.12,color);
      }
      block(-.15-n*.095,0,offset,.116,h*1.09,.054,kind==='tuna'?color:'#f4c052');
    }
  });
}
function drawSeabed(g,w,kind,t){
  const x=w.x+.5,y=w.bed,z=w.z+.5,color=fauna[kind][1],phase=t*2+w.key.length+x+z;
  const b=(i,j,k,a,h,d,c,r=0)=>g.cuboid(x+i,y+j,z+k,a,h,d,c,r);
  if(['green','kelp','wakame','laver'].includes(kind)){
    const height=Math.min(w.depth-.23,kind==='kelp'?2.15:kind==='wakame'?1.15:kind==='green'?.41:.66);
    const n=Math.ceil(height/.33),step=height/n;
    for(let j=0;j<2;j++)for(let i=0;i<n;i++){
      const r=.19*Math.sin(phase+j+i*.54),u=(j-.5)*.26-r*(i+.5)/n;
      b(u,step*(i+.5),j*.18-.1,kind==='laver'?.32:.145,step+.034,.086,color,r);
      if(kind==='wakame'||kind==='green')b(u+.079*(i%2?1:-1),step*(i+.6),j*.18-.1,.235,.078,.12,'#72bd60',i%2?.54:-.54);
    }
  }else if(kind==='urchin'){
    b(0,.128,0,.25,.24,.25,color);
    for(let j=-2;j<=2;j++)b(j*.08,.185,0,.04,.31,.037,'#382651',-j*.42);
  }else if(kind==='crab'||kind==='shrimp'){
    b(0,.115,0,.31,.165,.2,color);
    for(const s of [-1,1]){
      b(s*.081,.21,.08,.049,.063,.05,'#182e36');
      b(.22*s,.14,.13,.11,.093,.093,color,.4*Math.sin(phase));
      for(let j=-1;j<=1;j++)b(.165*s,.06,j*.091,.13,.04,.04,color,-s*.51);
    }
    if(kind==='shrimp')b(0,.16,-.17,.16,.15,.17,'#ffbc74');
  }else{
    b(0,.053,0,.39,.101,.27,'#e8c990');
    b(0,.112,0,.35,.107,.26,color,.08*Math.sin(phase));
    for(let i=-1;i<=1;i++)b(.094*i,.17,0,.036,.033,.21,'#faedc9');
  }
}
function shoals(g,t,eye){
  for(const d of devices.values()){
    if(!fishWorks(d.id)||Math.hypot(d.x-eye[0],d.y-eye[1],d.z-eye[2])>16)continue;
    const h=d.y+1.18+.038*Math.sin(t*2.7+d.x);
    const kind=catchKinds[d.spawnId||d.binId];
    if(d.binCount)g.cuboid(d.x+.5,h+.08,d.z+.5,.22,.22,.22,'#ffdb59',.74,1);
    if(kind&&farmWater(d)){
      if(schoolFish.includes(kind))drawFish(g,t,kind,[d.x+.5,d.y-.56,d.z+.5],t,.48+.28*(d.grow||0)/60);
      else drawSeabed(g,{...d,bed:d.y-.81,depth:1},kind,t);
    }
  }
  const s=climateAt(...eye),seen=new Set();
  for(const w of nearbyWater(eye)){
    const {x,z,bed,depth,top}=w,dx=x+.5-eye[0],dz=z+.5-eye[2],d2=dx*dx+dz*dz;
    if(d2>121||top<eye[1]-12||bed>eye[1]+11)continue;
    const life=waterLife(w,s),plant=life.weed||life.floor;
    if(plant&&!regrowth.has(waterBase(w))&&d2+(bed-eye[1])**2<64)drawSeabed(g,w,plant,t);
    const n=waterCount(w);
    if(!n||!life.fish||seen.has(w.key)||weatherHash(x,z,237)>.14)continue;
    const seed=weatherHash(x>>3,z>>3,838),r=depth<3?.92:1.84;
    const band=w.zone==='trench'?Math.max(1,Math.round((top-eye[1])/15)):0;
    const cy=top+.49-Math.min(depth-1,band?band*15+seed*5-2:life.fish==='tuna'?4:life.fish==='eel'?depth-1:1);
    if(Math.abs(eye[1]-cy)>12)continue;
    seen.add(w.key);
    for(let i=0;i<Math.ceil(n*.6);i++){
      const a=t*(.54+.22*seed)+TAU*seed+i*.61,co=Math.cos(a),sn=Math.sin(a);
      const u=x+.5+r*co,v=z+.5+r*sn,h=cy+.082*Math.sin(a*5+i);
      const wet=q=>waterWell(Math.floor(u-q*sn),Math.floor(h),Math.floor(v+q*co));
      if(wet(-.53)&&wet(0)&&wet(.38))drawFish(g,t+i,life.fish,[u,h,v],-a-Math.PI/2,
        (band?1.02:life.fish==='tuna'?1.24:life.fish==='sardine'?.59:.79)*(1-i*.055));
    }
  }
}

// A ribbon hanging from the rod to a bobber at a fixed world coordinate.
// Its endpoints follow the hand and the local surface, not the aim cursor.
function drawRodLine(g,t,cam){
  if(!bobber||heldTool()!==bobber.id)return;
  const hit=rodReady(),{x,y,z}=bobber,angle=player.yaw;
  const tip=[x+.5,y+1+(hit?-.19:.07)+.047*Math.sin(t*(hit?23:4)),z+.5];
  const side=[Math.cos(angle),0,Math.sin(angle)],front=look(angle,player.pitch);
  const start=eyePos().map((v,i)=>v+side[i]*.32+front[i]*.59-(i===1?(cam.showAvatar ? .2 : .14):0));
  const tone=rgb(materials[bobber.id][1]);
  function path(u){
    return tip.map((v,i)=>mix(start[i],v,u)-(i===1?u*(1-u)*(hit ? .12 : .78):0));
  }
  for(let n=0;n<16;n++){
    const a=path(n/16),b=path((n+1)/16);
    const edge=(p,s)=>p.map((v,i)=>v+side[i]*.012*s);
    const points=[edge(a,-1),edge(a,1),edge(b,1),edge(b,-1)];
    g.quad(points,flat,tone);g.quad(points.reverse(),flat,tone);
  }
  g.cuboid(...tip,.18,.18,.18,'#f44030');
  g.cuboid(tip[0],tip[1]+.127,tip[2],.12,.094,.12,'#fffdd3');
  if(hit)for(let i=0;i<8;i++){
    const u=t*4+i*TAU/8;
    g.cuboid(tip[0]+.28*Math.sin(u),y+1.04+.11*Math.abs(Math.sin(u*3)),tip[2]+.28*Math.cos(u),.055,.074,.055,'#d8fafa');
  }
}
