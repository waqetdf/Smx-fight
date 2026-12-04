const actionNames=['Izquierda','Derecha','Lanzador','Bloqueo','Golpe','Fuerte','Habilidad 1','Dash','Definitiva','Habilidad 2','Habilidad 3','Habilidad 4'];
const defaultPad=[14,15,0,4,2,3,1,5,7,6,10,11];
function defaultControls(){
 const keyboard=binds.map(row=>row.slice());
 keyboard[0].splice(9,3,'KeyJ','KeyB','KeyN');
 keyboard[1][4]='KeyM';
 return {keyboard,pad:binds.map(()=>defaultPad.slice()),firstPad:0};
}
function validKey(code){
 return typeof code==='string'&&code!=='KeyT'&&/^(Key[A-Z]|Digit[0-9]|Numpad[0-9]|Arrow(Left|Right|Up|Down)|Space|Shift(Left|Right)|Comma|Period|Slash|Semicolon|Quote|Backslash|Bracket(Left|Right)|Minus|Equal)$/.test(code);
}
function storedControls(){
 const defaults=defaultControls();
 try{
  const c=JSON.parse(localStorage.getItem('smx-controles'));
  if(c?.keyboard?.every(row=>row.length===9)&&c?.pad?.every(row=>row.length===9)){
   for(const [device,rows] of Object.entries({keyboard:c.keyboard,pad:c.pad})){
    rows.forEach((row,i)=>{
     const used=device==='keyboard'?rows.flat():row;
     for(const preferred of defaults[device][i].slice(9)){
      const replacements=device==='keyboard'?defaults.keyboard.flat().slice(9).concat(['Digit4','Digit5','Digit6','Digit0','KeyZ','KeyX','KeyC','KeyV','KeyB']):Array.from({length:64},(_,n)=>n);
      const value=used.includes(preferred)?replacements.find(code=>!used.includes(code)&&!row.includes(code)):preferred;
      row.push(value);
     }
    });
   }
  }
  const validRows=(rows,valid)=>Array.isArray(rows)&&rows.length===2&&rows.every(row=>
   Array.isArray(row)&&row.length===actionNames.length&&row.every(valid)&&new Set(row).size===row.length);
  if(!c||!validRows(c.keyboard,validKey)||new Set(c.keyboard.flat()).size!==actionNames.length*2||
   !validRows(c.pad,n=>Number.isInteger(n)&&n>=0&&n<64)||![0,1].includes(c.firstPad))return defaults;
  const [first,second]=c.keyboard;
  if(first[9]==='Digit1'&&first[10]==='Digit2'&&first[11]==='Digit3'&&second[4]==='KeyJ'&&
    !c.keyboard.flat().some(code=>['KeyB','KeyN','KeyM'].includes(code))){
   first.splice(9,3,...defaults.keyboard[0].slice(9));
   second[4]=defaults.keyboard[1][4];
  }
  return c;
 }catch{return defaults}
}
let controls=storedControls(), captureControl=null;
const heldControls=new Map();
let activePadSources=new Map(), listedPads=-1;
const assignedPads=[null,null];
const connectedPadList=[];
function saveControls(){
 try{localStorage.setItem('smx-controles',JSON.stringify(controls))}catch{}
}
function keyboardAction(code){
 for(const [seat,row] of controls.keyboard.entries()){
  const action=row.indexOf(code);
  if(action>=0)return binds[seat][action];
 }
 return null;
}
function localControl(code,source,down){
 const sources=heldControls.get(code);
 if(down){
  if(sources){sources.add(source);return}
  heldControls.set(code,new Set([source]));
  if(!lanControls(code,true))pressControl(code);
 }else{
  if(!sources?.delete(source)||sources.size)return;
  heldControls.delete(code);
  if(!lanControls(code,false))keys.delete(code);
 }
}
function releaseLocalControls(){
 for(const [code,sources] of heldControls){
  for(const source of sources)localControl(code,source,false);
 }
}
const keyLabels={Space:'Espacio',ArrowLeft:'←',ArrowRight:'→',ArrowUp:'↑',ArrowDown:'↓',
  ShiftLeft:'Mayús izq.',ShiftRight:'Mayús der.',Comma:',',Period:'.',Slash:'/',Semicolon:';',
  Quote:"'",Backslash:'\\',BracketLeft:'[',BracketRight:']',Minus:'-',Equal:'='};
