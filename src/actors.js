'use strict';
function sails(g,t) {
  if(get(78,32,63)!==DARK) return;
  for(let i=0;i<4;i++){
    const a=i*Math.PI/2-.58+t*.24;
    function part(x,y,z,w,h,d,c){
      g.cuboid(78.5+x*Math.cos(a)-y*Math.sin(a),32.5+y*Math.cos(a)+x*Math.sin(a),64.5+z,w,h,d,c,a);
    }
    part(0,3.31,0,.22,6.7,.27,'#633739');
    part(.82,4.17,0,1.42,4.92,.12,'#fff6cb');
    part(1.57,4.17,.01,.13,5,.2,'#aa5a39');
    for(let j=0;j<6;j++)part(.74,1.72+j*.98,.06,1.79,.095,.16,'#bc7645');
    part(.82,6.27,.09,1.44,.42,.09,'#fa5436');
  }
  g.cuboid(78.5,32.5,64.64,1.28,1.28,.66,'#64363b',t*.24);
  g.cuboid(78.5,32.5,65.05,.71,.71,.28,'#ffbc43',t*.24);
}
const creatures=[[68,84],[72,75],[58,77],[81,67],[54,63],[75,92],[47,88],[56,86]];
function sprout(g,x,z,t,i) {
  const y=surface(Math.floor(x),Math.floor(z));
  if(!y || get(Math.floor(x),y,Math.floor(z))===WATER) return;
  const hop=Math.max(0,Math.sin(3*t+i*9))**5;
  const cy=y+.31+hop*.44;
  const part=(a,b,c,w,h,d,color,ang=0)=>g.cuboid(x+a,cy+b,z+c,w,h,d,color,ang);
  for(const s of [-1,1]){
    part(.15*s,-.25,.07,.15,.12,.27,'#e77f24');
    part(.33*s,0,0,.16,.28,.36,'#ffcf45',s*hop);
    part(.152*s,.053,.286,.067,.093,.04,'#342838');
    part(.226*s,-.04,.286,.09,.04,.04,'#fd9844');
    part(.079*s,.39,0,.22,.11,.12,'#6ec63c',.48*s);
  }
  part(0,0,0,.58,.52,.55,'#ffe352');
  part(0,-.13,.267,.42,.21,.048,'#fff3ba');
  part(0,-.01,.326,.139,.078,.122,'#fa842b');
}
// Shoals give the fishing cooldown a visible cue. Each group circles a
// fixed patch of water. A fish is hidden along obstructed parts of its path.
function shoals(g,t,eye){
  if(eye[1]>=0||eye[1]<-40||get(...eye.map(Math.floor))!==WATER||fishDelay>0)return;
  for(let u=6;u<N;u+=12)for(let v=6;v<N;v+=12){
    if(Math.hypot(eye[0]-u,eye[2]-v)>19)continue;
    const phase=t*.36+TAU*hash(u,v);
    const cy=-3.2-5*hash(v,u,3);
    const tone=hash(u,v,5)>.5?'#ff9b47':'#65e6e2';
    for(let j=0;j<5;j++){
      const a=phase+.27*j,r=3.5+1.75*hash(u,v,j),s=Math.sin(a),c=Math.cos(a);
      const x=u+c*r,z=v+s*r,y=cy+1.6*(hash(v,u,j)-.5)+.2*Math.sin(a*3);
      if(Math.hypot(x-eye[0],z-eye[2],y-eye[1])>15)continue;
      const wet=d=>get(Math.floor(x-s*d),Math.floor(y),Math.floor(z+c*d))===WATER;
      if(!wet(.37)||!wet(-.46)||!wet(0))continue;
      const start=g.v.length,k=.74+hash(v,u,8+j)*.48;
      g.cuboid(0,0,0,.52,.27,.18,tone,0,1);
      g.cuboid(.04,-.122,0,.37,.07,.15,'#fff5c3',0,1);
      g.cuboid(-.09,0,0,.075,.28,.19,'#27476a');
      g.cuboid(-.31,0,0,.14,.14,.11,tone,0,1);
      g.cuboid(-.42,0,0,.10,.29,.05,'#ffcd54',0,1);
      g.cuboid(.17,.05,0,.058,.06,.192,'#152638');
      for(let i=start;i<g.v.length;i+=9){
        const f=g.v[i],l=g.v[i+2]+Math.max(0,-f)*.32*Math.sin(8*t+j+3*f);
        g.v[i]=x-k*(s*f+c*l);g.v[i+1]=y+k*g.v[i+1];g.v[i+2]=z+k*(c*f-s*l);
      }
    }
  }
}
function wildlife(g,t,eye){
  shoals(g,t,eye);
  for(let i=0;i<creatures.length;i++) {
    const [x,z]=creatures[i];
    if(Math.hypot(x-eye[0],z-eye[2])<32) sprout(g,x+.5+.56*Math.sin(t*.49+i),z+.5+.46*Math.cos(t*.48),t,i);
  }
  for(let i=0;i<9;i++) {
    const a=t*.13+i*.65, x=67+Math.sin(a)*24,y=39+Math.sin(a*3)*1.7+i*.32,z=50+Math.cos(a)*13;
    for(let s of [-1,1]) g.cuboid(x+s*.34,y+.12,z,.83,.106,.26,'#373257',s*(.28+Math.sin(5*t+i)*.44));
  }
  for(let i=0;i<68;i++) {
    const x=54+hash(i,1)*10, z=80+hash(i,2)*9,y=26+(hash(i,3)*10+t*9.36)%10;
    g.cuboid(x+Math.sin(t*.85+i),y,z+Math.cos(t*.5+i),.095,.049,.098,'#ffb8cd',t+i);
  }
}
function outline(g,hit,color='#fffad6') {
  const {x,y,z}=hit;
  const size=.023;
  for(let j=0;j<3;j++) for(let u of [-1,1])for(let v of [-1,1]){
    const center=[x+.5,y+.5,z+.5],dims=[size,size,size];
    center[(j+1)%3]+=u*.502;center[(j+2)%3]+=v*.502;dims[j]=1.023;
    g.cuboid(...center,...dims,color,0,1);
  }
}

