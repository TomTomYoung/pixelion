'use strict';
function look(yaw,pitch){
  return [Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch)];
}
function eyePos(){return [player.x,player.y+(inChair() ? .52 : 1.62),player.z];}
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
function followCamera(hit,aspect=1.78,limit=1){
  const eye=eyePos(),{yaw,pitch}=player;
  const first={eye,yaw,pitch,showAvatar:false},view=cameraMode();
  if(view==='first'||magnified())return first;
  const front=view==='front',distance=front?3.25:aspect<1?4.45:4.16;
  const depth=Math.max(.01,hit?.distance??reach);
  const pivot=front?[player.x,player.y+(inChair()?.64:1),player.z]:eye;
  const forward=look(yaw,pitch),up=look(yaw,pitch+Math.PI/2);
  const target=front?pivot:eye.map((v,i)=>v+forward[i]*depth);
  // Centre the boom in the vertical plane through the player's view.
  // Height provides head clearance. There is no right-shoulder bias.
  const lift=front?clamp(.68+pitch*1.8,-.4,2.6):clamp(.67*(1+distance/depth),1.16,1.88);
  const arm=front?look(yaw,0).map((n,i)=>i===1?lift:n*distance):
    forward.map((n,i)=>-n*distance+up[i]*lift);
  const max=boomRoom(pivot,arm);
  for(let ratio=Math.min(max,limit);ratio*distance>=1.05;ratio-=.035){
    if(!front&&lift*ratio*depth/(depth+distance*ratio)<.38)break;
    const origin=pivot.map((v,i)=>v+arm[i]*ratio);
    const ray=target.map((v,i)=>v-origin[i]),length=Math.hypot(...ray);
    if(raycast(origin,ray.map(v=>v/length),length-.025,'camera'))continue;
    return {eye:origin,yaw:front?yaw+Math.PI:yaw,
      pitch:front?-Math.atan2(lift,distance):pitch-Math.atan2(lift*ratio,depth+distance*ratio),
      showAvatar:true,front,ratio};
  }
  return first;
}
// Retract immediately, extend over time to avoid a snap at a doorway.
function trackingCamera(hit,aspect,t){
  const view=cameraMode(),prev=lastBoom;
  const dt=prev&&prev.view===view?t-prev.t:1;
  const limit=dt>=0&&dt<.25?Math.min(1,prev.ratio+dt*2.6):1;
  const wanted=followCamera(hit,aspect);
  const camera=wanted.ratio>limit?followCamera(hit,aspect,limit):wanted;
  lastBoom={view,t,ratio:wanted.showAvatar?Math.min(limit,wanted.ratio):.35};
  return camera;
}
