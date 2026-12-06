function poly(points,fill,stroke,width=2){
 tracePath(points);ctx.closePath();
 if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}
}
function line(points,color,width=2){
 tracePath(points);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
}
function tracePath(points){
 ctx.beginPath();
 if(!points.length)return;
 ctx.moveTo(points[0][0],points[0][1]);
 for(let i=1;i<points.length;i++)ctx.lineTo(points[i][0],points[i][1]);
}
function ellipse(x,y,rx,ry,fill){
 ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();
}
const glowLayers=new Map(), glowSize=128;
function glow(x,y,r,color){
 if(r<=0)return;
 if(lightGraphics())r=Math.min(r,82);
 let layer=glowLayers.get(color);
 if(!layer){
  layer=document.createElement('canvas');
  layer.width=layer.height=glowSize;
  const paint=layer.getContext('2d');
  if(!paint)return;
  const center=glowSize/2;
  const gradient=paint.createRadialGradient(center,center,0,center,center,center);
  gradient.addColorStop(0,color);
  gradient.addColorStop(1,color.slice(0,7)+'00');
  paint.fillStyle=gradient;
  paint.fillRect(0,0,glowSize,glowSize);
  if(glowLayers.size>=48)glowLayers.delete(glowLayers.keys().next().value);
  glowLayers.set(color,layer);
 }
 const smoothing=ctx.imageSmoothingEnabled;
 ctx.imageSmoothingEnabled=true;
 ctx.drawImage(layer,x-r,y-r,r*2,r*2);
 ctx.imageSmoothingEnabled=smoothing;
}
const buildings=Array.from({length:38},(_,i)=>({x:i*34-34,h:65+(i*113%199),w:25+(i*13%48)}));
function paintStage(){
 const sky=ctx.createLinearGradient(0,0,0,540);sky.addColorStop(0,'#101327');sky.addColorStop(.63,'#302644');sky.addColorStop(1,'#8e4a5b');ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
 glow(564,284,250,'#ffb48c50');ellipse(564,258,84,84,'#f1a589');ctx.save();
 ctx.beginPath();ctx.arc(564,258,84,0,7);ctx.clip();for(let j=223;j<350;j+=12){ctx.fillStyle='#95628470';ctx.fillRect(465,j,200,3+(j-223)/16)}ctx.restore();
 buildings.forEach(({x,h,w},i)=>{const y=458-h;ctx.fillStyle=i%2?'#242039':'#1c1c34';ctx.fillRect(x,y,w,h);
 for(let c=5;c<w-4;c+=10)for(let k=9;k<h-4;k+=14){if((c*17+k*13+i*11)%17<5){ctx.fillStyle=i%3?'#ea8dad65':'#91cbfe85';ctx.fillRect(x+c,y+k,3,5)}}
 });
 ctx.fillStyle='#161828';ctx.fillRect(0,454,W,35);ctx.fillStyle='#373751';ctx.fillRect(0,455,W,4);
 for(let x=10;x<W;x+=65){line([[x,452],[x,419]],'#44415c',4);ellipse(x,418,3,3,'#ffb480')}
 line([[0,427],[W,427]],'#5a4a69',2);
 for(const x of [68,1049]){
  poly([[x-36,493],[x-24,212],[x+24,212],[x+39,493]],'#141725','#42435d',3);
  ctx.fillStyle='#3e4565';ctx.fillRect(x-18,223,36,11);ctx.fillStyle='#b8f5ee';ctx.fillRect(x-9,248,18,3);
  glow(x,249,50,'#52fed643');for(let j=0;j<5;j++)line([[x-14,280+j*13],[x+14,280+j*13]],'#44445e');
 }
 const ground=ctx.createLinearGradient(0,473,0,H);ground.addColorStop(0,'#26263e');ground.addColorStop(1,'#11121d');ctx.fillStyle=ground;ctx.fillRect(0,477,W,H-477);
 for(let x=-990;x<2300;x+=130)line([[535+(x-535)*.17,477],[x,H]],'#42445a',1);
 for(const y of [489,508,534,571,618])line([[0,y],[W,y]],'#44435c',1);
 line([[0,478],[W,478]],'#9b6b85',2);

 // The static layer carries crisp rooftop details without per-frame draw calls.
 for(let x=14;x<W;x+=112){
  ctx.fillStyle='#44435a';ctx.fillRect(x,479,2,8);
  ctx.fillStyle='#898199';ctx.fillRect(x+2,480,9,1);
 }
 for(let i=0;i<42;i++){
  const x=(i*163+21)%W,y=536+(i*53)%87;
  ctx.fillStyle=i%3?'#3a394d':'#545064';
  ctx.fillRect(x,y,2+i%4,1);
 }
 for(const x of [68,1044]){
  ctx.fillStyle='#111422';ctx.fillRect(x-14,535,28,12);
  ctx.fillStyle='#626480';ctx.fillRect(x-13,535,26,2);
  ctx.fillStyle='#a5a1b3';
  for(let offset=-10;offset<=10;offset+=4)ctx.fillRect(x+offset,539,1,6);
 }
 ctx.fillStyle='#b8b2cd88';ctx.font='700 13px monospace';ctx.textAlign='center';ctx.fillText('AZOTEA DEL NÚCLEO',560,601);
}
let stageLayer, canvasDisplaySize;
const courtyardImage=new Image();
courtyardImage.decoding='async';
courtyardImage.src=__COURTYARD__;
// Use the visible device pixels, independently of the effects quality preset.
const maxCanvasWidth=2560,maxCanvasHeight=1440;
const canvasSizeObserver=typeof ResizeObserver==='function'?new ResizeObserver(([entry])=>{
 const {width,height}=entry.contentRect;
 if(width>0&&height>0)canvasDisplaySize={width,height};
 else canvasDisplaySize=undefined;
}):null;
canvasSizeObserver?.observe(canvas);
function prepareCanvas(){
 const bounds=canvasDisplaySize??canvas.getBoundingClientRect?.();
 const ratio=globalThis.devicePixelRatio||1;
 const screenWidth=bounds?.width>0?bounds.width*ratio:W;
 const screenHeight=bounds?.height>0?bounds.height*ratio:H;
 const scale=Math.min(1,maxCanvasWidth/screenWidth,maxCanvasHeight/screenHeight);
 const width=Math.max(1,Math.round(screenWidth*scale)),height=Math.max(1,Math.round(screenHeight*scale));
 if(canvas.width!==width||canvas.height!==height){
  canvas.width=width;canvas.height=height;stageLayer=null;
 }
 ctx.setTransform(width/W,0,0,height/H,0,0);
 ctx.imageSmoothingEnabled=false;
}
function stage(){
 if(match.stage==='courtyard'&&courtyardImage.complete&&courtyardImage.naturalWidth){
  ctx.drawImage(courtyardImage,0,0,W,H);
  return;
 }
 if(!stageLayer){
  const layer=document.createElement('canvas');
  layer.width=canvas.width;layer.height=canvas.height;
  const screen=ctx, paint=layer.getContext('2d');
  if(paint){
   try{ctx=paint;paint.setTransform(layer.width/W,0,0,layer.height/H,0,0);paintStage()}
   finally{ctx=screen}
   stageLayer=layer;
  }
 }
 if(stageLayer)ctx.drawImage(stageLayer,0,0,W,H);
 else paintStage();
 ctx.beginPath();
 const t=match.age;
 const count=lightGraphics()?10:32;
 for(let i=0;i<count;i++){
  const x=(i*173+t*(1+i%3)*.35)%W,y=(79+i*47+t*.12)%450,rx=1+i%2;
  ctx.moveTo(x+rx,y);ctx.ellipse(x,y,rx,1,0,0,Math.PI*2);
 }
 ctx.fillStyle='#ffe7bc66';ctx.fill();
}
const particleGroups=new Map();
function drawParticles(blend){
 if(!match.fx.length)return;
 const stride=lightGraphics()?3:1;
 for(let index=0;index<match.fx.length;index+=stride){
  const f=match.fx[index];
  let bands=particleGroups.get(f.color);
  if(!bands){bands=[[],[],[],[]];particleGroups.set(f.color,bands)}
  bands[Math.min(3,Math.max(0,Math.ceil(f.life*4/13)-1))].push(f);
 }
 ctx.lineWidth=3;
 for(const [color,bands] of particleGroups){
  ctx.strokeStyle=color;
  for(let i=0;i<bands.length;i++){
   const particles=bands[i];
   if(!particles.length)continue;
   ctx.beginPath();
   for(const f of particles){
    ctx.moveTo(f.x-f.vx*(1-blend),f.y-f.vy*(1-blend));
    ctx.lineTo(f.x-f.vx*(1.6-blend),f.y-f.vy*(1.6-blend));
   }
   ctx.globalAlpha=(i+1)/4;ctx.stroke();
   particles.length=0;
  }
 }
}
const forwardWalk=[47,76,52,48,77,53,45,78,51];
const walkFallbacks={76:47,77:48,78:45};
const walks={forward:forwardWalk,back:[forwardWalk[0],...forwardWalk.slice(1).reverse()]};
const fighterWalks=fighters.map(fighter=>{
 if(!fighter.skipWalkSlots?.length)return walks;
 const forward=walks.forward.filter(pose=>!fighter.skipWalkSlots.includes(pose));
 return {forward,back:[forward[0],...forward.slice(1).reverse()]};
});
const shodanWalks=fighters.map((fighter,id)=>{
 if(!fighter.shodanFrames)return null;
 const {forward,back}=fighterWalks[id];
 return {
  forward:forward.filter(pose=>fighter.shodanFrames[pose]),
  back:back.filter(pose=>fighter.shodanFrames[pose])
 };
});
const walkCadence=.41;
const walkSubframes=3;
const walkFramesPerStep=forwardWalk.length*.3*walkCadence;
function idlePose(p){return fighters[p.id].idlePose}
function walkCycle(p,blend=1){
 const previous=p.previousWalk??0;
 const walk=Math.sign(previous)===Math.sign(p.walk)?previous+(p.walk-previous)*blend:p.walk;
 return Math.max(0,Math.abs(walk)-1)*walkFramesPerStep/p.f.motion.steps;
}
const lightWindupPose=60,lightApproachPose=61,lightClearPose=62,lightTurnPose=63;
const dashExitPose=73,landPose=74,attackFollowthroughPose=75;
const hitPose=79;
const settlePose=11;
function optionalFrame(p,pose,fallback){return p.f.frames[pose]?pose:fallback}
function justLanded(p){return p.y===0&&match.age-(p.landedAt??-100)<5}
function walkPose(p,phase,direction){
 const cycle=(shodanRevealed(p)&&shodanWalks[p.id])||fighterWalks[p.id];
 const frames=direction>0?cycle.forward:cycle.back;
 const step=Math.floor(phase*frames.length/walks.forward.length);
 const pose=frames[step%frames.length];
 return optionalFrame(p,pose,walkFallbacks[pose]);
}
// Opening arcs are visible before contact. The finisher still ends by sheathing.
const shodanLightPoses=[
 ["light-1-raise-a","light-1-raise-b","light-1-raise-c",1,attackFollowthroughPose],
 ["light-2-backhand-ready","light-2-backhand-ready","light-2-backhand-ready","light-2-backhand-cut","light-2-backhand-end"],
 [13,10,17,lightTurnPose,attackRecoilPose],
 [attackRecoilPose,lightClearPose,1,14,attackFollowthroughPose]
];
const shodanHeavyPoses=[
 [10,17,13,lightTurnPose,attackFollowthroughPose],
 ["heavy-2-sweep-ready","heavy-2-sweep-ready","heavy-2-sweep-ready","heavy-2-sweep-cut","heavy-2-sweep-end"],
 ["heavy-3-rise-ready","heavy-3-rise-ready","heavy-3-rise-ready","heavy-3-rise-cut","heavy-3-rise-end"],
 [10,17,13,14,attackRecoilPose]
];
const shodanMovePoses={
 special:[attackFollowthroughPose,10,13,7,attackRecoilPose],
 launcher:[launcherWindupPose,9,13,launcherPose,18],
 rush:[15,attackFollowthroughPose,13,14,dashExitPose],
 'air-light':[18,21,21,20,19],
 'air-heavy':[18,21,21,20,19],
 'air-finisher':[67,21,66,66,19],
};
const shodanAirSecondPoses=[20,18,18,67,19];
function shodanAttackPose(p){
 const a=p.attack, {start,end}=a.data;
 if(a.type==='super'){
  const phase=superPhase(a);
  if(phase===0&&a.t<start*.37)return 10;
  return [68,17,69,72,70][phase];
 }
 const frames=(a.step==null?(a.data.pose===67?shodanAirSecondPoses:shodanMovePoses[a.type]):
  (a.type==='heavy'?shodanHeavyPoses:shodanLightPoses)[a.step]);
 if(!frames)return null;
 const [ready,load,release,impact,follow]=frames;
 if(a.t<start){
  const progress=a.t/start;
  if(progress<.38)return ready;
  if(progress<.82)return load;
  return release;
 }
 if(a.step===0){
  const elapsed=a.t-start, heavy=a.type==='heavy';
  if(elapsed<(heavy?3:2))return impact;
  if(elapsed<(heavy?6:5))return heavy?attackRecoilPose:lightTurnPose;
  return follow;
 }
 if(a.type==='air-finisher')return a.t<end-4?impact:follow;
 if(a.t<start+7)return impact;
 if(a.t<end-4)return follow;
 return p.y<0?19:idlePose(p);
}
function ciscoCharge(p,blend){
 const combo=match.lockedCombo;
 if(combo&&match.p[combo.owner]===p){
  const time=match.age-combo.at+blend-1;
  const next=lockedComboStrikes(combo.technique).find(strike=>strike.at>time);
  if(!next)return null;
  const length=combo.technique==='duoCross'?7:next.finisher?23:next.kick?16:13;
  const progress=1-(next.at-time)/length;
  return progress>=0?{progress,kick:next.kick,finisher:next.finisher}:null;
 }
 const a=p.attack;
 if(a?.data.technique!=='punch255')return null;
 const time=a.t+blend-1;
 return time<a.data.start?{progress:clamp(time/a.data.start,0,1),kick:false,finisher:false}:null;
}
function lockedComboPose(p,blend){
 const combo=match.lockedCombo;
 if(!combo||match.p[combo.owner]!==p)return null;
 if(combo.technique==='duoFinal')return idlePose(p);
 const duo=combo.technique==='duoCross';
 const time=match.age-combo.at+blend-(duo?0:1);
 const strikes=lockedComboStrikes(combo.technique);
 const last=strikes.findLast(strike=>strike.at<=time)??strikes[0];
 const since=time-last.at;
 if(since<(duo?5:7))return optionalFrame(p,last.pose,idlePose(p));
 const charge=ciscoCharge(p,blend);
 if(charge){
  const pose=charge.kick?(charge.progress<.44?11:16):(charge.progress<.44?attackWindupPose:8);
  return optionalFrame(p,pose,idlePose(p));
 }
 return optionalFrame(p,last.kick?74:attackRecoilPose,idlePose(p));
}
function drawCiscoCharge(charge){
 if(!charge)return;
 const {progress,kick,finisher}=charge;
 const x=kick?25:-9, y=kick?-82:-129;
 const reach=(finisher?61:43)*(1-progress)+12;
 ctx.save();
 ctx.globalAlpha=.16+progress*.65;
 glow(x,y,17+progress*(finisher?36:20),'#48cffa75');
 for(let i=0;i<4;i++){
  const angle=i*Math.PI/2+progress*.82;
  const fromX=x+Math.cos(angle)*reach, fromY=y+Math.sin(angle)*reach*.62;
  line([[fromX,fromY],[x+Math.cos(angle)*(reach-9),y+Math.sin(angle)*(reach-9)*.62],
   [x+Math.cos(angle)*(reach-15),y+Math.sin(angle+.14)*(reach-15)*.62]],i%2?'#ddf8ff':'#59d9ff',2);
 }
 if(finisher)ring(0,-3,31+39*progress,7+progress*4,'#77e4ff',2);
 ctx.restore();
}
function fofaCutPose(p,a,time){
 const t=time-a.data.start;
 if(shodanRevealed(p)){
  if(t<-a.data.start*.45)return 57;
  if(t<0)return 13;
  if(t<9)return 7;
  if(t<15)return 14;
  return attackRecoilPose;
 }
 if(t<-a.data.start*.38)return 57;
 if(t<0)return 60;
 if(t<7)return 75;
 if(t<14)return 7;
 return attackRecoilPose;
}
function spritePose(p,blend=1){
 const ciscoPose=lockedComboPose(p,blend);
 if(ciscoPose!==null)return ciscoPose;
 if(p.down)return match.phase==='end'&&125-match.wait<p.f.motion.drop?idlePose(p):6;
 if(match.phase==='intro'&&match.wait>18)return 5;
 if(p.dodge){
  if(shodanRevealed(p)||p.dodge.frame<dashSpeeds.length-2)return 15;
  return optionalFrame(p,dashExitPose,p.dodge.frame<=dashSpeeds.length?15:11);
 }
 if(p.guard){
  const impactAge=match.age-(p.guardImpact??-100);
  if(p.guardImpact>=(p.guardRaised??0)&&impactAge<6){
   return guardRecoilPose;
  }
  return match.age-(p.guardRaised??-100)<4?guardEntryPose:guardPose;
 }
 if(p.flash&&p.f.frames[hitPose])return hitPose;
 const a=p.attack;
 if(a?.data.technique==='missiles')return idlePose(p);
 if(a?.data.technique==='cut')return fofaCutPose(p,a,a.t+blend-1);
 if(a?.type==='technique'&&techniquePoses[a.data.technique]){
  const pose=techniquePoses[a.data.technique][techniquePhase(a)-1];
  return optionalFrame(p,pose,idlePose(p));
 }
 if(shodanRevealed(p)){
  if(p.y<0&&p.shodanSheathed&&(!a||a.type==='air-finisher'))return 'finisher-fall-sheathed';
  if(!a&&p.y===0&&!p.walk&&p.shodanSheathedLandUntil>match.age)return 'finisher-land-sheathed';
 }
 if(a&&shodanRevealed(p)){
  const pose=shodanAttackPose(p);
  if(pose!=null)return pose;
 }
 if(!a&&justLanded(p))return optionalFrame(p,landPose,settlePose);
 if(a?.type==='launcher'){
  if(a.t<a.data.start)return p.f.frames[launcherWindupPose]?launcherWindupPose:attackWindupPose;
  if(a.t<a.data.start+10)return p.f.frames[launcherPose]?launcherPose:9;
  return p.y<0?18:attackReleasePose;
 }
 if(a?.type==='rush')return a.t<a.data.start-2?15:a.t<a.data.start+10?14:attackRecoilPose;
 if(a?.type==='air-finisher'&&a.t>=Math.max(1,a.data.start-14))return a.data.pose;
 if(a?.data.landing&&a.t>=a.data.start-4&&a.t<a.data.start+16)return a.data.pose;
 if(a?.type==='super'){
  const phase=superPhase(a);
  const slot=superSlots[phase], core=[68,68,69,69,70][phase];
  if(p.f.frames[slot])return slot;
  if(p.f.frames[core])return core;
  if(p.f.duo&&phase===4)return idlePose(p);
  return p.f.kind==='stand'?idlePose(p):[attackWindupPose,attackWindupPose,7,7,attackRecoilPose][phase];
 }
 if(a?.type==='special'){
  if(p.y===0){
   if(a.t<2)return attackWindupPose;
   if(a.t>=2&&a.t<a.data.start-3)return attackApproachPose;
   if(a.t>=a.data.end-9)return a.t<a.data.end-4?attackReleasePose:attackRecoilPose;
  }
  if(a.t>=3&&a.t<a.data.end-5)return 7;
 }
 if(a?.step!=null){
  const impactEnd=a.data.start+(a.type==='heavy'?10:7);
  if(a.t>=a.data.start&&a.t<impactEnd)return a.data.pose;
  if(a.t<a.data.start){
   if(a.step>0&&a.type==='light'&&p.f.lightArcs&&a.previousCut!==undefined)return a.previousCut;
   const customLight=a.type==='light'&&a.step===0&&p.f.frames[lightWindupPose]&&p.f.frames[lightApproachPose];
   if(customLight&&hasDrawTurn(p)){
    if(a.t>=a.data.start-2)return lightTurnPose;
    if(a.t>=a.data.start-4)return lightClearPose;
    if(a.t>=a.data.start-7)return lightApproachPose;
    return lightWindupPose;
   }
   if(a.t>=Math.max(3,a.data.start-4))return customLight?lightApproachPose:attackApproachPose;
   if(customLight)return lightWindupPose;
   if(a.step>0&&a.t<4)return attackReleasePose;
   if(a.step===0||a.type==='heavy')return attackWindupPose;
   return a.t<7?attackRecoilPose:attackWindupPose;
  }
  if(a.t<impactEnd+3&&a.type==='light'&&p.f.lightArcs)return a.data.pose;
  if(a.t<impactEnd+7&&p.f.frames[attackFollowthroughPose])return attackFollowthroughPose;
  if(a.t<impactEnd+5)return attackReleasePose;
  if(a.data.end-a.t<=3)return settlePose;
  if(a.step!==lastStrike(p)||a.t<impactEnd+9)return attackRecoilPose;
  return settlePose;
 }
 if(p.y<0)return p.vy<1?18:19;
 if(p.walk&&!a)return walkPose(p,walkCycle(p,blend),p.walk);
 return idlePose(p);
}
function stance(p){
 if(p.down)return 'down';
 if(match.phase==='intro'&&match.wait>18)return 'intro';
 if(p.dodge)return 'dash';
 if(p.guard)return 'guard';
 if(p.flash)return 'hit';
 if(match.lockedCombo&&match.p[match.lockedCombo.owner]===p)return 'attack';
 if(p.y<0)return 'air';
 if(p.attack||ultimateTransitioning(p))return 'attack';
 if(justLanded(p))return 'land';
 return p.walk?'walk':'idle';
}
function syncTransitions(){
 for(const p of match.p){
  const next=stance(p), previous=p.visualStance;
  if(p.bridge&&match.age-p.bridge.started>=p.bridge.duration)p.bridge=null;
  if(previous===next)continue;
  p.visualStance=next;
  if((next==='idle'||next==='walk')&&p.bridge&&previous==='idle')continue;
  p.bridge=null;
  if(!previous||previous==='intro'||previous==='down'||next!=='walk'&&next!=='idle')continue;
  const duration=previous==='attack'||previous==='dash'?5:4;
  p.bridge={from:previous,started:match.age,duration};
  if(previous==='walk'&&p.previousWalk){
   const phase=Math.max(0,Math.abs(p.previousWalk)-1)*walkFramesPerStep/p.f.motion.steps;
   p.bridge.contact=walkPose(p,phase,p.previousWalk);
   p.bridge.direction=Math.sign(p.previousWalk);
  }
 }
}
function transition(p,blend){
 if(!p.bridge)return null;
 const progress=clamp((match.age-p.bridge.started+blend)/p.bridge.duration,0,1);
 return progress<1?{from:p.bridge.from,contact:p.bridge.contact,direction:p.bridge.direction,progress}:null;
}
function recoveryPose(p,pose,bridge){
 if(!bridge||p.visualStance!=='idle'&&p.visualStance!=='walk'||
    pose==='finisher-land-sheathed')return pose;
 switch(bridge.from){
  case 'attack':
   return bridge.progress<.4?settlePose:pose;
  case 'guard':
   return bridge.progress<.5?guardEntryPose:pose;
  case 'walk':
   if(p.walk)return pose;
   if(bridge.progress<.5&&bridge.contact!==undefined)return bridge.contact;
   return bridge.progress<.75?settlePose:pose;
  case 'dash':
   return !shodanRevealed(p)&&bridge.progress<.5?optionalFrame(p,dashExitPose,settlePose):pose;
  case 'hit':
   return bridge.progress<.5?settlePose:pose;
  default:
   return pose;
 }
}
const damagedSprites=new WeakMap();
function woundLevel(health){
 return health<=20?3:health<=45?2:health<=72?1:0;
}
function battleSprite(sprite,pose,anchor,health){
 const level=woundLevel(health/maxHealth*100);
 if(!level)return sprite;
 let cache=damagedSprites.get(sprite);
 if(!cache){cache=new Map();damagedSprites.set(sprite,cache)}
 const key=level+'|'+(pose===6?'defeat':anchor);
 if(cache.has(key))return cache.get(key);
 const layer=document.createElement('canvas'), w=sprite.naturalWidth??sprite.width,h=sprite.naturalHeight??sprite.height;
 layer.width=w;layer.height=h;
 const paint=layer.getContext('2d');
 paint.imageSmoothingEnabled=false;
 paint.drawImage(sprite,0,0);
 paint.globalCompositeOperation='source-atop';
 const marks=pose===6
  ?[[.45,.31,8],[.63,.43,10],[.28,.6,9],[.73,.5,6],[.51,.7,7],[.39,.54,6]]
  :[[anchor+.065,.43,8],[anchor-.075,.32,6],[anchor+.13,.53,10],[anchor+.07,.20,4],[anchor-.08,.66,9],[anchor+.055,.47,8]];
 for(const [i,[nx,ny,length]] of marks.slice(0,level*2).entries()){
  const x=Math.round(nx*w),y=Math.round(ny*h),dir=i%2?1:-1;
  for(let j=0;j<length;j++){
   const dx=Math.round(j*.68)*dir,dy=Math.round(j*.57);
   paint.fillStyle='#611629';paint.fillRect(x+dx,y+dy,2,j<length*.75?3:2);
   if(j%3!==2){paint.fillStyle=i%2?'#b33a40':'#ed5956';paint.fillRect(x+dx,y+dy,1,1)}
  }
  if(level>1){
   paint.fillStyle='#93232f';paint.fillRect(x-2,y+5,2,2);
   if(level===3)paint.fillRect(x+dir*3,y+8,1,3);
  }
 }
 cache.set(key,layer);
 return layer;
}
function ring(x,y,rx,ry,color,width=2,from=0,to=Math.PI*2,rotation=0,counterclockwise=false){
 ctx.beginPath();ctx.ellipse(x,y,rx,ry,rotation,from,to,to<from);
 ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
}
function sigil(x,y,r,angle,color){
 const verts=Array.from({length:6},(_,i)=>{
  const t=angle+i*Math.PI/3;
  return [x+Math.cos(t)*r,y+Math.sin(t)*r];
 });
 poly(verts,null,color,3);
 poly([verts[0],verts[2],verts[4]],null,color,2);
 poly([verts[1],verts[3],verts[5]],null,color,2);
}
function specialMotion(p,blend){
 const a=p.attack;
 if(a?.type!=='special')return;
 const time=a.t+blend-1;
 const t=time-a.data.start, charge=clamp(time/a.data.start,0,1), color=fighterColor(p);
 const fade=clamp(1-Math.max(t,0)/25,0,1);
 ctx.save();ctx.globalAlpha=fade;
 switch(p.f.kind){
  case 'orb': {
   const r=9+charge*24;
   if(t<6){
    glow(72,-119,r*2,'#aa4aff91');sigil(72,-119,r,time*.15,'#edc3ff');
    for(let i=0;i<5;i++){
     const angle=time*.14+i*Math.PI*.4;
     ellipse(72+Math.cos(angle)*r*1.35,-119+Math.sin(angle)*r*.76,3,3,'#f3d9ff');
    }
   }
   break;
  }
  case 'bolt': {
   if(t<8)for(let i=0;i<3;i++){
    const n=Math.sin(time*1.6+i*2.7)*11;
    const x=45+charge*68;
    line([[26,-123+i*13],[44+n,-141+i*10],[x-11,-114+i*7],[x+12,-124+i*5]],'#48bfff',5);
    line([[26,-123+i*13],[44+n,-141+i*10],[x-11,-114+i*7],[x+12,-124+i*5]],'#deffff',2);
   }
   break;
  }
  case 'seal': {
   const r=17+charge*34;
   if(t<10){
    ring(43,-162,r,r*.75,'#ffe5a0',3,-time*.12,5-time*.12);
    sigil(43,-162,r*.8,-time*.07,'#ffb554');
    for(let i=0;i<6;i++)line([[25+i*9,-3],[25+i*9,-15-charge*(i%3+1)*10]],'#ffda83',2);
   }
   break;
  }
  case 'quake': {
   if(t<0)glow(44,-40,34*charge,'#ff559950');
   else{
    const x=65+t*5;
    ring(x,-5,32+t*6,7+t*.54,'#ff66a1',5);
    ring(x-17,-5,19+t*4,4+t*.38,'#ffb3cf',2);
    if(t<10)glow(x,-8,40+t*4,'#fa498477');
    line([[15,-2],[42+t*2,-16],[73+t*3,-6],[109+t*3,-18],[x+43,-5]],'#ffc4d8',4);
    for(let i=0;i<6;i++){
     const px=34+i*22+t*(i+1)*.6, py=-8-Math.sin(Math.min(t/20,1)*Math.PI)*(18+i*4);
     poly([[px,py],[px+6,py-5],[px+13,py+1],[px+4,py+5]],'#f686a4');
    }
   }
   break;
  }
  case 'dash': {
   if(t<0)line([[35,-139],[37+charge*50,-143]],shodanRevealed(p)?'#ff9690':'#bdfff6',3);
   else if(t<19){
    const sweep=t*.09;
    if(!hasBladeTracking(p)){
     cutRibbon(44,-108,113+t*1.2,65+t*.8,-.36,-1.7+sweep,.8+sweep,color,13);
     ring(39,-112,96+t*1.45,54+t*.72,'#b2fff0',2,-1.69+sweep,.65+sweep,-.36);
    }
    for(let i=0;i<3;i++)line([[-107+t*2,-60-i*18],[-19+t*3,-74-i*18]],shodanRevealed(p)?'#f0505088':'#75ddd888',2);
   }
   break;
  }
 }
 ctx.restore();
}
function easeOut(t){return 1-(1-t)**3}
function hasDrawTurn(p){
 return !!(p.f.frames[lightClearPose]&&p.f.frames[lightTurnPose]&&p.f.lightArcs);
}
function arcPoint(x,y,rx,ry,angle,t){
 const u=Math.cos(t)*rx,v=Math.sin(t)*ry;
 return [x+u*Math.cos(angle)-v*Math.sin(angle),y+u*Math.sin(angle)+v*Math.cos(angle)];
}
function cutRibbon(x,y,rx,ry,angle,from,to,color,width){
 const outer=[],inner=[],edge=[];
 for(let i=0;i<=12;i++){
  const t=i/12,phase=from+(to-from)*t,thickness=width*Math.sin(t*Math.PI*.85);
  outer.push(arcPoint(x,y,rx+thickness,ry+thickness*.48,angle,phase));
  inner.push(arcPoint(x,y,rx-thickness,ry-thickness*.48,angle,phase));
  edge.push(arcPoint(x,y,rx+thickness*.68,ry+thickness*.35,angle,phase));
 }
 poly([...outer,...inner.reverse()],color);
 line(edge.slice(3),'#efffff',2);
}
function hasBladeTracking(p){
 return !!(shodanRevealed(p)&&p.f.shodanFrames)||p.f.frames[1]?.blade;
}
function bladeLine(p,pose,blend=1){
 const form=shodanFrame(p,pose);
 if(form){
  if(!form.blade)return null;
  const {w,h,baseline}=shodanSize(p);
  const skew=attackRigEnabled&&p.attack&&p.attack.data.technique!=='cut'&&p.f.attackRig?
   bladeSkew(attackTuning(p.attack,blend,true,true)):0;
  return form.blade.map(([x,y])=>[(x-.5)*w+skew*(y*h-baseline),y*h-baseline]);
 }
 const frame=p.f.frames[pose],sprite=spriteFrames[pose]?.[p.id];
 if(!frame?.blade||!sprite?.naturalWidth)return null;
 const {w,h}=spriteSize(p,pose,sprite),left=-Math.round(w*frame.anchor);
 return frame.blade.map(([x,y])=>[left+x*w,-h+y*h]);
}
function drawShodanFofaTrail(p,time,blend){
 const high=bladeLine(p,13,blend), low=bladeLine(p,7,blend);
 if(!high||!low)return;
 const [start,,firstTip]=high,[end,,lastTip]=low;
 const firstAngle=Math.atan2(firstTip[1]-start[1],firstTip[0]-start[0]);
 const lastAngle=Math.atan2(lastTip[1]-end[1],lastTip[0]-end[0]);
 const sweep=Math.atan2(Math.sin(lastAngle-firstAngle),Math.cos(lastAngle-firstAngle));
 const firstLength=Math.hypot(firstTip[0]-start[0],firstTip[1]-start[1]);
 const lastLength=Math.hypot(lastTip[0]-end[0],lastTip[1]-end[1]);
 const fade=(1-time/14)**1.25, rim=[], core=[];
 for(let i=0;i<=12;i++){
  const t=i/12, angle=firstAngle+sweep*t, length=firstLength+(lastLength-firstLength)*t;
  const x=start[0]+(end[0]-start[0])*t, y=start[1]+(end[1]-start[1])*t;
  rim.push([x+Math.cos(angle)*(length+5),y+Math.sin(angle)*(length+5)]);
  core.push([x+Math.cos(angle)*(length-17*Math.sin(Math.PI*t)),y+Math.sin(angle)*(length-17*Math.sin(Math.PI*t))]);
 }
 ctx.save();
 ctx.globalAlpha=fade*.78;poly([...rim,...core.reverse()],'#ef2547');
 ctx.globalAlpha=fade*.60;line(rim,'#ff7380',7);
 ctx.globalAlpha=fade;line(rim,'#fff0e8',2.5);
 ctx.restore();
}
function drawFofaCut(p,pose,blend){
 const a=p.attack;
 if(a?.data.technique!=='cut')return;
 const time=a.t+blend-1-a.data.start;
 if(time<0||time>=14)return;
 if(shodanRevealed(p)){drawShodanFofaTrail(p,time,blend);return}
 const blade=bladeLine(p,pose,blend);
 if(!blade)return;
 const [base,middle,tip]=blade, t=time/14, fade=(1-t)**1.5;
 const [bx,by]=base,[tx,ty]=tip;
 const dx=tx-bx,dy=ty-by,length=Math.hypot(dx,dy)||1;
 const nx=-dy/length,ny=dx/length;
 const color=fighterColor(p), edge=shodanRevealed(p)?'#ffe1db':'#e7fffb';
 ctx.save();
 ctx.globalAlpha=fade*.72;
 const thickness=8+Math.sin(t*Math.PI)*9;
 const back=[bx-dx*.32+nx*thickness*2,by-dy*.32+ny*thickness*2];
 poly([back,[bx,by],middle,[tx,ty],[tx-dx*.26+nx*thickness*.4,ty-dy*.26+ny*thickness*.4],
  [bx+dx*.32+nx*thickness,by+dy*.32+ny*thickness]],color);
 ctx.globalAlpha=fade*.94;
 line([base,middle,tip],edge,2.4);
 ctx.globalAlpha=fade*.54;
 for(let i=1;i<=3;i++){
  const u=i*.22, sway=t*(10+i*3);
  const x=bx+dx*u+nx*sway,y=by+dy*u+ny*sway;
  line([[x-dx*.18,y-dy*.18],[x,y]],color,2);
 }
 ctx.restore();
}
function bladeSweep(p,pose,blend){
 const a=p.attack;
 if(!a||a.type==='air-finisher')return;
 const time=a.t+blend-1-a.data.start;
 if(time< -5||time>=12)return;
 const blade=bladeLine(p,pose,blend);
 if(!blade)return;
 const sample={...p,attack:{...a,t:Math.max(0,a.t-4)}};
 const previousPose=spritePose(sample,blend);
 const past=previousPose===pose?null:bladeLine(sample,previousPose,blend);
 ctx.save();
 const fade=1-clamp(Math.max(0,time)/12,0,1);
 if(past){
  const [base,,tip]=blade,[oldBase,,oldTip]=past;
  const start=Math.atan2(oldTip[1]-oldBase[1],oldTip[0]-oldBase[0]);
  const end=Math.atan2(tip[1]-base[1],tip[0]-base[0]);
  const turn=Math.atan2(Math.sin(end-start),Math.cos(end-start));
  const oldRadius=Math.hypot(oldTip[0]-oldBase[0],oldTip[1]-oldBase[1]);
  const radius=Math.hypot(tip[0]-base[0],tip[1]-base[1]);
  const rim=[],roots=[];
  for(let i=0;i<=12;i++){
   const t=i/12,angle=start+turn*t,length=oldRadius+(radius-oldRadius)*t;
   const x=oldBase[0]+(base[0]-oldBase[0])*t,y=oldBase[1]+(base[1]-oldBase[1])*t;
   rim.push([x+Math.cos(angle)*length,y+Math.sin(angle)*length]);
   roots.push([x+Math.cos(angle)*length*.3,y+Math.sin(angle)*length*.3]);
  }
  ctx.globalAlpha=fade*.29;
  poly([...rim,...roots.reverse()],fighterColor(p));
  ctx.globalAlpha=fade*.72;
  line(rim.slice(3),fighterColor(p),3);
 }
 ctx.globalAlpha=fade*.68;
 line(blade,fighterColor(p),5);
 line(blade,shodanRevealed(p)?'#ffb6b5':'#edffff',2);
 ctx.restore();
}
function katanaTrailPoint(path,frame,progress,radius){
 const [guardX,guardY,tipX,tipY,sweep,vertical]=path;
 const {left,top,w,h}=frame;
 const dx=(tipX-guardX)*w,dy=(tipY-guardY)*h;
 const angle=(progress-1)*sweep;
 const cos=Math.cos(angle),sin=Math.sin(angle);
 return [
  left+guardX*w+radius*(dx*cos-dy*sin)-7*(1-progress),
  Math.min(-3,top+guardY*h+radius*(dy+(dx*sin+dy*cos-dy)*vertical))
 ];
}
function katanaBladeSegment(p,frame){
 const sprite=characterImage(frame.src);
 if(!sprite.complete||!sprite.naturalWidth)return null;
 const {w,h}=spriteSize(p,idlePose(p),sprite,frame);
 const left=-Math.round(w*frame.anchor),top=-Math.round(h*frame.baseline);
 const [gx,gy,tx,ty]=frame.blade;
 return {guard:[left+gx*w,top+gy*h],tip:[left+tx*w,top+ty*h]};
}
function katanaSweepPoint(from,to,progress,radius,vertical=1,sweep=0,activeSweep){
 const [gx,gy]=from.guard,[nx,ny]=to.guard;
 const dx=from.tip[0]-gx,dy=from.tip[1]-gy,ex=to.tip[0]-nx,ey=to.tip[1]-ny;
 const initial=Math.atan2(dy,dx);
 let turn=Math.atan2(dx*ey-dy*ex,dx*ex+dy*ey);
 // Select the authored rotation while keeping the end angle exactly on the blade.
 if(activeSweep!==undefined){
  const revolution=Math.PI*2;
  turn+=Math.round((activeSweep-turn)/revolution)*revolution;
 }else if(Math.abs(turn)>Math.PI*.82&&sweep&&Math.sign(turn)!==Math.sign(sweep)){
  turn+=Math.sign(sweep)*Math.PI*2;
 }
 const angle=initial+turn*progress;
 const length=(Math.hypot(dx,dy)*(1-progress)+Math.hypot(ex,ey)*progress)*radius;
 const chordY=dy*(1-progress)+ey*progress;
 return [
  gx+(nx-gx)*progress+Math.cos(angle)*length,
  gy+(ny-gy)*progress+Math.sin(angle)*length*vertical+chordY*radius*(1-vertical)
 ];
}
function drawTrackedKatana(p,attack,motion){
 const {cutFrame,arsenalVariant,trailStrength}=motion;
 if(cutFrame<1||trailStrength<=0)return;
 const {frames,sweep,vertical,activeSweep}=p.f.katanaMoves[arsenalVariant];
 const from=katanaBladeSegment(p,frames[cutFrame-1]),to=katanaBladeSegment(p,frames[cutFrame]);
 if(!from||!to)return;
 const outline=[],inside=[];
 const power=attack.data.katanaImpact??0;
 const first=cutFrame===1?.44:power>=4?.04:.17;
 const width=.34+power*.055;
 const turn=cutFrame===2?activeSweep:undefined;
 for(let i=0;i<=10;i++){
  const progress=first+(1-first)*i/10;
  outline.push(katanaSweepPoint(from,to,progress,1,vertical,sweep,turn));
  inside.push(katanaSweepPoint(from,to,progress,1-width*Math.sin(Math.PI*i/10),vertical,sweep,turn));
 }
 ctx.save();
 ctx.globalAlpha=trailStrength*.48;
 poly([...outline,...inside.reverse()],'#7ab7eb');
 ctx.globalAlpha=trailStrength*.94;
 line(outline,'#e1f3ff',2.4+power*.55);
 ctx.restore();
}
function drawArsenalMotion(p,attack,motion,blend){
 if(motion.cutFrame!==undefined){drawTrackedKatana(p,attack,motion);return}
 const age=attack.t-attack.data.start+blend-1;
 const overhead=motion.arsenalVariant===0||motion.arsenalVariant===4;
 const windup=overhead?6:4;
 const lifetime=attack.type==='heavy'||attack.type==='super'?8:6;
 if(age<=-windup||age>=lifetime)return;
 const path=p.f.katanaBladePaths[motion.arsenalVariant];
 const dimensions=katanaImpactFrame(p,motion.arsenalVariant);
 if(!dimensions)return;
 const progress=easeOut(clamp((age+windup)/windup,0,1));
 const tail=Math.max(0,progress-(overhead?.92:.62));
 const outline=[],inside=[];
 for(let i=0;i<=12;i++){
  const t=tail+(progress-tail)*i/12;
  outline.push(katanaTrailPoint(path,dimensions,t,1));
  inside.push(katanaTrailPoint(path,dimensions,t,.87-i*.25/12));
 }
 const opacity=clamp((age+windup)/2,0,1)*(1-clamp(age/lifetime,0,1));
 ctx.save();
 ctx.globalAlpha=opacity*.35;
 poly([...outline,...inside.reverse()],'#8bc2ef');
 ctx.globalAlpha=opacity*.88;
 line(outline,'#e1f3ff',2.4);
 ctx.restore();
}
function katanaImpactFrame(p,variant){
 const sprite=characterImage(p.f.arsenalFrames[0][variant]);
 if(!sprite.complete||!sprite.naturalWidth)return null;
 const {w,h}=spriteSize(p,idlePose(p),sprite);
 return {left:-Math.round(w*p.f.arsenalImpactAnchors[variant]),top:-h,w,h};
}
function normalTrail(p,blend){
 const a=p.attack;
 if(a?.data.arsenalWeapon!==undefined)return;
 if(a?.step==null||hasBladeTracking(p))return;
 const heavy=a.type==='heavy';
 const swordCut=!heavy&&!!p.f.lightArcs;
 const t=(a.t+blend-a.data.start+(a.step===0||swordCut?-1:2))/(heavy?12:swordCut?11:9);
 if(t<=0||t>=1)return;
 if(p.f.duo){
  const finish=a.step===lastStrike(p);
  const y=-a.data.height;
  ctx.save();
  ctx.globalAlpha=(1-t)*.65;
  if(p.duoActor===1){
   const sweep=-1.05+easeOut(t)*1.6;
   ring(42,y,finish?96:77,heavy?40:23,fighterColor(p),finish?5:3,sweep-.55,sweep,-.24);
  }else{
   const x=55+easeOut(t)*(finish?50:34);
   for(let i=0;i<3;i++){
    const height=y+(i-1)*7;
    line([[x-36+i*6,height+3],[x-i*4,height]],i===1?'#e7fbff':fighterColor(p),i===1?3:2);
   }
  }
  ctx.restore();
  return;
 }
 const arcs=[
  [56,-115,56,19,-.4,-1.7,-.15],
  [52,-96,65,35,-.28,-1.3,1.1],
  [43,-120,71,35,-.82,-.7,1.5],
  [68,-113,90,42,-.22,-1.4,1.1]
 ];
 const heavyArcs=[
  [56,-108,80,40,-.2,-1.7,.7],[50,-117,74,45,-.76,-.8,1.3],
  [63,-116,92,42,-.22,-1.25,1.1],[69,-99,107,55,.27,-1.7,.8]
 ];
 const [x,y,rx,ry,angle,start,end]=(heavy?heavyArcs:p.f.lightArcs??arcs)[a.step];
 const finish=a.step===lastStrike(p), style=p.f.motion.shape;
 const sweep=start+(end-start)*easeOut(t);
 ctx.save();ctx.globalAlpha=(1-t)*.8;
 const tail=sweep-(sweep-start)*(.78-t*.48);
 if(style==='magic'){
  const extended=rx+(p.f.attackReach?.[a.type]??0);
  ring(x,y,extended,ry,fighterColor(p),3,tail,sweep,angle,end<start);
  for(let i=0;i<5;i++){
   const phase=sweep-(sweep-tail)*i/5;
   const [px,py]=arcPoint(x,y,extended,ry,angle,phase);
   const r=(finish?8:5)-i*.75;
   poly([[px-r,py],[px,py-r],[px+r,py],[px,py+r]],i%2?fighterColor(p):'#f3d9ff');
  }
 }else if(style==='armor'){
  const length=(finish?76:49)*easeOut(t);
  for(let i=0;i<3;i++){
   const px=x-i*9,py=y+i*10-10;
   poly([[px,py],[px+length,py-5],[px+length+9,py],[px+length-4,py+5]],i%2?'#fff0f8':fighterColor(p));
  }
  ring(x+length,y,10+17*t,6+9*t,fighterColor(p),3);
 }else if(style==='fist'){
  const [px,py]=arcPoint(x,y,rx,ry,angle,sweep);
  for(let i=0;i<3;i++){
   const dy=(i-1)*11;
   const length=(27+i*8)*easeOut(t);
   line([[px-length,py+dy-5],[px-length*.62,py+dy+4],[px-length*.29,py+dy-3],[px,py+dy]],i%2?'#e7fbff':fighterColor(p),i%2?2:4);
  }
 }else{
  const blade=style==='blade', reach=blade?13:10;
  cutRibbon(x,y,rx+reach,ry,angle,tail,sweep,fighterColor(p),finish?12:heavy?9:6);
  if(!blade){
   const [px,py]=arcPoint(x,y,rx+reach,ry,angle,sweep);
   for(let i=0;i<3;i++){
    const dx=(i-1)*11*t,dy=(i-1)*9;
    ellipse(px+dx,py+dy,2.4,2.4,'#fff0b0');
   }
  }
 }
 ctx.restore();
}
function airTrail(p,blend){
 const a=p.attack;
 if(!a?.data.landing||a.type==='air-finisher'||hasBladeTracking(p))return;
 const t=(a.t+blend-1-a.data.start)/11;
 if(t<0||t>=1)return;
 const heavy=a.type==='air-heavy', finish=-1.05+easeOut(t)*(heavy?2.45:1.75);
 ctx.save();ctx.globalAlpha=(1-t)*.78;
 cutRibbon(51,heavy?-80:-107,(heavy?83:63)+(p.f.attackReach?.air??0),heavy?53:27,heavy?.47:-.12,
  Math.max(-1.05,finish-.9),finish,fighterColor(p),heavy?11:7);
 ctx.restore();
}
function launcherTrail(p,blend){
 const a=p.attack;
 if(a?.type!=='launcher'||hasBladeTracking(p))return;
 const t=(a.t+blend-1-a.data.start)/11;
 if(t<0||t>=1)return;
 ctx.save();ctx.globalAlpha=(1-t)*.78;
 const shape=p.f.motion.shape;
 const x=shape==='staff'?70:45,y=shape==='armor'?-83:-107;
 const sweep=.9-easeOut(t)*2.4;
 cutRibbon(x,y,(shape==='staff'?86:59)+(p.f.attackReach?.launcher??0),58,-.34,sweep+.65,sweep,fighterColor(p),shape==='armor'?13:8);
 if(shape==='magic')sigil(x+24,y+12,12+t*13,t*3,'#edd3ff');
 else if(shape==='fist')line([[x-8,y+28],[x+10,y+11],[x+2,y-2],[x+33,y-24]],'#d9faff',3);
 else if(shape==='armor')ring(x,y+21,13+t*20,7+t*16,'#ffd3e6',3);
 ctx.restore();
}
function guardFX(p,blend){
 const sinceRaise=match.age-(p.guardRaised??match.age)+blend;
 const sinceImpact=match.age-(p.guardImpact??-100)+blend;
 const flash=clamp(1-sinceImpact/12,0,1);
 const opening=clamp(1-sinceRaise/8,0,1);
 const alpha=Math.max(flash,opening*.48);
 if(!alpha)return;
 const color=p.guardLockUntil>match.age?'#c9f8ff':fighterColor(p);
 ctx.save();ctx.globalAlpha=alpha;
 switch(p.f.motion.shape){
  case 'magic':
   ring(42,-111,38,61,color,3,-1.7,.86,-.22);
   sigil(54,-113,14+sinceImpact%6,sinceRaise*.2,color);
   break;
  case 'fist':
   line([[27,-139],[55,-119],[38,-101]],color,5);
   line([[36,-153],[68,-129],[60,-113]],'#eefbff',2);
   break;
  case 'staff':
   poly([[44,-158],[72,-131],[70,-90],[42,-65],[23,-95],[24,-132]],null,color,3);
   line([[34,-123],[65,-123]],'#fff0c1',3);
   break;
  case 'armor':
   poly([[38,-145],[72,-145],[82,-118],[65,-87],[39,-91],[27,-115]],null,color,5);
   line([[56,-143],[76,-118],[61,-92]],'#fff1fa',2);
   break;
  case 'blade':
   line([[14,-155],[61,-113],[79,-93]],color,6);
   line([[22,-155],[64,-115],[80,-100]],'#e4ffff',2);
   break;
 }
 ctx.restore();
}
function displayX(p,blend){return (p.previousX??p.x)+(p.x-(p.previousX??p.x))*blend}
const attackComposites=new WeakMap(), attackCache=new Map();
const attackSubframes=16, attackCacheLimit=20*1024*1024;
let attackCacheBytes=0;
function attackTuning(attack,blend,trackedBlade=false,shodan=false){
 const time=attack.t+blend-1, {start,end}=attack.data;
 // Leave the authored contact poses and blade trails registered to their impact frames.
 const anticipationEnd=start-(trackedBlade&&!shodan?5:1);
 const recoveryStart=start+(shodan?2:trackedBlade?12:6);
 if(time>=anticipationEnd&&time<recoveryStart)return 0;
 const winding=time<anticipationEnd;
 const progress=winding?time/Math.max(1,anticipationEnd):(time-recoveryStart)/Math.max(1,end-recoveryStart);
 return Math.round(Math.sin(clamp(progress,0,1)*Math.PI)*attackSubframes)*(winding?-1:1);
}
function bladeSkew(step){return -step/attackSubframes*.045}
function attackArt(p,sprite,anchor,blend){
 const rig=p.f.attackRig,a=p.attack;
 if(!attackRigEnabled||!rig||!a)return sprite;
 const trackedBlade=hasBladeTracking(p);
 const shodan=shodanRevealed(p);
 const step=attackTuning(a,blend,trackedBlade,shodan);
 if(!step)return sprite;
 const width=sprite.naturalWidth,height=sprite.naturalHeight;
 if(width<12||height<12)return sprite;
 let variants=attackComposites.get(sprite);
 if(!variants){variants=new Map();attackComposites.set(sprite,variants)}
 const arm=clamp(Math.round(width*(anchor+rig.armOffset)),1,width-1);
 const key=rig.neck+'|'+rig.hips+'|'+arm+'|'+step+'|'+!!trackedBlade;
 const cached=variants.get(key);
 if(cached){
  attackCache.delete(cached);attackCache.set(cached,true);
  return cached.canvas;
 }
 const result=document.createElement('canvas');
 result.width=width;result.height=height;
 const paint=result.getContext('2d');
 if(!paint)return sprite;
 paint.imageSmoothingEnabled=false;
 const neck=Math.round(height*rig.neck), hip=Math.round(height*rig.hips);
 const lean=step/attackSubframes;
 if(trackedBlade){
  // A continuous transform keeps the sword in the same hand, including overhead poses.
  const pivot=shodan?p.f.shodanCanvas.baseline:Math.round(height*.77);
  paint.translate(0,pivot);paint.transform(1,0,bladeSkew(step),1,0,0);paint.translate(0,-pivot);
  paint.drawImage(sprite,0,0);
 }else{
  const shoulder=neck+Math.round((hip-neck)*.26);
  const reach=lean*height*.022, head=lean*height*.013;
  const part=(x,y,w,h,dx=0)=>paint.drawImage(sprite,x,y,w,h,x+dx,y,w,h);
  part(0,hip,width,height-hip);
  part(0,0,width,neck+1,head);
  part(0,neck,Math.min(width,arm+2),hip-neck+1,head*.5);
  paint.save();paint.translate(arm+reach,shoulder);
  paint.rotate(lean*(rig.turn+1)*Math.PI/180);paint.translate(-arm,-shoulder);
  const overlap=Math.min(arm,Math.max(2,Math.ceil(Math.abs(reach))+1));
  part(arm-overlap,neck,width-arm+overlap,hip-neck+1);
  paint.restore();
 }
 const bytes=width*height*4;
 if(bytes<=attackCacheLimit){
  while(attackCacheBytes+bytes>attackCacheLimit){
   const oldest=attackCache.keys().next().value;
   oldest.variants.delete(oldest.key);attackCache.delete(oldest);
   attackCacheBytes-=oldest.bytes;
  }
  const entry={canvas:result,variants,key,bytes};
  variants.set(key,entry);attackCache.set(entry,true);
  attackCacheBytes+=bytes;
 }
 return result;
}
function walkTuning(p,pose,blend){
 if(!p.walk)return {base:pose,next:null};
 const walk=fighterWalks[p.id], sequence=p.walk>0?walk.forward:walk.back;
 const position=walkCycle(p,blend)*sequence.length/walks.forward.length;
 const step=Math.floor(position), current=sequence[step%sequence.length];
 if(current!==pose)return {base:pose,next:null};
 const fraction=Math.floor((position-step)*walkSubframes);
 if(!fraction)return {base:pose,next:null};
 const following=sequence[(step+1)%sequence.length];
 return fraction===1?{base:pose,next:following}:{base:following,next:pose};
}
function walkLimb(part){return part.match(/-(front|rear)-(thigh|shin|boot)$/)?.[0]}
function composeWalkPose(p,pose,blend=1){
 const rig=p.f.walkRig, atlas=walkRigAtlases[p.id];
 if(!walkRigEnabled||!rig?.frames[pose]||!atlas?.image.complete||!atlas.image.naturalWidth)return null;
 const tuning=walkTuning(p,pose,blend);
 const following=rig.frames[tuning.next];
 const base=following?tuning.base:pose, layers=rig.frames[base];
 const key=following?base+'>'+tuning.next:base;
 const cached=atlas.poses.get(key);
 if(cached)return cached;
 const image=document.createElement('canvas');
 image.width=rig.width;image.height=rig.height;
 const paint=image.getContext('2d');
 if(!paint)return null;
 paint.imageSmoothingEnabled=false;
 const articulated=layers.some(([, , , joints])=>joints?.some(([, , degrees])=>degrees!==0));
 if(following){
  // Keep the baked joints intact and pivot the silhouette around the planted foot.
  const lean=(base===pose?1:-1)*Math.PI/180;
  paint.translate(rig.width/2,rig.height);paint.rotate(lean);paint.translate(-rig.width/2,-rig.height);
 }
 for(const [part,x,y,joints] of layers){
  const [sx,sy,w,h]=rig.parts[part];
  const limb=following&&joints&&walkLimb(part);
  const target=limb&&following.find(([name])=>name.endsWith(limb))?.[3];
  if(joints){
   paint.save();
   if(target&&articulated){
    // All parts of one leg follow the same small hip translation.
    const follow=clamp((target[0][0]-joints[0][0])/10,-1,1);
    paint.translate(follow,0);
   }
   for(const [i,[pivotX,pivotY,degrees]] of joints.entries()){
    const angle=target?.[i]&&articulated?degrees+(target[i][2]-degrees)/walkSubframes:degrees;
    if(!angle)continue;
    paint.translate(pivotX,pivotY);paint.rotate(angle*Math.PI/180);paint.translate(-pivotX,-pivotY);
   }
  }
  paint.drawImage(atlas.image,sx,sy,w,h,x,y,w,h);
  if(joints)paint.restore();
 }
 atlas.poses.set(key,image);
 return image;
}
const fighterArtUnits=1.84;
function idleScale(p){
 const profile=fighters[p.id];
 return profile.frames[profile.idlePose]?.scale??1;
}
function fighterArtScale(p){return fighterArtUnits*idleScale(p)*(p.f.artScale??1)}
function spriteSize(p,pose,sprite,weaponFrame){
 const profile=fighters[p.id];
 const headHeight=(weaponFrame??profile.frames[pose])?.headHeight;
 if(Number.isFinite(headHeight)&&headHeight>0&&Number.isFinite(profile.referenceHeadHeight)&&profile.referenceHeadHeight>0){
  const scale=fighterArtUnits*(profile.artScale??1)*profile.referenceHeadHeight/headHeight;
  return {w:Math.round(sprite.naturalWidth*scale),h:Math.round(sprite.naturalHeight*scale)};
 }
 const authoredScale=profile.frames[pose]?.scale??idleScale(p);
 // One scale for the walking cycle, so a bent knee changes the silhouette only.
 const scale=forwardWalk.includes(pose)?
  fighterArtScale(p)*profile.skillBodyHeight/profile.walkBodyHeight:
  fighterArtUnits*authoredScale*(profile.artScale??1);
 return {w:Math.round(sprite.naturalWidth*scale),h:Math.round(sprite.naturalHeight*scale)};
}
function standPose(attack,time,hasSuperSprites=false,hasFollowthrough=false){
 if(!attack)return 'idle';
 const {type,data,step}=attack;
 const impact=time-data.start;
 if(type==='super'&&hasSuperSprites)return superPoses[superPhase(attack,time)];
 if(impact<0){
  if(type==='launcher')return time<data.start-3?'launcher-windup':'approach';
  return time<data.start-3?'windup':'approach';
 }
 if(hasFollowthrough&&step!=null&&impact>=8&&impact<15)return 'attack-followthrough';
 if(impact>=(type==='special'?17:10))return time<data.end-4?'recoil':'idle';
 if(type==='super')return 'special';
 if(type==='technique')return data.technique==='flash'?'idle':data.technique==='review'?'approach':data.technique==='pink'?'special':impact<5?'light-1':impact<10?'light-2':'light-4';
 if(type==='special')return ['special','light-3','light-2','heavy-4'][Math.min(3,Math.floor(impact/4))];
 if(type==='rush')return 'heavy-4';
 if(step!=null)return type+'-'+(step+1);
 return data.standPose??type;
}
function drawStand(p,blend){
 const sprites=standSprites[p.id];
 const a=p.attack, time=(a?.t??0)+blend-1;
 const impact=time-(a?.data.start??0);
 const special=a?.type==='special', superHit=a?.type==='super';
 const active=!!a&&impact>=0&&impact<(special?17:superHit?14:10);
 const deploy=a?clamp(Math.min((time+2)/a.data.start,(a.data.end-time)/11),0,1):0;
 const pose=standPose(a,time,!!sprites['super-impact'],!!sprites['attack-followthrough']);
 const fallback=pose==='super-approach'?'super-windup':pose==='super-followthrough'?'super-impact':pose;
 const asset=p.f.standAliases?.[pose]??(sprites[pose]?pose:fallback);
 const sprite=sprites[asset];
 if(!sprite?.complete||!sprite.naturalWidth)return;
 // Blocking puts the Stand ahead of Joestar in facing-relative coordinates.
 const guardImpact=clamp(1-(match.age-(p.guardImpact??-100)+blend)/9,0,1);
 const x=p.guard?34-7*guardImpact:-30+deploy*8;
 const y=(p.guard?-149:-166)+Math.sin((match.age+blend)*.13)*3+deploy*4;
 const w=Math.round(sprite.naturalWidth*1.84),h=Math.round(sprite.naturalHeight*1.84);
 const [anchorX,anchorY]=p.f.standAnchors[asset];
 const cast=a?.type==='technique'||a?.type==='super';
 const art=cast||ultimateTransitioning(p)?sprite:attackArt(p,sprite,anchorX,blend);
 const left=x-w*anchorX, top=y-h*anchorY;
 ctx.save();
 ctx.globalAlpha=p.down?.28:active||p.guard?1:.73;
 glow(x,y,active?92:71,'#49fda764');
 if(active){
  for(let i=special?4:2;i>=1;i--){
   ctx.globalAlpha=.23/i;
   ctx.drawImage(art,left-i*4,top+i*3,w,h);
  }
  ctx.globalAlpha=1;
  const pulse=1-impact/(special?17:superHit?14:10);
  const reach=(a.data.range??104)-16, height=-(a.data.height??112);
  ctx.strokeStyle=fighterColor(p);
  ctx.globalAlpha=pulse*.85;
  ring(reach,height,14+(1-pulse)*27,8+(1-pulse)*10,fighterColor(p),3);
  for(let i=0;i<3;i++){
   const dy=(i-1)*15, slope=['launcher','light-3','air-heavy','air-second'].includes(pose)?-32:pose==='air-finisher'?30:0;
   line([[reach-59, height+dy-slope],[reach-7,height+dy]],i===1?'#e1fff1':fighterColor(p),i===1?4:2);
  }
  ctx.globalAlpha=1;
 }else if(p.guard){
  ring(x+33,y,34,72,'#78ffd18c',2,-1.25,1.25);
 }
 ctx.drawImage(art,left,top,w,h);
 ctx.restore();
}
function shodanFrame(p,pose){
 if(!shodanRevealed(p)||!p.f.shodanFrames)return null;
 if(shodanTransforming(p)&&p.shodanUntil-match.age>20)return p.f.shodanReveal;
 return p.f.shodanFrames[pose]??p.f.shodanExtraFrames?.[pose]??p.f.shodanFrames[idlePose(p)];
}
function shodanSize(p){
 const canvas=p.f.shodanCanvas;
 const scale=canvas.referenceHeight*fighterArtScale(p)/canvas.bodyHeight;
 return {w:Math.round(canvas.width*scale),h:Math.round(canvas.height*scale),
  baseline:Math.round(canvas.baseline*scale)};
}
function shodanCape(p,blend){
 if(!shodanTransforming(p))return;
 const time=match.age-(p.shodanUntil-shodanDuration)+blend;
 if(time<11||time>=57)return;
 const t=clamp((time-11)/46,0,1), pull=easeOut(t), wave=Math.sin(time*.49)*10;
 ctx.save();ctx.translate(-9-151*pull,-140-74*Math.sin(t*Math.PI)+72*t);
 ctx.rotate(-.08-pull*1.72);ctx.globalAlpha=clamp((1-t)*3,0,1);
 poly([[27,-12],[-5,-20],[-44,4],[-87,28+wave],[-121,60],[-98,54],[-113,77],[-77,65],[-89,90],[-46,61],[-21,65],[1,38],[31,8]],
  '#4e4143','#241c23',3);
 poly([[21,-9],[-6,-15],[-44,10],[-78,32+wave],[-109,57],[-76,49],[-55,37],[-15,26],[18,10]],'#a89787');
 line([[11,-4],[-22,13],[-54,40],[-77,65]],'#d2b8a4',3);
 line([[10,13],[-29,36],[-49,53],[-80,78]],'#756366',4);
 ctx.restore();
}
function ultimateTransitionFX(p,blend){
 if(!ultimateTransitioning(p))return;
 const t=ultimateTransitionProgress(p,blend), pulse=Math.sin(t*Math.PI);
 const color=fighterColor(p), turn=t*Math.PI*2;
 ctx.save();
 ctx.globalAlpha=Math.min(1,(1-t)*4)*(.44+.56*pulse);
 ring(0,-2,42+pulse*48,9+pulse*10,color,3);
 switch(p.ultimate.kind){
  case 'duo':
   ring(-31,-102,28+pulse*21,48+pulse*16,'#a9dcff',3);
   ring(13,-102,28+pulse*21,48+pulse*16,'#f3cab1',3);
   break;
  case 'dns':
   sigil(24,-128,29+18*pulse,turn,'#ddc0ff');
   for(let i=0;i<4;i++){
    const a=turn+i*Math.PI/2, x=Math.cos(a)*67;
    const y=-82+Math.sin(a)*58;
    poly([[x,y-8],[x+5,y],[x,y+8],[x-5,y]],i%2?'#f3d9ff':'#aa70ff');
   }
   break;
  case 'ods':
   for(let i=0;i<ods.length;i++){
    const a=turn+i*Math.PI*2/ods.length;
    const x=Math.cos(a)*(42+pulse*28),y=-173+Math.sin(a)*(16+pulse*20);
    ellipse(x,y,5,4,ods[i][2]);
   }
   ring(0,-173,47+pulse*20,20+pulse*17,'#d7f3ff',2);
   break;
  case 'wp':
   for(let i=-1;i<=1;i++){
    const x=i*(28+24*pulse),h=74+Math.abs(i)*30;
    poly([[x-22,-h],[x+22,-h],[x+22,-h+31],[x-22,-h+31]],'#2a4d8caa','#f1cb83',2);
    line([[x-17,-h+7],[x+17,-h+7]],'#f7e1b0',2);
   }
   break;
  case 'java':
   for(let i=0;i<3;i++){
    const a=turn+i*Math.PI*2/3, x=Math.cos(a)*(38+pulse*37);
    drawBookSprite(i,x,-114+Math.sin(a)*(19+pulse*23),a);
   }
   break;
  case 'stand':
   for(let i=0;i<4;i++){
    const a=turn+i*Math.PI/2;
    drawCombatSprite(projectileSpriteUrls.token,Math.cos(a)*(57+pulse*26),
     -126+Math.sin(a)*36,16+i*2);
   }
   break;
  case 'iai':
   if(t>.18){
    const sweep=-1.9+t*2.7;
    cutRibbon(-11,-95,89+pulse*42,76,-.55,sweep-.55,sweep,'#ff424e',5);
   }
   break;
 }
 ctx.restore();
}

