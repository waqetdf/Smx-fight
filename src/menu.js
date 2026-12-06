const fighterAssets=__FIGHTER_ASSETS__;
const fighters = __FIGHTERS__;
const characterImages=new Map();
function characterImage(source){
 let sprite=characterImages.get(source);
 if(!sprite){
  sprite=new Image();
  sprite.decoding='async';sprite.src=source;
  characterImages.set(source,sprite);
 }
 return sprite;
}
function lazySprite(target,key,source){
 if(!source){target[key]=null;return}
 Object.defineProperty(target,key,{enumerable:true,get:()=>characterImage(source)});
}
const spriteFrames=fighters[0].frames.map((_,slot)=>{
 const images=[];
 for(const [id,fighter] of fighters.entries())lazySprite(images,id,fighter.frames[slot]?.src);
 return images;
});
const duoSprites=fighters.map(fighter=>{
 if(!fighter.duoFrames)return null;
 const images=[];
 for(const [pose,src] of fighter.duoFrames.entries())lazySprite(images,pose,src);
 return images;
});
const standSprites=fighters.map(fighter=>{
 const images={};
 for(const [pose,src] of Object.entries(fighter.standSprites??{}))lazySprite(images,pose,src);
 return images;
});
let warmupGeneration=0, matchSpriteSources=new Set();
function releaseMatchSprites(keep=new Set()){
 warmupGeneration++;
 for(const url of matchSpriteSources)if(!keep.has(url))characterImages.delete(url);
 for(const [id,fighter] of fighters.entries()){
  if(fighter.walkRig&&!keep.has(fighter.walkRig.src))walkRigAtlases[id].poses.clear();
 }
 matchSpriteSources=keep;
}
function warmMatchSprites(ids){
 const all=new Set(), immediate=new Set();
 for(const id of new Set(ids)){
  const fighter=fighters[id];
  immediate.add(fighter.skillAtlas);
  for(const slot of [fighter.idlePose,5,24,15,47]){immediate.add(fighter.frames[slot]?.src);immediate.add(fighter.duoFrames?.[slot]);}
  if(fighter.referenceHeadHeight){
   for(const frame of fighter.frames)if(frame)immediate.add(frame.src);
  }
  for(const url of [fighter.walkRig?.src,fighter.skillBodyAtlas,fighter.skillShodanAtlas,fighter.stompAtlas,fighter.sandeRunAtlas,fighter.shodanReveal?.src,
   ...fighter.frames.map(frame=>frame?.src),
   ...(fighter.shodanFrames??[]).map(frame=>frame?.src),
   ...Object.values(fighter.shodanExtraFrames??{}).map(frame=>frame.src),
   ...Object.values(fighter.standSprites??{}),...(fighter.duoFrames??[])]){
   if(url)all.add(url);
  }
  for(const url of fighter.duoRelayFrames??[])immediate.add(url);
  for(const url of fighter.duoBasicFrames??[])all.add(url);
  for(const url of fighter.duoLeashFrames??[])all.add(url);
  for(const url of fighter.duoPounceFrames??[])all.add(url);
  for(const url of fighter.duoTurronFrames??[])all.add(url);
  for(const moves of fighter.arsenalFrames??[])for(const url of moves)all.add(url);
  for(const poses of fighter.arsenalPhaseFrames??[])for(const url of poses)all.add(url);
  for(const url of fighter.katanaWindupFrames??[])all.add(url);
  for(const move of fighter.katanaMoves??[])for(const frame of move.frames)immediate.add(frame.src);
  for(const frame of fighter.katanaFieldFrames??[])immediate.add(frame.src);
  for(const frame of fighter.solderBodies??[])immediate.add(frame.src);
  if(fighter.solderHead)immediate.add(fighter.solderHead);
  for(const clip of Object.values(fighter.solderAuthored??{}))for(const frame of clip.frames)all.add(frame.src);
 }
 for(const url of immediate)if(url)all.add(url);
 releaseMatchSprites(all);
 const generation=warmupGeneration;
 for(const url of immediate)if(url)characterImage(url);
 if(typeof requestIdleCallback!=='function')return;
 const queue=[...all].filter(url=>!characterImages.has(url));
 let cursor=0;
 const batch=()=>{
  if(generation!==warmupGeneration||!live)return;
  const end=Math.min(queue.length,cursor+7);
  for(;cursor<end;cursor++)characterImage(queue[cursor]);
  if(cursor<queue.length)requestIdleCallback(batch,{timeout:160});
 };
 requestIdleCallback(batch,{timeout:160});
}
const $=id=>document.getElementById(id);
const canvas=document.querySelector('canvas');
let ctx=canvas.getContext('2d');
const ultimateInputs=new Set();
const keys=new Set(), attackInputs=[[],[]], dashInputs=new Set(), jumpInputs=new Set(), guardInputs=new Map(), binds=[['KeyA','KeyD','Space','KeyS','KeyF','KeyG','KeyH','KeyQ','KeyR','Digit1','Digit2','Digit3'],['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyJ','KeyK','KeyL','KeyU','KeyI','Digit7','Digit8','Digit9']];
const floor=524, W=1120, H=630;
let local=false, trainingMode=false, selected=0, rival=null, selecting=0, live=false, paused=false, match;
const cpuDifficultyControl=$('cpuDifficulty');
let cpuDifficulty='normal';
try{
 const saved=localStorage.getItem('smx-cpu-difficulty');
 if(['easy','normal','hard'].includes(saved))cpuDifficulty=saved;
}catch{}
cpuDifficultyControl.value=cpuDifficulty;
cpuDifficultyControl.onchange=()=>{
 const selectedDifficulty=cpuDifficultyControl.value;
 if(!['easy','normal','hard'].includes(selectedDifficulty))return;
 cpuDifficulty=selectedDifficulty;
 try{localStorage.setItem('smx-cpu-difficulty',cpuDifficulty)}catch{}
};
const fpsToggle=$('showFps'), fpsMeter=$('fpsMeter'), qualityControl=$('renderQuality');
let fpsEnabled=false,fpsSampleStart=null,fpsFrames=0;
let quality='auto', autoLight=false, lowFpsSamples=0;
try{
 fpsEnabled=localStorage.getItem('smx-fps')==='1';
 const savedQuality=localStorage.getItem('smx-quality');
 if(['auto','high','light'].includes(savedQuality))quality=savedQuality;
}catch{}
fpsToggle.checked=fpsEnabled;qualityControl.value=quality;
function lightGraphics(){return quality==='light'||quality==='auto'&&autoLight}
function resetFpsMeter(){
 if(fpsSampleStart!==null)fpsMeter.textContent='— FPS';
 fpsSampleStart=null;fpsFrames=0;
 if(!fpsMeter.hidden)fpsMeter.hidden=true;
}
function noteRenderedFrame(now){
 if((!fpsEnabled&&(quality!=='auto'||autoLight))||paused||match.phase==='over'||document.hidden)return;
 if(fpsSampleStart===null){
  fpsSampleStart=now;fpsFrames=0;fpsMeter.hidden=!fpsEnabled;
  fpsMeter.textContent='— FPS';
  return;
 }
 fpsFrames++;
 const elapsed=now-fpsSampleStart;
 if(elapsed<500)return;
 const measured=fpsFrames*1000/elapsed;
 if(fpsEnabled){
  const label=Math.round(measured)+' FPS';
  if(fpsMeter.textContent!==label)fpsMeter.textContent=label;
 }
 if(quality==='auto'&&!autoLight){
  lowFpsSamples=measured<42?lowFpsSamples+1:0;
  if(lowFpsSamples>=3){
   autoLight=true;
   $('qualityStatus').textContent='Efectos ligeros activados automáticamente. La resolución se conserva.';
  }
 }
 fpsSampleStart=now;fpsFrames=0;
}
$('settingsToggle').onclick=()=>{
 const panel=$('settingsPanel');
 panel.hidden=!panel.hidden;
 $('settingsToggle').setAttribute('aria-expanded',String(!panel.hidden));
};
fpsToggle.onchange=()=>{
 fpsEnabled=fpsToggle.checked;
 try{localStorage.setItem('smx-fps',fpsEnabled?'1':'0')}catch{}
 resetFpsMeter();
};
qualityControl.onchange=()=>{
 quality=qualityControl.value;autoLight=false;lowFpsSamples=0;
 $('qualityStatus').textContent='';
 try{localStorage.setItem('smx-quality',quality)}catch{}
 resetFpsMeter();
};
document.addEventListener?.('visibilitychange',()=>{
 lowFpsSamples=0;resetFpsMeter();
});
const stageControl=$('stageChoice'), stageOptions=['courtyard','rooftop'];
let selectedStage='courtyard';
try{
 const saved=localStorage.getItem('smx-stage');
 if(stageOptions.includes(saved))selectedStage=saved;
}catch{}
stageControl.value=selectedStage;
stageControl.onchange=()=>{
 if(!stageOptions.includes(stageControl.value))return;
 selectedStage=stageControl.value;
 try{localStorage.setItem('smx-stage',selectedStage)}catch{}
};
const roundTimeControl=$('roundTime'), roundTimeOptions=[0,60,90,120];
let roundTime=0;
try{
 const saved=Number(localStorage.getItem('smx-round-time'));
 if(roundTimeOptions.includes(saved))roundTime=saved;
}catch{}
roundTimeControl.value=String(roundTime);
roundTimeControl.onchange=()=>{
 const seconds=Number(roundTimeControl.value);
 if(!roundTimeOptions.includes(seconds))return;
 roundTime=seconds;
 try{localStorage.setItem('smx-round-time',String(roundTime))}catch{}
};
const walkRigToggle=$('walkRigToggle');
let walkRigEnabled=true;
try{walkRigEnabled=localStorage.getItem('smx-walk-rig')!=='0'}catch{}
walkRigToggle.checked=walkRigEnabled;
walkRigToggle.onchange=()=>{
 walkRigEnabled=walkRigToggle.checked;
 try{localStorage.setItem('smx-walk-rig',walkRigEnabled?'1':'0')}catch{}
 if(live)draw(1);
};
const attackRigToggle=$('attackRigToggle');
let attackRigEnabled=true;
try{attackRigEnabled=localStorage.getItem('smx-attack-rig')!=='0'}catch{}
attackRigToggle.checked=attackRigEnabled;
attackRigToggle.onchange=()=>{
 attackRigEnabled=attackRigToggle.checked;
 try{localStorage.setItem('smx-attack-rig',attackRigEnabled?'1':'0')}catch{}
 if(live)draw(1);
};
const walkRigAtlases=fighters.map(fighter=>{
 if(!fighter.walkRig)return null;
 const atlas={poses:new Map()};
 lazySprite(atlas,'image',fighter.walkRig.src);
 return atlas;
});
function roster(){
 $('solo').setAttribute('aria-pressed',!local);
 $('cpuDifficultyRow').hidden=local||trainingMode||!!lanRoom;
 $('dual').setAttribute('aria-pressed',local&&!lanRoom&&!trainingMode);
 $('trainingMode').setAttribute('aria-pressed',trainingMode);
 $('pickLocal2').textContent=trainingMode?'Rival de práctica':'Jugador 2';
 $('localSeats').hidden=!local||!!lanRoom;
 $('pickLocal1').setAttribute('aria-pressed',selecting===0);
 $('pickLocal2').setAttribute('aria-pressed',selecting===1);
 $('selectionNote').textContent=lanRoom?.role==='guest'?'Selecciona tu luchador':
  lanRoom?.role==='host'?'Jugador 1 · anfitrión':
  trainingMode?(selecting?'Elige al rival de práctica':'Elige a tu luchador'):
  local?(selecting?'Elige al jugador 2':'Elige al jugador 1'):'Jugador 1 · rival aleatorio';
 $('roster').replaceChildren(...fighters.map((f,i)=>{
   const picked=i===selected||(local&&i===rival);
   const el=document.createElement('button'); el.className='card';el.dataset.fighter=f.slug; el.style.setProperty('--tone',f.color);
   el.setAttribute('aria-pressed',picked);
   el.innerHTML='<img alt=""><span><strong></strong></span>';
   el.querySelector('img').src=f.portrait;el.querySelector('strong').textContent=f.name;
   if(picked){const pick=document.createElement('b');pick.className='picker';pick.textContent=lanRoom?.role==='guest'?'J2':i===selected?(i===rival&&local?'J1 + J2':'J1'):(trainingMode?'Rival':'J2');el.append(pick)}
   el.onclick=()=>{
    if(lanRoom){selected=i;if(lanRoom.role==='guest')lanRoom.pick=i}
    else if(selecting&&local){rival=i;selecting=0}
    else{selected=i;selecting=local&&rival===null?1:0}
    unlockSound();soundEffect('menu');
    roster();$('roster').children[i].focus();
   };
   return el;
 }));
 const featuredIndex=!lanRoom&&local&&selecting&&rival!==null?rival:selected;
 const featured=fighters[featuredIndex];
 $('featured').dataset.fighter=featured.slug;
 $('featuredPortrait').src=featured.portrait;
 $('featured').style.setProperty('--fighter-tone',featured.color);
 $('featuredRole').textContent=featured.role;
 $('featuredName').textContent=featured.name;
 const book=skillBooks[featured.slug];
 $('details').textContent=book?book.slice(0,4).filter(Boolean).map(([name],i)=>(i+1)+' · '+name).join('  /  ')+
  ' | Definitivas · '+book[4][0]+' / '+book[5][0]+' | Pasiva · '+book[6][0]:'';
 $('start').textContent=trainingMode?'Entrenar':'Combatir';
 $('start').hidden=lanRoom?.role==='guest';
 $('start').disabled=local&&(rival===null||(lanRoom?.role==='host'&&!lanRoom.connected));
}
$('solo').onclick=()=>{if(lanRoom)leaveLan();trainingMode=false;local=false;selecting=0;roster()};
$('dual').onclick=()=>{if(lanRoom)leaveLan();trainingMode=false;local=true;selecting=0;rival=null;roster()};
$('trainingMode').onclick=()=>{
 if(lanRoom)leaveLan();
 trainingMode=true;local=true;selecting=0;rival=null;roster();
};
$('pickLocal1').onclick=()=>{selecting=0;roster()};
$('pickLocal2').onclick=()=>{selecting=1;roster()};
