'use strict';
// Each voice is a short mono sample synthesized on first use.
// The positional mixer handles distance, direction and occlusion at playback.
function makeCreatureVoice(ctx,name){
  if(name==='bird'||name==='frog')return makeNatureSound(ctx,name,name==='bird'?1:0);
  const rate=24000,noise=()=>2*Math.random()-1;
  const samples=new Float32Array(2*rate);
  let end=0;
  // A gliding source with vibrato and breath, plus a resonant vocal tract.
  // With no fundamental the same resonator shapes a hiss, wing or footfall.
  function sound(at,seconds,volume,from,to,bend,formant,air=0,wobble=0,hz=0,pulse=0){
    const start=Math.round(at*rate),n=Math.round(seconds*rate);
    const radius=Math.exp(-Math.PI*(formant*.24+85)/rate);
    const c=2*radius*Math.cos(TAU*formant/rate);
    const throat=from&&air>.08&&from<1000;
    let phase=0,old=0,last=0,jitter=0;
    for(let i=0;i<n;i++){
      const u=i/n,t=i/rate,arch=4*u*(1-u);
      const vibrato=wobble*Math.sin(TAU*hz*t);
      const f=from+(to-from)*u+bend*arch+vibrato;
      // Irregular pulses supply rich harmonics for mammalian calls. Keep
      // the smoother source for whistles, howls and crystal resonances.
      const breath=noise();
      jitter+=.018*(breath-jitter);
      phase+=TAU*f/rate*(1+(throat?.33:.04)*jitter);
      const voice=throat?.68*Math.sin(phase)/(1.03-.956*Math.cos(phase)):
        from?Math.sin(phase)+.28*Math.sin(phase*2)+.13*Math.sin(phase*3):0;
      const airFlow=voice+air*breath;
      const resonant=(1-radius)*airFlow+c*last-radius*radius*old;
      old=last;last=resonant;
      const shape=Math.min(1,18*u,9*(1-u))*(from?Math.sqrt(arch):Math.exp(-3*u));
      const tremolo=pulse?.67+.33*Math.cos(TAU*pulse*t):1;
      samples[start+i]+=volume*shape*tremolo*(resonant+(throat?.17:.38)*voice);
    }
    end=Math.max(end,start+n);
  }
  const rustle=(at,len,level,band)=>sound(at,len,level,0,0,0,band,1);
  const chirp=(at,len,level,a,b,curve=0)=>sound(at,len,level,a,b,curve,a,.03);
  switch(name){
    case 'moo':
      sound(0,.35,.62,92,119,8,239,.14,2,5);
      sound(.18,1.26,1,118,79,30,426,.37,2,5);
      sound(.43,.95,.21,266,172,29,721,.21,4,5);break;
    case 'bleat':
      sound(0,.88,1,242,206,49,728,.51,17,12,12);
      sound(.04,.73,.23,496,404,86,1310,.42,33,12,12);break;
    case 'stag':
      sound(0,.82,.76,525,810,360,1430,.44,19,8);
      sound(.75,.29,.54,820,487,-87,1140,.49,24,14);break;
    case 'grunt':case 'oink':
      for(const t of [0,.29]){
        sound(t,.23,1,128,79,48,590,.8,16,37,32);
        rustle(t,.21,.5,1180);
      }
      if(name==='oink')sound(.61,.32,.96,417,266,331,1450,.41,53,26);break;
    case 'howl':
      sound(0,1.78,1,237,287,192,635,.078,8,4);
      sound(.09,1.62,.35,526,582,335,1020,.072,11,4);
      rustle(1.52,.34,.42,740);break;
    case 'neigh':
      sound(0,.54,.8,326,818,150,1270,.34,12,8);
      sound(.45,.98,1,844,167,-99,1260,.4,62,10,10);
      rustle(1.28,.31,.67,790);break;
    case 'bark':case 'yip':
      for(const t of [0,.38]){
        sound(t,.21,1,270,103,168,789,.68,19,38,51);
        rustle(t,.16,.48,521);
      }
      if(name==='yip')sound(.66,.32,.8,621,388,320,1420,.44,25,16);break;
    case 'cluck':
      for(const t of [0,.19,.36,.65])sound(t,t===.65?.27:.13,1,643,316,91,1320,.28,21,39);break;
    case 'snuffle':rustle(0,.32,1,1080);rustle(.37,.19,.7,1570);break;
    case 'pip':chirp(0,.1,.8,1260,2010,311);chirp(.13,.093,1,1750,1020,268);break;
    case 'bill':sound(0,.31,1,176,110,21,518,.77,15,32,23);break;
    case 'click':
      for(const t of [0,.09,.17,.39]){rustle(t,.07,.56,2600);chirp(t,.034,.4,1200,420);}break;
    case 'slime':
      for(const [t,f] of [[0,255],[.15,425],[.23,210],[.51,606]])chirp(t,.132,1,f,f*2.46,-45);
      rustle(0,.28,.48,960);break;
    case 'beetle':
      sound(0,.57,.83,132,93,94,1340,1,35,57,83);
      for(const t of [.47,.56,.63])rustle(t,.085,2,2400);break;
    case 'bat':
      for(const t of [0,.12,.35])sound(t,.1,.84,3280,1080,380,3070,.23,137,44);break;
    case 'snarl':case 'dragon':
      sound(0,.87,1,104,54,42,408,.9,18,29,37);
      sound(.09,.76,.72,183,66,73,808,1,32,47,25);
      if(name==='dragon'){
        sound(.28,1.21,.98,277,102,220,1036,.82,31,21,29);
        rustle(.81,.95,1.1,351);
      }break;
    case 'crystal':
      for(const f of [705,1181,1897,2781])chirp(0,.89,700/f,f,f*.992,7);
      rustle(0,.1,.62,4300);break;
    case 'root':
      rustle(0,.72,1,1880);sound(.11,.66,.79,136,357,-67,678,.4,39,17,19);break;
    case 'wisp':
      sound(0,1.39,1,503,298,197,812,.22,11,7);
      sound(.07,1.28,.7,512,301,192,835,.22,9,7);break;
    case 'boulder':
      for(let i=0;i<6;i++)sound(.107*i,.37,1,82+i*8,39,5,255,1.2,11,26,41);break;
    case 'spider':
      rustle(0,.71,1,3700);
      for(let i=0;i<8;i++)chirp(.18+i*.048,.04,.46,1150-i*49,578);break;
    case 'hoof':
      for(const t of [0,.068]){
        rustle(t,.051,1.12,714);rustle(t,.023,.82,2070);
        chirp(t,.028,.125,t?613:498,t?561:449);
        rustle(t+.01,.075,.62,259);
      }break;
    case 'skitter':
      for(const t of [0,.046,.085])rustle(t,.043,1,2380);break;
    case 'plop':chirp(0,.095,1,116,58);chirp(.025,.089,.6,240,515);rustle(0,.13,1,904);break;
    case 'thud':chirp(0,.16,.81,119,36);rustle(0,.21,1,574);rustle(.045,.13,.48,2109);break;
    case 'flap':rustle(0,.21,.94,480);rustle(.054,.19,.42,1812);break;
    case 'drift':rustle(0,.42,1,647);rustle(.11,.32,.58,950);break;
    case 'pat':rustle(0,.125,1,950);chirp(.008,.078,.22,169,84);break;
    default:throw new Error('Unknown creature voice '+name);
  }
  const buffer=ctx.createBuffer(1,end,rate),out=buffer.getChannelData(0);
  let peak=.001;
  for(let i=0;i<end;i++)peak=Math.max(peak,Math.abs(samples[i]));
  for(let i=0;i<end;i++)out[i]=samples[i]/peak;
  return buffer;
}
