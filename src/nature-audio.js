'use strict';
// Short, original field effects. The game caches these at 24 kHz, independent
// of the output device. Only the two stationary noise beds run in a loop.
function makeNatureSound(ctx,name,variant=0){
  const rate=24000,noise=()=>Math.random()*2-1;
  const seconds={wind:4.3,rain:6.7,thunder:5.8,bird:1.25,gull:1.9,owl:2.3,
    cicada:2.4,cricket:1.24,bellbug:1.45,frog:1.5};
  const n=Math.ceil(seconds[name]*rate);
  const buffer=ctx.createBuffer(name==='rain'?2:1,n,rate),out=buffer.getChannelData(0);
  if(name==='wind'){
    for(let i=0;i<n;i++)out[i]=noise();
    return buffer;
  }
  if(name==='rain'){
    // Diffuse patter plus separate nearby drops. Wrap the tails across the seam.
    const right=buffer.getChannelData(1);
    for(let i=0;i<n;i++){
      const shared=noise()*.13;
      out[i]=shared+noise()*.16;right[i]=shared+noise()*.16;
    }
    for(let k=0;k<1200;k++){
      const start=Math.floor(Math.random()*n),pan=noise()*.68;
      const size=Math.random()**4,level=.06+.34*size;
      const f=TAU*(3450-2600*size+noise()*285)/rate;
      let low=0,envelope=level;
      for(let j=0;j<690;j++){
        const i=(start+j)%n;
        low+=.5*(noise()-low);
        const tap=(low+.43*Math.sin(f*j*(1+j*.0007)))*envelope;
        envelope*=.9925;
        out[i]+=tap*(1-pan);right[i]+=tap*(1+pan);
      }
    }
    // Overlapping close drops can briefly sum above full scale.
    for(let i=0;i<n;i++){
      const peak=Math.max(1,Math.abs(out[i]),Math.abs(right[i]));
      out[i]/=peak;right[i]/=peak;
    }
    return buffer;
  }
  if(name==='thunder'){
    // One sharp front and reflected rolls, progressively lower and farther away.
    for(let k=0;k<13;k++){
      const start=k?Math.floor(rate*(.08+k*.23+noise()*.11)):0;
      const length=Math.min(n-start,Math.floor(rate*(k?2.8:.86)));
      const sharp=k===0&&!variant,level=k?(.55+Math.random()*.6)/(1+k*.19):1;
      const cutoff=TAU*(k?110+Math.random()*110:variant?235:510)/rate;
      const decay=Math.exp(-5/length),rise=Math.exp(-1/(k?1700:variant?800:62));
      let low=0,body=0,dc=0,tail=level,attack=1,crack=sharp?.093:0;
      for(let j=0;j<length;j++){
        const white=noise();
        low+=(white-low)*cutoff;body+=(low-body)*cutoff;
        dc+=(body-dc)*.009;
        out[start+j]+=tail*(1-attack)*(body-dc+crack*white)*Math.min(1,(length-j)/400);
        tail*=decay;attack*=rise;crack*=.99882;
      }
    }
  }else{
    // Sweep a fundamental and a weaker harmonic. The bow of the sweep,
    // vibrato, breath noise and short amplitude pulses distinguish the calls.
    function call(at,duration,volume,from,to,bow,vibrato=0,hz=0,breath=.05,pulse=0){
      const start=Math.round(at*rate),count=Math.round(duration*rate);
      let phase=0;
      for(let i=0;i<count;i++){
        const u=i/count,t=i/rate,arch=4*u*(1-u);
        const trill=Math.sin(TAU*hz*t);
        phase+=TAU*(from+(to-from)*u+bow*arch+vibrato*trill)/rate;
        const envelope=Math.min(1,12*u,7*(1-u))*Math.sqrt(arch);
        const tremolo=pulse?.58+.42*Math.sin(TAU*pulse*t+.8*trill):1;
        const tone=Math.sin(phase)+.13*Math.sin(2*phase)+breath*noise();
        out[start+i]+=volume*envelope*tremolo*tone;
      }
    }
    if(name==='bird'){
      const f=[2450,1780,3170][variant];
      call(0,.119,1,f,f*.68,650,64,29);
      call(.159,.082,.74,f*.83,f*1.3,170,45,34);
      for(let i=0;i<=variant;i++)call(.39+i*.114,.093,.81-i*.12,f*1.24,f*.89,366,112,30);
      if(!variant)call(.69,.19,.58,2220,1460,810,158,33);
    }else if(name==='gull'){
      for(const [t,d] of [[0,.61],[.73,.29],[1.14,.44]]){
        call(t,d,.85,986,584,263,51,47,.18,81);
        call(t,d,.59,1958,1167,560,95,47,.08);
        call(t,d,.29,2970,1725,751,86,51,.06);
      }
    }else if(name==='owl'){
      call(0,.42,.82,346,312,108,5,8);
      call(.89,.18,.53,311,380,38);
      call(1.12,.91,1,346,279,68,6,12);
    }else if(name==='frog'){
      for(const t of [0,.37,.89]){
        for(let i=0;i<7;i++){
          const f=344-11*i;
          call(t+i*.035,.033,1,f,1.2*f,32,19,38,.12);
          call(t+i*.035,.031,.71,2*f,2.3*f,57,22,38,.12);
        }
      }
    }else if(name==='cicada'){
      for(let k=0;k<6;k++){
        const f=3340+noise()*760;
        call(.12*Math.random(),2.18,.25,f,f*.93,317,90,5+noise(),.22,84+noise()*13);
      }
      for(let i=0;i<n;i++){
        const t=i/rate;
        if(t>.68)out[i]*=.64+.36*Math.cos(TAU*4*(t-.68));
      }
    }else if(name==='cricket'){
      for(const t of [0,.39,.81])for(let i=0;i<5;i++)
        call(t+.035*i,.024,1,4140,3840,103,45,22);
    }else if(name==='bellbug'){
      for(const t of [0,.65])call(t,.56,.87,4430,4110,56,57,20,.07,46);
    }
  }
  let peak=.001;
  for(let i=0;i<n;i++)peak=Math.max(peak,Math.abs(out[i]));
  for(let i=0;i<n;i++)out[i]/=peak;
  return buffer;
}
