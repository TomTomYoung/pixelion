'use strict';
// A leaf is a rectangle of square grid faces. Each tile stores integer offsets
// from a common hinge so ordinary translation (ships, jacks) needs no new IDs.
const leafNames={door:'開き戸',lift:'跳ね橋',sluice:'水門',custom:'蝶番付きの面'};
function validHinge(h){
  return h&&Object.hasOwn(leafNames,h.style)&&typeof h.open==='boolean'&&
    [h.a,h.b].every(x=>axes.includes(x))&&h.a!==h.b&&[h.s,h.t].every(x=>x===1||x===-1)&&
    [h.w,h.l,h.i,h.j].every(Number.isInteger)&&h.w>0&&h.w<=8&&h.l>0&&h.l<=8&&
    h.i>=0&&h.i<h.w&&h.j>=0&&h.j<h.l;
}
function leafAxes(h){
  const {a,b,s,t}=h;
  return {axle:3-a-b,span:h.open?a:b,normal:h.open?b:a,dir:h.open?t:s,swing:h.open?s:t};
}
function leafOffset(h){
  const {axle,span,dir}=leafAxes(h),q=[0,0,0];
  q[axle]=h.i;q[span]=dir*h.j+(dir<0?-1:0);
  return q;
}
function leafRoot(k,h){
  const [, ...p]=gridParts(k),offset=leafOffset(h);
  return p.map((v,i)=>v-offset[i]);
}
function leafKey(root,h){
  return gridKey(leafAxes(h).normal,leafOffset(h).map((v,i)=>v+root[i]));
}
function spindle(root,h){
  const {axle}=leafAxes(h);
  return gridKey(axle,shiftCell(root,axle,h.i));
}
function leafMembers(key,grid=details){
  const h=grid.panels.get(key)?.hinge;
  if(!validHinge(h)||gridParts(key)[0]!==leafAxes(h).normal)return [];
  const base=leafRoot(key,h),result=[];
  for(let i=0;i<h.w;i++)for(let j=0;j<h.l;j++){
    const target={...h,i,j},k=leafKey(base,target),face=grid.panels.get(k);
    if(!face?.hinge||!Object.keys(target).every(field=>face.hinge[field]===target[field]))return [];
    result.push({key:k,face,h:face.hinge,base});
  }
  return result;
}
function unpinLeaf(key,grid=details){
  const members=leafMembers(key,grid);
  for(const m of members)delete m.face.hinge;
  if(!members.length&&grid.panels.get(key)?.hinge)delete grid.panels.get(key).hinge;
  grid.rev++;
}
// Editor retrofit. The existing edge and its other parents remain in place.
function pinPanel(key,edge,sign){
  const face=details.panels.get(key);
  if(!face||face.hinge||face.kind==='slider'||face.parent!==loose)return '独立した面を選んでください';
  const k=squareSlots(key).edges[edge],rail=details.edges.get(k);
  if(!rail||!['iron','wood'].includes(rail.type))return 'この辺には木か鉄の線が必要です';
  const [a,...p]=gridParts(key),[axle,...q]=gridParts(k),b=3-a-axle;
  details.claim(details.edges,k,rail.type,panelParent(key));
  face.hinge={style:'custom',a,b,s:p[b]===q[b]?1:-1,t:sign,w:1,l:1,i:0,j:0,open:false};
  details.rev++;return '';
}
function hingedPanels(style,pos,turn,width,length,flip,metal){
  const [x,z]=buildDirections[turn],forward=x?0:2,right=2-forward;
  const f=x+z,r=x||-z,door=style==='door',deck=style==='lift';
  const h={style,open:false,a:deck?1:forward,b:door?right:deck?forward:1,
    s:door?(flip?-r:r):deck?f:1,t:deck?1:f,w:door?length:width,l:door?1:length};
  const base=pos.slice();
  if(f<0)base[forward]++;
  if(door&&h.s<0)base[right]++;
  const panels=[];
  for(let i=0;i<h.w;i++)for(let j=0;j<h.l;j++){
    const hinge={...h,i,j},key=leafKey(base,hinge),kit=panelKit('board');
    if(!j)kit.edges[squareSlots(key).edges.indexOf(spindle(base,hinge))]=metal?'iron':'wood';
    kit.hinge=hinge;
    const [, ...cell]=gridParts(key);
    if(!deck&&f<0)cell[forward]--;
    panels.push({key,pos:cell,kit,id:BOARD});
  }
  return panels;
}
function hingeCommand(h){
  return h.style==='lift'?(h.open?'下ろす':'上げる'):h.open?'閉める':'開ける';
}
// Coordinates along the radial and normal axes exchange on a quarter turn.
// Used by the mesh during motion and by all slot and button transfers.
function leafTurn(point,base,h,angle){
  const {span,normal,dir,swing}=leafAxes(h);
  const u=point[span]-base[span],v=point[normal]-base[normal];
  const c=angle===undefined?0:Math.cos(angle),s=(angle===undefined?1:Math.sin(angle))*dir*swing;
  const q=point.slice();
  q[span]=base[span]+u*c-v*s;q[normal]=base[normal]+u*s+v*c;
  return q;
}
function turnSlot(key,base,h){
  const [a,...p]=gridParts(key),q=leafTurn(p,base,h);
  if(a===3)return gridKey(3,q);
  const r=leafTurn(shiftCell(p,a),base,h);
  return gridKey(axes.find(i=>q[i]!==r[i]),q.map((v,i)=>Math.min(v,r[i])));
}
function hingeClearance(base,h){
  const {axle,span,normal,dir,swing}=leafAxes(h);
  // The swept region is a quarter cylinder. Exclude walls that only touch
  // its boundary. Body bounds matter even if the final face would miss them.
  const [lo,hi]=bodyBounds();
  const distance=(i,s)=>Math.max(0,s*((s>0?lo:hi)[i]-base[i]));
  if(hi[axle]>base[axle]&&lo[axle]<base[axle]+h.w&&
    dir*((dir>0?hi:lo)[span]-base[span])>0&&swing*((swing>0?hi:lo)[normal]-base[normal])>0&&
    Math.hypot(distance(span,dir),distance(normal,swing))<h.l)return '動く範囲から離れてください';
  for(let i=0;i<h.w;i++)for(let u=0;u<h.l;u++)for(let v=0;v<h.l;v++){
    if(u*u+v*v>=h.l*h.l)continue;
    const q=shiftCell(base,axle,i);
    q[span]+=dir>0?u:-1-u;q[normal]+=swing>0?v:-1-v;
    if(!inside(...q)||solid(get(...q)))return '動く範囲に地形や建物があります';
    if(crops.has(index(...shiftCell(q,1,-1))))return '動く範囲に作物があります';
    if(takenNode(q)||occupiedByStock(q)||occupiedByStock(shiftCell(q,1,-1)))return '動く範囲に生き物がいます';
    if((u&&details.panels.has(gridSide(q,span,dir<0)))||
       (v&&details.panels.has(gridSide(q,normal,swing<0)))||
       (i&&details.panels.has(gridSide(q,axle,false))))return '動く範囲に別の面があります';
  }
  return '';
}
function swingLeaf(key){
  const members=leafMembers(key);
  if(!members.length)return '蝶番を確認してください';
  if(typeof movingGates!=='undefined'&&members.some(m=>movingGates.get(m.key)?.f===m.face))return '開閉中です';
  const {base,h}=members[0],steps=[],parts=[];
  const error=hingeClearance(base,h);
  if(error)return error;
  for(const m of members){
    const next={...m.h,open:!h.open},dst=leafKey(base,next);
    if(!validSlot(dst)||details.panels.has(dst))return '移動先に面があります';
    if(!m.face.pass.person&&blocksBody(dst))return bodyError;
    const slots=squareSlots(m.key),owner=panelParent(m.key);
    if(!m.h.j&&!details.edges.get(spindle(base,m.h))?.parents.has(owner))return '蝶番の軸が外れています';
    for(const group of ['edges','points'])for(const k of slots[group]){
      const map=details[group],part=map.get(k);
      if(!part?.parents.has(owner))continue;
      const target=turnSlot(k,base,h);
      if(details.check(map,target,part.type))return slotError;
      parts.push({map,k,target,type:part.type,owner,newOwner:panelParent(dst),paid:part.paid?.has(owner)});
    }
    let button=null;
    if(m.face.button){
      const [a,...p]=gridParts(m.key),[b,...q]=gridParts(dst);
      panelAxes[a].forEach((axis,i)=>p[axis]+=m.face.button[i]);
      const to=leafTurn(p,base,h);
      button=panelAxes[b].map(axis=>to[axis]-q[axis]);
    }
    steps.push({...m,dst,next,button});
  }
  // All checks above are read-only. Keep any unrelated claims at the old slots.
  for(const p of parts)details.release(p.map,p.k,p.owner,true);
  for(const p of parts)details.claim(p.map,p.target,p.type,p.newOwner,p.paid);
  for(const m of steps)details.panels.delete(m.key);
  for(const m of steps){
    const f=m.face;f.hinge=m.next;f.button=m.button;
    details.panels.set(m.dst,f);
    if(typeof movingGates!=='undefined'){
      movingGates.delete(m.key);
      movingGates.set(m.dst,{f,base,start:elapsed,hinged:true});
    }
  }
  details.rev++;return '';
}
