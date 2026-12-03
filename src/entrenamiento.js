const trainingSettings={behavior:'idle',infiniteEnergy:false};
const trainingButtons=['←','→','Lanzador','Cubre','Golpe','Fuerte','Especial','Dash','Definitiva','Habilidad 2','Habilidad 3','Habilidad 4'];
function beginTraining(){
 match.phase='play';match.wait=0;
 match.p[0].x=W/2-48;match.p[1].x=W/2+48;
 match.training.history=[];
 match.training.nextDummyAttack=match.age+50;
 refillTrainingEnergy();
 updateTrainingHistory();
 hud();
}
function resetTraining(){
 if(!live||!match?.training)return;
 start(match.ids);
}
function trainingInput(p){
 const session=match.training;
 const guard=trainingSettings.behavior==='guard';
 const repeat=['light','heavy'].includes(trainingSettings.behavior);
 const ready=repeat&&p.y===0&&!p.attack&&!p.dodge&&!p.stun&&match.age>=session.nextDummyAttack;
 if(ready)session.nextDummyAttack=match.age+60;
 return [false,false,false,guard,ready?[trainingSettings.behavior]:[],false,false,0,false];
}
function refillTrainingEnergy(){
 if(!match.training||!trainingSettings.infiniteEnergy)return;
 const player=match.p[0];
 if(!player.ultimate)player.power=maxEnergy;
 player.nextSpecialAt=player.nextDashAt=match.age;
 player.skillAt=[0,0,0,0];
 if(player.ultimate)player.nextSuperAt=match.age;
}
function recordTrainingControl(code){
 if(!match.training||match.tokenBarrage)return;
 const index=binds[0].indexOf(code);
 if(index<0)return;
 const history=match.training.history;
 history.push({label:trainingButtons[index],at:match.age});
 if(history.length>10)history.shift();
 updateTrainingHistory();
}
function updateTrainingHistory(){
 const entries=match.training.history;
 let previous;
 $('trainingHistory').replaceChildren(...entries.map(({label,at})=>{
  const item=document.createElement('kbd');
  item.textContent=label;
  item.title=previous===undefined?'Fotograma '+at:'+'+(at-previous)+' fotogramas';
  previous=at;
  return item;
 }));
 $('trainingHistoryEmpty').hidden=entries.length>0;
}
$('trainingDummy').onchange=event=>{
 trainingSettings.behavior=event.currentTarget.value;
 if(match?.training)match.training.nextDummyAttack=match.age+15;
};
$('trainingEnergy').onchange=event=>{
 trainingSettings.infiniteEnergy=event.currentTarget.checked;
 if(match?.training){refillTrainingEnergy();hud()}
};
$('trainingReset').onclick=resetTraining;
