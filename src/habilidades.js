const skillBooks=Object.fromEntries(fighters.map(fighter=>[fighter.slug,fighter.skillBook]));
const skillRows=Object.fromEntries(fighters.map(fighter=>[fighter.slug,
 new Map(fighter.skillBook.flatMap((move,row)=>move?[[move[1],row]]:[]))
]));
const techniqueMoves={
 stomp:{damage:16},ray:{speed:12,radius:14,flight:52,damage:8},
 missiles:{damage:5},cut:{range:172,damage:22,drive:10},katanaSweep:{range:158,damage:16,drive:2.8,grounded:true,height:47},erasmus:{speed:12,radius:19,flight:34,damage:8},
 punch255:{range:119,damage:7},cable:{speed:5,radius:18,flight:80,damage:4},
 pink:{speed:8,radius:17,flight:65,damage:9},prompting:{range:140,damage:4},
 fan:{range:118,damage:11},maintenance:{range:124,damage:14},
 flash:{range:105,damage:0},duoCross:{range:150,damage:4,drive:5},
 duoLeash:{speed:17,radius:14,flight:25,damage:4},
 duoTurron:{speed:13,radius:15,flight:38,damage:8},
};
const skillTiming={
 stomp:[21,43],sande:[9,25],missiles:[15,45],debug:[7,24],
 query:[12,29],backup:[8,23],cut:[13,38],katanaSweep:[16,43],cidan:[10,25],
 ray:[5,16],speech:[12,31],error:[14,30],exam:[11,28],
 erasmus:[10,26],punch255:[24,44],relay:[13,29],cable:[12,28],
 xampp:[8,23],database:[16,34],fan:[11,28],maintenance:[12,30],
 pink:[9,24],prompting:[9,29],review:[13,30],flash:[15,36],duoCross:[13,34],
 duoLeash:[13,38],duoTurron:[11,30],duoCloud:[13,35],
 meteorSolder:[12,24],
};
const duoCloudDuration=180,duoCloudTick=24;
function duoCloudRadius(age){return 34+131*easeOut(clamp(age/42,0,1))}
const skillKeys=[6,9,10,11];
function relayDuoMember(p){
 if(!p.f.duo)return;
 const previous=p.duoActor??0, next=p.duoNext??0;
 if(previous!==next)p.duoSwapAt=match.age;
 p.duoActor=next;p.duoNext=1-next;
}
const waqtdfAttackTimeScale=1.65;
function attackPace(p,data){
 const field=activeUltimate(p)?.kind;
 const timeScale=p.f.randomArsenal&&!data.arsenalOpening?waqtdfAttackTimeScale:1;
 const fieldScale=field==='duo'?.86:field==='arsenal'&&data.arsenalWeapon!==undefined&&!data.arsenalOpening?.90:1;
 const scale=timeScale*fieldScale;
 if(scale===1)return data;
 const drive=p.f.randomArsenal&&!data.landing&&data.drive?data.drive/timeScale:data.drive;
 return {...data,drive,start:Math.max(1,Math.round(data.start*scale)),end:Math.round(data.end*scale),
  link:data.link===undefined?undefined:Math.round(data.link*scale)};
}
function kit(p){return skillBooks[p.f.slug]}
function skillTime(p,i){return i===0?p.nextSpecialAt??0:p.skillAt?.[i]??0}
function activeStatus(p,key){return (p.status?.[key]??0)>match.age}
function setStatus(p,key,frames){(p.status??={})[key]=match.age+frames}
const examRadius=58;
function onPracticeTile(p,z){return z.kind==='exam'&&!z.visualOnly&&z.until>match.age&&p.y===0&&Math.abs(z.x-p.x)<examRadius}
function restrictions(p){
 const exam=match.zones?.find(z=>onPracticeTile(p,z));
 return exam?.action;
}
function skillAvailable(p,i){
 return !!kit(p)?.[i]&&skillTime(p,i)<=match.age&&!(p.disabledSkill?.slot===i&&p.disabledSkill.until>match.age)&&restrictions(p)!==i;
}
const solderTechniqueNames={cut:'Embestida de cable',katanaSweep:'Barrido de estaño'};
function skillName(p,id,name){
 if(!p.solderEquipped)return name;
 return id==='meteorSolder'?'Volver a katana':solderTechniqueNames[id]??name;
}
function playTechnique(p,i){
 const [name,id,,seconds]=kit(p)[i];
 if(id==='backup'&&p.backup){returnBackup(p);return}
 const ready=match.age+(i===0?specialRecharge(p):seconds*60);
 if(i===0)p.nextSpecialAt=ready;else (p.skillAt??=[])[i]=ready;
 const move=techniqueMoves[id]??{};
 const [start,end]=skillTiming[id];
 let data={start,end,height:110,...move,name:skillName(p,id,name),technique:id};
 if(id==='meteorSolder'){
  data.arsenalOpening=true;
  data.solderStowing=!!p.solderEquipped;
 }else if(p.solderEquipped&&solderTechniqueNames[id]){
  data=solderMoveData(data,id==='cut'?'rushSkill':'sweepSkill');
  data.technique='solderStrike';
 }else if(p.f.randomArsenal){
  data.arsenalWeapon=0;
  data.arsenalVariant=id==='katanaSweep'?(p.f.katanaSkillSweepVariant??3):12;
 }
 if(id==='cut'&&shodanRevealed(p))Object.assign(data,{range:212,dashFrames:15,dashSpeed:13,start:12,end:39,unblockable:true});
 p.walk=0;p.moveVelocity=0;
 if(data.damage)passiveAttack(p,data);
 else if(id==='database'){const boost={...data,damage:15};passiveAttack(p,boost);data.zoneDamage=boost.damage}
 if(id==='duoCross'||id==='duoTurron'||id==='duoCloud')p.duoNext=0;
 if(id==='duoLeash')p.duoNext=1;
 relayDuoMember(p);
 p.attack={type:'technique',data:attackPace(p,sandeAttackPace(p,data)),t:0,done:false,step:null,queued:[],started:match.age,
  armored:id==='cut',protectedCounter:id==='cut'&&shodanRevealed(p)};
 observeAction(p,'special');
}
function roundHealth(p){return p.healthCap??maxHealth}
function applyHealth(p,amount){
 if(p.health<=0||ultimateTransitioning(p)||activeStatus(p,'sai'))return;
 if(p.f.duo&&p.duoActor===1)amount*=1.25;
 if(kit(p)?.[6][1]==='sai'&&!p.saiUsed&&p.health<=amount){
  p.health=1;p.saiUsed=true;setStatus(p,'sai',600);return;
 }
 p.health=clamp(p.health-amount,0,roundHealth(p));
}
function skillDamage(p,q,amount,blocked,tag,group=p.attack?.started??match.age){
 const rolls=p.effectRolls??={};
 let roll=rolls[group];
 if(!roll){
  if(Object.keys(rolls).length>=16)delete rolls[Object.keys(rolls)[0]];
  roll=rolls[group]={
   reduced:activeStatus(q,'speech')&&Math.random()<.25,
   critical:activeStatus(p,'review')&&Math.random()<.15
  };
 }
 if(roll.reduced&&activeStatus(q,'speech'))amount*=.25;
 if(activeStatus(q,'sande'))amount*=.88;
 if(activeStatus(q,'integrity'))amount*=.85;
 if(blocked)return amount;
 if(p.weakness?.until>match.age&&p.weakness.type===tag){amount*=3;p.weakness=null}
 if(roll.critical)amount*=1.4;
 if(kit(p)?.[6][1]==='duoRelay'&&amount>0&&!roll.duoChecked){
  roll.duoChecked=true;
  const actor=p.duoActor??0;
  if(p.duoLastHit?.actor!==actor&&p.duoLastHit?.until>match.age)amount*=1.08;
  p.duoLastHit={actor,until:match.age+90};
 }
 if(activeStatus(p,'auth')){amount*=1.2;p.status.auth=0}
 if(kit(p)?.[6][1]==='tcp'&&amount>0){
  if(!roll.tcp&&tag!==null){
   roll.tcp=true;roll.tcpBonus=(p.tcp??0)>=4;
   p.tcp=roll.tcpBonus?0:(p.tcp??0)+1;
  }
  if(roll.tcpBonus)amount*=1.25;
 }
 if(activeStatus(p,'thor')&&tag==='heavy'){
  amount*=1.2;p.thorStacks=(p.thorStacks??0)+1;
  if(p.thorStacks===5){setStatus(q,'paralyzed',60);p.thorStacks=0}
 }
 return amount;
}
function sandeAttackPace(p,data){
 if(!activeStatus(p,'sande'))return data;
 const pace=1.75, paced={...data,pace};
 for(const key of ['start','end','link','dashFrames']){
  if(Number.isFinite(data[key]))paced[key]=Math.max(1,Math.round(data[key]/pace));
 }
 if(data.drive)paced.drive=data.drive*pace;
 if(data.dashSpeed)paced.dashSpeed=data.dashSpeed*pace;
 return paced;
}
function netbeanDelay(offset,attack){return Math.round(offset/(attack.data.pace??1))}
function passiveAttack(p,data){
 if(kit(p)?.[6][1]==='idlework'){
  data.damage*=1+(p.idleStacks??0)*.05;p.idleStacks=0;p.lastOffense=match.age;
 }
 if(kit(p)?.[6][1]==='lungs'){
  data.damage*=1+(p.lungStacks??0)*.04;p.lastOffense=match.age;
 }
 if(data.basic&&activeStatus(p,'xampp')){
  const start=Math.ceil(data.start*.8),active=5;
  if(data.link!==undefined)data.link-=data.start-start;
  data.end=start+active+Math.ceil(Math.max(0,data.end-data.start-active)*.8);data.start=start;
 }
 if(activeStatus(p,'debugReady')&&data.debugHeavy){
  data.damage*=1.2;data.debugPush=true;p.status.debugReady=0;
 }
}
function skillZone(p,kind,x,delay=0,more={}){
 (match.zones??=[]).push({owner:match.p.indexOf(p),kind,x,at:match.age,hitAt:match.age+delay,until:match.age+delay+16,...more});
}
function skillShot(p,kind,damage,v,flight,radius=14,offset=0){
 match.shots.push({owner:match.p.indexOf(p),kind,x:p.x+p.face*52,y:floor+p.y-114+offset,group:p.attack?.started??match.age,
  v:p.face*v,d:{radius,damage},color:fighterColor(p),until:match.age+flight,technique:kind, bounced:false});
}
function returnBackup(p){
 const from=p.x, to=p.backup.x,q=match.p.find(f=>f!==p);
 p.backup=null;p.nextSpecialAt=Math.max(p.nextSpecialAt??0,match.age);
 (p.skillAt??=[])[1]=match.age+840;
 p.x=to;p.y=0;p.v=p.vy=0;p.attack=null;p.airChain=null;p.airLift=false;
 if(q.x>Math.min(from,to)&&q.x<Math.max(from,to)&&Math.abs(q.y)<85&&!invulnerable(q))
  damage(p,q,10,Math.sign(to-from),false,true);
 skillZone(p,'backup',to);soundEffect('dash',to);
}
const netbeanOffsets=[0,5,11,18];
const netbeanDropFrames=[3,12,6,17];
const stompRadius=211;
// Rear shoulder plate in Java Smasher's neutral sprite, in arena units.
const netbeanShoulder={x:-38,y:-171};
function netbeanLauncher(a,time){
 const {start,end,pace=1}=a.data;
 const begins=3/pace;
 const open=clamp((time-begins)/(start-begins),0,1)*clamp((end-time)/(8/pace),0,1);
 return {open,x:netbeanShoulder.x+21*open,y:netbeanShoulder.y-28*open};
}
function launchNetbean(p,index){
 const nozzle=netbeanLauncher(p.attack,p.attack.t);
 const shot={owner:match.p.indexOf(p),kind:'missiles',x:p.x+p.face*nozzle.x,y:floor+p.y+nozzle.y,
  v:p.face*(9.5+index*.8),vy:[5,-7.2,8,-6][index],missile:index,
  d:{radius:10,damage:5},color:fighterColor(p),group:p.attack?.started??match.age,
  spawnedAt:match.age,until:match.age+116,technique:'missiles'};
 p.attack.missileFiredAt=match.age;
 match.shots.push(shot);
 burst(shot.x,shot.y,'#ffb776',5);
 soundEffect('special',shot.x);
}
function steerNetbean(shot,target,lastX){
 const index=shot.missile, tick=(shot.flightTick??0)+1;
 shot.flightTick=tick;shot.previousY=shot.y;
 const forward=(target.x-lastX)*Math.sign(shot.v);
 const homing=forward>=-36;
 const distance=homing?Math.max(0,forward):240;
 const sway=clamp((distance-64)/150,0,1);
 const jitter=Math.sin(tick*(.48+index*.071)+index*1.83)*59+
  Math.sin(tick*.89+index*2.35)*23;
 const height=homing?floor+target.y-105:floor-130;
 const descent=clamp((tick-netbeanDropFrames[index])/5,0,1);
 const flightBand=-126*(1-descent);
 const variation=jitter*(.24+.76*descent);
 const aim=clamp(height+(flightBand+variation)*sway,25,floor-42);
 const desired=clamp((aim-shot.y)*(sway?.34:.46),-20,20);
 shot.vy+=(desired-shot.vy)*(sway?.53:.75);
 shot.y+=shot.vy;
}
function advanceNetbeanSalvo(p){
 const a=p.attack, index=netbeanOffsets.findIndex(offset=>netbeanDelay(offset,a)===a.t-a.data.start);
 if(index<1)return;
 launchNetbean(p,index);
 if(index===netbeanOffsets.length-1)a.armored=false;
}
function techniqueStart(p,q,id){
 switch(id){
  case 'meteorSolder':
   p.solderEquipped=!p.attack.data.solderStowing;
   soundEffect('special',p.x);
   return;
  case 'solderStrike':return;
  case 'duoCloud':
   skillZone(p,id,clamp(p.x-p.face*21,30,W-30),0,{until:match.age+duoCloudDuration});
   burst(p.x-p.face*21,floor-51,'#a8dd62',11);
   return;
  case 'stomp':
   skillZone(p,'stomp',p.x,0,{damage:p.attack.data.damage,radius:stompRadius,until:match.age+25});
   match.shake=Math.max(match.shake,8);
   break;
  case 'sande':setStatus(p,'sande',180);setStatus(q,'slowed',180);break;
  case 'missiles':
   p.attack.armored=true;launchNetbean(p,0);
   break;
  case 'debug':setStatus(p,'debug',120);break;
  case 'query':p.weakness={type:['light','heavy','launcher'][Math.floor(Math.random()*3)],until:match.age+360};break;
  case 'backup':p.backup={x:p.x,until:match.age+300};break;
  case 'cidan':{
   const sequence=['confidential','integrity','available','auth','nonrepudiation'];
   const key=sequence[(p.cidan??0)%5];
   for(const prior of sequence)if(p.status)p.status[prior]=0;
   p.cidan=(p.cidan??0)+1;setStatus(p,key,360);break;
  }
  case 'speech':setStatus(p,'speech',300);break;
  case 'error':{
   const candidates=[0,1,2,3].filter(i=>skillAvailable(q,i));
   if(candidates.length)q.disabledSkill={slot:candidates[Math.floor(Math.random()*candidates.length)],until:match.age+360};
   break;
  }
  case 'exam':{
   const actions=['light','heavy','launcher','dash',0,1,2,3];
   const margin=examRadius+8, x=margin+Math.random()*(W-2*margin);
   skillZone(p,id,x,0,{until:match.age+360,action:actions[Math.floor(Math.random()*actions.length)]});break;
  }
  case 'relay':
   skillZone(p,id,clamp(p.x+p.face*120,36,W-36),0,{until:match.age+300,y:floor+p.y-114});
   return;
  case 'xampp':setStatus(p,id,360);break;
  case 'database':skillZone(p,id,q.x,25,{damage:p.attack.data.zoneDamage,radius:70});break;
  case 'fan':skillZone(p,id,clamp(p.x+p.face*80,28,W-28),0,{until:match.age+180});break;
  case 'review':setStatus(p,id,420);break;
  case 'nodes':
   for(let i=0;i<3;i++)skillZone(p,id,clamp(p.x+p.face*(78+92*i),60,W-60),15+i*13,{damage:23,radius:62});
   break;
  case 'publish':{
   const edge=p.face>0?W-60:60;
   for(let i=0;i<5;i++){
    const x=clamp(p.x+p.face*(78+92*i),60,W-60);
    skillZone(p,id,x,10+i*8,{damage:17,radius:62});
    if(x===edge)break;
   }
   return;
  }
  case 'thor':setStatus(p,id,900);p.thorStacks=0;break;
 }
 // These effects stay attached to the activated fighter until the recovery ends.
 skillZone(p,id,p.x,0,{visualOnly:true,until:match.age+20});
}
function techniqueHit(p,q,hit){
 switch(hit.technique){
  case 'duoTurron':setStatus(p,'duoTurronSpeed',240);break;
  case 'erasmus':
   q.x=clamp(p.x+p.face*76,52,W-52);q.y=0;q.airLift=false;q.v=q.vy=0;q.stun=Math.max(q.stun,28);break;
  case 'duoLeash':{
   const dir=Math.sign(q.x-p.x)||hit.dir;
   const stop=clamp(p.x+dir*76,52,W-52);
   const pullFrames=10;
   q.y=0;q.airLift=false;q.v=q.vy=0;
   q.stun=Math.max(q.stun,37);
   q.comboStunUntil=match.age+q.stun;
   skillZone(p,'duoLeash',q.x,pullFrames,{stop,until:match.age+pullFrames+1});
   if(p.attack?.data.technique==='duoLeash'&&p.attack.started===hit.group){
    p.attack.duoReeling=true;
    p.attack.data.end=p.attack.t+8;
   }
   break;
  }
  case 'prompting':
   if(p.attack){p.attack.data.end=Math.max(p.attack.data.end,p.attack.t+49);p.attack.barrage=true}
   skillZone(p,hit.technique,q.x,6,{until:match.age+49,target:match.p.indexOf(q),repeat:true});break;
  case 'cable':setStatus(q,'cabled',360);q.cableOwner=match.p.indexOf(p);break;
  case 'flash':setStatus(q,'paralyzed',60);break;
  case 'maintenance':setStatus(q,'hindered',120);q.maintenanceAttackTick=0;break;
  case 'register':
   for(const delay of [21,42])skillZone(p,'register',q.x,delay,{damage:9,radius:65});
   break;
 }
}
const bookRainFrames=36, bookRainInterval=44;
const bookRainLanes=[0,3,1,4,2,5];
function dropRainBook(p,index){
 const width=(W-48)/bookRainLanes.length, lane=bookRainLanes[index%bookRainLanes.length];
 const x=24+width*(lane+.15+Math.random()*.7);
 skillZone(p,'books',x,bookRainFrames,{
  fallAt:match.age,until:match.age+bookRainFrames+8,
  damage:3,radius:20,variant:index%3,open:index%2===1,spin:index%2?1:-1
 });
}
function bookHeight(z,time){
 return floor-12-(z.hitAt-time)*floor/bookRainFrames;
}
function interceptWithRelay(shot,lastX){
 const relay=match.zones?.find(z=>z.kind==='relay'&&z.owner!==shot.owner&&
  z.until>match.age&&Math.abs(z.y-shot.y)<95&&
  Math.min(lastX,shot.x)<=z.x+15&&Math.max(lastX,shot.x)>=z.x-15);
 if(!relay)return false;
 const v=-Math.sign(shot.v)*Math.max(Math.abs(shot.v),10);
 Object.assign(shot,{owner:relay.owner,v,x:relay.x+Math.sign(v)*20,kind:'reflected',
  group:match.age,technique:undefined,superHit:false,evaded:false,
  until:match.age+100,color:fighterColor(match.p[relay.owner])});
 relay.until=match.age;
 burst(relay.x,shot.y,'#84ebff',12);
 soundEffect('dash',relay.x);
 return true;
}
function skillRoundTick(){
 match.zones??=[];
 for(const [i,p] of match.p.entries()){
  const q=match.p[1-i],id=kit(p)?.[6][1],now=match.age;
  if(p.backup?.until<=now&&p.health>0)returnBackup(p);
  if(p.status?.sai===now)p.health=0;
  if(id==='aura'){
   p.auraTicks=Math.abs(p.x-q.x)<100&&Math.abs(p.y-q.y)<78?(p.auraTicks??0)+1:0;
   if(p.auraTicks&&p.auraTicks%60===0&&!invulnerable(q))applyHealth(q,maxHealth*.0085);
  }
  if(id==='idlework')p.idleStacks=Math.min(5,Math.floor((now-(p.lastOffense??p.roundStart??now))/60));
  if(id==='lungs'){
   if(p.lastOffense==null||now-p.lastOffense>=150){p.lungTicks=0;p.lungStacks=0}
   else{p.lungTicks=(p.lungTicks??0)+1;p.lungStacks=Math.min(5,Math.floor(p.lungTicks/60))}
  }
  const inDomain=activeUltimate(q)?.kind==='wp';
  const slower=activeStatus(p,'cabled')||inDomain;
  if(slower&&now%4===0||activeStatus(p,'available')&&now%4===0){
   const delta=Number(slower)-Number(activeStatus(p,'available'));
   for(const key of ['nextSpecialAt','nextDashAt','nextSuperAt'])if(p[key]>now)p[key]+=delta;
   p.skillAt?.forEach((deadline,index)=>{if(deadline>now)p.skillAt[index]+=delta});
  }
  const u=activeUltimate(p);
  if(u&&p.health>0){
   const t=now-u.at, cadence=u.kind==='java'?bookRainInterval:u.kind==='dns'?120:0;
   if(cadence&&t>=0&&t%cadence===0){
    if(u.kind==='java')dropRainBook(p,t/bookRainInterval);
    else skillZone(p,'dhcp',clamp(q.x,55,W-55),25,{damage:5,radius:60});
   }
  }
 }
 for(const z of match.zones){
  if(z.until<=match.age||z.visualOnly)continue;
  const p=match.p[z.owner],q=match.p[1-z.owner];
  if(z.kind==='duoCloud'){
   const age=match.age-z.at;
   if(age>0&&age%duoCloudTick===0&&q.y>-105&&
      Math.abs(q.x-z.x)<duoCloudRadius(age)&&!invulnerable(q)){
    damage(p,q,3,Math.sign(q.x-z.x)||p.face,false,true,z.kind,true,z.at);
   }
   continue;
  }
  if(z.kind==='duoLeash'){
   const t=easeOut(clamp((match.age-z.at)/(z.hitAt-z.at),0,1));
   q.x=z.x+(z.stop-z.x)*t;q.v=0;
   continue;
  }
  if(z.kind==='books'){
   if(z.spent||match.age<z.fallAt||match.age>z.hitAt)continue;
   const difference=Math.abs(bookHeight(z,match.age)-(floor+q.y-75));
   if(Math.abs(q.x-z.x)<z.radius+21&&difference<73&&!invulnerable(q)){
    z.spent=true;z.until=match.age;
    const before=q.health;
    damage(p,q,z.damage,Math.sign(q.x-z.x)||p.face,false,false,z.kind,true,z.hitAt,true);
    if(q.health<before&&!q.guard)p.booksHit=(p.booksHit??0)+1;
   }
   continue;
  }
  if(z.repeat&&match.age>=z.hitAt&&(match.age-z.hitAt)%7===0&&Math.abs(q.x-p.x)<166&&!invulnerable(q)){
   damage(p,q,3,p.face,false,false,z.kind,false,z.at);
   continue;
  }
  if(z.damage&&z.hitAt===match.age&&Math.abs(q.x-z.x)<z.radius&&q.y>-80&&!invulnerable(q)){
   damage(p,q,z.damage,Math.sign(q.x-z.x)||p.face,false,false,z.kind,z.kind==='dhcp',undefined,z.kind==='database');
  }
 }
 if(match.zones.length)match.zones=match.zones.filter(z=>z.until>match.age);
}
const techniquePoses={
 stomp:[57,55,14,74,56],sande:[54,55,68,71,11],missiles:[11,54,24,24,56],debug:[59,24,54,58,11],
 query:[60,61,62,55,11],backup:[57,11,15,73,56],cut:[57,55,7,75,56],cidan:[59,61,68,70,11],
 ray:[57,55,7,58,56],speech:[59,55,68,72,11],error:[57,61,7,70,56],exam:[57,55,74,58,11],
 erasmus:[57,55,8,75,56],punch255:[57,8,1,75,56],relay:[59,55,15,73,11],cable:[57,55,7,58,11],
 xampp:[59,55,68,72,11],database:[57,68,14,74,56],fan:[57,55,16,75,56],maintenance:[59,54,24,58,11],
 pink:[57,55,8,75,56],prompting:[57,55,1,16,56],review:[59,55,68,72,11],flash:[57,55,68,70,11],duoCross:[57,55,75,13,56],duoTurron:[57,55,8,75,56],duoCloud:[57,55,74,11,56]
};
function techniquePhase(a,time=a.t){
 if(time<a.data.start)return time<a.data.start*.56?1:2;
 if(time<a.data.start+6)return 3;
 return time<a.data.end-5?4:5;
}
const skillCell={width:256,height:192,floor:178,body:120};
// Cabezas del sprite original y registro por pose en el atlas de habilidades.
const skillHeads={
 'java-smasher':{crop:[43,0,22,24],outline:[[0,10],[10,0],[82,0],[100,40],[100,87],[73,100],[24,94],[0,72]],
  poses:[[[108,56,22,24],[108,56,22,24]],[[126,60,22,26],[126,60,22,26]],[[122,62,28,26],[122,62,28,26]],[[122,58,23,26],[122,58,23,26]],[[120,58,26,24],[120,58,26,24]],[[148,73,25,24],[148,73,25,24]]]},
 'juanan-samurai-fofa':{crop:[49,6,21,23],outline:[[0,0],[83,0],[100,34],[100,91],[65,100],[12,90],[0,46]],
  poses:[[[128,47,22,23],[128,47,22,23]],[[147,96,22,25],[146,96,22,25],[147,91,15,12]],[[114,64,20,21],[114,64,20,21],[109,61,17,11]],[[122,62,22,23],[122,62,22,23],[117,59,15,11]],[[140,54,22,24],[130,54,22,24],[139,54,24,24]],[[128,72,18,24],[127,72,18,24]]]},
 'shodan':{crop:[155,57,27,32],outline:[[0,13],[22,0],[78,0],[100,24],[100,74],[66,100],[20,95],[0,69]],
  poses:[[[122,62,20,22],[122,62,20,22]],[[138,106,19,23],[138,106,19,23]],[[136,75,22,24],[136,75,22,24]],[[108,60,20,23],[108,60,20,23]],[[112,60,22,21],[112,60,22,21]],[[134,79,18,26],[134,79,18,26]]]},
 'alquimista-dns':{crop:[31,0,30,26],outline:[[0,25],[19,0],[88,0],[100,42],[100,88],[69,100],[38,89],[0,68]],
  poses:[[[112,72,25,24],[114,71,25,24]],[[111,62,22,26],[111,62,22,26]],[[111,65,23,24],[112,65,23,24]],[[132,85,24,26],[125,85,24,26],[136,85,16,24]],[[106,66,28,25],[106,66,28,25]],[[108,70,23,22],[108,70,23,22]]]},
 'cisco-man':{crop:[55,0,21,24],outline:[[0,27],[22,0],[80,0],[100,27],[100,78],[83,95],[40,100],[0,72]],
  poses:[[[126,60,22,23],[126,60,22,23]],[[128,59,26,26],[128,59,26,26]],[[114,60,20,24],[114,60,20,24]],[[132,60,24,25],[132,60,24,25]],[[116,76,20,14],[116,76,20,14]],[[143,77,24,24],[143,77,24,24],[148,65,18,16]]]},
 'condesa-wordpress':{crop:[50,0,23,33],outline:[[0,0],[100,0],[90,49],[100,69],[100,94],[70,100],[15,95],[0,56]],
  poses:[[[129,56,22,32],[129,56,22,32]],[[116,55,24,33],[116,55,24,33]],[[124,65,21,28],[124,65,21,28]],[[118,61,24,33],[118,61,24,33]],[[114,80,19,24],[114,82,19,24]],[[118,76,25,31],[111,76,25,31],[120,74,20,29]]]},
 'joestar-calvenstein':{crop:[8,0,23,26],outline:[[0,18],[14,0],[81,0],[100,25],[100,75],[70,100],[28,96],[0,71]],
  poses:[[[116,85,18,24],[116,85,18,24]],[[98,84,16,18],[98,84,16,18]],[[104,82,17,20],[104,82,17,20]],[[133,88,20,19],[132,87,20,19]],[[104,78,16,19],[104,78,16,19]],[[88,81,16,20],[88,81,16,20]]]},
};