function drawNetbeanLauncher(p,blend){
 const a=p.attack;
 if(a?.data.technique!=='missiles')return;
 const time=a.t+(a.missileFiredAt===match.age?0:blend-1), {open,x,y}=netbeanLauncher(a,time);
 if(open<=0)return;
 const age=match.age-(a.missileFiredAt??-Infinity);
 const recoil=age<3?(1-age/3)*5:0;
 const {x:mountX,y:mountY}=netbeanShoulder;
 line([[mountX,mountY],[mountX-6,y+9],[x-24,y+9]],'#1b1a2c',9);
 line([[mountX,mountY-2],[mountX-5,y+7],[x-24,y+7]],'#a2afbf',3);
 poly([[x-27-recoil,y-9],[x-10,y-9],[x,y-6],[x,y+6],[x-13,y+9],[x-27-recoil,y+9]],'#25263c','#101120',2);
 line([[x-24-recoil,y-7],[x-10,y-7],[x-3,y-4]],'#d6d7dc',3);
 ctx.fillStyle='#bd477a';ctx.fillRect(Math.round(x-12),Math.round(y-7),5,14);
 ctx.fillStyle='#100e1e';ctx.fillRect(Math.round(x-2),Math.round(y-4),3,8);
 if(age<3)poly([[x,y-4],[x+19*(1-age/3),y],[x,y+4]],'#ffe0a2');
}
const sandeColors=['#60f579','#64c7ff','#f9dc52'];
const sandeHistory=[[],[]], sandeTints=new WeakMap();
const sandeTrailLifetime=32, sandeTrailInterval=5, sandeTrailDrift=.8;
function drawSandeTrail(p,art,left,top,w,h,x,y,facing){
 const frames=sandeHistory[match.p[0]===p?0:1], until=p.status?.sande??0;
 const active=activeStatus(p,'sande');
 if(!active&&!frames.length)return;
 if(frames.length&&(frames[0].until!==until||frames[0].age>match.age))frames.length=0;
 while(frames.length&&match.age-frames[0].age>=sandeTrailLifetime)frames.shift();
 ctx.save();
 for(const entry of frames){
  const age=match.age-entry.age;
  if(age<2)continue;
  const color=sandeColors[entry.index];
  let variants=sandeTints.get(entry.art);
  if(!variants){variants=[];sandeTints.set(entry.art,variants)}
  if(!variants[entry.index]){
   const tint=document.createElement('canvas');
   tint.width=entry.art.naturalWidth??entry.art.width;
   tint.height=entry.art.naturalHeight??entry.art.height;
   const paint=tint.getContext('2d');
   if(!paint)continue;
   paint.drawImage(entry.art,0,0);
   paint.globalCompositeOperation='source-atop';paint.globalAlpha=.82;
   paint.fillStyle=color;paint.fillRect(0,0,tint.width,tint.height);
   variants[entry.index]=tint;
  }
  ctx.save();
  const trailX=entry.x-age*sandeTrailDrift*entry.facing;
  ctx.translate((trailX-x)*facing,entry.y-y);
  ctx.scale(entry.facing*facing,1);
  ctx.globalAlpha=.53*(1-age/sandeTrailLifetime);
  ctx.drawImage(variants[entry.index],entry.left,entry.top,entry.w,entry.h);
  ctx.restore();
 }
 ctx.restore();
 if(active&&(!frames.length||match.age-frames.at(-1).age>=sandeTrailInterval)){
  const index=Math.floor(match.age/sandeTrailInterval)%sandeColors.length;
  frames.push({art,left,top,w,h,x,y,facing,age:match.age,until,index});
 }
}
function duoFrame(p,pose,actor=p.duoActor??0){
 return actor===1?duoSprites[p.id]?.[pose]:spriteFrames[pose]?.[p.id];
}
function duoRelayFrame(p,actor,step){
 const src=p.f.duoRelayFrames?.[actor*4+step];
 const art=src&&characterImage(src);
 return art?.complete&&art.naturalWidth?art:null;
}
function drawDuoPartner(p,pose,x,y,facing,swap,relayTime){
 if(!p.f.duo)return;
 const partner=1-(p.duoActor??0);
 const walking=p.walk&&forwardWalk.includes(pose);
 const avatarPose=p.down?6:pose===5?5:p.dodge?15:p.guard?24:p.y<0?19:walking?pose:idlePose(p);
 const relay=relayTime>=0&&relayTime<9&&!p.down&&!p.guard&&!p.flash
  ?duoRelayFrame(p,partner,relayTime<6?3:2):null;
 const art=relay??duoFrame(p,avatarPose,partner)??duoFrame(p,idlePose(p),partner);
 if(!art?.complete||!art.naturalWidth)return;
 const {w,h}=spriteSize(p,relay?idlePose(p):avatarPose,art);
 const gap=p.down?58:58*swap;
 const groundX=clamp(x-facing*gap,43,W-43);
 ellipse(groundX,floor+5,35,7,'#08081279');
 ctx.save();ctx.translate(Math.round(groundX),Math.round(floor+y+4-Math.sin(swap*Math.PI)*10));
 ctx.scale(facing,1);ctx.imageSmoothingEnabled=false;
 const anchor=p.f.frames[avatarPose]?.anchor??.5;
 const damaged=battleSprite(art,avatarPose,anchor,p.health);
 ctx.drawImage(damaged,-Math.round(w*anchor),-h,w,h);
 ctx.restore();
}
function drawDuoField(){
 if(!match.p.some(p=>activeUltimate(p)?.kind==='duo'))return;
 ctx.save();
 for(let i=0;i<14;i++){
  const phase=(match.age+i*11)%25, x=40+i*80,y=floor+24;
  line([[x-22,y],[x+2,y-8],[x+21,y-8]],phase<9?'#b9daffb0':'#7199d44f',2);
  line([[x-14,y+6],[x+6,y-1],[x+27,y-1]],phase<9?'#f3c6b289':'#dda38f42',2);
 }
 ctx.restore();
}
function trackedKatanaAnimation(p,attack,blend,weapon,arsenalVariant,move){
 const {start,end,link}=attack.data;
 const age=Math.max(0,attack.t+blend-1),windup=clamp(age/Math.max(1,start),0,1);
 const motion={weapon,arsenalVariant,windup,recovery:0,trailStrength:0};
 const select=(index,frame=move.frames[index])=>({...motion,...frame,cutFrame:index});
 if(attack.t<start){
  const previous=p.f.katanaMoves[attack.previousArsenalVariant];
  if(previous&&age<Math.min(3,start*.24))return select(-1,previous.frames[3]);
  if(attack.data.katanaContact===3&&attack.t>=start-3){
   motion.trailStrength=.64;
   return select(2);
  }
  if(windup<.48)return select(0);
  motion.trailStrength=.47*clamp((age-start+5)/5,0,1);
  return select(1);
 }
 const linked=attack.queued.length&&link!==undefined;
 const remaining=Math.max(1,(linked?link:end)-start);
 const heavy=attack.type==='heavy'||attack.type==='super'||attack.type==='air-finisher';
 const impactLength=Math.max(1,Math.min(heavy?5:3,remaining-1));
 const sinceImpact=Math.max(0,age-start);
 motion.recovery=clamp(sinceImpact/remaining,0,1);
 motion.trailStrength=clamp(1-sinceImpact/(impactLength+7),0,1);
 if(attack.t-start<impactLength)return select(attack.data.katanaContact??2);
 if(linked||attack.data.landing||age<end-Math.min(7,remaining*.28))
  return select(3);
 const idle=p.f.frames[idlePose(p)];
 return select(-1,{...idle,baseline:1});
}
function solderAnimation(p,attack,blend){
 const {start,end,solderMove}=attack.data;
 const time=clamp(attack.t+blend-1,0,end);
 const clip=p.f.solderClips[solderMove];
 // Frame 32 coincides with the impact regardless of buffs or slower attack pacing.
 const index=time<start?Math.min(31,Math.floor(time/start*32)):
  32+Math.round(clamp((time-start)/Math.max(1,end-start),0,1)*10);
 return {...clip[index],solder:true,windup:0,recovery:0};
}
function solderHeldPose(p,pose){
 if(p.dodge)return pose===15?14:7;
 if(p.y<0)return p.vy<1?16:17;
 if(p.guard||p.flash)return 15;
 const stride=fighterWalks[p.id].forward.indexOf(pose);
 return stride<0?4:8+stride;
}
function solderHold(p,pose){
 return {...p.f.solderFrames[pose],solder:true,held:true,windup:0,recovery:0};
}
function arsenalAnimation(p,attack,blend,pose=idlePose(p)){
 if(attack?.data.solderMove)return solderAnimation(p,attack,blend);
 if(attack?.data.technique==='meteorSolder'){
  const amount=clamp((attack.t+blend-1)/attack.data.end,0,1);
  const pull=attack.data.solderStowing?1-amount:amount;
  return solderHold(p,pull<.32?7:pull<.73?0:4);
 }
 if(!attack&&p.solderEquipped&&!p.down)return solderHold(p,solderHeldPose(p,pose));
 if(!p.f.randomArsenal)return null;
 if(!attack){
  if(!p.f.katanaFieldFrames||!ultimateTransitioning(p))return null;
  const index=Math.min(3,Math.floor(ultimateTransitionProgress(p,blend)*4));
  return {...p.f.katanaFieldFrames[index],phase:'field',fieldFrame:index};
 }
 const {start,end,link}=attack.data;
 let {arsenalWeapon:weapon,arsenalVariant=0}=attack.data;
 if(attack.type==='rush'){weapon=0;if(p.f.katanaMoves)arsenalVariant=12}
 if(weapon===undefined)return null;
 const newMove=p.f.katanaMoves?.[arsenalVariant];
 if(newMove)return trackedKatanaAnimation(p,attack,blend,weapon,arsenalVariant,newMove);
 const phases=p.f.arsenalPhaseFrames[weapon];
 const frames=p.f.arsenalFrames[weapon];
 const motion={weapon,arsenalVariant};
 const age=Math.max(0,attack.t+blend-1);
 const windup=clamp(age/Math.max(1,start),0,1);
 const airborne=!!attack.data.landing;
 if(attack.t<start){
  if(!airborne&&arsenalVariant<8){
   const from=attack.previousArsenalVariant;
   const carrying=from!==undefined&&age<Math.min(3,start*.24);
   if(carrying)return {...motion,src:from===3?frames[from]:phases[2],
    anchor:from===3?p.f.arsenalImpactAnchors[from]:p.f.arsenalPhaseAnchors[2],windup,recovery:0};
   if(attack.data.arsenalOpening||windup>=.23)return {...motion,src:p.f.katanaWindupFrames[arsenalVariant],
    anchor:p.f.katanaWindupAnchors[arsenalVariant],windup,recovery:0};
  }
  const phase=windup<.5?0:arsenalVariant>=12?4:1;
  return {...motion,src:airborne?p.f.frames[18].src:phases[phase],
   anchor:airborne?p.f.frames[18].anchor:p.f.arsenalPhaseAnchors[phase],phase,windup,recovery:0};
 }
 const next=attack.queued.length&&link!==undefined?link:end;
 const remaining=Math.max(1,next-start);
 const sinceImpact=Math.max(0,age-start);
 const heavy=attack.type==='heavy'||attack.type==='super'||attack.type==='air-finisher';
 const impactLength=attack.type==='super'?9:heavy?6:4;
 const recovery=clamp((sinceImpact-impactLength)/Math.max(1,remaining-impactLength),0,1);
 if(sinceImpact<impactLength){
  return {...motion,src:frames[arsenalVariant],anchor:p.f.arsenalImpactAnchors[arsenalVariant],
   phase:'impact',windup:1,recovery:0};
 }
 if(!airborne&&link!==undefined&&attack.queued.length){
  return {...motion,src:arsenalVariant===3?frames[3]:phases[2],
   anchor:arsenalVariant===3?p.f.arsenalImpactAnchors[3]:p.f.arsenalPhaseAnchors[2],
   phase:2,windup:1,recovery};
 }
 const phase=recovery<.48&&arsenalVariant!==3?2:3;
 return {...motion,src:airborne?p.f.frames[19].src:phases[phase],
  anchor:airborne?p.f.frames[19].anchor:p.f.arsenalPhaseAnchors[phase],phase,windup:1,recovery};
}
function fighter(p,blend=1,facing=p.face){
 const bridge=transition(p,blend);
 let pose=recoveryPose(p,spritePose(p,blend),bridge);
 let form=shodanFrame(p,pose);
 let sprite=form?characterImage(form.src):duoFrame(p,pose);
 const attack=p.attack;
 const weaponMotion=arsenalAnimation(p,attack,blend,pose);
 const weaponArt=weaponMotion&&characterImage(weaponMotion.src);
 const usingWeapon=weaponArt?.complete&&weaponArt.naturalWidth;
 if(p.f.katanaMoves&&weaponMotion&&!usingWeapon)return;
 if(usingWeapon){sprite=weaponArt;if(!weaponMotion.held)pose=idlePose(p)}
 const pouncing=attack?.data.technique==='duoFinal';
 const pounceCombo=match.lockedCombo?.technique==='duoFinal'&&match.p[match.lockedCombo.owner]===p;
 const flight=pouncing?clamp((attack.t+blend-1-attack.data.start+14)/14,0,1):0;
 const pouncePhase=pounceCombo?3:pouncing
  ?attack.t<attack.data.start-18?0:attack.t<attack.data.start-14?1:flight<1?2:3
  :null;
 const pounceSrc=p.f.duoPounceFrames?.[pouncePhase];
 const pounceArt=pounceSrc&&characterImage(pounceSrc);
 const usingPounce=!!(pounceArt?.complete&&pounceArt.naturalWidth);
 if(usingPounce){sprite=pounceArt;pose=idlePose(p)}
 const leash=attack?.data.technique==='duoLeash';
 const turron=attack?.data.technique==='duoTurron';
 if(turron&&p.f.duoTurronFrames){
  const phase=attack.t<attack.data.start?0:attack.t<attack.data.start+7?1:2;
  const art=characterImage(p.f.duoTurronFrames[phase]);
  if(art.complete&&art.naturalWidth){sprite=art;pose=idlePose(p)}
 }
 if(leash&&p.f.duoLeashFrames){
  const phase=attack.duoReeling?2:attack.t<attack.data.start?0:1;
  const art=characterImage(p.f.duoLeashFrames[phase]);
  if(art.complete&&art.naturalWidth)sprite=art;
 }
 if(p.f.duo&&attack?.variant!=null&&attack.step!=null&&pose===attack.data.pose){
  const actor=p.duoActor??0;
  const variant=(attack.variant+Math.floor(attack.step/2))%3;
  const src=p.f.duoBasicFrames?.[actor*6+(attack.type==='heavy'?3:0)+variant];
  const art=src&&characterImage(src);
  if(art?.complete&&art.naturalWidth)sprite=art;
 }
 const relayTime=match.age-(p.duoSwapAt??-100)+blend;
 const duoCombo=match.lockedCombo?.technique==='duoCross'&&match.p[match.lockedCombo.owner]===p;
 const preparingRelay=duoCombo?relayTime<7:p.attack&&p.attack.t+blend<p.attack.data.start-4;
 const relay=preparingRelay&&!leash&&!turron&&!pouncing&&!p.flash&&relayTime>=0&&relayTime<8
  ?duoRelayFrame(p,p.duoActor??0,Math.min(2,Math.floor(relayTime/2.5))):null;
 if(relay){sprite=relay;pose=idlePose(p)}
 if(!sprite?.complete||!sprite.naturalWidth){
  if(p.f.katanaMoves)return;
  if(form){
   form=p.f.shodanFrames[idlePose(p)];
   sprite=characterImage(form.src);
  }else{
   pose=idlePose(p);
   sprite=duoFrame(p,pose);
  }
  if(!sprite?.complete||!sprite.naturalWidth)return;
 }
 const usingForm=!!form;
 const running=sandeRunBody(p,blend);
 const cast=running??(usingWeapon?null:skillBody(p,blend));
 const ciscoWindup=ciscoCharge(p,blend);
 const style=p.f.motion;
 const intro=pose===5?1-easeOut(clamp((106-match.wait+blend)/style.entry,0,1)):0;
 const x=displayX(p,blend)-facing*intro*72;
 const y=(p.previousY??p.y)+(p.y-(p.previousY??p.y))*blend;
 const walking=p.walk&&forwardWalk.includes(pose);
 const swap=p.f.duo?easeOut(clamp(relayTime/9,0,1)):1;
 if(!usingPounce||pouncePhase!==0)drawDuoPartner(p,pose,x,y,facing,usingPounce?1:swap,relayTime);
 const renderX=usingPounce?x-(pouncePhase===0?32*facing:0)
  :p.f.duo?clamp(x-facing*58*(1-swap),43,W-43):x;
 const cycle=walking?walkCycle(p,blend)*Math.PI*2/walks.forward.length:0;
 const speed=walking?clamp(Math.abs(p.moveVelocity??0)/p.f.speed,0,1):0;
 const t=bridge?.progress??1;
 const ease=t*t*(3-2*t);
 const gait=walking?-(Math.sin(cycle)**2)*style.bob*.45*speed*ease:0;
 ellipse(x,floor+5,p.down?83:53+y*.12,9,'#08081299');
 ctx.save();
 ctx.translate(Math.round(renderX),Math.round(floor+y-intro*16+gait-Math.sin(flight*Math.PI)*71));
 const dashDirection=p.dodge?.direction;
 ctx.scale(facing,1);
 if(bridge&&bridge.from==='hit')ctx.rotate(-.015*(1-ease));
 if(bridge?.direction&&!walking)ctx.rotate(bridge.direction*style.lean*.18*(1-ease));
 if(p.down&&pose!==6){
  const progress=easeOut(clamp((125-match.wait+blend)/style.drop,0,1));
  ctx.translate(-23*progress,-79);
  ctx.rotate(-progress*1.35);
  ctx.translate(0,79);
 }else if(p.flash){
  const recoil=clamp((p.flash+1-blend)/8,0,1);
  ctx.translate(-7*recoil,-3*recoil);ctx.rotate(-.09*recoil);
 }else if(p.y<0&&!p.down){
  ctx.rotate(clamp(-p.vy*.005,-.07,.07));
 }else if(pose===5){
  ctx.rotate(-intro*style.lean*4);
 }else if(p.guard){
  const guard=p.f.guard;
  const impact=p.guardImpact>=(p.guardRaised??0)?clamp(1-(match.age-p.guardImpact+blend)/10,0,1):0;
  ctx.translate(-guard.recoil*impact,0);
  ctx.rotate(guard.lean*impact);
 }else if(walking){
  const direction=Math.sign(p.walk);
  const momentum=speed*ease;
  const transfer=Math.sin(cycle*2)*momentum;
  ctx.translate(direction*Math.cos(cycle)*1.6*momentum,0);
  ctx.rotate(direction*style.lean*momentum*.55+transfer*.011);
 }else if(ciscoWindup){
  const pull=Math.sin(ciscoWindup.progress*Math.PI*.72);
  ctx.translate(-pull*(ciscoWindup.finisher?15:9),pull*(ciscoWindup.kick?4:6));
  ctx.rotate(-pull*(ciscoWindup.kick?.088:.057));
 }else if(usingWeapon&&attack){
  const load=Math.sin(weaponMotion.windup*Math.PI);
  const impact=Math.max(0,attack.t+blend-1-attack.data.start);
  const settle=weaponMotion.windup===1?Math.sin(Math.PI*clamp((impact+1)/11,0,1)):0;
  ctx.translate(-3*load+3*settle,0);
 }else if(p.attack&&!usingForm&&!usingPounce&&!turron&&p.attack.data.technique!=='missiles'){
  const a=p.attack, windup=clamp(1-(a.t+blend)/a.data.start,0,1);
  const settle=clamp((a.data.end-a.t+1-blend)/8,0,1);
  if(a.step>0){
   const progress=clamp((a.t+blend-1)/a.data.start,0,1);
   const preparation=Math.sin(progress*Math.PI);
   const extension=clamp(1-Math.abs(a.t+blend-a.data.start)/8,0,1);
   ctx.translate(4*extension-5*preparation,0);
   ctx.rotate((.022*extension-.042*preparation)*settle);
  }else{
   if(a.step===0){
    const progress=clamp((a.t+blend-1)/a.data.start,0,1);
    const preparation=Math.sin(progress*Math.PI);
    ctx.translate(-6*preparation,0);
    ctx.rotate(-.058*preparation);
   }else{
    ctx.translate(-5*windup,0);ctx.rotate(-.045*windup*settle);
   }
  }
 }
 const composite=walking&&!running&&!usingForm?composeWalkPose(p,pose,blend):null;
 const rig=p.f.walkRig;
 const rigScale=fighterArtScale(p);
 const skillScale=cast?fighterArtScale(p)*(skillBodyScales.get(cast)??
  p.f.skillBodyHeight/skillCell.body*(compilerStompFrames.has(cast)?1.1:1)):0;
 const weaponFrame=usingWeapon?weaponMotion:undefined;
 const {w,h,baseline}=cast?{w:Math.round(skillCell.width*skillScale),h:Math.round(skillCell.height*skillScale),baseline:Math.round(skillCell.floor*skillScale)}:usingForm?shodanSize(p):composite?{w:Math.round(rig.width*rigScale),h:Math.round(rig.height*rigScale)}:spriteSize(p,pose,sprite,weaponFrame);
 ctx.imageSmoothingEnabled=false;
 const anchor=cast||usingForm?.5:composite?rig.origin/rig.width:
  (usingWeapon?weaponMotion.anchor:undefined)??p.f.frames[pose].anchor;
 const skillAnimation=p.attack?.type==='technique'||p.attack?.type==='super'||ultimateTransitioning(p);
 const source=running??(usingPounce||usingWeapon||turron||['missiles','cut'].includes(p.attack?.data.technique)?sprite:cast?castFrame(p,cast,skillCell.floor,blend,true):
  composite??(skillAnimation?castFrame(p,sprite,usingForm?p.f.shodanCanvas.baseline:sprite.naturalHeight,blend,ultimateTransitioning(p)&&!usingForm):
   p.f.kind==='stand'?sprite:attackArt(p,sprite,anchor,blend)));
 const art=battleSprite(source,pose,anchor,p.health), left=-Math.round(w*anchor);
 const top=cast||usingForm?-baseline:composite?-Math.round(rig.floor*rigScale):
  -Math.round(h*((usingWeapon?weaponMotion.baseline:undefined)??1));
 if(pose===15||pose===dashExitPose&&p.dodge&&p.dodge.frame<=dashSpeeds.length||p.attack?.type==='rush'&&p.attack.t<rushMove.start+8){
  const rush=p.attack?.type==='rush', safe=invulnerable(p);
  const trail=clamp((dashSpeeds.length+2-(p.dodge?.frame??p.attack.t)+blend)/16,.1,1);
  const trailSide=(dashDirection??facing)*facing;
  ctx.save();
  for(let i=3;i>=1;i--){
   ctx.globalAlpha=trail*(safe?.24:.12)/i;
   ctx.drawImage(art,left-trailSide*i*15*trail,top,w,h);
  }
  if(rush){
   ctx.globalAlpha=.8;
   if(p.f.kind!=='stand'&&!hasBladeTracking(p)&&weaponMotion?.cutFrame===undefined)
    ring(56,-103,110,50,'#ffe9a7',7,-1.45,.95,-.30);
   line([[-112,-37],[39,-48]],'#ffc954',3);
  }else if(safe){
   ctx.globalAlpha=.83;
   line([[-87*trailSide,-65],[-41*trailSide,-65]],fighterColor(p),2);
   line([[-109*trailSide,-38],[-52*trailSide,-38]],'#d2f7ff',2);
  }
  ctx.restore();
 }
 const hasStand=p.f.kind==='stand'&&!cast;
 const standInFront=p.guard||p.attack;
 if(hasStand&&!standInFront)drawStand(p,blend);
 shodanCape(p,blend);
 drawSandeTrail(p,art,left,top,w,h,x,floor+y,facing);
 const outsideCut=usingWeapon&&weaponMotion.cutFrame!==undefined&&
  (attack?.type==='light'||attack?.data.landing);
 if(outsideCut)drawArsenalMotion(p,attack,weaponMotion,blend);
 ctx.drawImage(art,left,top,w,h);
 drawNetbeanLauncher(p,blend);
 drawCiscoCharge(ciscoWindup);
 if(hasStand&&standInFront)drawStand(p,blend);
 ultimateTransitionFX(p,blend);
 drawSkillAction(p,blend);
 if(p.guard)guardFX(p,blend);
 if(usingWeapon&&attack&&!weaponMotion.solder&&!outsideCut)drawArsenalMotion(p,attack,weaponMotion,blend);
 if(p.attack?.data.technique==='cut')drawFofaCut(p,pose,blend);
 else if(!cast&&hasBladeTracking(p))bladeSweep(p,pose,blend);
 if(!hasStand&&!weaponMotion?.solder){
  normalTrail(p,blend);
  if(weaponMotion?.cutFrame===undefined){
   airTrail(p,blend);
   launcherTrail(p,blend);
   specialMotion(p,blend);
  }
 }
 ctx.restore();
}
function ownsAirForeground(p){
 return p.y<0&&(!!p.attack?.data.landing||(p.airChain?.until??-1)>=match.age);
}
function frontFighter(){
 const [first,second]=match.p;
 const a=first.attack,b=second.attack;
 if(ultimateTransitioning(first)!==ultimateTransitioning(second))return ultimateTransitioning(first)?0:1;
 const firstAir=ownsAirForeground(first),secondAir=ownsAirForeground(second);
 if(firstAir!==secondAir)return firstAir?0:1;
 if(!!a?.protectedCounter!==!!b?.protectedCounter)return a?.protectedCounter?0:1;
 if(match.priority&&match.priority.until>=match.age)return match.priority.index;
 if(!a&&!b)return 1;
 if(!a||!b)return a?0:1;
 const phase=attack=>attack.t<attack.data.start?1:attack.t<attack.data.start+8?2:0;
 const urgency=phase(a)-phase(b);
 if(urgency)return urgency>0?0:1;
 return a.started<=b.started?0:1;
}
function impactSeparation(x,y,t,color){
 const fade=(1-t)**1.4, travel=easeOut(t);
 ctx.save();ctx.translate(x,y);ctx.globalAlpha=fade;
 ring(0,0,18+travel*123,11+travel*66,color,5-3*t);
 ring(0,0,7+travel*86,5+travel*38,'#fff7dd',2);
 for(const side of [-1,1]){
  for(let i=0;i<5;i++){
   const height=(i-2)*(7+travel*5);
   const from=side*(15+travel*(65+i*8));
   line([[from,height],[from+side*(20+i*4),height+(i-2)*5]],i%2?color:'#fff7dd',i===2?4:2);
  }
 }
 if(t<.27){
  glow(0,0,69+travel*45,color+'a0');
  poly([[-38,0],[-9,-6],[0,-30],[9,-7],[38,0],[9,7],[0,30],[-9,6]],'#fff9e2');
 }
 ctx.restore();
}
function clashEffect(blend){
 if(!match.clash)return;
 const {x,y,started}=match.clash, age=match.age-started+blend;
 if(age>=24)return;
 impactSeparation(x,y,age/24,'#a8defa');
}
function drawPerfectFX(blend,behind){
 for(const fx of match.perfectFX){
  const age=match.age-fx.at+blend, progress=clamp(age/22,0,1);
  const fade=(1-progress)**1.5;
  ctx.save();
  if(behind){
   if(fx.kind==='dash'){
    const sprite=spriteFrames[15][fx.id];
    if(sprite?.complete&&sprite.naturalWidth){
     const {w,h}=spriteSize(fx,15,sprite);
     ctx.imageSmoothingEnabled=false;
     for(let i=1;i<=3;i++){
      const x=fx.x+(fx.origin-fx.x)*i/3-fx.dir*(9+i*5)*progress;
      ctx.save();ctx.translate(x,fx.y);ctx.scale(fx.face,1);
      ctx.globalAlpha=fade*(.30-i*.057);
      ctx.drawImage(sprite,-w*fighters[fx.id].frames[15].anchor,-h,w,h);ctx.restore();
     }
    }
    ctx.globalAlpha=fade*.58;
    glow((fx.x+fx.origin)/2,fx.y-85,152,'#ffb730b0');
   }else{
    ctx.globalAlpha=fade*.72;
    glow(fx.x,fx.y,105+age*2.7,'#63dcffb8');
   }
  }else if(fx.kind==='block'){
   ctx.globalAlpha=fade;
   const radius=46+age*2;
   const shield=[[-15,-1],[-12,-.67],[13,-.41],[20,0],[13,.41],[-12,.67],[-15,1]];
   line(shield.map(([dx,dy])=>[fx.x+dx*fx.dir,fx.y+dy*radius]),'#ddfbff',6);
   ring(fx.x,fx.y,21+age*3.3,36+age*3,'#77e4ff',3);
   for(let i=0;i<7;i++){
    const angle=(i-3)*.33, distance=27+age*(4+i%3);
    const x=fx.x+Math.cos(angle)*distance*fx.dir,y=fx.y+Math.sin(angle)*distance;
    line([[x,y],[x+fx.dir*(9+i%3*3),y+Math.sin(angle)*11]],i%2?'#ffffff':'#78e6ff',i%2?2:4);
   }
  }else{
   ctx.globalAlpha=fade;
   const range=27+(age*5);
   ring(fx.x,fx.y-101,range,17+age*.9,'#ffda78',4,0,Math.PI*2,-.33*fx.dir);
   ring(fx.x,fx.y-101,range*.72,12+age*.5,'#fff4bd',2,0,Math.PI*2,-.33*fx.dir);
   for(let i=0;i<6;i++){
    const y=fx.y-148+i*20,x=fx.x-fx.dir*(i%3*28+age*2);
    line([[x-fx.dir*(42+i%2*34),y+6],[x+fx.dir*8,y]],i%2?'#fff7cd':'#ffc250',i%2?2:4);
   }
  }
  ctx.restore();
 }
}
function impactFX(blend){
 for(const fx of match.hitFX){
  const age=match.age-fx.at+blend,t=clamp(age/17,0,1);
  ctx.save();ctx.translate(fx.x,fx.y);ctx.scale(fx.dir,1);
  ctx.globalAlpha=(1-t)**1.5;
  const radius=(8+easeOut(t)*37)*fx.size;
  if(fx.blocked){
   const shield=[[-5,-.88*radius],[-.42*radius,-.65*radius],[-.55*radius,0],
    [-.42*radius,.65*radius],[-5,.88*radius]];
   line(shield,'#e4faff',3);
   ring(-4,0,radius*.7,radius,fx.color,2,1.8,4.48);
  }else{
   if(age<7)glow(0,0,radius*1.35,fx.color+'ab');
   ring(0,0,radius,radius*.67,fx.color,3);
   for(let i=0;i<8;i++){
    const angle=i*Math.PI/4+.13;
    const px=Math.cos(angle)*radius,py=Math.sin(angle)*radius*.72;
    const length=(10+i%3*5)*(1-t)*fx.size;
    if(fx.shape==='armor'||fx.shape==='magic'){
     poly([[px-length,py],[px,py-length*.4],[px+length*.6,py],[px,py+length*.4]],fx.color);
    }else{
     line([[px*.38,py*.38],[px+Math.cos(angle)*length,py+Math.sin(angle)*length]],i%2?'#f7ffff':fx.color,i%2?2:4);
    }
   }
  }
  ctx.restore();
 }
}
function drawDuoLeash(owner,x,y,blend,sag){
 const scale=owner.f.artScale??1;
 const handX=displayX(owner,blend)+(Math.sign(x-owner.x)||owner.face)*(sag?76:16)*scale;
 const handY=floor+owner.y-(sag?148:140)*scale;
 const midX=(x+handX)/2;
 const midY=(y+handY)/2+sag;
 const points=[[handX,handY],[midX,midY],[x,y]];
 line(points,'#25160e',6);
 line(points,'#a8754d',3);
 drawCombatSprite(generatedCombatArt['projectile-duoLeash'],x,y,24);
}
function drawProjectile(shot,blend){
 if(shot.technique==='duoLeash'){
  drawDuoLeash(match.p[shot.owner],shot.x-(1-blend)*shot.v,shot.y,blend,7+Math.sin(match.age*.45)*4);
  return;
 }
 const kind=shot.technique??shot.kind, art=projectileArt[kind];
 if(!art)return;
 const [color]=art, x=shot.spawnedAt===match.age?shot.x:shot.x-(1-blend)*shot.v, time=match.age+blend, radius=shot.d.radius;
 const size=clamp(radius*2.35,27,83), dir=Math.sign(shot.v);
 const y=kind==='missiles'?(shot.previousY??shot.y)+(shot.y-(shot.previousY??shot.y))*blend:shot.y;
 ctx.save();ctx.translate(x,y);ctx.scale(dir,1);
 if(kind==='missiles'&&shot.spawnedAt!==match.age)ctx.rotate(Math.atan2(shot.vy??0,Math.abs(shot.v)));
 glow(0,0,radius*1.95,color+'55');
 if(kind==='cable'){
  line([[-size*2,4],[-size*1.5,-4],[-size*.8,4],[-size*.35,0]],color,2);
 }else if(kind!=='erasmus'&&kind!=='pink'){
  const reach=kind==='super-bolt'?size*2.5:size*1.2;
  for(let i=0;i<3;i++){
   const y=(i-1)*size*.23, offset=Math.sin(time*.58+i)*4;
   line([[-reach,y+offset],[-reach*.52,y-offset],[-size*.2,y]],color+(i===1?'9d':'50'),i===1?2:1);
  }
 }
 if(['erasmus','seal','super-seal','orb','super-orb'].includes(kind))ctx.rotate(time*(kind==='erasmus'?.19:.075));
 drawCombatSprite(projectileSpriteUrls[kind],0,0,size);
 ctx.restore();
}
function signatureMotion(shape,color,t,strength){
 const reach=(18+easeOut(t)*49)*strength,rise=t*28*strength;
 switch(shape){
  case 'magic':
   ring(0,-2,reach,reach*.25,color,2);
   for(let i=0;i<5;i++){
    const angle=i*Math.PI*.4+t*2;
    const x=Math.cos(angle)*reach,y=-rise*(.5+i*.12)+Math.sin(angle)*reach*.17;
    const r=(2+i%2*2)*strength;
    poly([[x-r,y],[x,y-r],[x+r,y],[x,y+r]],i%2?'#f3d9ff':color);
   }
   break;
  case 'fist':
   for(let i=0;i<3;i++){
    const x=(i-1)*reach*.56,y=-3-i*5-rise*.36;
    line([[x-reach*.55,y+4],[x-reach*.23,y-4],[x,y+1],[x+reach*.31,y-5]],
     i%2?'#ddfbff':color,i%2?2:3);
   }
   break;
  case 'staff':
   ring(0,-2,reach,reach*.23,color,2);
   for(let i=0;i<4;i++){
    const x=(i-1.5)*reach*.47,y=-8-rise*(.42+i%2*.25);
    line([[x-4,y],[x+4,y]],'#fff0ae',2);
    line([[x,y-4],[x,y+4]],color,2);
   }
   break;
  case 'armor':
   ring(0,-2,reach,reach*.22,color,3);
   for(let i=0;i<5;i++){
    const x=(i-2)*reach*.39,y=-rise*(.48+i%3*.24);
    const r=(2+i%3)*strength;
    poly([[x-r,y],[x+r,y-r],[x+r*1.35,y+r],[x,y+r*1.3]],i%2?'#ffcadd':color);
   }
   break;
  case 'blade':
   for(let i=0;i<3;i++){
    const y=-3-i*7-rise*.43;
    line([[-reach*(1+i*.16),y+5],[-reach*.42,y],[reach*.41,y-3]],i%2?'#e7fffb':color,i%2?1.5:2.5);
   }
   break;
 }
}
function drawMotionFX(blend){
 for(const fx of match.motionFX){
  const age=match.age-fx.at+blend;
  const duration=fx.type==='step'?12:22;
  if(age>=duration)continue;
  const t=clamp(age/duration,0,1);
  ctx.save();
  ctx.translate(fx.x-(fx.type==='dash'?fx.dir*t*20:0),fx.y);
  ctx.scale(fx.dir,1);
  ctx.globalAlpha=(1-t)**1.4*(fx.type==='step'?.30:.76);
  signatureMotion(fx.shape,fx.color,t,fx.type==='step'?.62:1);
  ctx.restore();
 }
 if(match.phase!=='intro'||match.wait<=75)return;
 const t=clamp((105-match.wait+blend)/30,0,1);
 for(const p of match.p){
  const slide=1-easeOut(clamp((106-match.wait+blend)/p.f.motion.entry,0,1));
  ctx.save();ctx.translate(p.x-p.face*slide*72,floor+2);ctx.scale(p.face,1);
  ctx.globalAlpha=(1-t)*.58;
  signatureMotion(p.f.motion.shape,fighterColor(p),t,.85);
  ctx.restore();
 }
}
function drawSlamFX(blend){
 for(const fx of match.slamFX){
  const age=match.age-fx.at+blend,t=clamp(age/24,0,1),reach=24+easeOut(t)*164;
  ctx.save();ctx.translate(fx.x,floor);
  ctx.globalAlpha=(1-t)**1.5;
  ring(0,-2,reach,9+age*.72,fx.color,6);
  ring(0,-3,reach*.74,5+age*.43,'#fff2e4',3);
  for(let i=0;i<8;i++){
   const x=(i-3.5)*reach*.24,y=-Math.sin(Math.PI*t)*((i%3+1)*13+12);
   poly([[x-5,y+5],[x-3,y-6],[x+5,y-3],[x+8,y+5]],i%2?'#ffede0':fx.color);
  }
  ctx.restore();
 }
}
function drawAirFinisher(blend){
 const staggered=match.shodanFinisher;
 if(staggered){
  const target=match.p[1-staggered.owner], age=match.age-staggered.at+clamp(blend,0,.99);
  const slash=Math.min(shodanCutCount-1,Math.floor(age/shodanCutSpacing));
  const progress=(age%shodanCutSpacing)/shodanCutSpacing;
  const length=53+slash*8;
  ctx.save();
  ctx.translate(displayX(target,blend),floor+target.y-110+(slash%3-1)*14);
  ctx.rotate((slash%2===0?-1:1)*(.46+slash*.11));
  ctx.globalAlpha=1-progress*.88;
  line([[-length,-5],[-length*.14,0],[length,6]],shodanRed,slash===shodanCutCount-1?10:6);
  line([[-length*.8,-4],[-length*.14,0],[length*.88,5]],'#ffd4cf',2);
  ctx.restore();
 }
 for(const fx of match.finisherFX){
  const age=match.age-fx.at+blend,t=clamp(age/25,0,1),p=match.p[fx.target];
  const y=(p.previousY??p.y)+(p.y-(p.previousY??p.y))*blend;
  impactSeparation(fx.x,fx.y,t,fx.color);
  ctx.save();ctx.translate(displayX(p,blend),floor+y-(p.down?42:100));
  ctx.globalAlpha=(1-t)**1.1;
  const r=29+easeOut(t)*94;
 if(age<7)glow(0,0,r*1.48,fx.color+'96');
  switch(fx.shape){
   case 'blade':
    for(let i=0;i<11;i++){
     if(age<i*.8)break;
     ctx.save();ctx.rotate((i%2?1:-1)*(.28+i*.105));
     const y=(i%5-2)*17,reach=40+((i*37)%57);
     line([[-reach,y],[reach,y]],fx.color===shodanRed?shodanRed:'#52ffe6',i%3===0?5:3);
     line([[-reach*.86,y],[reach*.82,y]],'#f2fffc',1.8);
     ctx.restore();
    }
    break;
   case 'magic':
    for(let i=0;i<3;i++)sigil(0,0,r*(.45+i*.21),t*2.7*(i%2?1:-1),'#ddb1ff');
    for(let i=0;i<7;i++){
     const a=i*Math.PI*2/7+t*3;
     ellipse(Math.cos(a)*r,Math.sin(a)*r*.69,5,4,'#f3d9ff');
    }
    break;
   case 'fist':
    for(let i=0;i<6;i++){
     const a=i*Math.PI/3+t*.6,x=Math.cos(a)*r,y=Math.sin(a)*r;
     line([[x,y],[x*.65+8,y*.65-10],[x*.38-6,y*.38+4],[0,0]],i%2?'#e7fbff':'#55ccff',i%2?3:6);
    }
    break;
   case 'staff':
    ring(0,0,r,r*.75,'#ffe7a0',5);
    sigil(0,0,r*.81,t*.8,'#ffb554');
    for(let i=0;i<8;i++){
     const a=i*Math.PI/4+t*.6,x=Math.cos(a)*r,y=Math.sin(a)*r*.76;
     line([[x-5,y],[x+5,y]],'#fff4bd',3);
     line([[x,y-6],[x,y+6]],'#ffda83',2);
    }
    break;
   case 'armor':
    ring(0,r*.52,r,r*.3,'#ff86b1',6);
    ring(0,r*.55,r*.62,r*.16,'#ffe6f4',3);
    for(let i=0;i<6;i++){
     const x=(i-2.5)*r*.28,y=(.3-t)*r+i%2*13;
     poly([[x-6,y],[x+7,y-7],[x+12,y],[x+2,y+8]],i%2?'#ff8fb7':'#ffcce0');
    }
    break;
  }
  ctx.restore();
 }
}
function drawOdsFields(time){
 if(anyOds(10)){
  ctx.fillStyle='#fd9d2430';ctx.fillRect(0,floor-3,W,39);
  ctx.strokeStyle='#ffcb74';ctx.lineWidth=2;ctx.strokeRect(-2,floor-3,W+4,39);
  for(let x=0;x<W;x+=70){
   ctx.fillStyle='#553648';ctx.fillRect(x+3,floor+5,64,23);
   ctx.fillStyle='#ffc15e';ctx.fillRect(x+10,floor+8,12,3);
  }
  ctx.fillStyle='#fff0bb';
  const sweep=time*9%(W+80)-40;
  ctx.fillRect(sweep,floor-4,38,3);
 }
 if(anyOds(14)){
  ctx.fillStyle='#56c02b48';ctx.fillRect(0,floor-3,W,14);
  const spacing=lightGraphics()?76:42;
  for(let x=8,i=0;x<W;x+=spacing,i++){
   const height=10+i%4*5, sway=Math.sin(time*.09+i)*4;
   line([[x,floor+4],[x+sway,floor-height]],'#8be574',2);
   poly([[x+sway,floor-height],[x+sway-9,floor-height+1],
    [x+sway-6,floor-height+6],[x+sway,floor-height+7]],'#48b893');
   if(i%3===0)ellipse(x+sway,floor-height,3,3,'#e8ff90');
  }
 }
 if(anyOds(13)){
  ctx.fillStyle='#0a97d91c';ctx.fillRect(0,0,W,floor);
  const count=lightGraphics()?3:6;
  for(let i=0;i<count;i++){
   const y=floor-22-i*70;
   ctx.beginPath();ctx.moveTo(-20,y);
   for(let x=0;x<=W+32;x+=32)ctx.lineTo(x,y+Math.sin(x*.025+time*.13+i)*7);
   ctx.strokeStyle=i%2?'#307ee175':'#74e6ff85';ctx.lineWidth=2;ctx.stroke();
  }
 }
 if(anyOds(12)){
  const count=lightGraphics()?12:26;
  for(let i=0;i<count;i++){
   const offset=(i*67+time*(4+i%4))%(W/2);
   const side=i%2?-1:1, x=W/2+side*(W/2-offset);
   const y=45+(i*83)%(floor-65), lift=Math.sin(time*.14+i)*7;
   line([[x+side*35,y+7],[x+side*15,y+lift],[x,y]],
    i%3?'#a6efbb87':'#e0ffcfba',i%3?2:3);
  }
 }
}
function ultimateFields(blend){
 drawOdsFields(match.age+blend);
 if(match.p.some(p=>activeUltimate(p)?.kind==='wp'))drawWordPressDomain(blend);
 drawDuoField();
}
let wordPressDomainLayer;
function drawWordPressDomain(blend){
 if(!wordPressDomainLayer){
  const layer=document.createElement('canvas'), screen=ctx;
  layer.width=W;layer.height=H;
  const paint=layer.getContext('2d');
  if(!paint)return;
  ctx=paint;
  try{
   poly([[0,floor-68],[W,floor-68],[W,H],[0,H]],'#2144864d','#78bee9b0',2);
   line([[0,floor+49],[W,floor+49]],'#d9b364a4',2);
   for(let x=0;x<=W;x+=112){
    line([[x,floor-68],[x+24,floor-28],[x+24,floor+29],[x-8,floor+49]],'#81c9fa70',2);
    poly([[x+27,floor-25],[x+35,floor-19],[x+27,floor-13],[x+19,floor-19]],'#e4b85fad');
   }
   for(const x of [86,W-86]){
    line([[x,H],[x,floor-196],[x+17,floor-222],[x+58,floor-222]],'#73b9ee72',3);
    line([[x-12,H],[x-12,floor-206],[x+12,floor-237],[x+58,floor-237]],'#d4ae615d',2);
   }
   ellipse(W/2,floor+68,45,21,'#122c55ed');
   ring(W/2,floor+68,45,21,'#f3d389b8',2);
   ctx.font='italic 900 29px Georgia,serif';ctx.textAlign='center';ctx.textBaseline='middle';
   ctx.fillStyle='#ffde95';ctx.fillText('W',W/2,floor+68);
  }finally{ctx=screen}
  wordPressDomainLayer=layer;
 }
 ctx.drawImage(wordPressDomainLayer,0,0,W,H);
 const phase=(match.age+blend)%128;
 for(const direction of [-1,1]){
  const x=W/2+direction*phase*4.4;
  line([[x,floor-68],[x-direction*43,floor-68]],'#bfe9ff9d',3);
 }
}

