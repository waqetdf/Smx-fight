const ultimates={
 arsenal:{kind:'arsenal',description:'Los cortes enlazados se preparan y recuperan más rápido durante el resto de la partida.'},
 duo:{kind:'duo',description:'El dúo encuentra el ritmo. Sus ataques se preparan y recuperan antes mientras el campo siga activo.'},
 dns:{kind:'dns',description:'Caen rayos anunciados que causan daño intermitente.'},
 ods:{kind:'ods',description:'Gira cada cinco segundos y conserva los efectos de los ODS desbloqueados.'},
 wp:{kind:'wp',description:'El dominio cura a la Duquesa y ralentiza las recargas del rival.'},
 java:{kind:'java',description:'Caen libros anunciados. Los impactos aumentan el daño de ¡A dirección!.'},
 iai:{kind:'iai',description:'Juanan se quita la capa con invulnerabilidad y mantiene su forma carmesí hasta el final de la partida.'},
 stand:{kind:'stand',description:'El Stand analiza las últimas acciones del rival. Si este repite la acción prevista, genera un contraataque esmeralda.'},
};
const superMoves={
 arsenal:{name:'Cierre de inventario',technique:'arsenalFinal',arsenalWeapon:0,arsenalVariant:13,start:27,end:66,damage:47,height:83,range:214,drive:7,grounded:true,katanaImpact:4},
 duo:{name:'Salto con collar',technique:'duoFinal',start:32,end:63,damage:5,height:82,range:105,grounded:true},
 dns:{name:'Zona de propagación',technique:'nodes',start:27,end:62,damage:0,height:114},
 ods:{name:'Martillo de Thor',technique:'thor',start:19,end:55,damage:45,height:105,range:185},
 wp:{name:'Publicar cambios',technique:'publish',start:29,end:70,damage:0,height:16},
 java:{name:'¡A dirección!',technique:'office',start:22,end:65,damage:56,height:109,range:150,drive:10,dashFrames:12,dashSpeed:12,noStun:true},
 iai:{name:'Corte fuera del registro',technique:'register',start:24,end:64,damage:48,height:105,range:245},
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
  applyHealth(target,target.health<=amount+.00001?target.health:amount);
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
const temporaryFieldOds=new Set([10,12,13,14]);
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
 ['Ciudades sostenibles','La arena protege a ambos luchadores','#fd9d24'],
 ['Producción responsable','El bloqueo de Cisco evita el daño residual','#bf8b2e'],
 ['Acción por el clima','Viento que empuja a ambos hacia el centro','#3f7e44'],
 ['Vida submarina','Corriente que ralentiza el paso del rival','#0a97d9'],
 ['Vida de ecosistemas terrestres','La vegetación de la arena cura a ambos','#56c02b'],
 ['Paz, justicia e instituciones','Los ataques hacen menos daño para ambos','#00689d'],
 ['Alianzas para lograr los objetivos','Adelanta la recarga de las habilidades y reinicia ambos dash','#19486a'],
];
const maxHealth=220, maxEnergy=100;
const shodanDuration=66, shodanReveal=29, shodanRed='#ff394d';
const ultimateCastFrames={arsenal:34,duo:34,dns:32,ods:36,wp:34,java:30,stand:38};
function ultimateTransitioning(p){return (p.ultimateCastUntil??p.shodanUntil??0)>match.age}
function ultimateTransitionProgress(p,blend){
 const shodan=p.ultimate?.kind==='iai', length=shodan?shodanDuration:ultimateCastFrames[p.ultimate?.kind];
 const until=shodan?p.shodanUntil:p.ultimateCastUntil;
 return clamp(1-(until-match.age-blend+1)/length,0,1);
}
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
const fighterUltimates=fighters.map(fighter=>({...ultimates[fighter.fieldMechanic],name:fighter.skillBook[4][0]}));
function ultimateInfo(p){return fighterUltimates[p.id]}
function activeUltimate(p){return match.phase==='play'?p.ultimate:null}
function odsPhase(p){
 const u=activeUltimate(p);
 return u?.kind==='ods'?Math.floor((match.age-u.at)/odsFrames)%ods.length:-1;
}
function hasOds(p,phase){
 const u=activeUltimate(p);
 return u?.kind==='ods'&&!!(u.odsUnlocked&(1<<phase))&&
  (!temporaryFieldOds.has(phase)||odsPhase(p)===phase);
}
function anyOds(phase){return match.p.some(p=>hasOds(p,phase))}
function specialRecharge(p){return Math.round((kit(p)?.[0][3]*60||225)*(hasOds(p,6)?.6:1))}
function specialReady(p){return (p.nextSpecialAt??0)<=match.age}
function addPower(p,amount){if(!p.ultimate)p.power=clamp(p.power+amount,0,maxEnergy)}
function heal(p,amount){if(p.health>0)p.health=Math.min(roundHealth(p),p.health+amount)}
function ultimateReady(p){return !!ultimateInfo(p)&&p.power>=maxEnergy&&!p.ultimate}
function superReady(p){return !!activeUltimate(p)&&!ultimateTransitioning(p)&&(p.nextSuperAt??Infinity)<=match.age}
function launchSuper(p){
 p.nextSuperAt=match.age+kit(p)[5][3]*60;p.walk=0;p.moveVelocity=0;
 let data={...superMoves[p.f.attackMechanic],name:kit(p)[5][0]};
 if(p.solderEquipped)data=solderMoveData({...data,technique:'solderStrike'},'super');
 const reachBonus=shodanAttackReach(p,'super');
 if(reachBonus)data.range+=reachBonus;
 if(data.technique==='office')data.damage*=1+(p.booksHit??0)*.01;
 passiveAttack(p,data);
 if(data.technique==='duoFinal')p.duoNext=0;
 relayDuoMember(p);
 p.attack={type:'super',data:attackPace(p,sandeAttackPace(p,data)),t:0,done:false,step:null,queued:[],started:match.age,
  protectedCounter:!!reachBonus,armored:data.technique==='office'};
 observeAction(p,'super');
 soundEffect('superCharge',p.x);
}
function activateUltimate(p){
 const info=ultimateInfo(p);
 p.power=0;p.nextSuperAt=match.age+kit(p)[5][3]*60;
 if(info.kind!=='iai')p.ultimateCastUntil=match.age+ultimateCastFrames[info.kind];
 p.guard=false;p.guardTap=undefined;p.walk=0;p.moveVelocity=0;p.v=0;p.bridge=null;
 p.ultimate={kind:info.kind,at:match.age,
  x:clamp(p.x,info.kind==='dns'?255:183,W-(info.kind==='dns'?255:183)),direction:p.face,lastSector:-1,odsUnlocked:0};
 if(info.kind==='iai')p.shodanUntil=match.age+shodanDuration;
 if(info.kind==='stand')Object.assign(p.ultimate,predictionState());
 skillZone(p,kit(p)[4][1],p.x,0,{visualOnly:true,until:match.age+35});
 burst(p.x,floor+p.y-125,p.f.color,26);
 soundEffect('ultimate',p.x);
}
function ultimateDamage(source,target,amount,dir){
 if(target.health<=0||invulnerable(target))return;
 const blocks=target.guard&&target.face===-dir;
 const result=ultimateDamageModifier(source,target,amount*(blocks?.25:1),blocks);
 applyHealth(target,result);
 soundEffect(blocks?'block':'heavy',target.x);
 burst(target.x,floor+target.y-105,blocks?'#a7dfff':source.f.color,8);
 match.shake=Math.max(match.shake,3);
}
function ultimateDamageModifier(source,target,amount,blocked){
 if(blocked&&hasOds(target,11))return 0;
 if(hasOds(target,2))amount*=.65;
 if(anyOds(9)&&target.health<source.health)amount*=.72;
 if(anyOds(10))amount*=.72;
 if(anyOds(15))amount*=.65;
 return amount;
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
function updateUltimates(){
 for(const [i,p] of match.p.entries()){
  const u=activeUltimate(p);
  if(u?.kind==='ods'&&p.health>0)updateOds(p,match.p[1-i],u);
 }
 const wind=anyOds(12), garden=anyOds(14);
 for(const [i,p] of match.p.entries()){
  const q=match.p[1-i],u=activeUltimate(p);
  if(wind&&p.y===0&&!phasing(p))p.x+=Math.sign(W/2-p.x)*1.5;
  if(garden&&match.age%30===0)heal(p,2);
  if(!u||p.health<=0)continue;
  const t=match.age-u.at;
  switch(u.kind){
   case 'wp':
    if(t%60===0)heal(p,maxHealth*.01);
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
