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
    if(a.cannon){
      along(.185,.35,.09,materials[a.id][1],1);along(0,.218,.226,'#283946');
      along(-.04,.072,.235,materials[a.id][1],1);return;
    }
    if(a.gun){
      along(.21,.38,.034,materials[a.id][1],1);along(0,.1,.066,'#fff6ca',1);return;
    }
    const light=!!fieldAmmo[a.id]||[FIRE_ARROW,LIGHT_ARROW,ICE_ARROW].includes(a.id);
    along(.37,.66,.038,'#a66b36');along(.668,.158,.077,'#ffefc9');
    along(.09,.176,.091,materials[a.id][1],+light);along(.54,.073,.055,materials[a.id][1]);
    if(!stuck)along(.84,.3,.022,'#fff5b4',1);
    if(light)along(.025,.11,.116,a.id===FIRE_ARROW?'#ffb225':materials[a.id][1],1);
  });
}
function animalArt(g,a,t){
  const horse=a.species===7,canine=[6,9].includes(a.species),bird=[4,10].includes(a.species),turtle=a.species===5,deer=!a.species,cow=a.species===3,pig=[1,8].includes(a.species);
  const color=gameSpecies[a.species][2],height=horse?.76:turtle?.22:bird?.34:.6;
  const step=a.to?Math.sin(a.phase):0;
  if(a.counter){
    const h=a.y+1.39+Math.sin(22*t)*.045;
    g.cuboid(a.x,h,a.z,.12,.3,.12,'#ff502f',0,1);
    g.cuboid(a.x,h-.25,a.z,.12,.12,.12,'#fff298',0,1);
  }
  atYaw(g,[a.x,a.y,a.z],a.yaw,()=>{
    const part=(...args)=>g.cuboid(...args.map((v,i)=>i<6?v*(a.growth?.66:1)*(a.sleeping&&(i===1||i===4)?.6:1):v));
    if(a.bond)part(0,height+.035,.24,bird?.3:.43,bird?.11:.4,.1,'#1abbab');
    if(canine||horse){
      part(0,height+.06,-.43,.12,.31,.15,canine?'#f0e0ca':'#422c33');
      part(0,height+.25,.24,.25,horse?.56:.31,.27,color);
    }
    if(horse)part(0,height+.39,.1,.16,.52,.13,'#402731');
    if(a.species===10)part(0,height+.31,.17,.1,.12,.16,'#ef4831');
    if(a.species===1)for(const s of [-1,1])part(s*.13,height+.12,.587,.052,.16,.053,'#ffe4a7',-s*.19);
    for(const side of [-1,1]){
      for(const front of [-1,1])if(!bird||front>0){
        const w=bird?.06:turtle?.11:.125;
        part(side*(bird?.09:.195),height*.42+Math.max(0,side*front*step)*.096,
          (bird?0:front*.23)+side*front*step*.11,w,height*.84,w,bird?'#ef9f2c':turtle?'#568c42':'#623d32');
      }
    }
    const y=height+.044*Math.abs(step),head=y+(horse?.52:deer?.38:bird?.16:turtle?0:.14),z=bird?.16:.388;
    part(0,y,0,bird?.35:.55,bird?.31:turtle?.31:.46,bird?.43:.73,color);
    if(a.bond&&!bird)part(0,y+.02,.24,.569,.481,.09,'#1abbab');
    if(cow)part(0,y,.026,.57,.471,.224,'#fbf0db');
    if(turtle)part(0,y+.15,0,.46,.14,.51,'#3a7144');
    if(deer)part(0,y+.2,.28,.23,.48,.23,color);
    const w=bird?.26:turtle?.23:.353;
    part(0,head,z,w,w,w,color);
    part(0,head-.045,z+w*.53,w*.68,w*.4,.127,bird?'#ffc345':pig?'#ee8678':turtle?'#81ba49':'#c79061');
    for(const s of [-1,1]){
      part(w*.312*s,head+.022,z+w*.5,.048,.062,.03,'#191930');
      if(bird)part(.187*s,y,.02,.109,.14,.251,a.species===10?'#ddaf87':'#98d4f6',s*.25);
      if(deer||cow){
        part(.13*s,head+.234,z,.05,.21,.05,'#f4d1a0',-s*.36);
        if(deer)part(.209*s,head+.306,z,.14,.055,.05,'#f4d1a0',s*.32);
      }
      if(!turtle&&!bird)part(.18*s,head+.135,z-.08,.118,.145,.11,color,-s*.55);
    }
  });
}
// The crop is rooted on a single soil face. Stems, leaves and fruit grow in place.
function cropArt(g,t,c){
  const kind=plant[c.id],p=c.age/kind.seconds,color=materials[c.id][1];
  const x=c.x+.5,y=c.y+1,z=c.z+.5,h=.12+.56*p;
  const fruit=p>=1?color:'#76ad47',leaf=p>=1?'#77bf40':'#4da64f';
  const box=(a,b,d,w,v,l,tone,angle=0)=>g.cuboid(x+a,y+b,z+d,w,v,l,tone,angle);
  const stem=(a,d,H,w=.046)=>box(a,H/2,d,w,H,w,'#619936');
  if(kind.shape==='tree'||kind.shape==='bush'){
    const tree=kind.shape==='tree';
    box(0,h*.5,0,.1,h,.1,'#744430');
    box(0,h*.86,0,.25+p*.35,h*.47,.25+p*.35,leaf);
    box(0,h*1.12,0,.19+p*.25,h*.38,.19+p*.25,'#40964a');
    if(p>.6)for(let i=0;i<7;i++)box(.31*Math.cos(i*2),h*(.8+i%2*.2),.31*Math.sin(i*2),.093,tree?.16:.096,.093,fruit);
  }else for(let i=0;i<4;i++){
    const a=i%2?.21:-.21,d=i>1?.21:-.21,H=h*(1-.08*i);
    stem(a,d,H,kind.shape==='cane'?.1:.046);
    for(const s of [-1,1])box(a+.08*s,H*.63+s*.05,d,.18,.046,.11,leaf,s*.57);
    if(p<.43)continue;
    if(kind.shape==='grain'){
      for(let j=0;j<4;j++)box(a+(j%2?.03:-.03),H+j*.045,d,.08,.065,.09,fruit);
    }else if(kind.shape==='root')box(a,.08,d,.21,.16,.24,fruit);
    else if(kind.shape==='cane')for(let j=1;j<=3;j++)box(a,H*j/3,d,.12,.055,.12,fruit);
    else if(kind.shape==='cob')box(a+.04,H*.85,d,.135,.26,.15,fruit,.22);
    else for(let j=0;j<3;j++)box(a+.055,H-j*.085,d,.09,.093,.09,fruit);
  }
  if(c.pollinated&&p<1)for(const side of [-1,1])
    box(side*.065,h+.22,.08,.075,.075,.075,'#ffcf31',.7);
  if(p>=1)box(0,.94+.035*Math.sin(t*3),0,.095,.095,.095,'#ffe57c',.75);
}
function frontierArt(g,t,eye){
  natureArt(g,t,eye);
  driveArt(g,eye);
  for(const c of crops.values())if(Math.hypot(c.x-eye[0],c.y-eye[1],c.z-eye[2])<36)cropArt(g,t,c);
  for(const mark of fireflyMarks){
    const [x,y,z]=mark.p;
    if(Math.hypot(x-eye[0],z-eye[2])>46)continue;
    const fade=Math.min(1,mark.life/2);
    for(let i=0;i<8;i++){
      const a=t*1.6+i*2.4,r=i?.17+.08*Math.cos(a*2):0;
      const w=fade*(i?.044+.016*Math.sin(a*4):.14);
      g.cuboid(x+r*Math.cos(a),y+.14+r*Math.sin(a*1.6),z+r*Math.sin(a),w,w,w,
        i%2?'#d3ff67':'#fff9bc',a,1);
    }
  }
  for(const ring of fieldRings){
    const [x,y,z]=ring.p,u=1-ring.life/.7,r=ring.r*(1-(1-u)**3);
    const count=Math.min(64,Math.ceil(12+ring.r*6));
    for(let i=0;i<count;i++){
      const a=TAU*i/count,w=(.06+ring.r*.012)*(1-u*u);
      g.cuboid(x+r*Math.cos(a),y+.05+.12*Math.sin(u*Math.PI),z+r*Math.sin(a),w,w,w,
        i%4?materials[ring.id][1]:'#fffcdf',a,1);
    }
  }
  for(const spark of sparks){
    const [x,y,z]=spark.p,u=1-spark.life/.32,r=spark.size*u;
    for(let j=0;j<9;j++){
      const a=j*2.4,w=(1-u)*(.039+spark.size*.113);
      g.cuboid(x+r*Math.cos(a),y+r*Math.sin(a)-r*u*.34,z+r*Math.sin(j*3.57),w,w,w,
        j%3?materials[spark.id][1]:'#fff8d8',u*3,1);
    }
  }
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
    if(isCannon(d.id))pieceArt(g,d);
    if([TATARA,FORGE,KILN].includes(d.id))hearthArt(g,d,t);
    if(d.id===EAF)arcArt(g,d,t);
    if(d.id===CONVERTER)converterArt(g,d,t);
    if(d.id===BLAST)blastArt(g,d,t);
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
function blastArt(g,d,t){
  const hot=heatSource(d),color=hot?'#ff9b37':'#442e32';
  atYaw(g,[d.x+.5,d.y,d.z+.5],0,()=>{
    const box=(x,y,z,w,h,l,c,lit=0)=>g.cuboid(x,y,z,w,h,l,c,0,lit);
    box(0,.08,0,.98,.16,.96,'#463b40');
    for(let i=0;i<5;i++){
      const size=.8-i*.098;
      box(0,.225+.159*i,0,size,.17,size,i%2?'#b05d42':'#994932');
      box(0,.28+.159*i,0,size+.044,.041,size+.044,'#3d4556');
    }
    for(const s of [-1,1]){
      box(.42*s,.55,0,.108,.817,.126,'#788597');
      box(.3*s,.89,0,.27,.097,.126,'#5e6a7e');
      box(0,.202,.413*s,.277,.084,.042,color,hot?1:0);
      if(hot)box(0,.12,.448*s,.156+.04*Math.sin(t*7),.125,.055,color,1);
    }
  });
}
function converterArt(g,d,t){
  const hot=heatSource(d),h=furnaceState(d),blowing=hot&&(h.air||airSource(d));
  const a=h.ready&&!h.left?.35:0,x=d.x+.5,y=d.y+.47,z=d.z+.5;
  for(const s of [-1,1]){
    g.cuboid(x,y-.22,z+s*.394,.148,.54,.151,'#46576b');
    g.cuboid(x,y-.417,z+s*.394,.85,.105,.204,'#374456');
  }
  g.cuboid(x,y,z,.194,.194,.949,'#d49d52',a);
  const level=(dy,w,height,color,lit=0)=>g.cuboid(x-dy*Math.sin(a),y+dy*Math.cos(a),z,w,height,w,color,a,lit);
  level(-.24,.485,.154,'#475364');level(-.013,.63,.375,'#64808d');
  level(.15,.525,.135,'#495865');level(.267,.42,.126,'#708698');
  level(.34,.34,.03,hot?'#ff8924':'#251e2b',hot?1:0);
  if(blowing)g.cuboid(x,y+.405+.012*Math.sin(15*t),z,.095,.224,.095,'#c4d5dc');
}
function arcArt(g,d,t){
  const on=heatSource(d),x=d.x+.5,y=d.y,z=d.z+.5;
  const box=(u,v,w,a,b,c,color,lit=0)=>g.cuboid(x+u,y+v,z+w,a,b,c,color,0,lit);
  for(let i=0;i<3;i++)box(0,.1+i*.175,0,.786+i*.067,.179,.786+i*.067,i===1?'#407796':'#354f69');
  box(0,.53,0,.81,.036,.81,on?'#ff9943':'#211c28',on?1:0);
  for(let i=0;i<3;i++){
    const u=Math.cos(i*2.094)*.22,w=Math.sin(i*2.094)*.22;
    box(u,.842,w,.124,.293,.124,'#444451');
    box(u,.873,w,.148,.065,.148,'#cca274');
    if(on)for(let n=0;n<4;n++)box(u+.028*Math.sin(t*13+n*2),.57+n*.038,w,.055,.053,.057,n%2?'#ebfbff':'#73bfff',1);
  }
  for(const s of [-1,1])box(s*.426,.31,0,.066,.115,.46,'#c5823d');
}
// Low clay trough, vaulted pottery kiln and banded metal forge.
function hearthArt(g,d,t){
  const hot=heatSource(d),glow=hot?'#ff9331':'#372827',clay=d.id===KILN?'#bd6440':'#586478';
  const box=(x,y,z,w,h,b,c,lit=0)=>g.cuboid(d.x+.5+x,d.y+y,d.z+.5+z,w,h,b,c,0,lit);
  box(0,.075,0,.98,.15,.96,'#493537');
  if(d.id===TATARA){
    for(const s of [-1,1]){
      box(0,.412,s*.315,.96,.57,.15,'#a35433');
      box(0,.714,s*.315,.98,.082,.19,'#dc9157');
      box(s*.395,.407,0,.158,.595,.528,'#bc6036');
      for(let i=-1;i<=1;i++){
        box(i*.286,.297,s*.411,.162,.166,.13,'#543832');
        box(i*.286,.303,s*.48,.104,.095,.025,glow,hot?1:0);
      }
    }
    box(0,.649,0,.68,.044,.46,glow,hot?1:0);
    for(let i=0;i<4;i++)box(-.242+i*.158,.696,(i%2-.5)*.24,.127,.095,.157,'#403a3e');
    return;
  }
  for(let i=0;i<6;i++){
    const r=i<3?.91:.91-(i-2)*(d.id===KILN?.167:.074);
    box(0,.198+i*.139,0,r,.137,r,clay);
    box(0,.255+i*.139,0,r+.014,.022,r+.014,d.id===KILN?'#8e4d31':'#364155');
  }
  for(const s of [-1,1]){
    box(0,.302,s*.459,.435,.31,.044,'#302531');
    box(0,.48,s*.459,.304,.084,.049,'#302531');
    box(0,.238,s*.486,.35,.123,.022,glow,hot?1:0);
    if(hot)for(let i=-1;i<2;i++)box(.098*i,.302,s*.486,.059,.165+.075*Math.sin(t*6+i),.024,'#ffd963',1);
  }
  if(d.id===FORGE){
    for(const x of [-.355,.355])box(x,.61,0,.137,.75,.179,'#43434e');
    box(0,.96,0,.568,.059,.575,'#30333c');
  }else box(0,.929,0,.279,.069,.276,'#7b3726');
}
function pieceArt(g,d){
  const a=train(d),heavy=rangedBase(d.id)===MORTAR,c=materials[d.id][1],phi=a.angle*TAU/360;
  const flashTime=pieces[d.id].wait-a.wait,kick=Math.max(0,1-flashTime*3.4);
  atYaw(g,[d.x+.5,d.y,d.z+.5],Math.PI/2-a.yaw*TAU/360,()=>{
    const box=(...p)=>g.cuboid(...p);
    const trim=heavy?'#70ffff':'#ecae52',bed=heavy?'#245061':'#a85431';
    box(0,.163,0,.82,.126,.72,'#343a45');
    box(-.075,.307,0,.826,.21,.585,bed);
    if(!heavy){
      for(const z of [-.353,.353])rim(g,-.073,.268,z,.226,0);
    }else for(const x of [-.31,.31])for(const z of [-.31,.31])box(x,.094,z,.205,.17,.193,'#b58b44');
    const barrel=(x,w,h,color,lit=0)=>{
      const dx=x-kick*.118;
      g.cuboid(dx*Math.cos(phi),.68+dx*Math.sin(phi),0,w,h,h,color,phi,lit);
    };
    const end=heavy?.427:.648,width=heavy?.393:.262;
    barrel((end-.28)/2,end+.28,width,c);
    barrel(-.242,.114,width+.058,'#263747');
    for(const x of [-.168,.157,end-.068])barrel(x,.069,width+.052,trim);
    barrel(end,.05,width+.044,'#394558');barrel(end+.027,.016,width*.73,'#142331');
    if(kick>0)barrel(end+.108,.18*kick,.342*kick,'#ffcc65',1);
    for(const side of [-1,1]){
      box(0,.512,side*.25,.219,.459,.087,bed);
      box(0,.678,side*.301,.157,.15,.046,trim);
      box(0,.678,side*.337,.097,.097,.046,'#465565');
    }
    box(-.343,.39,0,.128,.05,.12,a.wait?'#ff6146':'#56ffb7',0,1);
  });
}
