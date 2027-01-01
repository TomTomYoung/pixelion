'use strict';
// Append after the two native catalogs so that every pre-existing ID is stable.
// Components always consume a home-world part and a product from each star.
// Assemblies use those components, and require their discoveries independently.
function magitechCatalog(materials,forms,help,worlds,home){
  const {SWITCH,REEL,GEARS,BOARD,LENS,CLOCK,BRICK,PANE,WOOD}=home;
  const ids=[],byId=[],blocks=[],parts=new Set(),groups=['基礎工学','生活・整備','時空航行'];
  const pair=(school,slot)=>[6,7].map(b=>worlds[b].schools[school].made[slot]);
  function add(name,color,output,cost,requires,energy,usage,action){
    const id=materials.length,n=ids.length,block=!!action;
    materials.push([name,'#'+color]);forms[id]=block?'civilBlock':'canister';
    help[id]='三文明工房 ・ '+usage;
    ids.push(id);if(block)blocks.push(id);
    const station=n>3?ids[3]:null;
    byId[id]={id,n,name,block,output,cost:cost.map(k=>[k,1]),requires,energy,usage,action,station};
    return id;
  }
  function part(name,color,output,base,school,slot,tech,energy=0,extra=[]){
    parts.add(base);
    const imported=pair(school,slot);
    return add(name,color,output,[base,...imported,...extra],[base,...imported,...pair(school,tech),...extra],
      energy,'母星の'+materials[base][0]+'にルミナの術式とギアスの制御技術を組み込む。');
  }
  function machine(name,color,cost,energy,usage,action,extra=[],output=1){
    return add(name,color,output,cost,[...cost.filter(i=>byId[i]),...extra],energy,usage,action);
  }
  const chip=part('星紋基板','43cebf',4,SWITCH,0,5,6);
  const coil=part('霊導巻線','de884e',4,REEL,0,1,6);
  const gear=part('刻印歯車','e5b852',4,GEARS,0,10,6);
  const bench=machine('魔導組立台','467f92',[chip,coil,gear,BRICK],0,
    '設置して6マス以内で魔導機械を組み立てる。最初に魔導機関を作ろう。','三文明工房');
  const motor=machine('魔導機関','1a9992',[coil,gear,WOOD],0,
    '設置後6マス以内で魔力と電力が毎秒各4回復。複数台でも速度は同じ。','動力を確認');
  const lamp=machine('共鳴灯','9a67ba',[chip,PANE],0,
    '周囲を照らす。操作すると魔力と電力の残量を確認できる。','動力を確認',[],3);
  const prism=part('泉晶レンズ','53bafa',3,LENS,2,11,17,4);
  const leaf=part('翠葉培養床','73bc68',3,BOARD,9,7,17,4);
  const garden=machine('霧の温室','44996a',[prism,leaf,chip],8,
    '魔力・電力を各8使い、食料と水分を各50回復する。','食料と水分を補給',[motor]);
  const bearing=part('再生軸受','839cce',2,GEARS,11,12,17,6);
  const repair=machine('復元鍛冶台','b95b54',[bearing,gear,BRICK],10,
    '消耗した作業道具を手に持って操作。魔力・電力を各12使い、耐久を全回復する。','道具を修復',[motor]);
  const charger=machine('雷精送電塔','bb914c',[bearing,coil,prism],10,
    '魔力・電力を各15使い、6マス以内で最も近い満充電前の船内電源に最大120送電。','船内電源に送電',[motor,...pair(8,28)]);
  const clock=part('時紋調速機','d791ca',3,CLOCK,12,13,34,8);
  const vault=machine('時凍の繭','5756aa',[clock,leaf,prism],12,
    '魔力・電力を各18使い、水分と食料の減少を120秒止める。','時間を保護',[garden]);
  const lens=part('重力望遠鏡','667acd',2,LENS,15,11,34,8,[gear]);
  const signal=part('星間符号器','6a9cbb',2,SWITCH,14,12,34,8,[chip]);
  const drive=part('次元駆動輪','a469c7',2,REEL,16,10,34,12,[coil,clock]);
  const gate=machine('三界星門','4560a6',[drive,lens,signal,clock],24,
    '1基置けば魔力・電力各20で母星・ルミナ・ギアスの別の星へ。帰りは工房の「出発門へ戻る」。',
    '行き先を選ぶ',[repair,charger,vault,...pair(16,35)],3);
  return {ids,blocks,byId,parts,groups,bench,motor,lamp,garden,repair,charger,vault,gate,finals:pair(16,35)};
}
if(typeof module!=='undefined')module.exports=magitechCatalog;
