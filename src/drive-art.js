'use strict';
// Local XY wheel, Z axle. Rim segments and spokes rotate with distance travelled.
function rim(g,x,y,z,r,angle){
  const box=(a,b,w,h,c,t)=>g.cuboid(x+a,y+b,z,w,h,.096,c,t);
  for(let i=0;i<12;i++){
    const t=angle+i*Math.PI/6;
    box(Math.cos(t)*r,Math.sin(t)*r,.063,r*.56,i%2?'#71422a':'#834927',t);
    if(i<3)box(0,0,r*2,.045,'#e8b462',angle+i*Math.PI/3);
  }
  g.cuboid(x,y,z,.114,.114,.14,'#ffcc77',angle);
}
function wagonArt(g,d){
  const h=hauling?.key===d.key?hauling:null,back=h?.duration?h.delay/h.duration:0;
  const pos=[d.x,d.y,d.z].map((v,i)=>v+(back?(h.start[i]-v)*back:0)+(i===1?0:.5));
  atYaw(g,pos,h?.yaw||0,()=>{
    const plank=(x,y,z,w,l,b,c)=>g.cuboid(x,y,z,w,l,b,c);
    plank(0,.35,0,.92,.13,.67,'#75442c');
    plank(0,.25,0,.1,.1,.94,'#473434');
    for(const s of [-1,1]){
      rim(g,0,.25,s*.413,.22,(d.angle||0)-back/.22);
      for(const y of [.5,.686]){
        plank(0,y,s*.306,.93,.144,.076,'#dc903f');
        plank(s*.42,y,0,.088,.144,.6,'#b16a33');
      }
      for(const t of [-1,1])plank(t*.36,.587,s*.35,.074,.48,.042,'#4f5761');
    }
    if(boxTotal(d.key))plank(0,.61,0,.64,.43,.49,'#e3b967');
    if(h)plank(-.55,.32,0,.55,.082,.09,'#fade8e');
  });
}
function driveArt(g,eye){
  for(const d of devices.values()){
    if(Math.hypot(d.x-eye[0],d.y-eye[1],d.z-eye[2])>44)continue;
    if(d.id===CART)wagonArt(g,d);
    if(rotary(d.id))rotaryArt(g,d);
  }
}
// Build along local +Z, then map the right-handed frame onto the chosen world axis.
function rotaryArt(g,d){
  const begin=g.v.length,t=d.angle;
  g.cuboid(0,0,0,.178,.178,1,'#ab693a',t);
  g.cuboid(.089*Math.cos(t),.089*Math.sin(t),0,.031,.06,.98,'#f4c863',t);
  for(const s of [-1,1]){
    g.cuboid(0,0,s*.402,.256,.256,.12,'#455b70',t);
    g.cuboid(.133*Math.cos(t),.133*Math.sin(t),s*.402,.05,.071,.14,d.jam?'#ff5745':d.rpm?'#56ffd3':'#b5c1c4',t,1);
  }
  if(gearTeeth(d.id))gearArt(g,d);
  if(d.id===WHEEL){
    rim(g,0,0,0,.425,t);
    g.cuboid(.31*Math.cos(t),.31*Math.sin(t),.1,.09,.09,.24,'#f6a530',t);
  }
  for(let i=begin;i<g.v.length;i+=9){
    const [x,y,z]=[g.v[i],g.v[i+1],g.v[i+2]];
    const v=d.axis===0?[z,y,-x]:d.axis===1?[x,z,-y]:[x,y,z];
    g.v[i]=d.x+.5+v[0];g.v[i+1]=d.y+.5+v[1];g.v[i+2]=d.z+.5+v[2];
  }
}
function gearArt(g,d){
  const teeth=gearTeeth(d.id),r=teeth/36,t=d.angle+(teeth===24?Math.PI/24:0);
  const metal=d.jam?'#d56345':teeth===24?'#e5ae4a':'#cf7242';
  for(let i=0;i<teeth;i++){
    const a=t+i*2*Math.PI/teeth,c=Math.cos(a),s=Math.sin(a);
    g.cuboid((r-.085)*c,(r-.085)*s,0,.093,(r-.077)*6.5/teeth,.22,metal,a);
    g.cuboid(r*c,r*s,0,.095,.071,.19,i?metal:'#fff4cb',a);
  }
  for(let i=0;i<3;i++)g.cuboid(0,0,0,r*2-.18,.083,.13,'#aa6739',t+i*Math.PI/3);
  g.cuboid(0,0,0,.27,.27,.24,metal,t);
}
