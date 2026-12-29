'use strict';
// Island boundaries come from the same per-column terrain mask as the deposits.
let lastIsland=-1,atlasSelection=0;
const regionTitle=i=>habitats[regions[i]]?.name||(i===0?'風車の島':'浮島 '+(i+1));
function localRegion(){
  if(inSpace(player.y))return '宇宙空間 ・ '+closestRock().name+' 周辺';
  const i=islandAt(player.x,player.z);
  return i<0?'島の間':regionTitle(i);
}
function announceRegion(){
  if(player.y>=BAND||vessel?.flying)return;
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
  g.textAlign='center';g.textBaseline='middle';g.font='bold 23px sans-serif';
  for(const [i,[x,z]] of islands.entries()){
    const picked=i===atlasSelection;
    g.beginPath();g.arc((x+.5)*unit,(z+.5)*unit,picked?24:20,0,TAU);
    g.fillStyle=picked?'#ffda72':'#10293ee8';g.fill();
    g.lineWidth=3;g.strokeStyle=picked?'#fff4cf':'#c6f2f5';g.stroke();
    g.fillStyle=picked?'#182937':'white';g.fillText(i+1,(x+.5)*unit,(z+.5)*unit+1);
  }
  g.fillStyle='white';g.fillText('N',map.width-28,27);
  g.save();g.translate(player.x*unit,player.z*unit);g.rotate(player.yaw);
  g.beginPath();g.moveTo(0,-22);g.lineTo(14,16);g.lineTo(0,10);g.lineTo(-14,16);g.closePath();
  g.lineJoin='round';g.strokeStyle='#092137';g.lineWidth=7;g.stroke();g.fill();g.restore();
}
function selectIsland(i){
  atlasSelection=(i+islands.length)%islands.length;
  const h=habitats[regions[atlasSelection]],n=atlasSelection+1;
  const [x,z]=islands[atlasSelection],dist=Math.round(Math.hypot(x+.5-player.x,z+.5-player.z));
  $('here').textContent='現在地　'+localRegion();
  $('atlasSeed').textContent=worldName(currentWorld);
  $('isleName').textContent=n+'　'+regionTitle(atlasSelection)+' ・ '+dist+'マス';
  $('isleName').style.color=h?.color||'#e9f6eb';
  $('supplies').replaceChildren();
  if(h)for(const id of h.focus){
    const el=document.createElement('span'),img=new Image();
    img.src=cubeIcon(id);img.alt='';el.append(img,materials[id][0]);$('supplies').append(el);
  }
  $('isleNote').textContent=h?.note||'地図の番号か左右のボタンで島を選べます。北が上、白い矢印が現在地です。';
  const has=free||inventory[COMPASS]>0;
  $('setCourse').disabled=!has;
  $('setCourse').textContent=has?'コンパスで案内':'案内にはコンパスが必要（銅板1＋星晶石1）';
  drawAtlas();
}
function openAtlas(){
  showPage('atlas');selectIsland(Math.max(0,islandAt(player.x,player.z)));
}
$('mapButton').onclick=openAtlas;
$('prevIsle').onclick=()=>selectIsland(atlasSelection-1);
$('nextIsle').onclick=()=>selectIsland(atlasSelection+1);
$('atlasMap').onclick=e=>{
  const r=e.currentTarget.getBoundingClientRect();
  const x=(e.clientX-r.left)/r.width*N,z=(e.clientY-r.top)/r.height*N;
  const i=islandAt(x,z);
  if(i>=0)return selectIsland(i);
  const nearby=islands.findIndex(([u,v])=>Math.hypot(u+.5-x,v+.5-z)<6);
  if(nearby>=0)selectIsland(nearby);
};
$('setCourse').onclick=()=>{
  if(!free&&!inventory[COMPASS])return;
  const i=atlasSelection,[x,z]=islands[i];
  destination=i?i+2:0;
  if(!currentWorld&&i){
    destination=3;destinations[3]={x:x+.5,z:z+.5,name:regionTitle(i)};
  }
  equip(COMPASS);start();toast(destinations[destination].name+' へ案内します');
};
