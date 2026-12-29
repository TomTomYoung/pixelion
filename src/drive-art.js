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
    if(d.id===WHEEL){rim(g,0,.47,0,.435,0);return;}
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
    if(d.id===WHEEL||d.id===CART)wagonArt(g,d);
  }
}
