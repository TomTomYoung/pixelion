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
function wildlife(g,t,eye){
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
function outline(g,hit) {
  const {x,y,z}=hit;
  const size=.023;
  for(let j=0;j<3;j++) for(let u of [-1,1])for(let v of [-1,1]){
    const center=[x+.5,y+.5,z+.5],dims=[size,size,size];
    center[(j+1)%3]+=u*.502;center[(j+2)%3]+=v*.502;dims[j]=1.023;
    g.cuboid(...center,...dims,'#fffad6',0,1);
  }
}

// One model per occupied slot, even with several parent claims. Timber,
// glass and the fence slats below are visual details of the panel itself.
const detailMesh=new Mesh();
let meshedRevision=-1;
function panelBox(g,key,x,y,z,w,h,d,color,kind=0) {
  const [axis,...p]=gridParts(key),[u,v]=panelAxes[axis],size=[0,0,0];
  p[u]+=x;p[v]+=y;p[axis]+=z;
  size[u]=w;size[v]=h;size[axis]=d;
  g.cuboid(...p,...size,color,0,kind);
}
function panelModel(g,key,f) {
  const part=(...args)=>panelBox(g,key,...args);
  if(f.kind==='fence'){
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
  if(meshedRevision!==details.rev){
    const g=new Geometry();
    for(const [key,f] of details.panels)panelModel(g,key,f);
    for(const [key,line] of details.edges) {
      const [a,...p]=gridParts(key),dims=[.113,.113,.113];
      dims[a]=1;p[a]+=.5;
      g.cuboid(...p,...dims,frameColors[line.type]);
      for(const offset of [-.427,.427]){
        const band=[.125,.125,.125];band[a]=.044;
        g.cuboid(...shiftCell(p,a,offset),...band,line.type==='iron'?'#a8d4df':'#643530');
      }
    }
    for(const [key,point] of details.points){
      const p=gridParts(key).slice(1);
      g.cuboid(...p,.181,.181,.181,frameColors[point.type]);
      g.cuboid(...p,.113,.113,.202,point.type==='wood'?'#ffc257':'#bdf7f6');
    }
    detailMesh.update(g);meshedRevision=details.rev;
  }
  detailMesh.draw();
}
function markPanel(g,key){
  for(const offset of [0,1]){
    panelBox(g,key,.5,offset,0,1,.022,.138,'#ffe389',1);
    panelBox(g,key,offset,.5,0,.022,1,.138,'#ffe389',1);
  }
}