function keyLabel(code){
 return keyLabels[code]??code.replace(/^(Key|Digit)/,'').replace(/^Numpad/,'Num ');
}
function padLabel(button){
 const names=['A / ✕','B / ○','X / □','Y / △','LB / L1','RB / R1','LT / L2','RT / R2',
  'Vista','Inicio','Stick izq.','Stick der.','Cruceta ↑','Cruceta ↓','Cruceta ←','Cruceta →'];
 return names[button]??'Botón '+(button+1);
}
function updateControlLabels(){
 for(const [seat,row] of controls.keyboard.entries()){
  for(const [action,code] of row.entries())$('ctl-'+seat+'-'+action).textContent=keyLabel(code);
 }
}
function renderBindings(){
 const seat=Number($('controlPlayer').value)||0;
 $('firstPad').value=String(controls.firstPad);
 $('bindingsList').replaceChildren(...actionNames.map((name,index)=>{
  const row=document.createElement('div'), label=document.createElement('span');
  label.textContent=name;row.append(label);
  for(const device of ['keyboard','pad']){
   const button=document.createElement('button'), value=controls[device][seat][index];
   const shown=device==='keyboard'?keyLabel(value):padLabel(value);
   button.className='quiet';button.textContent=shown;
   button.setAttribute('aria-label',name+', '+(device==='keyboard'?'teclado':'mando')+', '+shown);
   button.onclick=()=>{
    captureControl={device,seat,index,released:false};
    $('bindingStatus').textContent=device==='keyboard'?'Pulsa una tecla para '+name+'.':'Pulsa un botón del mando para '+name+'.';
   };
   row.append(button);
  }
  return row;
 }));
}
function assignControl(value){
 const {device,seat,index}=captureControl, rows=controls[device], previous=rows[seat][index];
 const firstRow=device==='keyboard'?0:seat, lastRow=device==='keyboard'?1:seat;
 for(let row=firstRow;row<=lastRow;row++){
  const occupied=rows[row].indexOf(value);
  if(occupied>=0)rows[row][occupied]=previous;
 }
 rows[seat][index]=value;
 captureControl=null;
 saveControls();renderBindings();updateControlLabels();
 $('bindingStatus').textContent='Asignación guardada.';
 $('bindingStatus').focus();
}
function captureKeyboard(event){
 if(!captureControl)return false;
 if(event.code==='Escape'){
  captureControl=null;$('bindingStatus').textContent='Asignación cancelada.';
 }else if(captureControl.device!=='keyboard')return false;
 else if(!event.repeat){
  if(validKey(event.code))assignControl(event.code);
  else $('bindingStatus').textContent='Tecla reservada. Prueba otra o pulsa Esc para cancelar.';
 }
 event.preventDefault();
 return true;
}
function connectedPads(){
 connectedPadList.length=0;
 try{
  const slots=globalThis.navigator?.getGamepads?.();
  for(let i=0;i<(slots?.length??0);i++){
   const pad=slots[i];
   if(pad?.connected)connectedPadList.push(pad);
  }
 }catch{
  connectedPadList.length=0;
 }
 return connectedPadList;
}
function padButton(pad,index){const button=pad.buttons[index];return !!button&&(button.pressed||button.value>=.55)}
function pollGamepads(){
 const pads=connectedPads();
 if(listedPads!==pads.length){
  listedPads=pads.length;
  $('padStatus').textContent=pads.length?'Mandos detectados: '+pads.length:'Pulsa un botón para detectar el mando.';
 }
 if(!pads.length){
  if(captureControl?.device==='pad')captureControl.released=true;
  if(activePadSources.size){
   for(const [source,code] of activePadSources)localControl(code,source,false);
   activePadSources.clear();
  }
  if(assignedPads[0]!==null||assignedPads[1]!==null)assignedPads.fill(null);
  return;
 }
 if(captureControl?.device==='pad'){
  for(const pad of pads){
   const index=pad.buttons.findIndex((_,i)=>i<64&&padButton(pad,i));
   if(index>=0&&captureControl.released){assignControl(index);break}
  }
  if(captureControl&&!pads.some(pad=>pad.buttons.some((_,i)=>padButton(pad,i))))captureControl.released=true;
 }
 const next=new Map();
 for(const seat of [0,1]){
  if(!pads.some(pad=>pad.index===assignedPads[seat]))assignedPads[seat]=null;
 }
 for(const pad of pads){
  if(assignedPads.includes(pad.index))continue;
  const seat=[controls.firstPad,1-controls.firstPad].find(i=>assignedPads[i]===null);
  if(seat!==undefined)assignedPads[seat]=pad.index;
 }
 if(live&&!paused&&pauseMenu.hidden&&(document.hasFocus?.()??true)){
  const shared=local&&!lanRoom&&!match.training;
  const seats=shared?assignedPads.map(index=>pads.find(pad=>pad.index===index)):[pads[0]];
  seats.forEach((pad,seat)=>{
   if(!pad)return;
   const row=controls.pad[seat], axis=pad.axes[0]??0;
   row.forEach((button,action)=>{
    if(!padButton(pad,button)&&!(action===0&&axis<-.52)&&!(action===1&&axis>.52))return;
    const code=binds[seat][action], source='pad-'+pad.index+'-'+code;
    next.set(source,code);localControl(code,source,true);
   });
  });
 }
 for(const [source,code] of activePadSources){
  if(!next.has(source))localControl(code,source,false);
 }
 activePadSources=next;
}
$('openControls').onclick=()=>{
 const panel=$('bindingsPanel');
 panel.hidden=!panel.hidden;captureControl=null;
 $('openControls').setAttribute('aria-expanded',String(!panel.hidden));
 if(!panel.hidden){renderBindings();$('controlPlayer').focus()}
};
$('closeControls').onclick=()=>{
 if(live&&!pauseMenu.hidden){setPausePage('main');return}
 $('bindingsPanel').hidden=true;captureControl=null;
 $('openControls').setAttribute('aria-expanded','false');$('openControls').focus();
};
$('controlPlayer').onchange=()=>{captureControl=null;renderBindings()};
$('firstPad').onchange=event=>{controls.firstPad=Number(event.currentTarget.value);assignedPads.fill(null);saveControls()};
$('restoreControls').onclick=()=>{
 controls=defaultControls();assignedPads.fill(null);captureControl=null;saveControls();renderBindings();updateControlLabels();
 $('bindingStatus').textContent='Controles originales restaurados.';
};
updateControlLabels();
