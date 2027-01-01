'use strict';
// Pixel emblems are drawn separately from the item atlas. A pip for each
// tier makes the three actions in a school distinct even without colour.
const skillColors={sword:'#80ecff',spear:'#ffbe70',bow:'#82edb4',gun:'#dcb1ff'};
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
  skillMarks[Object.keys(skillSchools).indexOf(s.school)*3+s.tier].forEach((line,y)=>{
    for(let x=0;x<7;x++)if(line[x]==='#')rect(5+x,y+4,1,1,y<4?'#fffbea':tint);
  });
  for(let i=0;i<=s.tier;i++)rect(8-s.tier*2+i*4,12,1,2,'#ffe191');
  return c.toDataURL();
}
let skillFilter='sword';
function skillGearLabel(s){
  const source=skillSource(s,-1);
  return source?(source.slot+1)+'番 '+bindingName(source.id):'別枠に'+skillSchools[s.school]+'が必要';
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
    const slot=vacantSlot();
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
  const tabs=document.createElement('div');tabs.className='schools';target.append(tabs);
  for(const [key,label] of Object.entries(skillSchools)){
    const b=document.createElement('button');
    const n=[...skillBook.values()].filter(s=>s.school===key&&learnedSkills.has(s.id)).length;
    b.type='button';b.style.setProperty('--accent',skillColors[key]);
    b.innerHTML=label+'<small>'+(free?'体験':n+' / 3')+'</small>';
    b.dataset.school=key;b.setAttribute('aria-pressed',!query&&key===skillFilter);
    b.onclick=()=>{skillFilter=key;$('findItem').value='';refreshPack();};
    tabs.append(b);
  }
  const subset=[...skillBook.values()].filter(s=>query?(skillSchools[s.school]+s.name).includes(query):s.school===skillFilter);
  const note=document.createElement('p');note.className='skillGear';
  note.textContent=query?subset.length+'件':skillSchools[skillFilter]+'の熟練度 '+masteryRank(skillFilter)+'　'+skillGearLabel(subset[0]);
  target.append(note);
  for(const s of subset){
    const active=skillAllowed(s.id),slot=belt.indexOf(s.id),selected=slot===chosen;
    const ready=masteryRank(s.school)>=s.rank;
    const b=document.createElement('button');b.type='button';
    const status=active?(slot<0?'登録':selected?'外す':(slot+1)+'番'):(ready?'ひらめき待ち':'熟練度 '+s.rank);
    b.className='skillCard'+(selected?' current':'');b.disabled=!active;
    b.innerHTML='<img alt="" src="'+cubeIcon(s.id)+'"><span><b>'+s.name+'</b><small>'+skillSchools[s.school]+' ・ 再使用 '+s.delay+'秒</small><span>'+s.description+'</span></span><strong>'+status+'</strong>';
    b.onclick=e=>placeSkill(s.id,e.shiftKey);
    stockSource(b,s.id);target.append(b);
  }
  const hint=document.createElement('p');hint.className='skillNote';
  hint.textContent=(touch?'技を選択して「発動」。':'技の枠を選んで右クリック。')+(touch&&!free?'剣と槍は素振りでも習得できます。':'')+'同じ系統の武器は左端の枠が優先です。技は何度でも使えます。'+(free?'':'武器の耐久と矢・弾は通常どおり消費します。');
  target.append(hint);
}
function skillDiscovery(){
  if(!newInsight)return;
  const s=newInsight;newInsight=null;
  const banner=$('insight');
  banner.innerHTML='<img alt="" src="'+cubeIcon(s.id)+'"><span>ひらめいた！　<b>'+s.name+'</b><small>'+(touch?'かばん':'E')+' → スキルで登録</small></span>';
  banner.hidden=false;
  for(const a of banner.getAnimations())a.cancel();
  const animation=banner.animate([{opacity:.45,translate:'0 8px'},{offset:.08,opacity:1,translate:'0 0'},{offset:.9,opacity:1},{opacity:0}],{duration:3800});
  animation.onfinish=()=>{banner.hidden=true;};
  sfx('craft');
}
function skillActionLabel(s){
  const src=skillSource(s),why=skillBlocker(s,src);
  const text=(src?(src.slot+1)+'番 '+bindingName(src.id)+'　':'')+(why||(touch?'発動':'右クリックで発動'));
  if($('toolAction').textContent!==text)$('toolAction').textContent=text;
  $('toolAction').classList.toggle('invalid',!!why);
}
function triggerSkill(hit){
  const result=useSlotSkill(hit);
  if(!result.ok){toast(result.message,1250);return;}
  const {skill,source}=result;
  swingTime=elapsed;sfx(weapon(source.id)?'impact':isBow(source.id)?'shoot':'shot');
  const color=skillColors[skill.school],p=eyePos(),dir=look(player.yaw,player.pitch);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    dust.push({x:p[0]+dir[0]*1.5,y:p[1]+dir[1]*1.5,z:p[2]+dir[2]*1.5,
      vx:Math.cos(a)*2,vy:Math.sin(a)*2+1.4,vz:Math.sin(a*2)*2,birth:elapsed,color:i%3?color:'#fff6cd'});
  }
  toast(kitReport(result.message),1850);updateHud();
  if(!storeGame())toast('保存できませんでした');
}
