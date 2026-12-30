'use strict';
// One hex digit per cell. Paint is decoration on a single piece of furniture.
const artColors=['#fff4dc','#181934','#383081','#4462b5','#4aa6ed','#68e0de','#26726e','#82ba56',
  '#ffd863','#ff913e','#e64c45','#ff96b0','#a062b7','#93492e','#6a92a9','#fffefe'];
const artNames=['生成り・消し色','墨','群青','青','空','水','深緑','若草','黄','橙','朱','桜','紫','茶','灰青','白'];
const artSize=12,blankArt='0'.repeat(144);
const artSamples=[
  // A sunset over the floating islands
  ['333333333333','344444444443','44ff44444ff4','444444448844','bbbbbbb8888b','bbbbb3b8888b',
   '999932398899','922322233923','222222222222','444555488544','333334888433','222333383332'].join(''),
  // Cherry tree
  ['555555555555','55bbbb555555','5bcbbbbb5555','bbbfbbcbbb55','5bbbcbbbfbb5','b5bcdbbcbb55',
   '5555dddb5b55','555b5d555555','5555dd55b555','7777dd777777','676dd6666b76','666666666666'].join(''),
  // The home planet from orbit
  ['111111111f11','11f111111111','111111f11111','111111111111','1111f1111111','111111111111',
   '111111111555','111111155444','111115544f77','111554447777','1154fff77764','154444766644'].join('')
];
const validArt=s=>typeof s==='string'&&/^[0-9a-f]{144}$/.test(s);
let artBook;
function saveArt(){
  const frames=[];
  for(const d of devices.values())if(d.id===ART_FRAME&&validArt(d.paint))frames.push([d.key,d.paint]);
  return {frames,book:artBook};
}
function loadArt(data){
  artBook=Array.from({length:6},(_,i)=>validArt(data?.book?.[i])?data.book[i]:null);
  if(Array.isArray(data?.frames))for(const row of data.frames){
    if(!Array.isArray(row)||!validArt(row[1]))continue;
    const d=devices.get(row[0]);
    if(d?.id===ART_FRAME)d.paint=row[1];
  }
}
function exhibit(d,s){
  if(d?.id!==ART_FRAME||devices.get(d.key)!==d||!validArt(s))return false;
  d.paint=s;return true;
}
function artFill(s,i,ink){
  if(!s[i]||s[i]===ink)return s;
  const cells=s.split(''),pending=[i];
  while(pending.length){
    const n=pending.pop();
    if(cells[n]!==s[i])continue;
    cells[n]=ink;
    if(n%artSize)pending.push(n-1);
    if(n%artSize<artSize-1)pending.push(n+1);
    pending.push(n+artSize,n-artSize);
  }
  return cells.join('');
}
function artLine(s,from,to,ink){
  const cells=s.split(''),x=from%artSize,y=Math.floor(from/artSize);
  const dx=to%artSize-x,dy=Math.floor(to/artSize)-y;
  const steps=Math.max(1,Math.abs(dx),Math.abs(dy));
  for(let k=0;k<=steps;k++)cells[Math.round(y+dy*k/steps)*artSize+Math.round(x+dx*k/steps)]=ink;
  return cells.join('');
}
// Emit only front faces, one per horizontal run. The ivory backing is also
// the erase color, so untouched paper needs no extra geometry.
function artworkRuns(s,emit){
  for(let i=0;i<s.length;){
    const x=i%artSize,y=Math.floor(i/artSize),color=s[i];
    let j=i+1;
    while(j%artSize&&s[j]===color)j++;
    if(color!=='0')emit(x,y,j-i,artColors[parseInt(color,16)]);
    i=j;
  }
}
