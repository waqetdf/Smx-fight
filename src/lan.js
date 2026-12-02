const lanEnabled=__LAN_ENABLED__;
const lanInterval=40;
let lanRoom=null;

function lanMessage(message){
 $('lanStatus').textContent=message;
}
async function lanRequest(action,body){
 const response=await fetch('/lan/'+action,{
  method:'POST',headers:{'Content-Type':'application/json'},
  body:JSON.stringify(body),signal:AbortSignal.timeout(2500)
 });
 const data=await response.json();
 if(!response.ok)throw new Error(data.error||'No se pudo acceder a la sala.');
 return data;
}
function lanIdentity(room){return {code:room.code,token:room.token}}
function lanControls(event,down){
 const room=lanRoom;
 if(!room||room.role!=='guest')return false;
 const index=binds[0].indexOf(event);
 if(index>=0){
  if(down&&!room.held.has(index)||!down&&room.held.has(index)){
   if(down)room.held.add(index);else room.held.delete(index);
   room.events.push([index,down]);
  }
 }
 return true;
}
function releaseLanControls(){
 if(lanRoom?.role!=='guest')return;
 for(const index of lanRoom.held)lanRoom.events.push([index,false]);
 lanRoom.held.clear();
}
function lanSnapshot(){
 if(!live||!match)return null;
 return {paused,match:{...match,p:match.p.map(({f,...player})=>player)}};
}
function receiveLanState(room,state){
 if(!state){
  if(live){
   live=false;paused=false;match=null;releaseLanControls();
   $('fight').hidden=true;$('select').hidden=false;
  }
  return;
 }
 const incoming=state.match;
 const fresh=!live||!match||match.round!==incoming.round||incoming.age<match.age;
 const previous=match?.p;
 for(const [i,p] of incoming.p.entries()){
  p.f=fighters[p.id];
  if(!p.f)return;
  p.previousX=fresh?p.x:previous[i].x;
  p.previousY=fresh?p.y:previous[i].y;
  p.previousWalk=fresh?p.walk:previous[i].walk;
 }
 if(fresh){
  $('select').hidden=true;$('fight').hidden=false;$('trainingPanel').hidden=true;$('twoKeys').hidden=true;
  $('touch').hidden=false;$('pause').disabled=true;$('rematch').hidden=true;
 }
 receiveLanSounds(room,incoming);
 const pauseChanged=paused!==state.paused, justEnded=match?.phase!=='over'&&incoming.phase==='over';
 match=incoming;live=true;paused=state.paused;room.received=performance.now();
 hud();
 const over=match.phase==='over';
 $('result').hidden=!over;
 if(over){
  $('winner').textContent='Gana '+match.p[match.wins.indexOf(2)].f.name;
  $('score').textContent=match.wins.join(' — ');
 }
 if(fresh)warmMatchSprites(match.ids);
 if(fresh||pauseChanged||justEnded)draw(paused||justEnded?1:0);
}
function receiveLanInputs(room,data){
 const connected=!!data.connected;
 const pick=Number.isInteger(data.pick)&&fighters[data.pick]?data.pick:null;
 if(!connected){
  for(const code of binds[1])keys.delete(code);
  if(room.connected&&live&&!paused&&match.phase!=='over')togglePause();
 }
 if(connected&&live){
  for(const [index,down] of data.events){
   const code=binds[1][index];
   if(down)pressControl(code);else keys.delete(code);
  }
  for(const [index,code] of binds[1].entries()){
   if(data.held.includes(index))keys.add(code);else keys.delete(code);
  }
 }
 if(room.connected!==connected||rival!==pick){
  room.connected=connected;rival=pick;roster();
 }
}
async function syncLan(room){
 if(lanRoom!==room)return;
 try{
  const body=lanIdentity(room);
  if(room.role==='host')body.state=lanSnapshot();
  else{
   body.pick=room.pick;
   body.events=room.events.splice(0,64);
   body.held=[...room.held];
  }
  const data=await lanRequest('sync',body);
  if(lanRoom!==room)return;
  room.failures=0;
  if(room.role==='host'){
   receiveLanInputs(room,data);
   lanMessage(!data.connected?'Esperando al jugador 2.':rival===null?'El jugador 2 está eligiendo.':'Jugador 2 listo.');
  }else{
   receiveLanState(room,data.state);
   lanMessage(!data.connected?'Esperando al anfitrión.':room.pick===null?'Elige tu luchador.':'Esperando a que el anfitrión inicie el combate.');
  }
 }catch(error){
  if(lanRoom!==room)return;
  room.failures++;
  if(room.failures>=3){leaveLan(error.message);return}
 }
 setTimeout(()=>syncLan(room),lanInterval);
}
async function openLan(role){
 if(lanRoom||!lanEnabled)return;
 unlockSound();
 $('lanHost').disabled=true;$('lanJoin').disabled=true;
 try{
  const code=$('lanCode').value.trim().toUpperCase();
  if(role==='guest'&&!/^[A-Z2-9]{6}$/.test(code))throw new Error('Introduce un código de seis caracteres.');
  const result=await lanRequest(role==='host'?'create':'join',role==='host'?{}:{code});
  lanRoom={...result,role,pick:null,events:[],held:new Set(),failures:0};
  trainingMode=false;local=true;rival=null;selecting=0;roster();
  $('lanRoomCode').textContent='Sala · '+result.code;
  $('lanJoinControls').hidden=true;$('lanLeave').hidden=false;
  syncLan(lanRoom);
 }catch(error){
  lanMessage(error.message);$('lanHost').disabled=false;$('lanJoin').disabled=false;
 }
}
function leaveLan(message='Saliste de la sala.'){
 const room=lanRoom;
 if(!room)return;
 lanRoom=null;
 lanRequest('leave',lanIdentity(room)).catch(()=>{});
 if(live)exit();
 local=false;rival=null;selecting=0;roster();
 $('lanRoomCode').textContent='';
 $('lanLeave').hidden=true;$('lanJoinControls').hidden=false;
 $('lanHost').disabled=false;$('lanJoin').disabled=false;
 lanMessage(message);
}
function lanGuestFrame(now,render=true){
 const room=lanRoom;
 if(room?.role!=='guest')return false;
 if(render&&live&&match&&!paused&&match.phase!=='over')draw(clamp((now-room.received)/lanInterval,0,1));
 return true;
}

$('lanToggle').onclick=()=>{
 $('lanPanel').hidden=!$('lanPanel').hidden;
 if(!lanEnabled){
  $('lanJoinControls').hidden=true;
  lanMessage('Para jugar en red, abre el juego desde servidor_lan.py.');
 }
};
$('lanHost').onclick=()=>openLan('host');
$('lanJoin').onclick=()=>openLan('guest');
$('lanLeave').onclick=()=>leaveLan();