// One model per occupied slot, even with several parent claims. Timber,
// glass and the fence slats below are visual details of the panel itself.
const detailMesh=new Mesh();
let meshedRevision=-1,meshedSupply=-1;
function panelBox(g,key,x,y,z,w,h,d,color,kind=0) {
  const [axis,...p]=gridParts(key),[u,v]=panelAxes[axis],size=[0,0,0];
  p[u]+=x;p[v]+=y;p[axis]+=z;
  size[u]=w;size[v]=h;size[axis]=d;
  g.cuboid(...p,...size,color,0,kind);
}
// Only moving doors are drawn dynamically. Once still, the shared mesh owns them.
const movingGates=new Map();
function gateFraction(m,t){
  const u=clamp((t-m.start)/.27,0,1);
  return mix(m.from,m.to,u*u*(3-2*u));
}
function slideGate(key,f,t){
  const current=movingGates.get(key);
  const to=Number(f.pass.person);
  movingGates.set(key,{f,start:t,from:current?gateFraction(current,t):1-to,to});
}
function drawMovingGates(g,t){
  for(const [key,m] of movingGates){
    if(details.panels.get(key)!==m.f||t-m.start>=(m.hinged ? .4 : .27)||m.hinged&&!m.f.hinge){
      movingGates.delete(key);details.rev++;
    }else if(m.hinged){
      const u=clamp((t-m.start)/.4,0,1),start=g.v.length;
      panelModel(g,key,m.f);
      const angle=Math.PI*.5*(1-u*u*(3-2*u));
      for(let k=start;k<g.v.length;k+=9){
        const p=leafTurn(g.v.slice(k,k+3),m.base,m.f.hinge,angle);
        for(const a of axes)g.v[k+a]=p[a];
      }
    }else panelModel(g,key,m.f,gateFraction(m,t));
  }
}
function leafModel(g,key,h){
  const {span,axle,normal,dir}=leafAxes(h),base=leafRoot(key,h);
  const part=(r,u,n,w,d,t,c)=>{
    const p=base.slice(),s=[0,0,0];
    p[span]+=dir*(h.j+r);p[axle]+=h.i+u;p[normal]+=n;
    s[span]=w;s[axle]=d;s[normal]=t;
    g.cuboid(...p,...s,c);
  };
  const door=h.style==='door',gate=h.style==='sluice';
  for(let i=0;i<5;i++){
    const shade=(i+h.i)%2;
    const c=gate?(shade?'#22777f':'#318c90'):(shade?'#ba6332':'#d17d3d');
    if(door)part((i+.5)/5,.5,0,.198,.997,.089,c);
    else part(.5,(i+.5)/5,0,.997,.198,.115,c);
  }
  if(door){
    for(const u of [.08,.92])part(.5,u,0,.986,.112,.112,'#703f29');
    for(const r of [.07,.93])part(r,.5,0,.105,.88,.113,'#96502e');
    if(h.i===Math.floor((h.w-1)/2)){
      part(.78,.72,0,.16,.24,.14,'#393a43');
      part(.78,.72,0,.108,.118,.26,'#ffcc51');
      part(.78,.75,0,.109,.036,.265,'#fff7b2');
    }
  }else for(const u of [.09,.91])part(.5,u,0,1,.09,.144,gate?'#233c4c':'#854626');
  if(h.j===0){
    const steel=details.edges.get(spindle(base,h))?.type==='iron';
    for(const u of [.21,.79]){
      part(.18,u,0,.36,.077,.15,steel?'#445569':'#5c3629');
      part(.012,u,0,.143,.168,.151,steel?'#94bbcb':'#a07146');
      part(.305,u,0,.04,.04,.162,'#ffcf65');
    }
  }
}
function panelModel(g,key,f,opened=Number(f.pass.person)) {
  const part=(...args)=>panelBox(g,key,...args);
  if(f.hinge&&f.hinge.style!=='custom')leafModel(g,key,f.hinge);
  else if(f.kind==='net'||f.kind==='bone'){
    const bone=f.kind==='bone';
    for(let i=0;i<7;i++){
      const a=.035+.155*i;
      part(a,.5,0,bone?.076:.03,1,.048,bone?'#e7dabb':'#d0a167');
      if(!bone)part(.5,a,0,1,.03,.052,'#e3b57c');
    }
    if(bone)for(const y of [.25,.75])part(.5,y,0,1,.06,.068,'#935539');
  }else if(f.kind==='mirror'||f.kind==='tent'){
    const silver=f.kind==='mirror';
    part(.5,.5,0,1,1,.04,silver?'#99cde1':'#b86639');
    for(let i=0;i<8;i++){
      if(silver)part(.23+i*.065,.27+i*.065,0,.13,.065,.05,'#d6f9ff');
      else for(const y of [.04,.96])part(.07+.123*i,y,0,.067,.025,.056,'#ffcf72');
    }
  }else if(f.kind==='fence'){
    for(const h of [.25,.69]){
      part(.5,h,0,1,.13,.085,'#81412c');
      part(.5,h+.048,0,1,.025,.09,'#ffba67');
    }
    for(let i=0;i<5;i++){
      const x=(i+.5)/5;
      part(x,.465,0,.13,.9,.103,i%2?'#d78646':'#e89e53');
      part(x,.93,0,.091,.045,.088,'#ffd486');
      for(const h of [.25,.69])part(x,h,0,.039,.039,.117,'#573a36');
    }
  }else if(f.kind==='bars'){
    for(const x of [.06,.28,.5,.72,.94]){
      part(x,.5,0,.073,1,.079,'#34465c');
      part(x-.015,.5,0,.021,1,.088,'#9db6c6');
    }
    for(const y of [.16,.84]){
      part(.5,y,0,1,.092,.109,'#40566c');
      part(.5,y+.031,0,1,.019,.115,'#92b6cd');
      for(const x of [.06,.5,.94])part(x,y,0,.042,.042,.128,'#c7e5ee');
    }
  }else if(f.kind==='slider'){
    const width=.80-.68*opened;
    for(const x of [.05,.95]){
      part(x,.49,0,.10,.98,.132,'#164153');
      part(x,.51,0,.063,.87,.141,'#287e80');
      part(x,.95,0,.116,.065,.164,'#e89d40');
      part(x,.059,0,.11,.11,.154,'#36415d');
    }
    for(const y of [.16,.82])part(.09+width/2,y,0,width,.073,.099,'#97acb1');
    for(let i=0;i<=6;i++){
      const x=.096+i*width/6;
      part(x,.49,0,.018+.041*(1-opened),.8,.077,'#185062');
      part(x,.49,0,.012+.016*(1-opened),.79,.084,'#45bda3');
    }
    part(.09+width,.49,0,.07,.86,.119,'#f6ad4b');
    part(.09+width,.52,0,.081,.18,.154,'#172d46');
    part(.09+width,.53,0,.059,.096,.169,opened>.5?'#5bffbf':'#ff7346',1);
  }else if(f.kind==='board'){
    for(let i=0;i<6;i++){
      part(.5,(i+.5)/6,0,1,.1667,.075,i%2?'#ac5037':'#bd6542');
      part(.5,(i+.9)/6,0,1,.017,.079,'#ffac62');
    }
  }else{
    for(const h of [.04,.5,.96]){
      part(.5,h,0,1,.062,.08,'#74dbdc');
      part(h,.5,0,.062,1,.08,'#369bb1');
    }
    for(const x of [.22,.69])for(const y of [.26,.74]) {
      part(x,y,0,.042,.19,.022,'#cafffe');
      part(x+.055,y+.046,0,.04,.09,.022,'#a6e5ed');
    }
  }
  if(f.button){
    const [x,y]=f.button;
    part(x,y,0,.19,.23,.162,'#293d53');
    part(x,y,0,.141,.173,.177,'#e2e6cc');
    part(x,y+(f.pass.person?.025:-.025),0,.102,.087,.201,f.pass.person?'#47ff9d':'#ff7137',1);
  }
}
function drawBoundaries(){
  if(meshedRevision!==details.rev||meshedSupply!==supplyRevision){
    meshedSupply=supplyRevision;
    const g=new Geometry();
    for(const [key,f] of details.panels)if(!movingGates.has(key))panelModel(g,key,f);
    for(const [key,line] of details.edges) {
      const [a,...p]=gridParts(key),dims=[.113,.113,.113];
      dims[a]=1;p[a]+=.5;
      g.cuboid(...p,...dims,liveEdges.has(key)?'#ffd04e':frameColors[line.type],0,liveEdges.has(key)?1:0);
      if(line.type==='thread')for(let j=-4;j<=4;j++){
        const ring=[.151,.151,.151];ring[a]=.039;g.cuboid(...shiftCell(p,a,j*.095),...ring,'#445a71');
      }
      for(const offset of [-.427,.427]){
        const band=[.125,.125,.125];band[a]=.044;
        g.cuboid(...shiftCell(p,a,offset),...band,line.type==='iron'?'#a8d4df':'#643530');
      }
    }
    for(const [key,point] of details.points){
      const p=gridParts(key).slice(1);
      g.cuboid(...p,.181,.181,.181,livePins.has(key)?'#fff77b':frameColors[point.type],0,livePins.has(key)?1:0);
      if(point.type==='bolt'||point.type==='screw'){
        for(let a=0;a<3;a++){
          const size=[.038,.038,.038];size[a]=.19;size[(a+1)%3]=.138;
          g.cuboid(...p,...size,'#263448');
          if(point.type==='screw'){size[(a+1)%3]=.038;size[(a+2)%3]=.138;g.cuboid(...p,...size,'#263448');}
        }
      }else g.cuboid(...p,.113,.113,.202,point.type==='wood'?'#ffc257':'#bdf7f6');
    }
    detailMesh.update(g);meshedRevision=details.rev;
  }
  detailMesh.draw();
}
function previewPart(g,p){
  if(!p?.group)return;
  const tint=p.error?'#ff534e':p.merged?'#ffd760':'#42ffc6';
  if(p.group==='panels'){
    markPanel(g,p.key,tint);
    if(!p.error){
      for(const x of [.25,.5,.75])panelBox(g,p.key,x,.5,0,.012,.99,.1,tint,1);
      panelBox(g,p.key,.5,.5,0,1,.012,.1,tint,1);
    }
  }else if(p.group==='button'){
    panelBox(g,p.key,...p.uv,0,.18,.215,.215,tint,1);
    panelBox(g,p.key,...p.uv,0,.09,.125,.225,'#10304a');
  }else{
    const [a,...base]=gridParts(p.key);
    if(a===3)g.cuboid(...base,.231,.231,.231,tint,0,1);
    else{
      const size=[.144,.144,.144];size[a]=1;base[a]+=.5;
      g.cuboid(...base,...size,tint,0,1);
    }
  }
}
function markPanel(g,key,tint='#ffe389'){
  for(const offset of [0,1]){
    panelBox(g,key,.5,offset,0,1,.022,.138,tint,1);
    panelBox(g,key,offset,.5,0,.022,1,.138,tint,1);
  }
}

