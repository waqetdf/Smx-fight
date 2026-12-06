const cableMoves={
 light1:{name:'Latigazo horizontal',path:'horizontal',range:184,height:113,damage:7,start:13,link:22,end:31,pose:[4,3,5,7]},
 light2:{name:'Latigazo vertical',path:'vertical',range:197,height:79,damage:8,start:14,link:24,end:34,pose:[2,1,5,7]},
 light3:{name:'Giro circular ofensivo',path:'circle',range:218,height:106,damage:3.3,start:18,link:34,end:45,pose:[4,2,6,7]},
 light4:{name:'Lanzamiento largo',path:'long',range:340,height:119,damage:11,start:19,link:30,end:42,pose:[4,3,6,7]},
 light5:{name:'Barrido bajo',path:'low',range:265,height:38,damage:10,start:16,link:28,end:38,pose:[4,7,5,7]},
 heavy1:{name:'Látigo serpenteante',path:'snake',range:240,height:92,damage:12,start:21,link:33,end:44,pose:[4,3,5,7]},
 heavy2:{name:'Cable en forma de ocho',path:'eight',range:248,height:108,damage:13,start:25,link:36,end:49,pose:[4,2,6,7]},
 heavy3:{name:'Rebote elástico',path:'rebound',range:264,height:122,damage:15,start:23,link:39,end:51,pose:[4,1,5,7]},
 heavy4:{name:'Estela incandescente',path:'ember',range:330,height:107,damage:19,start:27,link:40,end:57,pose:[2,1,6,7]},
};
const cableLength=392,cableTurn=Math.PI*2;
const cableBodyHeight=53.36;
const cableClipMoves=Object.keys(cableMoves);
function cableInput(type,relative){
 return type==='light'?(relative<0?'light2':relative>0?'light4':'light1'):
  relative<0?'light5':relative>0?'heavy1':'light3';
}
function cableRest(age,plane){
 const angle=age*cableTurn/24;
 const weight=clamp(plane,0,1);
 return [(-4+Math.cos(angle)*(70+36*weight)),(-115-112*weight)+Math.sin(angle)*(75-53*weight)];
}
function cablePath(path,p,x,y){
 const swing=Math.sin(p*Math.PI), turn=p*cableTurn;
 switch(path){
  case 'vertical':return [x*(.22+.78*easeOut(p)),y-196*swing];
  case 'circle':return [35+(x-35)*(.44+.56*p)*Math.cos(2*turn),y-82*Math.sin(2*turn)];
  case 'long':return [x*p**2.5-111*swing,y-30*swing];
  case 'low':return [x*p-90*swing,Math.min(-19,y+53*swing)];
  case 'snake':return [x*p-54*swing,y+43*Math.sin(turn*2)*swing];
  case 'eight':return [x*p+99*Math.sin(turn)*swing,y-129*Math.sin(turn*2)*swing];
  case 'rebound':return [x*p-142*swing,y+71*swing*Math.cos(turn)];
  case 'ember':return [x*p-118*swing,y-164*swing];
  default:return [x*p-104*swing,y+17*Math.sin(turn)*swing];
 }
}
function cableAttackTip(data,time,phase,from,plane){
 const move=cableMoves[data.solderMove];
 const path=move?.path??(data.landing?'vertical':'ember');
 const {start,end}=data, x=data.range-26,y=-data.height;
 let result;
 if(time<start){
  const progress=clamp(time/start,0,1);
  result=cablePath(path,progress,x,y);
  const entry=clamp(time/Math.min(10,start*.6),0,1);
  const ease=entry*entry*(3-2*entry);
  const initial=from??cableRest(phase,plane);
  result=[initial[0]+(result[0]-initial[0])*ease,initial[1]+(result[1]-initial[1])*ease];
 }else if(path==='circle'&&time<=start+10){
  const angle=(time-start)*cableTurn/5;
  result=[35+(x-35)*Math.cos(angle),y-70*Math.sin(angle)];
 }else{
  const settle=path==='circle'?10:path==='long'?5:0;
  const r=clamp((time-start-settle)/Math.max(1,end-start-settle),0,1);
  const ease=r*r*(3-2*r);
  const target=cableRest(phase,plane);
  const rebound=path==='rebound'?Math.sin(r*cableTurn)*72*(1-r):0;
  result=[x+(target[0]-x)*ease-rebound,y+(target[1]-y)*ease+rebound*.64];
 }
 result[1]=Math.min(-12,result[1]);
 return result;
}
function cableFrame(p,a,pose,time,plane){
 const motion=p.f.solderBodies;
 let id;
 if(a?.data.solderMove){
  const phases=cableMoves[a.data.solderMove]?.pose??(a.data.landing?[16,18,19,17]:[4,2,6,7]);
  const t=time/a.data.start;
  id=t<.21?phases[0]:t<.67?phases[1]:time<a.data.start+6?phases[2]:phases[3];
 }else if(p.dodge)id=pose===15?14:7;
 else if(p.y<0)id=p.vy<1?16:17;
 else if(p.flash)id=15;
 else{
  const stride=fighterWalks[p.id].forward.indexOf(pose);
  id=stride>=0?8+stride:plane>.72?2:plane>.38?1:4;
 }
 return motion[id];
}
function cableIdleTip(p,phase,plane){
 const rest=cableRest(phase,plane);
 const reset=p.cableReturn;
 if(!reset||phase-reset.at>=10)return rest;
 const ease=easeOut(clamp((phase-reset.at)/10,0,1));
 return reset.tip.map((point,i)=>point+(rest[i]-point)*ease);
}
function cableMotion(p,attack,pose,blend){
 const phase=match.age+blend-1;
 const plane=clamp((p.cablePlane??0)+(blend-1)*(p.cablePlaneDelta??0),0,1);
 const time=attack?clamp(attack.t+blend-1,0,attack.data.end):0;
 const from=attack?.cableFrom;
 const body=cableFrame(p,attack,pose,time,plane);
 const tip=attack?.data.solderMove?cableAttackTip(attack.data,time,phase,from,plane):cableIdleTip(p,phase,plane);
 return {...body,solder:true,held:!attack?.data.solderMove,windup:0,recovery:0,time,phase,plane,tip};
}
function authoredCableMotion(p,attack,pose,blend){
 const motion=cableMotion(p,attack,pose,blend);
 const clips=p.f.solderAuthored;
 if(!clips)return motion;
 const {time,phase,plane}=motion;
 let clip,index;
 if(attack?.data.solderMove){
  const {start,end,solderMove}=attack.data;
  clip=clips[solderMove];
  if(!clip||attack.cableFrom&&time<Math.min(10,start*.6))return motion;
  index=time<start?Math.floor(time/start*clip.impact):
   clip.impact+Math.round((clip.frames.length-1-clip.impact)*clamp((time-start)/(end-start),0,1));
 }else if(!attack&&!p.walk&&!p.dodge&&!p.flash&&!p.y){
  if(p.cableReturn&&phase-p.cableReturn.at<10)return motion;
  const delta=p.cablePlaneDelta??0;
  clip=clips[delta>0&&plane<1?'raise':delta<0&&plane>0?'lower':plane>.5?'overhead':'side'];
  if(!clip)return motion;
  const transition=delta&&plane>0&&plane<1;
  const progress=transition?(delta>0?plane:1-plane):((phase%24+24)%24)/24;
  index=transition?Math.round(progress*(clip.frames.length-1)):Math.floor(progress*clip.frames.length);
 }
 const frame=clip?.frames[index];
 if(!frame)return motion;
 const art=characterImage(frame.src);
 if(!art.complete||!art.naturalWidth)return motion;
 return {...motion,...frame,bakedCable:true};
}
function cableGeometry(p,attack,pose,blend){
 const motion=cableMotion(p,attack,pose,blend);
 const scale=cableBodyHeight/motion.headHeight;
 const w=Math.round(motion.width*scale), h=Math.round(motion.height*scale);
 const hx=-Math.round(w*motion.anchor)+motion.grip[0]*w,hy=-h+motion.grip[1]*h;
 let [x,y]=motion.tip;
 const distance=Math.hypot(x-hx,y-hy);
 if(distance>cableLength-8){
  x=hx+(x-hx)*(cableLength-8)/distance;
  y=hy+(y-hy)*(cableLength-8)/distance;
 }
 const path=cableMoves[attack?.data.solderMove]?.path;
 const time=motion.time,phase=motion.phase;
 const charge=attack?time/attack.data.start:0;
 const sag=path==='vertical'?53*(1-clamp((charge-.62)*2.65,0,1)):
  path==='long'?10:path==='low'?13:motion.held?13:26;
 const waves=path==='snake'?2.4:path==='eight'?1.5:1;
 const shape=amplitude=>{
  const points=[[hx,hy]];
  let length=0;
  for(let i=1;i<=16;i++){
   const t=i/16,env=Math.sin(Math.PI*t);
   const wobble=Math.sin(t*cableTurn*waves-(motion.held?phase*.28:charge*11))*sag;
   const py=hy+(y-hy)*t+env*(path==='vertical'?sag:wobble+sag*.35)*amplitude;
   const q=[hx+(x-hx)*t,Math.min(p.y?-6:-7,py)];
   const last=points[i-1];
   length+=Math.hypot(q[0]-last[0],q[1]-last[1]);
   points.push(q);
  }
  return {points,length};
 };
 let curve=shape(1);
 if(curve.length>cableLength){
  let low=0,high=1;
  for(let step=0;step<7;step++){
   const mid=(low+high)/2, candidate=shape(mid);
   if(candidate.length>cableLength)high=mid;
   else{curve=candidate;low=mid}
  }
 }
 const reserve=Math.max(0,cableLength-curve.length);
 const coils=[];
 // Three contacting loops store the slack beside the grip.
 for(let loop=0;loop<3;loop++){
  const radius=reserve*[.26,.33,.41][loop]/(24*Math.sin(Math.PI/24)*2);
  const points=[];
  for(let i=0;i<=24;i++){
   const angle=i*cableTurn/24;
   points.push([hx+Math.sin(angle)*radius,hy+(Math.cos(angle)-1)*radius]);
  }
  if(radius>.7)coils.push(points);
 }
 const prior=curve.points.at(-2);
 const angle=Math.atan2(y-prior[1],x-prior[0]);
 return {motion,curve:curve.points,coils,x,y,angle,path,rear:x<hx};
}
function cableHits(p,q,a){
 const {curve}=cableGeometry(p,a,0,1);
 const target=(q.x-p.x)*p.face,dy=q.y-p.y;
 const left=Math.max(0,target-33),right=target+33,top=dy-181,bottom=dy-10;
 for(let i=1;i<curve.length;i++){
  const [x0,y0]=curve[i-1],[x1,y1]=curve[i];
  const dx=x1-x0;
  if(Math.max(x0,x1)<left||Math.min(x0,x1)>right)continue;
  const first=dx?clamp((left-x0)/dx,0,1):0,last=dx?clamp((right-x0)/dx,0,1):1;
  const lo=y0+(y1-y0)*Math.min(first,last),hi=y0+(y1-y0)*Math.max(first,last);
  if(Math.max(lo,hi)>=top&&Math.min(lo,hi)<=bottom)return true;
 }
 return false;
}
function cablePreviousTip(p){
 const a=p.attack;
 return a?.data.solderMove?cableAttackTip(a.data,a.t,match.age,a.cableFrom,p.cablePlane??0):
  cableIdleTip(p,match.age,p.cablePlane??0);
}
function advanceCablePlane(p){
 const plane=p.cablePlane??0,target=p.guard?1:0;
 const delta=clamp(target-plane,-1/12,1/12);
 p.cablePlaneDelta=delta;p.cablePlane=plane+delta;
}
function paintCable(p,a,geometry,rear){
 if(geometry.rear!==rear)return;
 const {curve,coils,motion,x,y,angle,path}=geometry;
 const trail=[];
 const fiery=path==='ember';
 const color=fiery?'#ffc65c':'#ff8c24';
 if(a?.data.solderMove){
  for(let i=0;i<5;i++){
   const age=i*1.3;
   trail.push(cableAttackTip(a.data,Math.max(0,motion.time-age),motion.phase-age,a.cableFrom,motion.plane));
  }
 }else for(let i=0;i<5;i++)trail.push(cableRest(motion.phase-i*1.35,motion.plane));
 ctx.save();
 for(let i=1;i<trail.length;i++){
  ctx.globalAlpha=(1-i/trail.length)*(fiery?.88:.51);
  line([trail[i],trail[i-1]],fiery?'#d83b20':'#c45a18',fiery?7:4);
  line([trail[i],trail[i-1]],color,2);
 }
 ctx.globalAlpha=1;
 for(const points of [...coils,curve]){
  line(points,'#181720',7);
  line(points,'#5e626a',2.4);
 }
 if(path==='low'&&motion.time>=a.data.start-2&&motion.time<=a.data.start+5){
  ctx.fillStyle='#be8959';
  for(let i=0;i<5;i++)ctx.fillRect(Math.round(x-i*11),Math.round(y+6+i%3*3),3,2);
 }
 if(fiery){
  ctx.fillStyle='#fff0c2';
  for(let i=1;i<5;i++)ctx.fillRect(Math.round(trail[i][0]+i*3),Math.round(trail[i][1]-i*3),3,2);
 }
 const tool=characterImage(p.f.solderHead);
 if(tool.complete&&tool.naturalWidth){
  ctx.translate(Math.round(x),Math.round(y));ctx.rotate(angle);
  const h=38*tool.naturalHeight/tool.naturalWidth;
  ctx.drawImage(tool,0,-h/2,38,h);
 }
 ctx.restore();
}
