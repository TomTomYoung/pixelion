'use strict';
// One centreline per voxel. A source has ports on all six faces.
// Shaft orientation does not create or consume a decorative edge slot.
const axisNames=['X 東西','Y 上下','Z 南北'];
function saveDrive(){
  return [...devices.values()].filter(d=>rotary(d.id)).map(({key,id,axis,angle,hand,bin,billet,feed})=>({key,id,axis,angle,hand,bin,billet,feed}));
}
function restoreDrive(records){
  if(!Array.isArray(records))return;
  for(const r of records){
    const d=devices.get(r?.key);
    if(!d||!rotary(d.id)||r.id!==d.id)continue;
    d.axis=axes.includes(r.axis)?r.axis:0;
    if(Number.isFinite(r.angle))d.angle=r.angle%(2*Math.PI);
    restoreScrew(d,r.feed);
    if(d.id===POWER_HAMMER)d.billet=r.billet===true;
    if(processing[d.id]&&r.bin){
      const config=millRecipe(d),{stock,ready,work,auto}=r.bin;
      const count=(n,unit)=>Number.isInteger(n)?clamp(n,0,unit*32):0;
      d.bin={stock:count(stock,config.need),ready:count(ready,config.give),work:Number.isFinite(work)&&stock>=config.need?clamp(work,0,config.turns):0,auto:auto===true};
    }
    if(d.id===WHEEL&&Number.isFinite(r.hand))d.hand=clamp(r.hand,0,20);
  }
}
function sourceRPM(d){
  if(d.id===MOTOR)return poweredLoads.has(d.key)?60:0;
  if(d.id===WHEEL&&d.hand>0)return 30;
  if(!activePower(d))return 0;
  return d.id===WATERWHEEL?45:d.id===WIND?60:90;
}
function neighbour(d,axis,sign){
  const n=shiftCell([d.x,d.y,d.z],axis,sign);
  return inside(...n)&&devices.get(index(...n));
}
function driveLinks(d){
  const links=[];
  for(const sign of [-1,1]){
    const b=neighbour(d,d.axis,sign);
    if(b&&rotary(b.id)&&b.axis===d.axis)links.push([b,1]);
  }
  // Pitch radii 1/3 and 2/3 add to the one-cell shaft separation.
  const teeth=gearTeeth(d.id);
  if(teeth)for(const axis of axes)if(axis!==d.axis)for(const sign of [-1,1]){
    const b=neighbour(d,axis,sign);
    if(!b||b.axis!==d.axis||!gearTeeth(b.id))continue;
    const other=gearTeeth(b.id);
    if(teeth+other===36)links.push([b,-teeth/other]);
    else if(teeth===24)links.push([d,-1]); // coincident large rims lock the drive
  }
  wormLinks(d,links);
  return links;
}
function driveInputs(d){
  const inputs=[sourceRPM(d)];
  for(const sign of [-1,1]){
    const b=neighbour(d,d.axis,sign);
    if(b&&!rotary(b.id))inputs.push(sourceRPM(b));
  }
  return inputs.filter(Boolean);
}
function solveDrive(){
  updateGrid();
  const seen=new Set();
  for(const first of devices.values()){
    if(!rotary(first.id)||seen.has(first))continue;
    const group=[first];seen.add(first);first.factor=1;
    let speed=0,jam=false;
    for(let i=0;i<group.length;i++){
      const d=group[i];
      for(const input of driveInputs(d)){
        const target=input/d.factor;
        if(speed&&Math.abs(speed-target)>.0001)jam=true;
        else speed=target;
      }
      for(const [b,ratio] of driveLinks(d)){
        const value=d.factor*ratio;
        if(seen.has(b)){if(Math.abs(b.factor-value)>.0001)jam=true;continue;}
        // Index a newly meshed gear by at most half a tooth. Do not
        // rewind slow shafts when the fast shaft wraps through a full turn.
        if(ratio<0&&gearTeeth(b.id)&&gearTeeth(d.id)){
          const pitch=2*Math.PI/gearTeeth(b.id);
          b.angle=d.angle*ratio+pitch*Math.round((b.angle-d.angle*ratio)/pitch);
        }
        b.factor=value;group.push(b);seen.add(b);
      }
    }
    if(group.some(d=>!Number.isFinite(speed*d.factor)||Math.abs(speed*d.factor)>360))jam=true;
    for(const d of group){
      d.jam=jam;d.rpm=jam||!speed?0:d.factor*speed;
    }
  }
}
function turnDrive(dt,withHeat=false){
  solveDrive();
  // Stop at the exact end of each winding, even on a long simulation step.
  while(dt>0){
    let step=dt;
    for(const d of devices.values())if(d.hand>0)step=Math.min(step,d.hand);
    if(withHeat){tickHeat(step);tickCrops(step);}
    if(stepDrive(step))solveDrive();
    dt-=step;
  }
}
function stepDrive(dt){
  let changed=false;
  for(const d of devices.values()){
    if(!rotary(d.id))continue;
    if(screwMotion(d.id))advanceScrew(d,dt);
    if(processing[d.id])runMachine(d,dt);
    if(d.rpm)d.angle=(d.angle+d.rpm*Math.PI*dt/30)%(Math.PI*2);
    if(d.hand){d.hand=Math.max(0,d.hand-dt);changed||=!d.hand;}
  }
  return changed;
}
function driveLabel(d){
  if(!d)return '';
  const state=screwMotion(d.id)?'　'+screwStatus(d):d.id===SCREW_PUMP?(pumping(d)?'　揚水中':!pumpSource(d)?'　水源なし':'　20〜120 rpm 必要'):d.id===BLOWER?'　'+blowerLabel(d):processing[d.id]?'　'+machineState(d):d.id===MOTOR?(poweredLoads.has(d.key)?'　通電':'　未通電'):'';
  if(d.id===SETTLER)return (settlingRate(d)>0.5?'動力補助':'自然沈殿')+state;
  return 'XYZ'[d.axis]+'軸　'+(d.jam?'干渉・競合・過回転':d.rpm?(d.rpm<0?'逆転 ':'正転 ')+Math.round(Math.abs(d.rpm)*10)/10+' rpm':'停止中')+state;
}
