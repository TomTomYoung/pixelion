'use strict';
function skyWatch(){
  const s=climateAt(player.x,player.y,player.z);
  const stamp=[civilTime(s.hour),s.kind,s.light,s.season].join('/');
  if($('watch').dataset.stamp===stamp)return;
  $('watch').dataset.stamp=stamp;$('time').textContent=civilTime(s.hour);
  $('weather').innerHTML=icon(s.light?'sun':'moon');
  $('skyKind').textContent=seasons[s.season]+' ・ '+skies[s.kind];
}
function openSky(at=player){
  if(mode!=='sky')showPage('sky');
  const root=$('sky'),s=climateAt(at.x,at.y,at.z),n=s.date;
  const rise=sunRise(n),body=planet?.bodies[s.body]?.name||'出発群島';
  root.innerHTML='<article id="skyCard"><strong></strong><p></p><div class="sunPath"><i></i></div><small></small></article>'+
    '<b>この地点の予報</b><div id="outlook"></div><p class="note" id="skyTip"></p>';
  root.querySelector('strong').textContent=body+'　'+seasons[s.season]+' '+(n%3+1)+'日目　'+civilTime(s.hour);
  const card=$('skyCard');
  card.className=s.light?'lightSky':'nightSky';
  card.querySelector('p').textContent=climateText(s);
  card.querySelector('small').textContent='日の出 '+civilTime(rise)+'　日没 '+civilTime(24-rise)+(s.body?'':'　'+lunarNames[n%8]);
  const track=card.querySelector('.sunPath');
  track.style.setProperty('--rise',rise/24*100+'%');track.firstChild.style.left=s.hour/24*100+'%';
  for(let i=1;i<=4;i++){
    const t=(Math.floor(s.hour/3)+i)*3,h=t%24,f=climateAt(at.x,at.y,at.z,n+Math.floor(t/24),h);
    const row=document.createElement('div');
    for(const v of [(t>=24?'翌 ':'')+h+'時',skies[f.kind],f.temp===null?'—':f.temp+'°']){
      const e=document.createElement('span');e.textContent=v;row.append(e);
    }
    $('outlook').append(row);
  }
  $('skyTip').textContent=(settings.cycle?'1日は10分、1季は3日。':'時刻と予報は停止中。')+
    (s.body?'天体ごとに空模様や気温が異なります。':'雨は露天の畑を潤し、延焼中の木を消火します。雪や氷点下では屋根、夜は作物のそばの照明が役立ちます。');
  if(typeof fieldGuide==='function')fieldGuide(root,s);
  if(free&&!s.body&&at.y<SPACE_Y){
    const tools=document.createElement('div');tools.id='skyLab';
    tools.innerHTML='<b>クリエイトの環境設定</b><label>季節<select id="setSeason"></select></label>'+
      '<label>時刻<select id="setHour"></select></label><label>天気<select id="setWeather"></select></label>'+
      '<button class="primary" id="applySky">この条件で遊ぶ</button>';
    root.append(tools);
    seasons.forEach((text,i)=>$('setSeason').add(new Option(text,i,false,i===s.season)));
    $('setHour').add(new Option('現在の時刻',''));
    for(let h=0;h<24;h++)$('setHour').add(new Option(civilTime(h),h));
    for(const k of ['','clear','cloud','rain','storm','snow','mist'])
      $('setWeather').add(new Option(skies[k]||'自動',k,false,k===calendar.override));
    $('applySky').onclick=()=>{
      if(!free)return;
      calendar.date=Math.floor(n/12)*12+(+$('setSeason').value)*3+n%3;
      if($('setHour').value!=='')setHour(+$('setHour').value);
      calendar.override=$('setWeather').value;skyWatch();storeGame();start();
    };
  }
}
$('watch').onclick=$('skyButton').onclick=()=>openSky();
// Deterministic 3D fall paths around the observer. Each flake is clipped
// against its own column, so rain remains visible beyond a sheltered doorway.
function precipitation(g,t,eye){
  if(eye[1]<-2||eye[1]>=SPACE_Y||swimming())return;
  const s=climateAt(...eye),dust=s.kind==='dust'||s.kind==='ash',rain=s.rain;
  if(!rain&&!s.snow&&!dust)return;
  const count=s.kind==='storm'?480:rain?320:250,angle=s.wind*Math.PI/4;
  const vx=-Math.sin(angle)*s.speed*.31,vz=Math.cos(angle)*s.speed*.31;
  const wrap=x=>x-26*Math.floor(x/26);
  for(let i=0;i<count;i++){
    const a=i*13.37,drop=(i*.03689+t*(rain?1.25:dust?.17:.12))%1;
    const float=rain?0:Math.sin(t*1.6+a)*.46;
    const x=wrap(a*7.17+t*vx+float-eye[0])+eye[0]-13,z=wrap(a*1.91+vz*t-float-eye[2])+eye[2]-13;
    const y=eye[1]+8-drop*13,u=Math.floor(x),v=Math.floor(z);
    if(!inside(u,y,v))continue;
    const floor=weatherRoof(u,v);
    if(y<floor||y>=SPACE_Y)continue;
    const color=rain?'#94c9ec':s.snow?'#f0f9ff':s.kind==='dust'?'#e29245':'#756763';
    if(rain){
      const h=Math.min(.40,y-floor);
      if(h<.07)g.cuboid(x,floor+.025,z,.12,.025,.12,'#badcf2');
      else g.cuboid(x,y-h/2,z,.024,h,.024,color,vx*.042);
    }else g.cuboid(x,y,z,.093,.08,.093,color,t+a,s.snow?1:0);
  }
}
