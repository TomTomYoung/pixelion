'use strict';
// The two extra survey squares use the same chunk cache and edit overlay
// as the home world. A hub has a clear central landing pad, then outcrops.
function planCivilizations({bodies,sites,satellite,rand,noise,ids,stride,options}){
  const {worlds}=ids.civilizations,{BOTTOM,WATER,AIR}=ids;
  satellite(worlds[6].name,[.69,.54,.96],126,'霊脈の開花','水晶の脈が地表に届き、浮遊林と光の環を育んだ。');
  satellite(worlds[7].name,[.44,.79,.92],42,'環状都市の建設','鉱床の上に組立区が作られ、電力網が大陸を横断した。');
  const plots=[[2,2],[1,2],[3,2],[2,1],[2,3],[1,1],[3,3],[3,1],[1,3],[0,1],[4,3],[3,0],[1,4],[0,3],[4,1],[1,0],[3,4]];
  const offsetFor=n=>[(n%4-1.5)*5+.5,14+Math.floor(n/4)*4];
  for(const b of bodies.slice(6)){
    const w=worlds[b.id],base=b.id*stride;
    b.hubs=plots.map(([u,v],n)=>{
      const x=base+104+204*u+Math.floor(rand(n,b.id,612)*23)-11;
      const z=104+204*v+Math.floor(rand(n,b.id,751)*23)-11;
      const hub={name:w.schools[n].zone,x,z,h:16+Math.floor(rand(n,b.id,713)*8),visit:true,school:n};
      sites.push(hub);return hub;
    });
    Object.assign(b,{x:b.hubs[0].x,z:b.hubs[0].z});
    Object.assign(sites.find(s=>s.x>=base&&s.x<base+1024&&s.school===undefined),{x:b.x,z:b.z});
    b.history.splice(1,0,{time:2600,label:w.magic?'星晶層の隆起':'鉄殻の凝固',note:w.magic?'発光性の鉱石が雲海の上に露出した。':'合金の地殻に蓄電結晶が析出した。'});
  }
  function profile(x,z,body){
    const w=worlds[body],b=bodies[body];
    const dx=w.magic?48*(noise(x,z,83,931)-.5):0,dz=w.magic?48*(noise(x,z,71,932)-.5):0;
    let hub,best=Infinity;
    for(const t of b.hubs){
      const a=x-t.x+dx,c=z-t.z+dz,d=w.magic?a*a+c*c:Math.max(Math.abs(a),Math.abs(c))+.1*Math.abs(c);
      if(d<best){best=d;hub=t;}
    }
    const s=w.schools[hub.school],u=x-hub.x,v=z-hub.z,dist=Math.max(Math.abs(u),Math.abs(v));
    const span=options.span||128;
    const high=noise(x,z,Math.max(52,span),991),small=noise(x,z,26,992);
    let h=w.magic?Math.round(4+high*28+small*8+3*Math.cos((x+z)/31)):
      9+Math.floor(high*6)*3+Math.floor(small*2)*2;
    if(!w.magic&&(x%96<5||z%96<5))h=8;
    if(dist<48)h=hub.h+Math.round((h-hub.h)*Math.max(0,(dist-25)/23));
    if(Math.abs(u-40)<=18&&Math.abs(v+24)<=18)h=hub.h;
    const water=w.magic?10:8;
    const patch=rand(x>>2,z>>2,345);
    const n=patch<.09?1+Math.floor(rand(x>>2,z>>2,936)*11):0;
    const top=s.raw[n];
    return {x,z,body,hub,u,v,dist,h,water,top,base:w.common[0],kind:s.zone,biome:s.name+(w.magic?'の霊脈':'工区'),color:'#'+s.color};
  }
  function column(a,k,p){
    const w=worlds[p.body],s=w.schools[p.hub.school];
    a.fill(p.base,k+BOTTOM,k+p.h-2);
    a.fill(p.top,k+p.h-2,k+p.h+1);
    if(p.h<p.water)a.fill(WATER,k+p.h+1,k+p.water+1);
    // Each province has twelve discoverable seams plus its surface deposits.
    for(let n=0;n<12;n++){
      const y=p.h-6-n*9-Math.floor(noise(p.x,p.z,16,368+n)*4);
      if(rand(p.x>>2,p.z>>2,830+n)<.34)a.fill(s.raw[n],k+y-1,k+y+1);
    }
    if((p.x+p.z)%5===0)a[k+p.h-4]=w.common[1];
  }
  function paint(x0,z0,write){
    const body=Math.floor(x0/stride),w=worlds[body],b=bodies[body];
    function draw(x,y,z,school){
      const {raw:r}=school;
      function box(i,h,j,l,t,d,id){
        const x1=Math.max(x0,x+i),x2=Math.min(x0+16,x+i+l),z1=Math.max(z0,z+j),z2=Math.min(z0+16,z+j+d);
        for(let u=x1;u<x2;u++)for(let v=z1;v<z2;v++)for(let k=0;k<t;k++)write(u,y+h+k,v,id);
      }
      const stone=w.common[0],glow=w.common[1];
      // Raised clusters and an exposed central sample. Their coordinates
      // are also used by the recipe navigator, never copied into save data.
      for(let n=0;n<12;n++){
        const [i,j]=offsetFor(n);
        box(i-1,1,j,3,1,2,r[n]);box(i,2,j,1,1+n%3,1,r[n]);
      }
      box(-1,1,8,3,1,1,r[0]);box(2,1,8,2,1,1,r[1]);
      box(-4,1,8,2,1,1,r[2]);
      for(let i=-4;i<=4;i++)for(let j=-8;j<=10;j++){
        if(Math.abs(i)===4||j%6===0)box(i,0,j,1,1,1,Math.abs(i)===4?r[4]:stone);
      }
      if(w.magic){
        // A hollow aureole, twin observatories and hanging crystals.
        for(let i=-9;i<=9;i++)for(let h=-9;h<=9;h++){
          const q=Math.hypot(i,h);
          if(q>7&&q<=8.5)box(i,10+h,-18,1,1,2,(i*h)%5?stone:glow);
          if(q>5.5&&q<=6.2)box(i,10+h,-17,1,1,1,glow);
        }
        for(const sign of [-1,1]){
          const c=sign*14;
          box(c-2,1,-16,5,11,5,r[3]);box(c-3,10,-17,7,2,7,stone);
          for(let d=3;d>=0;d--)box(c-d,12+(3-d)*2,-14-d,d*2+1,2,d*2+1,d%2?r[7]:r[10]);
          box(c,20,-14,1,3,1,glow);
          for(let h=1;h<=9;h+=3)box(c,h,-11,1,2,1,glow);
          box(sign*7,1,-17,1,6,1,r[6]);
        }
        for(let h=0;h<7;h++){
          const d=3-Math.abs(3-h);
          box(-d,7+h,-17,d*2+1,1,1,h===3?r[4]:glow);
        }
      }else{
        // Turbine hall with a raised transport line and radiator fins.
        for(const sign of [-1,1]){
          const c=sign*13;
          for(let j=-19;j<=6;j+=8){
            const h=16-(j+19)/2;
            box(c-3,1,j,7,h,6,stone);
            for(let t=2;t<=h;t+=4)box(c-3,t,j,7,1,6,r[3]);
            box(c-2,h+1,j+1,5,2,4,r[6]);box(c,h+3,j+2,1,4,1,glow);
            for(let t=-2;t<=2;t+=2)box(c+t,2,j+6,1,h-3,1,r[4]);
          }
        }
        box(-16,10,-15,33,3,4,stone);box(-16,11,-11,33,1,1,glow);
        for(let i=-9;i<=9;i+=18)box(i,1,-15,2,9,4,r[5]);
        for(let i=-6;i<=6;i++)for(let j=-6;j<=6;j++){
          const q=Math.hypot(i,j);
          if(q<5&&q>3||q<6&&q>4&&(i*j===0||Math.abs(i)===Math.abs(j)))box(i,11+j,-10,1,1,2,glow);
          if(q<2)box(i,11+j,-10,1,1,2,r[2]);
        }
        for(let i=-5;i<=5;i+=5)box(i,1,-20,2,5,2,r[9]);
      }
      for(let i of [-11,11]){
        box(i-1,1,10,3,2,3,stone);box(i,3,10,1,3,1,glow);
        // A second face of the seam is exposed in front of the cooling fins.
        if(!w.magic)box(i,3,12,1,3,1,glow);
        box(i-1,1,-12,3,3,2,glow);
      }
    }
    for(const hub of b.hubs)if(Math.abs(hub.x-x0-8)<35&&Math.abs(hub.z-z0-8)<35)draw(hub.x,hub.h,hub.z,w.schools[hub.school]);
    // Each feature is painted into every intersected chunk, with a stable
    // seed regardless of the order in which the player visits those chunks.
    for(let i=(x0>>4)-1;i<=(x0>>4)+1;i++)for(let j=(z0>>4)-1;j<=(z0>>4)+1;j++){
      const x=i*16+4+Math.floor(rand(i,j,397)*8),z=j*16+4+Math.floor(rand(i,j,398)*8);
      if(x<body*stride||x>=body*stride+1024||z<0||z>=1024)continue;
      const p=profile(x,z,body),s=w.schools[p.hub.school],r=s.raw;
      if(p.dist<29||Math.abs(p.u-40)<23&&Math.abs(p.v+24)<23||p.h<=p.water||rand(i,j,414)>options.density/100)continue;
      const big=rand(i,j,402)<.22,ht=big?13:5+Math.floor(rand(i,j,406)*5);
      for(let u=Math.max(x0,x-5);u<=Math.min(x+5,x0+15);u++)for(let v=Math.max(z0,z-5);v<=Math.min(z+5,z0+15);v++){
        const a=Math.abs(u-x),c=Math.abs(v-z),d=Math.hypot(a,c);
        const put=(y,id)=>write(u,p.h+y,v,id);
        if(w.magic){
          if(big){
            const size=Math.ceil(5-d);
            if(size>0){for(let y=0;y<size;y++)put(18-y,r[6]);put(19,r[1]);if(!d)for(let y=20;y<=25;y++)put(y,w.common[1]);}
          }else{
            if(!d)for(let y=1;y<=ht;y++)put(y,r[1]);
            for(let h=-2;h<=3;h++)if(d+Math.abs(h)*.82<4+rand(u,v,783))put(ht+h,h===3?r[5]:d>3?r[4]:r[2]);
            if(d<4&&d>=3&&rand(u,v,747)<.18)for(let k=1;k<=4;k++)put(ht-k,w.common[1]);
          }
        }else if(Math.max(a,c)<(big?4:2)){
          for(let y=-2;y<ht;y++)put(y,y%5===3?r[8]:y%5===0?r[5]:r[3]);
          put(ht,r[9]);if(a===0&&c===0)for(let y=1;y<=3;y++)put(ht+y,w.common[1]);
        }
      }
    }
  }
  return {profile,column,paint,offsetFor};
}
if(typeof module!=='undefined')module.exports=planCivilizations;
