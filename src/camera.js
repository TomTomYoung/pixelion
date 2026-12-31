'use strict';
function look(yaw,pitch){
  return [Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch)];
}
function eyePos(){return [player.x,stepHeight()+(inChair() ? .52 : 1.62),player.z];}
function aim(){return raycast(eyePos(),look(player.yaw,player.pitch));}
function cameraMode(){return !settings.thirdPerson?'first':settings.frontView?'front':'back';}
function cameraLabel(){return {first:'FPS',back:'TPS',front:'正面'}[cameraMode()];}
function nextCameraLabel(){return {first:'背面から見る',back:'正面から見る',front:'一人称に切り替え'}[cameraMode()];}
function setCameraMode(view){
  settings.thirdPerson=view==='front'||view==='back';
  settings.frontView=view==='front';
  lastBoom=null;
}
// Only the camera may pass natural foliage and tree stems. A placed log wall
// or even a user-built tree must remain solid. Edits never alter the aim ray.
function softTree(x,y,z,id=get(x,y,z)){
  if((!naturalCrown(id)&&!isTrunk(id))||changes.has(index(x,y,z)))return false;
  if(!isTrunk(id))return true;
  for(let i=1;i<=(nature.timber[id]?24:8);i++){
    const up=get(x,y+i,z);
    if(!isTrunk(up))return naturalCrown(up)&&!changes.has(index(x,y+i,z));
  }
  return false;
}
function cameraBlocked(p){
  const low=p.map(x=>x-.14),high=p.map(x=>x+.14);
  if(details.blocked(low,high))return true;
  for(let x=Math.floor(low[0]);x<=high[0];x++)
    for(let y=Math.floor(low[1]);y<=high[1];y++)
      for(let z=Math.floor(low[2]);z<=high[2];z++){
        const id=get(x,y,z);
        if(solid(id)&&!softTree(x,y,z,id))return true;
      }
  return false;
}
function boomRoom(base,arm){
  // Sweep the near plane from the actor every frame. Nothing is cached on
  // the far side of a wall, even after a teleport or an abrupt turn.
  const steps=Math.ceil(Math.hypot(...arm)/.085);
  for(let i=1;i<=steps;i++)if(cameraBlocked(base.map((v,j)=>v+arm[j]*i/steps)))return (i-1)/steps;
  return 1;
}
let lastBoom=null;
// Sample walkable treads on the camera side. A wall or ceiling still stops
// the arm. Returning the highest support also covers the lip of a descent.
function stairProfile(front,distance){
  let lift=front?clamp(.68+player.pitch*1.8,-.4,2.6):0;
  if(!player.grounded||player.fly||inChair())return {lift,rise:0};
  const [dx,,dz]=look(player.yaw,0);
  const sign=front?1:-1;
  let floor=Math.round(player.y);
  for(let d=.1;d<distance+1.5;d+=.2){
    const x=Math.floor(player.x+sign*d*dx),z=Math.floor(player.z+sign*d*dz);
    if(!solid(get(x,floor,z)))continue;
    if(solid(get(x,floor+1,z))||solid(get(x,floor+2,z)))break;
    floor++;
    if(front){
      const slope=clamp((distance+1.5-d)/2.25,0,1);
      lift=Math.max(lift,floor>player.y+1?distance*1.13*slope:.42);
    }
  }
  return {lift,rise:floor>player.y?floor-stepHeight():0};
}
function followCamera(hit,aspect=1.78,limit=1,previous=null){
  const eye=eyePos(),{yaw,pitch}=player;
  const first={eye,yaw,pitch,showAvatar:false},view=cameraMode();
  if(view==='first'||magnified())return first;
  const front=view==='front',distance=front?3.25:aspect<1?4.45:4.16;
  const depth=Math.max(.01,hit?.distance??reach);
  const pivot=front?[player.x,stepHeight()+(inChair()?.64:1),player.z]:eye;
  const forward=look(yaw,pitch),up=look(yaw,pitch+Math.PI/2);
  const target=front?pivot:eye.map((v,i)=>v+forward[i]*depth);
  // Centre the boom in the vertical plane through the player's view.
  // Height provides head clearance. There is no right-shoulder bias.
  // A nearby tread can be closer than a full-height obstruction. Keep
  // looking down at it instead of repeatedly switching to first person.
  const tread=!front&&hit?.y<=player.y&&player.grounded&&!player.fly;
  const ceiling=tread?1.88+clamp(-pitch,0,.47):1.88;
  const profile=stairProfile(front,distance);
  const wanted=front?profile.lift:clamp(.67*(1+distance/depth),1.16,ceiling);
  let lift=previous?clamp(wanted,previous.lift-previous.delta,previous.lift+previous.delta):wanted;
  // At steep angles, keep the arm on this side of the target's vertical.
  if(tread&&pitch<0)lift=Math.min(lift,(distance+depth-.05)/Math.tan(-pitch));
  // Rotate the rear arm over the steps before they can force a retraction.
  // Relax gradually as the last high step leaves the camera's path.
  const elevation=Math.atan2(lift,distance)-pitch;
  const slope=front?0:clamp(profile.rise*.26,0,.8);
  const angle=previous?clamp(slope,previous.slope-previous.turn,previous.slope+previous.turn):slope;
  const raised=angle>0&&angle>elevation;
  let arm;
  if(front)arm=look(yaw,0).map((n,i)=>i===1?pivot[1]+lift-eye[1]:n*distance);
  else if(raised)arm=look(yaw+Math.PI,angle).map(n=>n*Math.hypot(distance,lift));
  else arm=forward.map((n,i)=>-n*distance+up[i]*lift);
  const max=boomRoom(eye,arm);
  for(let ratio=Math.min(max,limit);ratio*distance>=1.05;ratio-=.035){
    if(!front&&!tread&&lift*ratio*depth/(depth+distance*ratio)<.38)break;
    const origin=eye.map((v,i)=>v+arm[i]*ratio);
    const ray=target.map((v,i)=>v-origin[i]),length=Math.hypot(...ray);
    if(raycast(origin,ray.map(v=>v/length),length-.025,'camera'))continue;
    return {eye:origin,yaw:front?yaw+Math.PI:yaw,
      pitch:raised||front?Math.atan2(ray[1],Math.hypot(ray[0],ray[2])):
        pitch-Math.atan2(lift*ratio,depth+distance*ratio),
      showAvatar:true,front,ratio,lift,slope:angle};
  }
  return first;
}
// Retract immediately, extend over time to avoid a snap at a doorway.
function trackingCamera(hit,aspect,t){
  const view=cameraMode(),prev=lastBoom;
  const dt=prev&&prev.view===view?t-prev.t:1;
  const continuous=dt>=0&&dt<.25;
  const limit=continuous?Math.min(1,prev.ratio+dt*2.6):1;
  const previous=continuous&&prev.lift!=null?{slope:prev.slope,turn:dt*2.2,lift:prev.lift,delta:dt*(view==='front'?7:3)}:null;
  const wanted=followCamera(hit,aspect,1,previous);
  const camera=wanted.ratio>limit?followCamera(hit,aspect,limit,previous):wanted;
  // Clearing the last riser changes the focus distance to the sky in one
  // tick. Ease only the automatic pitch correction while there is no hit.
  if(previous&&camera.showAvatar&&!camera.front&&!hit&&prev.tilt!=null){
    const tilt=player.pitch-camera.pitch;
    if(Math.abs(tilt-prev.tilt)>dt*1.6)
      camera.pitch=player.pitch-clamp(tilt,prev.tilt-dt*1.6,prev.tilt+dt*1.6);
  }
  const tilt=camera.showAvatar?player.pitch-camera.pitch:null;
  lastBoom={view,t,lift:wanted.lift,slope:wanted.slope,tilt,ratio:wanted.showAvatar?Math.min(limit,wanted.ratio):.35};
  return camera;
}