function toolModel(g,id){
  const pixels=toolPixels.get(id),unit=(id===COMPASS||isPart(id)) ? .024 : .043;
  const grip=id===COMPASS||isPart(id)?7.5:3;
  // Merge neighboring pixels of the same color into horizontal prisms.
  for(const [y,row] of pixels.entries()){
    for(let x=0;x<row.length;){
      const color=row[x];
      let end=x+1;
      while(end<row.length&&row[end]===color)end++;
      if(color){
        const u=(x+end-1)*.5-grip,v=(id===COMPASS?7.5:11)-y;
        g.cuboid(.45+u*unit,.708+v*unit,-.1,(end-x)*unit,unit,.067,color);
      }
      x=end;
    }
  }
}

// The fitting-room view and third-person camera pose the same model.
function kitColor(id,fallback){return id?materials[id][1]:fallback;}
function bladeModel(g,id,use){
  const d=equipment[id],c=materials[id][1],star=d.era==='星晶工学';
  const gold=star?'#ffe58e':'#ec9f37',shine=star?'#c8fffa':'#f4f4e2';
  const first=g.v.length,x=.40,y=.715,z=-.22;
  if(d.style==='spear'){
    const len=d.range*.29;
    g.cuboid(x,y+.32,z,.058,len+.76,.058,'#a0562e');
    const tip=y+.32+(len+.76)/2;
    for(const v of [-.075,.035])g.cuboid(x,tip+v,z,.081,.054,.08,gold);
    g.cuboid(x,tip-.03,z+.064,.054,.12,.16,'#ed4b37');
    for(let n=0;n<5;n++)g.cuboid(x,tip+.08+.057*n,z,.144-.026*n,.06,.066,c,0,+star);
    g.cuboid(x,tip+.15,z-.04,.027,.226,.023,shine);
  }else{
    const length=id===DAGGER?.39:d.range*.31;
    g.cuboid(x,y,z,.075,.38,.075,'#793f2a');
    g.cuboid(x,y-.18,z,.105,.093,.11,gold);
    g.cuboid(x,y+.18,z,.37,.067,.108,gold);
    g.cuboid(x,y+.18,z-.05,.094,.094,.053,c,.78);
    g.cuboid(x,y+.21+length/2,z,.119,length,.064,c,0,+star);
    g.cuboid(x+.054,y+.21+length/2,z-.015,.023,length,.052,shine);
    for(let j=0;j<3;j++)g.cuboid(x,y+.224+length+.031*j,z,.11-j*.033,.034,.054,c,0,+star);
    if(id===age.obsSword)for(let j=0;j<5;j++)g.cuboid(x-.07,y+.29+j*.135,z,.072,.081,.058,'#4a2679',.5);
  }
  const pike=d.style==='spear',angle=pike?.18:(.38-use*1.39);
  for(let i=first;i<g.v.length;i+=9){
    const dx=g.v[i]-x,dy=g.v[i+1]-y;
    g.v[i]=x+dx*Math.cos(angle)+dy*Math.sin(angle);
    g.v[i+1]=y+dy*Math.cos(angle)-dx*Math.sin(angle);
    g.v[i+2]-=pike?.38*use:.36*use;
  }
}
function shieldModel(g,id,guard){
  const d=equipment[id],c=materials[id][1],star=d.era==='星晶工学';
  const edge=star?'#ffc655':d.style==='board'?'#73391f':'#dba453';
  const x=-.49+guard*.19,y=.926+.1*guard,z=-.282-.145*guard;
  const height=d.style==='tower'?.99:.71;
  for(let i=-5;i<=5;i++){
    const t=i/5;
    const w=d.style==='round'?.72*Math.sqrt(1-.87*t*t):d.style==='kite'?.66*Math.min(1,1.25+t):d.style==='tower'?.68:.56;
    const b=y+t*height*.45;
    g.cuboid(x,b,z,w,height/10,.077,edge);
    if(Math.abs(i)<5)g.cuboid(x,b,z,w-.081,height/10,.089,c,0,+star);
  }
  if(d.style==='board'||d.style==='woven'){
    for(const a of [-.17,.17])g.cuboid(x+a,y,z-.049,.038,.61,.027,edge);
  }
  g.cuboid(x,y,z-.06,.228,.228,.08,edge,.785);
  g.cuboid(x,y,z-.109,.151,.151,.047,star?'#b6ffff':'#fff1c2',.785,+star);
}
function kitLeg(box,x,leg,foot){
  const cut=equipment[leg]?.style,style=equipment[foot]?.style;
  const pants=kitColor(leg,'#304160'),shoe=kitColor(foot,'#85442b');
  const w=cut==='wide'?.246:.217;
  box(x,.45,0,w,.45,.225,pants);
  if(cut==='wrap')box(x,.536,0,.252,.29,.321,pants);
  if(cut==='short'||cut==='wrap')box(x,.285,0,.216,.16,.23,'#ffaf77');
  if(cut==='wide'||cut==='chaps'||cut==='pants')box(x*1.84,.48,0,.021,.305,.18,cut==='chaps'?'#eaa65f':'#394371');
  if(cut==='navy')for(const y of [.33,.385])box(x,y,0,.222,.023,.234,'#fff4d3');
  if(cut==='festival')for(const dx of [-.061,.048])box(x+dx,.46,0,.018,.39,.229,'#9d99c0');
  if(cut==='cargo'){
    box(x*1.42,.492,0,.165,.16,.265,'#526682');
    box(x*1.42,.54,0,.17,.019,.28,'#67ebef');
  }
  const tall=!foot||['boots','plate','spring','orbit'].includes(style);
  box(x,.206,0,.221,.21,.237,tall?shoe:cut==='short'||cut==='wrap'?'#ffb67f':pants);
  if(tall)box(x,.289,0,.23,.048,.246,style==='plate'?'#dae7ed':'#de9848');
  const thin=style==='geta'||style==='sandal',fin=style==='fins';
  box(x,.118,-.035,.231,.155,.305,thin?'#ffb784':shoe);
  box(x,.053,-.042,.236,.072,.33,foot?shoe:'#352638');
  if(style==='deck')box(x,.06,-.04,.24,.053,.339,'#fff4cd');
  if(style==='tabi'){
    box(x,.069,-.04,.24,.078,.34,'#a96b36');
    box(x,.156,-.125,.239,.065,.041,'#cc3627');
  }
  if(style==='orbit')for(const y of [.069,.259])box(x,y,-.039,.237,.036,.345,'#5dfafa');
  if(thin)box(x,.153,-.124,.238,.1,.062,shoe);
  if(style==='plate'||style==='shoe')box(x,.147,-.173,.235,.084,.083,'#d4e4f5');
  if(style==='spring')for(let n=0;n<3;n++)box(x,.092+n*.06,.106,.22,.029,.061,'#ffde81');
  if(fin)box(x,.055,-.27,.239,.061,.404,shoe);
  for(const offset of (style==='geta'?[-.14,.07]:[0]))box(x,.022,offset,.233,.044,style==='geta'?.056:.309,'#342538');
}
function dressedTorso(box,top,armor){
  const style=equipment[top]?.style,shirt=kitColor(top,'#177988');
  box(0,.94,0,.493,.61,.309,shirt);
  box(0,1.18,0,.501,.18,.32,top?shirt:'#fff3cb');
  box(0,.654,0,.544,.155,.352,top?shirt:'#155166');
  if(style==='sailor'){
    box(0,1.164,0,.506,.158,.34,'#27457c');
    box(0,.871,0,.504,.045,.319,'#27457c');
    box(0,1.069,-.179,.083,.187,.031,'#dc3a2c');
    box(0,1.131,-.194,.136,.061,.021,'#ff6552');
  }else if(style==='happi'){
    for(const s of [-1,1])box(.09*s,1.039,-.165,.079,.46,.038,'#302538');
    box(0,.846,0,.516,.069,.348,'#fff0ce');
    for(const h of [.139,.04])box(0,1.046,.168,h,.18-h,.023,'#ffe4a3');
  }else if(style==='pilot'){
    box(0,1.105,0,.502,.06,.346,'#4ae0eb');
    box(0,.995,-.169,.04,.459,.018,'#112540');
    box(-.085,1.017,-.176,.079,.061,.023,'#ffb14e');
  }else if(style==='robe'||style==='tunic'){
    for(const s of [-1,1])box(s*.072,1.095,-.166,.05,.35,.04,'#ffe4be',s*.64);
  }else if(top)box(0,1,0,.035,.485,.322,style==='wet'?'#50f8e8':'#f2c899');
  if(armor){
    const plate=equipment[armor].style,col=materials[armor][1];
    box(0,.989,0,.529,.468,.361,col);
    if(['scale','mail','lamellar','quilt'].includes(plate)){
      const n=plate==='mail'?7:4;
      for(let j=0;j<n;j++)for(let i=0;i<4;i++){
        const x=(j-1.5)*.121;
        box(x,.85+i*.092,-.188,.111,.08,.027,(i+j)%2?col:'#d3c399');
      }
    }else{
      for(const s of [-1,1])box(.116*s,1.058,-.196,.196,.26,.068,col,.15*s);
      box(0,1.045,-.246,.132,.132,.029,plate==='star'?'#75ffff':'#ffd574',.785);
    }
    for(const s of [-1,1])box(s*.321,1.199,0,.208,.158,.368,col,-s*.18);
  }
  box(0,.778,0,.546,.086,.393,'#53313a');
  box(0,.778,-.202,.108,.078,.026,'#edb346');
}

