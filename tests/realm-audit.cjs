// node tests/realm-audit.cjs [path to the previous checkout]
'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {civilizations:{worlds,byId}}=require('../src/world.js');
const old=process.argv[2]&&require(path.resolve(process.argv[2],'src/world.js')).civilizations;
const rows=[];
for(const w of Object.values(worlds)){
  if(old)assert.deepEqual(w,old.worlds[w.body]);
  const seen=new Set(w.raw),edges=new Map(),final=new Set();
  for(const id of w.ids){
    const d=byId[id];
    if(old)assert.deepEqual(d,old.byId[id]);
    if(d.raw)continue;
    const dep=[...d.cost.map(([k])=>k),...d.requires,...(d.station?[d.station]:[])];
    for(const k of dep)assert(seen.has(k),d.name+' missing '+k);
    edges.set(id,dep);seen.add(id);
  }
  assert.deepEqual(seen,new Set(w.ids));assert.equal(seen.size,818);
  function visit(id){
    if(final.has(id))return;
    final.add(id);for(const k of edges.get(id)||[])visit(k);
  }
  visit(w.schools.at(-1).made[35]);
  rows.push({world:w.name,first:w.ids[0],last:w.ids.at(-1),items:seen.size,raw:w.raw.length,
    orders:edges.size,stations:w.recipes.filter(d=>d.station).length,
    powered:w.recipes.filter(d=>d.power).length,research:w.recipes.filter(d=>d.requires.length).length,
    terminalOrders:w.recipes.filter(d=>final.has(d.id)).length,
    startingField:w.schools[0].made.flatMap((id,k)=>final.has(id)?[k]:[])});
}
const signatures=w=>w.recipes.map(d=>[d.school,d.slot,d.output,byId[d.station]?.slot??null,d.power]);
assert.deepEqual(signatures(worlds[6]),signatures(worlds[7]));
console.log(JSON.stringify(rows,null,2));
if(old)console.log('All IDs, items and recipe data match the comparison checkout.');
