const ultimates={
 'alquimista-dns':{kind:'dns',name:'Zona de Propagación',description:'Tres nodos se encienden en secuencia y descargan al rival cercano.'},
 'cisco-man':{kind:'ods',name:'Rueda de los ODS',description:'Gira cada cinco segundos y conserva los efectos de los ODS desbloqueados.'},
 'condesa-wordpress':{kind:'wp',name:'Reino de Bloques',description:'La zona dorada sana a la Condesa. La zona azul drena energía al rival.'},
 'java-smasher':{kind:'java',name:'Compilación en caliente',description:'Conecta Golpe y Fuerte y haz un dash, en cualquier orden, para compilar el próximo Fuerte.'},
 'juanan-samurai-fofa':{kind:'iai',name:'Redención Shodan',description:'Juanan se quita la capa con invulnerabilidad y mantiene su forma carmesí hasta el final de la partida.'},
 'joestar-calvenstein':{kind:'stand',name:'Siguiente token',description:'El Stand analiza las últimas acciones del rival. Si este repite la acción prevista, genera un contraataque esmeralda.'},
};
const superMoves={
 dns:{name:'Colapso de dominios',start:27,end:62,damage:47,height:114,speed:13,radius:42,flight:59},
 ods:{name:'Descarga 255',start:19,end:55,damage:50,height:114,speed:24,radius:23,flight:28},
 wp:{name:'Edicto de la corona',start:29,end:70,damage:57,height:16,range:298,grounded:true},
 java:{name:'Ruptura de núcleo',start:22,end:65,damage:64,height:109,range:148,drive:10},
 iai:{name:'Corte fuera del tiempo',start:24,end:64,damage:58,height:105,range:245},
 stand:{name:'Aluvión de tokens',start:20,end:66,damage:52,height:116,range:215},
};
const tokenWaves=[
 {from:5,to:37,step:8,lane:-35},
 {from:16,to:51,step:7,lane:15},
 {from:28,to:73,step:9,lane:-7},
 {from:42,to:82,step:8,lane:35},
 {from:62,to:104,step:7,lane:-22},
];
const tokenPunches=tokenWaves.flatMap(({from,to,step,lane},wave)=>
 Array.from({length:Math.floor((to-from)/step)+1},(_,i)=>({at:from+i*step,lane,wave,i})));
