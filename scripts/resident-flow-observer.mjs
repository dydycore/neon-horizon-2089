import {resolveVisibleResidentActivity} from '../public/visible-resident-activity.js';
const round=x=>Math.round(x*100)/100;
const point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z)?{x:round(p.x),z:round(p.z)}:null;
const same=(a,b)=>a&&b&&Math.hypot(a.x-b.x,a.z-b.z)<.20;
// The route destination is not a witness of presence. A departing body can
// still be rendered in the old venue; a missing body does not occupy the street.
export function observedResidentPlace(v,n){
 if(!v?.actor)return null;
 if(v.room)return v.room.type==='apartment'?'logement':v.room.venueId||null;
 return v.actor.observedResonance?.spaceId||(v.outdoorArea&&n.plan?.pocketPark)||'rue';
}
function classify(n,{actor:a,room,phase,outdoorArea,construction}={}){
 const plan=n.plan;
 if(!plan)return {kind:'unverified',label:'aucun programme'};
 if(['rest','sleep','hygiene'].includes(plan.kind))return {kind:'private',label:plan.kind};
 if(!a)return {kind:'unverified',label:'corps non observé'};
 const action=resolveVisibleResidentActivity(a,{indoors:!!room,venueId:room?.venueId,stations:room?.activityStations,outdoorArea,construction});
 if(a.walking)return {kind:'walking',label:action?.label};
 if(a.held||a.conversationGesture)return {kind:'interaction',label:action?.label};
 if(a.physicalAccessBlocked)return {kind:'blocked-entry',label:action?.label};
 if(a.motionQueued||a.streetWaiting||a.waitingForWorkstation||phase==='deferred'||phase==='queued-exit')
  return {kind:a.waitingForWorkstation?'blocked-workstation':'blocked-traffic',label:action?.label};
 if((n.route?.length&&n.trafficWait>.45)||(n.route?.length&&!room&&phase==='street'))
  return {kind:'blocked-route',label:action?.label};
 if(a.motionPhase==='arriving'||a.motionPhase==='settling'||a.motionPhase==='leaving'||a.motionPhase==='moving')
  return {kind:'transition',label:action?.label};
 if(a.activityStationId&&action&&action.pose!=='idle'&&(plan.kind==='work'||action?.label==='Vérifie les commandes d’une laveuse'))return {kind:'station',label:action.label};
 if(plan.kind==='meal'){
  if(action?.servedWithoutSeat)return {kind:'served-without-seat',label:action.label};
  if(action?.label==='Termine sa pause au comptoir')return {kind:'seated',label:action.label};
  return {kind:['eat','sit-eat'].includes(action?.pose)?'meal':'unserved-meal',label:action?.label};
 }
 if(action?.archiveViewing||action?.constructionStep||action?.materialDepot||action?.electronicsDisplay||action?.pose==='drink-water')return {kind:'purposeful',label:action.label};
 if(action?.pose?.startsWith('sit-')&&a.activityStationId||a.seatId&&a.activityPose==='sit-social')return {kind:'seated',label:action?.label};
 if(room?.type==='apartment'&&room.residentId===n.id&&['home-project','home-clean','home-tidy'].includes(action?.pose)&&
    room.activityStations?.some(s=>s.id===a.activityStationId&&Math.hypot(s.x-a.x,s.z-a.z)<.30))return {kind:'purposeful',label:action.label};
 if(plan.communityWorkstation&&a.motionPhase==='active'&&room?.venueId===plan.place&&room.activityStations?.some(s=>
   s.id===a.activityStationId&&s.communityWorkstation===plan.communityWorkstation&&s.actorId===n.id&&
   s.pose===action?.pose&&Math.hypot(s.x-a.x,s.z-a.z)<.30))return {kind:'purposeful',label:action.label};
 if(action?.gymWarmup||action?.confirmedLookout||a.observedLeisure||a.observedResonance||a.publicLookout||a.outdoorWork&&action?.gesture==='survey')return {kind:'purposeful',label:action?.label};
 if(plan.kind==='work')return {kind:'unproved-work',label:action?.label};
 return {kind:'idle',label:action?.label};
}
export function createCityStreetActivityObserver({thresholdSeconds=20}={}){
 const residents=new Map(),rooms=new Map(),episodes=new Map(),finished=[];
 const count=(o,k)=>{o[k]=(o[k]||0)+1;};
 const uncertain=new Set(['blocked-entry','blocked-workstation','blocked-traffic','blocked-route','unproved-work','unserved-meal','served-without-seat','idle','unverified','transition']);
 let total=0,resumeMinute=null,unlocatedSamples=0;
 function flush(id){
  const e=episodes.get(id);episodes.delete(id);
  if(e&&e.seconds>=thresholdSeconds)finished.push({...e,seconds:round(e.seconds)});
 }
 function sample({seconds,minute,residents:people,visible}){
  total++;
  const frames=new Map();
  for(const n of people){
   let rec=residents.get(n.id);
   if(!rec){rec={id:n.id,name:n.name,places:new Set(),tallies:{}};residents.set(n.id,rec);}
   const v=visible.get(n.id),place=observedResidentPlace(v,n);
   const c=classify(n,v);count(rec.tallies,c.kind);
   if(place)rec.places.add(place);
   else if(c.kind!=='private')unlocatedSamples++;
   if(place&&place!=='logement'){
    const rows=frames.get(place)||[];rows.push({id:n.id,kind:c.kind});frames.set(place,rows);
   }
   const pos=point(v?.actor||n),prev=episodes.get(n.id);
   if(!uncertain.has(c.kind)){flush(n.id);continue;}
   if(prev&&prev.kind===c.kind&&prev.planKey===n.plan?.key&&prev.actualPlace===place&&same(prev.position,pos)){
    prev.seconds+=seconds;prev.endMinute=round(minute);
   }else{
    flush(n.id);episodes.set(n.id,{id:n.id,name:n.name,kind:c.kind,actualPlace:place,destination:n.plan?.place??null,
     planKind:n.plan?.kind,planKey:n.plan?.key,planLabel:n.plan?.label,visibleLabel:c.label,position:pos,startMinute:round(minute),endMinute:round(minute),seconds});
   }
  }
  for(const [id,here] of frames){
   const r=rooms.get(id)||{id,peak:0,peakAt:null,peakActors:[],tallies:{},peakUnconfirmed:0,peakUnconfirmedAt:null,peakUnconfirmedActors:[]};
   const notDoing=here.filter(x=>uncertain.has(x.kind)&&x.kind!=='transition');
   if(here.length>r.peak){r.peak=here.length;r.peakAt=round(minute);r.peakActors=here.map(x=>x.id);}
   if(notDoing.length>r.peakUnconfirmed){r.peakUnconfirmed=notDoing.length;r.peakUnconfirmedAt=round(minute);r.peakUnconfirmedActors=notDoing;}
   for(const x of here)count(r.tallies,x.kind);
   rooms.set(id,r);
  }
 }
 return {sample,breakAtReload(minute){for(const id of episodes.keys())flush(id);resumeMinute=round(minute);},report(){
  for(const id of episodes.keys())flush(id);
  return {samples:total,resumeMinute,unlocatedSamples,residents:[...residents.values()].map(n=>({...n,places:[...n.places].sort()})),
   places:[...rooms.values()].sort((a,b)=>a.id.localeCompare(b.id)),episodes:finished.sort((a,b)=>b.seconds-a.seconds)};
 }};
}
