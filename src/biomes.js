'use strict';
// Profiles determine the climate, while the final block writes are clipped to
// the chunk being built. No reads of neighbouring chunks during generation.
function createBiomes({profile,rand,noise,options,size,stride,exploration,ids,course,kx,riverZ,bodies,wells}){
  const {nature,AIR,WATER,ORE,age,BOTTOM}=ids;
  const {species,rocks}=nature;
  const density=options.density/100;
  const biomeNames=['温帯','灰月','赤土星','氷殻星','硫黄星','塩原星'];
  const habitats={温帯:'678e52',草原:'b1c166',山地:'57775d',寒帯:'8fb5ab',桜林:'f199af',丘陵:'ad924b',
    乾燥地:'c99758',河畔:'579b91',湿地:'65794b',汽水林:'296d58',雨林:'217653',海岸:'eadba3',
    火山:'c0573d',地底:'896ead',海溝:'153054'};
  function zone(p){
    if(p.body)return p.body>=6?p.biome:biomeNames[p.body];
    if(p.trench)return '海溝';
    if(p.volcanic)return '火山';
    if(p.tidal)return '汽水林';
    if(p.local==='桜の林')return '桜林';
    if(p.ice||p.z>815&&p.x<650)return '寒帯';
    if(p.river||p.shore||p.x>148&&p.x<740&&Math.abs(p.z-riverZ(p.x))<18)return '河畔';
    if(p.h<=1||p.coastal)return '海岸';
    if(p.dune||p.cover===age.redSand)return '乾燥地';
    if(p.h>23||p.cliff||p.cover===age.granite)return '山地';
    if(p.h<=5||p.local==='苔の原')return '湿地';
    const humidity=noise(p.x,p.z,95,1661);
    return humidity>.66?'雨林':humidity<.31?'草原':p.h>15?'丘陵':'温帯';
  }
  const chunks=new Map(),anchors=[],reserved=new Map();
  const chunkKey=(x,z)=>(z>>4)*1024+(x>>4);
  function cover(store,s,r){
    for(let i=(s.x-r)>>4;i<=(s.x+r)>>4;i++)for(let j=(s.z-r)>>4;j<=(s.z+r)>>4;j++){
      const key=j*1024+i;
      if(!store.has(key))store.set(key,[]);
      store.get(key).push(s);
    }
  }
  for(const s of exploration.places)cover(reserved,s,s.radius+6);
  for(const s of [...bodies.slice(1),...wells])cover(reserved,{x:s.x,z:s.z,radius:8},14);
  function register(x,y,z,kind,type,habitat,body=0){
    const s={x,y,z,body,kind,type,habitat,key:z*8192+x,spin:Math.floor(rand(x,z,1653)*4)};
    anchors.push(s);cover(chunks,s,6);
  }
  const pool=(list)=>Object.fromEntries([...new Set(list.map(t=>t.zone))].map(k=>[k,list.filter(t=>t.zone===k)]));
  const counts=new Map();
  function pick(pool,x,z){
    const i=counts.get(pool)??Math.floor(rand(x,z,1656)*pool.length);
    counts.set(pool,i+1);return pool[i%pool.length];
  }
  const woods=pool(species),stones=pool(rocks);
  // In each plot, reserve room for the crown and keep the landing squares clear.
  for(let body=0;density&&body<6;body++){
    const step=body?24:11,base=body*stride;
    for(let i=0;i+step<=size;i+=step)for(let j=0;j+step<=size;j+=step){
      const x=base+i+5+Math.floor(rand(base+i,j,1651)*(step-9)),z=j+5+Math.floor(rand(base+i,j,1652)*(step-9));
      if(x<151&&z<151)continue;
      if(reserved.get(chunkKey(x,z))?.some(s=>Math.max(Math.abs(x-s.x),Math.abs(z-s.z))<=s.radius+5))continue;
      const p=profile(x,z),k=zone(p);
      if(p.cave||p.arch||p.vent||p.basin||p.crater||p.kind==='硫黄噴気孔'||p.h>53)continue;
      if(p.h<p.water&&!p.tidal&&!p.trench||p.trench&&p.h> -40||p.tidal&&p.h< -3)continue;
      const chance=rand(x,z,1655);
      const trees=woods[k],stone=stones[k];
      const thick=['桜林','汽水林','雨林','温帯','河畔'].includes(k);
      const fertility=thick ? .92 : ['乾燥地','火山','海岸','草原'].includes(k) ? .29 : .64;
      const growth=density*fertility;
      const outcrop=body ? .19 : p.trench ? .76 : thick ? .18 : .26;
      if(stone&&chance>1-density*outcrop&&(!p.tidal||p.h>=p.water)){
        register(x,p.h,z,'rock',pick(stone,x,z),k,body);
      }else if(trees&&chance<growth&&!p.ice&&(!p.river||p.h>=p.water)){
        const t=pick(trees,x,z);
        if(t.h+p.h+4<71)register(x,p.h,z,'tree',t,k);
      }
    }
  }
  // The limestone gallery has dry banks on both sides of its underground stream.
  for(let i=0;i<24;i++){
    const t=14+i*6,x=kx+t,c=course(t),p=profile(x,c),{width,water}=p.cave;
    const z=c+(i%2?1:-1)*Math.floor(width-1);
    const rock=i%4===3,kind=rock?'rock':'tree';
    if(rand(x,z,1669)>=density)continue;
    register(x,water,z,kind,rock?stones.地底[0]:woods.地底[i%4],'地底');
  }
  const directions=[[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]];
  function paint(x0,z0,read,write){
    const near=chunks.get(chunkKey(x0,z0))||[];
    for(const s of near){
      const {x,y,z,type:t,spin,habitat}=s;
      const cave=habitat==='地底';
      const R=(n)=>rand(x,z,1800+n);
      function put(i,k,j,id,replace=false){
        const u=x+i,v=z+j,h=y+k;
        if(u<x0||v<z0||u>x0+15||v>z0+15||h>=72||h<=BOTTOM)return;
        const old=read(u,h,v);
        if(replace||old===AIR||old===WATER||nature.leaves.includes(old)&&id!==t.crown)write(u,h,v,id);
      }
      function pillar(i,lo,hi,j,id,force=false){
        for(let h=lo;h<=hi;h++)put(i,h,j,id,force);
      }
      function disk(i,h,j,r,id){
        for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++)if(a*a+b*b<=r*r+1)put(i+a,h,j+b,id);
      }
      if(s.kind==='tree'){
        const {log,crown,form,b,r}=t;
        const h=cave?(t.form==='fork'?3:4):t.h+Math.floor(R(1)*3)-1;
        const tuft=(a,k,c,size)=>{
          disk(a,k,c,size,crown);disk(a,k+1,c,Math.max(0,size-1),crown);
          if(size>1)disk(a,k-1,c,size-1,crown);
        };
        const dir=directions[spin*2];
        function branch(dx,dz,length,base,rise){
          let i=0,j=0,k=base;
          for(let n=1;n<=length;n++){
            if(dx){i+=dx;put(i,k,j,log);}
            if(dz){j+=dz;put(i,k,j,log);}
            const next=base+Math.round(n*rise/length);
            pillar(i,Math.min(k,next),Math.max(k,next),j,log);k=next;
          }
          return [i,k,j];
        }
        if(form==='pendant'){
          // A pendant tree roots in the ceiling and terminates above the stream.
          const q=profile(x,z).cave,roof=5+Math.floor((q.width-q.r)*.63);
          pillar(0,2,roof-1,0,log,true);
          for(const [a,c] of directions.filter((_,m)=>m%2===0)){put(a,3,c,log);put(a,2,c,crown);}
          put(0,1,0,crown);continue;
        }
        if(cave){
          pillar(0,1,h,0,log,true);
          for(let n=0;n<b;n++){
            const [a,c]=directions[(spin+2*n)%8];
            const tip=branch(a,c,1,h-2+n%2,0);
            tuft(tip[0],tip[1]+1,tip[2],form==='glow'?1:0);
          }
          put(0,h+1,0,crown);continue;
        }
        const lean=form==='palm'||form==='wind';
        const stem=lean?Math.floor(h*.55):h;
        pillar(0,1,stem,0,log);
        if(form==='giant'||form==='bottle'){
          for(let m=1;m<=h-2;m++)disk(0,m,0,form==='giant'?1:m<h*.52?2:1,log);
          for(const [a,c] of directions)pillar(2*a,-2,1+(a===0||c===0?1:0),2*c,log);
        }
        if(form==='prop'||form==='roots'||form==='knees'){
          for(let n=0;n<b;n++){
            const [a,c]=directions[(spin+Math.floor(8*n/b))%8];
            if(form==='knees')pillar(a*2,-2,1+n%2,c*2,log);
            else{
              const l=form==='prop'?2+n%2:3,at=form==='prop'?Math.min(h-1,4):h-1;
              const [i,k,j]=branch(a,c,l,at,form==='prop'?-2:0);
              pillar(i,-4,k,j,log);
            }
          }
        }
        if(lean){
          const [a,c]=dir;
          branch(a,c,2,stem,h-stem);
          if(form==='palm'){
            for(const [dx,dz] of directions)for(let m=1;m<=r;m++)
              put(2*a+m*dx,h+(m===2?1:m===4?-1:0),2*c+m*dz,crown);
            put(2*a,h+1,2*c,crown);
          }else{
            tuft(2*a,h,2*c,2);
            for(let n=0;n<b;n++){
              const [dx,dz]=directions[(spin*2+n+7)%8];
              const [i,k,j]=branch(dx,dz,2,stem-1+n%2,1);
              tuft(i,k+1,j,1);
            }
          }
        }else if(['tier','spire','giant','knees','pillar'].includes(form)){
          const n0=form==='pillar'?2:Math.floor(h*.32);
          for(let k=n0;k<=h;k++){
            const f=(k-n0)/(h+1-n0);
            const w=form==='pillar'?Math.round(r*Math.sin(Math.PI*f)*.85):Math.max(1,Math.ceil(r*(1-f))-(form==='tier'&&k%2?2:0));
            disk(0,k,0,w,crown);
          }
          put(0,h+1,0,crown);
        }else{
          for(let n=0;n<b;n++){
            const [a,c]=directions[(spin+Math.floor(8*n/b))%8];
            const length=Math.max(1,r-1-(R(n+5)<.33?1:0));
            const base=h-2-(n%2),rise=form==='umbrella'?h-base-1:form==='fan'?h-base:1+n%3;
            const [i,k,j]=branch(a,c,length,base,rise);
            if(form==='fork'||form==='fan'){
              for(const d of [-1,1]){
                put(i+c*d,k,j-a*d,log);put(i+c*d,k+1,j-a*d,log);
                tuft(i+c*d,k+2,j-a*d,1);
              }
            }else tuft(i,k+1,j,form==='dome'?2:1);
            if(form==='veil')pillar(i+a,Math.max(2,k-4-n%2),k,j+c,crown);
          }
          tuft(0,h+1,0,form==='umbrella'?1:2);
        }
      }else{
        const id=t.id,r=cave?2:2+Math.floor(R(1)*3),h=cave?3:3+Math.floor(R(2)*5);
        for(let a=-r;a<=r;a++)for(let c=-r;c<=r;c++){
          const d=Math.hypot(a,c),q=rand(x+a,z+c,1850);
          if(d>r+.3)continue;
          const i=spin%2?a:c,j=spin%2?c:a;
          if(x+i<x0||z+j<z0||x+i>x0+15||z+j>z0+15)continue;
          let top=0;
          switch(t.form){
            case 'column':top=Math.floor(h*(1-d/(r+1))+3*q);break;
            case 'flow':top=1+Math.round(1.6+Math.sin(a*1.4+c*.56));break;
            case 'shelf':top=1+Math.floor((r-a)/3);break;
            case 'steps':top=1+Math.floor((r-d)*1.3);break;
            case 'crag':top=Math.floor(h*(1-d/(r+1))+2*q);break;
            case 'stack':if(d<=r)top=2*(1+Math.min(2,Math.floor(r-d)));break;
            case 'fold':top=2+Math.round(1.5*Math.cos(a)+c*.4);break;
            case 'blade':if(Math.abs(c)<=1)top=Math.max(1,h-Math.abs(a)+c);break;
            case 'tooth':if(Math.abs(a)%2===0&&Math.abs(c)%2===0)top=1+Math.floor(q*h);break;
            case 'arch':
              if(Math.abs(c)<=1){
                const cap=h+Math.round(1.5*(1-Math.abs(a)/r));
                if(Math.abs(a)>=r-1)top=cap;
                else pillar(i,Math.max(2,cap-1-Math.floor(Math.abs(a)*.7)),cap,j,id);
              }break;
            case 'table':if(d<=1.5)top=h;else pillar(i,h-1,h,j,id);break;
            case 'chimney':
              if(d<=1.6)top=d===0?h-2:h;
              else if(d<=r*.87)top=1+Math.floor((r-d)*.74);
              break;
            case 'pillow':top=1+Math.round(1.2*(1+Math.cos(a*2)*Math.sin(c*2)));break;
            case 'froth':if(!d||q>.23)top=1+Math.round((r-d)*.85);break;
            case 'ball':top=Math.round(Math.sqrt(Math.max(0,r*r-d*d)))+1;break;
            case 'geode':for(let k=0;k<=r*2;k++){
              const rad=Math.hypot(d,k-r);
              if(rad<=r+.35&&rad>r-1.15&&(c<1||Math.abs(a)>1))put(i,k,j,rad<=r-.35?ORE:id);
            }break;
          }
          if(top>0){
            const base=cave||!d?0:Math.min(0,profile(x+i,z+j).h-y);
            pillar(i,base,top,j,id);
          }
        }
      }
    }
  }
  return {anchors,chunks,chunkKey,paint,zone,habitats};
}
if(typeof module!=='undefined')module.exports=createBiomes;
