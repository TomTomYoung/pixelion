// Original 16 × 16 tile atlas. The same tiles also form the isometric inventory icons.
'use strict';
const turfSide=54,logEnd=55,flat=56,shelfCap=57,boxLid=58,clockCap=59,
  padSide=60,grate=61,flue=62,flowerTop=4095;
const lampTint=id=>magItem(id)?[.45,1.25,1.1]:civilItem(id)?(civilItem(id).magic?[.5,1.3,1.08]:[1.4,.68,.12]):id===nature.leaves[11]?[.31,1.18,1.04]:id===NACRE_LAMP?[.44,1.18,1.12]:id===FIREFLY_LAMP?[.64,1.27,.23]:id===SALT_LAMP?[1.32,.43,.32]:id===GLOWSTONE?[.19,1.12,.85]:id===PAPER_LAMP?[1.23,.65,.16]:
  id===STAR_LAMP?[.58,.41,1.3]:id===BLOSSOM_LAMP?[1.26,.29,.68]:id===BLUE_LAMP?[.16,.7,1.3]:id===FIREPLACE?[1.26,.33,.09]:[1,.59,.19];
const atlas=document.createElement('canvas');
atlas.width=512; atlas.height=2048;
const paint=atlas.getContext('2d');
function rgb(c) {return [1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255);}
function tint(c,f) {return 'rgb('+rgb(c).map(x=>Math.round(clamp(x*f*255,0,255))).join(',')+')';}
// The inventory, hand sprites and third-person models use the same pixel grid.
const toolPixels=new Map();
// Equipment is drawn both into the atlas and into a 3D hand mesh.
// A common 5 x 5 emblem makes the family readable even when the icon
// is scaled down or several material colours look similar.
const spellGlyph={
  pollen:[4,14,27,14,4],rain:[4,4,14,31,14],moon:[14,24,24,25,14],silk:[17,27,14,4,4],
  firefly:[4,21,14,21,4],kelp:[9,26,11,13,6],echo:[4,10,21,10,4],web:[21,14,31,14,21]
};
function spellBadge(id,box,x,y){
  const mask=spellGlyph[fieldAmmo[id].spell],c=materials[id][1];
  box(x-1,y,7,5,'#142b40');box(x,y-1,5,7,'#142b40');
  for(let j=0;j<5;j++)for(let i=0;i<5;i++)if(mask[j]&(16>>i))box(x+i,y+j,1,1,c);
}
function equipmentArt(id,set){
  const shape=forms[id].split(':').pop(),c=materials[id][1],dark='#623724',gold='#ffcd67',light='#f6edd0';
  const box=(x,y,w,h,col)=>{for(let i=0;i<w;i++)for(let j=0;j<h;j++)set(x+i,y+j,col);};
  const slash=(n,col)=>{for(let x=0;x<n;x++)set(x+2,13-x,col);};
  if(isBugNet(id)){
    for(let i=0;i<8;i++)box(i+1,14-i,2,2,'#ae7846');
    for(const x of [2,4,6])box(x,15-x,2,1,c);
    for(let x=0;x<9;x++)for(let y=0;y<9;y++){
      const r=(x-4)**2+(y-4)**2;
      if(r>=12&&r<=19)set(7+x,1+y,y<4?'#efffff':c);
      else if(r<12&&(x+y)%2===0)set(7+x,1+y,c);
    }
    return;
  }
  if(isGun(id)){
    const star=rangedBase(id)===REPEATER;
    for(let j=0;j<12;j++){
      box(2+j,12-j,2,2,j<6?'#a65c30':'#778a95');
      if(j>=3)set(j+2,11-j,star?'#69f8ff':'#e6faf4');
      if(j<4)box(j+1,13-j,2,2,c);
    }
    box(5,8,4,3,c);box(9,6,2,2,gold);box(12,1,3,2,star?'#39ddee':'#674a39');
    if(star){box(6,6,4,4,'#347b8a');box(7,7,2,2,'#b2ffff');box(9,10,3,2,c);}
    else{box(4,6,2,3,'#596477');box(3,5,2,2,gold);box(8,9,2,2,gold);}
    return;
  }
  if(shape==='bow'){
    for(let i=1;i<15;i++){
      const x=2+Math.round(Math.sin((i-1)/13*Math.PI)*9);
      set(2,i,light);box(x,i,2,1,c);set(x+2,i,dark);
      if(i===1||i===14)box(2,i,3,1,gold);
    }
    box(10,6,3,4,rangedBase(id)===BOW?dark:gold);
    box(1,7,14,1,'#d9985d');box(12,6,2,3,light);
  }else if(shape==='arrow'){
    slash(12,'#ffdc89');
    for(let i=0;i<4;i++){box(1+i,12-i,2,2,c);box(3+i,13-i,2,2,light);}
    for(let i=0;i<5;i++){box(10+i,1,1,i+1,c);set(10+i,1,light);}
    box(8,5,3,3,c);
    if(fieldAmmo[id])spellBadge(id,box,2,2);
  }else if(shape==='spark'){
    box(2,9,7,5,'#667794');box(4,8,4,4,'#8fa9c8');box(10,7,4,6,'#d18e2a');
    box(6,2,2,6,'#ff8139');box(4,4,6,2,gold);box(6,4,2,2,light);
    set(11,2,light);set(3,6,c);
  }else if(shape==='chip'){
    for(let i=0;i<11;i++){
      const w=1+Math.floor(i*.37);box(7-w,i+2,w*2+1,1,c);set(7-w,i+2,light);set(7+w,i+2,'#405674');
    }
  }else if(shape==='rod'){
    // Wrapped grip, reel, coloured line and a red/white float.
    slash(11,gold);
    for(let x=2;x<=6;x++)box(x,14-x,1,2,dark);
    for(const x of [3,5,8,10])box(x,13-x,1,2,c);
    box(5,10,4,4,dark);box(5,10,3,3,c);set(6,11,light);
    box(12,2,1,10,c);box(11,9,3,2,'#ff6843');box(11,11,3,2,light);set(12,13,c);
  }else{
    slash(10,'#c57937');
    for(let x=2;x<11;x++)set(x,14-x,dark);
    if(shape==='axe'){box(7,3,6,5,c);box(10,5,5,5,c);box(13,6,2,4,light);}
    if(shape==='hammer'){for(let i=0;i<6;i++)box(5+i,1+i,4,4,c);}
    if(shape==='hoe'){box(7,3,7,2,c);box(12,5,2,4,c);}
    if(shape==='pick'){
      for(let i=-5;i<=5;i++){const k=Math.floor(i*i/8);box(9+i-k,5+i+k,2,2,c);}
      box(8,4,3,3,gold);
    }
    if(['spear','knife'].includes(shape)){
      for(let i=0;i<(shape==='knife'?7:4);i++)box(12-i,1+i,2,2,c);
      box(11,2,3,3,light);if(shape==='knife')for(let i=0;i<5;i++)set(4+i,7+i,gold);
    }
  }
}
function materialArt(id,rect,edge){
  const c=materials[id][1],s=forms[id],h=tint(c,1.34),d=tint(c,.56),ink='#2a3442',pale='#ffefc4';
  const r=(x,y,w,m,col=c)=>rect(x,y,w,m,col);
  const dot=(x,y,col)=>r(x,y,1,1,col);
  if(s==='bole'||s==='plank'||s==='canopy')return;
  if(s==='insect'){
    for(const x of [2,9]){r(x,4,5,6,d);r(x,4,4,4,h);r(x+1,11,3,2,h);}
    r(7,3,2,11,ink);r(5,2,2,1,ink);r(9,2,2,1,ink);return;
  }
  if(s==='canister'){
    r(3,3,10,12,ink);r(4,4,8,10,c);r(4,1,4,2,'#c3d4dc');r(9,1,3,2,d);
    for(const y of [5,12])r(2,y,12,1,'#a2bcc9');
    r(5,6,1,6,h);r(7,7,2,4,pale);r(6,9,4,2,pale);return;
  }
  if(mobileModel(id)||s==='scrap'){
    r(0,0,16,16,'#213740');edge(0,0,16,16,'#172937');
  }
  if(isShipDevice(id)){
    r(0,0,16,16,d);r(1,1,14,14);r(2,2,12,12,ink);
    for(const x of [1,13])for(const y of [1,13])r(x,y,2,2,'#b1ceda');
    if(id===AIR_UNIT){
      for(let i=0;i<4;i++){
        r(7-i,3+i,2,2,'#88eee3');r(11-i,7-i,2,2,'#64bdff');
        r(7+i,11-i,2,2,'#88eee3');r(3+i,7+i,2,2,'#64bdff');
      }
      r(7,7,2,2,pale);
    }
    if(id===THRUSTER){
      for(let i=0;i<4;i++)r(3+i,3+i,10-2*i,10-2*i,['#7785b8','#242744','#268fae','#96fcff'][i]);
      r(7,7,2,2,'#fffde2');for(const x of [3,11])for(const y of [3,11])r(x,y,2,2,ink);
    }
    if(id===HELM){
      r(3,3,10,6,'#166077');r(4,7,8,1,'#96f9ff');r(6,6,4,1,'#96f9ff');r(7,4,2,2,pale);
      for(let x=4;x<13;x+=3)r(x,10,2,2,x===10?'#ff9762':'#66eac7');
    }
    if(id===SHIP_CELL){
      r(6,3,4,1,pale);r(4,4,8,9,h);r(5,5,6,7,ink);
      for(const y of [6,8,10])r(6,y,4,1,'#6affe0');
    }
    return;
  }
  if(isCannon(id)){
    const trim=rangedBase(id)===MORTAR?'#76e4ed':'#edba66';
    r(1,11,14,3,'#86452d');r(2,13,3,2,ink);r(11,13,3,2,ink);
    if(rangedBase(id)===MORTAR){for(let i=0;i<5;i++)r(3+i,8-i*2,6,3,i%3?c:trim);r(6,1,8,2,trim);}
    else{r(1,5,14,4);r(1,5,14,1,h);for(const x of [2,8,13])r(x,4,2,6,trim);
      r(3,9,6,6,ink);r(4,10,4,4,trim);r(5,11,2,2,c);}
    return;
  }
  if(shellRound(id)){
    r(1,4,14,8,ink);r(4,1,8,14,ink);r(3,3,10,10,'#475869');r(4,4,3,2,pale);
    if(fieldAmmo[id]){r(3,3,10,10,c);r(4,4,3,1,pale);spellBadge(id,r,6,6);}
    else if(id===QUARRY_BALL){r(5,8,6,2);r(7,6,2,6);}else r(1,8,14,3);
    return;
  }
  if(gunRound(id)){
    r(3,4,10,8,ink);r(5,2,6,12,ink);r(4,5,8,6,c);r(6,3,4,10,c);
    r(5,5,3,3,pale);r(8,10,3,2,d);
    if(fieldAmmo[id])spellBadge(id,r,6,6);
    if(id===FROST_SHOT){r(0,7,16,2,h);r(7,0,2,16,h);}
    return;
  }
  if(id>=WOOD_THREAD&&id<=SCREW_PUMP&&id!==SOY_OIL){
    if(!mobileModel(id)){r(0,0,16,16,d);edge(0,0,16,16,ink);}
    if(['stock','thread','leadScrew','worm','pump','file','tap'].includes(s)){
      r(1,6,14,4,c);r(1,6,14,1,h);
      if(s!=='stock')for(let x=3;x<=12;x+=3)for(let y=4;y<=11;y++)r(x+1-(y>>2),y,2,1,y<7?h:c);
      if(s==='leadScrew')r(8,2,4,12,'#ffb74b');
      if(s==='tap'||s==='file')r(0,5,5,6,'#cb854a');
      if(s==='pump')r(1,13,14,2,'#58c9f5');
    }else if(['washer','die','nut','precision'].includes(s)){
      for(let x=1;x<15;x++)for(let y=1;y<15;y++){
        const l=Math.hypot(x-7.5,y-7.5);
        if(l<6+(s==='precision'?Math.cos(10*Math.atan2(y-7.5,x-7.5)):0)&&l>(s==='washer'?4:2))dot(x,y,y<7?h:c);
      }
      if(s==='die')for(const x of [4,10])r(x,7,2,2,ink);
    }else if(s==='vise'){
      r(2,4,4,8);r(10,4,4,8);r(1,3,5,2,h);r(10,3,5,2,h);r(1,10,14,2,pale);r(4,12,8,2,c);
    }else{
      r(1,13,14,2,c);r(2,2,2,11,c);r(2,2,12,2,h);
      if(s==='jack'){r(6,4,4,9);r(4,8,8,5,h);}
      if(s==='oilPress'){r(12,2,2,11);r(7,4,2,3,pale);r(4,7,8,2,h);r(5,11,6,2,'#e89c32');}
      if(s==='lathe'){r(11,6,3,7);r(4,7,7,2,pale);r(7,9,2,4,'#ffa64e');}
      if(s==='milling'||s==='drillPress'){r(8,4,2,5,pale);if(s==='milling')r(6,6,6,3,'#ffa942');r(4,10,10,2,h);}
    }
    return;
  }
  if(wildSources[id]||byCategory['水産加工'].includes(id)||byCategory['漁業・養殖'].includes(id)||byCategory['自然の恵み'].includes(id)&&!isDish(id)){
    r(0,0,16,16,c);edge(0,0,16,16,d);
    const leaf='#54963e',shadow='#235042';
    if(s==='inlay'){
      r(0,0,16,16,'#25405a');
      for(let i=0;i<16;i++)for(let j=0;j<16;j++){
        const n=Math.abs(i-7.5)+Math.abs(j-7.5);
        if(n===6||n===8||n===2)r(i,j,1,1,[c,h,'#ffcfa1','#fffdd7'][(i+j*2)%4]);
      }
    }else if(s==='shoal'||s==='seabed'||s==='algae'){
      r(1,1,14,14,'#234a5e');r(1,2,14,1,'#427b91');
      if(s==='shoal'){
        const kind=catchKinds[id],long=kind==='eel';
        r(3,long?7:5,9,long?3:6,c);r(2,7,12,2,c);r(4,long?9:10,6,1,pale);
        if(!long){r(12,5,2,6,c);r(7,4,3,1,h);r(7,11,2,1,d);}
        if(kind==='squid')for(let y=5;y<12;y+=2)r(11,y,4,1,h);
        r(4,6,2,2,ink);r(4,6,1,1,pale);r(8,6,1,3,h);
      }else if(s==='algae'){
        for(let i=0;i<3;i++){const x=3+i*4;r(x,5+i%2*2,2,9,c);r(x+1,5,1,7,h);r(x-1,9,3,2,c);r(x+1,6,2,2,h);}
      }else{
        r(3,7,10,5,c);r(5,5,6,2,h);r(4,12,8,1,d);
        for(let x=3;x<14;x+=3)r(x,6,1,4,h);
        if(id===catchIds.crab||id===catchIds.shrimp)for(let x of [1,12]){r(x,5,3,3,c);r(x,10,3,1,c);}
      }
    }else if(s==='netPen'||s==='rack'){
      r(1,1,14,14,'#216080');edge(0,0,16,16,h);edge(1,1,14,14,c);
      for(let i=3;i<14;i+=3){r(i,2,1,12,c);if(s==='netPen')r(2,i,12,1,h);}
      for(const x of [1,13])for(const y of [1,13])r(x,y,2,2,'#ffca67');
    }else if(s==='basin'||s==='glowJar'||s==='jar'){
      edge(1,1,14,14,h);edge(2,2,12,12,ink);r(3,3,10,10,d);r(4,5,8,7,c);
      r(5,6,2,3,pale);r(8,10,3,1,h);if(s==='glowJar'){r(6,6,5,5,'#dcff75');r(7,7,3,3,pale);}
    }else if(s==='beeBox'||s==='grainBoard'||s==='thatch'||s==='weave'){
      for(let i=0;i<16;i+=4){r(0,i,16,1,d);r(i,i+1,7,1,h);}
      if(s==='beeBox'){r(3,8,10,4,ink);r(1,12,14,2,h);r(7,4,2,2,pale);}
      if(s==='thatch'||s==='weave')for(let i=0;i<16;i+=3)r(i,0,1,16,i%2?d:h);
    }else if(s==='crop'){
      r(1,1,14,14,shadow);
      for(let i=0;i<3;i++){const a=3+i*4,b=5-i%2*2;r(a+1,b,1,15-b,leaf);r(a-1,b+5,3,2,'#94cb53');
        r(a,b,3,4,c);r(a+1,b,1,1,h);}
    }else{
      for(let i=0;i<25;i++)r(Math.floor(hash(i,id)*15),Math.floor(hash(i,id,2)*15),i%3+1,1,i%2?h:d);
      if(s==='ice')for(let i=0;i<12;i++)r(i+2,i,1,2,pale);
      if(s==='petalBed'){r(0,0,16,4,leaf);for(let i=2;i<15;i+=4)r(i,1,2,2,'#fcc558');}
    }
    return;
  }
  if(byCategory['地質・加工'].includes(id)){
    r(0,0,16,16,c);
    for(let i=0;i<44;i++)r(Math.floor(hash(i,id)*16),Math.floor(hash(i,id,1)*16),i%3+1,1,i%3?d:h);
    if(s==='ice'){for(let i=0;i<16;i++){r(i,i,2,1,h);r(i,(i+7)%16,1,1,h);}}
    if(s==='vent'){edge(1,1,14,14,ink);edge(3,3,10,10,'#ff9834');r(5,5,6,6,'#ffe461');}
    if(s==='turbine'){r(0,0,16,16,ink);for(const x of [2,7,12])r(x,1,2,14,c);for(const y of [3,11])r(0,y,16,2,'#6dcabc');r(6,6,4,4,pale);}
    if(s==='strata')for(const y of [3,8,12]){r(0,y,16,1,d);r(0,y-1,12,1,h);}
    if(s==='ashlar')for(let y=0;y<16;y+=8){r(0,y,16,1,d);r(y,y,1,8,d);r(0,y+1,16,1,h);}
    if(s==='polish'){r(0,0,16,16,c);edge(0,0,16,16,d);edge(1,1,14,14,h);r(4,3,7,1,h);}
    return;
  }
  if(isFurniture(id)){
    const wood='#ab6538',light='#f2b766';
    if(id===ART_FRAME){
      r(0,0,16,16,wood);r(1,1,14,14,light);r(2,2,12,12,'#6fbde3');
      r(9,3,3,3,'#ffda50');r(2,9,12,5,'#297164');
      for(let i=0;i<4;i++)r(6-i,6+i,i*2+1,1,i<2?pale:'#3f5898');
      r(4,11,8,1,'#57dedb');r(3,12,4,1,pale);
    }else if(id===DRESS_MIRROR){
      r(3,1,10,13,wood);r(4,2,8,11,light);r(5,3,6,9,c);
      for(let i=0;i<4;i++)r(6+i,8-i,2,1,pale);
      for(const x of [3,10])r(x,14,3,1,wood);
    }else if(id===PLAY_BOARD){
      r(1,1,14,14,light);r(2,2,12,12,c);
      for(let i=0;i<16;i++)r(2+3*(i%4),2+3*(i>>2),2,2,i%3?'#ffe785':'#7686ad');
    }else if(id===TEA_TRAY){
      r(0,9,16,3,c);r(1,9,14,1,'#ffb63b');r(2,12,2,3,wood);r(12,12,2,3,wood);
      r(2,4,5,5,pale);r(2,4,5,1,'#7db939');r(2,7,5,1,'#60a69d');r(4,1,1,2,pale);
      r(8,8,7,1,'#9bd7b6');r(9,5,5,3,'#ffcc70');r(9,5,5,1,wood);
    }else if(id===CHAIR||id===TABLE){
      for(const x of [3,11])r(x,8,2,7,wood);
      if(id===CHAIR){r(3,1,10,2,light);for(const x of [3,7,11])r(x,3,2,5,wood);}
      r(1,7,14,3,light);r(2,9,12,1,wood);
      if(id===TABLE){r(5,5,6,2,pale);r(6,7,4,5,'#d53b32');}
    }else if(id===BED){
      r(1,4,14,9,wood);r(1,3,14,8,c);r(2,4,4,6,pale);r(7,3,1,8,h);
      for(const x of [1,13])r(x,12,2,2,wood);
    }else{
      r(1,1,14,14,wood);
      for(const y of [2,6,10]){
        r(2,y,12,3,id===DRESSER?d:ink);
        if(id===DRESSER)r(7,y+1,2,1,pale);else for(const x of [3,7,10])r(x,y+1,2,2,[h,'#83c7ac',pale][x%3]);
      }
    }
    return;
  }
  if(s==='settler'){
    r(1,3,14,12,d);r(2,4,12,9,'#54c4dd');r(3,9,10,4,'#bb714b');r(1,6,14,1,h);
    r(1,2,14,2,c);r(1,12,14,2,c);r(4,5,4,1,pale);r(9,10,3,1,h);
    return;
  }
  if(pottery(id)||s==='potter'){
    if(s==='potter'){
      r(6,5,4,10,d);r(1,12,14,3,c);r(0,4,16,2,h);r(5,1,6,3,'#de9166');
    }else{
      const wide=id===PLATE,tall=id===TEACUP||id===STORAGE_JAR,jar=id===STORAGE_JAR;
      const top=wide?7:tall?3:5,base=wide?10:13;
      for(let y=top;y<=base;y++){
        const w=jar?Math.round(3+3*Math.sin(Math.PI*(y-top)/(base-top))):tall?4:Math.max(3,7-Math.floor((y-top)*.7));
        r(8-w,y,w*2,1,y===top?h:y===base?d:c);r(8-w,y,1,1,h);r(7+w,y,1,1,d);
        if(jar&&y%3===0)r(9-w,y,2*w-2,1,pale);
      }
      if(jar){r(4,2,8,2,d);r(7,0,2,2,h);}
      else r(tall?5:3,top+1,tall?6:10,1,d);
      r(5,base+1,6,1,d);
    }
    return;
  }else if(s==='powerHammer'||s==='blower'){
    r(1,13,14,2,ink);r(1,1,3,13,d);r(2,1,11,2,c);
    if(s==='blower'){r(4,5,9,7,d);for(let y=5;y<13;y+=3)r(3,y,11,2,h);r(13,7,3,2,'#d5974a');}
    else{r(8,2,2,4,h);r(5,5,8,4,c);r(5,5,8,1,h);r(6,10,6,2,'#ff9b44');r(5,12,8,1,c);}
    return;
  }else if(s==='arc'){
    r(1,7,14,8,ink);r(2,8,12,5,c);r(2,8,12,1,h);
    for(const x of [3,7,11]){r(x,1,2,7,d);r(x,2,1,4,'#95bac8');r(x,7,2,3,'#94edff');}
    r(5,10,6,2,'#ff9b44');
    return;
  }else if(s==='scrap'){
    for(const [x,y] of [[1,8],[4,4],[6,11],[10,7],[11,2]]){r(x,y,4,4,d);r(x,y,3,2,h);r(x+2,y-1,1,2,c);}
    return;
  }else if(s==='converter'){
    r(4,4,8,10);r(5,2,6,2,d);r(6,2,4,1,'#ffb551');r(3,5,10,6);r(2,7,12,2,h);
    r(1,7,2,8,ink);r(13,7,2,8,ink);r(0,14,16,1,d);r(7,0,2,4,'#c2d0d8');
    return;
  }else if(s==='blast'){
    r(1,1,2,13,ink);r(2,1,8,2,ink);r(5,2,6,5,d);r(4,5,8,9);r(3,9,10,5);
    for(const y of [4,7,11])r(3,y,10,1,'#45515c');
    r(13,4,2,10,h);r(0,13,16,2,ink);r(6,12,4,2,'#ff9842');
    return;
  }else if(s==='tatara'){
    r(0,6,16,9,d);r(1,5,14,8,c);r(1,4,14,2,h);r(3,4,10,1,ink);
    for(const x of [2,7,12]){r(x,8,2,5,ink);r(x,11,2,2,'#ffaa37');}
    r(4,2,2,3,'#ee6530');r(9,1,2,4,'#ffc243');
    return;
  }else if(['motor','saw','mill','spinner','loom'].includes(s)){
    r(1,2,14,12,ink);r(2,3,12,10,c);r(2,3,12,2,h);r(1,12,14,2,d);r(2,14,3,1,ink);r(11,14,3,1,ink);
    if(s==='mill'){r(4,6,8,5,ink);r(3,7,10,1,'#c0cedb');r(4,9,8,1,'#85949c');r(7,4,2,3,'#dba344');}
    if(s==='motor'){r(3,6,10,5,d);for(let x=4;x<13;x+=2)r(x,6,1,5,'#ff9732');r(6,7,4,3,pale);}
    if(s==='saw'){r(5,5,6,7,ink);r(4,6,8,5,'#d6e6ef');r(6,4,4,9,'#d6e6ef');r(7,7,2,2,ink);r(1,10,14,2,'#9a562c');}
    if(s==='spinner'){for(const x of [3,9]){r(x,5,4,7,d);r(x,6,4,5,pale);r(x,7,4,1,'#dbb18d');}}
    if(s==='loom'){for(let x=3;x<14;x+=2)r(x,4,1,8,pale);r(2,6,12,1,d);r(5,8,8,2,'#52dbcd');}
    return;
  }else if(s==='pinion'||s==='bullGear'){
    const size=s==='pinion'?4:6;
    for(let x=0;x<16;x++)for(let y=0;y<16;y++){
      const len=Math.hypot(x-7.5,y-7.5),angle=Math.atan2(y-7.5,x-7.5);
      if(len>1.5&&len<size+(Math.cos(angle*(size===4?8:12))>0?1.5:0))dot(x,y,len>size-.5?h:x+y<15?c:d);
    }
    return;
  }else if(s==='axle'){
    r(0,6,16,4);r(0,6,16,1,h);r(0,9,16,1,d);
    for(const x of [2,11]){r(x,4,3,8,ink);r(x,4,2,6,'#7795ac');r(x,5,2,1,'#bfeaff');}
    return;
  }else if(s==='wagon'){
    r(1,3,12,7);r(0,5,14,1,d);r(0,8,14,2,d);r(2,2,1,7,h);r(10,2,1,7,h);r(12,7,4,1,h);
    for(const x of [2,9]){r(x,10,4,4,ink);r(x+1,11,2,2,h);}
    return;
  }else if(id===KILN||id===FORGE){
    const brick=id===KILN?'#cd794f':'#687e8a';
    r(1,6,14,9,brick);r(3,3,10,4,brick);r(6,1,4,3,d);
    for(const y of [5,8,11])r(1,y,14,1,d);
    r(4,9,8,6,ink);r(6,7,4,2,ink);r(5,12,6,2,'#f8802d');r(7,10,2,4,'#ffcd5e');
    if(id===FORGE)r(11,1,3,9,h);
    return;
  }else if(isFreight(id)){
    if(id===FUEL_PLANT){
      r(1,2,14,3,c);r(2,5,2,8,pale);r(12,5,2,8,pale);r(7,4,2,5,h);
      r(5,8,6,6,ink);r(6,9,4,4,'#ff663c');r(1,13,14,2,c);return;
    }
    if(id===CHEM_PLANT){
      r(3,4,10,10,c);r(6,1,4,4,h);r(2,4,12,2,d);r(5,7,6,5,ink);
      r(7,6,2,4,pale);r(5,10,6,1,h);r(2,13,12,2,d);return;
    }
    if(id===REFINERY){
      for(const [x,y] of [[2,2],[10,6]]){
        r(x,y,4,14-y,'#819bb1');r(x,y,1,14-y,pale);
        for(let j=y;j<14;j+=4)r(x-1,j,6,1,c);
      }
      r(6,4,6,1,h);r(1,13,14,2,d);return;
    }
    if(id===OIL_RIG){
      r(1,13,14,2,d);r(7,4,2,9,pale);r(2,3,1,10,h);r(1,1,4,5,c);
      for(let i=0;i<4;i++)r(3+i*3,2+i,3,2,c);
      r(10,8,5,5,'#6d8395');r(12,9,1,3,pale);r(6,3,4,2,ink);return;
    }
    if(id===FARM){
      r(1,9,14,5,d);r(3,8,10,3,c);r(7,1,2,8,'#74cb6f');
      r(3,2,4,3,'#8fdd69');r(9,1,4,3,'#c4ee85');r(5,5,6,2,c);
      for(const x of [2,7,12])r(x,12,2,3,'#ffd668');
      return;
    }
    if(id===LOGGER){
      r(1,7,14,7,c);r(2,10,12,2,d);r(8,3,5,7,d);
      for(let j=-3;j<=3;j++){const t=4-Math.floor(j*j/4);r(5-t,6+j,2*t+1,1,j%2?pale:h);}
      r(4,5,3,3,ink);r(5,6,1,1,c);r(11,11,3,1,'#9cffa6');return;
    }
    if(id===MINER){
      r(1,1,14,3,c);r(2,4,2,10,d);r(12,4,2,10,d);r(5,4,6,3,ink);
      r(6,7,4,5,pale);for(let y=7;y<=11;y+=2)r(5,y,6,1,d);
      r(7,12,2,3,h);r(1,13,4,2,c);r(11,13,4,2,c);r(11,2,2,1,'#64ffd7');return;
    }
    if(id===ASSEMBLER){
      r(1,1,14,14);r(3,3,10,10,ink);r(6,2,4,4,h);r(5,6,6,2,'#edaf4f');
      r(5,10,6,2,pale);r(3,13,10,1,'#7df8b0');return;
    }
    if(id===HANDLER){
      r(1,12,10,3,d);r(3,5,4,8,c);r(4,4,10,3,h);r(2,4,4,4,pale);
      r(10,6,2,4,pale);r(13,6,2,4,pale);r(3,5,2,2,ink);return;
    }
    if(id===SORTER){
      r(2,6,12,3,'#f6b74b');r(11,5,2,5,pale);r(13,6,2,3,pale);
      r(5,8,3,6,c);r(4,12,5,2,h);r(6,14,1,1,h);r(3,2,4,3,h);return;
    }
    if(id===HOPPER){
      for(let i=0;i<5;i++)r(1+i,3+2*i,14-2*i,2,i%2?c:d);
      r(1,2,14,2,h);r(6,11,4,4,c);r(6,11,1,4,h);return;
    }
    r(1,5,14,7);r(1,6,14,5,ink);
    for(const x of [2,6,10]){r(x,7,3,3,'#96b3bf');dot(x+1,8,pale);}
    r(3,2,8,1,h);r(10,1,2,3,h);r(12,2,1,1,pale);
    return;
  }else if(isControl(id)&&id!==MAG_CLUTCH){
    const lamp='#86ffcc',steel='#bad7de';
    edge(1,1,14,14,c);r(6,1,4,2,lamp);
    if(id===LEVER){
      r(3,10,10,3,d);r(4,10,8,1,steel);
      for(let i=0;i<6;i++)r(5+i,10-i,2,2,pale);
      r(9,3,4,4);r(9,3,3,1,h);
    }else if(id===PROXIMITY){
      for(let i=0;i<4;i++)r(3+i,7-i,10-i*2,3+i*2,i%2?h:c);
      r(6,6,4,5,ink);r(7,6,2,2,pale);
    }else if(id===PHOTO){
      r(5,5,6,6);r(6,6,4,4,pale);
      for(const x of [3,11])for(const y of [3,11])r(x,y,2,2,h);
    }else if(id===WATER_PROBE){
      for(let i=0;i<4;i++)r(7-i,4+2*i,2+i*2,2,h);
      r(6,12,4,1);r(6,8,1,3,pale);
    }else if(id===VOLT_PROBE){
      for(let i=0;i<5;i++){r(8-i,4+i,4,1,pale);r(8-i,8+i,4,1,h);}
    }else if(id===SIGNAL_BUS){
      r(1,7,14,2,lamp);r(7,1,2,14,lamp);r(5,5,6,6,d);r(6,6,4,4,h);
    }else if(id===LOGIC){
      for(const i of [4,7,10]){r(i,4,2,9,steel);r(3,i,10,2,steel);}
      r(4,5,8,7);r(5,6,6,5,ink);r(7,7,2,3,lamp);
    }else if(id===RELAY){
      r(3,9,10,3,steel);for(let i=0;i<4;i++)r(4+i*2,8,1,5);
      for(let i=0;i<8;i++)r(4+i,6-Math.floor(i/3),1,2,pale);
    }else if(id===TIMER){
      for(let i=0;i<3;i++)edge(3+i,6-i,10-i*2,6+i*2,h);
      r(7,5,2,5,pale);r(8,8,4,2,pale);
    }
    return;
  }else if(isMotion(id)||id===MAG_CLUTCH){
    const brass='#ffc96d',steel='#bad7de';
    if(id===PULLEY||id===MAINSPRING){
      for(let i=0;i<16;i++)for(let j=0;j<16;j++){
        const l=Math.hypot(i-7.5,j-7.5);
        if(l<=7)dot(i,j,l>5.6?h:l>4.6?d:id===PULLEY&&(Math.abs(i-j)<2||Math.abs(i+j-15)<2)?brass:ink);
      }
      if(id===MAINSPRING){r(4,4,8,2,steel);r(10,5,2,7,steel);r(4,10,8,2,steel);r(4,7,2,4,steel);}
      r(6,6,4,4,c);r(7,7,2,2,pale);
    }else if(id===CLUTCH||id===MAG_CLUTCH){
      r(1,6,14,4,steel);
      for(const i of [4,9]){r(i,2,3,12,c);r(i,3,1,10,h);r(i,10,3,3,d);}
      r(7,6,2,4,brass);
      if(id===MAG_CLUTCH){r(5,1,6,2,'#8bffb4');for(const x of [2,12])r(x,4,2,8,brass);}
    }else if(id===CRANK){
      r(1,8,14,3,steel);r(3,4,4,9,c);r(9,4,4,9,c);r(4,3,8,3,brass);
      r(5,4,2,1,pale);r(9,4,2,1,pale);
    }else if(id===PISTON){
      r(6,4,4,7,steel);r(2,2,12,3,brass);r(3,8,10,7,c);
      r(4,9,2,5,h);r(9,9,3,5,d);r(1,8,14,1,steel);
    }else{
      r(2,3,12,10,c);r(1,5,14,6,h);r(3,5,10,6,ink);
      for(const i of [4,8,11])r(i,3,1,2,brass);
    }
    return;
  }else if(id===WHEEL){
    for(let y=1;y<15;y++)for(let x=1;x<15;x++){
      const radius=Math.hypot(x-7.5,y-7.5);
      if(radius<=7&&(radius>5||x===y||x+y===15||x===7||y===7))dot(x,y,radius>5?c:h);
    }
    r(6,6,4,4,d);r(7,7,2,2,pale);return;
  }else if(s==='pan'||s==='stockpot'){
    r(0,0,16,16,'#2c4754');
    if(s==='pan'){
      for(let x=0;x<11;x++)for(let y=4;y<15;y++){
        const dist=Math.hypot(x-5,y-9);
        if(dist<5.4)dot(x,y,dist>4?'#aac9cf':'#1c2638');
      }
      for(let i=0;i<6;i++){r(9+i,5-i,2,2,'#c97b38');dot(9+i,5-i,'#ffcb75');}
      r(2,7,1,4,'#628ba3');
    }else{
      r(2,6,12,8,ink);r(0,6,16,2,'#a0bcc5');r(3,3,10,2,'#839eb3');
      r(6,1,4,2,'#eea453');r(3,8,2,5,'#576986');r(5,12,8,1,'#556274');
    }
    return;
  }
  if(isDish(id)){
    const plate=['fried','grill','roll'].includes(s);
    r(0,0,16,16,'#233846');
    for(let y=4;y<=13;y++){
      const w=plate?(y<6||y>11?5:7):y<10?7:15-y;
      r(8-w,y,w*2,1,y>10&&!plate?'#a44d30':'#f0d8ac');
      if(y>4&&y<(plate?12:10))r(9-w,y,w*2-2,1,id===FRIED_EGG?'#fffaf0':c);
    }
    if(s==='cup'){r(2,6,11,8,'#f1e5c7');r(3,5,9,3,c);edge(12,7,4,5,pale);r(5,1,1,3,pale);r(8,2,1,2,pale);}
    else if(s==='sponge'){r(3,3,10,8,c);r(3,3,10,2,'#9f4622');r(3,10,10,1,d);r(5,6,2,1,h);r(10,8,1,1,h);}
    else if(s==='cookie'){r(4,3,8,10,c);r(3,5,10,6,c);for(const [x,y] of [[5,4],[9,5],[7,7],[10,9],[5,10]])r(x,y,2,2,'#632e20');}
    else if(s==='dango'){r(1,7,15,1,'#99512a');for(const x of [1,5,9]){r(x,5,4,5,c);r(x,5,4,2,'#803413');r(x+1,6,1,2,'#c57336');r(x+3,8,1,2,d);}}
    else if(s==='choco'){for(let x=2;x<13;x+=4)for(let y=4;y<13;y+=3){r(x,y,4,3,d);r(x,y,3,2,c);r(x,y,3,1,h);}}
    else if(s==='ball'){r(5,3,6,9,c);r(3,6,10,6,c);r(6,9,4,4,'#264238');}
    else if(s==='yam'){r(3,6,10,5,c);r(5,5,6,7,c);r(4,7,3,3,'#ffcf65');}
    else if(s==='bread'){r(3,5,10,6,c);for(let x=4;x<=10;x+=3)r(x,6,1,3,d);}
    else if(s==='grill'){
      r(2,6,12,5,'#efe7ba');r(3,6,9,4,c);r(11,7,2,2,c);r(13,6,1,4,c);r(4,7,1,1,ink);
      for(const x of [6,8,10])r(x,6,1,3,d);r(12,10,2,1,'#6fa232');
    }else if(s==='riceSea'){
      r(2,4,12,5,'#fff3cf');for(const x of [2,6,10]){r(x,4,4,4,c);r(x,4,4,1,h);r(x,7,4,1,d);}
      for(const x of [3,7,11])r(x,5,1,2,'#365845');
    }else if(s==='roll'){
      for(const x of [1,6,11]){r(x,5,5,6,'#143442');r(x+1,5,3,4,'#fff2dd');r(x+2,6,2,2,c);}
    }
    else if(id===FRIED_EGG)bandEgg();
    else if(s==='dessert'){r(5,3,6,7,c);r(5,3,6,2,'#9d4c24');}
    else for(let k=0;k<5;k++)r(3+(k*7+id)%10,6+(k+id)%3,2,2,['#fff7bd','#4c9850','#ad4b22'][k%3]);
    function bandEgg(){r(6,6,4,4,c);r(7,6,2,1,'#fff1a6');}
    return;
  }
  if(['ore','flint'].includes(s)&&id!==FLINT&&id!==OBSIDIAN){
    r(0,0,16,16,'#5c6273');
    for(let k=0;k<26;k++)r(Math.floor(15*hash(id,k)),Math.floor(15*hash(k,id)),3,2,k%2?'#64697e':'#4e5662');
    for(const [x,y] of [[2,3],[9,1],[6,8],[12,11],[1,12]]){
      r(x,y,4,4,d);r(x,y,3,3);r(x,y,2,1,h);
    }
    return;
  }
  if(s==='soil'||s==='cloth'){
    for(let y=1;y<16;y+=4)r(0,y,16,1,tint(c,.855));
    if(s==='cloth')for(const x of [1,14])for(let y=0;y<16;y+=3)r(x,y,1,2,h);
    return;
  }
  if(s==='wood'||s==='bamboo'||s==='brick'){
    for(let i=0;i<16;i+=4){
      if(s==='brick'){r(0,i,16,1,d);r((i%8)+2,i,1,4,d);r((i%8)+10,i,1,4,d);}
      else{r(i,0,1,16,d);r(i+1,0,1,16,h);r(i,5+(i%8),4,1,d);}
    }
    return;
  }
  if(s==='target'){
    for(let y=0;y<16;y++)for(let x=0;x<16;x++){
      const t=Math.hypot(x-7.5,y-7.5);dot(x,y,t>7.5?'#85492b':t<1.7?'#ffc02c':Math.floor(t/1.7)%2?c:pale);
    }
    return;
  }
  if(s==='bar'){edge(0,0,16,16,d);edge(1,1,14,14,h);r(2,2,12,2,h);r(2,12,12,2,tint(c,.78));return;}
  const ground=Object.hasOwn(sources,id);
  r(0,0,16,16,ground?'#55784e':d);edge(0,0,16,16,ground?'#61834f':ink);
  if(ground)for(let i=0;i<18;i++)r(Math.floor(hash(i,id)*16),Math.floor(hash(id,i)*16),2,1,'#839454');
  const band=(x,y,w,m)=>{r(x,y,w,m);r(x,y,w,1,h);};
  if(plant[id]){
    const k=plant[id].shape;
    r(2,13,12,1,'#384f32');r(7,4,2,10,'#97cf50');r(3,8,4,3,'#8ad243');r(9,7,4,3,'#a3df4d');
    if(k==='grain')for(let i=0;i<5;i++){r(5+i%2*3,2+i,3,2);dot(6+i%2*3,2+i,h);}
    else if(k==='root'){r(2,9,8,4);r(5,8,8,4);r(5,10,4,1,h);}
    else if(k==='cob'){r(6,2,5,9);for(let i=3;i<11;i+=2)r(7,i,3,1,h);}
    else if(k==='cane'){for(let x=4;x<12;x+=3){r(x,2,2,11);for(let y=4;y<13;y+=3)r(x,y,2,1,d);}}
    else {r(3,4,10,4,'#388843');for(let x=3;x<13;x+=3){r(x,x%4+3,3,3);dot(x,x%4+3,h);}}
  }else if(s==='rubber'){
    edge(1,1,14,14,ink);for(let a=2;a<14;a+=4)for(let b=2;b<14;b+=4)r(a,b,3,2,h);
  }else if(s==='egg'||s==='mushroom'){
    if(s==='egg'){r(5,3,6,10);r(4,6,8,6);r(6,3,2,5,h);r(7,11,3,1,d);}
    else {r(6,7,4,7,pale);r(2,5,12,4);r(4,3,8,3);r(5,4,2,2,pale);r(10,6,2,1,pale);}
  }else if(s==='camp'||s==='kiln'||s==='forge'||s==='engine'){
    for(let y=0;y<16;y+=4)for(let x=-(y%8);x<16;x+=8)band(x,y,7,3);
    r(3,6,10,8,ink);r(5,4,6,3,ink);r(4,12,8,2,'#683c2c');r(6,11,5,1,'#ce7e46');
    if(s==='forge'||s==='engine')for(let x=4;x<14;x+=3)r(x,5,1,9,'#9da0a9');
  }else if(s==='bone'||s==='stick'||s==='pin'||s==='blade'){
    for(let i=3;i<=12;i++)band(i,14-i,s==='pin'?1:2,s==='blade'?4:2);
    if(s==='bone')for(const [x,y] of [[2,9],[4,11],[9,2],[11,4]])band(x,y,3,3);
    if(s==='pin')band(9,2,5,3);
  }else if(s==='feather'||s==='fiber'){
    for(let i=2;i<13;i++){const w=Math.min(3,13-i,i-1);r(i-w,14-i,w*2+1,1,i%3?c:h);dot(i,14-i,d);}
  }else if(s==='flint'||s==='shell'||s==='hide'||s==='coat'||s==='bag'){
    for(let y=2;y<14;y++){const w=s==='flint'?Math.min(y-1,6):s==='shell'?Math.min(y,13-y)+1:5+(y%4===0?1:0);r(8-w,y,w*2,1);dot(8-w,y,h);}
    if(s==='flint')for(let k=3;k<10;k++)r(9,k,1,2,h);
    if(s==='coat'||s==='bag'){r(2,7,12,2,ink);r(7,7,2,2,pale);}
  }else if(s==='hook'||s==='antler'){
    r(7,3,2,10);r(4,11,4,2);r(3,8,2,4);r(7,3,2,1,h);
    if(s==='antler'){r(7,6,6,2);r(11,3,2,4);r(4,4,4,2);r(4,2,2,3);}
  }else if(s==='jar'||s==='pot'||s==='bell'){
    band(5,2,6,4);band(3,5,10,8);band(4,12,8,2);r(3,7,10,2,pale);r(5,5,1,7,h);
    if(s==='bell')band(2,12,12,2);
  }else if(s==='track'||s==='ladder'||s==='net'||s==='chip'){
    for(let y=2;y<16;y+=4)r(0,y,16,2,s==='track'?'#b67540':c);
    for(let x=2;x<16;x+=s==='net'?4:10)r(x,0,2,16,h);
    if(s==='chip'){r(4,4,8,8,ink);r(6,6,4,4,'#d5ae45');}
  }else if(s==='torch'||s==='candle'){
    band(6,7,4,8);r(5,4,6,4,'#ff9e32');r(7,2,2,5,'#fff585');
  }else if(s==='fish'){
    band(2,5,10,6);r(11,4,3,8);r(3,6,2,2,ink);
  }else if(s==='cell'||s==='core'||s==='mirror'||s==='dial'||s==='mold'){
    band(2,2,12,12);edge(3,3,10,10,h);r(5,5,6,6,s==='mold'?ink:pale);
    if(s==='dial')r(7,2,2,10,'#d03121');
    if(s==='cell'){r(6,7,4,2,d);r(7,6,2,4,d);}
  }else{
    for(let x=1;x<15;x++)for(let y=1;y<15;y++){
      const n=Math.hypot(x-7.5,y-7.5);
      if(n<6&&n>(s==='coin'||s==='honey'?0:3))dot(x,y,x+y<13?h:c);
    }
    if(s==='wheel'||s==='gear'){r(1,7,14,2,h);r(7,1,2,14,h);}
    if(s==='bellows'||s==='honey'||s==='coil')for(let y=4;y<14;y+=3)r(3,y,10,1,h);
  }
}
// Two tones of the item's material, a dark silhouette and a distinct cut per slot.
function kitArt(id,set){
  const {slot,style}=equipment[id],base=materials[id][1];
  const tone=k=>'#'+rgb(base).map(v=>Math.min(255,Math.round(255*v*k)).toString(16).padStart(2,'0')).join('');
  const hi=tone(1.4),lo=tone(.60),rim='#ffd66a',ink='#382338',shine='#fff6ce';
  const bar=(x,y,w,h,c)=>{for(let i=0;i<w;i++)for(let j=0;j<h;j++)set(x+i,y+j,c);};
  if(slot==='hand'){
    const spear=style==='spear',tip=id===DAGGER?11:14;
    for(let x=2;x<=tip;x++){
      const blade=x>=(spear?10:6),y=15-x;
      set(x,y,blade?base:'#be7039');set(x,y+1,blade?lo:ink);
      if(blade&&x<tip)set(x,y-1,hi);
      if(blade&&x<tip-1&&(spear||id===age.obsSword&&x%2===0)){set(x,y+2,base);set(x,y-2,hi);}
    }
    if(spear){bar(8,5,3,3,rim);bar(8,8,2,2,'#df3637');set(9,10,'#ec612a');}
    else{for(let i=0;i<6;i++){set(3+i,7+i,rim);set(3+i,8+i,'#b76332');}bar(5,9,2,2,lo);}
    bar(1,12,2,3,rim);set(tip,15-tip,shine);return;
  }
  if(slot==='shield'){
    for(let y=1;y<15;y++){
      const r=style==='round'?Math.round(Math.sqrt(44-(y-7.5)**2)):style==='tower'?6:Math.min(6,15-y);
      for(let x=8-r;x<8+r;x++){
        const edge=x===8-r||x===7+r||y===1||y===14;
        set(x,y,edge?rim:style==='woven'?(x+y)%3?base:lo:x%3===0?lo:x<8?hi:base);
      }
    }
    bar(5,5,6,4,lo);bar(6,4,4,6,lo);bar(6,5,4,4,rim);bar(7,6,2,2,shine);return;
  }
  if(slot==='feet'){
    const h=['boots','plate','spring'].includes(style)?9:style==='sandal'||style==='geta'?2:5;
    bar(8,11-h,5,h,base);bar(8,10-h,6,2,hi);
    bar(3,10,10,3,base);bar(5,9,7,2,base);bar(2,11,3,2,hi);bar(2,13,11,1,lo);
    if(style==='fins'){bar(1,9,4,5,hi);bar(1,10,6,1,base);}
    if(style==='geta'){bar(4,14,2,1,ink);bar(10,14,2,1,ink);}
    if(style==='spring')for(let x=3;x<12;x+=3)bar(x,12,1,2,rim);
    for(let j=0;j<h;j+=3)bar(7,10-j,4,1,rim);
    if(style==='braid')for(const x of [4,6,8]){bar(x,10,1,2,shine);bar(x+1,11,1,2,lo);}
    if(style==='felt'){bar(7,5,7,3,'#ffebc5');bar(8,7,2,1,shine);}
    if(style==='silk'){bar(3,10,6,1,'#ebafde');bar(5,9,2,2,rim);}
    if(style==='deck')bar(2,13,11,1,shine);
    if(style==='tabi'){bar(2,13,11,1,'#aa6632');bar(5,9,2,4,'#cd332c');}
    if(style==='orbit'){bar(8,2,5,6,base);bar(8,3,5,2,'#56f8f7');bar(2,12,10,1,'#56f8f7');}
    return;
  }
  if(slot==='bottom'){
    const h=style==='short'?6:10;
    for(const x of [3,9]){
      bar(x,3,4,h,base);bar(x,3,1,h,hi);bar(x,3+h,4,1,lo);
      if(style==='wide'||style==='wrap')bar(x-1,7,6,6,base);
      if(style==='wool')for(const y of [10,12])bar(x,y,4,1,'#e4b097');
      if(style==='navy')bar(x,11,4,1,shine);
      if(style==='cargo'){bar(x,6,4,3,hi);bar(x,6,4,1,'#50eeee');}
      if(style==='festival')bar(x+2,6,1,7,'#c4add0');
    }
    bar(3,2,10,4,base);bar(3,2,10,2,lo);bar(7,2,2,2,rim);return;
  }
  const armor=slot==='armor';
  for(const x of [1,11]){
    if(style!=='vest'){bar(x,3,4,armor?4:7,lo);bar(x,3,4,2,hi);}
  }
  bar(4,2,8,12,base);bar(4,3,1,10,hi);bar(11,3,1,10,lo);
  bar(6,2,4,2,ink);bar(7,4,2,1,ink);
  if(armor)for(let y=6;y<12;y+=2)for(let x=4;x<=11;x++)set(x,y,style==='mail'&&x%2?hi:lo);
  if(style==='robe')for(let j=0;j<5;j++)bar(9-j,4+j,2,1,shine);
  if(style==='sailor'){bar(4,3,8,2,'#244677');bar(7,4,2,5,'#df3b27');bar(4,9,8,1,'#244677');}
  if(style==='happi'){for(const x of [5,9])bar(x,2,2,9,ink);bar(4,10,8,2,shine);}
  if(style==='pilot'){bar(4,5,8,2,'#3cdce7');bar(7,2,1,9,lo);bar(9,7,2,2,rim);}
  if(style==='jacket'){
    bar(4,3,8,2,'#e3a659');bar(8,5,1,6,ink);
    for(const y of [5,7,9])bar(8,y,1,1,rim);
    for(const x of [5,10])bar(x,8,2,1,lo);
  }
  if(style==='coat'||style==='shirt')bar(7,5,1,7,lo);
  bar(4,11,8,2,ink);bar(7,11,2,2,rim);
  if(armor){bar(6,6,4,2,rim);bar(7,5,2,4,rim);bar(7,6,2,2,shine);}
}
// These four heads share a grip point for the first-person sprite and
// the extruded third-person model. Each palette is shadow, face and bevel.
const headArt={
  axe:[
    '  hhd    ',
    ' hcccd   ',
    ' hccccc  ',
    '  dc*cccd',
    '  dccccch',
    '   dcccch',
    '   dccch ',
    '  dccch  ',
    '  dhhh   '],
  pick:[
    ' hhhh     ',
    'ddccchh   ',
    '  ddccch  ',
    '   dc*ch  ',
    '   ddccch ',
    '     dcch ',
    '      dcch',
    '       dch',
    '       dh ',
    '       d  '],
  spade:[
    '     hhh ',
    '   hhccch',
    '  hccccch',
    ' hccddcch',
    ' hcdccch ',
    '  dccch  ',
    '  dddh   '],
  hoe:[
    '   hh    ',
    '  hcch   ',
    '  dccch  ',
    '   d*chh ',
    '    dccch',
    '      dch',
    '      dh ',
    '     dh  ',
    '     h   ']
};
function drawToolHead(id,set){
  const {shape,tier}=standardTools[id];
  const colors={d:['#82401c','#505470','#993d26','#24645d','#728395','#35588b'][tier],
    c:materials[id][1],h:['#ffd181','#cccdd5','#ffc677','#afffce','#ffffff','#bff6ff'][tier],
    '*':tier<2?'#77401e':'#ffe08a'};
  for(let i=1;i<12;i++){
    const grip=i===2||i===6;
    set(i,14-i,grip?'#8c3b23':'#be6937');
    set(i+1,14-i,grip?'#582e25':'#743f30');
    set(i,13-i,grip?'#df7543':'#f6b962');
  }
  const mask=headArt[shape],x0=shape==='pick'?5:6;
  for(const [y,row] of mask.entries())for(let x=0;x<row.length;x++)
    if(row[x]!==' ')set(x0+x,1+y,colors[row[x]]);
}
function paintTool(id,rect){
  const pixels=Array.from({length:16},()=>Array(16).fill(''));
  const set=(x,y,c)=>{if(pixels[y]&&x>=0&&x<16)pixels[y][x]=c;};
  const ink='#192436',wood='#a14a23',gold='#ffc74a',light='#fff7bd',
    metal='#7199ac',silver='#e6fbff',steel='#405377';
  if(isStaff(id)){
    const tone=materials[id][1],lit=id===age.starStaff?'#fcf2ff':'#efffc7';
    for(let i=1;i<12;i++){set(i,15-i,ink);set(i,14-i,wood);set(i,13-i,'#eca554');}
    for(let i=0;i<6;i++){set(8+i,6,gold);set(8,1+i,gold);}
    for(let y=-3;y<=3;y++)for(let x=-3;x<=3;x++){
      const d=Math.abs(x)+Math.abs(y);
      if(d<=3)set(12+x,3+y,d===3?ink:d<2?lit:tone);
    }
    if(id===age.starStaff)for(const i of [3,5,7])set(i,14-i,tone);
    else{set(7,4,tone);set(6,3,tone);set(6,4,tone);}
  }
  else if(standardTools[id])drawToolHead(id,set);
  else if(isFishNet(id)){
    const fibre=materials[id][1];
    for(let x=1;x<=14;x++)for(let y=2;y<=13;y++){
      if(y===2||y===13)set(x,y,y===2?'#ecc185':'#526777');
      else if(x===1||x===14||(x+y)%4===1||(x-y+16)%4===1)set(x,y,fibre);
    }
    for(const x of [1,6,11])for(let i=0;i<3;i++){
      set(x+i,1,'#ff8150');set(x+i,13,fibre);set(x+i,14,'#a9c4ce');
    }
  }
  else if(equipment[id])kitArt(id,set);
  else if(isGear(id)||isArrow(id)){equipmentArt(id,set);
  }else if(id===SUSHI_BELL){
    for(let y=2;y<=13;y++)for(let x=2;x<=13;x++){
      const d=Math.abs(x-7.5);
      if(y<5&&d<2)set(x,y,x<8?light:wood);
      if((y===5&&d<3)||(y>=6&&y<10&&d<4)||(y===10&&d<5)||y===11)
        set(x,y,(x===5||y===10)?light:x>=10||y===11?'#d77221':gold);
      if(y>11&&d<1)set(x,y,gold);
    }
    for(let x=4;x<=11;x++)set(x,4,x<8?'#ff6744':'#bc183c');
    for(const x of [4,5,10,11])set(x,3,'#ff604a');
  }else if(id===CHILLER){
    for(let y=3;y<=12;y++)for(let x=2;x<=13;x++){
      if(x<4&&y<6)continue;
      if(y>10&&(x<5||x>10))continue;
      set(x,y,y>10?steel:y===3?silver:x===2||x>=12?metal:'#0989a6');
    }
    for(let i=-3;i<=3;i++){
      set(8,7+i,silver);set(8+i,7,silver);
      if(Math.abs(i)===2){set(8+i,7+i,silver);set(8+i,7-i,silver);}
    }
    for(let x=11;x<=13;x++)set(x,2,'#57fdf0');
  }else if(id===COMPASS){
    for(let y=1;y<=14;y++)for(let x=1;x<=14;x++){
      const d=Math.hypot(x-7.5,y-7.5);
      if(d>6.8)continue;
      set(x,y,d>5?(x+y>15?'#b96828':gold):'#f5e2ac');
      if(d<5&&(x===7||x===8||y===7||y===8))set(x,y,'#bda25a');
    }
    for(let i=0;i<7;i++){
      const c=i<4?'#ec4131':'#326397',x=11-i,y=4+i;
      set(x,y,c);
      if(i!==0&&i!==6){set(x-1,y,c);set(x,y+1,c);}
    }
    set(7,8,ink);set(8,7,ink);set(4,3,light);
  }else if(id===SCOPE){
    for(let i=2;i<=12;i++){
      const span=i<4?2:i<8?1:2;
      for(let s=-span;s<=span;s++){
        set(i+s,14-i+s,i===3||i===8||i===12?(s<1?gold:wood):
          i<8?(s<0?metal:steel):s<0?'#ffdd71':s===0?'#de8926':wood);
      }
    }
    for(let x=8;x<15;x++)for(let y=1;y<8;y++){
      const d=Math.hypot(x-11,y-4);
      if(d<3.5)set(x,y,d>2.7?gold:d>2?ink:y<4?'#85fff0':'#1391b4');
    }
    set(10,3,silver);set(10,4,silver);
  }else{
    for(let i=1;i<=10;i++){
      set(i,14-i,wood);set(i+1,14-i,'#6c3625');set(i,13-i,'#f4ad56');
      if(i===2||i===7){set(i,14-i,gold);set(i,13-i,light);}
    }
    for(let y=1;y<=11;y++)for(let x=3;x<=14;x++){
      const a=x-y-5,b=x+y-15,w=Math.abs(b);
      if(id===AXE){
        if(b>=-3&&b<=4&&a>=-2&&a<=2)set(x,y,a>0?'#ff9635':'#d55527');
        if(b>=1&&b<=5&&Math.abs(a)<=b-1)set(x,y,b===5?silver:metal);
        if(a===0&&b===0)set(x,y,gold);
      }
      if(id===HAMMER&&a>=-2&&a<=3&&w<=5)
        set(x,y,w===5?silver:w===4?steel:a>0?'#efac4f':'#9b4621');
    }
  }
  for(let y=0;y<16;y++)for(let x=0;x<16;x++){
    if(!pixels[y][x]&&[pixels[y][x-1],pixels[y][x+1],pixels[y-1]?.[x],pixels[y+1]?.[x]].some(c=>c&&c!==ink))
      set(x,y,ink);
    if(pixels[y][x])rect(x,y,1,1,pixels[y][x]);
  }
  toolPixels.set(id,pixels);
}
// A small glyph grammar for raw deposits, construction tiles, stations
// and portable reagents. All faces and inventory art use the same atlas.
// Brass bezels with a luminous eight-pixel seal unique to each design.
function magTile(d,rect,edge){
  const seals=[
    '7e425a5a424e487e','3c42bd42bd42bd3c','185abd6666bd5a18','00187e183c7e4242','183c5adbdb5a3c18','183c7eff7e3c183c',
    '3c428199a5423c00','010f3f6559b05080','183c7edbaa995aff','3c4299a5a599423c','061c3870ce040201','0c18307e0c183060',
    'ff423c18183c42ff','183c5a99995a3c18','030719728c10386c','8142241818244281','3c428d99b1423c18','3c428199999981ff'
  ];
  const base=materials[d.id][1],gold='#ffc365',dark='#102339',lit='#adfff4';
  if(d.block){
    rect(0,0,16,16,dark);edge(1,1,14,14,base);edge(2,2,12,12,tint(base,.67));
    for(const x of [1,13])for(const y of [1,13])rect(x,y,2,2,gold);
    for(let i=0;i<3;i++)rect(5+i*2,13,1,2,i===d.n%3?lit:base);
  }else{
    for(let i=1;i<15;i++){
      const x=Math.max(1,Math.abs(i-7.5)-3.5);
      rect(x,i,16-2*x,1,base);
    }
    rect(3,3,10,10,dark);
    for(const i of [5,8,11]){rect(1,i,2,1,gold);rect(13,i,2,1,gold);}
  }
  for(let y=0;y<8;y++){
    const bits=parseInt(seals[d.n].slice(2*y,2*y+2),16);
    for(let x=0;x<8;x++)if(bits&(128>>x))rect(4+x,4+y,1,1,(x+y+d.n)%5===0?gold:lit);
  }
}
function civilTile(d,rect,edge,rnd){
  const {slot:n,raw,block,magic,school}=d;
  const base=materials[d.id][1],deep=tint(base,.55),mid=tint(base,.81),hi=tint(base,1.26);
  const light=magic?'#aaffee':'#ffce58',dark=magic?'#382959':'#273546';
  const accent=magic?'#efbaff':'#79e4ff';
  function diamond(x,y,r,c){
    for(let i=-r;i<=r;i++)rect(x-r+Math.abs(i),y+i,r*2+1-2*Math.abs(i),1,c);
  }
  if(!block){
    if(magic){
      diamond(8,8,7,dark);diamond(8,8,6,hi);diamond(8,8,4,deep);
      if(n%2)rect(3,7,11,2,light);
      diamond(8,8,2,accent);rect(7,6,2,2,'#ffffff');
    }else{
      rect(4,1,8,14,dark);rect(2,3,12,10,dark);rect(3,4,10,8,base);
      for(let j=4;j<=11;j+=3)rect(j,2,2,12,hi);
      rect(4,5,8,6,deep);rect(5,6,6,2,light);
    }
    for(let k=0;k<6;k++)if(n>>k&1)rect(3+k*2,10,1,2,light);
    return;
  }
  rect(0,0,16,16,base);
  if(raw&&school===-1){
    if(n===1){
      rect(0,0,16,16,magic?'#329fae':'#eb831e');edge(1,1,14,14,light);
      rect(2,2,12,12,magic?'#7fffea':'#ffca41');rect(4,4,8,8,'#fffec9');
    }else{
      edge(0,0,16,16,mid);rect(1,1,14,1,hi);
      if(!magic)for(const x of [2,12])for(const y of [2,12])rect(x,y,2,2,deep);
      else for(let i=0;i<23;i++)rect(Math.floor(rnd(i)*15),Math.floor(rnd(i,1)*16),2,1,i%2?mid:hi);
    }
    return;
  }
  if(raw&&n===0){
    if(magic){
      for(let i=0;i<42;i++)rect(Math.floor(rnd(i)*15),Math.floor(rnd(i,1)*16),i%3+1,1,i%3?mid:hi);
      if(rnd(10)<.56){rect(4,3,1,3,accent);rect(3,4,3,1,light);}
    }else{
      edge(0,0,16,16,deep);rect(1,1,14,1,hi);rect(3,4,9,1,mid);
      for(let j=0;j<3;j++)rect(10,9+j*2,4,1,deep);
      rect(2,11,2,2,light);
    }
    return;
  }
  if(raw&&magic){
    for(let i=0;i<17;i++){
      const x=Math.floor(rnd(i)*16),y=Math.floor(rnd(i,7)*16);
      rect(x,y,2,1,i%2?mid:hi);
    }
    if(n===1){for(let j=0;j<3;j++){rect(j*5+1,0,2,16,deep);rect(j*5+3,j*2,1,9,hi);}return;}
    if(n===2||n===4||n===5){
      rect(0,0,16,16,n===2?'#5fbaa6':n===4?'#955bc7':'#d689ce');
      for(let k=0;k<16;k++){
        const x=Math.floor(rnd(k,3)*15),y=Math.floor(rnd(k,5)*16);
        rect(x,y,4,2,k%3?tint(n===2?'#5ba498':'#ac76d8',1.12):accent);
        rect(x+1,y,2,1,k%2?'#fcecff':'#9ef5e0');
      }
      return;
    }
    for(let k=0;k<4;k++){
      const x=4+7*(k%2),y=4+7*(k>>1);
      diamond(x,y,3,deep);diamond(x,y,2,k===n%4?light:accent);rect(x-1,y-1,1,2,'#ffffff');
    }
    return;
  }
  const bright=raw?n===4||n===8:[13,28,35].includes(n);
  edge(0,0,16,16,deep);edge(1,1,14,14,hi);
  if(!magic){
    const c=bright?(n%2?light:accent):mid;
    rect(2,2,12,12,c);
    for(const x of [1,13])for(const y of [1,13])rect(x,y,2,2,dark);
    if(n%3===0){for(let y=4;y<13;y+=3)rect(3,y,10,1,deep);rect(3,3,6,1,light);}
    if(n%3===1){rect(2,5,12,6,dark);rect(2,6,12,3,n===4?light:accent);rect(4,6,3,1,'#ffffff');}
    if(n%3===2){edge(4,4,8,8,dark);rect(5,5,6,6,n===5||n===2?light:accent);}
    if(n===3)rect(3,3,10,10,'#415068');
  }else{
    diamond(8,8,7,bright?light:mid);diamond(8,8,5,bright?accent:deep);
    if(n%2)rect(7,1,2,14,light);
    if(n%3)rect(1,7,14,2,accent);
    diamond(8,8,2,bright?'#ffffff':hi);
    for(let j of [2,12])for(let k of [2,12])rect(j,k,2,2,light);
  }
}
// Hand-set 16 by 16 motifs. Roof courses, plaster braces and the road
// repeat across neighboring cells, and food silhouettes have clear corners.
function villageTile(id,r,e,rnd){
  const {key:k,meal}=village.byId[id],c=materials[id][1],dark='#382838',oak='#73422d',wood='#b87947',
    gold='#ffc959',light='#ffedbf',paper='#ecdaab',blue='#397e99',hi=tint(c,1.22),lo=tint(c,.67);
  function box(x,y,w,h,col,edge=dark){
    r(x,y,w,h,col);e(x,y,w,h,edge);r(x+1,y+1,w-2,1,tint(col,1.19));
  }
  function disk(x,y,a,b,col){
    for(let j=-b;j<=b;j++){
      const d=Math.round(a*Math.sqrt(1-j*j/((b+.32)*(b+.32))));
      r(x-d,y+j,2*d+1,1,col);
    }
  }
  function star(x,y,col){
    r(x-3,y,7,1,col);r(x,y-3,1,7,col);r(x-1,y-1,3,3,col);r(x,y,1,1,light);
  }
  function brick(col,dy=4,w=8){
    r(0,0,16,16,tint(col,.55));
    for(let j=0;j<16;j+=dy)for(let x=j/dy%2?-w/2:0;x<16;x+=w){
      r(x,j,w-1,dy-1,tint(col,.92+rnd(x,j)*.17));
      r(x,j,w-1,1,tint(col,1.16));r(x+2,j+1,1,1,tint(col,.82));
    }
  }
  if(meal){
    if(k==='cheese'){
      disk(8,9,7,5,oak);disk(8,8,6,5,c);disk(8,6,6,3,hi);
      for(const [x,y] of [[4,5],[10,7],[7,10],[12,4]])r(x,y,2,2,lo);
    }else if(k==='porridge'){
      disk(8,9,7,5,dark);disk(8,9,6,4,'#b55c46');disk(8,7,7,3,light);disk(8,7,6,2,c);
      for(let i=0;i<5;i++)r(4+i*2,6+i%2,1,2,'#c59654');
      for(let i=0;i<4;i++)r(11+i,5-i,2,2,wood);
    }else if(k==='saltfish'){
      disk(7,8,6,4,lo);disk(7,7,6,3,hi);r(4,6,1,2,dark);
      for(let y=0;y<4;y++){r(12+y,7-y,1,y*2+2,c);r(7+y,5+y,1,2,paper);}
      r(4,10,6,1,paper);
    }else if(k==='ration'){
      box(2,4,12,10,wood);box(1,3,14,5,oak);r(5,1,6,2,oak);r(7,6,2,4,gold);r(4,10,2,3,paper);r(11,9,2,4,paper);
    }else{
      disk(8,9,7,5,oak);disk(8,8,7,5,c);disk(8,7,6,4,k==='pie'?c:hi);
      for(let i=0;i<3;i++)for(let j=0;j<4;j++){
        r(3+i*4+j,8-j,1,2,k==='pie'?gold:light);
        if(k==='pie')r(3+i*4+j,5+j,1,1,gold);
      }
      if(k==='cheeseBread')r(3,9,10,2,gold);
      if(k==='pasty')for(let i=0;i<5;i++)r(3+2*i,10-i%2,1,2,oak);
    }
    return;
  }
  if(k==='water'||k==='milk'){
    box(5,1,6,6,wood);box(3,4,10,11,c);r(5,5,2,7,light);r(8,12,4,1,lo);r(3,5,10,2,oak);return;
  }
  if(k==='plaster'){
    r(0,0,16,16,c);
    for(let n=0;n<16;n++){r(n,n,2,2,oak);r(15-n,n,2,2,oak);}
    e(0,0,16,16,oak);e(1,1,14,14,wood);return;
  }
  if(['masonry','shingle','slate','path'].includes(k)){brick(c,k==='path'?8:4,k==='masonry'?8:4);return;}
  if(k==='beam'){
    r(0,0,16,16,c);for(let i=0;i<16;i+=3)r(i,0,1,16,i%2?lo:hi);
    for(let i of [1,12]){r(0,i,16,2,dark);for(let x of [2,12])r(x,i,1,1,paper);}return;
  }
  if(k==='arch'){
    brick('#999494');box(2,6,12,9,blue);box(3,4,10,4,blue);r(5,2,6,5,blue);
    r(7,2,2,13,oak);r(2,7,12,1,oak);r(4,5,1,2,light);r(10,9,1,3,light);r(1,14,14,1,paper);return;
  }
  if(k==='banner'||k==='linen'||k==='awning'){
    r(0,0,16,16,c);for(let i=0;i<16;i+=4)r(i,0,k==='awning'?2:1,16,k==='awning'?paper:lo);
    if(k==='banner'){e(1,0,14,15,gold);star(8,7,gold);for(let i=2;i<16;i+=2)r(i,14,1,2,gold);}
    if(k==='linen')for(let i=0;i<16;i+=4)r(0,i,16,1,hi);return;
  }
  if(k==='lamp'){
    r(0,0,16,16,oak);box(1,1,14,14,gold);r(4,3,8,9,light);
    for(let i of [3,11])r(i,0,2,16,dark);r(0,7,16,1,wood);return;
  }
  // Workshop walls and the symbol of the associated craft.
  r(0,0,16,16,oak);
  for(let j=0;j<16;j+=4){r(0,j,16,3,wood);r(0,j,16,1,'#d09857');}
  for(let x of [0,14])r(x,0,2,16,dark);
  if(k==='board'){
    box(0,0,16,3,oak);box(2,4,7,10,paper);box(9,5,5,7,light);
    r(4,7,3,1,wood);r(4,9,3,1,wood);r(6,11,2,2,'#bc4836');r(11,6,1,2,oak);
  }else if(k==='well'||k==='bath'||k==='oven'){
    brick(k==='oven'?c:'#93949a');
    disk(8,8,6,6,dark);
    if(k==='oven'){
      r(2,8,13,6,dark);disk(8,11,4,2,'#e45f29');disk(8,10,2,2,gold);
      r(8,6,1,3,gold);r(0,14,16,2,oak);
    }else{
      disk(8,9,5,4,k==='bath'?'#8ecbc2':'#287992');
      r(5,9,3,1,light);r(9,11,3,1,light);
      if(k==='well'){r(0,2,16,2,oak);r(7,2,1,6,gold);box(5,6,5,4,wood);}
      else for(let i=4;i<14;i+=3)r(i,3+i%2,1,4,light);
    }
  }else if(k==='stall'){
    r(1,5,14,8,dark);for(let i=0;i<16;i+=4){r(i,0,4,5,i%8?paper:c);r(i+1,5,2,1,i%8?paper:c);}
    for(let i=0;i<3;i++)disk(4+i*4,10,2,2,['#ce4736',gold,'#8faa50'][i]);r(0,12,16,2,paper);
  }else if(k==='barn'){
    box(1,1,14,14,oak);r(2,2,12,2,wood);r(7,5,1,9,gold);
    for(let i=0;i<3;i++){r(5,5+i*2,2,2,paper);r(8,6+i*2,2,2,gold);}
  }else if(k==='book'||k==='ledger'||k==='desk'){
    box(2,1,12,14,k==='desk'?paper:c);r(4,2,1,12,gold);
    if(k==='book'){star(9,7,gold);r(7,12,5,1,gold);}
    else{for(let j=4;j<13;j+=3)r(6,j,6,1,k==='desk'?oak:paper);if(k==='desk')for(let x=0;x<8;x++)r(x+7,10-x,2,1,dark);}
  }else if(k==='press'){
    box(2,1,12,3,oak);r(7,2,2,8,dark);box(3,8,10,3,paper);box(4,11,8,4,gold);
  }else if(k==='pail'||k==='vat'||k==='dye'){
    box(2,4,12,11,k==='pail'?wood:c);r(2,11,12,2,dark);
    disk(8,5,5,2,k==='pail'?oak:lo);r(6,4,3,1,light);if(k==='pail')e(4,1,8,6,dark);
  }else if(k==='butter'||k==='dough'){
    box(1,3,14,10,paper);if(k==='butter')box(3,5,10,6,c);else disk(8,8,5,3,c);
  }else if(k==='ink'){
    box(2,7,8,8,dark);for(let i=0;i<9;i++)r(5+i,10-i,i>4?3:1,2,paper);
  }else{
    box(1,1,14,14,k==='inn'?blue:c);
    if(k==='inn'){disk(7,7,5,5,gold);disk(9,5,4,4,blue);r(11,9,1,1,light);}
    if(k==='seal'){disk(7,8,5,5,'#bf383e');star(7,8,gold);}
    if(k==='guild'){box(3,5,10,8,paper);r(4,6,8,5,dark);disk(8,3,2,2,gold);r(2,11,12,2,oak);}
  }
}


