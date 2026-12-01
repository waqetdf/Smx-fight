const ultimates={
 'alquimista-dns':{kind:'dns',name:'Zona de Propagación',description:'Tres nodos se encienden en secuencia y descargan al rival cercano.'},
 'cisco-man':{kind:'ods',name:'Rueda de los ODS',description:'Gira cada dos segundos. Sus 17 sectores alteran el combate.'},
 'condesa-wordpress':{kind:'wp',name:'Reino de Bloques',description:'La zona dorada sana a la Condesa. La zona azul drena energía al rival.'},
 'java-smasher':{kind:'java',name:'Núcleo de Sobrecarga',description:'Absorbe parte del daño y lo libera en ondas cercanas.'},
 'juanan-samurai-fofa':{kind:'iai',name:'Cortes del Instante',description:'Graba tres posiciones del rival y las corta con retardo.'},
 'joestar-calvenstein':{kind:'stand',name:'Eco Esmeralda',description:'Los golpes del Stand dejan un eco que vuelve a atacar ese punto.'},
};
const odsFrames=120;
const odsIcons=__ODS_ICONS__.map(src=>{
 const icon=new Image();
 icon.src=src;
 return icon;
});
const ods=[
 ['Fin de la pobreza','Impulso de energía','#e5243b'],
 ['Hambre cero','Cisco recupera vida','#dda63a'],
 ['Salud y bienestar','El escudo reduce el daño recibido','#4c9f38'],
 ['Educación de calidad','Los golpes ligeros arrancan antes','#c5192d'],
 ['Igualdad de género','Ambos reciben la misma energía','#ff3a21'],
 ['Agua limpia y saneamiento','Reinicia la recarga del dash de Cisco','#26bde2'],
 ['Energía asequible','El ataque especial cuesta menos','#fcc30b'],
 ['Trabajo decente','Cisco genera más energía al golpear','#a21942'],
 ['Industria e innovación','Proyectiles de Cisco más rápidos','#fd6925'],
 ['Reducción de desigualdades','Protección para quien tenga menos vida','#dd1367'],
 ['Ciudades sostenibles','Plataforma central de protección','#fd9d24'],
 ['Producción responsable','El bloqueo de Cisco evita el daño residual','#bf8b2e'],
 ['Acción por el clima','Viento que empuja a ambos hacia el centro','#3f7e44'],
 ['Vida submarina','Corriente que ralentiza el paso del rival','#0a97d9'],
 ['Vida de ecosistemas terrestres','La vegetación del centro cura a ambos','#56c02b'],
 ['Paz, justicia e instituciones','Los ataques hacen menos daño para ambos','#00689d'],
 ['Alianzas para lograr los objetivos','Energía y dash listos para ambos','#19486a'],
];
const maxHealth=160, maxEnergy=100;
function ultimateInfo(p){return ultimates[p.f.slug]}
function activeUltimate(p){return match.phase==='play'?p.ultimate:null}
function odsPhase(p){
 const u=activeUltimate(p);
 return u?.kind==='ods'?Math.floor((match.age-u.at)/odsFrames)%ods.length:-1;
}
function ciscoPhase(p,phase){return odsPhase(p)===phase}
function anyOds(phase){return match.p.some(p=>ciscoPhase(p,phase))}
function specialCost(p){return ciscoPhase(p,6)?30:50}
function addPower(p,amount){
 const total=p.power+amount;
 p.power=clamp(total,0,maxEnergy);
 if(total>maxEnergy&&activeUltimate(p))
  p.overcharge=Math.min(maxEnergy,p.overcharge+total-maxEnergy);
}
function heal(p,amount){if(p.health>0)p.health=Math.min(maxHealth,p.health+amount)}
function ultimateReady(p){return !!ultimateInfo(p)&&p.power>=maxEnergy&&!p.ultimate}
function superReady(p){return !!activeUltimate(p)&&p.power>=maxEnergy&&p.overcharge>=maxEnergy}
function launchSuper(p){
 p.power=0;p.overcharge=0;p.walk=0;p.moveVelocity=0;
 const data={start:23,end:60,range:255,damage:54,height:112};
 p.attack={type:'super',data,t:0,done:false,step:null,queued:[],started:match.age};
 tone(100,.38,520);
}
function activateUltimate(p){
 const info=ultimateInfo(p);
 p.power=0;
 p.ultimate={kind:info.kind,at:match.age,
  x:clamp(p.x,info.kind==='dns'?255:183,W-(info.kind==='dns'?255:183)),direction:p.face,lastSector:-1,stored:0,marks:[]};
 burst(p.x,floor+p.y-125,p.f.color,26);
 tone(240,.4,900);
}
function ultimateDamage(source,target,amount,dir){
 if(target.health<=0||invulnerable(target))return;
 const blocks=target.guard&&target.face===-dir;
 const result=ultimateDamageModifier(source,target,amount*(blocks?.25:1),blocks);
 target.health=Math.max(0,target.health-result);
 burst(target.x,floor+target.y-105,blocks?'#a7dfff':source.f.color,8);
 match.shake=Math.max(match.shake,3);
}
function ultimateDamageModifier(source,target,amount,blocked){
 if(blocked&&ciscoPhase(target,11))return 0;
 if(ciscoPhase(target,2))amount*=.65;
 if(anyOds(9)&&target.health<source.health)amount*=.72;
 if(anyOds(10)&&Math.abs(target.x-W/2)<=125&&target.y===0)amount*=.72;
 if(anyOds(15))amount*=.65;
 const u=activeUltimate(target);
 if(u?.kind==='java'){
  u.stored=Math.min(18,u.stored+amount*.42);
  amount*=.58;
 }
 return amount;
}
function ultimateHit(source,target,blocked){
 const u=activeUltimate(source);
 if(!blocked&&u?.kind==='stand'&&u.marks.length<6){
  u.marks.push({x:target.x,y:target.y,dir:source.face,at:match.age+20});
 }
}
function updateOds(p,q,u){
 const phase=odsPhase(p);
 if(phase!==u.lastSector){
  u.lastSector=phase;
  if(phase===0)addPower(p,20);
  if(phase===1)heal(p,8);
  if(phase===4)p.power=q.power=Math.max(p.power,q.power);
  if(phase===5)p.nextDashAt=match.age;
  if(phase===16){addPower(p,15);addPower(q,15);p.nextDashAt=q.nextDashAt=match.age}
  burst(p.x,floor+p.y-185,ods[phase][2],13);
  tone(300+phase*23,.13,560+phase*23);
 }
}
function dnsNode(u,index){return clamp(u.x+(index-1)*180*u.direction,75,W-75)}
function wpZones(u){
 const direction=Math.floor((match.age-u.at)/90)%2? -u.direction:u.direction;
 return [clamp(u.x-direction*105,78,W-78),clamp(u.x+direction*105,78,W-78)];
}
function updateUltimates(){
 const wind=anyOds(12), garden=anyOds(14);
 for(const [i,p] of match.p.entries()){
  const q=match.p[1-i],u=activeUltimate(p);
  if(wind&&p.y===0&&!phasing(p))p.x+=Math.sign(W/2-p.x)*1.5;
  if(garden&&match.age%30===0&&Math.abs(p.x-W/2)<=155&&p.y===0)heal(p,2);
  if(!u||p.health<=0)continue;
  const t=match.age-u.at;
  if(t>0&&t%10===0)addPower(p,2);
  switch(u.kind){
   case 'ods':updateOds(p,q,u);break;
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
   case 'java':
    if(t%90===70&&u.stored>=1){
     if(Math.abs(p.x-q.x)<180&&Math.abs(p.y-q.y)<95)ultimateDamage(p,q,5+u.stored,p.face);
     burst(p.x,floor+p.y-100,p.f.color,28);u.stored=0;u.dischargedAt=match.age;
    }
    break;
   case 'iai':
    if([12,75,138].includes(t%420))u.marks.push({x:q.x,y:q.y,dir:p.face,at:match.age+36});
    break;
  }
  for(const mark of u.marks){
   if(match.age!==mark.at)continue;
   if(Math.abs(mark.x-q.x)<(u.kind==='iai'?90:76)&&Math.abs(mark.y-q.y)<80)
    ultimateDamage(p,q,u.kind==='iai'?15:6,mark.dir);
   burst(mark.x,floor+mark.y-106,p.f.color,20);
  }
  u.marks=u.marks.filter(mark=>match.age-mark.at<12);
 }
 if(wind){separateFighters();faceOpponent()}
}
