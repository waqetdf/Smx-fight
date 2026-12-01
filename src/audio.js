let soundEnabled=true, audioContext, audioMaster, impactNoise, soundSerial=0;
try{soundEnabled=localStorage.getItem('smx-sonido')!=='0'}catch{}
const soundProfiles={
 // Voice entries: waveform, start/end Hz, seconds, gain, delay in seconds.
 menu:{voices:[['triangle',360,570,.09,.16,0]]},
 round:{voices:[['triangle',260,320,.12,.19,0],['triangle',392,590,.17,.18,.10]]},
 finish:{voices:[['triangle',150,43,.43,.34,0],['square',440,156,.22,.11,.08]],noise:[560,.19,.15]},
 step:{noise:[320,.055,.07]},
 dash:{voices:[['triangle',260,95,.15,.13,0]],noise:[1200,.18,.27]},
 swing:{noise:[940,.075,.15]},
 hit:{voices:[['sine',175,49,.12,.27,0]],noise:[900,.145,.43]},
 heavy:{voices:[['triangle',113,36,.19,.36,0]],noise:[710,.20,.49]},
 block:{voices:[['triangle',730,365,.10,.21,0]],noise:[2200,.11,.28]},
 perfectBlock:{voices:[['sine',850,1150,.16,.22,0],['triangle',1150,1720,.15,.12,.05]],noise:[2850,.09,.18]},
 perfectDash:{voices:[['triangle',350,1200,.28,.22,0],['sine',670,1880,.20,.10,.05]],noise:[1550,.17,.19]},
 clash:{voices:[['triangle',810,155,.22,.20,0],['sine',124,40,.24,.29,0]],noise:[2050,.23,.47]},
 launcher:{voices:[['triangle',155,440,.18,.23,0]],noise:[1020,.14,.23]},
 slam:{voices:[['sine',108,33,.30,.40,0]],noise:[430,.38,.43]},
 special:{voices:[['triangle',280,690,.22,.16,0]],noise:[1520,.14,.18]},
 superCharge:{voices:[['sawtooth',67,196,.46,.19,0],['triangle',138,440,.34,.15,.04]]},
 super:{voices:[['sine',125,33,.39,.45,0],['triangle',450,133,.25,.20,0]],noise:[1250,.40,.48]},
 ultimate:{voices:[['triangle',220,440,.22,.17,0],['triangle',330,660,.25,.13,.06],['triangle',440,880,.33,.13,.13]],noise:[1000,.31,.16]},
 token:{voices:[['triangle',172,77,.06,.12,0]],noise:[1080,.075,.24]},
 compiler:{voices:[['square',350,440,.095,.075,0],['triangle',600,920,.16,.14,.09]]},
 predict:{voices:[['triangle',525,790,.14,.12,0]]},
 sector:{voices:[['triangle',300,460,.13,.12,0],['sine',510,700,.12,.09,.07]]},
};
function updateSoundControl(){
 const button=$('sound');
 button.textContent=soundEnabled?'Sonido activado':'Sonido silenciado';
 button.setAttribute('aria-pressed',String(soundEnabled));
}
function unlockSound(){
 if(!soundEnabled)return;
 const Context=window.AudioContext||window.webkitAudioContext;
 if(!Context)return;
 if(!audioContext){
  try{
   audioContext=new Context();
   const limiter=audioContext.createDynamicsCompressor();
   audioMaster=audioContext.createGain();
   audioMaster.gain.value=.64;
   audioMaster.connect(limiter);
   limiter.connect(audioContext.destination);
   impactNoise=audioContext.createBuffer(1,Math.ceil(audioContext.sampleRate*.5),audioContext.sampleRate);
   const samples=impactNoise.getChannelData(0);
   for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
  }catch{audioContext=null;return}
 }
 if(audioContext.state==='suspended')audioContext.resume().catch(()=>{});
}
function playSound(name,x){
 if(!soundEnabled||audioContext?.state!=='running'||!Object.hasOwn(soundProfiles,name))return;
 const sound=soundProfiles[name], time=audioContext.currentTime;
 let output=audioMaster;
 if(audioContext.createStereoPanner){
  output=audioContext.createStereoPanner();
  output.pan.value=(clamp(x/W,0,1)-.5)*1.45;
  output.connect(audioMaster);
 }
 let remaining=0;
 const schedule=(node,start,duration,volume,filter)=>{
  const envelope=audioContext.createGain();
  envelope.gain.setValueAtTime(.0001,start);
  envelope.gain.linearRampToValueAtTime(volume,start+Math.min(.008,duration*.18));
  envelope.gain.exponentialRampToValueAtTime(.0001,start+duration);
  if(filter){node.connect(filter);filter.connect(envelope)}
  else node.connect(envelope);
  envelope.connect(output);
  remaining++;
  node.onended=()=>{
   node.disconnect();filter?.disconnect();envelope.disconnect();
   if(--remaining===0&&output!==audioMaster)output.disconnect();
  };
  node.start(start);node.stop(start+duration);
 };
 for(const [wave,start,end,duration,volume,delay] of sound.voices??[]){
  const note=audioContext.createOscillator(), at=time+delay;
  note.type=wave;
  note.frequency.setValueAtTime(start,at);
  note.frequency.exponentialRampToValueAtTime(end,at+duration);
  schedule(note,at,duration,volume);
 }
 if(sound.noise){
  const [cutoff,duration,volume]=sound.noise;
  const noise=audioContext.createBufferSource(), filter=audioContext.createBiquadFilter();
  noise.buffer=impactNoise;filter.type='lowpass';filter.frequency.value=cutoff;
  schedule(noise,time,duration,volume,filter);
 }
}
function soundEffect(name,x=W/2){
 if(live&&match?.audioEvents&&lanRoom?.role==='host'){
  match.audioEvents.push({id:++soundSerial,name,x,at:match.age});
  if(match.audioEvents.length>24)match.audioEvents.shift();
 }
 playSound(name,x);
}
function receiveLanSounds(room,incoming){
 for(const event of incoming.audioEvents??[]){
  if(event.id<=(room.heardAudioId??0))continue;
  room.heardAudioId=event.id;
  if(incoming.age-event.at<=24)playSound(event.name,event.x);
 }
}
updateSoundControl();
$('sound').onclick=()=>{
 soundEnabled=!soundEnabled;
 try{localStorage.setItem('smx-sonido',soundEnabled?'1':'0')}catch{}
 if(soundEnabled)unlockSound();
 if(audioMaster&&audioContext)audioMaster.gain.value=soundEnabled?.64:0;
 updateSoundControl();
 if(soundEnabled)playSound('menu',W/2);
};