function traceSkillHead(paint,outline,[x,y,w,h]){
 paint.beginPath();
 for(const [u,v] of outline)paint.lineTo(x+u*w/100,y+v*h/100);
 paint.closePath();
}
function drawSkillHead(paint,head,profile,index){
 const [target,...erasures]=profile.poses[index];
 paint.save();
 paint.globalCompositeOperation='destination-out';
 for(const area of erasures){
  traceSkillHead(paint,profile.outline,area);
  paint.fill();
 }
 paint.globalCompositeOperation='source-over';
 traceSkillHead(paint,profile.outline,target);
 paint.clip();
 paint.imageSmoothingEnabled=false;
 paint.drawImage(head,...profile.crop,...target);
 paint.restore();
}
const skillBodyCache=new WeakMap(), skillBodyScales=new WeakMap();
const sandeRunCadence=.36;
function sandeRunBody(p,blend){
 if(!p.f.sandeRunAtlas||!p.walk||p.y!==0||p.attack||p.guard||p.dodge||p.flash||p.down||!activeStatus(p,'sande'))return null;
 const atlas=characterImage(p.f.sandeRunAtlas);
 if(!atlas.complete||!atlas.naturalWidth)return null;
 const previous=Math.sign(p.previousWalk)===Math.sign(p.walk)?p.previousWalk:p.walk;
 const progress=Math.abs(previous+(p.walk-previous)*blend);
 const phase=Math.floor(progress*sandeRunCadence)%6, index=p.walk>0?phase:(6-phase)%6;
 let poses=skillBodyCache.get(atlas);
 if(!poses){poses=[];skillBodyCache.set(atlas,poses)}
 if(!poses[index]){
  const frame=document.createElement('canvas'), {width,height}=skillCell;
  frame.width=width;frame.height=height;
  const paint=frame.getContext('2d');
  if(!paint)return null;
  paint.imageSmoothingEnabled=false;
  paint.drawImage(atlas,index%3*width,Math.floor(index/3)*height,width,height,0,0,width,height);
  poses[index]=frame;
 }
 return poses[index];
}
const compilerStompFrames=new WeakSet();
function compilerStompPose(p,time){
 if(!p.f.stompAtlas)return null;
 const {start}=p.attack.data;
 if(time>=start+12)return null;
 const atlas=characterImage(p.f.stompAtlas);
 if(!atlas.complete||!atlas.naturalWidth)return null;
 const index=time<start/3?0:time<start*.8?1:time<start?2:3;
 let poses=skillBodyCache.get(atlas);
 if(!poses){poses=[];skillBodyCache.set(atlas,poses)}
 if(!poses[index]){
  const frame=document.createElement('canvas'), {width,height}=skillCell;
  frame.width=width;frame.height=height;
  const paint=frame.getContext('2d');
  if(!paint)return null;
  paint.imageSmoothingEnabled=false;
  paint.drawImage(atlas,index*width,0,width,height,0,0,width,height);
  compilerStompFrames.add(frame);
  poses[index]=frame;
 }
 return poses[index];
}
function skillBody(p,blend){
 // Joestar and his Stand are drawn from their separate original sprite sets.
 if(p.f.slug==='joestar-calvenstein'||p.f.duo||p.attack?.data.technique==='missiles')return null;
 const a=p.attack, time=a?a.t+blend-1:0;
 if(a?.data.technique==='stomp'){
  const stomp=compilerStompPose(p,time);
  if(stomp)return stomp;
 }
 const casting=!a&&ultimateTransitioning(p);
 const usingImpact=a&&time>=a.data.start-4&&time<a.data.start+10;
 const skill=usingImpact&&a.type==='technique'?(skillRows[p.f.slug].get(a.data.technique)??-1):
  usingImpact&&a.type==='super'?5:casting?4:-1;
 if(skill<0||['relay','punch255','cut'].includes(a?.data.technique)||shodanTransforming(p))return null;
 const revealed=shodanRevealed(p);
 const shodan=!!(revealed&&p.f.skillShodanAtlas);
 const source=shodan?p.f.skillShodanAtlas:p.f.skillBodyAtlas;
 if(!source)return null;
 const atlas=characterImage(source);
 if(!atlas?.complete||!atlas.naturalWidth)return null;
 let poses=skillBodyCache.get(atlas);
 if(!poses){poses=[];skillBodyCache.set(atlas,poses)}
 if(!poses[skill]){
  const frame=document.createElement('canvas'),{width,height}=skillCell;
  frame.width=width;frame.height=height;
  const paint=frame.getContext('2d');
  if(!paint)return null;
  paint.drawImage(atlas,skill%3*width,Math.floor(skill/3)*height,width,height,0,0,width,height);
  const profile=skillHeads[shodan?'shodan':p.f.slug];
  if(profile){
   const head=shodan?characterImage(p.f.shodanFrames[0].src):spriteFrames[0][p.id];
   if(!head?.complete||!head.naturalWidth)return frame;
   drawSkillHead(paint,head,profile,skill);
   const [, , headWidth,headHeight]=profile.crop;
   const [[, , targetWidth,targetHeight]]=profile.poses[skill];
   const nativeScale=shodan?p.f.shodanCanvas.referenceHeight/p.f.shodanCanvas.bodyHeight:1;
   const nominal=p.f.skillBodyHeight/skillCell.body;
   const matchHead=nativeScale*Math.sqrt(headWidth/targetWidth*headHeight/targetHeight);
   skillBodyScales.set(frame,clamp(matchHead,nominal*.9,nominal*1.12));
  }
  poses[skill]=frame;
 }
 return poses[skill];
}
function skillSprite(p,id,phase,x,y,size){
 const row=skillRows[p.f.slug]?.get(id)??-1;
 if(row<0)return;
 const atlas=characterImage(p.f.skillAtlas);
 if(!atlas?.complete||!atlas.naturalWidth)return;
 const smoothing=ctx.imageSmoothingEnabled;
 ctx.imageSmoothingEnabled=false;
 ctx.drawImage(atlas,phase*32,row*32,32,32,Math.round(x-size/2),Math.round(y-size/2),Math.round(size),Math.round(size));
 ctx.imageSmoothingEnabled=smoothing;
}
// Relación de avance, elevación y hundimiento de cada silueta.
const castMotion={
 'alquimista-dns':[7,4,3],'cisco-man':[9,3,3],'condesa-wordpress':[5,6,2],
 'java-smasher':[11,3,5],'juanan-samurai-fofa':[8,4,2],'joestar-calvenstein':[7,5,3]
};
const risingCasts=new Set(['sande','query','cidan','speech','error','xampp','review','flash','thor','shodan','prediction','ods']);
const groundedCasts=new Set(['stomp','exam','database','office','publish','nodes','dhcp']);
const castFrames=new WeakMap(), castFrameOrder=new Map(), castFrameLimit=64;
function castSubframe(p,blend,hasImpact){
 const a=p.attack;
 if(a?.type==='technique'||a?.type==='super'){
  const t=a.t+blend-1-a.data.start;
  if(hasImpact){
   // La pose de contacto queda exacta durante toda la ventana principal.
   if(t>=0&&t<6)return 0;
   return t<0?-Math.ceil(clamp(-t/4,0,1)*4):Math.ceil(clamp((t-5)/5,0,1)*5);
  }
  const time=a.t+blend-1;
  const progress=t<0?time/Math.max(1,a.data.start-4):(t-9)/Math.max(1,a.data.end-a.data.start-9);
  return Math.round(Math.sin(Math.PI*clamp(progress,0,1))*5)*(t<0?-1:1);
 }
 if(shodanTransforming(p)){
  const elapsed=match.age-(p.shodanUntil-shodanDuration)+blend-1;
  return elapsed<shodanReveal?-Math.round(Math.sin(Math.PI*clamp(elapsed/shodanReveal,0,1))*5):
   Math.round(Math.sin(Math.PI*clamp((elapsed-shodanReveal)/(shodanDuration-shodanReveal),0,1))*5);
 }
 if(hasImpact){
  const progress=ultimateTransitionProgress(p,blend);
  return progress<.34?-Math.ceil((1-progress/.34)*5):progress>.65?Math.ceil((progress-.65)/.35*5):0;
 }
 return 0;
}
function castFrame(p,source,baseline,blend,hasImpact){
 if(!attackRigEnabled)return source;
 const step=castSubframe(p,blend,hasImpact);
 if(!step)return source;
 const width=source.naturalWidth??source.width,height=source.naturalHeight??source.height;
 if(width<12||height<12)return source;
 const id=p.attack?.type==='technique'||p.attack?.type==='super'?p.attack.data.technique??'tokens':kit(p)[4][1];
 const style=risingCasts.has(id)?'rise':groundedCasts.has(id)?'ground':'reach';
 const key=[p.f.slug,style,step,baseline].join('/');
 let frames=castFrames.get(source);
 if(!frames){frames=new Map();castFrames.set(source,frames)}
 const cached=frames.get(key);
 if(cached){
  castFrameOrder.delete(cached);castFrameOrder.set(cached,frames);
  return cached;
 }
 const frame=document.createElement('canvas');
 frame.width=width;frame.height=height;
 const paint=frame.getContext('2d');
 if(!paint)return source;
 paint.imageSmoothingEnabled=false;
 const [reach,lift,weight]=castMotion[p.f.slug]??[6,4,3];
 const strength=step/5, scale=baseline/178;
 const offsetY=Math.round(scale*(style==='rise'?-lift:style==='ground'?weight:0)*Math.abs(strength));
 const bands=8,pivot=Math.round(baseline*.62);
 const skew=strength*reach*scale*(style==='reach'?1:.58);
 // Mantener unidos los contornos con tiras solapadas; la parte baja queda anclada al suelo.
 for(let i=0;i<bands;i++){
  const y=Math.floor(i*height/bands), end=Math.floor((i+1)*height/bands);
  const heightBand=end-y+Number(i<bands-1);
  const at=clamp((baseline-y)/Math.max(1,baseline-pivot),0,1);
  const next=clamp((baseline-end)/Math.max(1,baseline-pivot),0,1);
  const top=Math.round(y+at*offsetY), bottom=Math.round(end+next*offsetY);
  paint.save();paint.translate(Math.round(at*skew),top);
  paint.transform(1,0,(next-at)*skew/Math.max(1,bottom-top),1,0,0);
  paint.drawImage(source,0,y,width,heightBand,0,0,width,Math.max(1,bottom-top+Number(i<bands-1)));
  paint.restore();
 }
 frames.set(key,frame);castFrameOrder.set(frame,frames);
 if(castFrameOrder.size>castFrameLimit){
  const [old,owner]=castFrameOrder.entries().next().value;
  for(const [oldKey,value] of owner)if(value===old){owner.delete(oldKey);break}
  castFrameOrder.delete(old);
 }
 return frame;
}
// The echoes sample the extended forearms from the Stand's own attack sprites.
const promptingArms=[
 ['light-1',.50,.15,.50,.19],
 ['light-2',.46,.12,.54,.19],
 ['light-4',.43,.12,.57,.24]
];
function drawPromptingPunches(p,a,time){
 const elapsed=time-a.data.start;
 if(elapsed< -4||elapsed>=a.data.end-a.data.start-4)return;
 const first=Math.max(0,Math.floor((elapsed-10)/3));
 const last=Math.min(Math.floor((elapsed+4)/3),a.barrage?17:3);
 const sprites=standSprites[p.id];
 for(let i=first;i<=last;i++){
  const age=elapsed-i*3;
  const wind=clamp((age+4)/6,0,1), fade=1-clamp(Math.max(0,age-1)/10,0,1);
  if(fade<=0)continue;
  const [name,u,v,uw,vh]=promptingArms[i%promptingArms.length];
  const art=sprites?.[name];
  if(!art?.complete||!art.naturalWidth)continue;
  const x=18+easeOut(wind)*(43+i%3*12),y=-114+((i*3)%7-3)*9;
  const w=Math.round(art.naturalWidth*uw), h=Math.round(art.naturalHeight*vh);
  ctx.save();ctx.translate(x,y);ctx.rotate(((i*3)%5-2)*.079);
  ctx.globalAlpha=fade*(.36+wind*.62);
  ctx.imageSmoothingEnabled=false;
  ctx.drawImage(art,Math.round(art.naturalWidth*u),Math.round(art.naturalHeight*v),w,h,0,-h,w*1.72,h*1.72);
  ctx.restore();
 }
}
function drawSkillAction(p,blend){
 const a=p.attack,id=a?.data.technique;
 if(!id||a.data.arsenalWeapon!==undefined||['relay','stomp','missiles','exam','punch255','cut','publish','duoCross','duoLeash','duoTurron','duoFinal','duoCloud','meteorSolder'].includes(id))return;
 const time=a.t+blend-1;
 if(id==='prompting'){drawPromptingPunches(p,a,time);return}
 const phase=techniquePhase(a,time);
 const floorAction=['stomp','exam','database'].includes(id);
 const above=['missiles','query','review','flash','cidan'].includes(id);
 const x=floorAction?42:above?18:49+(phase===3?19:0);
 const y=floorAction?-26:above?-146:-112;
 const stretch=castSubframe(p,blend,false)/5;
 skillSprite(p,id,phase,x+Math.round(stretch*7),y-Math.round(Math.abs(stretch)*6),
  (phase===3?84:60)+Math.round(Math.abs(stretch)*12));
}
// The three covers share the same pixel-art book silhouette and page palette.
const rainBookPixels=[
 '...######...', '..#CCCCCC#..', '.#CHHHHCC#..', '.#CHCCCCCC#.',
 '.#CHHHHCCC#.', '#CCHCCCCCC#.', '#CCCCCCCCC#.', '#CCCCCCCCCP#',
 '#CCCCCCC#PP#', '#CCCCCC#PPP#', '#######PPP#.', '.#########..'
];
const rainBookCovers=[['#b74358','#f3ac7d'],['#355fb0','#8be4ff'],['#387d54','#c5f49e']];
const rainBookSprites=[];
function drawBookSprite(variant,x,y,angle,open=false){
 const url=(open&&generatedCombatArt['object-book-open-'+variant])||generatedCombatArt['object-book-'+variant];
 if(url){
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);
  const drawn=drawCombatSprite(url,0,0,33);
  ctx.restore();
  if(drawn)return;
 }
 let sprite=rainBookSprites[variant];
 if(!sprite){
  sprite=document.createElement('canvas');
  sprite.width=sprite.height=12;
  const paint=sprite.getContext('2d');
  const [C,H]=rainBookCovers[variant], palette={'#':'#22182d',C,H,P:'#f9e3b4'};
  for(const [y,row] of rainBookPixels.entries()){
   for(const [x,pixel] of [...row].entries()){
    if(pixel==='.')continue;
    paint.fillStyle=palette[pixel];paint.fillRect(x,y,1,1);
   }
  }
  rainBookSprites[variant]=sprite;
 }
 ctx.save();
 ctx.translate(Math.round(x),Math.round(y));
 ctx.rotate(angle);
 ctx.imageSmoothingEnabled=false;
 ctx.drawImage(sprite,-14,-14,28,28);
 ctx.restore();
}
function drawRainBook(z,time){
 if(time>z.hitAt+7)return;
 const sampled=Math.min(time,z.hitAt);
 drawBookSprite(z.variant,z.x,bookHeight(z,sampled),(sampled-z.fallAt)*.12*z.spin,z.open);
}
function drawRelay(z,age){
 const y=z.y+Math.round(Math.sin(age*.12)*3);
 ctx.save();ctx.translate(z.x,y);
 const pulse=3*Math.sin(age*.2);
 glow(0,0,45,'#38dfff52');
 ring(0,0,21+pulse,72,'#66d9ff70',2);
 line([[-11,-61],[-11,-17],[-17,-10],[-17,10],[-11,16],[-11,61]],'#51d6ff',3);
 line([[11,-61],[11,-17],[17,-10],[17,10],[11,16],[11,61]],'#51d6ff',3);
 if(!drawGeneratedObject('relay',0,0,52)){
  poly([[-17,-11],[13,-11],[18,-5],[18,10],[-13,10],[-18,4]],'#12365e','#a6f1ff',2);
  ctx.fillStyle='#a8ffe1';
  for(const x of [-10,-3,4,11])ctx.fillRect(x,-3,3,5);
 }
 ctx.restore();
}
const skillFieldArt={
 backup:'status-backup',
 punch255:'skill-punch255',register:'skill-register'
};
function drawGeneratedObject(kind,x,y,size){
 const art=generatedCombatArt[skillFieldArt[kind]??'object-'+kind];
 return !!art&&drawCombatSprite(art,x,y,size);
}
const compilerLines=['int area = 211;','impacto.compilar();','for (Bloque b : suelo)','b.ejecutar();','return impacto;','suelo.reconstruir();','java.compilado();'];
function drawCompilerImpact(z,age){
 const t=clamp(age/25,0,1);
 ctx.save();
 ctx.globalAlpha=Math.min(1,(1-t)*2.8);
 ring(z.x,floor-3,z.radius*easeOut(clamp(t*3,0,1)),19,'#ff825b',3);
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='800 13px monospace';
 for(const [i,code] of compilerLines.entries()){
  const time=clamp(t-i*.019,0,1),x=clamp(z.x+(i-3)*58,62,W-62);
  const y=floor-12-easeOut(time)*88+(i%2)*18;
  ctx.lineWidth=3;ctx.strokeStyle='#24152b';ctx.strokeText(code,x,y);
  ctx.fillStyle=i%2?'#ffc78d':'#fff0c1';ctx.fillText(code,x,y);
 }
 ctx.restore();
}
function drawSkillFields(blend){
 for(const z of match.zones??[]){
  const p=match.p[z.owner],age=match.age-z.at+blend;
  if(z.visualOnly||z.kind==='prompting')continue;
  if(z.kind==='duoCloud'){
   const radius=duoCloudRadius(age);
   const fade=clamp((duoCloudDuration-age)/25,0,1);
   ctx.save();ctx.globalAlpha=fade*.6;
   ellipse(z.x,floor-27,radius,30,'#406f27');
   const puffs=lightGraphics()?6:10;
   for(let i=0;i<puffs;i++){
    const offset=i/(puffs-1)*2-1;
    const swelling=1-Math.abs(offset)*.62;
    const x=z.x+offset*radius*.77;
    const y=floor-31-swelling*29+Math.sin(age*.1+i*1.6)*9;
    ellipse(x,y,Math.max(8,radius*.32*swelling),22+swelling*33,i%2?'#7dbb37':'#a0cf52');
   }
   ring(z.x,floor-3,radius,12,'#dcff9a',2);
   ctx.restore();
   continue;
  }
  if(z.kind==='duoLeash'){
   const target=match.p[1-z.owner];
   drawDuoLeash(p,displayX(target,blend),floor+target.y-112,blend,0);
   continue;
  }
  if(z.kind==='stomp'){drawCompilerImpact(z,age);continue}
  if(z.kind==='fan'){
   const y=floor-15;
   if(!drawGeneratedObject('fan',z.x,y,36))skillSprite(p,'fan',2,z.x,y,35);
   for(let i=0;i<3;i++){
    const offset=(age*2+i*19)%54, ty=floor-17-offset;
    line([[z.x-13+i*11,ty],[z.x-8+i*11,ty-7]],'#a6d9fc80',1.5);
   }
   continue;
  }
  if(z.kind==='exam'){
   const width=examRadius*2, x=z.x-width/2, y=floor-11;
   ctx.fillStyle='#422968';ctx.fillRect(x,y,width,11);
   const art=generatedCombatArt['object-exam'];
   if(art)drawCombatSprite(art,z.x,y+5,width,15);
   ctx.strokeStyle='#c985ff';ctx.lineWidth=1.5;ctx.strokeRect(x,y,width,10);
   continue;
  }
  if(z.kind==='relay'){
   drawRelay(z,age);continue;
  }
  if(z.kind==='books'){
   if(match.age>=z.fallAt)drawRainBook(z,match.age+blend);
   continue;
  }
  const scheduled=z.hitAt>z.at;
  if(z.kind==='publish'){
   const age=match.age-z.hitAt+blend;
   if(age<0)ring(z.x,floor-3,z.radius,10,'#ffc347',2);
   else{
    const height=40+Math.sin(clamp(age/16,0,1)*Math.PI)*125;
    ctx.save();ctx.globalAlpha=clamp((16-age)/7,0,1);
    glow(z.x,floor-height*.45,51,'#ffc34790');
    poly([[z.x-32,floor],[z.x-17,floor-height],[z.x+17,floor-height],[z.x+32,floor]],'#59baff','#fff4ce',2);
    line([[z.x,floor-2],[z.x,floor-height+4]],'#fff4ce',3);
    ctx.restore();
   }
   continue;
  }
  const phase=scheduled?(match.age<z.hitAt?1:3+Math.min(2,Math.floor((match.age-z.hitAt)/5))):1+Math.floor(age/5)%5;
  let y=floor-24;
  if(z.kind==='database')y-=Math.max(0,z.hitAt-match.age)*11;
  if(z.kind==='dhcp'&&phase>=3)line([[z.x,floor],[z.x-19,floor-90],[z.x+16,floor-142],[z.x-5,floor-224]],'#d9b8ff',6);
  if(z.repeat)y=floor+match.p[z.target].y-112;
  if(scheduled&&phase===1)ring(z.x,floor-3,z.radius??45,12,p.f.color,2);
  if(!drawGeneratedObject(z.kind,z.x,y,z.kind==='dhcp'?56:62))
   skillSprite(p,z.kind,phase,z.x,y,z.repeat?62:70);
 }
 for(const p of match.p){
  const book=kit(p),x=displayX(p,blend),y=floor+p.y;
  if(p.backup&&!drawGeneratedObject('backup',p.backup.x,floor-18,44))skillSprite(p,'backup',2,p.backup.x,floor-18,44);
  if(activeStatus(p,'cabled')&&match.p[p.cableOwner]){
   const q=match.p[p.cableOwner];
   line([[x,y-100],[(x+q.x)/2,floor-55],[displayX(q,blend),floor+q.y-114]],'#60d6ff',3);
  }
  if(p.weakness?.until>match.age){
   const label={light:'LIGERO',heavy:'FUERTE',launcher:'LANZADOR'}[p.weakness.type];
   ctx.save();ctx.textAlign='center';ctx.textBaseline='bottom';ctx.font='800 16px system-ui';
   const labelX=clamp(x,60,W-60), labelY=Math.max(24,y-222);
   ctx.strokeStyle='#171426';ctx.lineWidth=4;ctx.strokeText(label,labelX,labelY);
   ctx.fillStyle='#ffe1dc';ctx.fillText(label,labelX,labelY);ctx.restore();
  }
  if(book[6][1]==='aura')ring(x,y-2,99,15,'#fe926972',2);
 }
}
