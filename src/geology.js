'use strict';
// Sparse 16×16 columns outside the original island map. All decisions depend
// on absolute positions and a private seed, never on chunk visitation order.
function makeGeology(seed,version,ids,options,build,woods){
  const layers=version>=13?options:null;
  const {ROCK,WATER,AIR,SAND,SOIL,GRASS,BOTTOM,H,age}=ids;
  const size=1024,stride=1280,span=version>=15?stride*7+size:version>=11?stride*5+size:size,chunk=16,height=H-BOTTOM;
  const cache=new Map(),edits=new Map(),limit=160;
  let recent=-1,data;
  function rand(x,z,s=0){
    let h=seed^Math.imul(x,374761393)^Math.imul(z,668265263)^Math.imul(s,1442695041);
    h=Math.imul(h^(h>>>13),1274126177);
    return ((h^(h>>>16))>>>0)/4294967296;
  }
  const mix=(a,b,k)=>a+(b-a)*k,smooth=t=>t*t*(3-2*t);
  const bound=t=>Math.max(0,Math.min(1,t));
  function noise(x,z,r,s){
    const a=Math.floor(x/r),b=Math.floor(z/r),u=smooth(x/r-a),v=smooth(z/r-b);
    return mix(mix(rand(a,b,s),rand(a+1,b,s),u),mix(rand(a,b+1,s),rand(a+1,b+1,s),u),v);
  }
  const history=[],sites=[];
  function event(time,label,note){history.push({time,label,note});}
  event(4200+Math.floor(rand(3,4)*300),'地殻の形成','海盆と大陸の基盤が固まった。');
  const beds=[];
  if(version>=4){
    let floor=-88+Math.floor(rand(13,1)*16);
    event(3000+Math.floor(rand(10,4)*440),'基盤岩の冷却','地下深くに花崗岩の層ができた。');
    for(let j=0;j<9;j++){
      const rock=[age.limestone,age.shale,age.sandstone][j%3],thickness=12+Math.floor(rand(100,j)*9);
      beds.push({floor,rock});floor+=thickness;
      event(2450-225*j+Math.floor(rand(200,j)*115),['浅海','泥の海','砂州'][j%3]+'の堆積',
        ['石灰岩','頁岩','砂岩'][j%3]+'の層が約'+thickness+'マス重なった。');
    }
  }
  const plates=[];
  if(version>=5){
    for(let i=0;i<16;i++){
      const angle=rand(i,9,32)*Math.PI*2;
      plates.push({x:(i%4+.22+.56*rand(i,1,32))*256,z:((i>>2)+.22+.56*rand(i,2,32))*256,
        dx:Math.cos(angle),dz:Math.sin(angle)});
    }
    event(270+Math.floor(rand(34,5)*85),'造山と断裂','16枚のプレートの運動で古い地層が傾き、ずれた。');
  }
  // The two closest moving seeds define a local boundary normal.
  function deform(p){
    let d1=Infinity,d2=Infinity,a,b;
    for(const plate of plates){
      const d=(p.x-plate.x)**2+(p.z-plate.z)**2;
      if(d<d1){b=a;d2=d1;a=plate;d1=d;}else if(d<d2){d2=d;b=plate;}
    }
    const dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);
    const compression=((a.dx-b.dx)*dx+(a.dz-b.dz)*dz)/len;
    const dist=(d2-d1)/(2*len),w=smooth(bound(1-dist/52));
    const fold=Math.cos(dist*.27)*5*w,slip=(dx>0?1:-1)*5*w;
    const ridge=compression>.15,rift=compression<-.15;
    p.h+=w*(ridge?23+5*compression:rift?-14:0)+fold+slip;
    p.offset+=Math.round((fold+slip+w*(ridge?11:rift?-8:0))*p.coast);
    p.fault=dist<2.5&&p.coast>.95;
    if(w>.39)p.kind=p.fault?'断層':ridge?'褶曲山脈':rift?'地溝':'断層崖';
  }
  const phase=rand(10,13,64)*Math.PI*2;
  const riverZ=x=>Math.round(90+Math.min(1,(x-144)/260)*(150+24*Math.sin(x/50+phase)+8*Math.sin(x/19+phase)));
  const riverLine=x=>Math.floor(Math.max(0,x-176)/42)-1;
  const forks=[368+Math.floor(rand(2,33)*65),614+Math.floor(rand(6,56)*62)];
  if(version>=6){
    event(165+Math.floor(rand(13,6)*45),'大河の侵食','二つの支流が合流し、隆起した岩盤に谷を刻んだ。');
    sites.push({name:'大峡谷',x:538,z:riverZ(538)},{name:'河口',x:174,z:riverZ(174)});
  }
  function erode(p){
    const {x,z}=p;if(x<144||z>520)return;
    let center=riverZ(x),r=Math.abs(z-center),level=riverLine(x);
    const discharge=1+forks.filter(v=>x<v).length;
    let width=2+discharge;
    for(const [i,start] of forks.entries()){
      if(x<start||x>start+248)continue;
      const t=x-start,offset=t*(i?-.6:.87)+8*Math.sin(t/17);
      const dr=Math.hypot(z-center-Math.round(offset),Math.max(0,t-231));
      if(dr-2<r-width){r=dr;width=2;level+=Math.floor(t/56);}
    }
    const bank=r-width;
    if(bank>39)return;
    const strength=smooth(bound((x-173)/150))*smooth(bound((1024-x)/140));
    const rise=bank<=0?-2:Math.min(34,1+Math.floor(bank*.65)+Math.floor(bank/5)*6);
    p.h=mix(p.h,level+rise*mix(.28,1,strength),smooth(bound((39-bank)/17)));
    if(bank<=0){
      p.h=level-2;p.water=level;p.kind='河川';p.river=true;p.color='#43c1d4';p.fault=false;
    }else if(bank<18){
      p.kind=bank<4?'川原':'峡谷';p.shore=bank<4;p.cliff=!p.shore;
      if(p.shore)p.h=Math.max(level+1,p.h);
    }
  }
  const kx=206+Math.floor(rand(8,8,12)*65),kz=555+Math.floor(rand(9,8,12)*72);
  const course=t=>kz+Math.round(9*Math.sin(t/18+phase)+5*Math.sin(t/11));
  if(version>=7){
    event(94+Math.floor(rand(8,7)*36),'地下水の侵食','石灰岩の台地に地下河川と鍾乳洞が広がった。');
    for(const [name,t] of [['吸い込み口',0],['地下湖の上',90],['湧水口',180]])sites.push({x:kx+t,z:course(t),name});
  }
  function karst(p){
    const t=p.x-kx,r=Math.abs(p.z-course(t)),end=Math.max(0,-t,t-180);
    const w=smooth(bound((55-r-end)/24));
    if(!w)return;
    p.h=mix(p.h,27+3*Math.sin(t/17),w);
    if(w<1)return;
    p.fault=false;p.kind='石灰岩台地';
    const width=5+13*Math.exp(-(((t-90)/19)**2))+3*Math.sin(t/13)**2;
    p.cave={t,r,width,water:7-Math.floor(Math.max(0,Math.min(t,180))/31)};
    if(Math.min(Math.abs(t),Math.abs(t-180))<=7&&r<6){
      p.kind=t<90?'吸い込み口':'湧水口';p.color='#2acdcf';p.cave.open=true;
    }
  }
  function grotto(p,a,i){
    const {t,r,width,water,open}=p.cave;
    a.fill(age.limestone,i-4,i+p.h-1);
    if(t< -7||t>187||r>width)return;
    const roof=open?p.h+1:water+5+Math.floor((width-r)*.63);
    const wet=r<=Math.max(2,width-5),bottom=water-(wet?3:0);
    a.fill(AIR,i+bottom+1,i+roof);
    if(wet)a.fill(WATER,i+bottom+1,i+water+1);
    if(!open&&rand(p.x,p.z,73)>.82){
      const length=1+Math.floor((roof-water-4)*rand(p.x,p.z,74));
      a.fill(age.calcite,i+roof-length,i+roof);
    }
  }
  const vx=682+Math.floor(rand(2,3,52)*120),vz=605+Math.floor(rand(3,2,34)*94);
  const rim=50+Math.floor(rand(23,0,56)*23);
  if(version>=8){
    event(59+Math.floor(rand(32,87)*21),'火山の成長','玄武岩が積み重なり、山体が成長した。');
    event(38+Math.floor(rand(67,5)*16),'山頂陥没','直径約'+(rim*2)+'マスのカルデラに湖ができた。');
    event(26+Math.floor(rand(8,4)*9),'火山活動の再開','カルデラの中に火山島が生まれた。');
    sites.push({name:'カルデラ湖',x:vx,z:vz},{name:'噴気地帯',x:vx+rim,z:vz});
  }
  function caldera(p){
    const dx=p.x-vx,dz=p.z-vz,d=Math.hypot(dx,dz);
    if(d>=rim+76)return;
    const u=d/rim,w=smooth(bound((rim+76-d)/53)),rough=noise(p.x,p.z,11,114)*5;
    const cone=Math.max(0,1-Math.hypot(dx-19,dz+10)/15);
    const h=u<1?8+rough+18*cone+34*smooth(bound((u-.64)/.36)):42+rough-(d-rim)*.49;
    p.h=mix(p.h,h,w);
    if(w<1)return;
    p.volcanic=true;p.fault=false;
    p.vent=Math.hypot(dx-rim,dz)<3||u>.85&&u<1.12&&rand(p.x,p.z,494)>.989;
    p.water=u<1?19:-1;p.kind=p.vent?'噴気地帯':h<19?'カルデラ湖':u<.64?'火山島':'外輪山';
    p.color=p.vent?'#f57537':h<19?'#29acbb':u<.68?'#8e633d':'#58495b';
  }
  const basinX=440+Math.floor(rand(9,8,31)*48),basinZ=732+Math.floor(rand(9,12,94)*51);
  const wells=[];
  if(version>=9){
    event(143+Math.floor(rand(2,4,58)*18),'石油の集積','盆地の砂岩層に原油がたまり、頁岩の下に閉じ込められた。');
    for(let j=0;j<7;j++){
      const x=(basinX&~15)+16*((j%3)-1)+4+Math.floor(rand(33,j)*8);
      const z=(basinZ&~15)+16*(Math.floor(j/3)-1)+5+Math.floor(rand(43,j)*6);
      wells.push({x,z,capacity:96+16*Math.floor(rand(x,z,77)*7)});
    }
    sites.push({...wells[0],name:'盆地の油田'});
  }
  function basin(p){
    const dist=Math.hypot(p.x-basinX,p.z-basinZ);
    if(dist>=96)return;
    p.h=mix(p.h,6+dist*.085,smooth(bound((96-dist)/50)));
    if(dist>46)return;
    p.kind='堆積盆地';p.basin=true;p.fault=false;
  }
  function deposits(p,a,i){
    const {x,z,h}=p;
    if(p.basin){
      const roof=i-16+Math.round(noise(x,z,18,23)*5);
      a.fill(age.oilSand,roof-6,roof);a.fill(age.shale,roof,roof+5);
    }
    if(p.shore&&rand(x,z,29)>.92)a[i+h]=age.dustGold;
    if(p.cave||p.river||p.vent||p.basin)return;
    // Follow the fracture down dip; metal concentrates in linked lenses.
    if(p.fault||p.volcanic)for(let y=h-1;y>Math.max(BOTTOM,h-38);y--){
      if(noise(x+y,z-y,6,56)<.72)continue;
      a[i+y]=rand(x,z,y+5)<.68?ids.COPPER_ORE:p.volcanic?ids.GOLD_ORE:age.silverOre;
    }
    for(let y=-112;y<=Math.min(h-5,-18);y+=1){
      if((y+p.offset+120)%17>1||noise(x-y,z,14,568)<.67)continue;
      if(a[i+y]===age.granite||a[i+y]===age.shale)a[i+y]=ids.IRON_ORE;
    }
  }
  const iceZ=x=>885+Math.round(16*Math.sin(x/47+phase)),duneX=770+Math.floor(rand(8,9,33)*130);
  const cape=410+Math.floor(rand(8,13,99)*45);
  if(version>=10){
    event(1+Math.floor(rand(0,9,32)*8),'氷河期','氷河が南の山地を削り、幅広い谷を残した。');
    event(.1,'海岸と砂丘の形成','波が岬を穿ち、風が北東の赤砂を運んだ。');
    sites.push({name:'氷河の谷',x:320,z:iceZ(320)},{name:'赤砂の砂丘',x:duneX,z:100},{name:'海食アーチ',x:88,z:cape});
  }
  function climate(p){
    const {x,z}=p;
    if(z>798&&x<650){
      const t=Math.abs(z-iceZ(x)),w=smooth(bound((74-t)/26))*smooth(bound((650-x)/70));
      if(!w)return;
      const base=4+Math.floor(x/53),curve=30*bound((t/36)**2);
      p.h=mix(p.h,base+curve+noise(x,z,14,95)*3,w);
      if(w===1){
        p.kind='U字谷';p.fault=false;
        if(t<13&&x>160+2*t){p.ice=3+Math.floor((13-t)/3);p.h+=p.ice;p.kind='氷河';p.color='#a5def9';}
      }
    }else if(z<191&&x>570){
      const w=smooth(bound((162-Math.hypot(x-duneX,z-100))/53));
      const wave=(x*.82+z*.34+noise(x,z,54,2)*28)/24;
      const r=wave-Math.floor(wave);
      p.h=mix(p.h,7+Math.min(r/.74,(1-r)/.26)*9+noise(x,z,50,8)*6,w);
      if(w>.5){p.kind='砂丘';p.dune=true;p.fault=false;p.color=r>.72?'#ae623e':'#e59f60';}
    }else if(x<202&&Math.abs(z-cape)<70){
      const d=Math.abs(z-cape);
      p.h=mix(p.h,x<56?-9:d<16?16+noise(x,z,12,8)*5:-6,smooth(bound((202-x)/55))*smooth(bound((70-d)/24)));
      if(x<147){p.fault=false;p.coastal=d<16&&x>=56;p.arch=p.coastal&&Math.abs(x-88)<10;}
      if(p.coastal){p.kind=p.arch?'海食アーチ':'海食崖';p.color='#d9b272';}
    }
  }
  // Space between the six survey squares is not playable terrain.
  const bodies=[{name:'母星',history,sky:[.73,.923,.98]}];
  function satellite(name,sky,epoch,change,description){
    const id=bodies.length,r=(n)=>rand(n,id,629);
    const body={id,name,sky,relief:9+Math.floor(r(18)*14),heat:r(2),phase:r(3)*Math.PI*2,
      x:stride*id+412+Math.floor(r(4)*200),z:412+Math.floor(r(5)*200)};
    body.history=[{time:3900+Math.floor(r(6)*600),label:'天体の形成',note:name+'の地殻が固まる。'},
      {time:epoch+Math.floor(r(7)*epoch*.3),label:change,note:description}];
    bodies.push(body);sites.push({name:change+'の観測地',x:body.x,z:body.z});
  }
  if(version>=11){
    satellite('灰月',[.18,.19,.28],2200,'隕石衝突','衝突盆地の中央丘と周囲の月砂に隕鉄が残った。');
    satellite('赤土星',[.99,.59,.4],780,'河川の消失','水が引き、赤い高原に乾いた谷と扇状の堆積物が残った。');
    satellite('氷殻星',[.64,.94,1],130,'氷殻の断裂','海を覆う氷が割れ、氷下海につながる裂け目ができた。');
    satellite('硫黄星',[.98,.73,.32],8,'火口の形成','玄武岩の山に噴気地帯ができ、硫黄が沈着した。');
    satellite('塩原星',[.91,.72,.85],355,'内海の蒸発','砂丘の間に白い塩原が広がり、岩塩の層が露出した。');
  }
  const realms=version>=15?(typeof planCivilizations==='function'?planCivilizations:require('./realm-terrain.js'))({
    bodies,sites,satellite,rand,noise,ids,stride,options
  }):null;
  // Keep relief independent of the ground cover and of the frequency of finds.
  const covers=[
      [['岩石荒野',age.granite],['草原',GRASS],['赤砂原',age.redSand]],
      [['玄武岩原',age.basalt],['月砂原',age.regolith]],
      [['砂岩台地',age.sandstone],['赤砂原',age.redSand]],
      [['青氷原',age.iceTile],['氷原',age.glacier]],
      [['火山灰原',age.breccia],['溶岩原',age.basalt]],
      [['岩塩原',age.halite],['赤砂原',age.redSand]]
  ];
  function region(x,z,body){
    const n=layers.span?noise(x,z,layers.span,907):.5;
    return covers[body][n<.38?0:!body&&n>.72?2:1];
  }
  // A jittered pocket fits inside its 32-block cell. Gate the whole pocket,
  // never each voxel, so a thin scattering still forms recognisable patches.
  const pockets=[
    [['桜の林',GRASS,'#eea5b0'],['苔の原',ids.MOSS,'#558245']],
    ['隕石露頭',age.meteor,'#ffd56a'],
    ['礫の扇',age.cobbles,'#c5a579'],['氷晶原',ids.AZURE,'#73b6ef'],
    ['黒曜石原',age.obsidian,'#463452'],['砂岩の島',age.sandstone,'#d2b884']
  ];
  function pocket(x,z,body){
    const u=Math.floor(x/32),v=Math.floor(z/32);
    if(rand(u,v,909)>=layers.density/100)return null;
    const dx=x-u*32-11-10*rand(u,v,910),dz=z-v*32-11-10*rand(u,v,911);
    const r=5+5*rand(u,v,912);
    if(dx*dx+dz*dz>r*r)return null;
    return body?pockets[body]:pockets[0][rand(u,v,913)<.5?0:1];
  }
  const patches=new Set();
  function impact(cx,cz,radius){
    const x=Math.round(cx),z=Math.round(cz);
    if(x<stride||x>=stride+size||z<0||z>=size||rand(x,z,908)>=layers.density/100)return;
    const r=Math.min(5,Math.floor(radius/3));
    for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++)
      if(i*i+j*j<=r*r&&x+i>=stride&&x+i<stride+size&&z+j>=0&&z+j<size)
        patches.add((z+j)*size+x+i-stride);
  }
  if(layers){
    const moon=bodies[1],r=36+moon.relief;
    impact(moon.x,moon.z,r);
    for(let i=Math.floor(stride/96);i<=Math.floor((stride+size-1)/96);i++)for(let j=0;j*96<size;j++){
      const cx=(i+rand(i,j,34))*96,cz=(j+rand(i,j,35))*96;
      if(Math.hypot(cx-moon.x,cz-moon.z)>1.7*r)impact(cx,cz,8+rand(i,j,36)*27);
    }
  }
  function alien(x,z,body){
    const b=bodies[body],dx=x-b.x,dz=z-b.z,dist=Math.hypot(dx,dz);
    const n=noise(x,z,65,51),grain=noise(x,z,12,53),range=b.relief;
    let h=17+range*n+4*grain,kind,top,color,water=-100,thick=5,base=age.basalt;
    if(body===1){
      const radius=36+range;
      let t=dist/radius;
      // Jittered impact centres keep the rim continuous across chunk seams.
      for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
        const a=i+Math.floor(x/96),c=j+Math.floor(z/96);
        const cx=(a+rand(a,c,34))*96,cz=(c+rand(a,c,35))*96;
        if(Math.hypot(cx-b.x,cz-b.z)>radius*1.7)t=Math.min(t,Math.hypot(x-cx,z-cz)/(8+rand(a,c,36)*27));
      }
      h+=8*Math.exp(-((t-1)**2)*40)-17*bound(1-t*t)+9*bound(1-t*4);
      kind=t<.8?'衝突盆地':t<1.18?'クレーター縁':'月面高地';
      color=t<.8?'#646582':t<1.18?'#ddd8dc':'#9999aa';
      top=t<.85&&rand(x,z,47)<.04?age.meteor:age.regolith;
    }else if(body===2){
      const r=Math.abs(dz-38*Math.sin(dx/87)-12*Math.sin(dx/29)),fan=dx>95&&dx<218&&r<.73*(dx-90);
      h+=13-smooth(bound(1-r/29))*27;
      if(fan)h=12+grain*4;
      kind=fan?'古い扇状地':r<13?'涸れ谷':'赤い台地';
      top=fan?age.cobbles:r<13?age.shale:age.redSand;
      color=fan?'#cbae85':r<13?'#863f35':'#e08b55';base=age.sandstone;
    }else if(body===3){
      const r=Math.abs(dx+Math.sin(dz/48)*17+7*Math.sin(dz/19));
      const crack=r<3+grain*3||Math.abs(Math.sin((x+z*.51)/43))<.035;
      h=crack?-7:9+grain*4+range*n*.4+bound(1-r/14)*9;water=0;
      top=base=age.glacier;kind=crack?'氷海の裂け目':'氷の地殻';color=crack?'#1c567f':'#a2def8';
    }else if(body===4){
      const d=dist/(64+range);
      h=7+grain*6+n*9+36*bound(1-d)-24*bound(1-d*5);
      const vent=d<.35||grain>.82;
      kind=vent?'硫黄噴気孔':'溶岩原';
      top=vent?rand(x,z,80)>.78?age.thermalVent:age.sulphur:age.basalt;
      color=vent?'#ffca36':'#643934';
    }else{
      const lake=n<.35+b.heat*.15||dist<68;
      const dune=(Math.sin(x/5+z/11+b.phase+3*grain)+1)*4;
      h=lake?5+grain:9+range*n*.5+dune;kind=lake?'塩原':'縦列砂丘';
      top=lake?age.halite:age.redSand;color=lake?'#fff1db':'#b9826e';base=age.sandstone;
    }
    let biome,local;
    if(layers){
      const [label,cover]=region(x,z,body);
      biome=label;
      if(body===1||kind==='赤い台地'||kind==='氷の地殻'||kind==='溶岩原'||body===5){
        const patch=body===1?(patches.has(z*size+x-stride)?pockets[1]:null):pocket(x,z,body);
        if(patch)[local,top,color]=patch;
        else top=cover;
      }
    }
    return {x,z,h:Math.floor(h),body,top,base,thick,water,kind,color,biome,local};
  }
  function alienColumn(a,i,p){
    a[i+BOTTOM]=ROCK;
    a.fill(p.base,i+BOTTOM+1,i+p.h+1);
    a.fill(p.top,i+p.h-p.thick+1,i+p.h+1);
    if(p.body===3){
      const floor=-43+Math.round(7*noise(p.x,p.z,37,8));
      a.fill(age.basalt,i+BOTTOM+1,i+floor);
      a.fill(WATER,i+floor,i+(p.h<0?1:-6));

    }
  }
  const zone=x=>Math.floor(x/stride);
  const trenchAxis=z=>941+Math.round(17*Math.sin(z/52+phase));
  if(woods){
    sites.push({name:'東の深海溝',x:trenchAxis(432),z:432,visit:true},{name:'火山島の火口',x:vx+19,z:vz-10,visit:true},
      {name:'マングローブの入江',x:457,z:68,visit:true},{name:'地底樹の岸',x:kx+86,z:course(86)});
    event(36,'海底の沈降','東の海底が帯状に沈み、深い海溝ができた。');
  }
  function coastline(p){
    const {x,z}=p;
    const d=Math.hypot(x-vx-19,z-vz+10);
    if(d<=6){
      p.h-=Math.max(0,4-d)*2.35;
      if(d<3)p.h=Math.min(17+Math.floor(d),p.h);
      p.crater=true;p.kind=d<3?'火口湖':'火口縁';p.color=d<3?'#389193':'#a95039';
    }
    if(x>=310&&x<=585&&z<=140){
      const q=Math.hypot((x-457)/126,(z-68)/64);
      if(q<=1){
        const wet=noise(x,z,16,1717);
        p.h=mix(p.h,-2.4+wet*3.6,smooth(bound((1-q)*4)));
        if(q<.75){
          p.water=-1;p.tidal=true;p.kind='マングローブの入江';p.color='#357f69';p.fault=false;
        }
      }
    }
    if(x<870||z<215||z>803)return;
    const r=Math.abs(x-trenchAxis(z));
    const fraction=smooth(bound((54-r)/32))*smooth(bound(Math.min(z-215,803-z)/85));
    if(!fraction||p.volcanic||p.basin||p.river)return;
    p.h=mix(p.h,-12-66*Math.exp(-r*r/130)-noise(x,z,11,1760)*11,fraction);
    if(p.h< -14){p.trench=true;p.color='#103052';p.kind='海溝';p.water=-1;p.fault=false;}
  }
  function profile(x,z){
    const body=zone(x),u=x-body*stride;
    if(body>=6&&realms)return realms.profile(x,z,body);
    if(body)return alien(x,z,body);
    const coast=smooth(bound((Math.max(x,z)-144)/42));
    const upland=10+(noise(x,z,130,1)-.5)*40+(noise(x,z,39,2)-.5)*15+(noise(x,z,10,3)-.5)*5;
    const p={x,z,u,body,coast,h:upland,water:-1,kind:'丘陵'};
    if(version>=4)p.offset=Math.round((noise(x,z,84,223)-.5)*18);
    if(version>=5)deform(p);
    if(version>=6)erode(p);
    if(version>=7)karst(p);
    if(version>=8)caldera(p);
    if(version>=9)basin(p);
    if(version>=10)climate(p);
    if(woods)coastline(p);
    // Relief passes operate on a continuous height, before voxel rounding.
    p.h=Math.max(-90,Math.min(60,Math.floor(mix(-10,p.h,coast))));
    if(p.h<=-1&&!p.river&&!p.tidal&&!p.trench)p.kind='海底';
    if(layers){
      [p.biome,p.cover]=region(x,z,body);
      if(p.h>=3&&p.h<=49&&!p.river&&!p.shore&&!p.volcanic&&!p.ice&&!p.dune&&!p.cave&&!p.fault&&!p.coastal&&!p.cliff&&!p.basin){
        const patch=pocket(x,z,0);
        if(patch)[p.local,p.cover,p.color]=patch;
      }
    }
    return p;
  }
  const offset=(x,y,z)=>((z&15)*16+(x&15))*height+y-BOTTOM;
  const keyOf=(x,z)=>(z>>4)*1024+(x>>4);
  function column(a,x,z){
    const p=profile(x,z),i=offset(x,0,z),h=p.h;
    if(p.body>=6)return realms.column(a,i,p);
    if(p.body)return alienColumn(a,i,p);
    a.fill(ROCK,i+BOTTOM,i+h+1);
    a.fill(h<=1?SAND:SOIL,i+h-2,i+h+1);
    if(h>1)a[i+h]=p.cover??GRASS;
    if(h<p.water)a.fill(WATER,i+h+1,i+p.water+1);
    if(version>=4){
      a.fill(age.granite,i+BOTTOM+1,i+h-2);
      for(const layer of beds){
        const y=Math.max(BOTTOM+1,layer.floor+p.offset);
        if(y>=h-2)break;
        a.fill(layer.rock,i+y,i+h-2);
      }
    }
    if(p.fault){
      for(let y=h;y>Math.max(h-38,BOTTOM);y--)if(rand(x,z,y)>.35)a[i+y]=age.breccia;
    }
    if(p.river||p.shore)a[i+h]=rand(x,z,55)>.28?age.cobbles:SAND;
    if(p.cliff)a.fill(a[i+h-3],i+h-2,i+h+1);
    if(p.cave)grotto(p,a,i);
    if(p.volcanic){
      a.fill(age.basalt,i+h-17,i+h+1);
      if(p.vent)a[i+h]=age.thermalVent;
      else if(rand(x,z,934)>.96)a[i+h]=age.obsidian;
    }
    if(version>=9)deposits(p,a,i);
    if(p.ice)a.fill(age.glacier,i+h-p.ice+1,i+h+1);
    if(p.dune)a.fill(age.redSand,i+h-6,i+h+1);
    if(p.coastal)a.fill(age.sandstone,i-6,i+h+1);
    if(p.arch){
      a.fill(WATER,i-5,i);
      a.fill(AIR,i,i+5+Math.floor(7*Math.sqrt(1-((x-88)/10)**2)));
    }
    if(p.tidal)a[i+h]=rand(x,z,1872)<.7?ids.SOIL:ids.SAND;
  }
  // Recompute the same grove from both sides of a chunk boundary.
  // Roots live in disjoint 8-block squares, so no claim depends on load order.
  function woodland(a,x0,z0){
    if(version<12||zone(x0))return;
    for(let x=x0-8;x<x0+24;x+=8)for(let z=z0-8;z<z0+24;z+=8){
      const u=x+1+Math.floor(rand(x,z,901)*6),v=z+1+Math.floor(rand(x,z,902)*6);
      if(Math.max(u,v)<194||u<3||v<3||u>size-4||v>size-4)continue;
      const forest=noise(u,v,59,133);
      const thin=forest<.38||rand(x,z,900)>forest*.89;
      if(thin&&!layers)continue;
      const p=profile(u,v),h=p.h;
      if(thin&&p.local!=='桜の林')continue;
      if((layers&&p.cover!==GRASS)||h<3||h>49||p.river||p.shore||p.volcanic||p.ice||p.dune||p.cave||p.fault||p.coastal||p.cliff)continue;
      const pine=h>=24||v>775,stem=3+Math.floor(rand(u,v,903)*3);
      const leaf=p.local==='桜の林'?ids.BLOOM:pine?ids.LEAF:rand(u,v,905)<.15?ids.BLOOM:rand(u,v,906)<.19?ids.GOLD:ids.LEAF;
      for(let i=Math.max(x0,u-2);i<=Math.min(x0+15,u+2);i++)
        for(let j=Math.max(z0,v-2);j<=Math.min(z0+15,v+2);j++){
          const d=Math.hypot(i-u,j-v),at=offset(i,h,j);
          if(!d)for(let k=1;k<=stem;k++)a[at+k]=ids.LOG;
          for(let k=-1;k<=(pine?3:2);k++){
            if(d>(pine?(k===1?1.6:k<0?2.2:k===3?0:1.1):k===2?1.35:2.26))continue;
            if(!a[at+stem+k])a[at+stem+k]=leaf;
          }
        }
    }
  }
  function fetchChunk(x,z){
    const k=keyOf(x,z);
    if(k===recent)return data;
    let a=cache.get(k);
    if(a)cache.delete(k);
    else{
      a=new Uint16Array(chunk*chunk*height);
      const x0=x&~15,z0=z&~15;
      for(let u=x0;u<x0+chunk;u++)for(let v=z0;v<z0+chunk;v++)column(a,u,v);
      if(zone(x0)>=6)realms.paint(x0,z0,(u,y,v,id)=>{a[offset(u,y,v)]=id;});
      else if(wild&&options.density)wild.paint(x0,z0,(u,y,v)=>a[offset(u,y,v)],(u,y,v,id)=>{a[offset(u,y,v)]=id;});
      else woodland(a,x0,z0);
      if(exploration)exploration.paint(x0,z0,(u,y,v,id)=>{a[offset(u,y,v)]=id;});
      for(const [i,id] of edits.get(k)||[])a[i]=id;
      if(cache.size>=limit)cache.delete(cache.keys().next().value);
    }
    cache.set(k,a);recent=k;data=a;return a;
  }
  // Mesh builders can scan a contiguous column without probing the LRU per voxel.
  function columnView(x,z){
    const i=offset(x,BOTTOM,z);
    return fetchChunk(x,z).subarray(i,i+height);
  }
  function read(x,y,z){return fetchChunk(x,z)[offset(x,y,z)];}
  function write(x,y,z,id){
    const i=offset(x,y,z),k=keyOf(x,z);
    fetchChunk(x,z)[i]=id;
    if(!edits.has(k))edits.set(k,new Map());
    edits.get(k).set(i,id);
  }
  const contains=(x,z)=>x>=0&&x<span&&x%stride<size&&z>=0&&z<size;
  function locate(name,accept){
    for(let z=190;z<980;z+=7)for(let x=190;x<980;x+=7){
      const p=profile(x,z);
      if(accept(p)){sites.push({x,z,name});return;}
    }
  }
  if(version>=5){locate('造山帯',p=>p.kind==='褶曲山脈'&&p.h>=26);locate('断層の露頭',p=>p.fault&&p.h>4);}
  const exploration=layers?build({options,profile,zone,bodies,wells,sites,rand,size,stride,ids}):null;
  const wild=woods?woods({profile,rand,noise,options,size,stride,exploration,ids,course,kx,riverZ,bodies,wells}):null;
  history.sort((a,b)=>b.time-a.time);
  return {realms,wild,exploration,bodies,wells,samples:new Map(),columnView,read,write,contains,zone,size,stride,span,profile,history,sites,limit,get resident(){return cache.size;}};
}
if(typeof module!=='undefined')module.exports=makeGeology;
