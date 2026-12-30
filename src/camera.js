'use strict';
function look(yaw,pitch){
  return [Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch)];
}
function eyePos(){return [player.x,player.y+(inChair() ? .52 : 1.62),player.z];}
function aim(){return raycast(eyePos(),look(player.yaw,player.pitch));}

// Sweep a small box along the boom, including thin panels which stop people.
// The near plane must stay on the same side of a wall as the player.
function cameraBlocked(p){
  const low=p.map(x=>x-.138),high=p.map(x=>x+.138);
  if(details.blocked(low,high))return true;
  for(let x=Math.floor(low[0]);x<=high[0];x++)
    for(let y=Math.floor(low[1]);y<=high[1];y++)
      for(let z=Math.floor(low[2]);z<=high[2];z++)
        if(solid(get(x,y,z))||get(x,y,z)===WATER)return true;
  return false;
}
function followCamera(hit,aspect=1.78){
  const eye=eyePos(),{yaw,pitch}=player;
  const first={eye,yaw,pitch,showAvatar:false};
  if(!settings.thirdPerson||magnified())return first;
  const forward=look(yaw,pitch),right=look(yaw+Math.PI*.5,0),up=look(yaw,pitch+Math.PI*.5);
  const back=aspect<1?4.45:4.16;
  const depth=hit?.distance??reach;
  // Keep the sight line clear of the head even when looking down at a chest.
  const shoulder=clamp(.58*(1+back/Math.max(depth,.5)),aspect<1?1.24:1.39,2);
  const boom=forward.map((n,i)=>-n*back+right[i]*shoulder+up[i]*.25);
  const steps=Math.ceil(Math.hypot(...boom)/.09);
  const point=n=>eye.map((v,i)=>v+boom[i]*n/steps);
  let room=0;
  while(room<steps&&!cameraBlocked(point(room+1)))room++;

  // The center of both views converges on the same point of the original
  // character ray, so switching never moves the work surface or extends reach.
  const target=eye.map((v,i)=>v+forward[i]*depth);
  for(let s=room;s>=steps*.38;s-=2){
    const ratio=s/steps;
    if(shoulder*ratio*depth/(depth+back*ratio)<.39)break;
    const origin=point(s),ray=target.map((v,i)=>v-origin[i]);
    const length=Math.hypot(...ray),dir=ray.map(v=>v/length);
    // A corner can hide the target even if the boom itself is clear.
    if(raycast(origin,dir,length-.025,'person'))continue;
    return {eye:origin,yaw:Math.atan2(dir[0],-dir[2]),pitch:Math.asin(dir[1]),showAvatar:true};
  }
  return first;
}
