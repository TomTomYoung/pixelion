'use strict';
// Field zero retains its existing IDs, costs, and research edges. Each pair
// below is [receiving rune, fitted tool]. Other fields keep their old orders.
const localProcesses=new Map([
  [0,[0,0]],[1,[1,1]],[2,[2,0]],[3,[0,0]],[4,[2,2]],[5,[1,2]],[6,[2,2]],
  [14,[1,1]],[15,[0,2]],[16,[2,1]],[17,[0,1]],
  [31,[2,1]],[32,[1,0]],[33,[2,1]],[34,[0,2]],[35,[1,2]]
]);
const runeNames=['星','月','芽'],headNames=['粉砕機','巻線機','プレス'];
const localProcess=d=>d?.cost&&d.school===0?localProcesses.get(d.slot):undefined;
const runeIndex=i=>Number.isInteger(i)&&i>=0&&i<3;
const realmNight=()=>skyHour()<6||skyHour()>=18;
const circuitLevels={goal:[3,6,12,24],reserve:[0,1,3],floor:[0,10,30]};
function validCircuit(c){
  const d=civilItem(c?.id);
  return Number.isInteger(c?.id)&&localProcess(d)&&canAutomate(d)&&realmProgress.learned.has(c.id)&&
    validKey(c.key)&&planet.zone(cellAt(c.key)[0])===7&&typeof c.west==='boolean'&&typeof c.east==='boolean'&&
    Object.entries(circuitLevels).every(([k,v])=>v.includes(c[k]));
}
function loadWorkshops(data){
  const q=data?.runes;
  const ok=Array.isArray(q)&&q.length===3&&q.every(i=>Number.isInteger(i)&&i>=0&&i<=3)&&q[0]+q[1]+q[2]===6;
  const a=realmProgress.workshops={
    pact:runeIndex(data?.pact)?data.pact:null,runes:ok?q.slice():[2,2,2],
    head:runeIndex(data?.head)?data.head:null,motor:data?.motor===true,bud:null,circuit:null
  };
  if(!planet?.realms||!data)return;
  const time=n=>Number.isFinite(n)?clamp(n,0,1):0,b=data.bud,c=data.circuit;
  if(b&&validKey(b.key)&&planet.zone(cellAt(b.key)[0])===6&&
     changes.get(b.key)===civilizations.worlds[6].schools[0].raw[3])a.bud={key:b.key,progress:time(b.progress)};
  if(!realmProgress.job&&validCircuit(c)){
    const {key,id,west,east,goal,reserve,floor}=c;
    a.circuit={key,id,west,east,goal,reserve,floor,progress:time(c.progress)};
  }
}
function bindSpirit(i){
  const p=realmProgress,a=p.workshops;
  if(free||realmHere()?.body!==6||!runeIndex(i))return 'ルミナの精霊を選んでください';
  if(i===a.pact)return '';
  const price=a.pact===null?0:4;
  if(p.power[6]<price)return '再契約には魔力4が必要です';
  p.power[6]-=price;a.pact=i;return '';
}
// The forecast uses the current pact/drive and ignores optional mana returns.
function workshopYield(d,motor=realmProgress.workshops.motor){
  const {pact}=realmProgress.workshops;
  if(!localProcess(d))return d;
  if(d.magic)return {output:d.output+Number(pact===0&&d.slot<6),
    power:Math.max(0,d.power-(pact===1?(realmNight()?2:1):0))};
  return {output:d.output+Number(motor&&d.output>1),power:d.power+(motor?2:0)};
}
function workshopCheck(d,source){
  const spec=localProcess(d),a=realmProgress.workshops;
  if(!spec)return '';
  if(!d.magic)return a.head===spec[1]?'':headNames[spec[1]]+'を取り付けてください';
  if(a.pact===null)return '精霊を選んで契約してください';
  if(!runeIndex(source)||source===spec[0])return runeNames[spec[0]]+'へ流す印を選んでください';
  return a.runes[source]?'':'その印は空です。別の印から流してください';
}
function circulateRune(d,source){
  const p=realmProgress,q=p.workshops.runes,to=localProcess(d)[0];
  q[source]--;q[to]++;
  // Six units circulate forever. A fourth unit releases two to the other
  // nodes, so there is always a charged source outside the destination.
  if(q[to]===4){
    q[to]-=2;q[(to+1)%3]++;q[(to+2)%3]++;
    p.power[6]=Math.min(100,p.power[6]+3);
  }
}
function workshopKey(body){
  const id=civilizations.worlds[body].schools[0].made[6];
  let key=null,best=Infinity;
  nearFixture(d=>d.id===id,(x,y,z)=>{
    const r=Math.hypot(x+.5-player.x,y+.5-player.y,z+.5-player.z);
    if(r<best){best=r;key=index(x,y,z);}
    return false;
  });
  return key;
}
function onWorkshopGround(body){
  return !free&&realmHere()?.body===body&&localSchool()===0&&!vessel?.flying&&!sailing;
}
const spellDirections=[[0,-1],[1,0],[0,1],[-1,0]];
function putRuneBlock(pos,id){
  setBlock(...pos,id);
  if(typeof invalidate==='function')invalidate(pos[0],pos[2]);
}
function spellSpace(pos){
  return inside(...pos)&&get(...pos)===AIR&&!overlaps(...pos)&&!takenNode(pos)&&!occupiedByStock(pos)&&
    !expedition.active.some(o=>!o.gone&&[o.node,o.to].some(p=>p&&p[0]===pos[0]&&p[2]===pos[2]&&pos[1]>=p[1]&&pos[1]<=p[1]+1))&&
    !boxSlots(pos).faces.some(k=>details.panels.has(k));
}
function landscapeSpell(kind,side,commit=false){
  const p=realmProgress,a=p.workshops,plant=kind==='plant';
  const r=civilizations.worlds[6].schools[0].raw,seed=r[plant?2:0],cost=a.pact===2?3:6;
  if(!onWorkshopGround(6)||!['plant','ridge'].includes(kind)||!Number.isInteger(side)||!spellDirections[side])return '星見の原で方角を選んでください';
  const key=workshopKey(6);
  if(key===null)return '星詠の祭壇を6マス以内に置いてください';
  if(a.pact===null)return '先に精霊と契約してください';
  if(plant&&a.bud)return '前の燐草が育つのを待ってください';
  const [x,y,z]=cellAt(key),[u,v]=spellDirections[side];
  const at=(n,h)=>[x+n*u,y+h,z+n*v];
  const base=plant?[at(1,0)]:[at(1,0),at(2,0)],top=at(plant?1:2,1);
  for(const pos of base){
    const floor=shiftCell(pos,1,-1);
    if(!solid(get(...floor))||crops.has(index(...floor))||occupiedByStock(floor)||!spellSpace(pos))
      return '床のある空き地に向けてください';
  }
  if(!spellSpace(top))return '上の空間を1マス空けてください';
  if(!inventory[seed])return materials[seed][0]+'が1個必要です';
  if(p.power[6]<cost)return '魔力が'+cost+'必要です';
  if(commit){
    inventory[seed]--;p.power[6]-=cost;
    for(const pos of base)putRuneBlock(pos,r[plant?3:0]);
    if(plant)a.bud={key:index(...base[0]),progress:0};
    else putRuneBlock(top,r[1]);
  }
  return '';
}
function growRunePlant(dt){
  const a=realmProgress.workshops,b=a.bud;
  if(!b)return;
  const pos=cellAt(b.key),top=shiftCell(pos,1,1),r=civilizations.worlds[6].schools[0].raw;
  if(get(...pos)!==r[3]){a.bud=null;return;}
  b.progress=Math.min(1,b.progress+dt/(realmNight()?3:6));
  if(b.progress>=1&&spellSpace(top)&&!crops.has(b.key)){
    putRuneBlock(top,r[4]);a.bud=null;
  }
}
// A west/east bus is a straight, uninterrupted line of zero to four
// transport floors ending in a placed chest. Never fall back to the pack.
function busChest(key,sign){
  const [x,y,z]=cellAt(key),beltId=civilizations.worlds[7].schools[0].made[23];
  for(let i=1;i<=5;i++){
    const pos=[x+sign*i,y,z],id=get(...pos);
    if(id===CHEST&&changes.get(index(...pos))===CHEST)return index(...pos);
    if(id!==beltId)break;
  }
  return null;
}
function circuitState(c){
  const d=civilItem(c.id),p=realmProgress;
  if(!onWorkshopGround(7))return {wait:'鋼鉄の段丘で再開'};
  const [x,y,z]=cellAt(c.key);
  if(get(x,y,z)!==civilizations.worlds[7].schools[0].made[6])return {wait:'組立台を元の位置に設置'};
  if(Math.hypot(x+.5-player.x,y+.5-player.y,z+.5-player.z)>6)return {wait:'組立台の6マス以内に戻る'};
  const input=c.west?busChest(c.key,-1):null,output=c.east?busChest(c.key,1):null;
  if(c.west&&input===null)return {wait:'西の原料箱まで未接続'};
  if(c.east&&output===null)return {wait:'東の製品箱まで未接続'};
  const from=c.west?chests.get(input):inventory,to=c.east?chests.get(output):inventory;
  const count=to?.[c.id]||0,batch=workshopYield(d,true);
  let wait='';
  if(count>=c.goal)wait='目標在庫に到達';
  else if(c.east&&stockRoom(to,c.id)<batch.output)wait='製品箱の上限';
  else if(p.power[7]<batch.power+c.floor)wait='電力を'+(batch.power+c.floor)+'以上に';
  else for(const [id,n] of d.cost){
    if(stockOut(from,id)<n||(from?.[id]||0)<n+c.reserve){wait=materials[id][0]+'不足・取り置き';break;}
  }
  return {wait,from,to,output,batch,count};
}
function startCircuit(config){
  const p=realmProgress,a=p.workshops;
  if(a.circuit||p.job)return '稼働中の加工を先に停止してください';
  const key=workshopKey(7);
  if(key===null||!onWorkshopGround(7))return '鋼鉄の段丘で精工組立台の6マス以内へ';
  const {id,west,east,goal,reserve,floor}=config,c={key,id,west,east,goal,reserve,floor,progress:0};
  if(!validCircuit(c))return '開発済みの精工部品とセンサー条件を選んでください';
  if(!a.motor||workshopCheck(civilItem(id)))return 'モーターと対応する加工機を取り付けてください';
  a.circuit=c;return '';
}
function advanceCircuit(dt){
  const a=realmProgress.workshops,c=a.circuit;
  if(!c)return;
  // Sample on each cycle, including after tab suspension, reload or removal.
  // No items are in flight: debit and delivery take place on the same tick.
  while(dt>0){
    const s=circuitState(c);
    if(s.wait)return;
    const step=Math.min(dt,(1-c.progress)*2);
    c.progress+=step/2;dt-=step;
    if(c.progress<1-1e-9)return;
    const to=s.to||Array(materials.length).fill(0);
    if(!s.to)chests.set(s.output,to);
    payCivilOrder(civilItem(c.id),s.batch,s.from,to);
    c.progress=0;
  }
}
