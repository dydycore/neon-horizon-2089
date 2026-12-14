// Public movement observations only. No access to private or unseen room activity.
const titles={closure:'Attend l’ouverture · lieu encore fermé',pause:'Pause assise observée',door:'Entrée obstruée',queue:'Attend que le passage se libère',traffic:'Trajet ralenti par un obstacle signalé',
  loop:'Allers-retours répétés récemment · à vérifier',stalledWalk:'Marche sur place depuis au moins 20 s · cause inconnue',still:'Immobile depuis au moins 20 s · cause inconnue'};
export function createObserverMobility(){
 const states=new Map();
 let previousTrackTime=null;
 function sample(at,minute,people,locate,{suspended=false}={}){
  if(!Number.isFinite(at)||suspended||previousTrackTime!==null&&(at<previousTrackTime||at-previousTrackTime>1)){
   states.clear();previousTrackTime=null;if(suspended||!Number.isFinite(at))return;
  }
  previousTrackTime=at;
  for(const n of people){
   const v=locate(n);
   if(v?.kind!=='street'||!v.position||!Number.isFinite(v.position.x)||!Number.isFinite(v.position.z)){
    states.delete(n.id);continue;
   }
   const kind=v.waitReason==='venue-closed'&&v.closedAppointment?'closure':v.waitReason==='blocked'?'door':v.waitReason==='queue'?'queue':v.routeObstructed===true?'traffic':v.walking?'walking':v.benchSeated?'pause':'still';
   const route=n.plan?.key||null,site=kind==='closure'?v.closedAppointment.label:v.publicArea?.label??'Dans la rue';
   const p=states.get(n.id),a=(p?.route===route&&p?.site===site)?p:null;
   const distance=(x,y)=>Math.hypot(x.x-y.x,x.z-y.z);
   const held=a&&a.kind===kind&&distance(a.anchor,v.position)<.5;
   let trail=a?.trail.filter(x=>at-x.at<=35)||[],stepped=false;
   // Changes of activity without evidence of meaningful displacement aren't proof of a loop.
   if(kind!=='walking'||!a||a.kind!=='walking')trail=[];
   else if(trail.length===0||distance(trail.at(-1),v.position)>=1){
    trail=[...trail,{...v.position,at}].slice(-20);stepped=true;
   }
   // A-B-A-B-A with both points separated is a narrow signal of physical backtracking.
   const t=trail.slice(-5),loop=!!(stepped&&route&&t.length===5&&distance(t[0],t[1])>=1&&
    distance(t[0],t[2])<.45&&distance(t[0],t[4])<.45&&distance(t[1],t[3])<.45);
   states.set(n.id,{kind,site,route,anchor:held?a.anchor:{...v.position},since:held?a.since:at,at,minute,trail,loopAt:loop?at:a?.loopAt});
  }
 }
 function rows(){
  return [...states].flatMap(([id,s])=>{
   const heldSeconds=s.at-s.since;
   // The walk animation alone isn't confirmation that a resident is making progress.
   const k=['walking','still'].includes(s.kind)&&s.at-(s.loopAt??-Infinity)<=15?'loop':
     s.kind==='walking'&&heldSeconds>=20?'stalledWalk':s.kind;
   if(!Object.hasOwn(titles,k)||k==='still'&&s.at-s.since<20)return [];
   return [{id,label:titles[k],place:s.site,minute:Math.floor(s.minute)}];
  });
 }
 return {sample,rows};
}
