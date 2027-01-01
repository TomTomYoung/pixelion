// Single source of truth for the production tree, the Page tables and tests.
'use strict';
const {village,wildSources,processes,materials,recipes,itemGroups,itemIds,requires,sources,hearths,generate,age}=require('./src/world.js');
generate();
const names=Object.fromEntries(itemIds.map(id=>[id,materials[id][0]]));
const natural=itemGroups[0][1];
const rows=Object.fromEntries(itemIds.map(id=>[id,{name:names[id],uses:[],depth:0}]));
// Examples from a fresh world. Kept explicit so changes in terrain are testable.
const sites={
  1:['出発地点の足元',64,25,88],2:['出発地点の小道',65,25,86],3:['出発地点の南東',67,26,93],
  4:['出発地点の南東の木',71,26,96],5:['東の緑の木',71,33,86],6:['西の桜の木',59,31,85],
  7:['出発地点の小道',64,25,87],8:['池に向かって左手',61,27,83],15:['南西の金色の木',61,32,93],
  16:['南東の岩場',66,26,94],24:['西の洞窟の入り口',47,24,78],25:['出発地点の南西',59,26,92],
  26:['西の洞窟の床',48,22,65]
};
for(const id of natural)rows[id].site=sites[id]||sources[id];
const forage=Object.keys(wildSources).map(Number);
for(const id of forage)rows[id].site=[wildSources[id]];
for(const [id,output,cost] of recipes){
  if(!rows[id]||rows[id].cost||natural.includes(id)||!Number.isInteger(output)||output<1||!cost.length)
    throw Error('Invalid recipe for '+id);
  const gear=requires[id]||[];
  Object.assign(rows[id],{output,cost,gear});
  for(const m of gear){
    rows[m].uses.push(id);
    rows[m].facility=hearths.includes(m);if(village.stations.has(m))rows[m].installed=true;
    if(rows[m].facility)rows[m].kindling=age.fuel;
  }
  for(const [m,n] of cost){
    if(!rows[m]||!Number.isInteger(n)||n<1)throw Error('Invalid ingredient '+m);
    rows[m].uses.push(id);
  }
}
for(const {id,station,seconds,output,inputs} of processes.values()){
  Object.assign(rows[id],{output,cost:inputs,gear:[station],station,seconds});
  rows[station].powered=true;
  rows[station].uses.push(id);
  for(const [m] of inputs)rows[m].uses.push(id);
}
function depth(id,path=[]){
  if(natural.includes(id)||forage.includes(id))return 0;
  if(path.includes(id)||!rows[id].cost)throw Error('Broken dependency at '+id);
  return rows[id].depth|| (rows[id].depth=1+Math.max(...[...rows[id].cost.map(x=>x[0]),...rows[id].gear].map(m=>depth(m,[...path,id]))));
}
itemIds.forEach(id=>depth(id));

// Visit in display order. Draw down previous batches before opening another
// branch, so shared materials don't cause another purchase of the same inputs.
function plan(data,target,count){
  if(!data[target]||!Number.isSafeInteger(count)||count<1||count>99)throw Error('Invalid target or count');
  const raw={},steps={},stock={},tools=new Set();
  function take(id,qty){
    const row=data[id],node={id,qty,used:0,children:[]};
    if(!row.cost){
      raw[id]=(raw[id]||0)+qty;
      return node;
    }
    node.used=Math.min(qty,stock[id]||0);
    const times=Math.ceil((qty-node.used)/row.output);
    if(times){
      node.children=row.cost.map(([m,n])=>take(m,n*times));
      for(const m of row.gear)if(!tools.has(m)){
        tools.add(m);
        if(data[m].kindling)node.children.push(take(data[m].kindling,1));
        node.children.push({...take(m,1),reusable:true});
      }
      steps[id]=(steps[id]||0)+times;
    }
    stock[id]=(stock[id]||0)+times*row.output-qty;
    return node;
  }
  const tree=take(target,count);
  const order=Object.keys(steps).map(Number).sort((a,b)=>data[a].depth-data[b].depth);
  return {tree,raw,steps,stock,order,tools:[...tools]};
}
function tables(){
  const groups=Array.from({length:Math.max(...itemIds.map(id=>rows[id].depth))},()=>[]);
  const master=[];
  for(const [id,n,cost] of recipes){
    const input=cost.map(([m,q])=>names[m]+q+'個').join(' ＋ ')+rows[id].gear.map(m=>' （'+names[m]+(village.stations.has(m)?'・設置4マス':hearths.includes(m)?'・点火':'・携帯')+'）').join('');
    const line='| '+names[id]+' | '+input+' | '+n+' |';
    master.push(line);
    groups[rows[id].depth-1].push(line);
  }
  for(const {id,station,seconds,output,inputs} of processes.values()){
    const feed=inputs.map(([m,n])=>names[m]+n+'個').join(' ＋ ')||'油田';
    groups[rows[id].depth-1].push('| '+names[id]+' | '+feed+' （'+names[station]+'・動力・'+seconds+'秒） | '+output+' |');
  }
  const header='| 完成品 | 1回に使う材料 | 完成数 |\n| --- | --- | ---: |\n';
  return {master:header+master.join('\n'),tiers:groups.map(g=>header+g.join('\n'))};
}
module.exports={rows,plan,tables,natural,forage,itemGroups};
if(require.main===module){
  const fs=require('node:fs'),path=require('node:path');
  const icons=process.argv[2]?JSON.parse(fs.readFileSync(process.argv[2],'utf8')):{};
  const template=fs.readFileSync(path.join(__dirname,'production.html'),'utf8');
  const pngPrefix='data:image/png;base64,';
  const prefix=Object.values(icons).every(icon=>icon.startsWith(pngPrefix))?pngPrefix:'';
  if(prefix)for(const id of Object.keys(icons))icons[id]=icons[id].slice(prefix.length);
  const json=JSON.stringify({rows,groups:itemGroups,icons,prefix}).replace(/</g,'\\u003c');
  process.stdout.write(template.replace('/*PLANNER*/',()=>plan.toString()).replace('/*DATA*/',()=>json));
}
