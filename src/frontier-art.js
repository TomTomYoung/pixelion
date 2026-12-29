'use strict';
// Rotate a local group about the vertical axis without distorting the model.
function atYaw(g,pos,yaw,build){
  const start=g.v.length,c=Math.cos(yaw),s=Math.sin(yaw);
  build();
  for(let i=start;i<g.v.length;i+=9){
    const x=g.v[i],z=g.v[i+2];
    g.v[i]=pos[0]+x*c+z*s;g.v[i+1]+=pos[1];g.v[i+2]=pos[2]+z*c-x*s;
  }
}
function missileArt(g,a,stuck){
  const [x,y,z]=a.v,pitch=Math.atan2(y,Math.hypot(x,z)),c=Math.cos(pitch),s=Math.sin(pitch);
  atYaw(g,a.p,Math.atan2(-z,x),()=>{
    const along=(u,w,h,color,lit=0)=>g.cuboid(-u*c,-u*s,0,w,h,h,color,pitch,lit);
    const light=[FIRE_ARROW,LIGHT_ARROW,ICE_ARROW].includes(a.id);
    along(.37,.66,.038,'#a66b36');along(.668,.158,.077,'#ffefc9');
    along(.09,.176,.091,materials[a.id][1],+light);along(.54,.073,.055,materials[a.id][1]);
    if(!stuck)along(.84,.3,.022,'#fff5b4',1);
    if(light)along(.025,.11,.116,a.id===FIRE_ARROW?'#ffb225':materials[a.id][1],1);
  });
}
function animalArt(g,a,t){
  const bird=a.species===4,turtle=a.species===5,deer=!a.species,cow=a.species===3,pig=a.species===1;
  const color=gameSpecies[a.species][2],height=turtle?.22:bird?.34:.6;
  const step=a.to?Math.sin(a.phase):0;
  atYaw(g,[a.x,a.y,a.z],a.yaw,()=>{
    const part=(...args)=>g.cuboid(...args);
    for(const side of [-1,1]){
      for(const front of [-1,1])if(!bird||front>0){
        const w=bird?.06:turtle?.11:.125;
        part(side*(bird?.09:.195),height*.42+Math.max(0,side*front*step)*.096,
          (bird?0:front*.23)+side*front*step*.11,w,height*.84,w,bird?'#ef9f2c':turtle?'#568c42':'#623d32');
      }
    }
    const y=height+.044*Math.abs(step),head=y+(deer?.38:bird?.16:turtle?0:.14),z=bird?.16:.388;
    part(0,y,0,bird?.35:.55,bird?.31:turtle?.31:.46,bird?.43:.73,color);
    if(cow)part(0,y,.026,.57,.471,.224,'#fbf0db');
    if(turtle)part(0,y+.15,0,.46,.14,.51,'#3a7144');
    if(deer)part(0,y+.2,.28,.23,.48,.23,color);
    const w=bird?.26:turtle?.23:.353;
    part(0,head,z,w,w,w,color);
    part(0,head-.045,z+w*.53,w*.68,w*.4,.127,bird?'#ffc345':pig?'#ee8678':turtle?'#81ba49':'#c79061');
    for(const s of [-1,1]){
      part(w*.312*s,head+.022,z+w*.5,.048,.062,.03,'#191930');
      if(bird)part(.187*s,y,.02,.109,.14,.251,'#98d4f6',s*.25);
      if(deer||cow){
        part(.13*s,head+.234,z,.05,.21,.05,'#f4d1a0',-s*.36);
        if(deer)part(.209*s,head+.306,z,.14,.055,.05,'#f4d1a0',s*.32);
      }
      if(!turtle&&!bird)part(.18*s,head+.135,z-.08,.118,.145,.11,color,-s*.55);
    }
  });
}
function frontierArt(g,t,eye){
  for(const a of flights)missileArt(g,a,false);
  for(const a of landed)missileArt(g,a,true);
  for(const a of herd)if(!a.gone&&Math.hypot(a.x-eye[0],a.z-eye[2])<38)animalArt(g,a,t);
  for(const b of burning.values()){
    if(Math.hypot(b.x-eye[0],b.y-eye[1],b.z-eye[2])>40)continue;
    for(let i=0;i<5;i++){
      const u=t*8+i*5,h=.4+.3*Math.sin(u),x=b.x+.5+.4*Math.cos(i*1.26),z=b.z+.5+.4*Math.sin(i*1.26);
      g.cuboid(x,b.y+.96+h*.5,z,.24,h,.22,'#ff6820',.15*Math.cos(u),1);
      g.cuboid(x,b.y+1.04,z,.27,h*.45,.26,'#ffda51',0,1);
      g.cuboid(x,b.y+1.6+(t*.8+i/5)%1,z,.13,.15,.13,'#69544e',u);
    }
  }
  for(const d of devices.values()){
    const x=d.x+.5,y=d.y+1,z=d.z+.5;
    if(Math.hypot(eye[0]-x,eye[1]-y,eye[2]-z)>36)continue;
    if(fires.has(d.key)){
      for(let i=0;i<4;i++){
        const h=.26+.16*Math.sin(9*t+i);
        g.cuboid(x+.165*Math.cos(i*4),y+h/2,z+.14*Math.sin(i*4),.17,h,.21,i%2?'#ff7132':'#ffcd46',.12*Math.cos(t*7+i),1);
        g.cuboid(x+.14*Math.sin(t*4+i),y+.36+(t*.69+i*.25)%1,z,.039,.062,.04,'#ffb633',0,1);
      }
    }
    if(d.id===WIND||d.id===WATERWHEEL){
      g.cuboid(x,y+.42,z,.13,.854,.13,'#673821');
      for(let i=0;i<4;i++){
        const a=i*Math.PI/2+(activePower(d)?t*1.6:0);
        g.cuboid(x+.275*Math.cos(a),y+.52+.275*Math.sin(a),z+.13,.42,.12,.08,d.id===WIND?'#fdf5dc':'#ad653c',a);
      }
    }
  }
}
