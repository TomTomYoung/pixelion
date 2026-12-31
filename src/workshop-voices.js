'use strict';
// Mono textures and independent revolution loops share the game SE cache.
// All bursts wrap through the end of the buffer, including their decay.
function workshopSample(ctx,name){
  const key='workshop/'+name;
  if(!effectBuffers.has(key))effectBuffers.set(key,makeWorkshopSound(ctx,name));
  return effectBuffers.get(key);
}
function makeWorkshopSound(ctx,name){
  return renderLoop(ctx,name,name==='embers'?5:name==='draft'?3:1,workshopTimbre);
}
// Shared by stationary machines and moving vehicles.
function renderLoop(ctx,name,seconds,write){
  const rate=24000;
  const n=seconds*rate,buffer=ctx.createBuffer(1,n,rate),out=buffer.getChannelData(0);
  const noise=()=>Math.random()*2-1;
  // Filter the last section first so both filter states are continuous at the seam.
  function bed(level,low,high,pulse=0,depth=0){
    const samples=new Float32Array(n);
    for(let i=0;i<n;i++)samples[i]=noise();
    const a=1-Math.exp(-TAU*low/rate),b=1-Math.exp(-TAU*high/rate);
    let bass=0,treble=0;
    for(let i=-1800;i<n;i++){
      const value=samples[i<0?n+i:i];
      bass+=a*(value-bass);treble+=b*(value-treble);
      if(i>=0)out[i]+=level*(treble-bass)*(pulse?1+depth*Math.sin(TAU*pulse*i/rate):1);
    }
  }
  function hum(hz,level,flutter=0){
    for(let i=0;i<n;i++){
      const t=TAU*i/rate;
      out[i]+=level*Math.sin(hz*t+flutter*Math.sin(t*3));
    }
  }
  function burst(at,seconds,level,hz,grain=false,rise=.0007,endHz=hz){
    const first=Math.round(at*rate),len=Math.ceil(seconds*rate),fall=Math.exp(-5/len);
    const alpha=1-Math.exp(-TAU*hz/rate),attack=Math.exp(-1/(rise*rate));
    let env=level,edge=1,filtered=0;
    for(let j=0;j<len;j++){
      filtered+=alpha*(noise()-filtered);
      const sample=grain?filtered:Math.sin(TAU*(hz+(endHz-hz)*j/(2*len))*j/rate);
      out[(first+j)%n]+=env*(1-edge)*sample*Math.min(1,(len-j)/48);
      env*=fall;edge*=attack;
    }
  }
  function knock(at,hz,strength){
    burst(at,.044,strength,3820,true,.00032);
    burst(at,.093,strength*.48,hz);
    burst(at+.002,.083,strength*.24,hz*2.31);
  }
  write(name,{bed,hum,burst,knock,noise,seconds});
  let peak=.001;
  for(let i=0;i<n;i++)peak=Math.max(peak,Math.abs(out[i]));
  for(let i=0;i<n;i++)out[i]/=peak;
  return buffer;
}
function workshopTimbre(name,{bed,hum,burst,knock,noise,seconds}){
  switch(name){
    case 'embers':case 'draft':{
      const open=name==='embers';
      bed(open?.53:1.18,37,open?470:310,2,.11);
      bed(open?.064:.078,700,5200,1,.15);
      for(let i=0;i<seconds*(open?24:5);i++){
        const t=Math.random()*seconds,level=(open?.56:.21)*(.22+Math.random()**3);
        burst(t,.018+Math.random()*.068,level,1150+Math.random()*7200,true,.00024);
        if(i%4===0)burst(t+.012,.065,level*.58,220+Math.random()*660);
      }
      for(let i=0;i<seconds*4;i++)burst(Math.random()*seconds,.64,.66,230+Math.random()*570,true,.048);
      break;
    }
    case 'arc':
      hum(100,.073);hum(200,.032);bed(.28,530,6200,100,.48);
      for(let i=0;i<29;i++)burst(Math.random(),.073,.36,6400,true);break;
    case 'bearing':bed(.56,68,670,4,.19);hum(107,.063,.31);hum(226,.022,.21);break;
    case 'motor':hum(91,.11,.16);hum(182,.051);hum(461,.022,.23);bed(.37,42,1310,6,.28);break;
    case 'saw':bed(.44,440,4800,39,.65);hum(166,.126,.47);hum(665,.044,.89);break;
    case 'grind':
      bed(.66,80,940,2,.29);bed(.11,800,3600,11,.36);hum(77,.124,.59);
      for(let i=0;i<26;i++){
        const at=i/26+.018*Math.random();
        burst(at,.085,.43,1720,true);burst(at,.06,.13,279+noise()*72);
      }break;
    case 'fan':bed(.85,46,716,4,.39);bed(.12,650,2240,4,.42);break;
    case 'water':
      bed(.47,195,1660,4,.41);
      for(let i=0;i<18;i++)burst(Math.random(),.123,.095,320+Math.random()*1200,false,.008);break;
    case 'steam':
      for(const t of [0,.5]){
        burst(t,.51,1,1360,true,.033);burst(t,.46,.68,5100,true,.024);
        knock(t,157,.27);
      }break;
    case 'bellows':
      burst(.04,.89,1,1160,true,.086);burst(.25,.6,.44,2500,true,.051);knock(.52,251,.13);break;
    case 'piston':
      knock(0,185,.82);knock(.5,275,.54);
      for(const t of [.12,.62])burst(t,.55,.57,840,true,.045);break;
    case 'loom':knock(0,337,.62);knock(.13,542,.45);knock(.5,284,.72);knock(.66,412,.42);break;
    case 'hammer':
      burst(0,.24,.89,92);knock(0,429,1.28);
      burst(0,.1,1.1,6100,true,.00021);
      burst(.002,.53,.63,1275);burst(.004,.45,.37,2091);burst(.031,.19,.31,2995,true);
      burst(.002,.46,.34,1311);burst(.003,.65,.26,3458);break;
    default:{
      if(!name.startsWith('teeth'))throw new Error('Unknown workshop sound '+name);
      const count=Number(name.slice(5));
      for(let i=0;i<count;i++){
        const t=i/count,f=680+70*noise(),k=.74+.21*noise();
        burst(t,.022,k,3800,true,.00023);burst(t,.027,k*.31,f);
        burst(t+.001,.038,k*.25,2.13*f);burst(t,.038,k*.19,3.78*f);
      }
    }
  }
}
