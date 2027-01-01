'use strict';
// One plan per world. An anchor owns an entire footprint, even when the
// chunks on its two sides are visited in reverse order.
function planExploration({options,profile,bodies,wells,sites,rand,size,stride,ids}){
  const {age,AIR,WATER,ROCK,GRASS,LOG,LEAF,GOLD,BLOOM,SAND,WOOD,BRICK,TILE,WHITE,PANE,ORE,LIGHT,
    MOSS,DARK,CYAN,AZURE,MARBLE,STAINED,SAKURA,BOOKS,CHEST,BLUE_LAMP,LANTERN,ROAD,CLAY,CELADON,
    STARRY,PIT_COAL,BONE,HIVE,EGG,FEATHER,ROPE,COMPASS,SILK,HONEY,FLINT,IRON_ORE}=ids;
  const villageNames=['天幕の里','水車の里','瓦屋根の里'];
  const dungeons=['環状神殿の遺跡','黒い支柱の炭鉱','水晶の洞窟','地下書庫','封印墳墓'];
  const small={
    rock:'風削りの巨岩',stack:'重ね岩',gate:'石の門',ring:'環状列石',needle:'針岩群',geode:'割れた晶洞',
    bones:'巨獣の肋骨',skull:'大顎の化石',nest:'枝編みの巣',eggs:'殻の割れた巣',hive:'大蜂の巣',
    tree:'空洞の巨木',stump:'千年の切り株',bloom:'花冠樹',fallen:'苔むした倒木',grove:'黄金の木立',
    ruin:'崩れた見張り塔',arch:'半壊した水道橋',fire:'消えた野営地',well:'枯れ井戸',hut:'旅人の小屋',
    spire:'測量標',cache:'埋もれた物資庫',steps:'行き止まりの階段',pillars:'折れた回廊',flag:'古い道標',
    ice:'氷柱の森',frost:'氷のアーチ',salt:'塩の花',vent:'煙突岩',pit:'陥没孔',dish:'壊れた観測所',
    wreck:'二つに折れた沈没船',anchor:'沈んだ桟橋',reef:'枝サンゴの庭',whale:'海獣の骨床',altar:'水没祭壇',
    pool:'湧き水の泉',mound:'砂に沈む石碑',prism:'六面晶の群れ'
  };
  const common=['rock','stack','gate','ring','needle','geode','bones','skull','nest','eggs','ruin','arch','fire','well','hut','spire','cache','steps','pillars','flag','pit','dish','mound','prism'];
  const regional=[
    ['tree','bloom','stump','fallen','grove','pool','hive'],['geode','dish','ring','bones'],
    ['mound','skull','gate','needle'],['ice','frost','prism','eggs'],
    ['vent','pit','geode','spire'],['salt','mound','prism','bones']
  ];
  const sea=['wreck','whale','reef','altar','anchor'];
  const places=[],chunks=new Map(),byId=new Map(),treasures=[];
  const key=(x,z)=>(z>>4)*1024+(x>>4);
  const density=options.density;
  const villageLoot=[COMPASS,HONEY,SILK],deepLoot=[age.dustGold,PIT_COAL,ORE,BOOKS,age.silverOre];
  function register(c,group,type,variant,name){
    const site={...c,group,type,variant,name,id:c.z*(bodies.length>6?10240:8192)+c.x};
    const {x,y,z}=site;
    const r=group==='village'?13:group==='dungeon'?14:9;
    site.radius=r;
    if(group==='village')site.box=[0,1,-7,villageLoot[variant],1];
    if(group==='dungeon')site.box=[9,-9,-6,deepLoot[variant],variant===1?6:3];
    if(['wreck','cache','hut','altar','fire'].includes(type))
      site.box=[0,1,0,({wreck:age.dustGold,cache:ROPE,hut:HONEY,altar:AZURE,fire:FLINT})[type],2];
    if(site.box){
      const [dx,dy,dz,item,n]=site.box;
      treasures.push({x:x+dx,y:y+dy,z:z+dz,item,n,site:site.id});
    }
    places.push(site);byId.set(site.id,site);
    for(let i=(x-r)>>4;i<=(x+r)>>4;i++)for(let j=(z-r)>>4;j<=(z+r)>>4;j++){
      const k=j*1024+i;
      if(!chunks.has(k))chunks.set(k,[]);
      chunks.get(k).push(site);
    }
  }
  function candidate(body,i,j){
    const base=body*stride,b=bodies[body];
    for(let attempt=0;attempt<8;attempt++){
      // Leave a 16-block margin inside each 64-block plot.
      const x=base+64*i+16+Math.floor(rand(i+base,j,1200+attempt)*32);
      const z=64*j+16+Math.floor(rand(i+base,j,1220+attempt)*32);
      if(!body&&x<180&&z<164)continue;
      if(body&&Math.hypot(x-b.x,z-b.z)<(body===3?64:46))continue;
      if(!body&&[...sites,...wells].some(s=>Math.hypot(s.x-x,s.z-z)<25))continue;
      const p=profile(x,z),wet=!body&&p.h<=-8&&p.kind==='海底';
      if(!wet&&(p.h<2||p.h>54||p.h<=p.water))continue;
      if(p.crater||p.tidal||p.trench||p.kind==='硫黄噴気孔'||p.vent||p.river||p.cave||p.arch||p.basin)continue;
      const around=[[-9,-9],[9,9],[-9,9],[9,-9],[0,11],[0,-11],[11,0],[-11,0]].map(([u,v])=>profile(x+u,z+v));
      if(around.some(q=>Math.abs(q.h-p.h)>5||q.river||q.cave||q.arch||q.h<=q.water&&!wet||wet&&q.h>-5))continue;
      return {x,y:p.h,z,body,wet,rank:rand(i+base,j,1241),flat:Math.max(...around.map(q=>Math.abs(q.h-p.h)))};
    }
  }
  // Rank before applying density. Raising it never moves existing locations.
  for(let body=0;body<6&&density;body++){
    const land=[],water=[];
    for(let i=0;i<size/64;i++)for(let j=0;j<size/64;j++){
      const c=candidate(body,i,j);
      if(c)(c.wet?water:land).push(c);
    }
    if(!body){
      // The coast outside the inset has a reliably deep stretch for a wreck.
      const x=153,start=Math.floor(rand(15,22,1258)*102);
      for(let i=0;i<102;i++){
        const z=20+(start+i)%102,y=profile(x,z).h;
        if(y>-8)continue;
        water.unshift({x,y,z,body,wet:true,rank:-1});break;
      }
    }
    const order=(a,b)=>a.rank-b.rank;
    water.sort(order);land.sort(order);
    const near=c=>Math.hypot(c.x-100,c.z-100);
    if(!body)land.sort((a,b)=>near(a)-near(b));
    const pioneers=land.splice(0,3);
    land.sort(order);land.unshift(...pioneers);
    const pool=regional[body].concat(common);
    let scenery=0,delves=0;
    const offset=Math.floor(rand(body,97,2304)*pool.length);
    for(const [i,c] of land.entries()){
      if(i>=Math.ceil(land.length*density/100))break;
      const style=(i+body+Math.floor(c.rank*31))%3;
      if((!body&&i%24===0)||(body&&i>=36&&i%80===36)){
        register(c,'village','village',style,villageNames[style]);
      }else if(body?i%12===8:i%6===1||i===2||i===4){
        const n=(delves++ + (body?body-1:0))%5;
        register(c,'dungeon','dungeon',n,dungeons[n]);
      }else{
        const type=pool[(offset+scenery++)%pool.length];
        register(c,'landmark',type,Math.floor(rand(c.x,c.z,1253)*4),small[type]);
      }
    }
    for(const [i,c] of water.slice(0,Math.ceil(water.length*density/100)).entries()){
      const type=sea[i%sea.length];
      register(c,'seabed',type,i%3,small[type]);
    }
  }
  // Every district has a village or a vault outside its resource garden.
  for(const b of bodies.slice(6)){
    b.hubs.forEach((hub,i)=>{
      const x=hub.x+40,z=hub.z-24,y=profile(x,z).h,body=b.id;
      const group=i%3===0?'village':'dungeon';
      const name=hub.name+(group==='village'?(body===6?'の魔法市':'の工業市'):(body===6?'の迷宮':'の地下工場'));
      register({x,y,z,body,wet:false,rank:rand(x,z,1220),school:i},group,group,i%(group==='village'?3:5),name);
      const s=places.at(-1),t=treasures.at(-1),w=ids.civilizations.worlds[body];
      t.item=s.box[3]=w.schools[i].raw[11];t.n=s.box[4]=6;
    });
  }
  // Rasterise only the intersecting slice. Terrain edits are replayed last by fetchChunk.
  function paint(x0,z0,write){
    for(const s of chunks.get(key(x0,z0))||[]){
      const {x,y,z,type,variant:v,wet,body}=s;
      const minX=x0-x,maxX=minX+15,minZ=z0-z,maxZ=minZ+15;
      const school=ids.civilizations?.worlds[body]?.schools[s.school];
      const skin=school?new Map([WOOD,DARK,BRICK,WHITE,SAKURA,TILE,CYAN,MARBLE,STARRY,CLAY,ROAD,BLUE_LAMP,LANTERN,LOG,BOOKS].map((id,i)=>[id,school.raw[i%12]])):null;
      function put(i,h,j,id){
        if(skin)id=skin.get(id)??id;
        if(i>=minX&&i<=maxX&&j>=minZ&&j<=maxZ)write(x+i,y+h,z+j,id);
      }
      function fill(i,h,j,u,k,w,id){
        if(skin)id=skin.get(id)??id;
        for(let a=Math.max(minX,i);a<=Math.min(maxX,u);a++)
          for(let b=Math.max(minZ,j);b<=Math.min(maxZ,w);b++)
            for(let c=h;c<=k;c++)write(x+a,y+c,z+b,id);
      }
      const ground=profile(x,z);
      const local=ground.cover||(ground.top===age.meteor?age.regolith:ground.top)||GRASS;
      function pad(r,material){
        // A one-step terrace around the foundation keeps the approach walkable.
        for(let i=Math.max(-r-2,minX);i<=Math.min(r+2,maxX);i++)
          for(let j=Math.max(-r-2,minZ);j<=Math.min(r+2,maxZ);j++){
            const d=(type==='village'||type==='dungeon'?Math.max(Math.abs(i),Math.abs(j)):Math.floor(Math.hypot(i,j)))-r;
            if(d>2)continue;
            const land=profile(x+i,z+j);
            const h=d<=0?0:Math.max(-d,Math.min(d,land.h-y));
            fill(i,Math.min(h,land.h-y)-2,j,i,h-1,j,wet?SAND:body?age.basalt:ROCK);
            put(i,h,j,d>0&&!wet?(land.cover||land.top||material):material);
            fill(i,h+1,j,i,Math.max(14,land.h-y+9),j,AIR);
            if(wet)fill(i,h+1,j,i,-1-y,j,WATER);
          }
      }
      function arch(i,j,h,id,lamp){
        for(const d of [-2,2])fill(i+d,1,j,i+d,h-1,j,id);
        fill(i-2,h,j,i+2,h,j,id);
        if(lamp)put(i,h+1,j,lamp);
      }
      function house(a,b,style,side){
        const wall=[CLAY,WOOD,WHITE][style],roof=[SAKURA,CYAN,TILE][style];
        fill(a-2,0,b-2,a+2,0,b+2,WOOD);
        for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
          if(Math.max(Math.abs(i),Math.abs(j))!==2)continue;
          const post=Math.abs(i*j)===4;
          fill(a+i,1,b+j,a+i,3,b+j,post?DARK:wall);
          if(!i&&j===side*2)fill(a,1,b+j,a,2,b+j,AIR);
          else if(!i||!j)put(a+i,2,b+j,PANE);
        }
        for(let n=0;n<=3;n++){
          if(!style)fill(a-3+n,4+n,b-3+n,a+3-n,4+n,b+3-n,roof);
          else for(const d of [-1,1])fill(a+d*(3-n),4+n,b-3,a+d*(3-n),4+n,b+3,roof);
          if(n&&style)for(const d of [-2,2])fill(a-3+n,3+n,b+d,a+3-n,3+n,b+d,wall);
        }
        put(a,3,b+side*2,LANTERN);
        put(a-1,1,b-side,BOOKS);put(a+1,1,b-side,roadStone);
      }
      const roadStone=[age.sandstone,BRICK,MARBLE][v%3];
      if(type==='village'){
        pad(11,local);
        fill(-1,0,-10,1,0,11,ROAD);fill(-10,0,-1,10,0,1,ROAD);
        for(const a of [-7,7]){
          fill(a,0,-7,a,0,7,ROAD);
          house(a,-6,v,1);house(a,6,v,-1);
        }
        house(0,-7,v,1);
        for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
          if(i||j)put(i,1,j,roadStone);
          else put(i,0,j,body?ORE:WATER);
        }
        for(const i of [-1,1])fill(i,2,0,i,4,0,DARK);
        fill(-2,5,-1,2,5,1,[SAKURA,CYAN,TILE][v]);put(0,4,0,LANTERN);
        for(const d of [-1,1])for(const j of [-10,10]){
          fill(d*4,1,j,d*4,3,j,DARK);put(d*4,4,j,LANTERN);
        }
        arch(0,10,4,DARK,[STAINED,BLUE_LAMP,LIGHT][v]);
        if(v===1){
          fill(9,0,-3,10,0,3,WATER);
          for(const j of [-2,-1,0,1,2])for(const h of [1,2,3,4,5])
            if(Math.abs(j)+Math.abs(h-3)<=2&&Math.abs(j)+Math.abs(h-3)!==1)put(9,h,j,WOOD);
        }
      }else if(type==='dungeon'){
        const wall=[MOSS,age.shale,age.basalt,BRICK,age.sandstone][v],lamp=[LIGHT,LANTERN,BLUE_LAMP,LANTERN,age.saltLight][v];
        pad(11,local);
        fill(-3,0,7,3,0,11,v===1?age.shale:ROAD);
        arch(0,10,4,v===1?DARK:wall,lamp);
        for(const i of [-5,5]){
          fill(i,1,9,i,3+v%3,9,wall);put(i,4+v%3,9,lamp);
        }
        // All halls have a continuous stone liner, including below rivers or ice.
        function room(x1,z1,x2,z2,h=4){
          fill(x1-1,-11,z1-1,x2+1,h-9,z2+1,wall);
          fill(x1,-9,z1,x2,h-10,z2,AIR);
        }
        room(-3,-10,3,0,5);room(6,-9,10,-3);room(-10,-9,-6,-3);
        fill(-9,-9,-7,9,-7,-5,AIR);
        for(let n=0;n<=10;n++){
          const j=10-n;
          fill(-2,-n-1,j,2,-n,j,wall);
          fill(-1,-n+1,j,1,Math.max(-n+4,0),j,AIR);
          for(const i of [-2,2])fill(i,1-n,j,i,0,j,n%4===0&&n>1?lamp:wall);
        }
        // Reopen the junction after the stair liner.
        fill(-1,-9,-1,1,-6,0,AIR);
        for(const i of [-8,0,8])put(i,-6,-8,lamp);
        if(v===0){
          // A second route around the rear of the temple joins both wings.
          fill(-10,-11,-13,10,-6,-10,wall);
          fill(-9,-9,-12,9,-7,-11,AIR);
          for(const i of [-8,8])fill(i-1,-9,-11,i+1,-7,-9,AIR);
          for(const i of [-6,-3,0,3,6]){
            put(i,-6,-12,LIGHT);
            fill(i,1,-6,i,2+Math.abs(i)%4,-6,MOSS);
          }
          for(const i of [-2,2])for(const j of [-9,-3]){
            fill(i,-9,j,i,-6,j,MARBLE);put(i,-5,j,LIGHT);
          }
          fill(-9,-10,-8,-7,-10,-4,CELADON);
          fill(-8,-9,-7,-8,-8,-5,STARRY);
        }else if(v===1){
          // The eastern drift follows a seam past the first crosscut.
          fill(6,-11,-2,10,-6,7,wall);
          fill(7,-9,-3,9,-7,6,AIR);
          for(const j of [0,3,6]){
            for(const i of [7,9])fill(i,-9,j,i,-7,j,LOG);
            put(8,-7,j,LANTERN);put(8,-10,j,ROAD);
          }
          fill(6,-9,1,6,-7,5,PIT_COAL);fill(10,-9,1,10,-8,4,IRON_ORE);
          for(let j=-10;j<0;j++){
            for(const i of [-1,1])put(i,-10,j,j%2?DARK:ROAD);
            if(j%3===0){
              for(const i of [-3,3])fill(i,-9,j,i,-7,j,LOG);
              fill(-3,-6,j,3,-6,j,DARK);
            }
          }
          for(const i of [-11,11])fill(i,-9,-9,i,-8,-3,PIT_COAL);
          fill(-10,-10,-8,-7,-10,-4,PIT_COAL);
          fill(-10,-9,-9,-10,-9,-8,IRON_ORE);
        }else if(v===2){
          for(let i=-9;i<10;i+=3)for(const j of [-9,-3]){
            fill(i,-9,j,i,-9+Math.floor(rand(x+i,z+j,500)*3),j,i%2?AZURE:ORE);
          }
          // Geode with a high vault and a shallow reflecting pool.
          for(let i=-5;i<=5;i++)for(let j=-5;j<=5;j++){
            const r=i*i+j*j;if(r>25)continue;
            const h=-6+Math.round(Math.sqrt(25-r)*.7);
            fill(i,-9,j-6,i,h,j-6,AIR);
            put(i,h+1,j-6,r%4?AZURE:BLUE_LAMP);
          }
          fill(-9,-10,-8,-7,-10,-4,STAINED);
          fill(-9,-10,-5,-7,-10,-4,WATER);
          for(const i of [-9,-3,3,9])fill(i,1,-4,i,2+Math.abs(i)%4,-4,AZURE);
          put(0,-6,-8,BLUE_LAMP);
        }else if(v===3){
          for(const i of [-10,-6,6,10])for(const j of [-9,-4])fill(i,-9,j,i,-7,j+1,BOOKS);
          for(const j of [-10,-2])fill(-3,-9,j,3,-7,j,BOOKS);
          fill(-1,-9,-2,1,-7,-2,AIR);
          // The shelves make alternating aisles, with a side reading room.
          for(const i of [-2,2])fill(i,-9,i<0?-9:-7,i,-7,i<0?-6:-4,BOOKS);
          room(-10,0,-6,5);
          fill(-9,-9,-3,-8,-7,1,AIR);
          for(const j of [2,4])fill(-10,-9,j,-8,-7,j,BOOKS);
          put(-7,-6,3,LANTERN);
        }else{
          for(const i of [-9,-6,6])fill(i,-9,-8,i,-9,-5,MARBLE);
          for(const i of [-2,2])fill(i,-9,-8,i,-9,-4,age.basaltBrick);
          // A sealed niche beyond the last sarcophagus can be excavated.
          fill(-3,-11,-13,3,-6,-10,wall);
          fill(-2,-9,-12,2,-7,-11,AIR);
          put(0,-9,-10,BONE);put(0,-8,-10,age.goldOre);
          fill(-1,-9,-12,1,-9,-12,age.silverOre);put(0,-7,-12,lamp);
          for(let n=0;n<4;n++)fill(-5+n,1+n,-8+n,5-n,1+n,2-n,wall);
        }
      }else{
        pad(['bones','whale','wreck','arch','tree','fallen'].includes(type)?7:5,wet?SAND:local);
        const stone=body===3?age.glacier:body===5?age.halite:[age.granite,age.basalt,age.breccia,MOSS][v];
        const disc=(i,h,j,r,id)=>{
          for(let u=-r;u<=r;u++)for(let w=-r;w<=r;w++)if(u*u+w*w<=r*r)put(i+u,h,j+w,id);
        };
        const crown=(i,h,j,r,id)=>{
          for(let n=-r;n<=r;n++)disc(i,h+n,j,Math.floor(Math.sqrt(r*r-n*n)),id);
        };
        switch(type){
          case 'rock':
            crown(0,3,0,4,stone);crown(-2,3,1,3,stone);crown(3,1,-2,2,stone);break;
          case 'stack':
            for(let n=0;n<4;n++){disc(n%2,1+2*n,0,2,stone);disc(n%2,2+2*n,0,1,stone);}break;
          case 'gate':case 'frost':
            for(let j=-1;j<=1;j++)arch(0,j,type==='gate'?5:8,type==='gate'?stone:age.glacier);break;
          case 'ring':case 'needle':case 'prism':case 'ice':
            for(let n=0;n<8;n++){
              const i=Math.round(Math.sin(n*Math.PI/4)*4),j=Math.round(Math.cos(n*Math.PI/4)*4);
              const h=type==='ring'?3:2+Math.floor(9*rand(x+i,z+j,41));
              fill(i,1,j,i,h,j,({prism:AZURE,ice:age.glacier})[type]||stone);
              if(type==='prism')put(i,h+1,j,ORE);
            }break;
          case 'geode':
            crown(0,2,0,3,stone);crown(0,2,0,2,AZURE);fill(-1,1,1,1,4,4,AIR);put(0,2,0,ORE);break;
          case 'bones':case 'whale':
            fill(-6,1,0,6,1,0,BONE);
            for(let i=-5;i<6;i+=2)for(const d of [-1,1]){
              const r=4-Math.floor(Math.abs(i)/2);
              fill(i,1,Math.min(0,d*r),i,1,Math.max(0,d*r),BONE);
              fill(i,1,d*r,i,r,d*r,BONE);put(i,r+1,d*(r-1),BONE);
            }
            fill(-7,1,-1,-6,2,1,MARBLE);break;
          case 'skull':
            crown(0,3,0,3,BONE);fill(-2,1,1,2,2,4,AIR);
            for(const d of [-1,1]){fill(d,4,1,d,4,3,AIR);fill(d*2,1,2,d*2,3,2,MARBLE);}break;
          case 'nest':case 'eggs':case 'hive':
            for(let n=0;n<3;n++){disc(0,n+1,0,2+n,DARK);disc(0,n+1,0,1+n,n?AIR:WOOD);}
            for(const d of [-1,1])fill(d,2,0,d,3,0,type==='hive'?HIVE:type==='eggs'?EGG:FEATHER);
            fill(-1,2,3,1,3,4,AIR);break;
          case 'tree':case 'bloom':case 'stump':case 'grove':
            for(const i of type==='grove'?[-3,3]:[0]){
              const r=type==='tree'?6:3,h=type==='stump'?4:7+r;
              for(let n=1;n<=h;n++)disc(i,n,0,i?1:2,LOG);
              if(!i)fill(-1,1,-1,1,h,1,AIR);
              if(type!=='stump'){
                const leaf=type==='bloom'?BLOOM:i?GOLD:LEAF;
                crown(i,h+1,0,r,leaf);
                for(const d of [-1,1]){
                  fill(i+Math.min(0,d*3),h-3,0,i+Math.max(0,d*3),h-3,0,LOG);
                  crown(i+d*3,h-1,d,2,leaf);
                }
              }
              if(!i)fill(0,1,1,0,3,2,AIR);
            }break;
          case 'fallen':
            fill(-7,1,-1,6,2,1,LOG);fill(-5,3,-1,3,3,0,MOSS);fill(-2,3,1,-2,4,1,LOG);break;
          case 'ruin':
            for(let h=1;h<=7;h++){
              fill(-2,h,-2,2,h,-2,MOSS);
              fill(-2,h,-2,-2,h,2,BRICK);
              if(h<=4)fill(2,h,-2,2,h,0,BRICK);
            }
            fill(-1,4,-2,0,5,-2,AIR);break;
          case 'arch':
            for(const i of [-4,0,4])arch(i,0,5,MOSS);
            fill(-6,6,-1,6,6,-1,BRICK);break;
          case 'fire':
            for(const d of [-1,1]){fill(-2,1,d*2,2,1,d*2,LOG);put(d,1,0,ROCK);}break;
          case 'well':case 'pit':case 'pool':
            for(let n=-4;n<=1;n++)disc(0,n,0,type==='pit'?4:2,type==='well'?BRICK:stone);
            for(let n=-3;n<=1;n++)disc(0,n,0,type==='pit'?3:1,n<1&&type==='pool'?WATER:AIR);
            if(type==='well')arch(0,0,4,DARK);
            if(type==='pit')for(let n=0;n<4;n++)put(0,-3+n,-1+n,stone);
            else for(let n=0;n<4;n++)put(n%2,-3+n,1-Math.floor(n/2),stone);
            break;
          case 'hut':house(0,0,v%3,1);break;
          case 'spire':case 'flag':
            fill(0,1,0,0,type==='spire'?8:4,0,DARK);
            if(type==='spire'){fill(-2,7,0,2,7,0,WHITE);put(0,9,0,BLUE_LAMP);}
            else fill(1,3,0,3,4,0,TILE);break;
          case 'cache':fill(-2,1,-2,2,2,-1,BRICK);fill(-2,1,0,-2,1,2,DARK);break;
          case 'steps':for(let n=-4;n<=3;n++)fill(n,1,-1,n,n+5,1,BRICK);break;
          case 'pillars':for(const i of [-4,-1,2])for(const d of [-2,2])fill(i,1,d,i,3+Math.abs(i+d)%4,d,MARBLE);break;
          case 'salt':crown(0,3,0,2,age.halite);for(const d of [-3,3])for(const j of [-2,2])disc(d,2,j,2,age.halite);break;
          case 'vent':for(const d of [-2,0,2]){fill(d,1,d,d,6+d,d,age.basalt);put(d,7+d,d,age.sulphur);}break;
          case 'dish':fill(0,1,0,0,6,0,DARK);disc(0,5,0,3,WHITE);disc(0,5,0,2,AIR);disc(0,4,0,2,WHITE);put(0,6,0,CYAN);break;
          case 'mound':disc(0,1,0,4,age.redSand);disc(0,2,0,2,age.redSand);fill(-1,3,0,1,5,0,STARRY);break;
          case 'wreck':
            for(let n=-7;n<=7;n++){
              if(n===2)continue;
              const j=n>2?2:0,w=Math.abs(n)>5?1:2;
              fill(n,0,j-w,n,0,j+w,DARK);
              for(const d of [-1,1])fill(n,1,j+d*w,n,Math.abs(n)>5?3:2,j+d*w,WOOD);
            }
            fill(-3,1,0,-3,6,0,LOG);fill(-5,5,0,-1,5,0,DARK);fill(4,2,1,6,2,3,WOOD);break;
          case 'anchor':for(const i of [-3,0,3])for(const d of [-1,1])fill(i,1,d,i,4,d,LOG);
            fill(-3,3,-1,1,3,1,WOOD);break;
          case 'reef':for(const i of [-3,0,3])for(const j of [-2,2]){
            fill(i,1,j,i,4,j,SAKURA);fill(i-1,2,j,i+1,2,j,SAKURA);put(i+1,3,j,STAINED);
          }break;
          case 'altar':disc(0,0,0,4,MARBLE);for(const i of [-2,2])arch(0,i,4,CELADON,LIGHT);break;
        }
      }
      if(s.box)put(...s.box.slice(0,3),CHEST);
    }
  }
  return {options,places,byId,treasures,paint,small,dungeons,villageNames};
}
if(typeof module!=='undefined')module.exports=planExploration;
