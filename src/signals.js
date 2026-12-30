'use strict';
// Face contacts carry one bit. Copper edges keep their original power graph.
// Directions use facesAround (down/up, east/west, south/north).
const logicModes=['AND','OR','XOR','NOT'],signalRanges=[2,4,6,10,16],timerSteps=[.5,1,2,5,10,30];
const outputFace=d=>d.port??2;
const hasOutput=d=>d.id!==SIGNAL_BUS&&d.id!==MAG_CLUTCH;
const signalInput=d=>d.id>=SIGNAL_BUS&&d.id<=MAG_CLUTCH;
const period=d=>d.seconds??2;
const signalMode=d=>logicModes[d.gate??0];
function saveSignals(){
  return [...devices.values()].filter(d=>isControl(d.id)&&hasOutput(d))
    .map(({key,id,port,on,radius,gate,invert,repeat,seconds,phase})=>
      ({key,id,port,on,radius,gate,invert,repeat,seconds,phase}));
}
function loadSignals(records){
  if(!Array.isArray(records))return;
  for(const r of records){
    const d=devices.get(r?.key);
    if(!d||d.id!==r.id||!isControl(d.id)||!hasOutput(d))continue;
    if(Number.isInteger(r.port)&&facesAround[r.port])d.port=r.port;
    if(d.id===LEVER)d.on=r.on===true;
    if(d.id===PROXIMITY&&signalRanges.includes(r.radius))d.radius=r.radius;
    if(d.id===LOGIC&&Number.isInteger(r.gate)&&logicModes[r.gate])d.gate=r.gate;
    if(d.id===RELAY)d.invert=r.invert===true;
    if(d.id===TIMER){
      d.repeat=r.repeat===true;
      if(timerSteps.includes(r.seconds))d.seconds=r.seconds;
      if(Number.isFinite(r.phase))d.phase=clamp(r.phase,0,period(d)*(d.repeat?2:1));
    }
  }
}
function contact(d,i){
  const axis=[1,0,2][i>>1],sign=facesAround[i][axis];
  return !blockedJoint(d,axis,sign)&&neighbour(d,axis,sign);
}
// Collapse each continuous wire into one source. A wire touching two sides
// of a gate cannot pretend to be two independent inputs.
function signalGraph(parts){
  const owner=new Map(),nodes=[];
  for(const first of parts){
    if(owner.has(first))continue;
    const node={group:[first],inputs:new Set(),targets:[]};
    nodes.push(node);owner.set(first,node);
    for(const d of node.group){
      d.contacts=0;
      if(d.id!==SIGNAL_BUS)continue;
      for(let i=0;i<6;i++){
        const b=contact(d,i);
        if(b?.id!==SIGNAL_BUS)continue;
        d.contacts|=1<<i;
        if(!owner.has(b)){owner.set(b,node);node.group.push(b);}
      }
    }
  }
  for(const d of parts){
    if(d.id===MAG_CLUTCH)continue;
    for(let i=0;i<6;i++){
      if(hasOutput(d)&&i!==outputFace(d))continue;
      const b=contact(d,i);
      if(!b||!signalInput(b)||hasOutput(b)&&outputFace(b)===(i^1))continue;
      const a=owner.get(d),target=owner.get(b);
      if(a===target)continue;
      d.contacts|=1<<i;b.contacts|=1<<(i^1);
      if(!target.inputs.has(a)){
        target.inputs.add(a);a.targets.push(target);
      }
    }
  }
  // Visit acyclic components once. Unresolved feedback and its dependants
  // remain open, including normally closed relays. No recursion or iteration cap.
  for(const n of nodes)n.wait=n.inputs.size;
  const order=nodes.filter(n=>!n.wait);
  for(const n of order)for(const t of n.targets)if(--t.wait===0)order.push(t);
  return order.concat(nodes.filter(n=>n.wait));
}
function readSignal(d,high,count){
  switch(d.id){
    case LEVER:return !!d.on;
    case PROXIMITY:return Math.hypot(player.x-d.x-.5,player.y+.8-d.y-.5,player.z-d.z-.5)<=(d.radius??6);
    case PHOTO:return daylight()&&d.y>=0&&d.y<BAND&&surface(d.x,d.z)===d.y+1;
    case WATER_PROBE:return adjacentWater(d);
    case VOLT_PROBE:return poweredLoads.has(d.key);
    case RELAY:return d.invert?!high:!!high;
    case LOGIC:
      switch(signalMode(d)){
        case 'AND':return high===count;
        case 'OR':return high>0;
        case 'XOR':return high%2===1;
        case 'NOT':return high===0;
      }
      break;
    case TIMER:return d.running&&(d.repeat?d.phase<period(d):d.phase>=period(d));
    default:return high>0;
  }
}
let circuit=null;
function solveSignals(parts){
  if(!parts.length){circuit=null;return;}
  // Device identity matters after reload or undo at the very same coordinates.
  if(!circuit||circuit.rev!==details.rev||circuit.list.length!==parts.length||
    parts.some((d,i)=>{const s=circuit.list[i];return s.d!==d||s.key!==d.key||s.port!==outputFace(d);})){
    circuit={rev:details.rev,list:parts.map(d=>({d,key:d.key,port:outputFace(d)})),order:signalGraph(parts)};
  }
  for(const n of circuit.order){
    const d=n.group[0],count=n.inputs.size;
    let high=0,error=n.wait?'循環配線':'';
    if(!error)for(const source of n.inputs){
      if(source.fault)error='入力元を確認';
      if(source.high)high++;
    }
    if(!error&&signalInput(d)&&!count)error='入力なし';
    if(!error&&d.id===LOGIC){
      if(signalMode(d)==='NOT'&&count!==1)error='入力は1系統';
      if(signalMode(d)!=='NOT'&&count<2)error='2系統以上必要';
    }
    if(d.id===TIMER){
      d.running=!error&&high>0;
      if(!d.running||!d.phase)d.phase=0;
    }
    n.fault=error;
    n.high=!error&&readSignal(d,high,count);
    for(const b of n.group){
      b.signal=n.high;b.fault=error;b.inputs=count;b.activeInputs=high;
    }
    if(d.id===MAG_CLUTCH)d.disengaged=!n.high;
    if(d.id===RELAY){
      const load=contact(d,outputFace(d));
      d.loadId=load?.id===MOTOR||load?.id===SENSOR||isFreight(load?.id)?load.id:0;
      if(isFreight(d.loadId)&&!n.high)load.inhibited=true;
      if(d.loadId&&!n.high)poweredLoads.delete(load.key);
    }
  }
}
// Only simulation time advances a timer. Cut the mechanical step at each
// transition so long frames and short frames deliver the same shaft travel.
function nextSignal(d){
  const t=period(d);
  if(!d.running||!d.repeat&&d.phase>=t)return Infinity;
  return d.phase<t?t-d.phase:2*t-d.phase;
}
function advanceTimers(dt){
  if(!circuit)return false;
  let edge=false;
  for(const {d} of circuit.list){
    if(d.id!==TIMER||!d.running)continue;
    const t=period(d),left=nextSignal(d);
    if(left===Infinity)continue;
    if(dt+1e-9>=left){
      d.phase=d.phase<t?t:0;edge=true;
    }else d.phase+=dt;
  }
  return edge;
}
function signalLabel(d){
  const state=d.fault||((d.signal?'ON':'OFF')+(d.id===MAG_CLUTCH?(d.signal?' 接続':' 切断'):''));
  const mode=d.id===LOGIC?signalMode(d):d.id===RELAY?(d.invert?'反転':'通常'):
    d.id===TIMER?(d.repeat?'反復':'遅延')+period(d)+'秒':d.id===PROXIMITY?'半径'+(d.radius??6):'';
  return [mode,state,hasOutput(d)?'出力 '+pipeNames[outputFace(d)]:''].filter(Boolean).join('　');
}
