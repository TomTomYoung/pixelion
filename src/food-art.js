'use strict';
// Build the stepped silhouettes, rice grains and toppings once in local space.
const walkerMeshes=new Map();
function walkerModel(kind,face){
  const key=kind+face;
  if(walkerMeshes.has(key))return walkerMeshes.get(key);
  const g=new Geometry(),box=(...a)=>g.cuboid(...a);
  const tofu=kind==='tofu',roe=kind==='roe';
  if(tofu){
    box(0,.405,0,.689,.585,.689,'#fff4d0');
    box(0,.413,0,.707,.54,.654,'#fffadc');
    box(0,.69,0,.66,.047,.66,'#fffde7');
    box(0,.139,0,.671,.054,.696,'#ebc68d');
    for(const [x,y,z,w,h,d] of [[.036,.72,0,.36,.018,.43],[-.16,.718,-.07,.18,.012,.23],
      [.18,.718,.19,.15,.013,.29],[.206,.702,.328,.091,.038,.025],[.206,.641,.346,.075,.109,.01]])
      box(x,y,z,w,h,d,'#a95523');
    for(let i=0;i<9;i++){
      const x=(hash(i,179)-.5)*.26,z=(hash(i,201)-.5)*.21;
      box(x,.747+i*.003,z,.10,.074,.095,i%3?'#ffbb45':'#ffdf80',i*.85);
    }
    for(let i=0;i<7;i++){
      const x=(hash(7,i)-.5)*.38,z=(hash(43,i)-.5)*.25;
      box(x,.827,z,.101,.073,.089,i%2?'#46952f':'#82bc37',.27*Math.sin(i));
      box(x,.863,z,.054,.015,.043,'#d1ee78');
    }
    for(const s of [-1,1]){
      box(s*.249,.608,.348,.047,.029,.01,'#eed6a0');
      box(.348,.256,s*.14,.01,.033,.053,'#ffe9bc');
    }
  }else{
    const rice=roe?'#243749':'#fff9de';
    box(0,.30,0,.72,.325,.531,rice);
    box(0,.31,0,.79,.271,.45,rice);
    box(0,.304,0,.626,.29,.586,rice);
    box(0,.147,0,.635,.062,.443,roe?'#172e35':'#f1d5a6');
    for(let i=0;i<14;i++){
      const s=i%2?1:-1;
      if(roe){
        box(.384*s,.31,(i%7-3)*.065,.026,.30,.023,i%3?'#31474c':'#516048');
      }else{
        box((.198+.091*hash(i,72))*s,.21+hash(15,i)*.21,.294,.043,.025,.015,i%3?'#fcf3cf':'#eed3a1',i);
        box(.395*s,.212+hash(89,i)*.206,(i%7-3)*.055,.012,.031,.056,i%3?'#fffded':'#f3dfb0');
      }
    }
    if(kind==='egg'){
      box(0,.514,0,.902,.147,.55,'#ffa723');
      box(0,.6,0,.855,.072,.517,'#ffd53d');
      box(0,.634,0,.788,.027,.471,'#ffe264');
      for(const s of [-1,1]){
        box(s*.45,.51,0,.018,.05,.373,'#ffc53c');
        box(s*.36,.562,.277,.123,.015,.012,'#ffda60');
        box(0,.544,s*.282,.157,.21,.026,'#19363a');
      }
      box(0,.646,0,.157,.038,.56,'#233f40');
      box(.038,.666,0,.022,.009,.525,'#45614e');
    }else if(roe){
      box(0,.49,0,.728,.14,.533,'#203338');
      box(0,.557,0,.693,.04,.52,'#fff1ce');
      for(let i=0;i<5;i++)for(let j=0;j<4;j++){
        const x=(i-2)*.135,z=(j-1.5)*.128,y=.602+.043*hash(i,j);
        box(x,y,z,.135,.113,.12,(i+j)%2?'#ffa321':'#ff5a16',hash(j,i)*.5);
        box(x-.021,y+.057,z+.024,.05,.021,.041,'#ffe493');
      }
      for(const s of [-1,1])box(s*.065,.683,-.08,.103,.086,.083,'#66b94b',s*.51);
    }else if(kind==='shrimp'){
      for(let i=0;i<6;i++){
        const x=.296-i*.134,h=.461+Math.sin(i*.65)*.064;
        const w=.425+.114*i/5;
        box(x,h,0,.149,.119,w,'#fff0c7');
        box(x,h+.067,0,.09,.051,w+.006,'#ff7256');
        box(x-.019,h+.032,w/2,.061,.083,.012,'#ff8858',.35);
      }
      for(const s of [-1,1]){
        box(.405,.55,s*.075,.175,.083,.105,'#ed5641',.74);
        box(.493,.642,s*.114,.181,.093,.157,'#ff7250',.67);
      }
    }else{
      const pink=kind==='tuna',top=pink?'#fa464c':'#ff823d',marble=pink?'#ff8b87':'#ffdbc0';
      box(0,.503,0,.84,.117,.575,pink?'#cd233b':'#f55126');
      box(0,.575,0,.777,.078,.542,top);
      box(0,.613,0,.632,.029,.502,pink?'#ff525d':'#ff974b');
      for(const s of [-1,1]){
        box(s*.42,.476,0,.11,.108,.548,top,-s*.53);
        box(s*.464,.421,0,.067,.089,.492,pink?'#d82847':'#ef5e2a',-s*.44);
      }
      // Pixel steps form the grain of the fillet. No grid slots are used.
      for(let i=-2;i<=2;i++){
        for(let j=-2;j<=2;j++){
          const x=i*.136+j*.03;
          box(x,.628-Math.max(0,Math.abs(x)-.30)*.34,j*.098,pink?.034:.046,.008,.098,marble);
        }
        box(i*.136+.053,.567,.272,.033,.087,.013,marble,.34);
        box(i*.136+.082,.504,.29,.029,.052,.011,pink?'#fc6776':'#ffb077',.28);
      }
    }
  }
  const front=tofu ? .349 : .296,y=tofu ? .418 : .317,ink=roe?'#fff7d5':'#291e2b';
  for(const s of [-1,1]){
    const x=s*(tofu?.156:.143);
    box(s*.218,y-.061,front+.01,.101,.042,.018,'#ff8980');
    if(face==='happy'){
      box(x,y+.019,front+.021,.085,.026,.018,ink);
      for(const j of [-1,1])box(x+j*.037,y-.003,front+.021,.021,.03,.018,ink);
    }else if(face==='blink')box(x,y,front+.021,.08,.022,.023,ink);
    else{
      box(x,y,front+.019,.081,.106,.028,ink);
      box(x-.014,y+.024,front+.036,.031,.037,.012,roe?'#164244':'#ffffff');
      if(face==='fuse')box(x,y+.079,front+.021,.123,.034,.022,'#472226',s*.42);
    }
  }
  if(face==='fuse'||face==='panic')box(0,y-.055,front+.017,.067,.074,.018,ink);
  else {
    box(0,y-.054,front+.015,.057,.018,.023,ink);
    for(const s of [-1,1])box(s*.032,y-.038,front+.015,.016,.024,.023,ink);
  }
  walkerMeshes.set(key,g);return g;
}
function walkerArt(g,o,t){
  const fuse=o.fuse,heat=fuse?1-fuse/fuseSeconds:0;
  const wave=Math.sin(o.step)*o.walk,breath=Math.sin(t*3.7+o.id*6);
  const happy=Math.sin(Math.PI*o.joy/.64),shock=Math.sin(Math.PI*clamp(o.scared*2-1.3,0,1));
  const blink=(t+o.id*.682)%3.84<.139;
  const face=fuse?'fuse':o.joy?'happy':o.scared?'panic':blink?'blink':'look';
  const model=walkerModel(o.kind,face);
  const bounce=.048*Math.abs(wave)+.145*happy+.19*shock+.009*breath;
  const pulse=fuse?(1+Math.cos(14*t+heat*21))*.5:0;
  const size=1+heat*.24+pulse*.057,tilt=wave*.133+breath*.023+Math.sin(t*52)*.064*heat;
  const side=Math.sin(o.yaw),front=Math.cos(o.yaw),sn=Math.sin(tilt),cs=Math.cos(tilt);
  const height=1+breath*.024-.052*Math.abs(wave)+.14*shock;
  // The eyes tip up toward a taller player when the walker stops.
  const tip=-.19*(1-o.walk),ct=Math.cos(tip),st=Math.sin(tip);
  const first=g.v.length/9,dy=o.y+.36+bounce;
  const flash=pulse*.88;
  for(let i=0;i<model.v.length;i+=9){
    const a=model.v,x=a[i],y=(a[i+1]-.36)*height,z=a[i+2];
    const px=(x*cs-y*sn)*size,py=(x*sn+y*cs)*size,pz=z*size;
    const v=py*st+pz*ct;
    g.v.push(o.x+front*px+side*v,dy+py*ct-pz*st,o.z-side*px+front*v,
      a[i+3]*(1+flash*.68),a[i+4]*(1-flash*.94),a[i+5]*(1-flash*.96),
      a[i+6],a[i+7],flash>.53?1:0);
  }
  for(const i of model.idx)g.idx.push(first+i);
  const from=g.v.length;
  for(const s of [-1,1]){
    const foot=.065+.114*Math.max(0,s*Math.cos(o.step))*o.walk;
    const footZ=.043+s*.113*wave;
    g.cuboid(s*.168,foot+bounce*.75,footZ,.159,.128,.213,o.tofu?'#ab673b':'#f9a04d',wave*.093);
    g.cuboid(s*.168,foot-.041+bounce*.75,footZ+.02,.158,.047,.182,'#c26540');
    g.cuboid(s*(o.tofu?.352:.391),.249+bounce+.073*s*wave+.159*happy,.083-s*.131*wave,
      .129,.144,.141,o.kind==='roe'?'#40595b':'#fff3d1',s*.31+s*happy);
  }
  for(let i=from;i<g.v.length;i+=9){
    const x=g.v[i],z=g.v[i+2];
    g.v[i]=o.x+front*x+side*z;g.v[i+1]+=o.y;g.v[i+2]=o.z-side*x+front*z;
  }
  if(Number.isInteger(o.y)){
    const y=o.y+.009;
    g.quad([[o.x-.46,y,o.z+.36],[o.x+.46,y,o.z+.36],[o.x+.46,y,o.z-.36],[o.x-.46,y,o.z-.36]],flat,white,5);
  }
  if(fuse){
    for(let i=0;i<16;i++){
      const a=i*TAU/16+t*2,r=.75+.075*pulse;
      g.cuboid(o.x+r*Math.sin(a),o.y+.053,o.z+r*Math.cos(a),.102,.05,.102,i%2?'#ff4731':'#ffbd23',0,1);
    }
    for(let i=0;i<4;i++){
      const k=(t*2+i/4)%1;
      g.cuboid(o.x+Math.sin(i*5)*.32*k,o.y+.89+k*.6,o.z+Math.cos(i*5)*.32*k,.072,.073,.061,'#ff8d12',k*7,1);
    }
  }else if(o.chill){
    for(let i=0;i<6;i++){
      const a=t*1.8+i*TAU/6,u=(t*.8+i/6)%1;
      g.cuboid(o.x+.48*Math.cos(a),o.y+.23+u*.86,o.z+.48*Math.sin(a),
        .078,.082,.076,i%2?'#5bdcff':'#efffff',t*3+i,1);
    }
  }else if(o.bond===3){
    // Brass bell on the front and a ribbon visible from behind.
    g.cuboid(o.x+side*.32,o.y+.136+bounce,o.z+front*.32,.09,.105,.094,'#ffb31b',0,1);
    g.cuboid(o.x-side*.315,o.y+.234+bounce,o.z-front*.315,.142,.131,.134,'#ef4264');
  }
}
function foodArt(g,t,cam){
  const view=look(cam.yaw,cam.pitch);
  for(const o of foodActors){
    const dx=o.x-cam.eye[0],dy=o.y+.4-cam.eye[1],dz=o.z-cam.eye[2];
    if(o.gone||dx*dx+dy*dy+dz*dz>24*24||dx*view[0]+dy*view[1]+dz*view[2]<-1.4)continue;
    walkerArt(g,o,t);
  }
  for(const e of foodEffects){
    const {age:u,x,y,z}=e;
    if(e.kind==='heart'){
      // Keep rapid strokes from drawing several overlapping heart silhouettes.
      if(foodEffects.some(v=>v!==e&&v.kind==='heart'&&v.age<u&&Math.hypot(x-v.x,z-v.z)<.8&&u-v.age<.48))continue;
      const s=.049*(1-u*u),h=y+1.03+.76*u;
      const rows=['0110110','1111111','1111111','0111110','0011100','0001000'];
      rows.forEach((row,j)=>[...row].forEach((v,i)=>{
        const w=s*(i-3)+.55;
        if(v==='1')g.cuboid(x+w*Math.cos(cam.yaw),h+s*(3-j),z+w*Math.sin(cam.yaw),s,s,s,i===1&&j===1?'#fff1dc':'#fb285d',0,1);
      }));
    }else{
      const burst=e.kind==='burst';
      if(burst&&u<.48){
        for(let i=0;i<28;i++){
          const a=i*TAU/28,r=tofuRadius*(1-(1-u/.48)**2),s=.166*(1-u/.48);
          g.cuboid(x+Math.sin(a)*r,y+.18+u*.7,z+Math.cos(a)*r,s,s,s,i%3?'#ffd473':'#fffde4',a,1);
        }
      }
      for(let i=0;i<(burst?62:15);i++){
        const a=i*2.399,r=(burst?4:.84)*(.16+hash(i,43)*.84)*(1-(1-u)**2);
        const h=y+.45+(burst?6.4:2.1)*u*(.5+hash(52,i))-u*u*(burst?8:5);
        const s=(burst?.16+hash(i,4)*.27:.082)*(1-u);
        if(h<y)continue;
        const col=burst?['#ffb42d','#ffffed','#f1dca1','#fff5db','#75bc34'][i%5]:i%3?'#fff5e4':'#ff955b';
        g.cuboid(x+r*Math.sin(a),h,z+r*Math.cos(a),s,s,s,col,i+u*9,burst&&u<.19?1:0);
      }
    }
  }
}
