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
