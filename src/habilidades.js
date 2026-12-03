const skillBooks={
 'java-smasher':[
 ['Pisotón compilador','stomp','▣',7],['Sandevistan Apache','sande','◴',16],['Misiles NetBean','missiles','⇶',10],['Depuración en caliente','debug','⌘',12],
 ['Hora de lectura','books','▤'],['¡A dirección!','office','➤',15],['Pudor mortal','aura','◉']],
 'juanan-samurai-fofa':[
 ['Consulta FOFA','query','⌕',13],['Copia de seguridad','backup','↶',14],['Corte FOFA','cut','╱',9],['CIDAN','cidan','⬟',10],
 ['Redención Shodan','shodan','♨'],['Corte fuera del registro','register','✕',15],['SAI','sai','▮']],
 'alquimista-dns':[
 ['Rayo de DNS','ray','ϟ',1],['Charla política','speech','▱',14],['Error de configuración','error','!',15],['Evaluación práctica','exam','⊞',12],
 ['Rayos DHCP','dhcp','☇'],['Zona de propagación','nodes','⊙',15],['Relación servidor-cliente','client','⇄']],
 'cisco-man':[
 ['Lista del Erasmus','erasmus','▰',9],['255 golpes mortales','punch255','✊',13],['Man in the Middle','relay','⇆',15],['Packet Tracer','cable','⌁',13],
 ['Rueda de los ODS','ods','◉'],['Martillo de Thor','thor','⚒',18],['Protocolo TCP/IP','tcp','▦']],
 'condesa-wordpress':[
 ['Iniciar XAMPP','xampp','⏵',13],['Crear base de datos','database','⛁',9],['Disipador polvoriento','fan','✣',10],['Modo mantenimiento','maintenance','⚙',12],
 ['Dominio WordPress','domain','♛'],['Publicar cambios','publish','▥',15],['No trabajo','idlework','◷']],
 'joestar-calvenstein':[
 ['Dildo rosa','pink','❣',6],['Prompting','prompting','✷',10],['Revisión del uso de IA','review','◎',14],['Calva brillante','flash','☀',14],
 ['Siguiente token','prediction','◇'],['Aluvión de tokens','tokens','✺',12],['Cáncer de pulmón','lungs','♡']],
};
const techniqueMoves={
 stomp:{damage:16},ray:{speed:12,radius:14,flight:12,damage:5},
 missiles:{damage:5},cut:{range:172,damage:22,drive:10},erasmus:{speed:12,radius:19,flight:34,damage:8},
 punch255:{range:119,damage:7},cable:{speed:5,radius:18,flight:80,damage:4},
 pink:{speed:8,radius:17,flight:65,damage:9},prompting:{range:140,damage:4},
 flash:{range:105,damage:0},
};
const skillTiming={
 stomp:[16,37],sande:[9,25],missiles:[15,38],debug:[7,24],
 query:[12,29],backup:[8,23],cut:[13,38],cidan:[10,25],
 ray:[5,16],speech:[12,31],error:[14,30],exam:[11,28],
 erasmus:[10,26],punch255:[11,30],relay:[13,29],cable:[12,28],
 xampp:[8,23],database:[16,34],fan:[11,28],maintenance:[12,30],
 pink:[9,24],prompting:[9,29],review:[13,30],flash:[15,36],
};
const skillKeys=[6,9,10,11];
function kit(p){return skillBooks[p.f.slug]}
function skillTime(p,i){return i===0?p.nextSpecialAt??0:p.skillAt?.[i]??0}
function activeStatus(p,key){return (p.status?.[key]??0)>match.age}
function setStatus(p,key,frames){(p.status??={})[key]=match.age+frames}
function restrictions(p){
 const exam=match.zones?.find(z=>z.kind==='exam'&&z.until>match.age&&p.y===0&&Math.abs(z.x-p.x)<58);
 return exam?.action;
}
function skillAvailable(p,i){
 return !!kit(p)&&skillTime(p,i)<=match.age&&!(p.disabledSkill?.slot===i&&p.disabledSkill.until>match.age)&&restrictions(p)!==i;
}
function playTechnique(p,i){
 const [name,id,,seconds]=kit(p)[i];
 if(id==='backup'&&p.backup){returnBackup(p);return}
 const ready=match.age+(i===0?specialRecharge(p):seconds*60);
 if(i===0)p.nextSpecialAt=ready;else (p.skillAt??=[])[i]=ready;
 const move=techniqueMoves[id]??{};
 const [start,end]=skillTiming[id];
 const data={start,end,height:110,...move,name,technique:id};
 if(id==='cut'&&shodanRevealed(p))Object.assign(data,{range:212,dashFrames:15,dashSpeed:13,start:12,end:39,unblockable:true});
 p.attack={type:'technique',data,t:0,done:false,step:null,queued:[],started:match.age,
  armored:id==='cut',protectedCounter:id==='cut'&&shodanRevealed(p)};
 p.walk=0;p.moveVelocity=0;
 if(data.damage)passiveAttack(p,data);
 else if(id==='database'){const boost={...data,damage:15};passiveAttack(p,boost);data.zoneDamage=boost.damage}
 observeAction(p,'special');
}
function roundHealth(p){return p.healthCap??maxHealth}
function applyHealth(p,amount){
 if(p.health<=0||activeStatus(p,'sai'))return;
 if(p.f.slug==='juanan-samurai-fofa'&&!p.saiUsed&&p.health<=amount){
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
function techniqueStart(p,q,id){
 switch(id){
  case 'stomp':
   for(const dx of [-66,0,66])skillZone(p,'stomp',p.x+dx,0,dx?{}:{damage:p.attack.data.damage,radius:137});
   break;
  case 'sande':setStatus(p,'sande',180);setStatus(q,'slowed',180);break;
  case 'missiles':
   for(let i=0;i<4;i++)skillShot(p,id,5,11+i*.5,42,10,(i-1.5)*22);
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
   skillZone(p,id,clamp(p.x+p.face*140,65,W-65),0,{until:match.age+360,action:actions[Math.floor(Math.random()*actions.length)]});break;
  }
  case 'relay':
   skillZone(p,id,clamp(p.x+p.face*120,36,W-36),0,{until:match.age+300,y:floor+p.y-114});
   return;
  case 'xampp':setStatus(p,id,360);break;
  case 'database':skillZone(p,id,q.x,25,{damage:p.attack.data.zoneDamage,radius:70});break;
  case 'fan':skillZone(p,id,p.x+p.face*80,0,{until:match.age+180});break;
  case 'maintenance':skillZone(p,id,p.x+p.face*98,0,{until:match.age+240});break;
  case 'review':setStatus(p,id,420);break;
  case 'nodes':
  case 'publish':
   for(let i=0;i<3;i++)skillZone(p,id,clamp(p.x+p.face*(78+92*i),60,W-60),15+i*13,{damage:17,radius:62});
   break;
  case 'thor':setStatus(p,id,900);p.thorStacks=0;break;
 }
 // These effects stay attached to the activated fighter until the recovery ends.
 skillZone(p,id,p.x,0,{visualOnly:true,until:match.age+20});
}
function techniqueHit(p,q,hit){
 switch(hit.technique){
  case 'erasmus':
   q.x=clamp(p.x+p.face*76,52,W-52);q.y=0;q.airLift=false;q.v=q.vy=0;q.stun=Math.max(q.stun,28);break;
  case 'punch255':
  case 'prompting':
   if(p.attack){p.attack.data.end=Math.max(p.attack.data.end,p.attack.t+49);p.attack.barrage=true}
   skillZone(p,hit.technique,q.x,6,{until:match.age+49,target:match.p.indexOf(q),repeat:true});break;
  case 'cable':setStatus(q,'cabled',360);q.cableOwner=match.p.indexOf(p);break;
  case 'flash':setStatus(q,'paralyzed',60);break;
  case 'register':
   for(const delay of [21,42])skillZone(p,'register',q.x,delay,{damage:9,radius:65});
   break;
 }
}
const bookRainFrames=44;
function scatterBooks(p){
 const lanes=6, width=(W-48)/lanes;
 for(let lane=0;lane<lanes;lane++){
  const x=24+width*(lane+.15+Math.random()*.7);
  const wait=Math.floor(Math.random()*42);
  skillZone(p,'books',x,wait+bookRainFrames,{
   fallAt:match.age+wait, damage:3,radius:20,variant:lane%3,spin:lane%2?1:-1
  });
 }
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
   if(p.auraTicks&&p.auraTicks%60===0&&!invulnerable(q))applyHealth(q,maxHealth*.01);
  }
  if(id==='idlework')p.idleStacks=Math.min(5,Math.floor((now-(p.lastOffense??p.roundStart??now))/60));
  if(id==='lungs'){
   if(p.lastOffense==null||now-p.lastOffense>=150){p.lungTicks=0;p.lungStacks=0}
   else{p.lungTicks=(p.lungTicks??0)+1;p.lungStacks=Math.min(5,Math.floor(p.lungTicks/60))}
  }
  const inBlue=activeUltimate(q)?.kind==='wp'&&Math.abs(p.x-wpZones(q.ultimate)[1])<85&&p.y>-38;
  const slower=activeStatus(p,'cabled')||inBlue;
  if(slower&&now%4===0||activeStatus(p,'available')&&now%4===0){
   const delta=Number(slower)-Number(activeStatus(p,'available'));
   for(const key of ['nextSpecialAt','nextDashAt','nextSuperAt'])if(p[key]>now)p[key]+=delta;
   p.skillAt?.forEach((deadline,index)=>{if(deadline>now)p.skillAt[index]+=delta});
  }
  const u=activeUltimate(p);
  if(u&&p.health>0){
   const t=now-u.at, cadence=u.kind==='java'?90:u.kind==='dns'?120:0;
   if(cadence&&t>=0&&t%cadence===0){
    if(u.kind==='java')scatterBooks(p);
    else skillZone(p,'dhcp',clamp(q.x,55,W-55),25,{damage:3,radius:60});
   }
  }
 }
 for(const z of match.zones){
  if(z.until<=match.age||z.visualOnly)continue;
  const p=match.p[z.owner],q=match.p[1-z.owner];
  if(z.kind==='books'){
   if(z.spent||match.age<z.fallAt||match.age>z.hitAt)continue;
   const difference=Math.abs(bookHeight(z,match.age)-(floor+q.y-75));
   if(Math.abs(q.x-z.x)<z.radius+21&&difference<73&&!invulnerable(q)){
    z.spent=true;z.until=match.age;
    const before=q.health;
    damage(p,q,z.damage,Math.sign(q.x-z.x)||p.face,false,false,z.kind,true,z.hitAt);
    if(q.health<before&&!q.guard)p.booksHit=(p.booksHit??0)+1;
   }
   continue;
  }
  if(z.kind==='maintenance'&&q.y===0&&Math.abs(q.x-z.x)<45){setStatus(q,'hindered',120);z.until=match.age}
  if(z.repeat&&match.age>=z.hitAt&&(match.age-z.hitAt)%7===0&&Math.abs(q.x-p.x)<166&&!invulnerable(q)){
   damage(p,q,3,p.face,false,z.kind==='punch255',z.kind,false,z.at);
   if(z.kind==='punch255')q.v=0;
   continue;
  }
  if(z.damage&&z.hitAt===match.age&&Math.abs(q.x-z.x)<z.radius&&q.y>-80&&!invulnerable(q)){
   damage(p,q,z.damage,Math.sign(q.x-z.x)||p.face,false,false,z.kind,z.kind==='dhcp');
  }
 }
 match.zones=match.zones.filter(z=>z.until>match.age);
}
const techniquePoses={
 stomp:[57,55,14,74,56],sande:[54,55,68,71,11],missiles:[57,55,13,72,56],debug:[59,24,54,58,11],
 query:[60,61,62,55,11],backup:[57,11,15,73,56],cut:[57,55,7,75,56],cidan:[59,61,68,70,11],
 ray:[57,55,7,58,56],speech:[59,55,68,72,11],error:[57,61,7,70,56],exam:[57,55,74,58,11],
 erasmus:[57,55,8,75,56],punch255:[57,55,1,16,56],relay:[59,55,15,73,11],cable:[57,55,7,58,11],
 xampp:[59,55,68,72,11],database:[57,68,14,74,56],fan:[57,55,16,75,56],maintenance:[59,54,24,58,11],
 pink:[57,55,8,75,56],prompting:[57,55,1,16,56],review:[59,55,68,72,11],flash:[57,55,68,70,11]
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
const skillBodyCache=new WeakMap();
function skillBody(p,blend){
 const a=p.attack, time=a?a.t+blend-1:0;
 const casting=!a&&!p.flash&&!p.walk&&!p.dodge&&!p.guard&&p.skillCastUntil>match.age;
 const usingImpact=a&&time>=a.data.start-4&&time<a.data.start+10;
 const skill=usingImpact&&a.type==='technique'?kit(p).findIndex(it=>it[1]===a.data.technique):
  usingImpact&&a.type==='super'?5:casting?4:-1;
 if(skill<0||a?.data.technique==='relay'||shodanTransforming(p))return null;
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
  }
  poses[skill]=frame;
 }
 return poses[skill];
}
function skillSprite(p,id,phase,x,y,size){
 const row=kit(p)?.findIndex(it=>it[1]===id)??-1;
 if(row<0)return;
 const atlas=characterImage(p.f.skillAtlas);
 if(!atlas?.complete||!atlas.naturalWidth)return;
 ctx.drawImage(atlas,phase*32,row*32,32,32,Math.round(x-size/2),Math.round(y-size/2),size,size);
}
// Relación de avance, elevación y hundimiento de cada silueta.
const castMotion={
 'alquimista-dns':[7,4,3],'cisco-man':[9,3,3],'condesa-wordpress':[5,6,2],
 'java-smasher':[11,3,5],'juanan-samurai-fofa':[8,4,2],'joestar-calvenstein':[7,5,3]
};
const risingCasts=new Set(['sande','query','cidan','speech','error','xampp','review','flash','thor','shodan','prediction','ods']);
const groundedCasts=new Set(['stomp','exam','maintenance','database','office','publish','nodes','dhcp']);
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
  const progress=clamp(1-(p.skillCastUntil-match.age-blend+1)/18,0,1);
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
function drawSkillAction(p,blend){
 const a=p.attack,id=a?.data.technique;
 if(!id||id==='relay')return;
 const time=a.t+blend-1,phase=techniquePhase(a,time);
 if(id==='cut'&&time>=a.data.start&&time<a.data.start+14){
  const progress=(time-a.data.start)/14, sweep=-.86+easeOut(progress)*1.78;
  ctx.save();ctx.globalAlpha=(1-progress)*.75;
  cutRibbon(53,-103,102,51,-.15,sweep-.91,sweep,fighterColor(p),11);
  ctx.restore();
 }
 const floorAction=['stomp','exam','maintenance','database'].includes(id);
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
function drawRainBook(z,time){
 let sprite=rainBookSprites[z.variant];
 if(!sprite){
  sprite=document.createElement('canvas');
  sprite.width=sprite.height=12;
  const paint=sprite.getContext('2d');
  const [C,H]=rainBookCovers[z.variant], palette={'#':'#22182d',C,H,P:'#f9e3b4'};
  for(const [y,row] of rainBookPixels.entries()){
   for(const [x,pixel] of [...row].entries()){
    if(pixel==='.')continue;
    paint.fillStyle=palette[pixel];paint.fillRect(x,y,1,1);
   }
  }
  rainBookSprites[z.variant]=sprite;
 }
 if(time>z.hitAt+7)return;
 const timeInAir=Math.min(time,z.hitAt)-z.fallAt;
 ctx.save();
 ctx.translate(Math.round(z.x),Math.round(bookHeight(z,Math.min(time,z.hitAt))));
 ctx.rotate(timeInAir*.12*z.spin);
 ctx.imageSmoothingEnabled=false;
 ctx.drawImage(sprite,-14,-14,28,28);
 ctx.restore();
}
function drawRelay(z,age){
 const y=z.y+Math.round(Math.sin(age*.12)*3);
 ctx.save();ctx.translate(z.x,y);
 const pulse=3*Math.sin(age*.2);
 glow(0,0,45,'#38dfff52');
 ring(0,0,21+pulse,72,'#66d9ff70',2);
 line([[-11,-61],[-11,-17],[-17,-10],[-17,10],[-11,16],[-11,61]],'#51d6ff',3);
 line([[11,-61],[11,-17],[17,-10],[17,10],[11,16],[11,61]],'#51d6ff',3);
 poly([[-17,-11],[13,-11],[18,-5],[18,10],[-13,10],[-18,4]],'#12365e','#a6f1ff',2);
 ctx.fillStyle='#a8ffe1';
 for(const x of [-10,-3,4,11])ctx.fillRect(x,-3,3,5);
 ctx.restore();
}
function drawSkillFields(blend){
 for(const z of match.zones??[]){
  const p=match.p[z.owner],age=match.age-z.at+blend;
  if(z.visualOnly){
   skillSprite(p,z.kind,Math.min(5,1+Math.floor(age/5)),displayX(p,blend),floor+p.y-185,53);continue;
  }
  if(z.kind==='relay'){
   drawRelay(z,age);continue;
  }
  if(z.kind==='books'){
   if(match.age>=z.fallAt)drawRainBook(z,match.age+blend);
   continue;
  }
  const scheduled=z.hitAt>z.at;
  const phase=scheduled?(match.age<z.hitAt?1:3+Math.min(2,Math.floor((match.age-z.hitAt)/5))):1+Math.floor(age/5)%5;
  let y=floor-24;
  if(z.kind==='database')y-=Math.max(0,z.hitAt-match.age)*11;
  if(z.kind==='dhcp'&&phase>=3)line([[z.x,floor],[z.x-19,floor-90],[z.x+16,floor-142],[z.x-5,floor-224]],'#d9b8ff',6);
  if(z.repeat)y=floor+match.p[z.target].y-112;
  if(scheduled&&phase===1)ring(z.x,floor-3,z.radius??45,12,p.f.color,2);
  skillSprite(p,z.kind,phase,z.x,y,z.repeat?62:70);
 }
 for(const p of match.p){
  const book=kit(p),x=displayX(p,blend),y=floor+p.y;
  if(p.backup)skillSprite(p,'backup',2,p.backup.x,floor-18,44);
  if(activeStatus(p,'cabled')&&match.p[p.cableOwner]){
   const q=match.p[p.cableOwner];
   line([[x,y-100],[(x+q.x)/2,floor-55],[displayX(q,blend),floor+q.y-114]],'#60d6ff',3);
  }
  if(p.weakness?.until>match.age){
   ctx.save();ctx.textAlign='center';ctx.font='bold 15px system-ui';ctx.fillStyle='#ffe2df';
   ctx.fillText({light:'LIGERO',heavy:'FUERTE',launcher:'LANZADOR'}[p.weakness.type],x,y-218);ctx.restore();
  }
  const active=book[6][1]==='aura'||activeStatus(p,'sai')||p.idleStacks||p.lungStacks||p.tcp||p.healthCap;
  if(active){
   if(book[6][1]==='aura')ring(x,y-2,99,15,'#fe926972',2);
   skillSprite(p,book[6][1],1+Math.floor(match.age/9)%5,x+31,y-178,38);
  }
  if(p.cidan&&['confidential','integrity','available','auth','nonrepudiation'].some(key=>activeStatus(p,key))){
   ctx.save();ctx.textAlign='center';ctx.font='bold 14px system-ui';ctx.fillStyle='#ffbbb5';
   ctx.fillText('CIDAN'[(p.cidan-1)%5],x-30,y-160);ctx.restore();
  }
  if(activeStatus(p,'thor'))skillSprite(p,'thor',3,x+p.face*23,y-108,65);
  const visible=['sande','slowed','speech','review','debugReady','confidential','integrity','available','auth',
   'nonrepudiation','xampp','paralyzed','hindered','sai'].filter(status=>activeStatus(p,status));
  visible.forEach((status,i)=>drawCombatSprite(statusSpriteUrls[status],
   x+(i-(visible.length-1)/2)*28,y-166-Math.sin(match.age*.09+i)*3,27));
 }
}
