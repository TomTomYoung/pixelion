'use strict';
// Only the blower is looped. The other samples end on their own, including
// when the hatch is operated from the ship panel with the game clock paused.
function cabinSample(ctx,name){
  const key='cabin/'+name;
  if(!effectBuffers.has(key)){
    const seconds=name==='blower'?3:name==='leak'?2:1;
    effectBuffers.set(key,renderLoop(ctx,name,seconds,cabinTimbre));
  }
  return effectBuffers.get(key);
}
function cabinTimbre(name,{bed,hum,burst,knock}){
  switch(name){
    case 'blower':
      hum(91,.069,.18);hum(182,.03,.12);hum(455,.012,.23);
      bed(.73,89,464,13,.16);bed(.143,580,2630,1,.09);
      bed(.033,1940,6210,13,.24);
      break;
    case 'hatchOpen':
    case 'hatchClose':{
      const open=name==='hatchOpen';
      // Lock bolts, the sliding leaf, then the stop or the latch.
      knock(.006,open?417:210,open?.86:.41);
      if(open)knock(.057,281,.55);
      burst(.047,.32,.42,open?135:318,false,.03,open?402:105);
      burst(.037,.38,.84,1070,true,.025);
      for(let j=0;j<7;j++)burst(.073+j*.028,.08,.29,3430,true,.005);
      knock(.276,open?213:136,open?.56:1.16);
      burst(.277,.28,open?.29:.74,open?122:89,false,.001,59);
      if(!open){knock(.343,382,.73);knock(.39,542,.47);}
      break;
    }
    case 'leak':
      burst(.127,1.86,.91,7300,true,.042);
      burst(.111,1.58,.98,2410,true,.029);
      burst(.096,.62,1.14,550,true,.022);
      burst(.136,1.79,.122,1920,false,.067,526);
      burst(.19,1.79,.107,1030,false,.18,360);
      break;
    case 'oxygen':
      for(const t of [.013,.218]){
        burst(t,.241,.69,972,false,.007);
        burst(t,.15,.17,1944,false,.006);
      }break;
    case 'power':
      burst(.012,.63,.78,494,false,.011,258);
      burst(.012,.45,.19,988,false,.009,652);break;
    default:throw new Error('Unknown cabin sound '+name);
  }
}
