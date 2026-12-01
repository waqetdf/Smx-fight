const fighters = __FIGHTERS__;
const spriteFrames = fighters[0].frames.map((_, slot) => fighters.map(fighter => {
 const source=fighter.frames[slot]?.src;
 if(!source)return null;
 const sprite=new Image();
 sprite.src=source;
 return sprite;
}));
const standSprites = fighters.map(fighter => Object.fromEntries(
 Object.entries(fighter.standSprites??{}).map(([pose,src])=>{
  const sprite=new Image();
  sprite.src=src;
  return [pose,sprite];
 })
));
const $=id=>document.getElementById(id);
const canvas=document.querySelector('canvas'), ctx=canvas.getContext('2d');
const ultimateInputs=new Set();
const keys=new Set(), attackInputs=[[],[]], dashInputs=new Set(), jumpInputs=new Set(), guardInputs=new Map(), binds=[['KeyA','KeyD','Space','KeyS','KeyF','KeyG','KeyH','KeyQ','KeyR'],['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyJ','KeyK','KeyL','KeyU','KeyI']];
const floor=524, W=1120, H=630;
let local=false, selected=0, rival=null, selecting=0, live=false, paused=false, match, audio, muted=true;
function roster(){
 $('solo').setAttribute('aria-pressed',!local);
 $('dual').setAttribute('aria-pressed',local&&!lanRoom);
 $('localSeats').hidden=!local||!!lanRoom;
 $('pickLocal1').setAttribute('aria-pressed',selecting===0);
 $('pickLocal2').setAttribute('aria-pressed',selecting===1);
 $('selectionNote').textContent=lanRoom?.role==='guest'?'Selecciona tu luchador':
  lanRoom?.role==='host'?'Jugador 1 · anfitrión':
  local?(selecting?'Elige al jugador 2':'Elige al jugador 1'):'Jugador 1 · rival aleatorio';
 $('roster').replaceChildren(...fighters.map((f,i)=>{
   const el=document.createElement('button'); el.className='card'; el.style.setProperty('--tone',f.color);
   el.setAttribute('aria-pressed',i===selected||(local&&i===rival));
   el.innerHTML='<img alt=""><span><strong></strong></span>';
   el.querySelector('img').src=f.portrait;el.querySelector('strong').textContent=f.name;
   if(i===selected||(local&&i===rival)){const pick=document.createElement('b');pick.className='picker';pick.textContent=lanRoom?.role==='guest'?'J2':i===selected?(i===rival&&local?'J1 + J2':'J1'):'J2';el.append(pick)}
   el.onclick=()=>{
    if(lanRoom){selected=i;if(lanRoom.role==='guest')lanRoom.pick=i}
    else if(selecting&&local){rival=i;selecting=0}
    else{selected=i;selecting=local&&rival===null?1:0}
    roster();$('roster').children[i].focus();
   };
   return el;
 }));
 const featuredIndex=!lanRoom&&local&&selecting&&rival!==null?rival:selected;
 const featured=fighters[featuredIndex];
 $('featuredPortrait').src=featured.portrait;
 $('featured').style.setProperty('--fighter-tone',featured.color);
 $('featuredRole').textContent=featured.role;
 $('featuredName').textContent=featured.name;
 const ultimate=ultimates[featured.slug];
 $('details').textContent='Especial · '+featured.special+(ultimate?' | Definitiva · '+ultimate.name+' — '+ultimate.description:'');
 if(ultimate)$('details').textContent+=' | Barra roja · '+superMoves[ultimate.kind].name;
 $('start').hidden=lanRoom?.role==='guest';
 $('start').disabled=local&&(rival===null||(lanRoom?.role==='host'&&!lanRoom.connected));
}
$('solo').onclick=()=>{if(lanRoom)leaveLan();local=false;selecting=0;roster()};
$('dual').onclick=()=>{if(lanRoom)leaveLan();local=true;selecting=0;rival=null;roster()};
$('pickLocal1').onclick=()=>{selecting=0;roster()};
$('pickLocal2').onclick=()=>{selecting=1;roster()};
function tone(freq, duration=.1, end=freq){
 if(muted||!audio)return;
 const o=audio.createOscillator(), g=audio.createGain(), t=audio.currentTime;
 o.type='triangle';o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(end,t+duration);
 g.gain.setValueAtTime(.085,t);g.gain.exponentialRampToValueAtTime(.001,t+duration);
 o.connect(g).connect(audio.destination);o.start();o.stop(t+duration);
}
$('sound').onclick=()=>{
 if(!window.AudioContext)return;
 audio ||= new AudioContext();audio.resume();
 muted=!muted;$('sound').textContent='Sonido: '+(muted?'no':'sí');$('sound').setAttribute('aria-pressed',!muted);tone(300,.15,580);
};
