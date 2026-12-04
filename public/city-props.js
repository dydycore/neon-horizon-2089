import {layoutAccessIssue} from './room-layout.js';
// Trays sit on the authored tables. One auxiliary table moves only after
// testing its complete floor sweep against the room, protected aisle and people.
const definitions=Object.freeze([
 Object.freeze({id:'cafe-tray',venueId:'cafe',label:'plateau bleu',x:4.2,y:.91,z:3.97,offset:.46,width:.30,depth:.24,
  color:Object.freeze([.16,.71,.92]),detail:Object.freeze([.74,.96,1]),
  ask:['Tu peux me faire glisser le plateau bleu? On a besoin de place pour les tasses.','Les tasses prennent toute la place. Tu peux rapprocher le plateau bleu?'],
  reply:['Oui, je le fais glisser sur le bord libre. Fais attention à la tasse.','Je le fais glisser, pas besoin de soulever les tasses.'],
  close:'Merci. Je peux poser ma tasse ici, maintenant.'}),
 Object.freeze({id:'cantine-tray',venueId:'cantine',label:'plateau orange',x:5.3,y:.795,z:4.24,offset:.52,width:.42,depth:.36,
  color:Object.freeze([.98,.49,.14]),detail:Object.freeze([1,.84,.51]),
  ask:['On manque de place pour le prochain service. Tu peux décaler le plateau orange?','Ah, ça bloque l’espace entre les bols. On décale le plateau orange?'],
  reply:['Je le fais glisser vers le bord. Le centre sera libre pour les bols.','D’accord. Je le fais passer sur le côté, sans toucher aux assiettes.'],
  close:'C’est mieux. Je laisse le centre libre pour la suite.'}),
 // Between the authored chair approaches and the public waiting row at z=4.
 // Keep its persistent ID and side, while reserving a genuinely clear sweep.
 Object.freeze({id:'cafe-side-table',kind:'table',venueId:'cafe',label:'table d’appoint',x:2.35,y:.76,z:3.2,offset:.35,width:.86,depth:.72,
  color:Object.freeze([.38,.29,.20]),detail:Object.freeze([.12,.24,.27]),
  ask:['On décale la petite table? Ce sera plus pratique pour les tasses.','Tu veux bien m’aider à faire un peu de place autour de la table d’appoint?'],
  reply:['Attends, je vérifie que personne n’est sur le passage avant de la pousser.','Je regarde si le trajet est dégagé avant de la déplacer.'],
  close:'C’est bon, on a déplacé la table et le passage est resté libre.'})
]);
const byId=new Map(definitions.map(d=>[d.id,d]));
const byVenue=id=>definitions.filter(d=>d.venueId===id);
const MAX_MINUTE=1e8,COOLDOWN=150,SLIDE=1.4;
const validMinute=m=>Number.isFinite(m)&&m>=0&&m<=MAX_MINUTE;
const stamp=m=>Math.max(0,Math.floor(m));
const getKeys=o=>o&&typeof o==='object'&&!Array.isArray(o)?Object.keys(o).sort().join(','):'';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const compatible=new Set(['meal','social','leisure','errand','work']);
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const point=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.z);
const overlaps=(a,b,pad=0)=>Math.abs(a.x-b.x)<(a.w+b.w)/2+pad&&Math.abs(a.z-b.z)<(a.d+b.d)/2+pad;
const hasBody=(p,rect,radius=.33)=>Math.abs(p.x-rect.x)<rect.w/2+radius&&Math.abs(p.z-rect.z)<rect.d/2+radius;
const footprint=(d,side)=>({id:d.id,x:d.x+d.offset*side,z:d.z,w:d.width,d:d.depth,h:d.y+.05});
const swept=d=>({id:d.id+'-sweep',x:d.x,z:d.z,w:d.width+2*d.offset,d:d.depth,h:d.y+.05});
function tableStructure(d,{current,room}={}){
 if(room?.type!=='venue'||room.buildingId!==current?.buildingId||room.venueId!==d.venueId||
  !Number.isFinite(room.width)||!Number.isFinite(room.depth)||!Array.isArray(room.colliders)||
  !point(room.spawn)||!point(room.exit))return 'Il manque la géométrie du lieu ou la position des gens.';
 const span=swept(d);
 if(Math.abs(span.x)+span.w/2+.30>=room.width/2||Math.abs(span.z)+span.d/2+.30>=room.depth/2)return 'La table sortirait de l’espace utilisable.';
 const cx=(room.spawn.x+room.exit.x)/2;
 if(Math.abs(span.x-cx)<span.w/2+Math.max(1.15,Math.abs(room.spawn.x-room.exit.x)/2+.65)||
  hasBody(room.spawn,span,.75)||hasBody(room.exit,span,.75))return 'La table réduirait le passage principal ou bloquerait l’accès à la porte.';
 const fixed=room.colliders.filter(c=>c.id!==d.id&&c.id!==d.id+'-sweep');
 if(fixed.some(c=>overlaps(span,c,.11)))return 'Le trajet ou la destination touche un mur ou un meuble.';
 return layoutAccessIssue({...room,colliders:fixed},[span]);
}
function tableSafety(n,d,side,{current,room,occupants,player}={}){
 const issue=tableStructure(d,{current,room});if(issue)return issue;
 if(!Array.isArray(occupants)||!point(player))return 'Il manque la géométrie du lieu ou la position des gens.';
 const start=footprint(d,side),span=swept(d);
 const fixed=room.colliders.filter(c=>c.id!==d.id&&c.id!==d.id+'-sweep');
 if(!eligibleResident(n)||distance(n,start)>1.65)return 'Impossible d’atteindre la table depuis la position actuelle.';
 const peers=occupants.filter(p=>p?.id!==n.id&&point(p));
 if([n,player,...peers].some(p=>hasBody(p,span)))return 'Une personne occupe une partie du trajet de la table.';
 // Try the nearest standing grip at the four faces. Check every 10 cm for
 // static obstruction so a local "nearby" resident cannot reach through a chair.
 const gap=.38,grips=[
  {x:start.x-start.w/2-gap,z:start.z},{x:start.x+start.w/2+gap,z:start.z},
  {x:start.x,z:start.z-start.d/2-gap},{x:start.x,z:start.z+start.d/2+gap}
 ].sort((a,b)=>distance(n,a)-distance(n,b));
 const reach=grips.some(g=>{
  const len=distance(n,g);if(len>1.25)return false;
  const steps=Math.max(1,Math.ceil(len/.10));
  for(let i=1;i<=steps;i++){
   const t=i/steps,p={x:n.x+(g.x-n.x)*t,z:n.z+(g.z-n.z)*t};
   if(hasBody(p,start,.28)||fixed.some(c=>hasBody(p,c,.28))||[player,...peers].some(q=>distance(p,q)<.59))return false;
  }
  return true;
 });
 return reach?null:'Aucune prise proche n’est accessible sans traverser un obstacle.';
}
function tabletopSupports(d,room){
 if(!room||!Array.isArray(room.colliders))return false;
 const span=swept(d);
 return room.colliders.some(c=>Math.abs(span.x-c.x)+span.w/2<=c.w/2-.02&&Math.abs(span.z-c.z)+span.d/2<=c.d/2-.02);
}
function eligibleResident(n){
 return !!(n?.id&&n.interior===true&&!n.walking&&!n.held&&!n.busy&&!n.sleeping&&
  !['arriving','leaving','entering','exiting'].includes(n.motionPhase)&&compatible.has(n.plan?.kind));
}
export function validateCityProps(saved){
 return getKeys(saved)==='moves,version'&&saved.version===1&&Array.isArray(saved.moves)&&saved.moves.length<=definitions.length&&
 new Set(saved.moves.map(r=>r?.id)).size===saved.moves.length&&saved.moves.every(r=>getKeys(r)==='id,minute,side'&&
  byId.has(r.id)&&Number.isInteger(r.minute)&&validMinute(r.minute)&&[1,-1].includes(r.side));
}
export function createCityProps({catalog,saved,onAction,onDecision,keepTablePlace}={}){
 const state=new Map(validateCityProps(saved)?saved.moves.map(r=>[r.id,{...r}]):[]);
 function support(current){
  if(current?.type!=='venue'||!current.buildingId||catalog?.venueBuilding?.[current.venueId]!==current.buildingId)return [];
  return byVenue(current.venueId);
 }
 function ready(d,minute){
  if(d.kind==='table'&&keepTablePlace?.())return false;
  const before=state.get(d.id),last=before?.minute;
  return last===undefined||minute-last>=COOLDOWN;
 }
 function scene(a,b,{current,minute,room,occupants,player}={}){
  const choices=support(current);if(!validMinute(minute)||a?.id===b?.id||!eligibleResident(a)||!eligibleResident(b)||distance(a,b)>3.45)return null;
  for(const d of [...choices].reverse()){
   const table=d.kind==='table';if(table&&(!room||!Array.isArray(occupants)||!point(player)))continue;
   const before=state.get(d.id),side=before?.side??-1,p=footprint(d,side);
   const [mover,requester]=distance(a,p)<=distance(b,p)?[a,b]:[b,a];
   if(!ready(d,minute)||distance(mover,p)>(table?1.65:2.15)||distance(requester,p)>2.5)continue;
   const variant=(stamp(minute/45)+mover.id.length)%2;
   const move=Object.freeze({propId:d.id,actorId:mover.id,from:side,to:-side,previous:before?.minute??null,proposed:stamp(minute)});
   return {moment:d.id+':'+(before?.minute??'depart'),reward:'prop',delta:1,move,
    lines:[
     {speakerId:requester.id,listenerId:mover.id,text:d.ask[variant]},
     {speakerId:mover.id,listenerId:requester.id,text:d.reply[variant]},
     {speakerId:requester.id,listenerId:mover.id,text:d.close}
    ]};
  }
  return null;
 }
 function interact(n,{current,minute,time,move,room,occupants,player}={}){
  const d=support(current).find(d=>d.id===move?.propId),row=d&&state.get(d.id),side=row?.side??-1;
  if(!validMinute(minute)||!move?.actorId)return null;
  const table=move.propId==='cafe-side-table';
  const failed=reason=>{
   if(table)onDecision?.({type:'move-table',status:'refused',accepted:false,npcId:move.actorId,propId:move.propId,venueId:'cafe',
    minute:stamp(minute),label:'Déplacement de la table refusé',note:reason,reason});
   return null;
  };
  if(!d||move.actorId!==n?.id)return failed('La personne ou la table n’est plus dans le lieu prévu.');
  if(move.from!==side||move.to!==-side||move.previous!==(row?.minute??null)||
     !Number.isInteger(move.proposed)||move.proposed<0||minute<move.proposed||minute-move.proposed>32||!ready(d,minute))
   return failed('La demande n’est plus valable à cet emplacement.');
  if(table){
   const reason=tableSafety(n,d,side,{current,room,occupants,player});if(reason)return failed(reason);
  }else if(!eligibleResident(n)||distance(n,footprint(d,side))>2.15||room&&!tabletopSupports(d,room))return null;
  state.set(d.id,{id:d.id,side:move.to,minute:stamp(minute),animationStart:minute,animationTime:Number.isFinite(time)?time:undefined});
  const event={type:table?'move-table':'move-prop',propId:d.id,venueId:d.venueId,npcId:n.id,minute:stamp(minute),
   label:table?'Déplace la table d’appoint':'Déplace le '+d.label,
   note:table?'Fait glisser la table d’appoint après avoir vérifié le passage et la destination.':'Fait glisser le '+d.label+' d’un bord à l’autre de la table.'};
  if(table)onDecision?.({...event,status:'accepted',accepted:true,reason:'Le trajet et la destination sont dégagés.'});
  onAction?.(event);return event;
 }
 function prepareRedesign({current,room,occupants=[],player,minute,time,check=false}={}){
  const d=support(current).find(d=>d.id==='cafe-side-table');
  if(!d||!validMinute(minute)||tableStructure(d,{current,room}))return {ok:false,reason:'layout'};
  if(check)return {ok:true};
  const before=state.get(d.id),move=before?.side!==1;
  if(move&&[...occupants,player].filter(point).some(p=>hasBody(p,swept(d),.39)))return {ok:false,reason:'busy'};
  if(move&&before?.animationTime!==undefined&&Number.isFinite(time)&&time-before.animationTime<2)return {ok:false,reason:'busy'};
  return {ok:true,install(){
   state.set(d.id,{id:d.id,side:1,minute:stamp(minute),...(move&&Number.isFinite(time)?{animationStart:minute,animationTime:time}:{})});
  }};
 }
 function visible(current,minute,time){
  return support(current).map(d=>{
   const row=state.get(d.id),side=d.kind==='table'&&keepTablePlace?.()?1:row?.side??-1,start=row?.animationStart;
   const duration=d.kind==='table'?3.4:SLIDE;
   const u=Number.isFinite(row?.animationTime)&&Number.isFinite(time)?clamp((time-row.animationTime)/(d.kind==='table'?2:1),0,1):
    start===undefined||!validMinute(minute)?1:clamp((minute-start)/duration,0,1);
   const ease=u*u*(3-2*u),position=side*(2*ease-1);
   const {id,kind,venueId,label,y,z,width,depth,color,detail}=d;
   return {id,kind,venueId,label,x:d.x+d.offset*position,y,z,width,depth,color,detail,side,moved:!!row,moving:u<1};
  });
 }
 function colliders(current,minute,time){
  return visible(current,minute,time).filter(p=>p.kind==='table').flatMap(p=>{
   const active={id:p.id,x:p.x,z:p.z,w:p.width,d:p.depth,h:p.y+.05};
   return p.moving?[active,swept(byId.get(p.id))]:[active];
  });
 }
 function draw(current,minute,{box,cylinder,time}={}){
  if(!box)return;
  for(const p of visible(current,minute,time)){
   const {x,y,z,width:w,depth:d,color,detail}=p;
   if(p.kind==='table'){
    box(x,y,z,w,.09,d,color);
    box(x,y-.06,z,w*.94,.055,d*.94,detail);
    for(const dx of [-1,1])for(const dz of [-1,1])box(x+dx*(w/2-.08),y/2,z+dz*(d/2-.07),.07,y-.05,.07,detail);
    box(x,.04,z,w*.73,.065,.04,detail);
    if(keepTablePlace?.())for(const q of [-1,1])for(const r of [-1,1])box(x+q*(w/2-.08),.025,z+r*(d/2-.07),.13,.04,.13,[.31,.69,.55],.24);
    continue;
   }
   box(x,y+.023,z,w,.04,d,color,.35);
   // Raised edges make the tray silhouette and motion visible even with low detail.
   for(const a of [-1,1]){
    box(x+a*(w/2-.012),y+.055,z,.022,.025,d,detail,.48);
    box(x,y+.055,z+a*(d/2-.012),w,.025,.022,detail,.48);
   }
   cylinder?.(x,y+.06,z,.056,.022,detail,.25,8);
  }
 }
 return Object.freeze({scene,interact,prepareRedesign,visible,draw,colliders,snapshot:()=>({version:1,moves:[...state.values()].map(({id,minute,side})=>({id,minute,side}))})});
}
