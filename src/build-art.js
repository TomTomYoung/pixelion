'use strict';
// Orthographic cutaway of the actual site. Positions are integer world cells
// until the last projection, so changing the camera never changes a blueprint.
function drawBuildPreview(canvas,p,view,cut){
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h)return;
  const dpi=Math.min(2,devicePixelRatio||1),g=canvas.getContext('2d');
  canvas.width=Math.round(w*dpi);canvas.height=Math.round(h*dpi);
  g.scale(dpi,dpi);g.imageSmoothingEnabled=false;
  const [ox,oy,oz]=p.origin,[dx,dz]=buildDirections[view];
  function local([x,y,z]){
    x-=ox;z-=oz;
    return [-dz*x+dx*z,y-oy,-dx*x-dz*z];
  }
  const voxels=new Map(),fittings=[],bad=[],foot=[];
  function add(pos,id,ground=false){
    const a=local(pos),clash=p.conflicts.has(pos.join());
    voxels.set(a.join(),{a,id,ground,clash});
  }
  for(const c of p.cells){
    foot.push(local(c.pos));
    if(isFurniture(c.id))fittings.push({a:local(c.pos),furniture:c,clash:p.conflicts.has(c.pos.join())});
    else if(!cut||c.layer==='body')add(c.pos,c.id,!!c.same);
  }
  for(const f of p.panels){
    const a=local(f.pos),[axis,...base]=gridParts(f.key);
    const normal=local(shiftCell(f.pos,axis,base[axis]>f.pos[axis]?1:-1)).map((v,i)=>v-a[i]);
    fittings.push({a,normal,id:f.id,hinge:f.kit.hinge,clash:p.conflicts.has(f.pos.join())});
    foot.push(a);
  }
  for(const pos of p.conflicts.values())bad.push(local(pos));
  const lo=i=>Math.min(...foot.map(a=>a[i])),hi=i=>Math.max(...foot.map(a=>a[i]));
  const left=lo(0)-1,right=hi(0)+1,back=lo(2)-1,front=hi(2)+1;
  const bottom=Math.min(-3,lo(1)-1);
  // Take a shallow slice. A shaft above the viewer or a mountain far below
  // must not hide a structure being planned underground or in space.
  for(let u=left;u<=right;u++)for(let z=back;z<=front;z++){
    let depth=0;
    for(let y=p.plan.kind==='lift'?-1:0;y>=bottom;y--){
      const pos=buildOffset(p.origin,view,u,-z,y),id=get(...pos);
      if(!solid(id)&&id!==WATER)continue;
      if(!voxels.has([u,y,z].join()))add(pos,id,true);
      if(++depth===2)break;
    }
  }
  const objects=[...voxels.values(),...fittings];
  const minY=Math.min(...objects.map(o=>o.a[1]));
  const maxY=Math.max(...objects.map(o=>o.a[1]))+1;
  const sx=.875,sy=.425,l=(left-front-1)*sx,r=(right-back+1)*sx;
  const t=Math.min(...objects.map(({a:[x,y,z]})=>(x+z)*sy-y-1),(back+left+1)*sy-maxY+1);
  const b=Math.max(...objects.map(({a:[x,y,z]})=>(x+z+2)*sy-y),(front+right+2)*sy-minY);
  const scale=Math.max(1,Math.min((w-14)/(r-l),(h-12)/(b-t),p.plan.kind==='furniture'?125:77));
  const project=(x,y,z)=>[w/2+((x-z)*sx-(l+r)/2)*scale,h/2+((x+z)*sy-y-(b+t)/2)*scale];
  function path(points){
    g.beginPath();for(const v of points)g.lineTo(...project(...v));g.closePath();
  }
  function quad(points,fill,line){
    path(points);
    if(fill){g.fillStyle=fill;g.fill();}
    if(line){g.strokeStyle=line;g.lineWidth=1;g.stroke();}
  }
  const top=(x,y,z)=>[[x,y,z],[x+1,y,z],[x+1,y,z+1],[x,y,z+1]];
  for(let x=left;x<=right;x++)for(let z=back;z<=front;z++)
    quad(top(x,minY,z),'#142d41aa','#8bdac344');
  function tile(id,f,points,shade,clash){
    const [a,b,,d]=points.map(v=>project(...v));
    const n=tileFor(id,f);
    g.save();
    g.transform(b[0]-a[0],b[1]-a[1],d[0]-a[0],d[1]-a[1],a[0],a[1]);
    if(id===PANE||id===STAINED){g.fillStyle='#7ddbe6';g.fillRect(0,0,1,1);}
    g.drawImage(atlas,n%32*16,Math.floor(n/32)*16,16,16,-.004,-.004,1.008,1.008);
    g.restore();
    quad(points,clash?'#f9354ec9':shade,clash?'#ffb5a4':'#11203338');
  }
  function fitting({a:[x,y,z],normal:[nx,ny,nz],id,clash,hinge}){
    if(ny){
      const plate=(a,b,c,d,color)=>quad([[x+a,y,z+b],[x+c,y,z+b],[x+c,y,z+d],[x+a,y,z+d]],clash?'#ff5c5d':color,'#372c24');
      for(let i=0;i<4;i++)plate(i/4,0,(i+1)/4,1,i%2?'#b96837':'#e79a56');
      for(const v of [.08,.82])plate(0,v,1,v+.10,'#734330');
      return;
    }
    const left=x+(nx>0?1:0),back=z+(nz>0?1:0);
    const pt=(u,v)=>[left+u*Math.abs(nz),y+v,back+u*Math.abs(nx)];
    const rect=(a,b,c,d,col)=>quad([pt(a,b),pt(c,b),pt(c,d),pt(a,d)],clash?'#ff5c5d':col,'#0c2632a0');
    const metal=id===STEEL_WINDOW||id===BARS,edge=metal?'#bdcfdc':'#d19956';
    if(hinge){
      for(let i=0;i<5;i++)rect(i/5,0,(i+1)/5,1,hinge.style==='door'?'#c8793b':'#318c90');
      for(const y of [.05,.84])rect(0,y,1,y+.11,hinge.style==='door'?'#673e2c':'#223b4f');
      if(hinge.style==='door'&&!hinge.i)rect(.71,.61,.85,.77,'#ffd567');
    }else if(id===FENCE||id===BARS){
      for(const y of [.2,.68])rect(0,y,1,y+.17,edge);
      for(const x of (metal?[0,.3,.6,.9]:[0,.85]))rect(x,0,x+.15,1,edge);
    }else{
      rect(0,0,1,1,id===BOARD?'#b97540':'#94edffbd');
      for(const a of [0,.46,.92]){rect(a,0,a+.08,1,edge);rect(0,a,1,a+.08,edge);}
    }
  }
  function furnishing({a:[u,v,k],furniture:c,clash}){
    const ends=[c!==p.cells[0],c===p.cells[0]],turn=(p.plan.turn-view+4)%4;
    const boxes=furnitureBoxes(c.id,ends).map(([x,y,z,w,h,d,col])=>{
      const center=buildOffset([u+.5,v,k+.5],turn,x,-z,y);
      return {center,size:turn%2?[d,h,w]:[w,h,d],col,order:center[0]+center[1]+center[2]};
    });
    for(const {center:[x,y,z],size:[w,h,d],col} of boxes.sort((a,b)=>a.order-b.order)){
      const x0=x-w/2,x1=x+w/2,y0=y-h/2,y1=y+h/2,z0=z-d/2,z1=z+d/2;
      const c=clash?'#ff5454':col;
      quad([[x0,y0,z1],[x0,y1,z1],[x1,y1,z1],[x1,y0,z1]],tint(c,.9),'#11203344');
      quad([[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[x1,y0,z1]],tint(c,.66),'#11203344');
      quad([[x0,y1,z0],[x0,y1,z1],[x1,y1,z1],[x1,y1,z0]],tint(c,1.12),'#11203344');
    }
  }
  const order=({a:[x,y,z],normal:n})=>x+z+y+(n?(n[0]+n[2])*.5:0);
  objects.sort((a,b)=>order(a)-order(b));
  for(const o of objects){
    if(o.furniture){furnishing(o);continue;}
    if(o.normal){fitting(o);continue;}
    const {a:[x,y,z],id,ground,clash}=o;
    const blocked=(a,b,c)=>voxels.has([a,b,c].join());
    if(!blocked(x+1,y,z))tile(id,0,[[x+1,y+1,z+1],[x+1,y+1,z],[x+1,y,z],[x+1,y,z+1]],ground?'#071c32a0':'#0a1e4060',clash);
    if(!blocked(x,y,z+1))tile(id,4,[[x,y+1,z+1],[x+1,y+1,z+1],[x+1,y,z+1],[x,y,z+1]],ground?'#10213578':'#331b211e',clash);
    if(!blocked(x,y+1,z))tile(id,2,top(x,y+1,z),ground?'#102d4750':null,clash);
  }
  // Keep hidden internal conflicts visible, even under a roof.
  for(const [x,y,z] of bad)quad(top(x,y+1,z),'#ff455ca0','#ffd2cd');
}
