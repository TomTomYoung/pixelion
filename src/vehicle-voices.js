'use strict';
// One second represents one stroke or revolution for the timed layers.
// Longer, asynchronous textures keep the water and wind from pulsing in unison.
function vehicleSample(ctx,name){
  const key='vehicle/'+name;
  if(!effectBuffers.has(key)){
    const seconds=name==='canvas'?5:['wake','road','trail','boards','slipstream','jet','hull'].includes(name)?3:1;
    effectBuffers.set(key,renderLoop(ctx,name,seconds,vehicleTimbre));
  }
  return effectBuffers.get(key);
}
function vehicleTimbre(name,{bed,hum,burst,knock,noise,seconds}){
  function spray(at,span,count,strength){
    for(let j=0;j<count;j++){
      const t=at+Math.random()*span,f=114+Math.random()**2*730;
      const k=strength*(.18+Math.random()**2);
      burst(t,.055,k*.68,3300,true,.0015);
      burst(t,.074+.043*Math.random(),k*.79,f,false,.0013,f*(1.4+Math.random()));
    }
  }
  switch(name){
    case 'hull':
      // Engine mounts transmit the low fundamental and a few resonances.
      hum(49,.129,.27);hum(98,.068,.41);hum(147,.052,.53);hum(196,.038,.24);
      bed(1.15,25,152,7,.27);bed(.38,63,245,17,.34);
      for(let i=0;i<seconds*11;i++)burst(Math.random()*seconds,.28,.157,67+32*noise(),false,.014);
      break;
    case 'jet':
      bed(1.46,28,308,11,.27);bed(.26,334,1600,23,.17);bed(.068,1450,6900);
      hum(75,.096,.9);hum(224,.059,.7);hum(448,.024,.53);hum(895,.011,.35);
      for(let i=0;i<seconds*36;i++){
        const t=Math.random()*seconds;
        burst(t,.18,.79,295+420*Math.random(),true,.007);
        burst(t,.094,.121,79+noise()*23,false,.002,43);
      }break;
    case 'slipstream':
      bed(.87,132,680,2,.26);bed(.29,720,3900,1,.18);bed(.053,1720,6200);
      for(let i=0;i<12;i++)burst(Math.random()*seconds,.73,.61,1510,true,.065);
      break;
    case 'liftoff':
      burst(.012,.91,1.04,48,false,.018,161);
      burst(.054,.9,.84,91,false,.048,272);
      burst(.18,.81,.53,116,false,.073,228);
      burst(.04,.83,2.4,214,true,.045);
      for(const t of [.06,.102,.17,.31])burst(t,.175,.53,108+noise()*36);
      break;
    case 'touchdown':
      burst(.012,.49,1.12,105,false,.003,31);burst(.016,.47,1.75,290,true,.003);
      for(const [t,k] of [[.086,.77],[.157,.42],[.32,.24]]){
        burst(t,.29,k,78,false,.002,42);burst(t,.127,k*.72,185);
        burst(t,.144,k*.94,480,true);
      }
      burst(.12,.81,.29,65,false,.027,43);burst(.18,.62,.185,187,false,.017,78);
      burst(.41,.21,.25,137,false,.002,91);break;
    case 'wake':
      bed(.61,45,445,2,.12);bed(.164,460,3300,3,.16);
      for(let i=0;i<19;i++)burst(Math.random()*seconds,.87,.72,870,true,.043);
      spray(0,seconds,245,.265);break;
    case 'oarLeft':case 'oarRight':{
      // The blade reaches the water just after the catch and
      // leaves it near mid-stroke. The return is nearly silent.
      const t=name==='oarLeft'?.018:.043;
      knock(t,113,.105);
      burst(t,.35,.79,1160,true,.011);
      burst(t+.05,.62,1.46,320,true,.048);
      burst(t+.22,.38,.67,1180,true,.065);
      burst(t+.41,.31,.77,2670,true,.016);
      spray(t,.34,29,.49);spray(t+.42,.38,23,.34);
      burst(t+.69,.16,.095,166,false,.002,275);break;
    }
    case 'canvas':
      bed(.94,42,360,1,.26);bed(.112,720,3400,2,.26);
      for(let i=0;i<13;i++){
        const t=(i+.5*noise()+.5)*seconds/13;
        // Broad cloth snaps followed by shorter ripples along the hem.
        for(let j=0;j<4;j++){
          const s=t+j*.054+.009*noise();
          burst(s,.14,1.72-j*.27,245+110*Math.random(),true,.003);
          burst(s,.09,.31-j*.056,151+42*noise(),false,.002,60);
          burst(s,.083,.31-j*.051,1830,true,.002);
        }
      }break;
    case 'exhaust':
      bed(.72,37,265,2,.24);
      for(const t of [0,.5]){
        burst(t,.49,1.28,530,true,.016);burst(t+.019,.37,.54,3740,true,.024);
        burst(t,.38,.24,75);knock(t+.014,146,.38);knock(t+.39,245,.18);
      }break;
    case 'paddles':
      for(let i=0;i<8;i++){
        const t=i/8;
        burst(t,.23,.99,1300,true,.009);burst(t+.018,.155,.51,4720,true,.013);
        spray(t,.09,10,.17);
      }break;
    case 'marineMotor':
      hum(62,.11,.16);hum(124,.059,.21);hum(186,.031,.24);hum(496,.012,.14);
      bed(.43,37,451,31,.63);bed(.055,520,2500,62,.37);break;
    case 'propeller':
      bed(.85,48,327,3,.56);bed(.21,230,2100,3,.39);
      spray(0,1,64,.187);break;
    case 'axle':
      knock(.02,87,.53);knock(.47,121,.37);
      burst(.03,.23,.45,63,false,.002,41);burst(.48,.17,.28,72);
      burst(.12,.48,.27,104,false,.025,168);burst(.16,.32,.14,208,false,.026,290);
      burst(.13,.35,.36,1000,true,.04);burst(.59,.24,.38,620,true,.018);break;
    case 'trail':case 'boards':case 'road':{
      const soft=name==='trail',wood=name==='boards';
      bed(.82,30,soft?320:460,3,.21);bed(soft?.22:.089,860,3520,4,.24);
      for(let i=0;i<seconds*10;i++){
        const t=(i+.37*noise()+.4)/10;
        if(soft)burst(t,.16,.65,980,true,.016);
        else if(wood){
          knock(t,168+21*noise(),i%3?.18:.61);
          if(i%3===0)burst(t,.128,.74,161+21*noise(),false,.001,122);
        }
        else{
          knock(t,296+97*noise(),.77+.21*noise());burst(t,.105,.47,83+19*noise());
        }
      }break;
    }
    default:throw new Error('Unknown vehicle sound '+name);
  }
}