const tokenBarrageFrames=Math.max(...tokenPunches.map(punch=>punch.at))+9;
function beginTokenBarrage(owner,amount,dir){
 const source=match.p[owner],target=match.p[1-owner];
 match.tokenBarrage={owner,dir,at:match.age,damagePerPunch:amount*source.f.power/tokenPunches.length};
 match.priority={index:owner,until:match.age+tokenBarrageFrames};
 target.attack=null;target.guard=false;target.flash=0;
 for(const p of [source,target]){
  p.dodge=null;p.v=0;p.vy=0;p.walk=0;p.moveVelocity=0;
  p.airLift=false;p.airChain=null;p.stun=0;p.guardLockUntil=0;p.guardRecoveryUntil=0;
  p.guardTap=undefined;p.comboStunUntil=0;p.comboGuardTap=undefined;
  p.blockCounterUntil=0;p.perfectUntil=0;p.defenseDashUntil=0;
 }
 clearActionInputs();
}
function updateTokenBarrage(){
 const fx=match.tokenBarrage, t=match.age-fx.at;
 const source=match.p[fx.owner],target=match.p[1-fx.owner];
 clearActionInputs();
 if(t>=tokenBarrageFrames){
  match.tokenBarrage=null;match.priority=null;source.attack=null;target.flash=0;
  return true;
 }
 source.attack.t=source.attack.data.start-4+Math.floor(t/2)%21;
 if(target.flash)target.flash--;
 for(const punch of tokenPunches){
  if(t!==punch.at)continue;
  const amount=ultimateDamageModifier(source,target,fx.damagePerPunch,false);
  target.health=target.health<=amount+.00001?0:target.health-amount;
  target.flash=3;match.shake=5;
  burst(target.x-fx.dir*18,floor+target.y-115+punch.lane,punch.wave%2?'#ccffec':'#68ffbd',6);
  soundEffect('token',target.x);
 }
 return false;
}
const superPoses=['super-windup','super-approach','super-impact','super-followthrough','super-recoil'];
const superSlots=[68,71,69,72,70];
function superPhase(attack,time=attack.t){
 const delta=time-attack.data.start;
 if(delta< -5)return 0;
 if(delta<0)return 1;
 if(delta<9)return 2;
 return delta<17?3:4;
}
const odsFrames=300;
const odsIcons=__ODS_ICONS__.map(src=>{
 const icon=new Image();
 icon.src=src;
 return icon;
});
const ods=[
 ['Fin de la pobreza','Cisco adelanta la recarga del superataque','#e5243b'],
 ['Hambre cero','Cisco recupera vida','#dda63a'],
 ['Salud y bienestar','El escudo reduce el daño recibido','#4c9f38'],
 ['Educación de calidad','Los golpes ligeros arrancan antes','#c5192d'],
 ['Igualdad de género','Otorga al rival hasta 40 puntos de energía','#ff3a21'],
 ['Agua limpia y saneamiento','Reinicia la recarga del dash de Cisco','#26bde2'],
 ['Energía asequible','El especial de Cisco se recarga antes','#fcc30b'],
 ['Trabajo decente','Los golpes de Cisco adelantan su recarga especial','#a21942'],
 ['Industria e innovación','Proyectiles de Cisco más rápidos','#fd6925'],
 ['Reducción de desigualdades','Protección para quien tenga menos vida','#dd1367'],
 ['Ciudades sostenibles','Plataforma central de protección','#fd9d24'],
 ['Producción responsable','El bloqueo de Cisco evita el daño residual','#bf8b2e'],
 ['Acción por el clima','Viento que empuja a ambos hacia el centro','#3f7e44'],
 ['Vida submarina','Corriente que ralentiza el paso del rival','#0a97d9'],
 ['Vida de ecosistemas terrestres','La vegetación del centro cura a ambos','#56c02b'],
 ['Paz, justicia e instituciones','Los ataques hacen menos daño para ambos','#00689d'],
 ['Alianzas para lograr los objetivos','Adelanta la recarga de las habilidades y reinicia ambos dash','#19486a'],
];
const maxHealth=220, maxEnergy=100;
const shodanDuration=66, shodanReveal=29, shodanRed='#ff394d';
function shodanTransforming(p){return (p.shodanUntil??0)>match.age}
function shodanRevealed(p){
 return p.ultimate?.kind==='iai'&&(p.shodanUntil??0)-match.age<=shodanDuration-shodanReveal;
}
const shodanReach={light:18,heavy:24,special:40,launcher:24,air:20,rush:18,super:32};
function shodanAttackReach(p,type,step){
 if(!shodanRevealed(p))return 0;
 return (shodanReach[type]??0)+(type==='light'&&step===0?36:0);
}
function fighterColor(p){return shodanRevealed(p)?shodanRed:p.f.color}
function ultimateInfo(p){return ultimates[p.f.slug]}
function activeUltimate(p){return match.phase==='play'?p.ultimate:null}
function odsPhase(p){
 const u=activeUltimate(p);
 return u?.kind==='ods'?Math.floor((match.age-u.at)/odsFrames)%ods.length:-1;
}
function hasOds(p,phase){
 const u=activeUltimate(p);
 return u?.kind==='ods'&&!!(u.odsUnlocked&(1<<phase));
}
function anyOds(phase){return match.p.some(p=>hasOds(p,phase))}
const abilityIcons={
 'alquimista-dns':['✧','◉',150],
 'cisco-man':['ϟ','☷',210],
 'condesa-wordpress':['✚','♛',240],
 'java-smasher':['⬡','✹',270],
 'juanan-samurai-fofa':['⟋','⨯',225],
 'joestar-calvenstein':['❖','✺',225],
};
const superRecharge=720;
function specialRecharge(p){return Math.round((abilityIcons[p.f.slug]?.[2]??225)*(hasOds(p,6)?.6:1))}
function specialReady(p){return (p.nextSpecialAt??0)<=match.age}
function addPower(p,amount){if(!p.ultimate)p.power=clamp(p.power+amount,0,maxEnergy)}
function heal(p,amount){if(p.health>0)p.health=Math.min(maxHealth,p.health+amount)}
function ultimateReady(p){return !!ultimateInfo(p)&&p.power>=maxEnergy&&!p.ultimate}
function superReady(p){return !!activeUltimate(p)&&(p.nextSuperAt??Infinity)<=match.age}
function launchSuper(p){
 p.nextSuperAt=match.age+superRecharge;p.walk=0;p.moveVelocity=0;
 const data={...superMoves[ultimateInfo(p).kind]};
 const reachBonus=shodanAttackReach(p,'super');
 if(reachBonus)data.range+=reachBonus;
 p.attack={type:'super',data,t:0,done:false,step:null,queued:[],started:match.age};
 if(reachBonus)p.attack.protectedCounter=true;
 observeAction(p,'super');
 soundEffect('superCharge',p.x);
}
function activateUltimate(p){
 const info=ultimateInfo(p);
 p.power=0;p.nextSuperAt=match.age+superRecharge;
 p.ultimate={kind:info.kind,at:match.age,
  x:clamp(p.x,info.kind==='dns'?255:183,W-(info.kind==='dns'?255:183)),direction:p.face,lastSector:-1,odsUnlocked:0,build:0};
 if(info.kind==='iai'){
  p.shodanUntil=match.age+shodanDuration;
  p.guard=false;p.guardTap=undefined;p.walk=0;p.moveVelocity=0;p.v=0;p.bridge=null;
 }
 if(info.kind==='stand')Object.assign(p.ultimate,predictionState());
 burst(p.x,floor+p.y-125,p.f.color,26);
 soundEffect('ultimate',p.x);
}
function ultimateDamage(source,target,amount,dir){
 if(target.health<=0||invulnerable(target))return;
 const blocks=target.guard&&target.face===-dir;
 const result=ultimateDamageModifier(source,target,amount*(blocks?.25:1),blocks);
 target.health=Math.max(0,target.health-result);
 soundEffect(blocks?'block':'heavy',target.x);
 burst(target.x,floor+target.y-105,blocks?'#a7dfff':source.f.color,8);
 match.shake=Math.max(match.shake,3);
}
function ultimateDamageModifier(source,target,amount,blocked){
 if(blocked&&hasOds(target,11))return 0;
 if(hasOds(target,2))amount*=.65;
 if(anyOds(9)&&target.health<source.health)amount*=.72;
 if(anyOds(10)&&Math.abs(target.x-W/2)<=125&&target.y===0)amount*=.72;
 if(anyOds(15))amount*=.65;
 return amount;
}
const compileActions={light:1,heavy:2,dash:4}, compiled=7;

