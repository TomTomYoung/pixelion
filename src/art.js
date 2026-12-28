// Original 16 × 16 tile atlas. The same tiles also form the isometric inventory icons.
'use strict';
const turfSide=24, logEnd=25, flat=26;
const atlas=document.createElement('canvas');
atlas.width=128; atlas.height=64;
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
  if(id===flat)rect(0,0,16,16,'#ffffff');
  paint.restore();
}
for(let i=0;i<=flat;i++)tileArt(i);
function tileFor(t,face) {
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
