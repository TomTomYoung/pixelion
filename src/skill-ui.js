'use strict';
// Pixel emblems are drawn separately from the item atlas. A pip for each
// tier makes the three actions in a school distinct even without colour.
const skillColors={sword:'#80ecff',spear:'#ffbe70',bow:'#82edb4',gun:'#dcb1ff',magic:'#ff92c4'};
const skillMarks=[
 ['...#...','...#...','..###..','#######','..###..','...#...','...#...'],
 ['..###..','.##....','##.....','##...#.','##.....','.##....','..####.'],
 ['..####.','.#....#','#..##.#','#.#.#.#','#.###.#','#....#.','.####..'],
 ['.....##','...####','...##..','..##...','.##....','##.....','#......'],
 ['.......','.##.##.','#######','#######','.#####.','..###..','...#...'],
 ['.....#.','..#.###','.###.#.','..#....','....#..','...###.','....#..'],
 ['.##.##.','#..#..#','.#####.','..###..','.##.##.','..###..','...#...'],
 ['..###..','.....#.','######.','.......','#######','......#','....##.'],
 ['...#...','#..#..#','##.#.##','.#####.','..###..','...#...','...#...'],
 ['...#...','..##...','..###..','#.####.','#######','##...##','.#####.'],
 ['.....##','....###','..####.','###.#..','###....','###....','.......'],
 ['#.....#','##..###','#.#.#.#','#..#..#','##.#.##','..###..','...#...']
];
const actionMarks={
  '-104':['...#...','..###..','.##.##.','#..#..#','.##.##.','..###..','...#...'],
  '-105':['....#.#','...#.#.','..#.#..','.#.#...','#.#....','.#.....','#......'],
  '-106':['..###..','.#.#.#.','#..#.##','..###..','##.#..#','.#.#.#.','..###..'],
  '-107':['...#...','..###..','.#.#.#.','#..#..#','...#...','.......','#######'],
  '-304':['..#####','.######','###..##','##..###','..####.','..##...','.#.....'],
  '-305':['..###..','.#####.','##...##','#.###.#','##...##','#.....#','.......'],
  '-404':['..#.#..','.##.##.','##...##','#.###.#','.#...#.','..#.#..','...#...'],
  '-405':['...#...','.#...#.','..###..','#.###.#','.#####.','.......','#######'],
  '-501':['...#...','...##..','..###..','.####.#','###.###','##...##','.#####.'],
  '-502':['...#...','..#.#..','.#...#.','#..#..#','#.###.#','#..#..#','.#####.'],
  '-503':['#..#..#','.#.#.#.','..###..','#######','..###..','.#.#.#.','#..#..#'],
  '-504':['..####.','.###...','###..#.','###.###','###..#.','.###...','..####.']
};
function skillIcon(s){
  const c=document.createElement('canvas');c.width=c.height=17;
  const g=c.getContext('2d'),tint=skillColors[s.school];
  function rect(x,y,w,h,color){g.fillStyle=color;g.fillRect(x,y,w,h);}
  for(let y=0;y<17;y++){
    const m=Math.max(0,4-Math.min(y,16-y));
    rect(m,y,17-m*2,1,'#0b2136');
    if(y>0&&y<16)rect(m+1,y,15-m*2,1,tint);
    if(y>1&&y<15)rect(m+2,y,13-m*2,1,'#163b56');
  }
  (actionMarks[s.id]||skillMarks[Object.keys(skillSchools).indexOf(s.school)*3+s.tier]).forEach((line,y)=>{
    for(let x=0;x<7;x++)if(line[x]==='#')rect(5+x,y+4,1,1,y<4?'#fffbea':tint);
  });
  for(let i=0;i<=s.tier;i++)rect(8-s.tier+i*2,12,1,2,'#ffe191');
  return c.toDataURL();
}
let skillFilter='sword';
function skillGearLabel(s){
  const source=skillSource(s,belt.indexOf(s.id));
  return source?(source.slot+1)+'番 '+bindingName(source.id):s.spell?'単独詠唱':'別枠に'+skillSchools[s.school]+'が必要';
}
function chooseSkillFilter(){
  const id=belt[chosen];
  skillFilter=skillBook.get(id)?.school||skillSchool(id)||skillBook.get([...learnedSkills].at(-1))?.school||'sword';
  $('findItem').value='';
}
function placeSkill(id,quick=false){
  if(!skillAllowed(id))return;
  const s=skillBook.get(id),old=belt.indexOf(id);
  if(quick||old===chosen)return assignStack(id,chosen,true);
  // With a weapon selected, protect it on a simple click. Dragging or
  // selecting a number explicitly always targets that exact slot.
  if(old<0&&skillSchool(belt[chosen])===s.school){
    const right=belt.findIndex((v,i)=>i>chosen&&!bindingReady(v));
    const slot=right>=0?right:vacantSlot();
    if(slot<0){$('packMessage').textContent='武器を残すため、入れ替える枠を先に選んでください。';return;}
    return assignStack(id,slot);
  }
  assignStack(id);
}
function renderSkills(message){
  const target=$('skillList'),query=$('findItem').value.trim();
  target.replaceChildren();stockDrop(target);
  $('groups').hidden=true;$('findItem').placeholder='技名・系統で検索';
  $('heading').textContent='スキル';
  $('packHint').textContent=free?'クリエイトで全技を試せます。習得状況は変わりません。':
    '武器を使うと、熟練度に応じてひらめきます。剣と槍は素振りでも習得できます。';
  const current=belt[chosen],active=skillBook.get(current);
  $('packMessage').textContent=message||(active?(chosen+1)+'番 '+active.name+'　使用武器　'+skillGearLabel(active):
    (chosen+1)+'番 '+(bindingReady(current)?bindingName(current):'空き枠')+'　下の枠と技を選んで登録');
  const link=linkedAction();
  if(link&&!message)$('packMessage').textContent=slotSummary(link);
  const tabs=document.createElement('div');tabs.className='schools';target.append(tabs);
  for(const [key,label] of Object.entries(skillSchools)){
    const b=document.createElement('button');
    const n=[...skillBook.values()].filter(s=>s.school===key&&learnedSkills.has(s.id)).length;
    b.type='button';b.style.setProperty('--accent',skillColors[key]);
    const total=[...skillBook.values()].filter(s=>s.school===key).length;
    b.innerHTML=label+'<small>'+(free?'体験':n+' / '+total)+'</small>';
    b.dataset.school=key;b.setAttribute('aria-pressed',!query&&key===skillFilter);
    b.onclick=()=>{skillFilter=key;$('findItem').value='';refreshPack();};
    tabs.append(b);
  }
  const subset=[...skillBook.values()].filter(s=>query?(skillSchools[s.school]+s.name).includes(query):s.school===skillFilter);
  const note=document.createElement('p');note.className='skillGear';
  note.textContent=query?subset.length+'件':skillSchools[skillFilter]+'の熟練度 '+masteryRank(skillFilter)+'　'+(skillFilter==='magic'?'杖の素振りで習得。単独でも詠唱可。':skillGearLabel(subset[0]));
  target.append(note);
  for(const s of subset){
    const active=skillAllowed(s.id),slot=belt.indexOf(s.id),selected=slot===chosen;
    const ready=masteryRank(s.school)>=s.rank&&![...skillBook.values()].some(t=>t.school===s.school&&t.tier<s.tier&&!skillAllowed(t.id));
    const b=document.createElement('button');b.type='button';
    const status=active?(slot<0?'登録':selected?'外す':(slot+1)+'番'):(ready?'ひらめき待ち':'熟練度 '+s.rank);
    b.className='skillCard'+(selected?' current':'');b.disabled=!active;
    b.innerHTML='<img alt="" src="'+cubeIcon(s.id)+'"><span><b>'+s.name+'</b><small>'+skillSchools[s.school]+' ・ 再使用 '+s.delay+'秒</small><span>'+s.description+'</span></span><strong>'+status+'</strong>';
    b.onclick=e=>placeSkill(s.id,e.shiftKey);
    stockSource(b,s.id);target.append(b);
  }
  const hint=document.createElement('p');hint.className='skillNote';
  hint.textContent=(touch?'「発動」で実行。':'右クリックで実行。')+'技・矢・弾からは左端の対応武器、武器からは右側で最初の対応技や弾を使います。魔法は左の杖だけが候補です。';
  target.append(hint);
}
let insightFlash=null;
function paintInsight(bulb){
  const [glass,rays]=Array.from(bulb.children,c=>c.getContext('2d'));
  const colors={k:'#402839',o:'#ef861d',y:'#ffca27',l:'#fff186',w:'#fffde2',
    f:'#c65b1e',s:'#45647e',m:'#94bad1',a:'#d9f6ff'};
  const lamp=[
    '....kkkkkkk....',
    '..kkyyyyyyykk..',
    '.kyllwwwwwlyyk.',
    '.klwwwllllllok.',
    'kylwwlllllllyok',
    'klwwlllllllllok',
    'klwllllllllllok',
    'klllllllllllyok',
    'kyllyfflffllyok',
    '.kyllflflflyok.',
    '.koylflflfyook.',
    '..koylflfyook..',
    '...koyflfyok...',
    '...koyflfyok...',
    '...kkkkkkkkk...',
    '...kaammmmsk...',
    '...ksssssssk...',
    '...kaammmmsk...',
    '....kkssskk....',
    '......kkk......'
  ];
  lamp.forEach((row,y)=>[...row].forEach((c,x)=>{
    if(c!=='.'){glass.fillStyle=colors[c];glass.fillRect(7+x,6+y,1,1);}
  }));
  for(const border of [1,0]){
    rays.fillStyle=border?colors.o:colors.w;
    for(let i=-3;i<=3;i++)for(let r=10;r<=13;r++){
      const a=i*Math.PI/5;
      rays.fillRect(Math.round(14+Math.sin(a)*r)-border,Math.round(13-Math.cos(a)*r)-border,1+border*2,1+border*2);
    }
  }
}
function positionInsight(head){
  const bulb=$('insightBulb'),mid=innerHeight/2;
  const size=clamp(Math.min(head?.width??Infinity,innerHeight*.105),46,116);
  let x=head?.x??innerWidth/2,bottom=head?head.top-6:mid-24;
  // Stay next to the crown when it sits directly below the crosshair.
  if(head&&bottom>mid-17&&bottom<mid+size*1.2+17)x+=size*.58+12;
  const clearance=innerWidth<=490?130:74;
  if(head&&bottom<size+clearance){
    x+=head.width/2+size/2;
    bottom=size+clearance;
  }
  bulb.classList.toggle('aboveHead',!!head);
  bulb.style.width=Math.round(size)+'px';
  bulb.style.left=Math.round(clamp(x,size*.6,innerWidth-size*.6))+'px';
  bulb.style.top=Math.round(Math.min(bottom,innerHeight-10))+'px';
}
function clearInsight(){
  if(!$('insightBulb').dataset.painted)return;
  for(const id of ['insight','insightBulb']){
    const el=$(id);
    for(const a of el.getAnimations({subtree:true}))a.cancel();
    el.hidden=true;
  }
  insightFlash=null;
}
function skillDiscovery(){
  if(!newInsight)return;
  const s=newInsight;newInsight=null;
  clearInsight();
  const bulb=$('insightBulb'),banner=$('insight');
  const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(!bulb.dataset.painted){paintInsight(bulb);bulb.dataset.painted='1';}
  bulb.hidden=false;
  const duration=1200,ring=1000*insightRingAt/duration;
  insightFlash=bulb.animate(still?[{opacity:1},{opacity:1}]:[
    {transform:'scale(.35)',filter:'brightness(.73)'},
    {offset:.05,transform:'scale(.78) rotate(-9deg)'},
    {offset:.1,transform:'scale(.97) rotate(7deg)'},
    {offset:ring,transform:'scale(.88)',filter:'brightness(1)'},
    {offset:ring+.045,transform:'scale(1.18)',filter:'brightness(1.3)'},
    {offset:.35,transform:'scale(1)',filter:'brightness(1)'},
    {offset:.8,transform:'scale(1)',opacity:1},
    {transform:'translateY(-12px) scale(.78)',opacity:0}
  ],{duration,fill:'forwards'});
  if(!still)bulb.lastElementChild.animate([
    {opacity:0,transform:'scale(.7)'},{offset:.1,opacity:1,transform:'scale(1)'},
    {offset:.8,opacity:1},{opacity:0}
  ],{delay:1000*insightRingAt,duration:760,fill:'both'});
  insightFlash.onfinish=e=>{
    if(insightFlash===e.target){bulb.hidden=true;insightFlash=null;}
  };
  sfx('insight');
  banner.innerHTML='<img alt="" src="'+cubeIcon(s.id)+'"><span>ひらめいた！　<b>'+s.name+'</b><small>'+(touch?'かばん':'E')+' → スキルで登録</small></span>';
  banner.hidden=false;
  const animation=banner.animate([{opacity:0},{offset:.06,opacity:1},{offset:.9,opacity:1},{opacity:0}],{delay:duration-100,duration:3400,fill:'backwards'});
  animation.onfinish=()=>{if(animation.playState==='finished')banner.hidden=true;};
}
function slotSummary(link,short=false){
  const {source,skill,skillSlot,ammo,slot,fromWeapon}=link;
  const name=i=>(i+1)+'番 '+bindingName(belt[i]);
  const parts=[];
  if(!short)parts.push(name(slot));
  if(!fromWeapon&&source)parts.push(name(source.slot));
  if(fromWeapon&&skill)parts.push(name(skillSlot));
  if(ammo&&ammo.slot!==slot)parts.push(name(ammo.slot));
  if(!source&&skill?.spell)parts.push('単独詠唱');
  if(fromWeapon&&!skill&&link.school==='magic')parts.push('杖で打つ');
  return parts.join(' → ');
}
function skillActionLabel(link){
  const why=linkedProblem(link),label=slotSummary(link,true);
  const action=chargeStart?'離して発動':link.skill?.charge?'長押しでためる':touch?'発動':'右クリック';
  const text=(label?label+'　':'')+(why||action);
  if($('toolAction').textContent!==text)$('toolAction').textContent=text;
  $('toolAction').classList.toggle('invalid',!!why);
}
function cancelCharge(){
  if(!chargeStart)return;
  chargeStart=null;$('workMeter').hidden=true;
}
function beginCharge(){
  const link=linkedAction();
  if(!link?.skill?.charge)return false;
  const why=linkedProblem(link);if(why){toast(why);return true;}
  if(!chargeStart)chargeStart={slot:chosen,id:link.id,weapon:link.source.id,started:performance.now()};
  showCharge();return true;
}
function showCharge(){
  const meter=$('workMeter');
  meter.hidden=false;meter.classList.remove('warning');
  meter.value=Math.min(1,(performance.now()-chargeStart.started)/(1000*skillBook.get(-104).charge));
}
function releaseCharge(){
  const start=chargeStart,link=linkedAction();cancelCharge();
  if(!start||mode!=='playing'||sailing||vessel?.flying||chosen!==start.slot||link?.id!==start.id||
     link?.source?.id!==start.weapon||!link.skill?.charge)return;
  triggerSkill(aim(),(performance.now()-start.started)/1000);
}
function triggerSkill(hit,charge=0){
  const result=useSlotSkill(hit,charge);
  if(!result.ok){toast(result.message,1250);return;}
  const {school}=result;
  swingTime=elapsed;sfx(school==='magic'?'craft':school==='bow'?'shoot':school==='gun'?'shot':'impact');
  const color=skillColors[school],p=eyePos(),dir=look(player.yaw,player.pitch);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    dust.push({x:p[0]+dir[0]*1.5,y:p[1]+dir[1]*1.5,z:p[2]+dir[2]*1.5,
      vx:Math.cos(a)*2,vy:Math.sin(a)*2+1.4,vz:Math.sin(a*2)*2,birth:elapsed,color:i%3?color:'#fff6cd'});
  }
  toast(kitReport(result.message),1850);updateHud();
  if(!storeGame())toast('保存できませんでした');
}
