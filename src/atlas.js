'use strict';
// Island boundaries come from the same per-column terrain mask as the deposits.
let lastIsland=-1,atlasSelection=0;
const regionTitle=i=>habitats[regions[i]]?.name||(i===0?'風車の島':'浮島 '+(i+1));
function habitatText(p){
  if(!planet?.wild||p.body||p.h<p.water&&!p.trench&&!p.tidal)return '';
  return ' ・ '+(p.cave&&player.y<p.h-2?'地底':planet.wild.zone(p));
}
function localRegion(){
  if(planet&&outer(player.x,player.z)){
    const b=planet.bodies[planet.zone(player.x)];
    const p=planet.profile(Math.floor(player.x),Math.floor(player.z));
    return b.name+' ・ '+(inSpace(player.y)?'宇宙空間':p.kind+habitatText(p));
  }
  if(player.y<4)return depthName();
  if(inSpace(player.y))return '宇宙空間 ・ '+closestRock().name+' 周辺';
  const i=islandAt(player.x,player.z);
  return i<0?'島の間':regionTitle(i);
}
function announceRegion(){
  if(player.y>=BAND||player.y<4||vessel?.flying)return;
  const i=islandAt(player.x,player.z);
  if(i<0||i===lastIsland)return;
  if(lastIsland>=0&&regions.length)toast((i+1)+'　'+regionTitle(i),1700);
  lastIsland=i;
}
function drawAtlas(){
  const map=$('atlasMap'),g=map.getContext('2d'),unit=map.width/N;
  const water=g.createLinearGradient(0,0,0,map.height);
  water.addColorStop(0,'#143c52');water.addColorStop(1,'#0c253c');
  g.fillStyle=water;g.fillRect(0,0,map.width,map.height);
  for(let x=0;x<N;x+=12){
    g.fillStyle='#679fad3d';g.fillRect(x*unit,0,2,map.height);g.fillRect(0,x*unit,map.width,2);
  }
  for(let z=0;z<N;z++)for(let x=0;x<N;x++){
    const i=islandAt(x,z);if(i<0)continue;
    const edge=foodSteps.some(([u,v])=>islandAt(x+u,z+v)!==i);
    const h=surface(x,z,true),id=get(x,h-1,z);
    if(!h)continue;
    const p=x*unit,q=z*unit;
    if(edge){g.fillStyle='#071d33';g.fillRect(p,q+6,unit,unit);}
    g.fillStyle=edge?(i===atlasSelection?'#fff0a4':'#badccc'):
      id===WATER?'#38add0':habitats[regions[i]]?.color||'#7dbb78';
    g.fillRect(p,q,unit,unit);
    if(!edge){
      const slope=surface(x-1,z-1,true)-h;
      if(slope){g.fillStyle=slope>0?'#0b20364a':'#fffee330';g.fillRect(p,q,unit,unit);}
    }
  }
  g.textAlign='center';g.textBaseline='middle';g.font='23px "Noto Sans CJK JP", "Yu Gothic", sans-serif';
  for(const [i,[x,z]] of islands.entries()){
    const picked=i===atlasSelection;
    g.beginPath();g.arc((x+.5)*unit,(z+.5)*unit,picked?24:20,0,TAU);
    g.fillStyle=picked?'#ffda72':'#10293ee8';g.fill();
    g.lineWidth=3;g.strokeStyle=picked?'#fff4cf':'#c6f2f5';g.stroke();
    g.fillStyle=picked?'#182937':'white';g.fillText(i+1,(x+.5)*unit,(z+.5)*unit+1);
  }
  g.save();g.translate(mineMouth.x*unit,mineMouth.z*unit);
  g.fillStyle=atlasSelection===islands.length?'#ffdb77':'#66f4e1';
  g.strokeStyle='#083241';g.lineWidth=4;g.beginPath();
  g.moveTo(0,21);g.lineTo(-21,-16);g.lineTo(21,-16);g.closePath();g.fill();g.stroke();
  g.fillStyle='#0a3849';g.fillText('坑',0,-4);g.restore();
  g.fillStyle='white';g.fillText('N',map.width-28,27);
  g.save();g.translate(player.x*unit,player.z*unit);g.rotate(player.yaw);
  g.beginPath();g.moveTo(0,-22);g.lineTo(14,16);g.lineTo(0,10);g.lineTo(-14,16);g.closePath();
  g.lineJoin='round';g.strokeStyle='#092137';g.lineWidth=7;g.stroke();g.fill();g.restore();
}
function selectIsland(i){
  const count=islands.length+1;
  atlasSelection=(i+count)%count;
  const sea=atlasSelection===islands.length;
  const h=habitats[regions[atlasSelection]],n=atlasSelection+1;
  const [x,z]=sea?[mineMouth.x-.5,mineMouth.z-.5]:islands[atlasSelection],dist=Math.round(Math.hypot(x+.5-player.x,z+.5-player.z));
  $('here').textContent='現在地　'+localRegion();
  $('atlasSeed').textContent=worldName(currentWorld);
  $('isleName').textContent=(sea?'海 ・ 潮見坑':n+'　'+regionTitle(atlasSelection))+' ・ '+dist+'マス';
  $('isleName').style.color=h?.color||'#e9f6eb';
  $('supplies').replaceChildren();
  if(sea||h)for(const id of sea?[SHELL,MUD,IRON_ORE,SILVER_ORE,TITAN_ORE]:h.focus){
    const el=document.createElement('span'),img=new Image();
    img.src=cubeIcon(id);img.alt='';el.append(img,materials[id][0]);$('supplies').append(el);
  }
  $('isleNote').textContent=sea?'出発地点から南へ。海に降り、青緑の灯りの間を南へ進むと下り階段です。踊り場で折り返し、岩盤まで9区間。':h?.note||'地図の番号か左右のボタンで島を選べます。北が上、白い矢印が現在地です。';
  const has=free||inventory[COMPASS]>0;
  $('setCourse').disabled=!has;
  $('setCourse').textContent=has?'コンパスで案内':'案内にはコンパスが必要（銅板1＋星晶石1）';
  drawAtlas();
}
function openAtlas(){
  if(planet?.zone(player.x))return openGeology();
  $('geoOpen').hidden=!planet;
  $('geoOpen').textContent=planet?.exploration?'大陸地図 ・ 村と探索地 ・ 魔物図鑑':'大陸地図と地質年表';
  showPage('atlas');selectIsland(player.y<4?islands.length:Math.max(0,islandAt(player.x,player.z)));
}
$('mapButton').onclick=openAtlas;
$('seaGuide').onclick=()=>selectIsland(islands.length);
$('prevIsle').onclick=()=>selectIsland(atlasSelection-1);
$('nextIsle').onclick=()=>selectIsland(atlasSelection+1);
$('atlasMap').onclick=e=>{
  const r=e.currentTarget.getBoundingClientRect();
  const x=(e.clientX-r.left)/r.width*N,z=(e.clientY-r.top)/r.height*N;
  if(Math.hypot(x-mineMouth.x,z-mineMouth.z)<5)return selectIsland(islands.length);
  const i=islandAt(x,z);
  if(i>=0)return selectIsland(i);
  const nearby=islands.findIndex(([u,v])=>Math.hypot(u+.5-x,v+.5-z)<6);
  if(nearby>=0)selectIsland(nearby);
};
$('setCourse').onclick=()=>{
  if(!free&&!inventory[COMPASS])return;
  if(atlasSelection===islands.length){
    if(!destinations.includes(mineMouth))destinations.push(mineMouth);
    destination=destinations.indexOf(mineMouth);
    equip(COMPASS);start();toast('潮見坑　青緑の灯りが目印です');return;
  }
  const i=atlasSelection,[x,z]=islands[i];
  destination=i?i+2:0;
  if(!currentWorld&&i){
    if(destinations[3]===mineMouth)destinations.push(mineMouth);
    destination=3;destinations[3]={x:x+.5,z:z+.5,name:regionTitle(i)};
  }
  equip(COMPASS);start();toast(destinations[destination].name+' へ案内します');
};

