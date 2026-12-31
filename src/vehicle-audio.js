'use strict';
// Only a successful movement starts a stroke. A positive helm clock alone
// can also be the retry timer after a collision or a rejected fuel payment.
function boatSounds(a,weather){
  if(!boatMoving(a))return [];
  const {lo,hi,heading:[dx,dz],pace,rig}=a;
  const centre=lo.map((n,i)=>(n+hi[i]+1)*.5);
  const stern=[centre[0]-dx*((hi[0]-lo[0]+1)*.5+.4),lo[1]+.12,
    centre[2]-dz*((hi[2]-lo[2]+1)*.5+.4)];
  const fit=p=>p.map((n,i)=>lo[i]+n+.5);
  const layers=[{name:'wake',point:stern,range:16,volume:.053+.013*pace,speed:.54+.134*pace}];
  if(a.type===1){
    const {phase,dip,sweep,pivots}=oarPose(a,true),axis=rig.axis;
    for(const [j,point] of pivots.entries()){
      const reach=1.9*Math.cos(dip);
      point[axis]+=(j?1:-1)*reach*Math.cos(sweep);
      point[2-axis]+=reach*Math.sin(sweep);
      point[1]-=1.9*Math.sin(dip);
      layers.push({name:j?'oarRight':'oarLeft',point,range:13,volume:.117+.045*pace,
        speed:pace,phase,stroke:a.steps});
    }
  }else if(a.type===2){
    const s=weather||sailingWeather(),angle=s.wind*Math.PI/4;
    const wx=-Math.sin(angle),wz=Math.cos(angle),reef=s.kind==='storm';
    // Apparent wind at the sail includes the boat's own velocity.
    const wind=Math.min(12,Math.hypot(wx*s.speed-dx*pace,wz*s.speed-dz*pace));
    const cell=fit(rig),point=cell.slice();
    point[0]+=wx*.84;point[2]+=wz*.84;point[1]+=reef?.13:-.38;
    layers.push({name:'canvas',cell,point,range:19,volume:(.068+.018*wind+.012*pace)*(reef?.62:1),
      speed:.55+.076*wind+.064*pace});
  }else if(a.type===3||a.type===4){
    const d=boatEngine(a),speed=pace/boatPlans[a.type].speed;
    const phase=boatTurns(a),rate=turnsPerBlock(a)*pace;
    if(a.type===3){
      if(d&&fires.has(d.key))layers.push({name:'exhaust',point:[d.x+.5,d.y+1.76,d.z+.5],
        range:26,volume:.25*speed,speed:2*rate,phase:2*phase});
      for(const side of [-1,1]){
        const point=fit(rig.engine);
        point[rig.axis]+=1.72*side;point[1]-=1.12;
        layers.push({name:'paddles',side,point,range:17,volume:.129*speed,speed:rate,phase:phase+side*.006});
      }
    }else{
      if(d)layers.push({name:'marineMotor',point:[d.x+.5,d.y+.84,d.z+.5],
        range:24,volume:.137*speed,speed:.32+.86*speed});
      const point=fit(rig.shaft);
      point[rig.axis]+=1.02*rig.sign;point[1]-=.56;
      layers.push({name:'propeller',point,range:18,volume:.127*speed,speed:rate,phase});
    }
  }
  return layers;
}
function cartSounds(h){
  if(!h?.delay||!h.duration)return [];
  const d=devices.get(h.key);
  if(d?.id!==CART)return [];
  const {pos,angle}=cartPose(d),speed=1/h.duration;
  const cell=[d.x,d.y,d.z],[x,y,z]=h.delay>h.duration/2?h.start:cell;
  const material=soundSurface(get(x,y-1,z));
  const name=material==='wood'?'boards':['grass','green','earth','sand'].includes(material)?'trail':'road';
  const level=(.63+.099*speed)*(boxTotal(d.key)?1.14:1);
  return [
    {name:'axle',cell,point:shiftCell(pos,1,.25),range:16,volume:.14*level,
      speed:speed/(TAU*cartRadius),phase:angle/TAU},
    {name,cell,point:shiftCell(pos,1,.07),range:14,volume:(name==='trail'?.092:.16)*level,speed:.39+.177*speed}
  ];
}

// Keep loops across cell changes. A new stroke or landing replaces its
// one-shot voice, even when the previous sample has not finished.
const vehicleVoices=new Map();
function fadeVehicle(key,v){
  const now=audioContext.currentTime;
  v.gain.gain.setTargetAtTime(0,now,.014);
  v.source.stop(now+.095);
  vehicleVoices.delete(key);
}
function stopVehicles(){
  flightTail=null;
  for(const [key,v] of vehicleVoices)fadeVehicle(key,v);
}
function tickVehicles(yaw,ear,wet,layers=[],vacuum=false){
  if(!vacuum){
    if(boatMoving(sailing))layers.push(...boatSounds(sailing));
    if(hauling?.delay)layers.push(...cartSounds(hauling));
  }
  if(!layers.length){stopVehicles();return;}
  const active=new Set(),ctx=audioContext;
  for(const s of layers){
    const mix=spatialMix(ear,yaw,s.point,s.range,wet,s.cell??true,s.structure);
    if(!mix.level)continue;
    const key=s.key??(s.side?s.name+s.side:s.name);
    active.add(key);
    let v=vehicleVoices.get(key);
    if(v&&v.stroke!==s.stroke){fadeVehicle(key,v);v=null;}
    if(!v){
      const source=ctx.createBufferSource();
      v={...spatialBus(ctx),source,speed:s.speed,stroke:s.stroke,volume:0};
      placeSound(v,mix,true);
      source.buffer=vehicleSample(ctx,s.name);
      source.loop=s.stroke===undefined;
      source.playbackRate.value=s.speed;
      source.connect(v.filter);
      const phase=s.phase??Math.random();
      source.start(0,(phase-Math.floor(phase))*source.buffer.duration);
      vehicleVoices.set(key,v);
    }else if(v.speed!==s.speed){
      v.speed=s.speed;v.source.playbackRate.setTargetAtTime(s.speed,ctx.currentTime,.036);
    }
    v.volume=s.volume;
    placeSound(v,mix);
  }
  for(const [key,v] of vehicleVoices)if(!active.has(key))fadeVehicle(key,v);
}
