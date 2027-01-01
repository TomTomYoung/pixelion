'use strict';
const siteGroups={village:'村',dungeon:'ダンジョン',seabed:'水中',landmark:'小さな場所'};
function visitorLabel(a,cmd){
  const label=a.beast?a.beast.name+'　'+a.hp+'/'+a.beast.hp+' ・ '+temperNames[a.beast.temper]:
    villagers[a.role].job+'の'+a.name;
  return label+(touch?'':'　R '+cmd);
}
function contactVisitor(a){
  if(a.beast){
    if(expedition.cooldown||meleeDelay>0)return;
    const hit=aim();
    if(handTarget(hit)===a)return hitCreature(a,hit);
    expedition.cooldown=.46;
    toast(repelBeast(a,1),1200);swingTime=elapsed;sfx('tap');
    updateHud();storeGame();return;
  }
  const root=$('visitor'),job=visitorJob(a);
  showPage('visitor');root.replaceChildren();
  function add(tag,text){
    const child=document.createElement(tag);child.textContent=text;root.append(child);return child;
  }
  add('strong',a.site.name+'　'+job.job+'の'+a.name);
  const to=s=>Math.hypot(s.x-a.site.x,s.z-a.site.z);
  const dest=planet.exploration.places.filter(s=>s.group==='dungeon'&&s.body===a.site.body)
    .sort((s,t)=>to(s)-to(t))[0];
  const talks=['南の門から入ったら、井戸の北の家をのぞいてごらん。旅支度の箱があるよ。',
    '大きな巣では、白紡ぎや洞糸蜘蛛を見かけるよ。絹糸にも困らないね。',
    '炭鉱の階段を下りたら、横道に入ってみな。黒い層から石炭を掘れるよ。',
    'ここの蜂蜜は焼き菓子にも使えるの。つぎの旅のお供にどう？'];
  const w=civilizations.worlds[a.site.body];
  const hints=w&&(w.magic?
    ['各地の光の環を目印に。祭壇は建ててから、そばで使うんだ。','夜の霊脈は昼より速く魔力を戻してくれるよ。','詠唱譜を作って、文明画面で詠唱してごらん。','果実酒なら、食料と水分を一度に補えるよ。']:
    ['組立台を置けば、近くで回路を組める。','電力が尽きたら蓄電結晶から電池を作ろう。','設計データの実行には、同じ分野の端末筐体が要る。','栄養パックは食料と水分を一度に補えるよ。']);
  add('p','「'+(hints||talks)[a.role]+'」');
  if(dest){
    add('p','道しるべ　'+dest.name+'まで約'+Math.round(to(dest))+'マス　X '+dest.x+'　Z '+dest.z);
    const btn=add('button','コンパスに登録');
    btn.onclick=()=>guideToSite(dest);
    btn.disabled=!free&&!inventory[COMPASS];
  }
  add('strong','物々交換');
  add('p',materials[job.cost][0]+' × '+job.n+'　→　'+materials[job.give][0]+' × '+job.count);
  const offer=add('button','交換する'),msg=add('p','');
  offer.className='primary';msg.setAttribute('role','status');
  function refresh(text){
    msg.textContent=(text?text+'　':'')+(free?'クリエイト中':materials[job.cost][0]+'の手持ち '+inventory[job.cost]);
    offer.disabled=free||inventory[job.cost]<job.n;
  }
  offer.onclick=()=>{
    refresh(barter(a));sfx('craft');updateHud();if(!storeGame())msg.textContent='保存できませんでした';
    if(dest&&inventory[COMPASS])$('visitor').querySelector('button').disabled=false;
  };
  refresh('');
  add('button','会話を終える').onclick=start;
}
function guideToSite(s){
  if(!free&&!inventory[COMPASS]||planet.zone(player.x)!==s.body)return;
  if(destinations.at(-1)?.survey)destinations.pop();
  destination=destinations.push({x:s.x+.5,z:s.z+.5,name:s.name,survey:true})-1;
  equip(COMPASS);start();
}
function visitSite(s){
  if(!free||vessel?.flying||sailing||s.body!==planet.zone(player.x))return;
  if(arriveAtSite(s))start();
  else toast('入口がふさがっています');
}
// Creative surveys use a free camera position with a clear sightline to the
// chosen specimen. Do not put the player inside a crown or above cave roofs.
function surveyView(s){
  const cave=s.habitat==='地底',wet=s.habitat==='海溝',tree=!!s.sample.log;
  const size=cave?3:tree?s.sample.h:4;
  const ty=s.y+(cave?2.4:tree?size*.57:2.3);
  const r=cave?6:wet?7:Math.max(9,Math.round(size*.98));
  const choices=[r,r-2,r+2];
  let best=null;
  for(const d of choices)for(let n=0;n<12;n++){
    const yaw=n*TAU/12,x=s.x+.5-Math.sin(yaw)*d,z=s.z+.5+Math.cos(yaw)*d;
    if(!planet.contains(Math.floor(x),Math.floor(z)))continue;
    for(const lift of (cave?[.55,1.5]:[0,3,6])){
      const y=ty-1.25+lift;
      if(collides(x,y,z)||wet&&get(Math.floor(x),Math.floor(y),Math.floor(z))!==WATER)continue;
      const pitch=Math.atan2(ty-y-1.62,d);
      const hit=raycast([x,y+1.62,z],look(yaw,pitch),d+.65);
      const match=hit&&[s.sample.id,s.sample.log,s.sample.crown].some(id=>id&&id===hit.id);
      const clearance=hit?.distance??d;
      const score=Math.min(clearance,r)+(match?4:0)-lift*.18;
      if(!best||score>best.score)best={x,y,z,yaw,pitch,score};
    }
  }
  if(!best)return false;
  const {x,y,z,yaw,pitch}=best;
  seated=null;knockX=knockZ=0;
  Object.assign(player,{x,y,z,vy:0,grounded:false,fly:!wet,yaw,pitch});
  scoutSites();tickField(0);return true;
}
function arriveAtSite(s){
  if(s.sample)return free&&surveyView(s);
  const gate=s.type==='dungeon'||s.type==='village';
  const x=s.x+.5,z=s.z+(gate?11.5:8.5);
  const high=['tree','bloom','grove','needle','arch','spire','ice','prism'].includes(s.type);
  const pitch=s.wet?-.43:high?.26:s.type==='dungeon'?-.6:-.19;
  for(let n=0;n<=8;n++){
    const y=s.y+(s.wet?5:1)+n;
    if(!collides(x,y,z)){
      seated=null;knockX=knockZ=0;
      Object.assign(player,{x,y,z,vy:0,grounded:false,fly:false,yaw:0,pitch});
      scoutSites();return true;
    }
  }
  return false;
}
function attachSurvey(root,map,g,body,home,base,select,sites,pin,refresh){
  const plan=planet.exploration;
  if(!plan)return;
  const e=expedition,all=plan.places.filter(s=>s.body===body);
  const wild=planet.wild,places=all.length;
  if(wild){
    const nearest=new Map();
    for(const a of wild.anchors){
      if(a.body!==body)continue;
      const dist=Math.hypot(a.x-player.x,a.z-player.z);
      if(nearest.has(a.type)&&nearest.get(a.type).dist<=dist)continue;
      const group=a.kind==='tree'?'trees':'stones';
      nearest.set(a.type,{...a,dist,group,sample:a.type,name:a.type.name+' ・ '+a.habitat});
    }
    all.push(...nearest.values());
    const book=document.createElement('details');book.id='natureIndex';
    const title=document.createElement('summary');
    title.textContent='野外手帳　虫 '+field.seen.size+' / '+nature.bugs.length+'　動物 '+field.observed.size+' / '+wildAnimals.length;
    book.append(title);
    for(const [zone,[,bugs,animals]] of Object.entries(wildCommunity)){
      const row=document.createElement('p');
      const mark=(name,found)=>found?'✓ '+name:name;
      row.textContent=zone+'　'+bugs.map(n=>mark(materials[nature.bugs[n]][0],field.seen.has(nature.bugs[n]))).join('、')+
        '　｜　'+animals.map(n=>mark(wildAnimals[n].name,field.observed.has(n))).join('、');
      book.append(row);
    }
    root.insertBefore(book,$('chronicle'));
  }
  const original=sites.slice(),relief=g.getImageData(0,0,512,512);
  // Mapped from profiles only. Never populate 4096 terrain chunks to draw a map.
  const regionColors={'岩石荒野':'#8f8c85','草原':'#80a556','赤砂原':'#db794c','玄武岩原':'#434154','月砂原':'#a6a4bb',
    '砂岩台地':'#e2b277','氷原':'#b2e3f2','青氷原':'#588ec3','火山灰原':'#a38a85','溶岩原':'#643934','岩塩原':'#f4e1df'};
  const legend=document.createElement('div');
  legend.id='biomeKey';legend.hidden=true;map.after(legend);
  function drawBiomes(ecosystem){
    legend.replaceChildren();
    const colors=new Map();
    for(let i=0;i<1024;i+=4)for(let z=0;z<1024;z+=4){
      const x=base+i,p=planet.profile(x,z);
      if(!outer(x,z)||p.h<=p.water&&!(ecosystem&&(p.trench||p.tidal||p.h===p.water)))continue;
      const label=ecosystem?wild.zone(p):p.local||p.biome;
      const color=ecosystem?'#'+wild.habitats[label]:p.local||body>=6?p.color:regionColors[label];
      colors.set(label,color);g.fillStyle=color;g.fillRect(i/2,z/2,2,2);
    }
    for(const [label,color] of colors){
      const tag=document.createElement('span');
      tag.style.borderLeft='10px solid '+color;tag.textContent=label;legend.append(tag);
    }

  }
  const filters=document.createElement('div');
  filters.className='surveyFilters';
  filters.innerHTML='<label>表示<select id="siteFilter"></select></label><p id="siteCounts"></p>';
  root.insertBefore(filters,map);
  const filter=$('siteFilter'),groups={geo:'地質・観測点',biomes:'大局・局所の分布',seen:'発見済み',...siteGroups};
  if(wild){
    if(!body){groups.habitats='生息域の分布';groups.trees='樹種別の自生地';}
    groups.stones='岩塊の分布';
  }
  for(const [k,title] of Object.entries(groups)){
    const count=all.filter(s=>k==='seen'?e.found.has(s.id):s.group===k).length;
    filter.add(new Option(title+(k==='geo'||k==='biomes'||k==='habitats'?'':'　'+count),k));
  }
  const details=document.createElement('details');
  details.id='beastIndex';
  details.innerHTML='<summary>魔物図鑑　'+e.seen.size+' / '+bestiary.length+'</summary>';
  bestiary.forEach((b,i)=>{
    const p=document.createElement('p');
    p.textContent=String(i+1).padStart(2,'0')+'　'+(e.seen.has(i)||free?
      b.name+' ・ '+b.family+' ・ '+temperNames[b.temper]+'　体力 '+b.hp+'　'+materials[b.loot][0]:'未発見　'+b.family);
    details.append(p);
  });
  root.insertBefore(details,$('chronicle'));
  const jump=document.createElement('button');
  jump.id='siteVisit';jump.hidden=true;jump.textContent='クリエイトで入口へ移動';
  $('geoGo').after(jump);
  const notes=document.createElement('p');
  notes.id='siteNote';$('geoInfo').before(notes);
  const originalClick=map.onclick;
  function mark(s){
    notes.textContent='';jump.hidden=true;
    if(!s)return;
    pin(s.x,s.z);
    if(!s.group){
      if(wild&&free&&home===body&&s.visit&&!sailing&&!vessel?.flying){
        jump.hidden=false;jump.textContent='クリエイトで観測地点へ移動';
        jump.onclick=()=>{
          const x=s.x+.5,z=s.z+.5,y=surface(s.x,s.z,true)+5;
          if(collides(x,y,z))return toast('観測地点がふさがっています');
          seated=null;knockX=knockZ=0;
          Object.assign(player,{x,y,z,vy:0,grounded:false,fly:true,yaw:0,pitch:-1.1});
          scoutSites();tickField(0);start();
        };
      }
      return;
    }
    jump.textContent=s.sample?'クリエイトで近くへ移動':'クリエイトで入口へ移動';
    if(s.sample){
      const id=s.sample.log||s.sample.id;
      notes.textContent=s.sample.name+'　'+itemInfo(id)+'　生成時の位置 Y '+geologicalY(s.y);
    }else notes.textContent=(e.found.has(s.id)?'発見済み':'未踏')+'　'+s.name+'　'+
      ({village:'南門から入って住民に話しかける',dungeon:'南側の門から地下へ',seabed:'水中を探す',landmark:'周囲を調べる'})[s.group];
    if(body===home){
      $('geoGo').onclick=()=>guideToSite(s);
      jump.hidden=!free||!!vessel?.flying||!!sailing;
      jump.onclick=()=>visitSite(s);
    }
  }
  select.onchange=()=>mark(sites[select.selectedIndex]);
  map.onclick=event=>{
    const r=map.getBoundingClientRect(),x=base+1024*(event.clientX-r.left)/r.width,z=1024*(event.clientY-r.top)/r.height;
    const d=s=>Math.hypot(s.x-x,s.z-z);
    const nearest=sites.reduce((a,s)=>!a||d(s)<d(a)?s:a,null);
    if(nearest&&d(nearest)<Math.max(15,10500/r.width)){
      select.selectedIndex=sites.indexOf(nearest);mark(nearest);
    }else{mark(null);originalClick(event);}
  };
  function display(){
    const key=filter.value,distribution=key==='biomes'||key==='habitats';
    const list=key==='geo'?original:distribution?original.slice(0,1):all.filter(s=>key==='seen'?e.found.has(s.id):s.group===key);
    if(key!=='geo'&&home===body){
      const d=s=>Math.hypot(player.x-s.x,player.z-s.z);
      list.sort((a,b)=>d(a)-d(b));
    }
    sites.splice(0,sites.length,...list);select.replaceChildren();
    g.putImageData(relief,0,0);
    legend.hidden=!distribution;
    if(distribution)drawBiomes(key==='habitats');
    sites.forEach((s,i)=>{
      const found=e.found.has(s.id);
      const tail=s.group?'　'+(body===home?Math.round(Math.hypot(s.x-player.x,s.z-player.z))+'マス':'X '+s.x+' Z '+s.z):'';
      select.add(new Option((found?'✓ ':'')+s.name+tail,i));
      if(distribution||!s.group&&!i&&body===home)return;
      const x=(s.x-base)/2,z=s.z/2;
      g.fillStyle='#142131';g.fillRect(x-5,z-5,10,10);
      g.fillStyle=found?'#89ffb3':'#ffca6a';g.fillRect(x-3,z-3,6,6);
    });
    refresh(g.getImageData(0,0,512,512));
    $('siteCounts').textContent='大局 '+(plan.options.span||'単一')+' ・ 局所 '+plan.options.density+'%　探訪 '+all.filter(s=>e.found.has(s.id)).length+' / '+places;
    if(list.length)select.onchange();
    else{
      mark(null);$('geoGo').hidden=true;$('geoInfo').textContent='この分類の地点はまだありません';
    }
  }
  filter.onchange=display;
  display();
}
