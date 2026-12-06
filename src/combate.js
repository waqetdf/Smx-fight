function player(id,side){
 return {id,f:fighters[id],x:side?820:300,y:0,vy:0,face:side?-1:1,health:maxHealth,power:35,attack:null,stun:0,flash:0,guard:false,walk:0,v:0,ai:0,choice:0};
}
function beginRound(){
 const previous=match.p;
 match.p=match.ids.map((id,i)=>{
  const p=player(id,i), old=previous?.[i];
  p.roundStart=match.age;p.saiUsed=old?.saiUsed;
  if(p.f.duo){p.duoActor=0;p.duoNext=0}
  if(kit(p)?.[6][1]==='client'&&old?.lostRound){p.healthCap=maxHealth*1.25;p.health=p.healthCap;}
  if(old?.ultimate){
   p.power=old.power;p.nextSuperAt=old.nextSuperAt;p.booksHit=old.booksHit;
   p.ultimate={...old.ultimate};
   if(p.ultimate.kind==='stand')Object.assign(p.ultimate,predictionState());
  }
  return p;
 });match.shots=[];match.fx=[];match.hitFX=[];match.finisherFX=[];match.slamFX=[];match.tokenBarrage=null;match.lockedCombo=null;match.shodanFinisher=null;match.zones=[];match.hitStop=0;match.motionFX=[];match.perfectFX=[];match.clash=null;match.priority=null;match.slowUntil=0;match.slowTint='#ffdf8790';match.phase='intro';match.wait=105;match.timer=match.timeLimit?match.timeLimit*60:null;match.shake=0;match.roundResult='';clearInput();hud();
}
function start(ids){
 resetFpsMeter();
 captureControl=null;
 unlockSound();
 const training=trainingMode&&!lanRoom?{}:null;
 match={ids,round:1,wins:[0,0],age:0,audioEvents:[],training,cpuDifficulty,stage:selectedStage,timeLimit:training?0:roundTime};live=true;paused=false;
 closePauseMenu();showFight(true);$('result').hidden=true;$('twoKeys').hidden=!local||!!match.training;$('touch').hidden=local&&!match.training;$('trainingPanel').hidden=!match.training;
 $('rematch').hidden=false;beginRound();warmMatchSprites(ids);if(match.training)beginTraining();draw();canvas.focus({preventScroll:true});
}
$('start').onclick=()=>{
 if(lanRoom?.role==='guest'||local&&rival===null)return;
 const pool=fighters.map((_,i)=>i).filter(i=>i!==selected);
 start([selected,local?rival:pool[Math.floor(Math.random()*pool.length)]]);
};
$('rematch').onclick=()=>start(match.ids);
const pauseMenu=$('pauseMenu');
pauseMenu.hidden=true;
let pausePage='main';
function showFight(active){
 $('menuHeader').hidden=active;
 $('settingsHome').hidden=active;
 $('select').hidden=active;
 $('fight').hidden=!active;
}
function setPausePage(page,focus=true){
 pausePage=page;
 captureControl=null;
 const settings=page==='settings',controls=page==='controls';
 const settingsPanel=$('settingsPanel'),bindingsPanel=$('bindingsPanel');
 $(settings?'pauseSettingsMount':'settingsHome').append(settingsPanel);
 $(settings?'pauseSound':'soundHome').append($('sound'));
 $(controls?'pauseBindings':'controlsHome').append(bindingsPanel);
 settingsPanel.hidden=!settings;bindingsPanel.hidden=!controls;
 $('settingsToggle').setAttribute('aria-expanded','false');
 $('openControls').setAttribute('aria-expanded','false');
 $('pauseTitle').textContent=settings?'Ajustes':controls?'Controles':'Pausa';
 $('pauseActions').hidden=page!=='main';
 $('pauseSettingsPage').hidden=!settings;
 $('pauseControlsPage').hidden=!controls;
 $('pauseBack').hidden=page==='main';
 if(controls)renderBindings();
 if(focus)$(controls?'controlPlayer':settings?'sound':'pause').focus();
}
function closePauseMenu(){
 if(pauseMenu.hidden)return;
 pauseMenu.close?.();
 pauseMenu.hidden=true;
 setPausePage('main',false);
}
function exit(){
 if(lanRoom?.role==='guest'){leaveLan();return}
 live=false;paused=false;clearInput();
 releaseMatchSprites();
 closePauseMenu();showFight(false);$('start').focus();
}
$('exit').onclick=exit;
function togglePause(){
 if(!live)return;
 const guest=lanRoom?.role==='guest';
 const opening=pauseMenu.hidden;
 if(!guest&&match.phase!=='over')paused=opening;
 clearInput();
 if(opening){
  pauseMenu.hidden=false;
  setPausePage('main',false);
  pauseMenu.showModal?.();
  $('pause').focus();
 }else{
  closePauseMenu();canvas.focus({preventScroll:true});
 }
 if(!guest)draw();
}
$('pause').onclick=togglePause;
$('pauseControls').onclick=()=>setPausePage('controls');
$('pauseSettings').onclick=()=>setPausePage('settings');
$('pauseBack').onclick=()=>setPausePage('main');
pauseMenu.oncancel=e=>e.preventDefault();
const attackKeys=new Map(binds.flatMap((group,i)=>[[group[4],[i,'light']],[group[5],[i,'heavy']]]));
const dashKeys=new Set(binds.map(group=>group[7]));
const jumpKeys=new Set(binds.map(group=>group[2]));
const ultimateKeys=new Set(binds.map(group=>group[8]));
const skillInputs=new Set();
const guardKeys=new Set(binds.map(group=>group[3]));
function clearActionInputs(){
 for(const queue of attackInputs)queue.length=0;
 dashInputs.clear();jumpInputs.clear();guardInputs.clear();ultimateInputs.clear();skillInputs.clear();
}
function clearInput(){releaseLocalControls();keys.clear();clearActionInputs()}
function pressControl(code){
 if(live&&!keys.has(code)&&!paused&&match.phase==='play'){
  recordTrainingControl(code);
  const command=attackKeys.get(code);
  if(command){
   const [i,type]=command;
   if(attackInputs[i].length<=lastStrike(match.p[i]))attackInputs[i].push(type);
  }else if(binds.some(row=>skillKeys.some(i=>row[i]===code)))skillInputs.add(code);
  else if(dashKeys.has(code))dashInputs.add(code);
  else if(ultimateKeys.has(code))ultimateInputs.add(code);
  else if(jumpKeys.has(code))jumpInputs.add(code);
  else if(guardKeys.has(code))guardInputs.set(code,Math.min(2,(guardInputs.get(code)??0)+1));
 }
 keys.add(code);
}
window.addEventListener('keydown',e=>{
 if(!live){captureKeyboard(e);return}
 if(!pauseMenu.hidden&&captureKeyboard(e))return;
 if(e.code==='Escape'){
  e.preventDefault();
  if(!e.repeat){
   if(pausePage!=='main')setPausePage('main');
   else togglePause();
  }
  return;
 }
 if(!pauseMenu.hidden||paused||match.phase==='over'||e.altKey||e.ctrlKey||e.metaKey)return;
 if(match.training&&e.code==='KeyT'){
  e.preventDefault();if(!e.repeat)resetTraining();
  return;
 }
 const control=keyboardAction(e.code);
 if(!control||((match.training||lanRoom)&&binds[1].includes(control)))return;
 e.preventDefault();
 if(!e.repeat)localControl(control,'key-'+e.code,true);
},true);
window.addEventListener('keyup',e=>{
 const control=keyboardAction(e.code);
 if(control)localControl(control,'key-'+e.code,false);
},true);
window.addEventListener('blur',()=>{
 releaseLocalControls();releaseLanControls();
 if(lanRoom?.role==='host'){
  for(const code of binds[0])keys.delete(code);
  attackInputs[0].length=0;
  for(const code of binds[0]){
   dashInputs.delete(code);jumpInputs.delete(code);guardInputs.delete(code);ultimateInputs.delete(code);
  }
  return;
 }
 clearInput();
});
const touchLabels=['←','→','Lanzador','Cubre','Golpe','Fuerte','Especial','Dash','Definitiva','Hab. 2','Hab. 3','Hab. 4'];
for(const labels of [touchLabels.slice(0,4),touchLabels.slice(4)]){
 const row=document.createElement('div');$('touch').append(row);
 labels.forEach(label=>{const i=touchLabels.indexOf(label), button=document.createElement('button');button.textContent=label;row.append(button);
 button.onpointerdown=e=>{e.preventDefault();button.setPointerCapture(e.pointerId);localControl(binds[0][i],'touch-'+e.pointerId,true)};
 button.onlostpointercapture=button.onpointerup=button.onpointercancel=e=>localControl(binds[0][i],'touch-'+e.pointerId,false);
 });
}
function pacedMove(move,anticipation,recovery=1){
 const start=move.start+anticipation;
 const paced={...move,start,end:move.end+anticipation+recovery};
 if(move.drive)paced.drive=move.drive*move.start/start;
 if(move.link!==undefined)paced.link=move.link+anticipation;
 return paced;
}
const openingWindup=4, followupWindup=4;
const chain=[
 {start:6,link:12,end:21,range:105,damage:7,pose:1,drive:0,height:116},
 {start:6,link:13,end:22,range:114,damage:7,pose:8,drive:2.4,height:93},
 {start:7,link:14,end:24,range:124,damage:8,pose:9,drive:2.6,height:136},
 {start:9,end:43,range:151,damage:13,pose:10,drive:2.8,height:118}
].map((move,index)=>pacedMove(move,2+(index===0?openingWindup:followupWindup)));
const heavyChain=[
 {start:13,link:20,end:32,range:137,damage:11,pose:13,drive:1,height:109},
 {start:11,link:19,end:31,range:126,damage:12,pose:16,drive:1.75,height:132},
 {start:12,link:20,end:33,range:145,damage:13,pose:17,drive:1.8,height:120},
 {start:15,end:56,range:164,damage:17,pose:14,drive:2.2,height:95}
].map((move,index)=>pacedMove(move,3+(index===0?openingWindup:followupWindup),2));
function lastStrike(p,type=p.attack?.type){
 return p.solderEquipped?5:p.f.duo?chain.length:chain.length-1;
}
// Pose, reach, height, damage and forward travel for each cut in the chain.
const katanaGroundMoves={
 light:[[0,153,96,7,2.6],[1,161,113,8,3.1],[2,174,157,9,3.5],[3,198,89,12,4.6]],
 heavy:[[4,155,82,11,2.3],[5,166,153,12,3.3],[7,174,94,14,4],[6,183,117,17,5.1]]
};
function katanaChainMove(data,type,step){
 const [arsenalVariant,range,height,damage,drive]=katanaGroundMoves[type][step];
 return {...data,arsenalWeapon:0,arsenalVariant,arsenalOpening:step===0,
  range,height,damage,drive,katanaImpact:step===3?4:type==='heavy'?2:1};
}
// Range, hit height, damage, forward travel and contact strength.
const solderMoves={
 light1:[184,113,7,1.3,1],light2:[197,79,8,1.8,1],
 light3:[218,106,3.3,2.4,1],light4:[325,119,10,2.1,2],
 light5:[265,38,10,3.1,2],
 heavy1:[195,99,11,1.6,2],heavy2:[216,67,13,2.4,2],
 heavy3:[237,142,15,2.8,3],heavy4:[368,108,23,1.4,4],
 launcher:[179,109,9,1.85,2],airLight:[159,113,9,2.4,2],
 airHeavy:[182,76,15,3.4,3],airFinish:[227,74,25,4,4],
 rush:[201,103,16,12,3],rushSkill:[255,110,21,5.2,3],
 sweepSkill:[247,48,17,2,2],super:[368,102,47,3,4],
};
function solderMoveData(data,id){
 const [range,height,damage,drive,impact]=solderMoves[id];
 const shallowSweep=id==='sweepSkill'||id==='heavy2'||id==='light5';
 return {...data,range,height,damage,drive,arsenalWeapon:1,solderMove:id,solderImpact:impact,
  grounded:shallowSweep||data.grounded};
}
const dashSpeeds=[20,20,19,18,17,16,15,14,13,12,11,10,9,8,7,6,5,4,3,2];
const dashDuration=27, safeDashFrames=11, dashCancelFrame=18, perfectWindow=5;
const perfectGuardFrames=7, slowGuardFrames=10, perfectGuardLock=22, guardTapInterval=14;
const dashCooldown=10,dashRecharge=dashDuration+dashCooldown;
function dashRemaining(p){return Math.max(0,(p.nextDashAt??0)-match.age)}
function dashReady(p){return dashRemaining(p)===0}
function guardWindow(){return timeScale()<1?slowGuardFrames:perfectGuardFrames}
const guardPose=24, guardRecoilPose=54;
const attackApproachPose=55, attackRecoilPose=56;
const attackWindupPose=57, attackReleasePose=58, guardEntryPose=59;
const rushMove=pacedMove({start:8,end:34,range:145,damage:16,pose:14,drive:17,height:112,unblockable:true},2);
function perfectReady(p){return !!p.perfectUntil&&p.perfectUntil>=match.age}
function timeScale(){return match.phase==='play'&&match.age<match.slowUntil ? .36 : 1}
const slowMotionDuration=22;
function beginSlowMotion(tint){
 if(match.age<match.slowUntil)return;
 match.slowUntil=match.age+slowMotionDuration;
 match.slowTint=tint;
}

