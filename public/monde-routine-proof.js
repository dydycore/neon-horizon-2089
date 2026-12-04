// CAL-04 / ACT-01: explain observable progress independently of a forecast.
// A canonical ground anchor is NOT proof of entering a room, taking a
// workstation, completing work, eating, or keeping an appointment.
const MAX_ANCHOR_GAP=.12;
const ID=/^[a-z0-9][a-z0-9_-]{0,63}$/;
const point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z);
const portalQueue=new Set(['queued-exit','queued-entry','deferred']);
const doorTransit=new Set(['leaving','arriving','entering']);
const hasPhase=(n,set)=>set.has(n.motionPhase)||set.has(n.streetTransitionPhase);
export function routineEvidence(n) {
 const plan=n?.plan;
 const place=plan?.kind==='rest'?'home':plan?.place;
 if(typeof place!=='string'||!ID.test(place)||typeof plan?.key!=='string'||!plan.key) return {state:'unknown',place:null};
 // Holds can preserve an unfinished route (and its old traffic counters).
 if(n.held) return {state:'engaged',place};
 if(hasPhase(n,portalQueue)) return {state:'queued',place};
 if(n.walking===true||Array.isArray(n.route)&&n.route.length||hasPhase(n,doorTransit)) {
   const blocked=Number.isFinite(n.trafficWait)&&n.trafficWait>.35&&!hasPhase(n,doorTransit);
   return {state:blocked?'traffic':'traveling',place};
 }
 if(n.motionQueued) return {state:'waiting',place};
 if(point(n)&&point(n.destination)&&Math.hypot(n.x-n.destination.x,n.z-n.destination.z)<=MAX_ANCHOR_GAP)
   return {state:'anchor_reached',place};
 return {state:'planned',place};
}

export function formatRoutineEvidence(result,placeName=x=>x) {
 const destination=result?.place?(result.place==='home'?'chez soi':String(placeName(result.place)||result.place)):null;
 const target=destination?' · Destination : '+destination:'';
 switch(result?.state) {
  case 'engaged': return 'Déplacement suspendu. Son activité prévue n’est pas confirmée'+target+'.';
  case 'queued': return 'En file ou en attente d’accès'+target+'.';
  case 'traffic': return 'En route, ralenti par la circulation'+target+'.';
  case 'traveling': return 'Trajet en cours'+target+'.';
  case 'waiting': return 'En attente, arrivée non confirmée'+target+'.';
  case 'anchor_reached': return 'Point d’arrivée atteint'+target+'. L’activité elle-même n’est pas confirmée par ce trajet.';
  case 'planned': return 'Activité prévue, arrivée non confirmée'+target+'.';
  default: return 'Aucune destination confirmée.';
 }
}
