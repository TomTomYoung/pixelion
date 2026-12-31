'use strict';
let flightTail=null;
function flightSounds(dt,ear,vacuum){
  const v=vessel;
  if(!v||!inVessel(cabinCell())){flightTail=null;return [];}
  const motion=flightMotion?.v===v?flightMotion:null;
  // The final return command ends piloting before the audio frame. A jump
  // lands via a menu. Consume each successful impulse once, after input reset.
  if(motion?.cue){
    flightTail={v,name:motion.cue,age:0};
    motion.cue='';
  }else if(flightTail&&(flightTail.v!==v||(flightTail.age+=dt)>=1))flightTail=null;
  if(!v.flying&&!flightTail)return [];
  const s=shipSystems();
  if(s.error||!s.room.sealed){flightTail=null;return [];}
  const layers=[],centre=v.lo.map((n,i)=>(n+v.hi[i]+1)*.5);
  if(flightTail){
    const landing=flightTail.name==='touchdown';
    const point=centre.slice();point[1]=v.lo[1]+.55;
    layers.push({name:flightTail.name,point,structure:true,stroke:flightTail,phase:flightTail.age,
      volume:landing?.42:.39,speed:1,range:30});
  }
  const drive=flightDrive(s);
  if(!drive)return layers;
  const {step,speed,power,tanks}=drive;
  const engines=tanks.map(d=>{
    const point=[d.x+.5,d.y+.36,d.z+.5];
    const distance=Math.hypot(point[0]-ear[0],point[1]-ear[1],point[2]-ear[2]);
    return {d,point,distance};
  }).sort((a,b)=>a.distance-b.distance).slice(0,4);
  if(!engines.length)return layers;
  // The ears stay in the cabin even in chase view. Only mechanical
  // coupling through the frame reaches the listener in a vacuum.
  layers.push({name:'hull',point:engines[0].point,structure:true,range:32,
    volume:.052+.098*power,speed:.64+.41*power+.027*speed});
  if(vacuum||!speed)return layers;
  const air=clamp((SPACE_Y-player.y)/16,.06,1);
  for(const {d,point} of engines){
    layers.push({name:'jet',key:d,point,range:29,
      volume:(.053+.177*power)*air/Math.sqrt(engines.length),
      speed:.57+.56*power+.033*speed});
  }
  // The windward face moves with the direction of travel, not the camera.
  const front=centre.slice();
  front[step.axis]=(step.sign>0?v.hi[step.axis]+.8:v.lo[step.axis]+.2);
  layers.push({name:'slipstream',point:front,range:23,
    volume:.0029*speed*speed*air,speed:.48+.131*speed});
  return layers;
}