const launcherPose=64,launcherWindupPose=65,airOpeningFrames=60,airLinkFrames=12,maxAirFollowups=3;
const airFinisher={start:22,end:54,range:155,damage:25,pose:66,drive:1.55,height:100,landing:11,above:120,unblockable:true};
const airMoves={
 light:pacedMove({start:5,end:21,range:105,damage:9,pose:20,drive:2.6,height:96,landing:6,above:110},11,6),
 heavy:pacedMove({start:9,end:29,range:129,damage:14,pose:21,drive:2.4,height:69,landing:12,above:133},13,7)
};
function phasing(p){return !!p.dodge&&p.dodge.frame<=dashSpeeds.length}
function invulnerable(p){return ultimateTransitioning(p)||activeStatus(p,'sai')||!!p.attack?.protectedCounter||!!p.dodge&&p.dodge.frame<=safeDashFrames}
function blockCounterReady(p){return (p.blockCounterUntil??0)>match.age}
function startDash(p,direction){
 p.nextDashAt=match.age+dashRecharge;
 p.guardTap=undefined;p.guardRecoveryUntil=0;p.guardLockUntil=0;p.blockCounterUntil=0;
 p.dodge={direction,frame:0,origin:p.x,queued:[],special:false,perfect:false,air:p.y<0};p.walk=0;p.moveVelocity=0;p.guard=false;
 motionBurst(p,'dash',direction);
 observeAction(p,'dash');
 soundEffect('dash',p.x);
}
function advanceDash(p,commands,special){
 const dash=p.dodge;
 if(dash.air){
  dash.frame++;
  p.x+=dash.direction*(dashSpeeds[dash.frame-1]??0)*.56;
  if(dash.frame>=dashDuration)p.dodge=null;
  return;
 }
 dash.queued.push(...commands.slice(0,lastStrike(p)+1-dash.queued.length));
 if(special&&specialReady(p))dash.special=true;
 dash.frame++;
 p.x+=dash.direction*(dashSpeeds[dash.frame-1]??0);
 const canRush=perfectReady(p)&&dash.queued.length;
 const canSpecial=dash.special&&skillAvailable(p,0);
 if(canRush||dash.frame>=dashCancelFrame&&(dash.queued.length||canSpecial)){
  p.dodge=null;
  if(canRush)launchRush(p);
  else if(dash.queued.length)attack(p,dash.queued[0],0,dash.queued.slice(1));
  else playTechnique(p,0);
 }else if(dash.frame>=dashDuration)p.dodge=null;
}
function perfectDash(p,opponent){
 const dash=p.dodge;
 if(!dash||dash.perfect||dash.frame>perfectWindow)return false;
 dash.perfect=true;p.perfectUntil=match.age+30;
 beginSlowMotion('#ffdf8790');
 match.shake=5;
 match.perfectFX.push({kind:'dash',id:p.id,x:p.x,y:floor+p.y,origin:dash.origin,dir:dash.direction,face:p.face,at:match.age});
 burst(p.x,floor+p.y-105,'#fff0aa',19);soundEffect('perfectDash',p.x);
 if(dash.air){
  p.perfectUntil=0;
  if(opponent?.attack?.data.landing&&opponent.airChain){
   const count=opponent.airChain.count-1;
   opponent.attack=null;opponent.airChain=null;opponent.stun=35;
   opponent.comboStunUntil=match.age+35;opponent.comboGuardTap=undefined;
   p.dodge=null;p.stun=0;p.flash=0;p.airChain={count,until:match.age+airLinkFrames,stolen:true};
   p.v=opponent.v=0;p.vy=opponent.vy=0;
   match.priority={index:match.p.indexOf(p),until:match.age+airLinkFrames};
  }
 }
 return true;
}
function launchRush(p){
 p.perfectUntil=0;p.walk=0;p.moveVelocity=0;
 let data=p.f.kind==='stand'?{...rushMove,drive:0,range:178}:
  {...rushMove,range:rushMove.range+shodanAttackReach(p,'rush')};
 if(p.solderEquipped)data=solderMoveData(data,'rush');
 relayDuoMember(p);
 p.attack={type:'rush',data:attackPace(p,sandeAttackPace(p,data)),t:0,done:false,step:null,queued:[],started:match.age,protectedCounter:true};
 soundEffect('special',p.x);
}
const specials=Object.fromEntries(Object.entries({
 orb:{start:15,end:39,damage:18,speed:8,radius:20},bolt:{start:9,end:33,damage:14,speed:16,radius:13},
 seal:{start:18,end:40,damage:19,speed:6,radius:31},quake:{start:20,end:46,damage:27,range:255},
 dash:{start:9,end:34,damage:22,range:172}
}).map(([kind,move])=>[kind,pacedMove(move,2,2)]));
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(x,hi));
const hudPlayers=[0,1].map(i=>Object.fromEntries(
 ['name','hp','meter','energy','ultimate','round'].map(key=>[key,$(key+i)])
));
const hudAbilities=[0,1].map(i=>['special','skill2','skill3','skill4','dash','super'].map(key=>({
 ring:$(key+'Ring'+i),icon:$(key+'Icon'+i),time:$(key+'Time'+i),name:$(key+'Name'+i),key:$(key+'Key'+i)
})));
function hudSkillArt(ui,p,row,art=null){
 if(ui.atlas===p.id)return;
 ui.atlas=p.id;
 ui.icon.className=art?'skill-atlas-icon skill-single-icon':'skill-atlas-icon';
 ui.icon.style.setProperty('--icon-atlas','url("'+(art??p.f.skillAtlas)+'")');
 ui.icon.style.setProperty('--icon-row',String(row*100/6)+'%');
}
function combatBinding(index,action){
 if(lanRoom){
  const guest=lanRoom.role==='guest';
  return index===Number(guest)?controls.keyboard[0][action]:null;
 }
 return index===0||local&&!match.training?controls.keyboard[index][action]:null;
}
function hudBinding(ui,index,action){
 const binding=combatBinding(index,action);
 if(ui.binding===binding)return;
 ui.binding=binding;
 ui.key.hidden=!binding;
 const label=binding?keyLabel(binding):'';
 hudText(ui.key,label.replace('Espacio','Esp.').replace('Mayús ','⇧'));
 ui.key.title=label;
}
function hudAbility(ui,name,icon,color,remaining,duration,lockedText='Requiere definitiva',timer=true){
 const state=remaining===null?'locked':remaining>0?'cooling':'ready';
 const fill=remaining===null?0:Math.round(clamp(1-remaining/duration,0,1)*100);
 const seconds=remaining>0&&timer?String(Math.ceil(remaining/60)):'';
 if(ui.lastName===name&&ui.lastIcon===icon&&ui.color===color&&ui.fill===fill&&
    ui.lastState===state&&ui.lastSeconds===seconds&&ui.lastBinding===ui.binding&&ui.lastLockedText===lockedText)return;
 ui.lastName=name;ui.lastIcon=icon;ui.lastState=state;ui.lastSeconds=seconds;
 ui.lastBinding=ui.binding;ui.lastLockedText=lockedText;
 hudText(ui.name,name);
 if(ui.ring.dataset.state!==state)ui.ring.dataset.state=state;
 if(ui.fill!==fill){ui.fill=fill;ui.ring.style.setProperty('--ready',fill+'%')}
 if(ui.color!==color){ui.color=color;ui.ring.style.setProperty('--ability-color',color)}
 hudText(ui.icon,icon);
 hudText(ui.time,seconds);
 const label=name+(ui.binding?' · '+keyLabel(ui.binding):'')+' · '+(seconds?seconds+' s':state==='locked'?lockedText:remaining>0?'Cargando':'Listo');
 if(ui.label!==label){ui.label=label;ui.ring.title=label;ui.ring.setAttribute('aria-label',label)}
}
const statusHudKeys=Object.keys(statusArt);
const hudEffects=[0,1].map(i=>({row:$('effects'+i),badges:new Map(),order:''}));
function timedEffects(p){
 const effects={...p.status,
  disabled:p.disabledSkill?.until,backup:p.backup?.until,
  perfectDash:p.perfectUntil,perfectBlock:p.blockCounterUntil,shodanForm:p.shodanUntil,
  airChain:p.airChain?.until,ultimateCast:p.ultimateCastUntil};
 const index=match.p.indexOf(p), {tokenBarrage,shodanFinisher}=match;
 if(activeUltimate(p)?.kind==='stand')effects.prediction=Infinity;
 if(tokenBarrage&&tokenBarrage.owner!==index)effects.barrage=tokenBarrage.at+tokenBarrageFrames;
 if(shodanFinisher&&shodanFinisher.owner!==index)effects.finisher=shodanFinisher.at+shodanCutSpacing*shodanCutCount;
 for(const z of match.zones??[]){
  if(z.kind==='relay'&&z.owner===index)effects.relay=z.until;
  if(onPracticeTile(p,z))
   effects.exam=Math.max(effects.exam??0,z.until);
 }
 return effects;
}
function updateStatusHud(p,i){
 const {row,badges}=hudEffects[i], active=timedEffects(p);
 const ids=statusHudKeys.filter(id=>active[id]>match.age);
 const order=ids.join(',');
 if(order!==hudEffects[i].order){
  hudEffects[i].order=order;
  for(const id of ids){
   if(badges.has(id))continue;
   const badge=document.createElement('span'),icon=document.createElement('img'),time=document.createElement('small');
   const detail=document.createElement('span');detail.className='status-detail';
   badge.className='status-effect';badge.setAttribute('role','img');
   badge.style.setProperty('--status-color',statusArt[id][1]);
   icon.src=statusSpriteUrls[id];icon.alt='';icon.width=24;icon.height=24;
   time.setAttribute('aria-hidden','true');
   badge.append(icon);badge.append(detail);badge.append(time);
   badges.set(id,{badge,time,detail});
  }
  row.replaceChildren(...ids.map(id=>badges.get(id).badge));
 }
 for(const id of ids){
  const {badge,time,detail}=badges.get(id), frames=active[id]-match.age;
  const seconds=frames===Infinity?'':frames<60?(Math.ceil(frames/6)/10).toFixed(1):String(Math.ceil(frames/60));
  const u=p.ultimate;
  const text=id==='prediction'?(tokenLabels[u.prediction]??(u.correct?'Respuesta':u.correct===false?'Contexto nuevo':'Leyendo patrón')):'';
  hudText(time,seconds);
  time.hidden=!seconds;
  hudText(detail,text);
  detail.hidden=!text;
  const title=[statusArt[id][0],text,seconds?seconds+' s':''].filter(Boolean).join(' · ');
  if(badge.title!==title){badge.title=title;badge.setAttribute('aria-label',title)}

 }
}
const hudClock=$('clock');
function hudText(element,value){
 if(element.textContent!==value)element.textContent=value;
}
function hudBar(element,percent){
 const value=(Math.round(percent*100)/100)+'%';
 if(element.style.width!==value)element.style.width=value;
}
function hud(){
 match.p.forEach((p,i)=>{
  const ui=hudPlayers[i], remaining=dashRemaining(p), u=activeUltimate(p);
  hudText(ui.name,p.f.name);
  hudBar(ui.hp,p.health/roundHealth(p)*100);
  updateStatusHud(p,i);
  hudBar(ui.meter,p.power/maxEnergy*100);
  if(ui.energy.hidden!==!!p.ultimate)ui.energy.hidden=!!p.ultimate;
  const abilities=hudAbilities[i],dash=abilities[4],superGauge=abilities[5];
  const book=kit(p), restricted=restrictions(p);
  for(let slot=0;slot<4;slot++){
   const icon=abilities[slot];
   const move=book[slot]?.[1]==='solderEmber'&&!p.solderEquipped?null:book[slot];
   if(icon.ring.hidden!==!move)icon.ring.hidden=!move;
   if(!move)continue;
   const [name,,mark,seconds]=move;
   const status=p.disabledSkill?.slot===slot&&p.disabledSkill.until>match.age||restricted===slot;
   hudBinding(icon,i,skillKeys[slot]);
   const cableAttack=p.solderEquipped&&(slot===0||slot===1||slot===3);
   hudAbility(icon,skillName(p,move[1],name),mark,fighterColor(p),status?null:cableAttack?0:Math.max(0,skillTime(p,slot)-match.age),seconds*60,'Inhabilitada');
   hudSkillArt(icon,p,slot,generatedCombatArt[generatedSkillIcons[move[1]]]??null);
  }
  hudBinding(dash,i,7);
  hudAbility(dash,'Dash','','#88dbff',remaining,dashRecharge,'',false);
  hudBinding(superGauge,i,8);
  const superRemaining=p.ultimate?Math.max(0,Math.max(p.nextSuperAt??0,p.ultimateCastUntil??p.shodanUntil??0)-match.age):null;
  hudAbility(superGauge,'Superataque','','#ff746f',superRemaining,book[5][3]*60,'Requiere definitiva',false);
  hudText(ui.ultimate,p.attack?.type==='super'?p.attack.data.name:
   superReady(p)?'Superataque listo':u?book[4][0]:ultimateReady(p)?'Definitiva lista':'');
  hudText(ui.round,'◆'.repeat(match.wins[i])+'◇'.repeat(2-match.wins[i]));
 });
 const timed=match.timer!=null;
 hudText(hudClock,timed?String(Math.ceil(match.timer/60)):'∞');
 const clockLabel=timed?'Tiempo restante del asalto':'Sin límite de tiempo';
 if(hudClock.dataset.label!==clockLabel){
  hudClock.dataset.label=clockLabel;hudClock.setAttribute('aria-label',clockLabel);
 }
}
const cpuProfiles={
 easy:{decision:29,variation:24,light:.64,heavy:.53,air:.57,cover:.12,evade:1,comboGuard:0,comboLinks:1,skill:.96,ultimate:.84},
 normal:{decision:13,variation:18,light:.48,heavy:.29,air:.28,cover:.24,evade:.93,comboGuard:.16,comboLinks:Infinity,skill:.86,ultimate:.7},
 hard:{decision:7,variation:10,light:.38,heavy:.19,air:.12,cover:.38,evade:.83,comboGuard:.30,comboLinks:Infinity,skill:.77,ultimate:.55}
};
function input(index,p,q){
 if(index===1&&match.training)return trainingInput(p);
 if(index===0||local){
  const b=binds[index];
  return [keys.has(b[0]),keys.has(b[1]),jumpInputs.has(b[2]),keys.has(b[3]),attackInputs[index].slice(),keys.has(b[6]),dashInputs.has(b[7]),guardInputs.get(b[3])??0,ultimateInputs.has(b[8]),skillKeys.findIndex(i=>skillInputs.has(b[i]))];
 }
 const dist=Math.abs(q.x-p.x);
 const profile=cpuProfiles[match.cpuDifficulty]??cpuProfiles.normal;
 if(--p.ai<=0){p.ai=profile.decision+Math.random()*profile.variation;p.choice=Math.random()}
 const advance=dist>112&&p.choice>.16, retreat=dist<135&&p.choice<.12;
 const a=p.attack, canFollow=a?.step!=null&&a.step<Math.min(lastStrike(p),profile.comboLinks)&&!a.queued.length&&a.t>=a.data.start;
 const commands=[];
 if(p.airChain&&p.airChain.until>=match.age&&p.choice>profile.air)commands.push('light');
 else if(!a&&perfectReady(p)&&dist<285)commands.push('heavy');
 else if(!a||canFollow){
  if(p.choice>profile.light&&dist<=(a?136:106))commands.push('light');
  else if(p.choice>profile.heavy&&dist<146)commands.push('heavy');
 }
 const evade=p.choice>profile.evade&&dist<155&&q.attack&&q.attack.t===q.attack.data.start-3;
 const cover=p.choice<profile.cover&&!!q.attack;
 const chainTap=p.comboStunUntil>=match.age&&q.attack?.step>0
  &&q.attack.t===q.attack.data.start-2&&p.choice<profile.comboGuard;
 const skill=p.choice>profile.skill&&dist<390?
  Math.min(3,Math.floor((p.choice-profile.skill)*4/(1-profile.skill))):-1;
 return [advance&&p.face<0||retreat&&p.face>0,advance&&p.face>0||retreat&&p.face<0,
 p.choice>.95&&dist<=112&&!a&&!q.attack,cover,commands,
 false,evade,chainTap||(cover&&!p.guard&&!p.stun),p.choice>profile.ultimate&&(ultimateReady(p)||superReady(p)&&dist<230),skill];
}
function burst(x,y,color,n=18){
 for(let j=0;j<n;j++){const a=Math.random()*Math.PI*2,s=2+Math.random()*10;match.fx.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:14+Math.random()*15,color})}
}
function damage(p,q,amount,dir,linked=false,unblockable=false,attackType=null,noStun=false,group,projectile=false){
 if(ultimateTransitioning(q))return;
 const block=!unblockable&&q.guard&&q.face===-dir;
 if(block&&q.perfectBlockAge===match.age)return;
 if(block&&q.guardTap!==undefined&&match.age-q.guardTap<q.guardTapWindow){
  perfectBlock(q,dir);return;
 }
 if(block&&activeStatus(q,'debug')){q.status.debug=0;setStatus(q,'debugReady',300)}
 if(block){
  q.guardImpact=match.age;
  q.guardRecoveryUntil=Math.max(q.guardRecoveryUntil??0,match.age+8);
  q.guardTap=undefined;
 }
 // Projectiles keep the thrower's damage even if the duo swaps before contact.
 const usesDiego=p.f.duo&&(attackType==='duoTurron'||attackType==='duoCloud'||p.duoActor!==1&&attackType!=='duoLeash');
 const power=p.f.power*(usesDiego?.85:1);
 if(!block||!projectile){
  const blockedScale=activeStatus(p,'sande')?.11:.22;
  const dealt=skillDamage(p,q,amount,block,attackType,group)*power*(block?blockedScale:1);
  applyHealth(q,ultimateDamageModifier(p,q,dealt,block));
 }
 addPower(q,block?9:13);addPower(p,8);
 if(!block&&hasOds(p,7)&&!specialReady(p))p.nextSpecialAt=Math.max(match.age,p.nextSpecialAt-24);
 if(noStun||activeStatus(q,'sande')||activeStatus(q,'sai')||q.attack?.armored){
  burst(q.x,floor+q.y-110,fighterColor(p),5);return;
 }
 const hitStun=block?8:p.f.randomArsenal?(linked?64:26):linked?35:15;
 q.stun=Math.max((q.guardLockUntil??0)-match.age,hitStun);
 q.flash=block?0:8;q.v=dir*(block?3.5:linked?3:8);
 if(!block){
  q.attack=null;q.dodge=null;q.perfectUntil=0;q.blockCounterUntil=0;q.walk=0;q.airChain=null;
  q.guardTap=undefined;q.guardRecoveryUntil=0;q.defenseDashUntil=0;
  q.comboStunUntil=linked?match.age+hitStun:0;q.comboGuardTap=undefined;
 }
 const x=q.x-dir*23,y=floor+q.y-110;
 match.hitFX.push({x,y,dir,at:match.age,blocked:block,color:block?'#85d5ff':fighterColor(p),
  shape:p.f.motion.shape,size:clamp(amount/12,.75,1.7)});
 burst(x,y,block?'#85d5ff':fighterColor(p),block?6:11);
 match.shake=block?3:7;soundEffect(block?'block':(amount>=11?'heavy':'hit'),q.x);
}
function perfectBlock(p,dir){
 p.guardTap=undefined;p.comboGuardTap=undefined;p.comboStunUntil=0;p.perfectBlockAge=match.age;p.guardImpact=match.age;p.perfectUntil=0;
 p.guardLockUntil=match.age+perfectGuardLock;
 p.guardRecoveryUntil=p.guardLockUntil;p.blockCounterUntil=p.guardLockUntil;
 p.stun=perfectGuardLock;p.flash=0;p.v=dir*2;
 beginSlowMotion('#b1efffa0');
 match.shake=4;
 match.perfectFX.push({kind:'block',x:p.x-dir*43,y:floor+p.y-105,dir:-dir,at:match.age});
 burst(p.x-dir*22,floor+p.y-107,'#b1efff',19);soundEffect('perfectBlock',p.x);
}
function ejectPair(first,second,direction,kick,gap){
 for(const [p,away] of [[first,-direction],[second,direction]]){
  p.x=clamp(p.x+away*gap,52,W-52);
  p.v=away*kick;
  p.ejectionUntil=match.age+22;
  p.walk=0;p.moveVelocity=0;
 }
}
function advanceKnockback(p){
 p.x=clamp(p.x+p.v,52,W-52);
 p.v*=p.ejectionUntil>match.age?.84:.75;
}
function clash(){
 const [first,second]=match.p;
 const direction=Math.sign(second.x-first.x)||1;
 const x=(first.x+second.x)/2, y=floor+(first.y+second.y)/2-111;
 match.clash={x,y,started:match.age};
 ejectPair(first,second,direction,15,20);
 match.priority=null;
 match.shake=12;match.hitStop=4;
 for(const p of match.p){
  p.airChain=null;p.airLift=false;
  if(p.y<0)p.vy=Math.min(p.vy,-2);
  p.stun=13;p.flash=0;p.walk=0;p.dodge=null;p.guardRecoveryUntil=0;p.comboStunUntil=0;p.comboGuardTap=undefined;
  if(p.attack?.step===lastStrike(p)){
   p.attack.done=true;
   p.attack.t=Math.max(p.attack.t,p.attack.data.start+5);
  }else p.attack=null;
 }
 burst(x,y,'#b3deff',29);burst(x,y,'#fff4c2',10);soundEffect('clash',x);
}
function interruptCombo(source,target,hit){
 if(!hit.followup||hit.unblockable||(hit.air?target.y===0:target.y!==0)||target.face!==-hit.dir)return false;
 const timedGuard=target.guard&&target.guardTap!==undefined
  &&match.age-target.guardTap<target.guardTapWindow;
 const timedBreak=target.comboStunUntil>=match.age&&target.comboGuardTap!==undefined
  &&match.age-target.comboGuardTap<target.comboGuardWindow;
 if(!timedGuard&&!timedBreak)return false;
 target.guard=true;target.guardRaised=match.age;
 perfectBlock(target,hit.dir);
 source.attack=null;source.airChain=null;source.stun=8;source.v=-hit.dir*4;
 match.priority=null;
 return true;
}
const shodanCutSpacing=7, shodanCutCount=6;
function shodanCutBeat(target){
 target.flash=3;match.shake=5;
 soundEffect('swing',target.x);
}
function beginShodanFinisher(owner,dir){
 const source=match.p[owner],target=match.p[1-owner];
 match.shodanFinisher={owner,dir,at:match.age};
 match.priority={index:owner,until:match.age+shodanCutSpacing*shodanCutCount};
 for(const p of [source,target]){
  p.v=p.vy=0;p.airChain=null;p.guard=false;
 }
 shodanCutBeat(target);
}
function updateShodanFinisher(){
 const {owner,dir,at}=match.shodanFinisher;
 const source=match.p[owner],target=match.p[1-owner],elapsed=match.age-at;
 clearActionInputs();
 if(elapsed<shodanCutSpacing*shodanCutCount){
  if(target.flash)target.flash--;
  if(elapsed%shodanCutSpacing===0)shodanCutBeat(target);
  return;
 }
 match.shodanFinisher=null;
 source.shodanSheathed=true;
 ejectPair(source,target,dir,19,24);
 source.airLift=target.airLift=false;
 source.vy=-3;target.vy=16;
 target.flash=0;target.slam={color:shodanRed};
 target.stun=Math.max(target.stun,28);
 match.shake=12;
 burst(target.x,floor+target.y-100,shodanRed,15);
 finishRoundIfNeeded();
}
const lockedComboFrames=194;
const ciscoStrikes=[
 {at:0,pose:1,height:118,damage:7,kick:false,impulse:7},
 {at:25,pose:16,height:79,damage:5,kick:true,impulse:12},
 {at:52,pose:13,height:113,damage:5,kick:false,impulse:10},
 {at:80,pose:17,height:118,damage:7,kick:true,impulse:14},
 {at:108,pose:9,height:139,damage:6,kick:false,impulse:13},
 {at:138,pose:13,height:108,damage:6,kick:false,impulse:15},
 {at:175,pose:10,height:139,damage:11,kick:true,impulse:25,finisher:true}
];
const duoStrikes=[
 [0,1,118,4,0],[12,16,85,3,1],[25,8,113,3,0],[39,17,125,3,1],
 [52,9,134,3,0],[64,14,92,3,1],[78,13,112,3,0],[91,16,86,3,1],
 [105,8,117,3,0],[120,17,128,3,1],[135,9,139,3,0],[152,14,102,3,1],
 [175,10,124,10,0]
].map(([at,pose,height,damage,kick],index,list)=>({
 at,pose,height,damage,kick:!!kick,impulse:index===list.length-1?25:kick?7:5,
 finisher:index===list.length-1
}));
const pounceStrikes=Array.from({length:16},(_,i)=>({
 at:i*5+(i===15?6:0),height:72+i%4*10,damage:i===15?10:2.5,
 impulse:i===15?19:0,finisher:i===15
}));
function lockedComboStrikes(technique){
 return technique==='duoFinal'?pounceStrikes:technique==='duoCross'?duoStrikes:ciscoStrikes;
}
function beginLockedCombo(owner,hit){
 const source=match.p[owner],target=match.p[1-owner];
 const duration=hit.technique==='duoFinal'?94:lockedComboFrames;
 match.lockedCombo={owner,dir:hit.dir,at:match.age,technique:hit.technique,duration};
 match.priority={index:owner,until:match.age+duration};
 for(const p of [source,target]){
  p.attack=null;p.guard=false;p.dodge=null;p.v=p.vy=0;
  p.y=0;p.walk=0;p.moveVelocity=0;p.airLift=false;p.airChain=null;
  p.guardRecoveryUntil=p.guardLockUntil=p.blockCounterUntil=p.perfectUntil=p.defenseDashUntil=0;
  p.guardTap=p.comboGuardTap=undefined;p.comboStunUntil=0;p.stun=0;
 }
 const middle=clamp((source.x+target.x)/2,101,W-101);
 source.x=middle-hit.dir*43;target.x=middle+hit.dir*43;
 faceOpponent();
 clearActionInputs();
 lockedComboImpact(source,target,hit.dir,lockedComboStrikes(hit.technique)[0],hit.amount);
}
function lockedComboImpact(source,target,dir,strike,amount=strike.damage){
 damage(source,target,amount,dir,false,true,match.lockedCombo.technique,true,match.age);
 target.flash=strike.finisher?12:strike.kick?9:7;
 match.lockedCombo.impulse=strike.impulse;
 match.lockedCombo.finisher=!!strike.finisher;
 const x=target.x-dir*19,y=floor-strike.height;
 match.hitFX.push({x,y,dir,at:match.age,blocked:false,color:strike.kick?'#8beeff':'#dbf7ff',
  shape:'fist',size:strike.finisher?2.45:strike.kick?1.8:1.55});
 match.shake=strike.finisher?21:strike.kick?12:9;
 burst(x,y,strike.kick?'#5ad8ff':'#e5f6ff',strike.finisher?26:15);
 const fastCombo=['duoCross','duoFinal'].includes(match.lockedCombo.technique);
 soundEffect(fastCombo&&!strike.finisher&&!strike.kick?'hit':'heavy',target.x);
}
function updateLockedCombo(){
 const combo=match.lockedCombo, {owner,dir,at}=combo, elapsed=match.age-at;
 const source=match.p[owner],target=match.p[1-owner];
 clearActionInputs();
 if(elapsed>=combo.duration){
  match.lockedCombo=null;match.priority=null;target.flash=0;
  target.v=dir*16;source.v=-dir*4;target.stun=16;
  finishRoundIfNeeded();
  return;
 }
 if(combo.impulse>.45){
  const before=target.x;
  target.x=clamp(before+dir*combo.impulse,52,W-52);
  const follows=target.x-before;
  const sourceShift=combo.finisher?-dir*combo.impulse*.38:follows||-dir*combo.impulse*.30;
  source.x=clamp(source.x+sourceShift,52,W-52);
  combo.impulse*=.68;
 }
 if(target.flash)target.flash--;
 const strikes=lockedComboStrikes(combo.technique);
 if(combo.technique==='duoCross'&&strikes.some(move=>move.at===elapsed+7)){
  relayDuoMember(source);
 }
 const strike=strikes.find(move=>move.at===elapsed);
 if(strike)lockedComboImpact(source,target,dir,strike);
}
function resolveContacts(contacts){
 if(contacts[0].length&&contacts[1].length&&!match.p.some(p=>p.attack?.armored)){clash();return}
 for(const [i,hits] of contacts.entries()){
  if(!hits.length)continue;
  match.priority={index:i,until:match.age+11};
  const source=match.p[i], target=match.p[1-i];
  for(const hit of hits){
   if(invulnerable(target))continue;
   if(!activeStatus(source,'nonrepudiation')&&interruptCombo(source,target,hit))continue;
   const guarded=!hit.unblockable&&target.guard&&target.face===-hit.dir;
   if(!guarded&&activeStatus(source,'nonrepudiation'))source.status.nonrepudiation=0;
   if(!guarded&&(hit.technique==='punch255'||hit.technique==='duoCross'||hit.technique==='duoFinal')){
    beginLockedCombo(i,hit);return;
   }
   if(!guarded&&hit.superHit&&source.f.attackMechanic==='stand'){
    beginTokenBarrage(i,hit.amount,hit.dir);
    return;
   }
   damage(source,target,hit.amount,hit.dir,hit.linked,hit.unblockable,hit.attackType,hit.noStun,hit.group,hit.projectile);
   if(!guarded&&hit.technique&&(hit.technique==='duoTurron'||target.health>0&&
    (hit.technique==='maintenance'||!target.attack?.armored&&!activeStatus(target,'sande'))))techniqueHit(source,target,hit);
   if(guarded)continue;
   if(hit.impact&&!hit.noStun&&!target.attack?.armored&&!activeStatus(target,'sande')&&!activeStatus(target,'sai')){
    match.hitStop=Math.max(match.hitStop,hit.impact);
    match.shake=Math.max(match.shake,hit.impact===4?15:hit.impact===1?6:10);
    if(hit.impact===4)target.v=hit.dir*13;
   }
   if(hit.debugPush&&!target.attack?.armored)target.v=hit.dir*15;
   if(hit.attackType==='heavy'&&target.y===0&&source.attack?.type==='heavy'&&source.attack.started===hit.group)source.attack.hitAt=source.attack.t;
   if(hit.superHit&&!hit.noStun&&!target.attack?.armored&&!activeStatus(target,'sande')){target.v=hit.dir*17;target.stun=Math.max(target.stun,28);match.shake=19;match.hitStop=6}
   if(activeStatus(target,'sande')||target.attack?.armored)continue;
   if(source.f.duo&&(hit.attackType==='light'||hit.attackType==='heavy')){
    const heavy=hit.attackType==='heavy';
    target.v=hit.dir*(hit.linked?(heavy?9:7):(heavy?18:13));
   }
   if(hit.airFinisher){
    if(shodanRevealed(source)){beginShodanFinisher(i,hit.dir);return}
    const x=(source.x+target.x)/2, y=floor+(source.y+target.y)/2-111;
    match.finisherFX.push({target:1-i,shape:source.f.motion.shape,color:fighterColor(source),x,y,at:match.age});
    ejectPair(source,target,hit.dir,19,24);
    source.airLift=false;source.airChain=null;source.vy=Math.min(source.vy,-3);
    burst(x,y,fighterColor(source),26);burst(x,y,'#fff2ca',12);
    target.vy=Math.max(target.vy,16);
    target.airLift=false;
    target.slam={color:fighterColor(source)};
    target.stun=Math.max(target.stun,28);
    match.hitStop=6;match.shake=19;
    soundEffect('slam',x);
    continue;
   }
   if(target.health<=0)continue;
   if(hit.launcher){
    source.y=target.y=-165;
    source.vy=target.vy=0;source.airLift=target.airLift=true;
    source.x=clamp(target.x-hit.dir*Math.min(92,Math.abs(source.x-target.x)),52,W-52);
    source.v=target.v=0;
    const startup=Math.max(airMoves.light.start,airMoves.heavy.start);
    const airStartup=source.f.randomArsenal?Math.ceil(startup*waqtdfAttackTimeScale):startup;
    target.stun=airOpeningFrames+airStartup+5;
    target.comboStunUntil=match.age+target.stun;
    source.airChain={count:0,until:match.age+airOpeningFrames};
    motionBurst(source,'land');
   }else if(hit.air&&source.airChain){
    advanceAirHit(source,target,hit.dir,source.attack.type==='air-heavy'?36:28);
    target.v=0;
    source.vy=target.vy=0;
    target.stun=Math.max(target.stun,20);
    const link=source.f.randomArsenal?Math.ceil(airLinkFrames*waqtdfAttackTimeScale):airLinkFrames;
    source.airChain.until=source.airChain.count<maxAirFollowups?match.age+link:-1;
   }
  }
 }
}
function attack(p,type,step=0,queued=[]){
 const selected=p.solderEquipped&&Object.hasOwn(cableMoves,type)?type:null;
 if(selected)type=selected.startsWith('heavy')?'heavy':'light';
 const cableFrom=p.solderEquipped?cablePreviousTip(p):null;
 const shodan=shodanRevealed(p);
 let data=p.f.specialMove?pacedMove(p.f.specialMove,2,2):specials[p.f.kind];
 if(type!=='special'){
  const moves=type==='heavy'?heavyChain:chain;
  const index=step===lastStrike(p,type)?3:Math.min(step,2);
  const move=moves[index];
  const beat=p.f.motion.beat[index]-(type==='light'&&hasOds(p,3)?3:0);
  data={
   ...move,
   damage:p.f.duo?move.damage*.64:move.damage,
   range:move.range+(p.f.duo&&p.duoNext===1?10:0)+(p.f.attackReach?.[type]??0)+(p.f.kind==='stand'?25:0)+shodanAttackReach(p,type,step),
   drive:p.f.kind==='stand'?0:move.drive+(p.f.duo&&step>0?1:0),
   height:type==='heavy'?p.f.heavyImpactHeights[index]:move.height,
   start:move.start+beat,
   link:move.link===undefined?undefined:move.link+beat,
   end:move.end+beat
  };
 }else if(shodan){
  data={...data,range:data.range+shodanAttackReach(p,'special'),end:Math.max(data.end,data.start+27),
   dashFrames:15,dashSpeed:13,unblockable:true};
 }
 if(p.solderEquipped){
  const id=selected??(type==='special'?'rushSkill':type+(type==='light'?1:3));
  data=solderMoveData(data,id);
  const move=cableMoves[id];
  if(move)Object.assign(data,move,{link:step<lastStrike(p,type)?move.link:undefined});
  data.arsenalOpening=step===0;
 }else if(p.f.randomArsenal&&type!=='special')data=katanaChainMove(data,type,step);
 if(type==='heavy')data.debugHeavy=true;
 if(type==='light'||type==='heavy')data.basic=true;
 passiveAttack(p,data);
 if(type==='special'){p.nextSpecialAt=match.age+specialRecharge(p);soundEffect('special',p.x)}
 p.walk=0;p.moveVelocity=0;
 const variant=p.f.duo&&type!=='special'?(step>0?p.attack?.variant??0:Math.floor(Math.random()*3)):null;
 relayDuoMember(p);
 p.attack={type,variant,data:attackPace(p,sandeAttackPace(p,data)),t:0,done:false,step:type==='special'?null:step,queued,started:match.age};
 if(cableFrom)p.attack.cableFrom=cableFrom;
 if(shodan&&type==='special')p.attack.protectedCounter=true;
 observeAction(p,type);
}
function launchBlockCounter(p,commands,guardHeld){
 p.blockCounterUntil=0;p.guardLockUntil=0;p.guardRecoveryUntil=0;
 p.guard=false;p.guardTap=undefined;p.stun=0;p.flash=0;p.v=0;
 const firstLight=commands.findIndex(type=>type.startsWith('light'));
 attack(p,commands[firstLight]??'light',0,commands.slice(firstLight+1,firstLight+1+lastStrike(p)));
 p.attack.protectedCounter=true;
 p.attack.counterGuardHeld=guardHeld;
}
function launchAttack(p,previousHeavy=null){
 const move=p.f.launcher??{start:12,range:113,damage:9};
 let data={...move,range:move.range+(p.f.attackReach?.launcher??0)+shodanAttackReach(p,'launcher'),end:move.start+22,height:105};
 if(p.solderEquipped)data=solderMoveData({...data,arsenalOpening:!previousHeavy},'launcher');
 else if(p.f.randomArsenal)
  Object.assign(data,{arsenalWeapon:0,arsenalVariant:8,arsenalOpening:!previousHeavy,range:160,damage:9,
   drive:1.75,katanaImpact:2});
 if(previousHeavy){
  data.range=Math.max(data.range,previousHeavy.data.range+32);
  data.drive=p.f.kind==='stand'?0:p.f.randomArsenal?3.5:2.4;
  data.comboLauncher=true;
 }
 p.walk=0;p.moveVelocity=0;
 passiveAttack(p,data);
 relayDuoMember(p);
 p.attack={type:'launcher',data:attackPace(p,sandeAttackPace(p,data)),t:0,done:false,step:null,queued:[],started:match.age};
 if(p.f.randomArsenal&&previousHeavy)p.attack.previousArsenalVariant=previousHeavy.data.arsenalVariant;
 observeAction(p,'launcher');
}
function airAttack(p,type){
 p.shodanSheathed=false;
 p.airChain.count++;p.airChain.until=-1;
 const finisher=p.airChain.count===maxAirFollowups;
 const move=finisher?{...airFinisher,pose:p.f.frames[airFinisher.pose]?airFinisher.pose:airMoves.heavy.pose}:airMoves[type];
 const pose=p.airChain.count===2&&p.f.frames[67]?67:move.pose;
 let data={...move,pose,range:Math.max(move.range+(p.f.attackReach?.air??0)+(p.f.kind==='stand'?23:0),p.airChain.stolen?152:0)+shodanAttackReach(p,'air')};
 if(p.solderEquipped)data=solderMoveData(data,finisher?'airFinish':type==='heavy'?'airHeavy':'airLight');
 else if(p.f.randomArsenal)Object.assign(data,{
  arsenalWeapon:0,arsenalVariant:finisher?11:type==='heavy'?10:9,
  range:data.range+(finisher?37:30),drive:data.drive+2.2,katanaImpact:finisher?4:2,
  katanaContact:finisher?3:2
 });
 if(p.airChain.count===2&&p.f.standSprites?.['air-second'])data.standPose='air-second';
 p.airChain.stolen=false;
 passiveAttack(p,data);
 relayDuoMember(p);
 const previousArsenalVariant=p.f.randomArsenal?p.attack?.data.arsenalVariant:undefined;
 p.attack={type:finisher?'air-finisher':'air-'+type,data:attackPace(p,sandeAttackPace(p,data)),t:0,done:false,step:null,queued:[],started:match.age};
 if(previousArsenalVariant!==undefined)p.attack.previousArsenalVariant=previousArsenalVariant;
}
function advanceAirHit(source,target,direction,distance){
 // Move both fighters along the hit direction while keeping their aerial spacing.
 const room=direction>0?W-52-target.x:target.x-52;
 const shift=direction*Math.min(distance,Math.max(0,room));
 source.x+=shift;
 target.x+=shift;
}
function faceOpponent(){
 const [first,second]=match.p;
 const direction=Math.sign(second.x-first.x)||first.face;
 first.face=direction;second.face=-direction;
}
function separateFighters(){
 const [first,second]=match.p;
 if(phasing(first)||phasing(second)||Math.abs(first.y-second.y)>=74)return;
 const side=Math.sign(second.x-first.x)||first.face;
 const left=side>0?first:second, right=side>0?second:first;
 if(right.x-left.x>=72)return;
 const center=clamp((left.x+right.x)/2,88,W-88);
 left.x=center-36;right.x=center+36;
}
function motionBurst(p,type,dir=p.face){
 if(type==='step')soundEffect('step',p.x);
 match.motionFX.push({x:p.x,y:floor+p.y,dir,type,at:match.age,
  shape:p.f.motion.shape,color:fighterColor(p)});
}
function travel(p,dx){
 const airborne=p.y<0||p.vy<0;
 const oldStep=p.walk;
 const sande=activeStatus(p,'sande');
 const speed=p.f.speed*(sande?1.75:1)*(activeStatus(p,'duoTurronSpeed')?1.25:1);
 const relative=dx*p.face, aim=dx*speed*(activeStatus(p,'slowed')?.65:1)*(activeStatus(p,'hindered')?.75:1)*(1-(p.lungStacks??0)*.03)*(relative<0?.85:1)*(airborne?.82:1)*(hasOds(match.p[p===match.p[0]?1:0],13)?.68:1);
 p.moveVelocity=(p.moveVelocity??0)+(aim-(p.moveVelocity??0))*(airborne?.38:.62);
 if(Math.abs(p.moveVelocity)<.1)p.moveVelocity=0;
 p.x+=p.moveVelocity;
 const direction=Math.sign(p.moveVelocity)*p.face;
 if(!p.moveVelocity||airborne)p.walk=0;
 else if(!p.walk)p.walk=direction;
 else if(Math.sign(p.walk)!==direction&&sande){
  const phase=Math.floor(Math.abs(p.walk)*sandeRunCadence)%6;
  p.walk=direction*Math.max(1,((6-phase)%6+.01)/sandeRunCadence);
 }else if(Math.sign(p.walk)!==direction){
  const count=fighterWalks[p.id].forward.length, ratio=walks.forward.length/count;
  const phase=Math.floor(walkCycle(p)/ratio)%count;
  const reversed=(count-phase)%count;
  p.walk=direction*(1+(reversed+.01)*ratio*p.f.motion.steps/walkFramesPerStep);
 }
 else p.walk+=direction*Math.min(1,Math.abs(p.moveVelocity)/p.f.speed+.18);
 if(p.walk&&Math.sign(oldStep)===Math.sign(p.walk)){
  const halfStride=sande?3/sandeRunCadence:p.f.motion.steps/(.6*walkCadence);
  if(Math.floor((Math.abs(p.walk)-1)/halfStride)>Math.floor((Math.abs(oldStep)-1)/halfStride)){
   motionBurst(p,'step',Math.sign(p.moveVelocity));
  }
 }
}
function landSlam(p){
 if(p.shodanSheathed){
  p.shodanSheathed=false;
  p.shodanSheathedLandUntil=match.age+8;
 }
 if(!p.slam)return;
 const {color}=p.slam;
 p.slam=null;p.stun=Math.max(p.stun,22);
 match.slamFX.push({x:p.x,color,at:match.age});
 match.shake=Math.max(match.shake,13);
 burst(p.x,floor-7,color,19);
 soundEffect('slam',p.x);
}
function airSequenceActive(){
 return match.p.some(({attack,airChain})=>airChain&&(airChain.until>=match.age||
  (attack?.data.landing&&!attack.done&&attack.t<attack.data.start+5)));
}
function advanceJump(p){
 if(p.y===0&&p.vy>=0)return;
 if(p.airLift&&airSequenceActive())return;
 p.y+=p.vy;p.vy+=p.airLift?.35:.69;
 if(p.y<=-202){p.y=-202;p.vy=Math.max(0,p.vy)}
 if(p.y<0)return;
 p.y=0;p.vy=0;p.airChain=null;p.airLift=false;p.landedAt=match.age;
 landSlam(p);
 if(p.attack?.data.landing){
  p.stun=Math.max(p.stun,p.attack.data.landing);p.attack=null;p.moveVelocity=0;
 }
 motionBurst(p,'land');
 burst(p.x,floor,'#73718c',5);
}
function defenseFrame(p,a){
 const {data,type,step}=a;
 if(step===lastStrike(p))return data.start+(type==='heavy'?23:21);
 if(type==='rush')return data.start+8;
 if(type==='super')return data.start+17;
 if(type==='technique'&&data.dashFrames)return data.start+data.dashFrames+1;
 if(type==='special')return data.start+(p.f.kind==='dash'?(data.dashFrames??9)+1:8);
 return data.start+(a.done?2:5);
}
function finishRoundIfNeeded(){
 if(match.training){
  for(const p of match.p){if(p.health<=0)p.health=roundHealth(p)}
  return;
 }
 const [first,second]=match.p;
 const timedOut=match.timer===0, knockout=first.health<=0||second.health<=0;
 if(knockout||timedOut){
  const won=first.health===second.health?-1:Number(second.health>first.health);
  if(won>=0)match.wins[won]++;
  match.p.forEach((p,i)=>{
   p.lostRound=won>=0&&i!==won;p.down=p.health<=0||p.lostRound;
   if(p.down&&!p.slam&&!(p.ejectionUntil>match.age))p.vy=-4;
   p.guard=false;p.attack=null;p.dodge=null;p.perfectUntil=0;p.guardLockUntil=0;p.guardRecoveryUntil=0;p.walk=0;p.flash=0;
  });
  match.phase='end';match.wait=125;match.roundResult=won<0?'Empate':knockout?'¡K.O.!':'¡Tiempo!';clearInput();soundEffect('finish');
 }
}
function expireEffects(effects,frames){
 // Effects are appended in chronological order.
 let expired=0;
 while(expired<effects.length&&match.age-effects[expired].at>=frames)expired++;
 if(expired)effects.splice(0,expired);
}
function advanceParticles(){
 const particles=match.fx;
 let count=0;
 for(const particle of particles){
  if(--particle.life<=0)continue;
  particle.x+=particle.vx;particle.y+=particle.vy;particle.vy+=.27;
  particles[count++]=particle;
 }
 particles.length=count;
}
function update(refreshHud=true){
 if(!live||paused||match.phase==='over')return;
 if(match.hitStop>0){match.hitStop--;return}
 match.age++;
 if(match.phase!=='play'||match.tokenBarrage||match.shodanFinisher||match.lockedCombo)for(const p of match.p){
  const u=p.ultimate;
  if(!u)continue;
  u.at++;
  if(match.tokenBarrage||match.shodanFinisher||match.lockedCombo){
   if(shodanTransforming(p))p.shodanUntil++;
   if(p.ultimateCastUntil>=match.age)p.ultimateCastUntil++;
   if(u.responseAt!=null)u.responseAt++;
   if(u.nextPrediction>match.age)u.nextPrediction++;
  }
 }
 expireEffects(match.slamFX,24);
 expireEffects(match.finisherFX,25);
 expireEffects(match.hitFX,17);
 expireEffects(match.motionFX,22);
 expireEffects(match.perfectFX,22);
 for(const p of match.p){p.previousX=p.x;p.previousY=p.y;p.previousWalk=p.walk}
 if(match.shake>0)match.shake--;
 advanceParticles();
 if(match.phase==='intro'){if(--match.wait===0){match.phase='play';soundEffect('round')}return}
 if(match.phase==='end'){
   for(const p of match.p){
    if(p.ejectionUntil>match.age)advanceKnockback(p);
    if(p.y<0||p.vy<0){p.vy+=.69;p.y=Math.min(0,p.y+p.vy);if(p.y===0)landSlam(p)}
    if(p.y===0&&p.down&&!p.landed&&125-match.wait>=p.f.motion.drop){
      p.landed=true;burst(p.x,floor,'#9b8fab',9);
    }
   }
   if(--match.wait===0){if(match.wins.includes(2)){
     match.phase='over';const i=match.wins.indexOf(2);$('winner').textContent=i===1&&!local?'Gana la CPU':'Gana '+match.p[i].f.name;
     $('score').textContent=match.wins.join(' — ');$('result').hidden=false;$('rematch').focus();
   }else{match.round++;beginRound()}}return;
 }
 if(match.lockedCombo){
  for(const shot of match.shots){if(shot.until!=null)shot.until++}
  updateLockedCombo();if(refreshHud)hud();return;
 }
 if(match.shodanFinisher){
  for(const shot of match.shots){if(shot.until!=null)shot.until++}
  updateShodanFinisher();if(refreshHud)hud();return;
 }
 if(match.tokenBarrage){
  for(const shot of match.shots){if(shot.until!=null)shot.until++}
  if(updateTokenBarrage())finishRoundIfNeeded();
  if(refreshHud)hud();return;
 }
 if(match.timer!=null)match.timer=Math.max(0,match.timer-1);
 refillTrainingEnergy();
 faceOpponent();
 const inputs=match.p.map((p,i)=>input(i,p,match.p[1-i]));
 clearActionInputs();
 for(const [i,p] of match.p.entries()){
  const commands=inputs[i][4];
  const aerialWindow=p.airChain?.until>=match.age;
  if(!commands.length||p.y>=0||p.stun||!aerialWindow||match.p[1-i].y>=0)continue;
  const restricted=restrictions(p);
  const command=commands.find(order=>order!==restricted);
  if(command)airAttack(p,command);
 }
 match.p.forEach((p,i)=>{
  const [left,right,jump,guard,orders,special,dash,guardPressed,ultimate,chosen]=inputs[i];
  const restricted=restrictions(p);
  let commands=orders.filter(order=>order!==restricted);
  let slot=chosen>=0?chosen:(i===1&&!local&&special?Math.min(3,Math.floor((p.choice-.86)*29)):null);
  if(ultimateTransitioning(p))return;
  if(slot===1&&p.backup&&p.health>0&&restricted!==1&&!(p.disabledSkill?.slot===1&&p.disabledSkill.until>match.age)){returnBackup(p);return}
  if(activeStatus(p,'paralyzed')){p.guard=false;p.walk=0;advanceJump(p);return}
  const preciseGuard=Number(guardPressed)===1&&match.age-(p.lastGuardPress??-Infinity)>=guardTapInterval;
  if(guardPressed){
   p.lastGuardPress=match.age;
   if(!preciseGuard){p.guardTap=undefined;p.comboGuardTap=undefined}
  }
  if(preciseGuard&&p.stun&&p.comboStunUntil>=match.age){
   p.comboGuardTap=match.age;p.comboGuardWindow=guardWindow();
  }
  const dx=Number(right)-Number(left);
  if(p.solderEquipped&&p.y===0){
   const relative=dx*p.face;
   commands=commands.map(type=>cableInput(type,relative));
   const extra=slot===0?'heavy2':slot===1?'heavy3':slot===3?'heavy4':null;
   if(extra){if(restricted!==slot&&!(p.disabledSkill?.slot===slot&&p.disabledSkill.until>match.age))commands.push(extra);slot=null}
  }
  let a=p.attack;
  if(jump&&a?.type==='heavy'&&(a.hitAt===undefined?a.t<=a.data.start+4:a.t<=a.hitAt+12)){
   a.launcherQueued=true;
  }
  const canPrepareDefense=a&&!(a.data.technique==='missiles'&&a.armored)&&p.y===0&&!p.stun&&!p.dodge;
  if(dash&&dashReady(p)&&canPrepareDefense&&a.t+4>=defenseFrame(p,a)){
   p.defenseDashUntil=match.age+4;
  }
  const wantsDash=restricted!=='dash'&&(dash||p.defenseDashUntil>=match.age);
  const dashAvailable=wantsDash&&dashReady(p);
  const canEndAttack=canPrepareDefense&&a.t>=defenseFrame(p,a);
  const dashCancel=canEndAttack&&dashAvailable;
  if(a?.counterGuardHeld&&!guard)a.counterGuardHeld=false;
  if(canEndAttack&&(dashCancel||guard&&!a.counterGuardHeld||guardPressed)){
   if(p.solderEquipped)p.cableReturn={tip:cablePreviousTip(p),at:match.age};
   p.attack=null;a=null;
  }
  if(a?.step!=null&&a.step<lastStrike(p)&&commands.length){
   a.queued.push(...commands.slice(0,lastStrike(p)-a.step-a.queued.length));
  }
  const guardLocked=p.guardLockUntil>match.age;
  const blockRecovery=p.guardRecoveryUntil>match.age;
  const wasGuard=p.guard;
  p.guard=(guard||guardPressed)&&p.y===0&&!a&&!p.dodge&&(!p.stun||blockRecovery);
  if(p.guard){
   if(!wasGuard)p.guardRaised=match.age;
   if(preciseGuard){
    p.guardTap=match.age;p.guardTapWindow=guardWindow();
   }
   p.walk=0;p.moveVelocity=0;
  }
  if(p.solderEquipped)advanceCablePlane(p);
  if(!p.guard)p.guardTap=undefined;
  if(p.flash)p.flash--;
  const suspended=p.airLift&&airSequenceActive();
  if(!suspended)advanceKnockback(p);
  const aerialEscape=p.y<0&&p.airLift&&match.p[1-i].attack?.data.landing&&match.p[1-i].airChain;
  const canDash=dashAvailable&&!a&&!p.dodge&&(aerialEscape||
   (p.y===0&&(blockRecovery||(!p.stun&&!guardLocked&&(!p.guard||dashCancel)))));
  const canCounter=commands.some(type=>type.startsWith('light'))&&blockCounterReady(p)&&p.y===0&&!a&&!p.dodge;
  if(canCounter)launchBlockCounter(p,commands,guard);
  else if(canDash){
   p.stun=0;p.v=0;p.defenseDashUntil=0;
   startDash(p,dx||p.face);advanceDash(p,commands,false);
  }else if(p.stun||guardLocked){
   p.stun=Math.max(0,p.stun-1);p.walk=0;p.moveVelocity=0;
  }else if(p.dodge){
   if(slot===0&&skillAvailable(p,0))p.dodge.special=true;
   if(!activeStatus(p,'slowed')||match.age%3!==0)advanceDash(p,commands,false);
  }
  else if(!a&&!p.guard){
   if(!suspended)travel(p,dx);
   if(p.y===0){
    if(ultimate&&superReady(p))launchSuper(p);
    else if(ultimate&&ultimateReady(p))activateUltimate(p);
    else if(jump&&restricted!=='launcher')launchAttack(p);
    else if(slot!==null&&(skillAvailable(p,slot)))playTechnique(p,slot);
    else if(commands.length){
     if(perfectReady(p))launchRush(p);
     else attack(p,commands[0],0,commands.slice(1,lastStrike(p)+1));
    }
   }
  }
  advanceJump(p);
  p.x=clamp(p.x,52,W-52);
 });
 faceOpponent();
 const contacts=[[],[]];
 for(const [i,p] of match.p.entries()){
  const a=p.attack;
  if(!a)continue;
  const d=a.data;
  if(activeStatus(p,'paralyzed')){a.slowFrame=true;continue}
  if(activeStatus(p,'slowed')&&a.t+1!==a.data.start){
   p.skillSlowTick=(p.skillSlowTick??0)+1;
   if(p.skillSlowTick%3===0){a.slowFrame=true;continue}
  }
  if(activeStatus(p,'hindered')){
   p.maintenanceAttackTick=(p.maintenanceAttackTick??0)+1;
   if(p.maintenanceAttackTick%4===0){a.slowFrame=true;continue}
  }
  a.slowFrame=false;a.t++;
  if(d.technique==='duoFinal'&&!a.done&&a.t>=d.start-14&&a.t<=d.start){
   const distance=(match.p[1-i].x-p.x)*p.face-72;
   p.x=clamp(p.x+p.face*Math.min(16,Math.max(0,distance)),52,W-52);
  }
  if(d.drive&&!d.landing&&a.t<=d.start&&(a.type!=='super'||a.t>=d.start-9)){
   const drive=d.basic&&d.arsenalWeapon===0?d.drive*(a.t>=d.start*.6?1.8:.48):d.drive;
   const distance=a.type==='super'||d.comboLauncher?Math.max(0,(match.p[1-i].x-p.x)*p.face-72):drive;
   p.x=clamp(p.x+p.face*Math.min(drive,distance),52,W-52);
  }
  if(d.landing&&a.t>=d.start-6&&a.t<=d.start){
   const target=match.p[1-i];
   const space=Math.max(0,(target.x-p.x)*p.face-72);
   p.x+=p.face*Math.min(space,4+d.drive);
  }
  if((a.type==='special'&&p.f.kind==='dash'||d.dashFrames)&&a.t>=d.start&&a.t<d.start+(d.dashFrames??9))
   p.x=clamp(p.x+p.face*(d.dashSpeed??11),52,W-52);
 }
 separateFighters();faceOpponent();
 match.p.forEach((p,i)=>{
  const a=p.attack;if(!a||a.slowFrame)return;
  const q=match.p[1-i], d=a.data;
  if(d.technique==='missiles')advanceNetbeanSalvo(p);
  if(a.t===d.start){
   if(d.technique)techniqueStart(p,q,d.technique);
   if(a.type==='super'){
    match.shake=d.grounded?21:15;burst(p.x+p.face*90,floor+p.y-d.height,fighterColor(p),29);
    soundEffect('super',p.x);
   }
   if(a.type==='special'&&p.f.kind==='quake')match.shake=13;
   if(d.speed){
    const superHit=a.type==='super', kind=d.projectileKind??(superHit?'super-'+p.f.kind:p.f.kind);
    const leash=d.technique==='duoLeash';
    const scale=p.f.artScale??1;
    const origin=leash?76*scale:56;
    const height=leash?148*scale:d.projectileKind==='arsenalBlast'?d.height:114;
    match.shots.push({owner:i,x:p.x+p.face*origin,y:floor+p.y-height,v:p.face*d.speed*(hasOds(p,8)?1.4:1),
     d,color:fighterColor(p),kind,superHit,technique:d.technique,group:a.started,until:d.flight?match.age+d.flight:undefined,
     attackType:d.projectileKind==='arsenalBlast'?a.type:undefined,
     linked:d.projectileKind==='arsenalBlast'&&a.step<lastStrike(p),followup:d.projectileKind==='arsenalBlast'&&a.step>0});
   }
   else{
    if(d.arsenalWeapon===undefined&&d.technique!=='meteorSolder')
     burst(p.x+p.face*75,floor+p.y-(p.f.kind==='quake'&&a.type==='special'?13:d.height??112),fighterColor(p),9);
    if(a.type!=='super')soundEffect(a.type==='launcher'?'launcher':'swing',p.x);
   }
  }
  const relativeY=q.y-p.y;
  const vertical=d.grounded?q.y>-42:a.type==='launcher'?(p.y===0&&q.y===0):d.above?relativeY>=-58&&relativeY<d.above:Math.abs(relativeY)<(a.type==='special'&&p.f.kind==='quake'?48:86);
  const circular=d.solderMove==='light3';
  const duration=circular?14:p.f.kind==='dash'&&a.type==='special'?(d.dashFrames===undefined?9:d.dashFrames-1):d.dashFrames?d.dashFrames-1:4;
  const active=circular?[0,5,10].includes(a.t-d.start):a.t>=d.start&&a.t<=d.start+duration;
  const reach=d.range&&vertical&&!a.done&&active;
  if(!reach||(d.landing&&q.y===0))return;
  const forward=(q.x-p.x)*p.face;
  const actual=forward>=(d.solderMove?0:-8)&&Math.abs(forward)<=d.range&&(!d.solderMove||cableHits(p,q,a));
  if(invulnerable(q)){
   if(!q.dodge)return;
   const nearOrigin=Math.abs(q.dodge.origin-p.x)<=d.range;
   if((actual||nearOrigin)&&perfectDash(q,p))a.done=true;
   return;
  }
  if(actual){
   if(circular){
    a.solderHits=(a.solderHits??0)+1;
    a.done=a.solderHits>=3;
   }else a.done=true;
   contacts[i].push({amount:d.damage,dir:p.face,linked:(a.step!=null&&a.step<lastStrike(p))||(!!d.landing&&!d.unblockable),
    followup:a.step>0||!!d.landing||d.comboLauncher,launcher:a.type==='launcher'||d.launcher,air:!!d.landing,
    attackType:a.type,group:a.started,airFinisher:a.type==='air-finisher',superHit:a.type==='super',unblockable:d.unblockable,technique:d.technique,noStun:d.noStun,debugPush:d.debugPush,projectile:d.arsenalWeapon===5,impact:d.solderImpact??d.katanaImpact});
  }
 });
 if(match.shots.length)match.shots=match.shots.filter(s=>{
  if(s.until!==undefined&&match.age>=s.until)return false;
  if(s.technique==='missiles'&&s.spawnedAt===match.age)return true;
  const lastX=s.x;
  s.x+=s.v;
  const q=match.p[1-s.owner];
  if(s.technique==='missiles')steerNetbean(s,q,lastX);
  if(interceptWithRelay(s,lastX))return true;
  const filter=match.zones?.find(z=>z.kind==='fan'&&!z.visualOnly&&z.until>match.age&&z.owner!==s.owner&&
   z.x>=Math.min(lastX,s.x)-27&&z.x<=Math.max(lastX,s.x)+27);
  if(filter){
   burst(s.x,s.y,'#b8e3ff',6);
   return false;
  }
  if(s.technique==='pink'){
   s.vy=(s.vy??-3)+.38;s.y+=s.vy;
   if(s.y>=floor-14){if(s.bounced)return false;s.y=floor-14;s.vy=-4;s.bounced=true}
  }
  if(activeStatus(q,'confidential')&&Math.abs(q.x-s.x)<36+s.d.radius){q.status.confidential=0;return false}
  if(s.evaded)return s.x>-80&&s.x<W+80;
  const withinX=x=>Math.abs(s.x-x)<36+s.d.radius;
  const withinY=Math.abs(s.y-(floor+q.y-105))<66+s.d.radius;
  if(invulnerable(q)&&q.dodge){
   const origin=q.dodge.origin, toward=(origin-lastX)*s.v>=0;
   if(withinY&&(withinX(q.x)||(toward&&withinX(origin)))&&perfectDash(q))s.evaded=true;
  }else if(!invulnerable(q)&&withinY&&withinX(q.x)){
   contacts[s.owner].push({amount:s.d.damage,dir:Math.sign(s.v),superHit:s.superHit,technique:s.technique,attackType:s.attackType??s.technique??'projectile',group:s.group,linked:s.linked,followup:s.followup,projectile:true});return false;
  }
  return s.x>-80&&s.x<W+80;
 });
 resolveContacts(contacts);
 if(match.tokenBarrage||match.shodanFinisher||match.lockedCombo){if(refreshHud)hud();return}
 updateUltimates();
 skillRoundTick();
 for(const [i,p] of match.p.entries()){
  const a=p.attack;
  if(!a)continue;
  if(a.type==='air-finisher'&&a.t===a.data.start+6&&!a.done&&shodanRevealed(p))
   p.shodanSheathed=true;
  const target=match.p[1-i];
  if(a.launcherQueued&&a.hitAt!==undefined&&a.t>=a.hitAt+4&&a.t<=a.hitAt+12&&target.health>0&&target.y===0){
   launchAttack(p,a);
   target.stun=Math.max(target.stun,p.attack.data.start+4);
   target.comboStunUntil=match.age+target.stun;
  }else if(a.queued.length&&a.t>=a.data.link){
   const [next,...remaining]=a.queued;
   attack(p,next,a.step+1,remaining);
   if(p.f.randomArsenal)p.attack.previousArsenalVariant=a.data.arsenalVariant;
   if(a.counterGuardHeld)p.attack.counterGuardHeld=true;
   if(a.type==='light')p.attack.previousCut=a.data.pose;
  }else if(a.t>=a.data.end)p.attack=null;
 }
 finishRoundIfNeeded();
 if(refreshHud)hud();
}