function compileAction(p,type){
 const u=activeUltimate(p), action=compileActions[type];
 if(u?.kind!=='java'||!action||u.build===compiled)return;
 u.build|=action;
 if(u.build===compiled){
  burst(p.x,floor+p.y-108,'#e1ff80',20);
  soundEffect('compiler',p.x);
 }
}
function compiledHeavy(p,move,type){
 const u=activeUltimate(p);
 if(type!=='heavy'||u?.kind!=='java'||u.build!==compiled)return move;
 u.build=0;
 return {...move,damage:move.damage+18,range:move.range+70,compiled:true};
}
const tokenLabels={light:'Golpe',heavy:'Fuerte',dash:'Dash',special:'Especial',launcher:'Lanzador',super:'Superataque'};
function predictionState(){
 return {history:[],prediction:null,responseAt:null,nextPrediction:0,correct:null};
}
function observeAction(actor,type){
 if(actor.y!==0||!tokenLabels[type])return;
 const [first,second]=match.p;
 const reader=actor===first?second:first, u=activeUltimate(reader);
 if(u?.kind!=='stand'||reader.health<=0)return;
 if(u.prediction){
  const correct=type===u.prediction;
  u.prediction=null;
  u.correct=correct;
  u.nextPrediction=match.age+(correct?132:48);
  if(correct){
   u.responseAt=match.age+16;
   soundEffect('predict',reader.x);
  }
 }
 u.history.unshift(type);
 if(u.history.length>4)u.history.pop();
}
function updatePrediction(p,u,owner){
 if(u.responseAt!==null&&match.age>=u.responseAt){
  u.responseAt=null;
  const dir=p.face, radius=23;
  match.shots.push({owner,x:p.x+dir*56,y:floor+p.y-114,v:dir*14,
   d:{radius,damage:18},color:'#70ffc0',kind:'token',until:match.age+32});
  burst(p.x+dir*35,floor+p.y-125,'#70ffc0',18);
  soundEffect('special',p.x);
 }
 if(u.prediction||match.age<u.nextPrediction)return;
 // The current prediction is locked before the next action is observed.
 const counts=new Map();
 for(const type of u.history)counts.set(type,(counts.get(type)??0)+1);
 let best=1;
 for(const [type,count] of counts){
  if(count>best){best=count;u.prediction=type}
 }
 u.correct=null;
}
function updateOds(p,q,u){
 const phase=odsPhase(p);
 if(phase===u.lastSector)return;
 u.lastSector=phase;
 const bit=1<<phase;
 const newlyUnlocked=!(u.odsUnlocked&bit);
 u.odsUnlocked|=bit;
 if(newlyUnlocked){
  if(phase===0)p.nextSuperAt=Math.max(match.age,p.nextSuperAt-120);
  if(phase===1)heal(p,8);
  if(phase===4)addPower(q,Math.max(0,40-q.power));
  if(phase===6)p.nextSpecialAt=Math.floor(match.age+Math.max(0,(p.nextSpecialAt??0)-match.age)*.6);
  if(phase===5)p.nextDashAt=match.age;
  if(phase===16)for(const fighter of [p,q]){
   fighter.nextDashAt=match.age;
   fighter.nextSpecialAt=Math.max(match.age,(fighter.nextSpecialAt??0)-90);
   if(fighter.ultimate)fighter.nextSuperAt=Math.max(match.age,fighter.nextSuperAt-90);
  }
 }
 burst(p.x,floor+p.y-185,ods[phase][2],13);
 soundEffect('sector',p.x);
}
function dnsNode(u,index){return clamp(u.x+(index-1)*180*u.direction,75,W-75)}
function wpZones(u){
 const direction=Math.floor((match.age-u.at)/90)%2? -u.direction:u.direction;
 return [clamp(u.x-direction*105,78,W-78),clamp(u.x+direction*105,78,W-78)];
}
function updateUltimates(){
 for(const [i,p] of match.p.entries()){
  const u=activeUltimate(p);
  if(u?.kind==='ods'&&p.health>0)updateOds(p,match.p[1-i],u);
 }
 const wind=anyOds(12), garden=anyOds(14);
 for(const [i,p] of match.p.entries()){
  const q=match.p[1-i],u=activeUltimate(p);
  if(wind&&p.y===0&&!phasing(p))p.x+=Math.sign(W/2-p.x)*1.5;
  if(garden&&match.age%30===0&&Math.abs(p.x-W/2)<=155&&p.y===0)heal(p,2);
  if(!u||p.health<=0)continue;
  const t=match.age-u.at;
  switch(u.kind){
   case 'dns':
    if(t%60===42){
     const x=dnsNode(u,Math.floor(t/60)%3);
     if(Math.abs(x-q.x)<87&&q.y>-95)ultimateDamage(p,q,10,Math.sign(q.x-x)||p.face);
     burst(x,floor-22,p.f.color,19);
    }
    break;
   case 'wp':
    if(t%24===0){
     const [sanctuary,tax]=wpZones(u);
     if(Math.abs(p.x-sanctuary)<85&&p.y>-38)heal(p,2);
     if(Math.abs(q.x-tax)<85&&q.y>-38&&!invulnerable(q)){
      addPower(q,-9);addPower(p,5);
     }
    }
    break;
   case 'stand':updatePrediction(p,u,i);break;
   case 'iai':
    if(match.age===p.shodanUntil-shodanDuration+shodanReveal){
     burst(p.x,floor+p.y-107,shodanRed,26);
     match.shake=Math.max(match.shake,8);
     soundEffect('superCharge',p.x);
    }
    break;
  }
 }
 if(wind){separateFighters();faceOpponent()}
}
