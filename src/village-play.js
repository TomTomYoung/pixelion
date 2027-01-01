'use strict';
// One community per save. Installed equipment is reconstructed from the world,
// never trusted as a second independent list in the save.
const townSites=new Map();
const town={stage:0,orders:[0,0,0]};
const townNames=['野営地','井戸端の集落','農村','市場村','宿場町','職人街','大市の町'];
const townProjects=[
  ['共同井戸を掘る',[village.well],[[village.water,3],[WOOD,2]],0,2,'農家からの注文が届く'],
  ['パンを配る',[village.oven,village.barn],[[village.loaf,4],[WHEAT,2]],1,3,'パン屋からの注文が届く'],
  ['市を開く',[village.stall,village.press],[[village.cheese,2],[village.path,6]],2,4,'露店で食材と原料を買える'],
  ['旅人を迎える',[village.inn,village.bath],[[village.cheeseBread,3],[SOAP,1],[BLANKET,1]],3,5,'旅籠で休める。露店に工芸材料が並ぶ'],
  ['商人組合を結ぶ',[village.guild,village.desk,village.vat],[[village.banner,1],[village.ledger,1],[village.awning,2]],5,6,'職人の注文と、露店の上級品が解放'],
  ['大市の特許状を得る',[village.stall,village.guild,village.lamp],[[village.seal,1],[village.book,1],[village.ration,2]],8,10,'全注文の報酬に金銀貨1枚を上乗せ']
];
const townOrders=[
  ['農家',1,[[WHEAT,3,2],[village.loaf,2,2],[HEMP,2,2],[FLOUR,3,2],[RICE,3,2]]],
  ['パン屋',2,[[village.butter,2,3],[village.cheeseBread,2,4],[village.pasty,2,4],[village.pie,2,4],[village.porridge,2,3]]],
  ['職人組合',5,[[village.linen,3,4],[village.arch,4,3],[village.ledger,2,4],[village.banner,2,5],[village.book,1,8]]]
];
// No offer buys back its own inputs for a profit. Coins are the same items
// already minted with the metalworking recipe.
const townStock=[
  [3,WHEAT,2,3],[3,HEMP,2,4],[3,village.milk,1,4],[3,SEA_SALT,2,3],[3,BERRY,2,3],[3,MUSHROOM,2,3],
  [4,FLEECE,1,4],[4,INDIGO,1,4],[4,FEATHER,1,3],[4,SOAP,1,3],[4,FISH,2,4],[4,HIVE,1,4],
  [5,GOLD_FOIL,1,6],[5,LEATHER,1,5],[5,NAIL,4,5],[5,BRONZE,1,7]
];
const townInstallations=new Set([village.barn,village.lamp,...village.stations]);
function trackTown(key,id){
  if(townInstallations.has(id))townSites.set(key,id);else townSites.delete(key);
}
function readTown(data){
  const count=(n,limit)=>Number.isSafeInteger(n)&&n>=0&&n<=limit?n:0;
  town.stage=count(data?.stage,townProjects.length);
  town.orders=townOrders.map((_,i)=>count(data?.orders?.[i],1e9));
}
const townDeliveries=()=>town.orders.reduce((a,b)=>a+b,0);
const atHome=()=>!vessel?.flying&&!sailing&&(!planet||planet.zone(player.x)===0);
function townNearby(id,point=player,r=4){
  for(const [key,t] of townSites)if(t===id){
    const [x,y,z]=cellAt(key);
    if(Math.hypot(x+.5-point.x,y+.5-point.y,z+.5-point.z)<=r&&blockAt(key)===id)return true;
  }
  return false;
}
function townOffer(kind,i=0){
  let cost=[],offer=[],need=[],unlock=0,delay='',message='',action='',neededOrders=0,person='';
  const v=village,full=player.hp>=maxHP(),total=townDeliveries();
  if(kind==='project'){
    const p=townProjects[town.stage];if(!p)return null;
    const [name,sites,items,n,pay]=p;
    need=[v.board,...sites];cost=items;offer=[[CURRENCY,pay]];action=name;neededOrders=n;
    message=townNames[town.stage+1]+'になりました　金銀貨 ＋'+pay;
  }else if(kind==='order'){
    const entry=townOrders[i];if(!entry)return null;
    const [id,n,reward]=entry[2][town.orders[i]%entry[2].length],pay=reward+Number(town.stage===townProjects.length);
    person=entry[0];unlock=entry[1];cost=[[id,n]];offer=[[CURRENCY,pay]];
    need=town.stage>=5&&townNearby(v.guild)?[v.guild]:town.stage>=3&&townNearby(v.stall)?[v.stall]:[v.board];
    action='納品して ＋'+pay+'枚';message=materials[id][0]+'を納品　金銀貨 ＋'+pay;
  }else if(kind==='buy'){
    if(!townStock[i])return null;
    const [s,id,n,price]=townStock[i];unlock=s;cost=[[CURRENCY,price]];offer=[[id,n]];need=[v.stall];
    action=price+'枚で買う';message=materials[id][0]+' ＋'+n;
  }else if(kind==='draw'){
    need=[v.well];offer=[[v.water,3]];action='手桶で水を汲む';message='井戸水 ＋3';
    if(!inventory[v.pail])delay='木の手桶を携帯';
  }else if(kind==='drink'){
    need=[v.well];action='水を飲む';message='水分を補給';
    if(player.water>=100)delay='水分は満タン';
  }else if(kind==='bathe'){
    need=[v.bath];cost=[[v.water,1],[FUEL,1],[SOAP,1]];action='湯に入る';message='HPを回復';
    if(full)delay='HPは満タン';
  }else if(kind==='rest'){
    need=[v.inn];cost=[[CURRENCY,3]];unlock=4;action='旅籠で休む';message='HPと水分・食料を補給';
    if(full&&player.food>=100&&player.water>=100)delay='補給は不要';
  }else return null;
  const missing=need.filter(id=>!townNearby(id,player,kind==='project'&&id!==v.board?12:4));
  const short=cost.filter(([id,n])=>inventory[id]<n);
  const reason=!atHome()?'母星で下船してください':free?'サバイバルで利用できます':
    town.stage<unlock?townNames[unlock]+'で解放':missing.length?materials[missing[0]][0]+'を'+(kind==='project'&&missing[0]!==v.board?'12':'4')+'マス以内に設置':
    delay|| (total<neededOrders?'注文をあと'+(neededOrders-total)+'件納品':short.length?materials[short[0][0]][0]+'が不足':'');
  return {kind,i,stage:town.stage,turn:total,person,action,message,cost,offer,reason,need,missing,neededOrders,unlock};
}
function townExchange(intent){
  if(!intent)return false;
  const t=townOffer(intent.kind,intent.i);
  if(!t||t.reason||t.stage!==intent.stage||t.turn!==intent.turn)return false;
  for(const [id,n] of t.cost)inventory[id]-=n;
  for(const [id,n] of t.offer)inventory[id]+=n;
  switch(t.kind){
    case 'project':town.stage++;break;
    case 'order':town.orders[t.i]++;break;
    case 'drink':replenish({water:50,food:0});break;
    case 'bathe':player.hp=Math.min(maxHP(),player.hp+40);break;
    case 'rest':player.hp=Math.min(maxHP(),player.hp+30);replenish({water:45,food:45});break;
  }
  return true;
}
