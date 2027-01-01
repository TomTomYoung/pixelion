'use strict';
// day retains the historical 06:00 origin. The civil date rolls at midnight.
const seasons=['春','夏','秋','冬'],lunarNames=['新月','三日月','上弦','十三夜','満月','十六夜','下弦','有明月'];
const skies={clear:'晴れ',cloud:'曇り',rain:'雨',storm:'嵐',mist:'霧',snow:'雪',dust:'砂嵐',vacuum:'真空',ash:'火山灰'};
const skyHour=()=>Math.round(((day+.25)%1)*24e9)/1e9%24;
const dateSeason=n=>Math.floor(n/3)%4;
const civilTime=h=>[Math.floor((h*60+1e-6)/60)%24,Math.floor(h*60+1e-6)%60].map(v=>String(v).padStart(2,'0')).join(':');
const sunRise=n=>[6,5,6,7][dateSeason(n)];
const daylight=(hour=skyHour(),n=calendar.date)=>hour>=sunRise(n)&&hour<24-sunRise(n);
let calendar,coverCache=new Map(),coverStamp='';
function loadClimate(state){
  calendar={date:Number.isSafeInteger(state?.date)&&state.date>=0&&state.date<1e8?state.date:0,
    override:free&&['clear','cloud','rain','storm','mist','snow'].includes(state?.override)?state.override:''};
  coverCache.clear();coverStamp='';
}
function setHour(hour,skip=false){
  if(skip&&hour<=skyHour()+1e-6)calendar.date++;
  day=((hour+18)%24)/24;
}
function advanceSky(dt){
  if(!settings.cycle)return;
  const hours=dt/25;
  calendar.date+=Math.floor((skyHour()+hours+1e-9)/24);
  day=(day+dt/600)%1;
}
function weatherHash(i,j,s){
  let v=Math.imul(i+3571,2654435761)^Math.imul(j,1597334677)^Math.imul(s,3812015801)^(currentWorld?.seed??37);
  v=Math.imul(v^(v>>>16),2246822507);
  return ((v^(v>>>13))>>>0)/4294967296;
}
function climateAt(x,y,z,n=calendar.date,hour=skyHour()){
  x=Math.floor(x);z=Math.floor(z);
  const season=dateSeason(n),slot=n*8+Math.floor(hour/3),body=planet?.zone(x)||0;
  const east=Math.floor(x/144),south=Math.floor(z/144);
  const gust=weatherHash(slot,body,23),wind=Math.floor(weatherHash(Math.floor(slot/2),body,9)*8);
  const region=body?'':regions[islandAt(x,z)];
  const land=planet&&!body&&outer(x,z)&&planet.contains(x,z)?planet.profile(x,z).kind:'';
  const cold=region==='taiga'||land.includes('氷河'),dry=region==='dune'||land.includes('砂丘');
  const warm=region==='marsh'||land.includes('火山');
  const phase=Math.sin((hour-8)*TAU/24);
  let temp=[16,26,14,1][season]+6*phase-.38*(y-23)+(cold?-13:dry?6:warm?4:0);
  const v=weatherHash(slot,body,41)*.74+weatherHash(slot,east+south*59,13)*.26;
  const wet=[.35,.31,.26,.33][season]+(warm?.12:dry?-.21:0);
  let kind=v<wet*.24?'storm':v<wet?'rain':v<wet+.19?'cloud':v<wet+.31&&hour<10?'mist':'clear';
  // Keep the first morning suitable for construction, including older saves.
  if(!n&&hour>=6&&hour<9)kind='clear';
  if(kind==='rain'||kind==='storm')temp-=4;
  if(temp<=1&&(kind==='rain'||kind==='storm'))kind='snow';
  if(!body&&free&&calendar.override)kind=calendar.override;
  if(body){
    temp=[0,-45,1,-38,63,24,23,28][body]+phase*13-.25*y;
    kind=body===6?(v<.14?'mist':v<.23?'rain':'clear'):body===7?(v<.18?'cloud':'clear'):body===1?'vacuum':body===3?v<.54?'snow':'cloud':body===4?v<.5?'ash':'cloud':
      v<.36?'dust':'clear';
  }
  if(y>=SPACE_Y){kind='vacuum';temp=null;}
  const speed=kind==='vacuum'?0:Math.round(1+gust*5+(['dust','storm'].includes(kind)?11:kind==='rain'?3:0));
  return {kind,temp:temp===null?null:Math.round(temp),wind,speed,season,slot,body,light:daylight(hour,n),
    rain:kind==='rain'||kind==='storm',snow:kind==='snow',hour,date:n};
}
// A horizontal sheet that stops water is a roof. Grilles that pass water
// remain permeable. The return value is the height of the highest cover.
function weatherRoof(x,z){
  const tag=hullRevision+':'+details.rev;
  if(coverStamp!==tag||coverCache.size>8192){coverCache.clear();coverStamp=tag;}
  const k=z*10240+x;
  if(coverCache.has(k))return coverCache.get(k);
  let y=SPACE_Y;
  for(;y>BOTTOM;y--){
    if(surfaceSolid[get(x,y-1,z)]||get(x,y-1,z)===WATER||
       details.panels.size&&!details.allows(gridKey(1,[x,y,z]),'water'))break;
  }
  if(details.panels.size&&!details.allows(gridKey(1,[x,y,z]),'water'))y+=.01;
  coverCache.set(k,y);return y;
}
const exposed=h=>weatherRoof(h.x,h.z)<=h.y+1;
const rainedOn=h=>climateAt(h.x,h.y+1,h.z).rain&&exposed(h);
function climateText(s){
  return skies[s.kind]+(s.temp===null?'':'　'+s.temp+' ℃　'+['北','北東','東','南東','南','南西','西','北西'][s.wind]+'風 '+s.speed+' m/s');
}
function farmClimate(c){
  const s=climateAt(c.x,c.y+1,c.z),open=exposed(c),wet=s.rain&&open;
  const lit=s.light||facesAround.some(([i,j,k])=>lightSource(get(c.x+i,c.y+1+j,c.z+k)));
  const chill=open&&(s.snow||s.temp!==null&&s.temp<0);
  return {wet,chill,lit,open,factor:(lit?1:.5)*(chill?.5:1)};
}
function solarAngle(hour,n){
  const rise=sunRise(n),span=24-2*rise;
  return (hour<rise?(hour-rise)/(2*rise):hour<24-rise?(hour-rise)/span:1+(hour-24+rise)/(2*rise))*Math.PI;
}