function tileArt(id){
  paint.save();
  paint.translate(id%32*16,(id>>5)*16);
  paint.beginPath();paint.rect(0,0,16,16);paint.clip();
  const rect=(x,y,w,h,c)=>{paint.fillStyle=c;paint.fillRect(x,y,w,h);};
  const edge=(x,y,w,h,c)=>{rect(x,y,w,1,c);rect(x,y+h-1,w,1,c);rect(x,y,1,h,c);rect(x+w-1,y,1,h,c);};
  const rnd=(n,m=0)=>hash(n+111,m+241,id);
  // Auxiliary tiles share numbers with non-block items, never their pixels.
  let base=(id<turfSide||id>=REEL)&&materials[id]?materials[id][1]:'#ffffff';
  if(id===turfSide) base=materials[SOIL][1];
  if(village.byId[id]){villageTile(id,rect,edge,rnd);paint.restore();return;}
  if(magItem(id)){magTile(magItem(id),rect,edge);paint.restore();return;}
  if(civilItem(id)){civilTile(civilItem(id),rect,edge,rnd);paint.restore();return;}
  if(packedGoods(id)||gunRound(id)||shellRound(id)){materialArt(id,rect,edge);paint.restore();return;}
  if(isTool(id)||isArrow(id)||wearable(id)&&id!==LEATHER_COAT){paintTool(id,rect);paint.restore();return;}
  if(id>=HERB && id<=BELL) {
    for(let i=0;i<6;i++) {
      const x=1+Math.floor(i*2.5),y=7+Math.floor(rnd(i)*6);
      const c=i%2?'#42863e':'#88c840';
      rect(x,y,1,16-y,c);rect(x-1,y-2,1,3,c);rect(x+1,y+2,1,4,c);
    }
    if(id!==HERB) for(const [x,y] of [[4,7],[10,4],[13,10]]){
      rect(x,y,1,16-y,'#398046'); rect(x+1,y+3,2,1,'#60b538');
      rect(x-2,y-1,5,3,base);rect(x-1,y-2,3,5,base);
      rect(x-1,y+2,3,1,tint(base,.81));rect(x-1,y,2,1,'#ffb21f');
    }
    paint.restore();return;
  }
  rect(0,0,16,16,base);
  for(let n=0;n<80;n++){
    const x=Math.floor(rnd(n)*16), y=Math.floor(rnd(n,1)*16);
    rect(x,y,1+Math.floor(rnd(n,2)*3),rnd(n,3)>.65?2:1,tint(base,.89+.22*rnd(n,4)));
  }
  if(id===turfSide) for(let x=0;x<16;x++){
    const d=Math.floor(3+3*rnd(x));
    rect(x,0,1,d+1,'#695637');rect(x,0,1,d,tint('#8fc841',.9+rnd(x,4)*.19));
  }
  if(isTrunk(id)||id===DARK) for(let i=0;i<16;i++){
    rect(i,Math.floor(rnd(i)*11)-4,1,13,tint(base,.68+rnd(i,5)*.55));
  }
  if(id===logEnd) {
    rect(0,0,16,16,'#814331');rect(1,1,14,14,'#e5ab67');
    for(let j=2;j<8;j+=3) edge(j,j+1,16-2*j,15-2*j,'#be7549');
  }
  if([LEAF,BLOOM,GOLD,MOSS].includes(id)||forms[id]==='canopy') for(let i=0;i<32;i++){
    const x=Math.floor(rnd(i,6)*16),y=Math.floor(rnd(i,7)*16);
    rect(x,y,3,2,tint(base,.72+.49*rnd(i,2)));
    rect(x+1,y-1,2,1,tint(base,1.18));
  }
  if([BRICK,WOOD,TILE,CYAN].includes(id)||isPlank(id)) {
    const width=isPlank(id)?16:8;
    for(let y=0;y<16;y+=4) {
      rect(0,y,16,1,tint(base,1.14));rect(0,y+3,16,1,tint(base,.7));
      for(let x=y%8;x<16;x+=width) rect(x,y,1,4,tint(base,.74));
    }
  }
  if(id===ACRYLIC){
    paint.clearRect(0,0,16,16);edge(0,0,16,16,'#384f61');edge(1,1,14,14,base);
    for(const a of [1,13])for(const b of [1,13])rect(a,b,2,2,'#cbebee');
    for(let i=0;i<4;i++)rect(3+i,6-i,1,1,'#a8e8e9');
    paint.restore();return;
  }
  if(id===BRAKE_MAT){
    rect(0,0,16,16,base);edge(0,0,16,16,'#223246');
    for(let x=1;x<15;x+=3)rect(x,2,1,12,'#25394b');
    for(const y of [1,13])for(let x=2;x<14;x+=4)rect(x,y,3,2,'#ffb84a');
    paint.restore();return;
  }
  if(id===PANE) {
    paint.clearRect(0,0,16,16);edge(0,0,16,16,'#52788c');edge(1,1,14,14,base);
    rect(7,1,1,14,'#b2f6f5');rect(1,8,14,1,'#b2f6f5');
    for(let i=0;i<4;i++){rect(3+i,6-i,1,1,'#ffffff');rect(10+i,14-i,1,1,'#ffffff');}
  }
  if(id===ORE || id===LIGHT) {
    if(id===LIGHT) rect(0,0,16,16,'#ffb637');
    edge(0,0,16,16,id===ORE?'#207784':'#733e39');
    edge(1,1,14,14,id===ORE?'#199d9d':'#c96925');
    edge(2,2,12,12,id===ORE?'#6aeee1':'#ffdf61');
    for(let i=0;i<10;i++){
      const w=[1,1,2,3,5,5,3,2,1,1][i];
      rect(8-w,i+3,w*2,1,id===LIGHT?'#fffac5':'#fff693');
    }
  }
  if(id>=IRON_ORE && id<=AZURE){
    const gem=['#d7e2ea','#f78c4e','#458aff'][id-IRON_ORE];
    for(const [x,y] of [[2,3],[10,2],[7,7],[2,11],[11,11]]){
      rect(x-1,y,5,4,'#494558');rect(x,y-1,3,4,gem);rect(x+3,y,1,2,gem);
      rect(x,y-1,2,1,'#fffcdb');rect(x+1,y+2,2,1,tint(gem,.75));
    }
  }
  if([IRON,COPPER].includes(id)){
    edge(0,0,16,16,tint(base,.52));edge(1,1,14,14,tint(base,1.28));
    for(const x of [2,12])for(const y of [2,12]){
      rect(x,y,2,2,tint(base,.48));rect(x,y,2,1,tint(base,1.38));
    }
    if(id===COPPER)for(const j of [5,7])edge(j,j,16-2*j,16-2*j,'#904631');
  }
  if(id===MARBLE){
    for(let i=0;i<16;i++){
      rect(i,Math.floor(11-i*.61+Math.sin(i)),2,1,'#b1b2be');
      rect(i,Math.floor(16-i*.4),1,1,'#c3c3d0');
    }
  }
  if(id===STAINED){
    paint.clearRect(0,0,16,16);
    edge(0,0,16,16,'#193b53');
    for(let y=1;y<15;y++)for(let x=1;x<15;x++){
      const d=Math.abs(7.5-x)+Math.abs(7.5-y);
      if(d===7||d===4)rect(x,y,1,1,'#253c61');
      else if(d<4 || d>7 || (x+y)%4===0)rect(x,y,1,1,d<4?'#ffd965':d<7?'#8affed':x<8?'#39bccc':'#6873d2');
    }
  }
  if([SAKURA,shelfCap,BOOKS,boxLid,CHEST,clockCap].includes(id)){
    const wood=id===SAKURA?'#e09394':id===clockCap?'#71412e':'#ab633a';
    rect(0,0,16,16,wood);
    for(let y=0;y<16;y+=4){
      rect(0,y,16,1,tint(wood,1.27));rect(0,y+3,16,1,tint(wood,.71));
      rect((y+2)%9,y+1,5,1,tint(wood,.88));
    }
    if(id===BOOKS){
      for(const y of [1,8]){
        rect(0,y,16,6,'#392532');
        for(let i=0;i<7;i++){
          const h=i%3===0?4:5;
          rect(i*2+1,y+6-h,2,h,['#d5442d','#fbaf49','#47978c','#6960a6','#96cc86'][(i+y)%5]);
          rect(i*2+1,y+3,1,1,'#fff5c3');
        }
      }
    }
    if(id===CHEST||id===boxLid){
      for(const x of [1,13])rect(x,0,2,16,'#5e3730');
      edge(0,0,16,16,'#402b2e');
      if(id===CHEST){
        rect(0,5,16,2,'#352332');rect(5,4,6,6,'#684321');rect(6,4,4,5,'#ffcc45');
        rect(6,4,4,1,'#fff3a0');rect(7,6,2,2,'#724731');
      }
    }
  }
  if(id===CLOCK){
    edge(0,0,16,16,'#723d27');edge(1,1,14,14,'#ffc550');
    rect(4,2,8,12,'#fff1c5');rect(2,4,12,8,'#fff1c5');
    for(const [x,y] of [[7,2],[7,12],[2,7],[12,7]])rect(x,y,2,2,'#bc803c');
    rect(7,4,2,5,'#353451');rect(8,7,4,2,'#353451');rect(7,7,2,2,'#ef6632');
  }
  if(id===SPRING||id===DASH||id===padSide){
    rect(0,0,16,16,'#253849');edge(1,1,14,14,'#72919d');
    const c=id===SPRING?'#5dffd7':'#ffc936';
    if(id===padSide){
      for(let i=3;i<15;i+=4)rect(2,i,12,2,'#8ca3ab');
    }else{
      for(let i=0;i<10;i++)for(const y of [3,8])rect(i+3,y+Math.floor(Math.abs(i-4.5)*.72),1,3,c);
      for(const x of [1,13])for(const y of [1,13])rect(x,y,2,2,c);
    }
  }
  if(id===GATE){
    edge(0,0,16,16,'#332858');edge(1,1,14,14,'#a888f4');
    rect(4,8,8,5,'#e2c7ff');rect(7,9,2,4,'#503667');
    for(let i=0;i<12;i++)rect(2+i,3+Math.floor(Math.abs(i-5.5)*.8),1,2,'#ffdf81');
  }
  if(id===BLUE_LAMP||id===LANTERN||id===grate){
    const cool=id===BLUE_LAMP;
    const edgeColor=cool?'#1a4866':'#883f21';
    rect(0,0,16,16,edgeColor);rect(2,2,12,12,cool?'#38d2ff':'#ffbc38');
    rect(4,3,8,10,cool?'#beffff':'#fff9ab');rect(6,4,4,8,'#ffffff');
    for(const x of [1,12])for(const y of [1,12])rect(x,y,3,3,cool?'#479fd6':'#c47e2f');
    if(id===LANTERN)for(const x of [4,11])rect(x,0,1,16,edgeColor);
    if(id===grate)edge(5,5,6,6,edgeColor);
  }
  if([ROAD,FIREPLACE,flue].includes(id)){
    const stone=id===ROAD?'#9b98a0':'#8e5142';
    rect(0,0,16,16,tint(stone,.59));
    for(let j=0;j<4;j++)for(let i=-1;i<3;i++){
      const x=i*8+j%2*4;
      rect(x,j*4,7,3,tint(stone,.8+rnd(j,i)*.37));rect(x,j*4,7,1,tint(stone,1.12));
    }
    if(id===FIREPLACE){
      rect(2,4,12,10,'#261f2a');rect(4,3,8,2,'#261f2a');
      for(let x=3;x<=12;x++){
        const h=[3,6,5,8,6,4,7,8,5,2][x-3];
        rect(x,14-h,1,h,'#ed4d1c');rect(x,16-h,1,h-2,'#ffad1a');
        rect(x,14-Math.floor(h*.32),1,Math.floor(h*.32),'#fff692');
      }
    }
  }
  if(id===PARQUET){
    for(let y=0;y<16;y++)for(let x=0;x<16;x++){
      const v=(x<8)===(y<8),u=(v?x:y)%4,k=(v?y:x)%8;
      rect(x,y,1,1,k===7?'#6c3827':tint(['#f6be6c','#cd7e3a','#b76332','#783b25'][u],.88+rnd(x,y)*.2));
    }
  }
  if(id===CLAY){
    rect(0,0,16,16,'#ffd6ab');
    for(let j=0;j<4;j++)for(let i=-1;i<=1;i++){
      const x=i*8+j%2*4,y=j*4;
      rect(x,y,7,3,tint(base,.83+rnd(i,j)*.38));rect(x,y,6,1,'#ed8a57');
      rect(x+2,y+2,5,1,'#913329');
    }
  }
  if(id===CELADON){
    for(const x of [0,8])for(const y of [0,8]){
      rect(x,y,8,8,'#e8fbdd');rect(x,y,7,7,'#277281');
      rect(x,y,6,6,'#7addc3');rect(x+1,y+1,5,5,tint(base,.91+rnd(x,y)*.25));
      rect(x+1,y+1,3,1,'#c6fae9');
    }
  }
  if(id===LATTICE){
    paint.clearRect(0,0,16,16);
    for(const i of [0,7,14]){
      rect(i,0,2,16,'#633832');rect(i,0,1,16,'#d48742');
      rect(0,i,16,2,'#633832');rect(0,i,16,1,'#e7944c');
    }
    for(const x of [2,9])for(const y of [2,9]){
      rect(x,y,2,1,'#b2f4f2');rect(x,y+1,1,1,'#e7ffff');
    }
  }
  if(id===STARRY||id===BLOSSOM_LAMP){
    const pink=id===BLOSSOM_LAMP;
    edge(0,0,16,16,pink?'#a93b58':'#20244c');
    edge(1,1,14,14,pink?'#ffb179':'#5764b3');
    if(pink){
      rect(2,2,12,12,'#ffe2b2');
      for(const [x,y] of [[6,3],[3,6],[9,6],[6,9]]){
        rect(x,y,4,4,'#fe80a0');rect(x+1,y+1,2,2,'#ffc9d7');
      }
      rect(6,6,4,4,'#ffab37');rect(7,7,2,2,'#ffffff');
    }else{
      [2,2,4,6,10,10,6,4,2,2].forEach((w,i)=>rect(8-w/2,3+i,w,1,i<5?'#ffdf72':'#dc9137'));
      rect(7,7,2,2,'#ffffcd');
      for(const x of [3,12])for(const y of [3,12])rect(x,y,1,1,'#c7ffff');
    }
  }
  if(id===REEL){
    for(const y of [0,12]){
      rect(0,y,16,4,'#66343a');rect(1,y+1,14,2,'#e4a358');rect(2,y+1,9,1,'#ffdb91');
    }
    for(let y=4;y<12;y+=2){
      rect(0,y,16,1,'#873a30');rect(3,y,5,1,'#ff9956');rect(4,y+1,3,1,'#ffcf81');
    }
  }
  if(id===GEARS||id===COIL){
    edge(0,0,16,16,'#273d57');edge(1,1,14,14,'#9baebe');rect(2,2,12,12,'#314356');
    if(id===GEARS){
      for(let y=1;y<15;y++)for(let x=1;x<15;x++){
        const dx=x-7.5,dy=y-7.5,d=Math.hypot(dx,dy);
        if(d>2&&d<(Math.cos(8*Math.atan2(dy,dx))>0?6.7:4.9))
          rect(x,y,1,1,d<3.5?'#f08a4b':dx+dy<0?'#ffe195':'#ce632f');
      }
    }else for(let y=3;y<=12;y+=3){
      rect(4,y,8,1,'#95afc0');rect(5,y-1,7,1,'#eda44f');
      rect(4,y,4,1,'#fff7d1');rect(10,y+1,2,1,'#617c98');
    }
    for(const x of [1,14])for(const y of [1,14])rect(x,y,1,1,'#effffa');
  }
  if(id===LENS){
    paint.clearRect(0,0,16,16);
    edge(0,0,16,16,'#386588');
    for(let y=1;y<15;y++)for(let x=1;x<15;x++){
      const d=Math.hypot(x-7.5,y-7.5);
      if(d>5.5||x+y===10||x+y===13&&x<9)
        rect(x,y,1,1,d>7?'#4883a5':d>5.5?'#7cdbed':'#ecfdff');
    }
  }
  if(id===GOLD_PAPER){
    for(const [x,y] of [[2,2],[10,9],[1,11],[11,1]]){
      for(let i=0;i<4;i++)rect(x+3-i,y+i,2,1,'#ce8e36');
      rect(x+1,y+1,3,2,'#ffeda4');
    }
  }
  if(id===GLOWSTONE||id===STAR_LAMP){
    const gem=id===GLOWSTONE;
    edge(0,0,16,16,gem?'#1e8278':'#27365f');edge(1,1,14,14,gem?'#6bedc9':'#9e95ec');
    for(const x of [3,12])for(const y of [3,12])rect(x,y,1,1,'#d4fff2');
    const widths=gem?[2,4,6,8,10,10,8,6,4,2]:[2,2,2,4,8,12,12,8,4,2,2,2];
    widths.forEach((w,i)=>rect(8-w/2,8-widths.length/2+i,w,1,gem?'#aeffd2':'#b9dfff'));
    rect(6,6,4,4,'#ffffee');
  }
  if(id===MOSS_ROAD){
    for(let y=0;y<16;y+=8)for(let x=0;x<16;x+=8){
      rect(x+1,y,6,7,'#47534d');rect(x,y+1,7,5,'#899087');
      rect(x+1,y,5,5,'#a4a59a');rect(x+1,y,4,1,'#c4c1ad');
      rect(x+4,y+5,3,2,'#93b33d');rect(x+6,y+4,2,2,'#559343');
    }
  }
  if(id===FLOWER_BOX||id===flowerTop){
    const top=id===flowerTop;
    rect(0,0,16,top?16:9,'#416740');
    if(!top){
      for(let x=0;x<16;x+=4)rect(x,9,1,7,'#874033');
      for(const y of [8,14]){rect(0,y,16,2,'#6a322b');rect(0,y,16,1,'#eca261');}
    }
    for(const [x,y] of [[2,5],[6,2],[11,5],[15,1],...(top?[[2,11],[7,8],[12,13],[6,14]]:[])]){
      rect(x-2,y-1,5,3,'#fe86a8');rect(x-1,y-2,3,5,'#ffd5d7');rect(x,y,1,1,'#ffac30');
      rect(x+2,y+1,2,1,'#b5d94e');
    }
  }
  if(id===PAPER_LAMP){
    rect(2,2,12,12,'#ffdf78');rect(4,4,8,8,'#fff6bf');
    for(const y of [4,8,12])rect(1,y,14,1,'#ffb249');
    edge(1,1,14,14,'#a95226');edge(0,0,16,16,'#633234');
  }
  if(forms[id])materialArt(id,rect,edge);
  if(id===flat)rect(0,0,16,16,'#ffffff');
  paint.restore();
}
for(let i=0;i<=flue;i++)tileArt(i);
for(let i=REEL;i<materials.length;i++)tileArt(i);
const cuts=new Map();
nature.species.forEach((t,i)=>{
  const tile=flowerTop-1-i;
  if(tile<materials.length)throw Error('木口タイルが不足しています');
  cuts.set(t.log,tile);
  const x=tile%32*16,y=(tile>>5)*16,c=materials[t.board][1];
  for(let n=0;n<8;n++){
    paint.fillStyle=n?tint(c,n%3===0?.78:1):materials[t.log][1];
    paint.fillRect(x+n,y+n,16-n*2,16-n*2);
  }
});
tileArt(flowerTop);
function tileFor(t,face) {
  const cap=face===2||face===3;
  if(cap&&cuts.has(t))return cuts.get(t);
  if(face===2&&t===FLOWER_BOX)return flowerTop;
  if(cap&&t===CHEST)return boxLid;
  if(cap&&t===BOOKS)return shelfCap;
  if(cap&&t===CLOCK)return clockCap;
  if(cap&&t===FIREPLACE)return flue;
  if(cap&&t===LANTERN)return grate;
  if(!cap&&(t===DASH||t===SPRING))return padSide;
  if(t===GRASS) return face===2?GRASS:face===3?SOIL:turfSide;
  return t===LOG && (face===2||face===3) ? logEnd : t;
}
function partIcon(g,id){
  const rows=Array.from({length:16},()=>Array(16).fill(''));
  const ink='#192c40',wood='#cc732c',honey='#ffd076',iron='#7393a9',shine='#d0fbff';
  function fill(x,y,w,h,c){
    g.fillStyle=c;g.fillRect(x*4,y*4,w*4,h*4);
    for(let j=y;j<y+h;j++)rows[j].fill(c,x,x+w);
  }
  const bar=(x,y,w,h,c,rim)=>{
    fill(x,y,w,h,ink);fill(x+1,y+1,w-2,h-2,c);fill(x+1,y+1,w-2,1,rim);
  };
  if(id>=CANVAS_FACE){
    const c=materials[id][1],hi=tint(c,1.48);
    if(screwParts[id]){
      bar(6,2,4,13,c,hi);for(let y=6;y<14;y+=2)fill(5,y,6,1,c);
      if(id!==THREADED_BAR){bar(3,1,10,5,c,hi);fill(6,2,4,1,ink);}
      if(id===WOOD_SCREW)fill(7,1,1,4,ink);
    }else if(id===CANVAS_FACE||id===MIRROR_FACE){
      bar(1,1,14,14,c,hi);
      if(id===MIRROR_FACE)for(let i=3;i<10;i++)fill(i,13-i,2,2,hi);
      else for(let i=3;i<14;i+=3)fill(i,12,2,1,hi);
    }else if(id===WEB_FACE||id===BONE_FACE){
      for(let i=1;i<16;i+=4){fill(i,1,2,14,c);if(id===WEB_FACE)fill(1,i,14,2,c);}
      if(id===BONE_FACE)for(const i of [5,10])fill(0,i,16,2,wood);
    }else if(id<=CU_EDGE){
      for(let i=1;i<13;i++){fill(i,13-i,3,3,ink);fill(i+1,14-i,2,2,c);}
    }else{bar(3,3,10,10,c,hi);fill(6,6,4,4,ink);}
  }else if(id===FENCE||id===BARS||id===SLIDER){
    const metal=id!==FENCE,c=metal?iron:wood,hi=metal?shine:honey;
    for(const y of [4,10])bar(0,y,16,4,c,hi);
    for(const x of [1,5,9,13]){
      fill(x-1,2,4,13,ink);fill(x,1,2,13,c);fill(x,2,1,11,hi);
      for(const y of [5,11])fill(x,y,1,1,ink);
    }
    if(id===SLIDER){
      for(const x of [0,12])bar(x,0,4,16,'#18897c','#6cfbd3');
      bar(5,5,6,6,'#ea8e27',honey);fill(7,7,2,2,ink);
    }
  }else if(id===BOARD){
    for(const y of [0,4,8,12]){
      bar(0,y,16,4,wood,'#ffb255');fill(3,y+2,5,1,'#913c2a');
      fill(13,y+2,1,1,ink);
    }
  }else if(id===WINDOW||id===OAK_WINDOW||id===STEEL_WINDOW){
    const color=id===WINDOW?'#49d3bf':id===OAK_WINDOW?wood:iron;
    fill(1,1,14,14,'#35628b');
    for(const i of [0,7,14]){fill(i,0,2,16,color);fill(0,i,16,2,color);}
    for(const x of [2,9])for(const y of [2,9]){
      fill(x,y,5,1,shine);fill(x,y+1,1,3,'#6bf7f9');fill(x+2,y+2,2,1,'#95e2ff');
    }
    if(id!==WINDOW)for(const x of [0,13])for(const y of [0,13]){
      fill(x,y,3,3,ink);fill(x+1,y+1,1,1,id===OAK_WINDOW?honey:shine);
    }
  }else if(id===SWITCH){
    bar(2,0,12,16,'#577290',shine);bar(4,2,8,12,'#f4deb4','#ffffff');
    fill(5,7,6,6,'#b93818');fill(5,7,6,4,'#ff7639');fill(6,7,4,1,honey);
  }else{
    const metal=id===STEEL_PIN||id===STEEL_RAIL,c=metal?iron:wood,hi=metal?shine:honey;
    if(id===STEEL_RAIL||id===OAK_RAIL){
      for(let i=2;i<=13;i++){fill(i-1,13-i,4,3,ink);fill(i-1,14-i,3,1,hi);fill(i,15-i,2,1,c);}
      for(const i of [0,10])bar(i,10-i,6,6,c,hi);
    }else{
      bar(3,3,10,10,c,hi);bar(5,5,6,6,metal?'#7ce5fd':'#f2ac33',hi);
      fill(7,7,2,2,ink);
    }
  }
  toolPixels.set(id,rows);
}
const icons=[];
function cubeIcon(id) {
  if(icons[id]) return icons[id];
  if(id<0&&skillBook.has(id))return icons[id]=skillIcon(skillBook.get(id));
  const c=document.createElement('canvas');c.width=c.height=64;
  const g=c.getContext('2d');g.imageSmoothingEnabled=false;
  if(isPart(id)){partIcon(g,id);return icons[id]=c.toDataURL();}
  if(id===LEATHER_COAT){
    const c2=document.createElement('canvas');c2.width=c2.height=16;
    const p=c2.getContext('2d');
    paintTool(id,(x,y,w,h,color)=>{p.fillStyle=color;p.fillRect(x,y,w,h);});
    g.drawImage(c2,0,0,64,64);return icons[id]=c.toDataURL();
  }
  if(packedGoods(id)||shellRound(id)||gunRound(id)||isTool(id)||isArrow(id)||wearable(id)||isDish(id)||isCookware(id)||mobileModel(id)||id===SCRAP){
    g.drawImage(atlas,id%32*16,(id>>5)*16,16,16,0,0,64,64);
    return icons[id]=c.toDataURL();
  }
  function side(face,shade,...matrix){
    g.setTransform(...matrix);
    const tile=tileFor(id,face);
    g.drawImage(atlas,tile%32*16,(tile>>5)*16,16,16,0,0,16,16);
    if(shade){g.fillStyle='rgba(19,25,57,'+shade+')';g.fillRect(0,0,16,16);}
  }
  side(0,.1,1.75,.88,0,1.92,4,17);
  side(1,.29,1.75,-.88,0,1.92,32,31);
  side(2,0,1.75,.88,-1.75,.88,32,3);
  return icons[id]=c.toDataURL();
}