// Local +Z faces the camera. Pose each rigid segment at its joint, then rotate
// the entire explorer around the feet. The model never enters the voxel grid.
function explorer(g,t,stride,walking,swingAge,portrait=false,look=wearing){
  const start=g.v.length,box=(...args)=>g.cuboid(...args);
  const pose=portrait?{x:0,y:0,z:0,fly:false,grounded:true,yaw:0,pitch:0}:player;
  const sitting=!portrait&&inChair();
  const {fly,grounded,pitch}=pose,yaw=sitting?(seated.turn+2)*Math.PI/2:pose.yaw;
  const top=look('top'),armor=look('armor'),shield=look('shield'),hand=look('hand');
  const guard=portrait?0:Math.sin(guardFlash/.32*Math.PI);
  const swing=Math.sin(stride)*walking,air=!grounded&&!fly;
  const bob=Math.abs(Math.sin(stride))*.045*walking+Math.sin(t*3.7)*.007;
  const use=swingAge<.29?Math.sin(Math.PI*swingAge/.29):0;
  function bend(first,y,z,angle){
    const c=Math.cos(angle),s=Math.sin(angle);
    for(let i=first;i<g.v.length;i+=9){
      const dy=g.v[i+1]-y,dz=g.v[i+2]-z;
      g.v[i+1]=y+dy*c-dz*s;g.v[i+2]=z+dy*s+dz*c;
    }
  }
  for(const side of [-1,1]){
    const first=g.v.length,x=.123*side;
    if(sitting){
      const pants=kitColor(look('bottom'),'#304160'),boot=kitColor(look('feet'),'#85442b');
      box(x,.61,-.17,.218,.215,.51,pants);
      box(x,.435,-.345,.204,.346,.219,pants);
      box(x,.208,-.395,.223,.17,.322,boot);
      box(x,.145,-.4,.235,.054,.342,'#352638');
    }else{
      kitLeg(box,x,look('bottom'),look('feet'));
      bend(first,.65,0,fly?-.64+side*.13:air?side*.42:side*swing*.66);
    }
  }
  const bodyStart=g.v.length;
  dressedTorso(box,top,armor);
  for(const s of [-1,1]){
    box(s*.153,1.104,0,.063,.313,.353,'#74382c');
    const arm=g.v.length,x=.356*s;
    box(x,1.076,0,.202,.291,.255,top&&equipment[top].style!=='vest'?kitColor(top):'#ffebbd');
    box(x,.949,0,.214,.072,.265,armor?kitColor(armor):kitColor(top,'#1c8d91'));
    const cuff={sailor:'#254878',happi:'#ffdda2',pilot:'#41eff9'}[equipment[top]?.style];
    if(cuff&&!armor)box(x,.957,0,.22,.048,.271,cuff);
    box(x,.822,0,.166,.19,.19,'#fcad72');
    box(x,.716,0,.193,.139,.21,'#65353a');
    box(x,.77,0,.197,.041,.216,'#eba236');
    if(s<0&&shield)shieldModel(g,shield,guard);
    if(s>0&&hand)bladeModel(g,hand,use);
    else if(s>0&&!portrait&&(free||inventory[belt[chosen]])){
      const id=belt[chosen];
      if(isTool(id)||isPart(id))toolModel(g,id);
      else faces.forEach(([n,u,v,shade],f)=>{
        const points=corners.map(([a,b])=>[.42,.64,-.18].map((q,i)=>q+.137*(n[i]+u[i]*a+v[i]*b)));
        g.quad(points,tileFor(id,f),[shade,shade,shade],lightSource(id)?1:0);
      });
    }
    bend(arm,1.19,0,(fly?.58:air?.39:-s*swing*.52)+(s>0?(hand?(equipment[hand].style==='spear'?.36+1.18*use:.18+.71*use):.22+use*1.25):shield?.12+guard*.25:0));
    if(fly){
      const flap=.29+.12*Math.sin(t*4.5);
      for(let i=0;i<4;i++){
        const span=.88-.14*i;
        box(s*(.19+span*.5),1.09+span*.5*flap-.094*i,.275,span,.107,.065,
          ['#764632','#ffd35c','#fff4c8','#43cfbc'][i],s*flap);
      }
    }
  }
  if(!armor){
  // Leather pack, brass catches and a cyan star inlaid in the flap.
  box(0,.948,.233,.434,.469,.176,'#643331');
  box(0,.96,.279,.393,.388,.124,'#bd622d');
  box(0,1.063,.29,.429,.164,.14,'#f19d3d');
  box(0,.968,.35,.398,.044,.035,'#703933');
  for(const s of [-1,1]){
    box(s*.13,.885,.351,.058,.211,.034,'#813739');
    box(s*.13,.928,.376,.062,.053,.023,'#ffdd72');
  }
  box(0,1.047,.37,.138,.138,.031,'#593042',Math.PI/4);
  box(0,1.047,.395,.09,.09,.026,'#4ffff5',Math.PI/4,1);
  }else{
    box(0,.983,.19,.213,.213,.035,materials[armor][1],.785);
    box(0,1,.218,.138,.138,.033,armor===age.starArmor?'#8ffffa':'#ffcf65',.785);
  }
  box(0,1.246,.012,.564,.113,.406,'#f46527');
  box(0,1.285,.017,.578,.064,.422,'#ffb32a');
  box(-.206,1.12,.24,.129,.265,.056,'#ff8024',-.31);
  const head=g.v.length;
  box(0,1.514,-.035,.486,.411,.441,'#ffbf88');
  box(0,1.58,.098,.546,.389,.36,'#143774');
  box(0,1.703,0,.574,.184,.539,'#295aa9');
  box(-.024,1.794,0,.477,.058,.437,'#3275c3');
  for(const s of [-1,1]){
    box(s*.243,1.548,-.008,.094,.329,.436,'#215297');
    box(s*.11,1.497,-.26,.062,.085,.02,'#183858');
    box(s*.213,1.592,-.231,.119,.204,.106,'#1d5092');
  }
  for(let i=-2;i<=2;i++){
    const h=[.313,.344,.291,.32,.282][i+2];
    box(i*.107,1.7-h*.5,.278,.103,h,.045,i%2?'#1e488d':'#24519e');
    box(i*.107,1.652,.306,.098,.042,.015,i%2?'#377dc8':'#4189d4');
  }
  bend(head,1.45,0,pitch*.38);
  const c=Math.cos(yaw),s=Math.sin(yaw);
  for(let i=start;i<g.v.length;i+=9){
    const x=g.v[i],z=g.v[i+2];
    g.v[i]=pose.x+c*x-s*z;
    g.v[i+1]+=pose.y+(sitting?-1.1:0)+(i>=bodyStart?bob:0);
    g.v[i+2]=pose.z+s*x+c*z;
  }
}
