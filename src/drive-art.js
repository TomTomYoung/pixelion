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
// Collision changes cell at the stroke boundary. Draw the same block once,
// travelling with its platen, until the static chunk can take it back.
const movingTimber=new Map();
function drawPistonLoads(g){
  for(const [key,m] of movingTimber){
    const u=clamp((elapsed-m.start)/m.duration,0,1);
    if(u>=1||blockAt(key)!==m.id||devices.get(m.p.key)!==m.p){
      movingTimber.delete(key);invalidate(m.to[0],m.to[2]);continue;
    }
    const center=m.from.map((v,i)=>mix(v,m.to[i],u*u*(3-2*u))+.5);
    m.p.extension=Math.abs(center[m.axis]-pointOf(m.p)[m.axis]-.5)-1;
    faces.forEach(([n,a,b,shade],f)=>{
      const pts=corners.map(([s,t])=>center.map((q,i)=>q+.5*(n[i]+a[i]*s+b[i]*t)));
      g.quad(pts,tileFor(m.id,f),[shade,shade,shade]);
    });
  }
}
function driveArt(g,eye){
  for(const d of devices.values())if(d.id===PISTON)d.extension=d.load?1:0;
  drawPistonLoads(g);
  for(const d of devices.values()){
    if(Math.hypot(d.x-eye[0],d.y-eye[1],d.z-eye[2])>44)continue;
    if(d.id===PIPE)pipeArt(g,d);
    if(d.id===DRIVE_BELT&&!d.span)looseBelt(g,d);
    if(d.id===PISTON&&!d.rod){
      g.cuboid(d.x+.5,d.y+.39,d.z+.5,.69,.63,.69,'#397484');
      g.cuboid(d.x+.5,d.y+.73,d.z+.5,.24,.44,.24,'#b8c7d4');
      g.cuboid(d.x+.5,d.y+.92,d.z+.5,.79,.12,.79,'#eda749');
    }
    if(isFurniture(d.id))furnitureArt(g,d);
    if(d.id===CART)wagonArt(g,d);
    if(pottery(d.id))vesselArt(g,d.x+.5,d.y,d.z+.5,d.id);
    if(rotary(d.id))rotaryArt(g,d);
    if(isFreight(d.id))freightArt(g,d);
    if(isControl(d.id))controlArt(g,d);
  }
}
// Build along local +Z, then map the right-handed frame onto the chosen world axis.
function rotaryArt(g,d){
  const begin=g.v.length,t=d.angle;
  if(!d.disengaged){
    g.cuboid(0,0,0,.178,.178,1,'#ab693a',t);
    g.cuboid(.089*Math.cos(t),.089*Math.sin(t),0,.031,.06,.98,'#f4c863',t);
  }
  for(const s of [-1,1]){
    g.cuboid(0,0,s*.402,.256,.256,.12,'#455b70',t);
    g.cuboid(.133*Math.cos(t),.133*Math.sin(t),s*.402,.05,.071,.14,d.jam?'#ff5745':d.rpm?'#56ffd3':'#b5c1c4',t,1);
  }
  if(gearTeeth(d.id))gearArt(g,d);
  if(isMotion(d.id)||d.id===MAG_CLUTCH)motionArt(g,d);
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
function looseBelt(g,d){
  for(let j=0;j<3;j++)for(let i=0;i<10;i++){
    const a=i*TAU/10;
    g.cuboid(d.x+.5+.27*Math.cos(a),d.y+.5+.27*Math.sin(a),d.z+.3+j*.2,.066,.185,.192,d.crossing?'#ff7554':j===1?'#cc9458':'#684335',a);
  }
}
function motionArt(g,d){
  const t=d.angle,c=Math.cos(t),s=Math.sin(t);
  const box=(...args)=>g.cuboid(...args);
  const brass='#efaf48',iron='#354859',silver='#bbd5d5',blue='#427d90';
  if(d.id===PULLEY){
    const radius=sheaveRadius(d);
    for(const z of [-.13,.13]){
      for(let i=0;i<16;i++){
        const a=t+i*TAU/16;
        box(radius*Math.cos(a),radius*Math.sin(a),z,.074,radius*.44,.065,
          i===0?'#fff0ab':i%2?'#c57827':brass,a);
      }
      for(let i=0;i<3;i++)box(0,0,z,2*radius,.053,.063,'#bc783e',t+i*Math.PI/3);
    }
    if(d.span?.a===d)beltArt(g,d.span);
  }else if(d.id===CLUTCH||d.id===MAG_CLUTCH){
    for(const sign of [-1,1]){
      const z=sign*(d.disengaged?.219:.088);
      box(0,0,sign*.325,.185,.185,.35,iron,t);
      box(0,0,z,.58,.58,.149,d.id===MAG_CLUTCH?'#cc713d':blue,t);
      if(d.id===MAG_CLUTCH)box(0,0,z+sign*.08,.46,.46,.034,brass,t);
      box(0,0,z-sign*.074,.5,.5,.034,'#9f5533',t);
      for(let j=0;j<4;j++){
        const a=t+j*TAU/4;
        box(.28*Math.cos(a),.28*Math.sin(a),z,.075,.119,.155,d.disengaged?'#ff7956':'#54f3ae',a,1);
      }
    }
  }else if(d.id===MAINSPRING){
    // A tighter spiral and a row of indicators show the stored turns.
    const level=(d.charge||0)/springLimit;
    for(let i=0;i<44;i++){
      const a=t+i*(.385+.13*level),r=.15+i*(.006-.002*level);
      box(r*Math.cos(a),r*Math.sin(a),0,.037,r*(.418+.14*level),.34,i%4?silver:blue,a);
    }
    for(let i=0;i<6;i++)box((i-2.5)*.119,.411,0,.102,.087,.45,i<level*6?'#73ffcb':iron,0,1);
    for(const sign of [-1,1])box(sign*.428,0,0,.044,.902,.51,iron);
  }else if(d.id===CRANK){
    const x=throwRadius*c,y=throwRadius*s;
    for(const z of [-.192,.192])box(x*.33,y*.33,z,.554,.189,.099,'#c15f35',t);
    box(x,y,0,.114,.114,.56,brass,t);
    for(const {p,phase} of d.rods||[]){
      const u=Math.cos(phase),v=Math.sin(phase),a=rodReach(t-phase);
      const along=(r,o,w,h,l,color)=>box(u*r-v*o,v*r+u*o,0,w,h,l,color,phase);
      box((x+u*a)/2,(y+v*a)/2,0,rodLength,.098,.12,silver,Math.atan2(v*a-y,u*a-x));
      along(a,0,.158,.173,.33,brass);
      for(const sign of [-1,1])along(1,sign*.33,.813,.092,.59,blue);
      along(1.264,0,.184,.758,.729,iron);
      const top=1.43+p.extension;
      along((a+top)/2,0,top-a,.198,.211,silver);
      along(top,0,.113,.786,.766,p.obstacle?'#e56145':brass);
    }
  }
}
function beltArt(g,{a,b,axis,parts}){
  // Open belt. Both straight runs are external tangents, including when the
  // selected diameters differ. Markers travel at the pulley surface speed.
  const [ux,uy]=inShaftPlane(a.axis,shiftCell([0,0,0],axis));
  const r=sheaveRadius(a),s=sheaveRadius(b),dist=parts.length-1;
  const k=(r-s)/dist,h=Math.sqrt(1-k*k),length=dist*h,pitch=TAU*.2/4;
  for(const side of [-1,1]){
    const nx=k*ux-side*h*uy,ny=k*uy+side*h*ux,dx=side*ny,dy=-side*nx;
    const angle=Math.atan2(dy,dx);
    const strip=(l,w,height,color)=>g.cuboid(r*nx+l*dx,r*ny+l*dy,0,w,height,.187,color,angle);
    strip(length/2,length,.057,a.jam?'#a5412b':'#553124');
    const offset=(-side*a.angle*r%pitch+pitch)%pitch;
    for(let pos=offset;pos<length;pos+=pitch)strip(pos,.046,.065,'#ffce7e');
  }
}

// Shrink the housing to expose the contacts between adjacent control cells.
function controlArt(g,d){
  const id=d.id,x=d.x+.5,y=d.y+.5,z=d.z+.5,base=materials[id][1];
  const lamp=d.fault?'#ff6843':d.signal?'#86ffd2':'#223c49',metal='#364b62',gold='#ffbb50';
  const part=(u,v,w,a,b,c,col,lit=0)=>g.cuboid(x+u,y+v,z+w,a,b,c,col,0,lit);
  const bus=id===SIGNAL_BUS,mag=id===MAG_CLUTCH;
  for(let i=0;i<6;i++){
    const out=hasOutput(d)&&outputFace(d)===i;
    if(!out&&!(d.contacts&(1<<i)))continue;
    const [u,v,w]=facesAround[i];
    const plug=(r,len,s,c,lit=0)=>part(u*r,v*r,w*r,u?len:s,v?len:s,w?len:s,c,lit);
    if(bus)plug(.25,.5,.119,d.signal?lamp:'#4d8f94',+!!d.signal);
    else{
      plug(.38,.203,.15,metal);
      plug(.447,.102,.208,out?'#61ee91':'#69cffe',1);
    }
  }
  if(mag)return;
  if(bus){part(0,0,0,.278,.278,.278,metal);part(0,0,0,.286,.168,.286,lamp,1);return;}
  part(0,0,0,.675,.576,.675,metal);
  part(0,-.199,0,.728,.092,.728,base);
  part(0,.143,0,.697,.072,.697,lamp,1);
  part(0,.28,0,.62,.052,.62,base);
  if(id===LEVER){
    part(0,.315,0,.46,.048,.169,'#192637');
    part(d.on?.134:-.134,.388,0,.122,.127,.122,'#d8dbcf');
    part(d.on?.134:-.134,.45,0,.176,.089,.28,gold);
  }else if(id===TIMER){
    for(let j=0;j<8;j++){
      const a=TAU*j/8;
      part(.216*Math.sin(a),.327,-.216*Math.cos(a),.087,.05,.087,
        d.running&&j<8*(d.phase/period(d)-(d.phase>=period(d)&&d.repeat?1:0))?gold:metal,1);
    }
  }else if(id===PROXIMITY){
    part(0,.33,0,.474,.1,.474,'#226880');part(0,.402,0,.309,.058,.309,'#b6f6ff',1);
  }else if(id===RELAY){
    for(let j=-2;j<=2;j++)part(.104*j,.337,0,.055,.088,.362,gold);
    part(0,d.signal?.399:.462,0,.532,.045,.141,'#e6eced');
  }else if(id===PHOTO){
    for(const a of [-.13,.13])for(const b of [-.13,.13])part(a,.321,b,.223,.04,.223,'#374c85');
  }else if(id===LOGIC){
    part(0,.337,0,.348,.074,.348,metal);
    for(const s of [-1,1])for(let j=-1;j<=1;j++)part(.212*s,.343,j*.127,.135,.033,.052,gold);
  }else for(const s of [-1,1])part(.164*s,.366,0,.095,.147,.146,id===VOLT_PROBE?gold:'#c6e6fa');
}

// Local X points to the exit. Draw the actual item's atlas tile on each parcel.
function freightArt(g,d){
  const [a,,b]=facesAround[mainExit(d)],x=d.x+.5,z=d.z+.5;
  const box=(u,y,v,w,h,l,color,lit=0)=>g.cuboid(x+a*u-b*v,d.y+y,z+b*u+a*v,a?w:l,h,a?l:w,color,0,lit);
  const lamp=d.blocked?'#ff7043':lineEnabled(d)?'#7af4b4':'#778399';
  const trim=materials[d.id][1];
  if(d.fuelMode){
    for(const s of [-1,1])box(.214,.449,.415*s,.384,.086,.144,'#f38834',1);
  }
  if(isGatherer(d.id))return gatherArt(box,d,trim,lamp);
  if(isPlant(d.id)){
    const job=d.job,p=jobSpec(d),phase=p?(job.seconds/p.seconds):0;
    const status=job?.ready?'#ffd660':p&&lineEnabled(d)&&!orderWait(d)?'#81ffd6':'#61758c';
    box(0,.095,0,.94,.19,.94,'#32485b');
    box(0,.187,0,.94,.054,.94,trim);
    box(0,.13,.473,.48,.05,.024,status,1);
    if(d.id===FUEL_PLANT){
      for(const s of [-1,1]){
        box(s*.352,.53,0,.108,.721,.55,'#829caf');
        box(s*.352,.59,.28,.109,.126,.032,trim);
      }
      box(0,.916,0,.921,.15,.75,trim);
      const stroke=.17*Math.sin(phase*Math.PI);
      box(0,.747-stroke/2,0,.094,.25+stroke,.115,'#d2dee6');
      box(0,.63-stroke,0,.217,.075,.23,'#314459');
      box(0,.329,0,.295,.25,.295,job?.ready?'#e66745':'#566984');
      for(const y of [.26,.415])box(0,y,0,.33,.032,.33,'#d3dfe4');
      return;
    }
    if(d.id===CHEM_PLANT){
      for(const u of [-1,1])for(const v of [-1,1])box(u*.334,.49,v*.334,.087,.592,.087,'#a5c2d3');
      box(0,.79,0,.85,.118,.85,trim);
      box(0,.91,0,.28,.18,.28,'#abc0c9');
      box(0,.54,0,.095,.49,.095,'#a3afbd');
      box(0,.278,0,.68,.115,.68,job?materials[job.target][1]:'#45617b');
      for(let i=0;i<4;i++){
        const t=phase*4*Math.PI+i*Math.PI/2;
        box(Math.cos(t)*.18,.4+.043*Math.sin(t*2),Math.sin(t)*.18,.18,.117,.18,'#ffda75');
      }
      return;
    }
    for(const [u,h] of [[-.21,.96],[.22,.69]]){
      box(u,.1+h/2,0,.316,h-.2,.46,'#8196a7');
      box(u-.063,.1+h/2,.233,.041,h-.22,.018,'#c6dfeb');
      for(let y=h;y>.26;y-=.21)box(u,y,0,.368,.046,.52,trim);
    }
    box(.008,.758,0,.45,.047,.062,'#e89c43');
    box(.221,.72,0,.063,.112,.062,'#e89c43');
    if(p)box(.22,.275+.31*phase,.271,.184,.063,.034,materials[p.id][1],1);
    return;
  }
  if(d.id===ASSEMBLER){
    const job=d.job,phase=(job?.seconds||0)/2;
    const active=lineEnabled(d)&&!orderWait(d),status=active?'#6afeac':job?.ready?'#ffca54':'#718594';
    const block=(u,y,v,w,h,l,c,k=0)=>g.cuboid(x+u,d.y+y,z+v,w,h,l,c,0,k);
    block(0,.14,0,.91,.28,.91,'#334458');
    block(0,.31,0,.94,.065,.94,trim);
    block(0,.912,0,.98,.152,.98,trim);
    for(const s of [-1,1])for(const t of [-1,1])block(s*.392,.58,t*.392,.108,.57,.108,'#cfdae4');
    const press=.128+.22*Math.sin(phase*Math.PI);
    block(0,.846-press/2,0,.189,press,.189,'#8692a0');
    block(0,.82-press,0,.48,.078,.48,'#ed9b3a');
    block(0,.866,0,.987,.035,.987,status,1);
    if(job)block(0,.398,0,.349,.112,.349,materials[job.target][1]);
    return;
  }
  if(d.id===HANDLER){
    box(0,.15,0,.8,.3,.64,'#394c62');box(0,.314,0,.62,.045,.61,trim);
    const phase=d.parcel?d.travel/parcelSeconds:0,u=-.344*Math.cos(Math.PI*phase);
    const top=.827+.087*Math.sin(phase*Math.PI);
    box(0,.57,-.217,.142,.52,.137,trim);
    box(u/2,top,-.217,.16+Math.abs(u),.121,.15,trim);
    box(u,top,-.091,.117,.1,.364,'#d9e3db');
    for(const s of [-1,1]){
      box(u,top-.1,s*.173,.133,.241,.05,'#a3bdca');
      box(0,.234,s*.33,.21,.082,.021,lamp,1);
    }
    box(.32,.341,0,.112,.028,.287,'#ffe279',1);
    if(d.parcel)box(u,top-.195,0,.284,.27,.288,materials[d.parcel][1]);
    return;
  }
  if(d.id===HOPPER){
    for(let j=0;j<4;j++){
      const w=.39+.154*j;
      g.cuboid(x,d.y+.34+j*.144,z,w,.15,w,j%2?trim:'#39526b');
    }
    g.cuboid(x,d.y+.86,z,.7,.052,.7,'#1e3343');
    g.cuboid(x+.26*a,d.y+.158,z+.26*b,.25+.21*Math.abs(a),.29,.25+.21*Math.abs(b),trim);
    g.cuboid(x+.34*a,d.y+.165,z+.34*b,.266,.092,.266,lamp,0,1);
    if(d.parcel)g.cuboid(x,d.y+.93,z,.29,.14,.29,materials[d.parcel][1]);
    return;
  }
  box(0,.265,0,.96,.33,.71,'#344b63');
  for(const s of [-1,1]){
    box(0,.32,.396*s,.98,.17,.085,trim);
    box(.32,.32,.446*s,.17,.07,.02,lamp,1);
    for(const t of [-1,1])box(.32*t,.104,.312*s,.14,.2,.115,'#647d8e');
  }
  for(let j=0;j<6;j++){
    const u=((j/6+(lineEnabled(d)?freightClock/parcelSeconds:0))%1)-.5;
    box(u,.469,0,.131,.079,.72,'#64768a');
  }
  for(let i=-2;i<=2;i++)box(.234-.075*Math.abs(i),.523,.079*i,.095,.025,.078,'#ffe091',1);
  if(d.id===SORTER){
    const side=d.left?-1:1;
    box(0,.542,.412*side,.58,.055,.169,trim);
    for(let i=-2;i<=2;i++)box(i*.065,.58,(.42-.064*Math.abs(i))*side,.071,.031,.062,'#92ffe6',1);
    box(0,.62,-.396*side,.19,.23,.15,d.filterId?materials[d.filterId][1]:'#364657');
  }
  if(d.parcel){
    const u=.72*(d.travel/parcelSeconds-.5),[dx,,dz]=u>0?facesAround[parcelExit(d)]:[a,0,b];
    const center=[x+dx*u,d.y+.776,z+dz*u];
    faces.forEach(([n,e,f,tone],i)=>{
      const pts=corners.map(([s,t])=>center.map((v,k)=>v+.19*(n[k]+s*e[k]+t*f[k])));
      g.quad(pts,tileFor(d.parcel,i),[tone,tone,tone]);
    });
  }
}

// The amber arrow marks the outlet. The auger advances only on powered time.
function gatherArt(box,d,trim,lamp){
  const phase=(d.workTime||0)/gatherPeriod(d);
  if(d.id===OIL_RIG){
    const wave=Math.sin(phase*4*Math.PI),head=.71+wave*.12;
    box(0,.085,0,.96,.17,.82,'#304051');
    for(const s of [-1,1])box(0,.44,.13*s,.13,.56,.095,'#7894ab');
    for(let i=-4;i<=4;i++)box(i*.09,.71-wave*.03*i,0,.095,.098,.19,trim);
    box(-.364,head,0,.136,.27,.265,trim);
    box(-.36,head/2,0,.044,head,.044,'#dbeaf5');
    box(.31,.35,0,.27,.35,.55,'#688199');
    box(.31,.35,.29,.23,.08,.046,lamp,1);
    box(.39,.155,0,.18,.035,.21,'#ffc047');
    if(d.parcel)box(.335,.636,0,.19,.22,.19,materials[CRUDE][1]);
    return;
  }
  box(0,.87,0,.92,.2,.92,trim);
  box(0,.765,0,.95,.04,.95,lamp,1);
  box(.14,.98,0,.35,.023,.082,'#fff5ae');
  for(const s of [-1,1]){
    box(.245,.98,.083*s,.076,.023,.107,'#fff5ae');
    box(0,.087,.385*s,.97,.174,.19,'#344658');
    box(-.354,.46,.385*s,.139,.63,.134,trim);
  }
  if(d.id===FARM){
    const u=-.24-.106*Math.sin(phase*Math.PI);
    box(0,.49,0,.51,.45,.68,'#294f56');
    box(.27,.52,0,.055,.323,.54,materials[seedType(d)][1]);
    for(const s of [-1,0,1]){
      box(-.185,.41,s*.237,.32,.064,.076,'#dbe0c5');
      box(u,.305,s*.237,.075,.282,.093,'#ffc967');
      box(u-.057,.18,s*.237,.172,.066,.103,'#e19334');
    }
    for(let j=0;j<Math.ceil((d.seeds||0)/3);j++)box(.31,.674,.19*(j-1),.061,.066,.092,'#fff3c7');
    if(d.parcel)box(.362,.331,0,.21,.206,.242,materials[d.parcel][1]);
    return;
  }
  if(d.id===LOGGER){
    const u=-.246-.13*Math.sin(phase*Math.PI);
    box(.132,.43,0,.38,.47,.55,'#35485e');
    box(-.05,.51,0,.52,.16,.155,trim);
    for(let j=0;j<12;j++){
      const t=j*Math.PI/6+phase*Math.PI*6;
      box(u+.21*Math.sin(t),.51+.21*Math.cos(t),0,.123,.123,.091,j%2?'#b3c9d4':'#e9f4ec');
    }
    box(u,.51,0,.312,.312,.082,'#6d8398');
    box(u,.51,0,.119,.119,.139,trim);
    if(d.parcel)box(.366,.41,0,.22,.254,.25,materials[LOG][1]);
    return;
  }
  const drop=.147*Math.sin(phase*Math.PI);
  box(0,.55-drop/2,0,.177,.43+drop,.177,'#a3c6d8');
  box(0,.66-drop,0,.413,.164,.41,'#334455');
  for(let i=0;i<5;i++){
    const t=i*2.1+phase*6*Math.PI;
    box(.08*Math.cos(t),.54-drop-.081*i,.08*Math.sin(t),.32-i*.046,.083,.32-i*.046,'#d6e5e7');
  }
  if(d.parcel)box(.33,.35,0,.23,.23,.23,materials[d.parcel][1]);
}
