'use strict';
// Every face and edge is identified by its unsigned axis and minimum grid vertex.
// Grid occupancy and the set of parents claiming each position are independent.
const gridKey = (axis,pos) => [axis,...pos].join(':');
const gridParts = key => key.split(':').map(Number);
const cellParent = cell => gridKey('B',cell);
const panelParent = key => 'F:'+key;
const loose = '*';
const axes = [0,1,2];
const shiftCell = (cell,axis,d=1) => cell.map((x,i)=>i===axis?x+d:x);
const gridSide = (cell,axis,positive) => gridKey(axis,positive?shiftCell(cell,axis):cell);
const panelAxes = [[2,1],[0,2],[0,1]];
const frameColors={screw:'#ce8540',bolt:'#88beda',thread:'#98bbcb',wood:'#b96d32',iron:'#627f99',bone:'#e8dcc0',copper:'#d97542',rope:'#c99858'};
const panelKinds={fence:'木柵',board:'羽目板',glass:'格子窓',bars:'鉄格子',slider:'伸縮門',tent:'革の天幕',net:'麻の網',bone:'骨の柵',mirror:'銀の鏡板'};
const channels=['person','water','bullet','air'];
const slotError='違う種類の部品が同じ位置にあります';
const faceError='ここにはすでに面があります';
const bodyError='体と重なります。少し離れてください';
function validSlot(key,point=false) {
  if(typeof key!=='string')return false;
  const [a,...pos]=gridParts(key);
  return a>=0 && a<=(point?3:2) && Number.isInteger(a) && pos.length===3 &&
    pos.every((v,i)=>Number.isInteger(v)&&v>=(i===1?BOTTOM:0)&&v<=(i===1?H:i===0?mapWidth():planet?.size||N));
}
function squareSlots(key) {
  const [a,...base]=gridParts(key),[u,v]=panelAxes[a];
  const right=shiftCell(base,u),up=shiftCell(base,v);
  // Order on the editor's projection: top/right/bottom/left, then NW/NE/SE/SW.
  return {edges:[gridKey(u,up),gridKey(v,right),gridKey(u,base),gridKey(v,base)],
    points:[up,shiftCell(up,u),right,base].map(p=>gridKey(3,p))};
}
function boxSlots(cell) {
  const faces=[],edges=new Set(),points=new Set();
  for(const a of axes)for(const side of [false,true]){
    const k=gridSide(cell,a,side),s=squareSlots(k);
    faces.push(k);
    s.edges.forEach(e=>edges.add(e));s.points.forEach(e=>points.add(e));
  }
  return {faces,edges:[...edges],points:[...points]};
}
function panelKit(kind,trim=null) {
  const porous=['fence','bars','slider','net','bone'].includes(kind);
  return {kind,pass:{person:false,water:porous,bullet:porous,air:porous&&kind!=='slider'},
    edges:Array(4).fill(trim),points:Array(4).fill(null),button:null};
}
function validKit(k) {
  return k && Object.hasOwn(panelKinds,k.kind) && channels.every(c=>typeof k.pass?.[c]==='boolean')
    && [k.edges,k.points].every(row=>Array.isArray(row)&&row.length===4&&row.every(t=>t===null||Object.hasOwn(frameColors,t)))
    && (k.button===null || (Array.isArray(k.button)&&k.button.length===2&&k.button.every(v=>Number.isFinite(v)&&v>=0&&v<=1)));
}
function intersectsPlane(key,low,high) {
  const [a,...base]=gridParts(key);
  return axes.every(i=>high[i]>base[i]+1e-5&&low[i]<base[i]+(i===a?0:1)-1e-5);
}
class BoundaryGrid {
  constructor(refund=()=>{}){
    this.refund=refund;
    this.panels=new Map();
    this.edges=new Map();
    this.points=new Map();
    this.rack=[];
    this.rev=0;
  }
  // No writes until *all* claims in the assembly are compatible.
  check(map,key,type) {
    const part=map.get(key);
    return part && part.type!==type?slotError:'';
  }
  claim(map,key,type,parent,paid=false) {
    if(!Object.hasOwn(frameColors,type))return '未登録の部品です';
    const error=this.check(map,key,type);
    if(error)return error;
    if(!map.has(key))map.set(key,{type,parents:new Set()});
    const part=map.get(key);
    part.parents.add(parent);
    if(paid)(part.paid??=new Set()).add(parent);
    this.rev++;
    return '';
  }
  release(map,key,parent,pack=false) {
    const part=map.get(key);
    if(!part?.parents.delete(parent))return false;
    if(part.paid?.delete(parent)&&!pack){
      const ids=map===this.edges?{thread:THREADED_BAR,wood:OAK_RAIL,iron:STEEL_RAIL,bone:BONE_EDGE,copper:CU_EDGE,rope:ROPE_EDGE}:
        {screw:WOOD_SCREW,bolt:BOLT,wood:OAK_PIN,iron:STEEL_PIN,bone:BONE_PIN,copper:CU_PIN,rope:ROPE_PIN};
      this.refund(ids[part.type]);
    }
    if(!part.parents.size)map.delete(key);
    this.rev++;
    return true;
  }
  checkPanel(key,kit,claims=[]) {
    if(this.panels.has(key))return faceError;
    if(!validKit(kit))return '面の構成が不正です';
    const slots=squareSlots(key);
    for(const group of ['edges','points']){
      for(const [i,k] of slots[group].entries()){
        const type=kit[group][i];
        if(!type)continue;
        if(this.check(this[group],k,type))return slotError;
        claims.push([this[group],k,type,panelParent(key),!!kit.stock?.[group]?.[i]]);
      }
    }
    return '';
  }
  attach(key,kit,parent=loose) {
    const claims=[],error=this.checkPanel(key,kit,claims);
    if(error)return error;
    const face={kind:kit.kind,pass:{...kit.pass},button:kit.button?.slice()||null,parent};
    if(kit.paidButton&&face.button)face.paidButton=true;
    if(kit.hinge&&validHinge(kit.hinge)&&parent===loose)face.hinge={...kit.hinge};
    this.panels.set(key,face);
    for(const claim of claims)this.claim(...claim);
    this.rev++;
    return '';
  }
  // Store local positions, so the assembly can be put on a different axis.
  take(key) {
    const face=this.panels.get(key);
    if(!face)return null;
    if(face.hinge)unpinLeaf(key,this);
    const kit=panelKit(face.kind),slots=squareSlots(key);
    kit.pass={...face.pass};kit.button=face.button?.slice()||null;
    if(face.paidButton)kit.paidButton=true;
    for(const group of ['edges','points']){
      slots[group].forEach((k,i)=>{
        const part=this[group].get(k);
        // The stock travels with its parent. A move never pays out an item.
        if(part?.paid?.has(panelParent(key))){
          kit.stock??={edges:[],points:[]};kit.stock[group][i]=true;
        }
        if(this.release(this[group],k,panelParent(key),true))kit[group][i]=part.type;
      });
    }
    this.panels.delete(key);this.rack.unshift(kit);this.rev++;
    return kit;
  }
  reattach(key,i,parent) {
    const error=this.attach(key,this.rack[i],parent);
    if(!error)this.rack.splice(i,1);
    return error;
  }
  // Default attachments belong to a block, never to every cell touching it.
  fitBlock(cell,trim,skin=null) {
    const slots=boxSlots(cell),parent=cellParent(cell);
    if(trim&&!Object.hasOwn(frameColors,trim))return '枠の種類が不正です';
    if(skin&&!Object.hasOwn(panelKinds,skin))return '面の種類が不正です';
    if(skin&&slots.faces.some(key=>this.panels.has(key)))return faceError;
    if(trim&&slots.edges.some(k=>this.check(this.edges,k,trim)))return slotError;
    if(trim)for(const k of slots.edges)this.claim(this.edges,k,trim,parent);
    if(skin)for(const k of slots.faces)this.attach(k,panelKit(skin),parent);
    return '';
  }
  removeCell(cell) {
    const slots=boxSlots(cell),parent=cellParent(cell);
    for(const k of slots.faces)if(this.panels.get(k)?.parent===parent)this.take(k);
    for(const group of ['edges','points'])
      for(const k of slots[group])this.release(this[group],k,parent);
  }
  removeButton(key){
    const face=this.panels.get(key);
    if(!face?.button)return false;
    if(face.paidButton)this.refund(SWITCH);
    delete face.paidButton;face.button=null;this.rev++;return true;
  }
  allows(key,channel) {
    const face=this.panels.get(key);
    if(channel==='air'&&face?.kind==='slider'&&face.pass.person)return true;
    return !face || face.pass[channel]===true;
  }
  // Query only the grid planes crossed by the open body box. The rendered
  // width of a rail never decides whether a person, water or a shot passes.
  blocked(low,high,channel='person',onlyAxis=null) {
    if(!this.panels.size)return false;
    for(const a of axes){
      if(onlyAxis!==null && a!==onlyAxis)continue;
      const [u,v]=panelAxes[a],p=[0,0,0];
      for(p[a]=Math.floor(low[a]+1e-5)+1;p[a]<high[a]-1e-5;p[a]++)
        for(p[u]=Math.floor(low[u]+1e-5);p[u]<high[u]-1e-5;p[u]++)
          for(p[v]=Math.floor(low[v]+1e-5);p[v]<high[v]-1e-5;p[v]++)
            if(!this.allows(gridKey(a,p),channel))return true;
    }
    return false;
  }
  serialize() {
    const records=map=>Array.from(map,([key,p])=>{
      const row=[key,p.type,[...p.parents]];
      if(p.paid?.size)row.push([...p.paid]);
      return row;
    });
    return {version:1,panels:[...this.panels],edges:records(this.edges),points:records(this.points),rack:this.rack};
  }
  restore(data) {
    this.panels.clear();this.edges.clear();this.points.clear();this.rack=[];this.rev++;
    if(!data || data.version!==1)return;
    const airDefaults=f=>f?.pass&&f.pass.air===undefined?
      {...f,pass:{...f.pass,air:panelKit(f.kind).pass.air}}:f;
    const rows=r=>Array.isArray(r)?r.filter(Array.isArray):[];
    for(const [k,f] of rows(data.panels)){
      if(!validSlot(k)||!f||typeof f.parent!=='string')continue;
      const kit={...panelKit(f.kind),pass:airDefaults(f).pass,hinge:f.hinge,button:f.button,paidButton:f.paidButton};
      if(validKit(kit))this.attach(k,kit,f.parent);
    }
    for(const group of ['edges','points'])for(const [key,type,owners,paid] of rows(data[group])){
      const point=group==='points';
      if(!validSlot(key,point)||(gridParts(key)[0]===3)!==point||!Array.isArray(owners))continue;
      for(const owner of owners)if(typeof owner==='string' &&
        (owner===loose || owner.startsWith('B:') || (owner.startsWith('F:') && this.panels.has(owner.slice(2)))))
        this.claim(this[group],key,type,owner,Array.isArray(paid)&&paid.includes(owner));
    }
    for(const [k,f] of this.panels)if(f.hinge&&!leafMembers(k,this).length)delete f.hinge;
    if(Array.isArray(data.rack))this.rack=data.rack.map(airDefaults).filter(validKit);
  }
}
const details=new BoundaryGrid(id=>inventory[id]++);

// Used on opening the editor only. A freestanding trim can be selected even
// when the view ray never meets a solid voxel. Respect intervening surfaces.
function pickDetail(origin,dir,limit,grid=details) {
  let nearest=null;
  for(const group of ['points','edges'])for(const [key,part] of grid[group]) {
    const [axis,...base]=gridParts(key),half=group==='points'?.095:.06;
    let t0=0,t1=limit;
    for(const i of axes){
      const lo=base[i]-(axis===i?0:half)-origin[i],hi=base[i]+(axis===i?1:half)-origin[i];
      if(Math.abs(dir[i])<1e-9){
        if(lo>0||hi<0)t1=-1;
      }else{
        const x=lo/dir[i],y=hi/dir[i];
        t0=Math.max(t0,Math.min(x,y));t1=Math.min(t1,Math.max(x,y));
      }
      if(t0>t1)break;
    }
    if(t0>t1)continue;
    nearest={group,key,part,base,distance:t0};limit=t0;
  }
  return nearest;
}