const odsWheelLayers=[null,null];
function paintOdsWheel(p,phase,turn,radius,mirrored,playerIndex){
 const sector=ods[phase], inner=radius*.45, step=2*Math.PI/ods.length;
 ctx.save();
 ctx.beginPath();ctx.rect(-radius-9,0,(radius+9)*2,radius+8);ctx.clip();
 ellipse(0,0,radius+7,radius+7,'#090e19e8');
 for(const [i,item] of ods.entries()){
  const start=turn+i*step, mid=start+step/2, current=i===phase;
  if(Math.sin(mid)<-.25)continue;
  ctx.beginPath();ctx.arc(0,0,radius,start+.008,start+step-.008);
  ctx.arc(0,0,inner,start+step-.008,start+.008,true);ctx.closePath();
  ctx.globalAlpha=hasOds(p,i)?1:.48;ctx.fillStyle=item[2];ctx.fill();
  ctx.globalAlpha=1;
  const icon=odsIcons[i], size=radius*(current?.30:.23), track=radius*.75;
  const ix=Math.cos(mid)*track-size/2, iy=Math.sin(mid)*track-size/2;
  if(icon.complete&&icon.naturalWidth){
   ctx.imageSmoothingEnabled=false;
   ctx.drawImage(icon,Math.round(ix),Math.round(iy),Math.round(size),Math.round(size));
  }
  if(current){
   ctx.strokeStyle='#fff7da';ctx.lineWidth=3;ctx.strokeRect(ix-2,iy-2,size+4,size+4);
  }
 }
 ctx.restore();
 ctx.save();ctx.translate(0,radius);
 poly([[-10,9],[0,-5],[10,9]],'#fff4cf','#161923',2);
 const halfWidth=mirrored?172:215;
 ctx.fillStyle='#0a111ef3';ctx.fillRect(-halfWidth,10,halfWidth*2,53);
 const gap=4, pip=(halfWidth*2-(ods.length-1)*gap)/ods.length;
 for(const [i,item] of ods.entries()){
  ctx.fillStyle=hasOds(p,i)?item[2]:'#283044';
  ctx.fillRect(-halfWidth+i*(pip+gap),10,pip,3);
 }
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#fff4db';
 ctx.font='900 21px system-ui';
 const player=mirrored?'J'+(playerIndex+1)+' · ':'';
 ctx.fillText(player+'ODS '+(phase+1)+' · '+sector[0],0,29,halfWidth*2-14);
 ctx.fillStyle='#d2ebff';ctx.font='750 16px system-ui';
 ctx.fillText(sector[1],0,50,halfWidth*2-14);
 ctx.restore();
}
function drawOdsWheels(blend){
 const users=match.p.filter(p=>odsPhase(p)>=0);
 if(!users.length)return;
 const mirrored=users.length===2, radius=mirrored?166:228;
 const step=2*Math.PI/ods.length, halfWidth=radius+10, height=radius+64;
 const widthPixels=Math.max(1,Math.ceil(halfWidth*2*canvas.width/W));
 const heightPixels=Math.max(1,Math.ceil(height*canvas.height/H));
 for(const [index,p] of users.entries()){
  const phase=odsPhase(p), playerIndex=match.p.indexOf(p);
  const age=(match.age-p.ultimate.at)%odsFrames+blend;
  const turn=Math.PI/2-(phase+.5)*step+(1-easeOut(clamp(age/28,0,1)))*step;
  const x=W/2+(mirrored?(index===0?-183:183):0);
  // Only the rotation needs repainting. Keep the settled wheel at the arena's pixel density.
  if(age>=28&&odsIcons.every(icon=>icon.complete)){
   const key=radius+'|'+phase+'|'+p.ultimate.odsUnlocked+'|'+widthPixels+'|'+heightPixels;
   let cached=odsWheelLayers[playerIndex];
   if(cached?.key!==key){
    const layer=cached?.layer??document.createElement('canvas');
    if(layer.width!==widthPixels)layer.width=widthPixels;
    if(layer.height!==heightPixels)layer.height=heightPixels;
    const screen=ctx, paint=layer.getContext('2d');
    if(paint){
     paint.setTransform(widthPixels/(halfWidth*2),0,0,heightPixels/height,widthPixels/2,0);
     paint.clearRect(-halfWidth,0,halfWidth*2,height);
     try{ctx=paint;paintOdsWheel(p,phase,turn,radius,mirrored,playerIndex)}
     finally{ctx=screen}
     cached=odsWheelLayers[playerIndex]={key,layer};
    }
   }
   if(cached?.key===key){
    ctx.drawImage(cached.layer,x-halfWidth,0,halfWidth*2,height);
    continue;
   }
  }
  ctx.save();ctx.translate(x,0);
  paintOdsWheel(p,phase,turn,radius,mirrored,playerIndex);
  ctx.restore();
 }
}
function superEffects(p,x,y,blend){
 const a=p.attack;
 if(a?.type!=='super')return;
 const t=a.t+blend-1-a.data.start, kind=p.f.attackMechanic, color=fighterColor(p);
 if(t<-a.data.start||t>23)return;
 ctx.save();ctx.translate(x,y-112);ctx.scale(p.face,1);
 if(t<0){
  const charge=clamp(1+t/a.data.start,0,1);
  const height=kind==='wp'?-37:kind==='iai'?31:0;
  glow(40,height,26+55*charge,color+'83');
  if(['dns','wp','stand'].includes(kind))sigil(42,height,65-37*charge,t*.16,color);
  else for(let i=0;i<3;i++)line([[25+i*13,height+13],[45+i*13,height-8],[54+i*13,height+1]],color,2);
  ring(42,height,28+20*charge,18+10*charge,'#fff0c1',2);
  ctx.restore();return;
 }
 const progress=t/23, reach=a.data.range??145;
 ctx.globalAlpha=1-progress;
 switch(kind){
  case 'dns':
   for(let i=0;i<3;i++)sigil(49+i*28,(i-1)*21,22+progress*28,(i%2?1:-1)*t*.15,'#edc3ff');
   break;
  case 'ods':
   for(let i=0;i<7;i++){
    const height=(i-3)*13;
    line([[26,height],[64,height*.75],[82,height+7],[115+progress*42,height*.4]],i%2?'#fbfdff':'#55bfff',3);
   }
   break;
  case 'wp':break;
  case 'java':
   for(let i=0;i<5;i++){
    const height=(i-2)*19;
    poly([[20,height+7],[reach-24,height-5],[reach+20,height],[reach-22,height+9]],
      i%2?'#ffd0e1':'#ff699f');
   }
   ring(reach-30,0,29+progress*41,56+progress*20,'#ffc8db',5);
   break;
  case 'iai':
   for(let i=0;i<3;i++){
    const sweep=t-i*4;
    if(sweep<0||sweep>15)continue;
    const turn=-1.05+easeOut(sweep/15)*1.95;
    cutRibbon(22+i*12,-21+i*12,reach*.68,77,.36,turn-.85,turn,shodanRed,13-i*3);
   }
   break;
  case 'stand':
   for(let i=0;i<7;i++){
    const height=(i%4-1.5)*22, tip=reach-((i*37)%85)+(t%4)*7;
    line([[31,height+5],[tip-31,height],[tip,height-3]],i%2?'#e1fff1':'#70ffc0',i%3===0?7:3);
    poly([[tip-10,height],[tip,height-8],[tip+11,height],[tip,height+8]],'#adffd3');
   }
   break;
 }
 ctx.restore();
}
function predictionEffects(p,u,x,y,blend){
 if(u.responseAt!==null){
  const t=clamp(1-(u.responseAt-match.age-blend)/16,0,1);
  const sx=x+p.face*39,sy=y-124;
  glow(sx,sy,45+t*42,'#57ffad9e');
  sigil(sx,sy,38-t*10,t*2,'#b3ffdb');
 }
}
function drawTokenBarrage(blend){
 const fx=match.tokenBarrage;
 if(!fx)return;
 const target=match.p[1-fx.owner], dir=fx.dir, time=match.age-fx.at+blend;
 const tx=displayX(target,blend), ty=floor+target.y-115;
 for(const punch of tokenPunches){
  const age=time-punch.at;
  if(age< -9||age>=8)continue;
  const approach=clamp(1+age/9,0,1), fade=1-Math.max(0,age)/8;
  const length=112+(punch.wave%3)*23, tilt=(punch.wave-2)*.13;
  const x=tx-dir*(19+(1-easeOut(approach))*length);
  const y=ty+punch.lane+(punch.i%2?7:-5);
  ctx.save();ctx.translate(x,y);ctx.scale(dir,1);ctx.rotate(tilt);
  ctx.globalAlpha=fade*(.34+approach*.66);
  const color=punch.wave%2?'#b8ffe8':'#69ffc0';
  line([[-65,-7],[-24,-7]],color,3);
  line([[-83,3],[-24,4]],'#baffd9',2);
  poly([[-32,-11],[-15,-13],[-9,-19],[9,-19],[18,-13],[21,0],
   [15,11],[-8,15],[-25,12],[-34,5]],'#3a8772',color,2);
  line([[-1,-13],[13,-13],[17,-7]],'#edffef',3);
  line([[4,4],[16,4]],'#ddfff0',2);
  ctx.restore();
  if(age>=0&&age<5){
   ctx.save();ctx.globalAlpha=(1-age/5)*.8;
   ring(tx-dir*7,y,9+age*4,7+age*3, color,3);
   line([[tx-dir*19,y+6],[tx+dir*11,y-6]],'#f3fff2',2);
   ctx.restore();
  }
 }
}
function ultimateOverlays(blend){
 for(const p of match.p){
  const u=activeUltimate(p);
  if(!u)continue;
  const x=displayX(p,blend), y=floor+(p.previousY??p.y)+(p.y-(p.previousY??p.y))*blend;
  if(!match.tokenBarrage)superEffects(p,x,y,blend);
  const t=match.age-u.at+blend;
  if(t<18)ring(x,y-105,39+t*4,23+t*3,fighterColor(p),Math.max(1,6-t*.28));
  if(u.kind==='stand')predictionEffects(p,u,x,y,blend);

 }
}
const bannerElement=$('banner');
function drawPounceDust(blend){
 const combo=match.lockedCombo;
 if(combo?.technique!=='duoFinal')return;
 const age=match.age-combo.at+blend;
 const [source,target]=[match.p[combo.owner],match.p[1-combo.owner]];
 const center=(displayX(source,blend)+displayX(target,blend))/2;
 const swell=easeOut(clamp(age/8,0,1));
 const fade=clamp((combo.duration-age)/12,0,1);
 ctx.save();
 ctx.globalAlpha=fade;
 ellipse(center,floor-68,113*swell,63*swell,'#776b60');
 for(let i=0;i<13;i++){
  const phase=i*Math.PI*2/13+age*.16;
  const x=center+Math.cos(phase)*(75+i%3*8)*swell;
  const y=floor-76+Math.sin(phase)*(43+i%2*13)*swell;
  const radius=(24+8*Math.sin(age*.32+i)+i%4*4)*swell;
  ellipse(x,y,radius+2,radius*.79+2,'#74675b');
  ellipse(x,y,radius,radius*.79,i%3===0?'#ead9b9':'#c6b499');
 }
 for(let i=0;i<3;i++){
  const phase=age*.32+i*2.15;
  const x=center+Math.cos(phase)*117*swell;
  const y=floor-82+Math.sin(phase)*67*swell;
  const r=6+3*Math.sin(age+i);
  poly([[x-r,y],[x,y-r*1.6],[x+r,y],[x,y+r*1.6]],i%2?'#fff5d5':'#ffd468');
 }
 ctx.restore();
}
function draw(blend=1){
 if(!live)return;
 prepareCanvas();
 // The opaque stage covers the frame. Only shake can expose its previous edges.
 if(match.shake)ctx.clearRect(0,0,W,H);
 ctx.save();
 if(match.shake)ctx.translate(Math.sin(match.age*2)*match.shake*.62,0);
 stage();
 ultimateFields(blend);
 drawMotionFX(blend);
 drawPerfectFX(blend,true);
 const front=frontFighter(), [first,second]=match.p;
 const facing=Math.sign(displayX(second,blend)-displayX(first,blend))||first.face;
 fighter(match.p[1-front],blend,front===0?-facing:facing);
 fighter(match.p[front],blend,front===0?facing:-facing);
 for(const shot of match.shots)drawProjectile(shot,blend);
 drawPounceDust(blend);
 impactFX(blend);
 ultimateOverlays(blend);
 drawTokenBarrage(blend);
 drawSkillFields(blend);
 drawAirFinisher(blend);
 drawSlamFX(blend);
 clashEffect(blend);
 drawPerfectFX(blend,false);
 drawOdsWheels(blend);
 if(timeScale()<1){
  ctx.strokeStyle=match.slowTint;ctx.lineWidth=5;ctx.strokeRect(4,4,W-8,H-8);
 }
 drawParticles(blend);
 if(match.p.some(p=>activeStatus(p,'sande'))){
  ctx.save();ctx.globalCompositeOperation='saturation';ctx.globalAlpha=.56;
  ctx.fillStyle='#969696';ctx.fillRect(-32,-32,W+64,H+64);ctx.restore();
 }
 ctx.restore();
 const label=paused?'Pausa':match.phase==='intro'?'Asalto '+match.round:match.roundResult;
 const display=bannerElement;
 if(display.dataset.label!==label){display.dataset.label=label;display.textContent=label}
 if(fpsEnabled||quality==='auto'&&!autoLight)noteRenderedFrame(globalThis.performance?.now()??0);
}
const simulationStep=1000/60;
let last=0,elapsed=0,nextPaint=0,lastPaintedMatch,lastPaintedAge=-1;
function unchangedImpactFrame(){
 return match.hitStop>0&&!fpsEnabled&&(quality!=='auto'||autoLight)&&
  match===lastPaintedMatch&&match.age===lastPaintedAge;
}
function frame(now){
 if(fpsSampleStart!==null&&(!live||paused||match.phase==='over')){lowFpsSamples=0;resetFpsMeter()}
 pollGamepads();
 const render=now+1>=nextPaint;
 if(render)nextPaint=Math.max(nextPaint+simulationStep,now+simulationStep/2);
 const delta=Math.min(now-(last||now),70);last=now;
 if(!lanGuestFrame(now,render)){
  if(live&&!paused&&match.phase!=='over'){
   elapsed+=delta*timeScale();
   const previousAge=match.age;
   while(elapsed>=simulationStep){update(false);syncTransitions();elapsed-=simulationStep}
   if(match.age!==previousAge)hud();
   if((render||match.phase==='over')&&!unchangedImpactFrame()){
    draw(match.hitStop?1:elapsed/simulationStep);
    lastPaintedMatch=match;lastPaintedAge=match.age;
   }
  }else elapsed=0;
 }
 requestAnimationFrame(frame);
}
roster();requestAnimationFrame(frame);
