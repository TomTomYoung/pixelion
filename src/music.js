'use strict';
// One looping transport survives menu changes. SFX bypass this entire graph.
const score=$('score');
let scoreFilter,scoreGain,scoreLevel=-1,scoreCutoff=0,adventuring=false;
function connectScore(){
  // A separate MP3 on file: may play natively but can't be read by Web Audio.
  if(scoreGain||!window.AudioContext||score.src.startsWith('file:'))return;
  try{
    if(!audioContext)audioContext=new AudioContext();
    const filter=audioContext.createBiquadFilter(),gain=audioContext.createGain();
    gain.gain.value=0;filter.type='lowpass';filter.Q.value=-3;
    audioContext.createMediaElementSource(score).connect(filter).connect(gain).connect(audioContext.destination);
    scoreGain=gain;scoreFilter=filter;
  }catch{/* Keep native playback on browsers without a usable audio graph. */}
}
function mixScore(){
  if(!adventuring||document.hidden||!settings.music)return;
  // Keep the transport and the saved music setting intact across re-entry.
  // Muting the element also covers native playback of the file: version.
  const vacuum=listenerVacuum();
  if(score.muted!==vacuum)score.muted=vacuum;
  const wet=get(...eyePos().map(Math.floor))===WATER;
  const level=vacuum?0:settings.musicVolume/100*(mode==='playing'?1:mode==='prefsPage'?.82:.42)
    *(daylight()?1:.72)*(wet?.55:1);
  const cutoff=wet?720:daylight()?18500:6700;
  if(level!==scoreLevel){
    scoreLevel=level;
    if(scoreGain)scoreGain.gain.setTargetAtTime(level,audioContext.currentTime,vacuum?.008:.15);
    else score.volume=level;
  }
  if(scoreFilter&&cutoff!==scoreCutoff){
    scoreCutoff=cutoff;
    scoreFilter.frequency.setTargetAtTime(cutoff,audioContext.currentTime,.16);
  }
}
function playScore(){
  if(mode==='playing')adventuring=true;
  if(!adventuring||document.hidden||!settings.music||!settings.musicVolume){
    score.pause();return;
  }
  connectScore();
  if(scoreGain&&audioContext.state!=='running')audioContext.resume().catch(()=>{});
  mixScore();
  if(score.paused)score.play().catch(e=>{
    if(e.name!=='AbortError'&&settings.music&&adventuring&&!document.hidden)toast('BGMを再生できません。設定から再度オンにできます');
  });
}
function stopScore(){
  adventuring=false;score.pause();
}
document.addEventListener('visibilitychange',playScore);