function depthName(){
  if(planet?.zone(player.x))return planet.bodies[planet.zone(player.x)].name+(swimming()?' ・ 氷下海':' ・ 地表と地下');
  if(swimming())return player.y<-41?'地下湖':'遊泳中';
  if(player.y>=-1)return Math.hypot(player.x-mineMouth.x,player.z-mineMouth.z)<12?'潮見坑':'海上';
  if(player.y<=BOTTOM+1)return '岩盤';
  return player.y<-85?'星晶洞':player.y<-42?'深層':'浅層';
}
function depthHud(){
  const hud=$('hud'),active=(player.y<4||swimming())&&!vessel?.flying&&!hud.classList.contains('aboard');
  if(hud.classList.contains('diving')!==active){
    hud.classList.toggle('diving',active);
    if(!active){updateHud();return;}
  }
  if(!active)return;
  const wet=swimming()&&!player.fly;
  $('down').hidden=!wet&&!player.fly;
  const up=wet?'浮上':player.fly?'上昇':'跳ぶ',down=wet?'潜水':'下降';
  if($('up').textContent!==up)$('up').textContent=up;
  if($('down').textContent!==down)$('down').textContent=down;
  const feet=geologicalY(player.y+.001);
  const label=feet===ROCK_Y+1?'足元の岩盤　Y −64':depthName()+'　Y '+feet;
  let note='海面下 '+Math.max(0,SEA_SURFACE-feet)+' マス';
  if(wet){
    const w=wetColumn(Math.floor(player.x),Math.floor(player.y+.15),Math.floor(player.z));
    note=(w?waterNames[w.zone]+' ・ 水深 '+w.depth+'　':'')+(touch?'浮上・潜水':'Space 浮上　C 潜水');
  }else if(planet&&outer(player.x,player.z)){
    const p=planet.profile(Math.floor(player.x),Math.floor(player.z));
    note=p.kind+habitatText(p)+(p.biome?' ・ '+p.biome+(p.local?' ・ '+p.local:''):'　地質年表は地図から');
  }else if(player.y>=-1.5||wet&&player.y>-41){
    const x=mineMouth.x-player.x,z=mineMouth.z-player.z,d=Math.hypot(x,z);
    const angle=Math.atan2(x,-z)-player.yaw;
    const direction=['前','右前','右','右後','後','左後','左','左前'][(Math.round(angle*4/Math.PI)+8000)%8];
    note=d<2.5?'南へ進むと下り階段':'潮見坑 '+direction+' '+Math.ceil(d)+'マス';
  }
  if($('mission').textContent!==label)$('mission').textContent=label;
  if($('hint').textContent!==note)$('hint').textContent=note;
}

