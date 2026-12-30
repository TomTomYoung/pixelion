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
    if(d.id===PIPE)pipeArt(g,d);
    if(isFurniture(d.id))furnitureArt(g,d);
    if(d.id===CART)wagonArt(g,d);
    if(pottery(d.id))vesselArt(g,d.x+.5,d.y,d.z+.5,d.id);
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
  if(screwMotion(d.id)||d.id===SCREW_PUMP||d.id===WORM){
    const radius=d.id===SCREW_PUMP?.28:d.id===WORM?.24:.14;
    for(let j=0;j<32;j++){
      const a=t+j*Math.PI/4;
      g.cuboid(radius*Math.cos(a),radius*Math.sin(a),(j-15.5)*.023,
        radius*1.26,radius*.84,.051,j%8<4?materials[d.id][1]:'#e5e1ba',a);
    }
    if(d.id===LEAD_SCREW){
      const z=.66*(screwSetting(d).travel/100-.5);
      g.cuboid(0,-.35,0,.72,.15,.94,'#394f66');
      g.cuboid(0,0,z,.53,.55,.134,'#d38939');
      g.cuboid(0,.31,z,.7,.101,.26,'#ffcb5c');
    }
    if(d.id===SCREW_PUMP){
      g.cuboid(0,-.403,0,.83,.115,.98,'#4e7181');
      for(const side of [-1,1])g.cuboid(side*.397,-.21,0,.084,.43,.98,'#c88e51');
      if(pumping(d))for(let i=0;i<6;i++)g.cuboid(Math.sin(i)*.2,-.27,.4*Math.sin(t+i),.08,.09,.1,'#65ddff',0,1);
    }
  }
  if(d.id===POTTER_WHEEL)wheelArt(g,d,t);
  else if(d.id===POWER_HAMMER||d.id===BLOWER)pressArt(g,d,t);
  else if(processing[d.id]||d.id===MOTOR)machineArt(g,d,t);
  if(d.id===WHEEL){
    rim(g,0,0,0,.425,t);
    g.cuboid(.31*Math.cos(t),.31*Math.sin(t),.1,.09,.09,.24,'#f6a530',t);
  }
  for(let i=begin;i<g.v.length;i+=9){
    const [x,y,z]=[g.v[i],g.v[i+1],g.v[i+2]];
    const v=d.axis===0?[z,y,-x]:d.axis===1?[x,z,-y]:[x,y,z];
    g.v[i]=d.x+.5+v[0];g.v[i+1]=d.y+.5+v[1];g.v[i+2]=d.z+.5+v[2];
  }
  if(d.id===JACK){
    const h=screwSetting(d).travel/100,x=d.x+.5,z=d.z+.5;
    g.cuboid(x,d.y+.11,z,.88,.2,.88,'#374957');
    g.cuboid(x,d.y+.43,z,.52,.53,.52,'#b36627');
    g.cuboid(x,d.y+.78+h*.5,z,.26,.31+h,.26,'#b6cdda');
    g.cuboid(x,d.y+.925+h,z,.76,.14,.76,'#f5a83f');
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
// All machine parts are modelled in the same local coordinates as their shaft.
function machineArt(g,d,t){
  const metal='#354b5f',wood='#bd733d',brass='#ffc462',trim=materials[d.id][1];
  const box=(x,y,z,w,h,l,c,a=0,lit=0)=>g.cuboid(x,y,z,w,h,l,c,a,lit);
  const recipe=processing[d.id],b=d.bin;
  const running=recipe&&Math.abs(d.rpm)>=recipe.min&&Math.abs(d.rpm)<=recipe.max&&b?.stock>=recipe.need&&b.ready<recipe.give*32;
  const pos=running?t:0,lamp=d.jam?'#ff5840':running?'#4dffaf':b?.ready?'#ffcc43':d.rpm?'#67d9fa':'#485b70';
  for(const s of [-1,1]){
    box(0,s*.433,0,.97,.115,.92,metal);
    for(const r of [-1,1])box(s*.416,0,r*.379,.115,.81,.124,trim);
    box(0,.303,s*.411,.788,.11,.083,trim);
    box(.27,.303,s*.461,.124,.066,.026,lamp,0,1);
    for(const r of [-1,1])box(s*.416,0,r*.447,.06,.075,.028,brass);
  }
  if(d.id===SETTLER){
    box(0,-.30,0,.75,.16,.70,wood);
    if(pumpSource(d))box(0,-.10,0,.74,.20,.70,'#47b5cd');
    if(b?.ready)box(0,-.20,0,.76,.14,.76,'#dd9368');
    box(0,.02,0,.59,.074,.494,brass,t);
    for(const s of [-1,1])box(0,.318,s*.457,.66,.082,.04,!pumpSource(d)?'#ff8048':b?.ready?'#ffcb5e':'#6ddff7',0,1);
  }else if(d.id===MOTOR){
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      box(.284*Math.cos(a),.284*Math.sin(a),0,.109,.185,.684,i%2?trim:metal,a);
    }
    for(let i=-2;i<=2;i++)box(0,0,i*.115,.472,.472,.071,'#dc793d',t);
  }else if(d.id===OIL_PRESS){
    const y=.16+.088*Math.sin(pos);
    box(0,-.27,0,.596,.15,.628,wood);
    box(0,y,0,.548,.13,.63,'#e8a85c');
    box(0,y+.131,0,.134,.18,.138,metal);
    for(let i=-2;i<=2;i++)box(i*.119,-.154,.263,.085,.18,.087,brass);
  }else if(d.id===LATHE){
    for(let i=-3;i<=3;i++)box(0,0,.074*i,.27,.29,.044,i%2?brass:'#a1c3cc',t);
    box(0,-.26,0,.687,.098,.76,metal);
    box(.171,-.153,.22*Math.cos(pos),.22,.3,.08,'#c47b36');
  }else if(d.id===DRILL_PRESS||d.id===MILLING){
    const mill=d.id===MILLING;
    box(.24,0,-.28,.122,.7,.141,metal);
    box(.08,.2,.08,.29,.213,.44,trim);
    box(.04,-.021+.065*Math.cos(pos),.232,mill?.164:.055,.277,.09,brass);
    box(mill?.124*Math.sin(pos):0,-.251,.16,.578,.104,.406,'#93b5bf');
  }else if(d.id===SAWMILL){
    for(let i=0;i<14;i++){
      const a=t+i*Math.PI/7;
      box(.29*Math.cos(a),.29*Math.sin(a),-.17,.113,.079,.06,'#d0e5ea',a+.42);
      if(i<7)box(0,0,-.17,.494,.187,.06,'#859aa9',a);
    }
    box(0,-.215,0,.92,.081,.68,wood);
    if(b?.stock)box(Math.sin(pos)*.13,-.118,.117,.63,.136,.197,'#eca457');
  }else if(d.id===MILL){
    for(const s of [-1,1])for(let i=0;i<4;i++)
      box(0,0,s*.102,.646,.277,.181,s===1?'#aab4be':'#677785',i*Math.PI/4+(s===1?t:0));
    box(Math.cos(t)*.236,Math.sin(t)*.236,.196,.092,.07,.042,brass,t);
    if(b?.stock)box(-.16,.353,.21,.34,.089,.26,'#f5d062');
  }else if(d.id===SPINNER){
    for(const s of [-1,1]){
      box(s*.215,0,0,.245,.54,.245,'#ffebc2');
      for(const r of [-1,1])box(s*.215,r*.263,0,.32,.061,.32,wood);
      for(let i=-1;i<=1;i++)box(s*.216,i*.123,.121,.24,.024,.018,trim,.28*Math.cos(pos));
    }
  }else{
    for(let i=-4;i<=4;i++)box(i*.076,0,0,.039,.716,.036,i%2?brass:'#ffeede');
    box(0,-.183,.04,.686,.299,.051,'#367890');
    box(.185*Math.sin(pos),.101,.204,.335,.087,.139,'#e39641');
    for(let i=0;i<3;i++)box(0,-.102-i*.082,.074,.675,.03,.024,'#9feadd');
  }
}
function pressArt(g,d,t){
  const box=(x,y,z,w,h,l,col,a=0,lit=0)=>g.cuboid(x,y,z,w,h,l,col,a,lit);
  const metal='#415362',brass='#d2a252',wood='#ab6a35';
  box(0,-.443,0,.93,.105,.849,metal);
  box(-.34,0,0,.12,.91,.669,wood);
  box(0,.409,0,.76,.092,.62,wood);
  const bellows=d.id===BLOWER,active=bellows?canBlow(d):heatForHammer(d)&&Math.abs(d.rpm)>=30&&Math.abs(d.rpm)<=90;
  const y=active?.5+.5*Math.sin(t):.5;
  box(.119*Math.cos(t),.119*Math.sin(t),-.237,.103,.1,.152,brass,t);
  if(bellows){
    box(.068,-.312,0,.647,.096,.637,wood);
    const dy=.065+y*.048;
    for(let i=0;i<5;i++)box(.068,-.26+dy*(i+.5),0,.596-(i%2)*.1,dy,.573-(i%2)*.082,i%2?'#784232':'#b1653e');
    box(.068,-.26+5*dy,0,.65,.069,.639,brass);
    box(.103,.19+.118*y,0,.083,.424-.236*y,.081,metal);
    box(.382,-.17,0,.209,.093,.152,brass);
  }else{
    const top=-.17+.364*y;
    box(.132,.182+.19*y,0,.122,.45-.34*y,.147,brass);
    box(.132,top,.108,.39,.198,.421,'#8497a8');
    box(.132,-.35,.108,.484,.117,.487,metal);
    if(d.bin?.stock)box(.132,-.26,.111,.32,.068,.46,active?'#ffa54b':'#7a8189',0,active?1:0);
    if(active&&d.bin?.stock&&y<.1)for(let i=0;i<3;i++)
      box(.32+i*.061,-.198+(1-y*10)*i*.09,.25,.047,.044,.04,'#fff591',0,1);
  }
}
// Stack rings with open centres for a readable rim, shoulder and foot.
function clayRing(g,x,y,z,r,h,color,t=0){
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6+t;
    atYaw(g,[x+r*Math.sin(a),y,z+r*Math.cos(a)],a,()=>g.cuboid(0,0,0,.555*r,h,.052,color));
  }
}
function vesselArt(g,x,y,z,id){
  const c=materials[id][1],jar=id===STORAGE_JAR;
  const profile=jar?[.244,.301,.348,.35,.314,.248,.188]:id===TEACUP?[.157,.165,.17,.176,.19]:
    id===PLATE?[.26,.34,.416]:[.168,.218,.268,.31];
  const height=jar?.104:id===TEACUP?.081:id===PLATE?.036:.065;
  const trim=jar?'#f2e7c9':id===BOWL?'#345886':id===PLATE?'#d7efcb':id===TEACUP?'#f4ba62':c;
  clayRing(g,x,y+.045,z,profile[0]*.77,.087,c);
  for(let i=0;i<3;i++)atYaw(g,[x,y+.09,z],i*Math.PI/3,()=>g.cuboid(0,0,0,profile[0]*1.92,.055,profile[0]*1.07,c));
  profile.forEach((r,i)=>clayRing(g,x,y+.1+(i+.5)*height,z,r,height+.008,i===profile.length-1||jar&&i%2===1?trim:c));
  if(jar){
    for(let i=0;i<3;i++)atYaw(g,[x,y+.864,z],i*Math.PI/3,()=>g.cuboid(0,0,0,.483,.079,.279,c));
    g.cuboid(x,y+.935,z,.12,.085,.12,trim);
  }
}
function wheelArt(g,d,t){
  const spin=d.rpm?t:0;
  g.cuboid(0,0,0,.56,.56,.34,'#78422f',t);
  for(let i=0;i<3;i++)g.cuboid(0,0,.198,.86,.49,.087,'#dca456',spin+i*Math.PI/3);
  if(d.bin?.stock){
    for(let i=0;i<12;i++){
      const a=spin+i*Math.PI/6;
      g.cuboid(.196*Math.cos(a),.196*Math.sin(a),.332,.071,.114,.171,i%2?'#b96943':'#c7814e',a);
    }
  }
}

// Terracotta branches share a waist. The sight glass shows pressure, and
// the brass lip indicates which face was selected as the spout.
function pipeArt(g,d){
  const p=pointOf(d),c=p.map(v=>v+.5),wet=pipeHead.has(d.key);
  g.cuboid(...c,.52,.52,.52,'#b55139');
  const indicator=wet?'#49e4fa':'#463734';
  g.cuboid(...c,.548,.116,.548,indicator,0,wet?.55:0);
  for(let i=0;i<6;i++){
    const neighbor=get(...waterNext(p,i)),open=d.outlet===i;
    if(!open&&![PIPE,SCREW_PUMP,SETTLER].includes(neighbor)&&!(neighbor===WATER&&reservoir(waterNext(p,i))))continue;
    const branch=(offset,depth,size,color)=>{
      const v=facesAround[i];
      g.cuboid(...c.map((q,j)=>q+v[j]*offset),...v.map(n=>n?depth:size),color);
    };
    branch(.36,.282,.328,'#d37853');
    branch(.456,.084,.421,open?'#ffbc49':canFlow(p,i)?'#f5ae76':'#873830');
    if(open)branch(.503,.021,.28,wet?'#44cde4':'#432930');
  }
}
