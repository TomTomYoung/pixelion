'use strict';
// A chair still occupies its voxel. Keep the standing collision body above it
// and change the pose/eye height until the player moves or stands up.
let seated=null;
function saveInterior(){
  const rows=[];
  for(const d of devices.values())if(isFurniture(d.id)&&d.turn)rows.push([d.key,d.turn]);
  return rows;
}
function loadInterior(rows){
  if(!Array.isArray(rows))return;
  for(const row of rows){
    const d=Array.isArray(row)&&devices.get(row[0]);
    if(d&&isFurniture(d.id)&&[1,2,3].includes(row[1]))d.turn=row[1];
  }
}
function inChair(){
  return !!seated&&devices.get(seated.key)===seated&&seated.id===CHAIR&&
    player.x===seated.x+.5&&player.y===seated.y+1&&player.z===seated.z+.5;
}
function sitDown(d){
  if(!d||d.id!==CHAIR||vessel?.flying)return '椅子を確認してください';
  const x=d.x+.5,y=d.y+1,z=d.z+.5;
  if(Math.hypot(player.x-x,player.z-z)>1.7||Math.abs(player.y-d.y)>1.05)return '椅子の隣まで近づいてください';
  const acrossPanel=details.blocked([Math.min(x,player.x)-radius,player.y+.01,Math.min(z,player.z)-radius],
    [Math.max(x,player.x)+radius,player.y+bodyHeight,Math.max(z,player.z)+radius]);
  if(acrossPanel||collides(x,y,z)||!clearSight(eyePos(),[x,y+.28,z],'person')||
    takenNode([d.x,y,d.z])||occupiedByStock([d.x,y,d.z]))return '椅子の上と周囲を空けてください';
  d.turn??=0;seated=d;
  Object.assign(player,{x,y,z,vy:0,fly:false,grounded:true,yaw:(d.turn+2)*Math.PI/2,pitch:-.08});
  return '';
}
function byTable(){
  for(const d of devices.values())if(d.id===TABLE&&Math.hypot(player.x-d.x-.5,player.z-d.z-.5,player.y-d.y)<2.5&&
    clearSight(eyePos(),[d.x+.5,d.y+1.04,d.z+.5],'person'))return true;
  return false;
}
function restUntilMorning(){
  setHour(7,true); // The clock adds six hours. Sleeping does not advance production queues.
}
function bedEnds(d){
  const adjoining=v=>{
    const p=buildOffset([d.x,d.y,d.z],d.turn||0,0,v);
    const other=inside(...p)&&devices.get(index(...p));
    return other?.id===BED&&(other.turn||0)===(d.turn||0);
  };
  return [!adjoining(1),!adjoining(-1)];
}
// One set of boxes for the isometric construction preview and the world model.
// Local +Z is the front of a cabinet. Its contents travel with the chest map.
function furnitureBoxes(id,ends=[true,true],goods=[]){
  const a=[],box=(...args)=>a.push(args),dark='#733b29',oak='#b56035',honey='#e19b55',cream='#fff1cf',brass='#ffc64e';
  const legs=(reach,height)=>{
    for(const x of [-reach,reach])for(const z of [-reach,reach])box(x,height/2,z,.095,height,.095,dark);
  };
  if(id===ART_FRAME){
    box(0,.5,0,.99,.99,.104,dark);
    for(const s of [-1,1]){
      box(s*.46,.5,.061,.072,.99,.056,honey);
      box(0,.5+s*.46,.061,.858,.072,.056,oak);
    }
    box(0,.5,.06,.855,.855,.032,brass);
    box(0,.5,.079,.813,.813,.012,artColors[0]);
  }else if(id===DRESS_MIRROR){
    box(0,.45,0,.68,.88,.11,dark);box(0,.515,.061,.61,.82,.033,brass);
    box(0,.515,.083,.54,.75,.024,'#7cbbd5');
    for(const i of [-1,1]){
      box(i*.252,.073,0,.12,.145,.5,honey);
      box(i*.32,.51,.066,.06,.81,.065,oak);
    }
    for(let j=0;j<5;j++)box(-.16+j*.071,.57+j*.057,.099,.074,.045,.01,'#d1f6ff');
    box(0,.958,0,.266,.071,.15,honey);
  }else if(id===PLAY_BOARD){
    legs(.32,.48);box(0,.5,0,.94,.15,.94,honey);box(0,.58,0,.888,.03,.888,'#233756');
    for(let i=0;i<16;i++)box((i%4-1.5)*.21,.61,((i>>2)-1.5)*.21,.186,.04,.186,i%3?'#ffda78':'#5b6c95');
  }else if(id===TEA_TRAY){
    legs(.32,.42);
    box(0,.43,0,.95,.09,.81,'#832b2c');
    box(0,.48,0,.89,.035,.75,'#bf4834');
    for(const z of [-.39,.39])box(0,.51,z,.96,.07,.05,brass);
    box(-.23,.6,0,.26,.21,.26,cream);box(-.23,.708,0,.213,.01,.213,'#78963b');
    box(-.23,.57,0,.264,.035,.264,'#45938a');
    box(.195,.53,0,.4,.049,.36,'#86d3b6');
    for(const z of [-.08,.08]){
      box(.2,.62,z,.24,.13,.137,'#ffcb68');box(.2,.694,z,.24,.026,.137,'#a94f22');
    }
  }else if(id===CHAIR){
    legs(.263,.38);box(0,.343,0,.65,.087,.7,oak);
    box(0,.398,0,.634,.055,.62,'#e4a655');
    for(const x of [-.267,0,.267])box(x,.65,-.31,.076,.57,.079,dark);
    box(0,.893,-.31,.667,.155,.112,honey);
    box(0,.89,-.248,.14,.037,.02,brass);
  }else if(id===TABLE){
    legs(.369,.815);
    box(0,.782,0,.845,.116,.845,dark);
    for(let j=-2;j<=2;j++)box(0,.878,j*.194,.98,.113,.19,j%2?oak:honey);
    box(0,.945,0,.334,.018,.99,'#b93431');
    for(const z of [-.44,.44]){
      box(0,.958,z,.34,.013,.037,cream);
      box(0,.826,z/.44*.49,.334,.244,.019,'#b93431');
      box(0,.741,z/.44*.501,.334,.023,.012,cream);
    }
  }else if(id===BED){
    legs(.377,.24);box(0,.23,0,.911,.14,1,dark);
    box(0,.349,0,.871,.11,1,cream);
    box(0,.445,0,.91,.098,1,'#248387');
    for(const x of [-.383,.383])box(x,.496,0,.047,.013,1,'#97ddd0');
    if(ends[0]){
      box(0,.52,-.451,.964,.561,.079,oak);
      box(0,.792,-.451,.967,.061,.095,honey);
      box(0,.539,-.19,.638,.128,.343,cream);
      box(0,.501,.05,.915,.021,.069,'#80ccbd');
    }
    if(ends[1])box(0,.536,.439,.959,.196,.091,oak);
  }else{
    box(0,.515,-.305,.898,.864,.075,dark);
    for(const x of [-.41,.41])box(x,.48,0,.087,.96,.687,oak);
    box(0,.94,0,.961,.092,.746,honey);
    for(let i=0;i<3;i++){
      const y=.085+.278*i;
      box(0,y,0,.882,.049,.662,honey);
      if(id===DRESSER){
        box(0,y+.145,.037,.724,.228,.632,i%2?oak:'#94472a');
        box(0,y+.16,.377,.207,.049,.065,brass);
      }else if(goods[i]){
        const item=goods[i];
        box(-.095,y+.142,.105,.229,.222,.229,materials[item][1],item);
        box(.126,y+.138,.081,.146,.211,.174,materials[item][1],item);
      }
    }
  }
  return a;
}
function furnitureArt(g,d){
  const goods=d.id===SHELF?itemIds.filter(id=>chests.get(d.key)?.[id]).slice(0,3):[];
  const [dx]=buildDirections[d.turn||0],p=[d.x+.5,d.y,d.z+.5];
  if(d.id===ART_FRAME&&d.paint){
    const unit=.81/artSize;
    artworkRuns(d.paint,(x,y,w,color)=>{
      const points=corners.map(([a,b])=>buildOffset(p,d.turn||0,
        -.405+(x+(a>0?w:0))*unit,-.087,.905-(y+(b>0?0:1))*unit));
      g.quad(points,flat,rgb(color));
    });
  }
  for(const [x,y,z,w,h,l,c,item] of furnitureBoxes(d.id,d.id===BED?bedEnds(d):undefined,goods)){
    const center=buildOffset(p,d.turn||0,x,-z,y),size=dx?[l,h,w]:[w,h,l];
    if(!item||!solid(item)){g.cuboid(...center,...size,c);continue;}
    faces.forEach(([n,u,v,f],k)=>{
      const points=corners.map(([a,b])=>center.map((q,i)=>q+size[i]*.5*(n[i]+u[i]*a+v[i]*b)));
      g.quad(points,tileFor(item,k),[f,f,f]);
    });
  }
}
