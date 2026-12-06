// Cada entrada dibuja una silueta y detalles propios en una cuadrícula de 24 px.
const statusArt={
 duoTurronSpeed:['Velocidad del turrón','#ffd787','M2 5H13V2L21 8L13 14V11H2Z M3 16H13V19H3Z','M6 8H12 M15 6L18 8L15 10'],
 sande:['Sandevistan Apache','#ffbb77','M3 5H16V2L22 8L16 14V11H3Z M1 15H12V18H1Z M5 20H15V22H5Z','M5 8H15 M17 6L20 8L17 10'],
 slowed:['Ralentización','#91caff','M6 3H18V6L14 12L18 18V21H6V18L10 12L6 6Z','M8 5H16 M8 19L12 15L16 19Z'],
 debug:['Depuración en caliente','#ffba7d','M7 4L9 6H15L17 4L18 7L16 9H20V11H17V14H21V16H17L15 21H9L7 16H3V14H7V11H4V9H8L6 7Z','M10 10H14 M12 11V17'],
 debugReady:['Golpe depurado','#ffdf89','M3 9L7 6L10 8L12 5L17 6L21 10V16L17 20H7L3 15Z','M7 13L10 16L17 9'],
 confidential:['CIDAN · Confidencialidad','#f5a6bf','M6 10V7L9 3H15L18 7V10H20V21H4V10Z','M8 10V7L10 5H14L16 7V10 M12 14V18'],
 integrity:['CIDAN · Integridad','#a1f2ba','M4 5L12 2L20 5V13L16 19L12 22L8 19L4 13Z','M7 12L10 15L17 8'],
 available:['CIDAN · Disponibilidad','#a0e9f8','M3 11H7L10 4L14 15L16 10H21V14H18L14 21L10 11L9 15H3Z','M4 13H8 M17 12H20'],
 auth:['CIDAN · Autenticación','#ffe087','M3 6L8 3H11L15 7V11L21 17V21H17V18H14V15L11 13H6L3 10Z','M6 7H9V10H6Z'],
 nonrepudiation:['CIDAN · No repudio','#e2a8ff','M4 3H16L19 6V21H4Z M15 14L18 11L22 15L18 22L15 21Z','M7 7H14 M7 11H12 M7 16H11 M17 16L20 14'],
 speech:['Charla política','#e1b5ff','M3 4H21V16H10L5 21V16H3Z','M7 8H17 M7 12H14'],
 xampp:['Iniciar XAMPP','#ffb56e','M12 2L22 7V17L12 22L2 17V7Z','M10 7L17 12L10 17Z'],
 review:['Análisis crítico de IA','#a5ffd1','M9 3H15L20 8V13L16 17L21 20L19 22L14 18H9L4 13V8Z','M7 10L10 13L15 7 M10 15H14'],
 thor:['Martillo de Thor','#8fcaff','M2 5L5 2H15L18 6V11L15 13H12V21H8V13H4L2 10Z','M5 6H15 M5 9H15 M19 15H22V19H19Z'],
 cabled:['Cable de Packet Tracer','#72ddff','M3 3H11V10H9V14L12 17H16V13H22V21H13L6 16V10H3Z','M5 5V8 M8 5V8 M18 15V18 M20 15V18'],
 paralyzed:['Parálisis','#ffe483','M13 1L4 13H10L8 23L21 9H14L17 1Z','M12 5L8 11H13L11 18'],
 hindered:['Movimiento y ataques ralentizados','#f0b89b','M3 7H12L10 13L14 16H21V21H3Z','M5 10H9 M6 16H9 M14 19H19'],
 sai:['SAI','#ff847e','M4 6H17L20 9V19H3V7Z M9 3H14V6H9Z','M6 12H9L11 9L13 16L15 12H17'],
 disabled:['Habilidad inhabilitada','#ff929f','M4 4H20V20H4Z','M7 7L17 17 M17 7L7 17'],
 exam:['Evaluación práctica','#e1b4ff','M5 3H15L20 8V22H5Z','M8 8H12 M8 12H16 M8 16L10 18L15 14'],
 weakness:['Punto débil FOFA','#ffaf93','M10 2H14V5L19 8H22V16H19L14 19V22H10V19L5 16H2V8H5L10 5Z','M8 12H16 M12 8V16'],
 backup:['Copia de seguridad','#ffad9d','M3 5H18L21 8V21H3Z','M6 6V11H15V6 M9 15L6 17L9 19 M7 17H16'],
 relay:['Relé Man in the Middle','#8aeafa','M3 5H21V19H3Z M6 2H8V5H6Z M16 19H18V22H16Z','M6 9H16L13 6 M18 15H8L11 18'],
 perfectDash:['Contraataque de esquive perfecto','#b9efff','M5 4H11L17 12L11 20H5L11 12Z M15 4H19L23 12L19 20H15L20 12Z','M1 8H5 M1 16H5'],
 perfectBlock:['Contraataque de bloqueo perfecto','#fff0a5','M4 4H9L12 2L15 4H20V13L17 18L12 22L7 18L4 13Z','M12 6V16 M7 11H17'],
 ultimateCast:['Activación invulnerable','#fff5ac','M12 1L15 7L22 8L17 13L18 21L12 17L6 21L7 13L2 8L9 7Z','M12 6V15 M9 10H15'],
 shodanForm:['Transformación Shodan','#ff766e','M4 8L9 3H16L20 7V17L15 21H8L4 17Z','M8 12L12 7L16 12L12 17Z M8 12H16'],
 airChain:['Ventana de combo aéreo','#b1c8ff','M12 2L3 12H8V21H16V12H21Z','M8 10L12 6L16 10 M12 12V18'],
 prediction:['Siguiente token','#91ffbf','M12 2L22 7V17L12 22L2 17V7Z','M7 8L10 12L7 16 M12 16H17'],
 barrage:['Aluvión de tokens','#91ffbf','M3 5L8 3L12 7V12L8 15L3 12Z M12 12L17 9L21 12V18L17 21L12 17Z','M5 8H9 M15 14H19'],
 finisher:['Remate aéreo Shodan','#ff9a94','M2 16L17 2L21 5L6 19Z M5 20L21 10L23 14L8 23Z','M5 16L18 4 M9 20L20 13'],
};
const projectileArt={
 arsenalBlast:['#ffd184','M1 8H12L22 5L18 10L23 12L17 14L21 18L11 16H1L6 12Z','M7 12H17'],
 duoTurron:['#cd9a65','M2 7H22V17H2Z','M6 8V16 M18 8V16'],
 ray:['#c3a0ff','M1 15L8 8H13L16 3L23 8L17 16H11L7 21Z','M5 15L10 11H15L18 7'],
 missiles:['#ffaf86','M1 9L7 6L19 6L23 12L19 18H7L1 15L5 12Z','M8 9H17L20 12 M8 15H15'],
 erasmus:['#ffdfa9','M3 3L18 5L22 10L19 22L2 18Z','M7 7L16 9 M6 11L17 13 M5 15L13 17'],
 cable:['#81edff','M2 9H9V6H20V8H23V16H20V18H9V15H2Z','M12 9V15 M16 9V15 M20 10V14'],
 pink:['#ff98db','M2 10L5 6H17L22 8V14L17 17H5L2 14Z','M6 9H17 M5 13H9 M16 13H19'],
 token:['#8bffbf','M12 2L22 7V17L12 22L2 17V7Z','M7 8L10 12L7 16 M12 16H17'],
 reflected:['#89edff','M7 4L1 11L7 18V14H15L19 20L23 13L19 6L15 10H7Z','M6 12H18 M18 9L21 13L19 16'],
 bolt:['#81cfff','M1 15L9 5L13 10L18 3L23 10L15 19L11 14L5 22Z','M5 16L9 9L13 13L18 7'],
 orb:['#c196ff','M7 3H17L22 8V16L17 21H7L2 16V8Z','M6 10L10 6H15L18 9 M7 16L12 18L17 15'],
 seal:['#ffe39e','M4 3H18L21 6V18L18 21H4L2 18V6Z','M11 6L17 12L11 18L6 12Z M9 12H14'],
 'super-orb':['#efd1ff','M10 1H14L16 5L21 4L20 9L23 12L20 16L21 21L16 20L12 23L8 20L3 21L4 16L1 12L4 8L3 4L8 5Z','M12 6L18 12L12 18L6 12Z M9 12H15'],
 'super-bolt':['#b3efff','M1 8H8L13 1L15 8H21L23 12L21 16H15L10 23L8 16H1L4 12Z','M6 12H20 M11 9L14 5 M11 15L10 18'],
 'super-seal':['#fff5b9','M9 1H15L17 5L21 3L23 8L20 11L23 16L21 21L16 20L13 23L8 20L3 21L1 16L4 12L1 8L3 3L8 5Z','M6 6H18V18H6Z M8 12L12 8L16 12L12 16Z'],
};
function combatSpriteUrl(color,shape,detail){
 const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" shape-rendering="crispEdges">'+
  '<path fill="'+color+'" stroke="#121329" stroke-width="1.25" d="'+shape+'"/>'+
  '<path fill="none" stroke="#26233c" stroke-width="1.5" stroke-linecap="square" d="'+detail+'"/>'+
  '</svg>';
 return 'data:image/svg+xml,'+encodeURIComponent(svg);
}
const generatedCombatArt=__COMBAT_ART__;
const statusSpriteUrls=Object.fromEntries(Object.entries(statusArt).map(([id,[,color,shape,detail]])=>[id,generatedCombatArt["status-"+id]??combatSpriteUrl(color,shape,detail)]));
const projectileSpriteUrls=Object.fromEntries(Object.entries(projectileArt).map(([id,art])=>[id,generatedCombatArt["projectile-"+id]??combatSpriteUrl(...art)]));
function drawCombatSprite(url,x,y,width,height=width){
 const sprite=characterImage(url);
 if(!sprite.complete||!sprite.naturalWidth)return false;
 const smoothing=ctx.imageSmoothingEnabled;
 ctx.imageSmoothingEnabled=false;
 ctx.drawImage(sprite,Math.round(x-width/2),Math.round(y-height/2),Math.round(width),Math.round(height));
 ctx.imageSmoothingEnabled=smoothing;
 return true;
}

const generatedSkillIcons={
 sande:'status-sande',debug:'status-debug',relay:'object-relay',backup:'status-backup',
 query:'status-weakness',cidan:'skill-cidan',speech:'skill-speech',ray:'projectile-ray',
 missiles:'projectile-missiles',erasmus:'skill-erasmus',cable:'projectile-cable',
 stomp:'skill-stomp',cut:'skill-cut',error:'skill-error',exam:'status-exam',
 punch255:'skill-punch255',xampp:'status-xampp',database:'object-database',fan:'object-fan',
 maintenance:'skill-maintenance',pink:'projectile-pink',prompting:'skill-prompting',
 review:'object-review',flash:'skill-flash',duoTurron:'projectile-duoTurron'
};
