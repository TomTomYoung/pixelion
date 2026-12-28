// Original 16 × 16 tile atlas. The same tiles also form the isometric inventory icons.
'use strict';
const turfSide=42,logEnd=43,flat=44,shelfCap=45,boxLid=46,clockCap=47,
  padSide=48,grate=49,flue=50;
const lampTint=id=>id===BLUE_LAMP?[.16,.7,1.3]:id===FIREPLACE?[1.26,.33,.09]:[1,.59,.19];
const atlas=document.createElement('canvas');
atlas.width=128; atlas.height=128;
const paint=atlas.getContext('2d');
function rgb(c) {return [1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255);}
function tint(c,f) {return 'rgb('+rgb(c).map(x=>Math.round(clamp(x*f*255,0,255))).join(',')+')';}
function tileArt(id){
  paint.save();
  paint.translate(id%8*16,(id>>3)*16);
  paint.beginPath();paint.rect(0,0,16,16);paint.clip();
  const rect=(x,y,w,h,c)=>{paint.fillStyle=c;paint.fillRect(x,y,w,h);};
  const edge=(x,y,w,h,c)=>{rect(x,y,w,1,c);rect(x,y+h-1,w,1,c);rect(x,y,1,h,c);rect(x+w-1,y,1,h,c);};
  const rnd=(n,m=0)=>hash(n+111,m+241,id);
  let base=materials[id]?.[1] || '#ffffff';
  if(id===turfSide) base=materials[SOIL][1];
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
  if(id===LOG||id===DARK) for(let i=0;i<16;i++){
    rect(i,Math.floor(rnd(i)*11)-4,1,13,tint(base,.68+rnd(i,5)*.55));
  }
  if(id===logEnd) {
    rect(0,0,16,16,'#814331');rect(1,1,14,14,'#e5ab67');
    for(let j=2;j<8;j+=3) edge(j,j+1,16-2*j,15-2*j,'#be7549');
  }
  if([LEAF,BLOOM,GOLD,MOSS].includes(id)) for(let i=0;i<32;i++){
    const x=Math.floor(rnd(i,6)*16),y=Math.floor(rnd(i,7)*16);
    rect(x,y,3,2,tint(base,.72+.49*rnd(i,2)));
    rect(x+1,y-1,2,1,tint(base,1.18));
  }
  if([BRICK,WOOD,TILE,CYAN].includes(id)) {
    const width=id===WOOD?16:8;
    for(let y=0;y<16;y+=4) {
      rect(0,y,16,1,tint(base,1.14));rect(0,y+3,16,1,tint(base,.7));
      for(let x=y%8;x<16;x+=width) rect(x,y,1,4,tint(base,.74));
    }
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
  if(id===flat)rect(0,0,16,16,'#ffffff');
  paint.restore();
}
for(let i=0;i<=flue;i++)tileArt(i);
function tileFor(t,face) {
  const cap=face===2||face===3;
  if(cap&&t===CHEST)return boxLid;
  if(cap&&t===BOOKS)return shelfCap;
  if(cap&&t===CLOCK)return clockCap;
  if(cap&&t===FIREPLACE)return flue;
  if(cap&&t===LANTERN)return grate;
  if(!cap&&(t===DASH||t===SPRING))return padSide;
  if(t===GRASS) return face===2?GRASS:face===3?SOIL:turfSide;
  return t===LOG && (face===2||face===3) ? logEnd : t;
}
const icons=[];
function cubeIcon(id) {
  if(icons[id]) return icons[id];
  const c=document.createElement('canvas');c.width=c.height=64;
  const g=c.getContext('2d');g.imageSmoothingEnabled=false;
  function side(face,shade,...matrix){
    g.setTransform(...matrix);
    const tile=tileFor(id,face);
    g.drawImage(atlas,tile%8*16,(tile>>3)*16,16,16,0,0,16,16);
    if(shade){g.fillStyle='rgba(19,25,57,'+shade+')';g.fillRect(0,0,16,16);}
  }
  side(0,.1,1.75,.88,0,1.92,4,17);
  side(1,.29,1.75,-.88,0,1.92,32,31);
  side(2,0,1.75,.88,-1.75,.88,32,3);
  return icons[id]=c.toDataURL();
}