// Sample the same elevation function as the chunk generator, without loading
// 4,096 chunks into the cache. The corner inset belongs to the island atlas.
function openGeology(selected){
  if(!planet)return;
  const home=planet.zone(player.x);
  if(mode!=='geo')showPage('geo');
  document.querySelector('.scroll').scrollTop=0;
  const root=$('geo'),body=Number.isInteger(selected)?selected:home,base=body*planet.stride;
  root.innerHTML='<label>天体<select id="bodyChoice"></select></label><div class="geoBar"><strong id="geoName"></strong><span id="geoPos"></span></div>'+
    '<canvas width="512" height="512" id="relief" aria-label="地形図。北が上。押すと目的地を変更"></canvas>'+
    '<label>探査地点 <select id="geoSite"></select></label><div id="geoInfo"></div>'+
    '<button class="primary" id="geoGo"></button><section id="chronicle"><strong>地質年表　古い順</strong></section>';
  const map=$('relief'),g=map.getContext('2d'),select=$('geoSite');
  const sites=planet.sites.filter(s=>planet.zone(s.x)===body);
  if(body===home)sites.unshift({name:'現在地',x:Math.floor(player.x),z:Math.floor(player.z)});
  else if(!body)sites.unshift({name:'出発群島',x:64,z:88});
  const choice=$('bodyChoice');
  planet.bodies.forEach((b,i)=>choice.add(new Option(b.name+(i===home?' ・ 現在地':''),i)));
  choice.value=body;choice.onchange=()=>openGeology(+choice.value);
  for(const [i,s] of sites.entries())select.add(new Option(s.name,i));
  $('geoName').textContent=planet.bodies[body].name+' ・ '+currentWorld.seed;
  $('geoPos').textContent=body!==home?'遠隔観測':'X '+Math.floor(player.x)+'　Z '+Math.floor(player.z);
  const colors=['#17395d','#256f97','#55aab6','#dcc891','#83ad69','#537d56','#857d58','#9e856b','#d3b893','#f4f0dd'];
  for(let x=0;x<1024;x+=4)for(let z=0;z<1024;z+=4){
    const p=planet.profile(base+x,z),v=p.h;
    g.fillStyle=!outer(x+base,z)?'#305174':p.color||colors[v< -9?0:v< -4?1:v<0?2:v<2?3:v<7?4:v<14?5:v<21?6:v<30?7:v<40?8:9];
    g.fillRect(x/2,z/2,2,2);
  }
  g.font='17px "Noto Sans CJK JP", "Yu Gothic", sans-serif';g.fillStyle='white';
  if(!body)g.fillText('群島',15,28);g.fillText('N',486,23);
  if(!planet.exploration)for(const s of sites.slice(body===home?1:0)){
    const x=(s.x-base)/2,z=s.z/2;
    g.fillStyle='#173143';g.fillRect(x-5,z-5,10,10);
    g.fillStyle='#ffd67b';g.fillRect(x-3,z-3,6,6);
  }
  let relief=g.getImageData(0,0,512,512);
  function pin(x,z){
    const p=planet.profile(x,z);
    g.putImageData(relief,0,0);
    g.lineWidth=3;g.strokeStyle='#ffe379';
    g.beginPath();g.arc((x-base)/2,z/2,10,0,TAU);g.stroke();
    g.fillStyle='white';g.beginPath();g.arc((player.x-base)/2,player.z/2,5,0,TAU);g.fill();
    $('geoInfo').textContent=(outer(x,z)?p.kind+(p.biome?' ・ '+p.biome:'')+(p.local?' ・ '+p.local:'')+habitatText(p)+' ・ 地表 Y '+geologicalY(p.h):'出発群島')+'　X '+x+'　Z '+z+(home===body?'　距離 '+Math.round(Math.hypot(x-player.x,z-player.z)):'');
    if(body===home&&outer(x,z)&&(inventory[SURVEYOR]||free)){
      const core=[];let prev=-1;
      for(let y=60;y>BOTTOM;y--){
        const id=get(x,y,z);
        if(id!==prev&&solid(id))core.push(materials[id][0]+' '+geologicalY(y));
        prev=id;
      }
      $('geoInfo').textContent+='　地層の上端 Y　'+core.join('、');
    }
    const go=$('geoGo');go.hidden=body!==home;if(go.hidden)return;go.disabled=!free&&!inventory[COMPASS];
    go.textContent=go.disabled?'案内にはコンパスが必要':'コンパスで案内';
    go.onclick=()=>{
      if(destinations.at(-1).survey)destinations.pop();
      destination=destinations.push({x:x+.5,z:z+.5,name:'探査地点',survey:true})-1;
      equip(COMPASS);start();
    };
  }
  select.onchange=()=>{const s=sites[+select.value];pin(s.x,s.z);};
  map.onclick=e=>{
    const r=map.getBoundingClientRect(),x=base+clamp(Math.floor((e.clientX-r.left)/r.width*1024),0,1023),z=clamp(Math.floor((e.clientY-r.top)/r.height*1024),0,1023);
    select.selectedIndex=-1;pin(x,z);
  };
  if(!planet.exploration)select.onchange();
  else attachSurvey(root,map,g,body,home,base,select,sites,pin,image=>{relief=image;});
  for(const [id,k] of planet.samples){
    const [x,y,z]=cellAt(k),row=document.createElement('p');
    if(planet.zone(x)!==body)continue;
    row.textContent='標本　'+materials[id%materials.length][0]+'　X '+x+'　Y '+geologicalY(y)+'　Z '+z;
    $('chronicle').append(row);
  }
  for(const e of planet.bodies[body].history){
    const row=document.createElement('p');row.textContent=(e.time/100)+'億年前　'+e.label+'　'+e.note;$('chronicle').append(row);
  }
}
$('geoOpen').onclick=openGeology;
