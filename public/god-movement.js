// Finite, read-only observation of the canonical street walkers.
// Placement, routes, dialogue, and saves remain owned by the simulation.
const MIN_SAMPLE=.25;
const MAX_GAP=1.5;
const HOLD_SECONDS=7;
const MIN_PROGRESS=.20;
const RETRY_GAP_SECONDS=6;
const MAX_RESIDENTS=256;
const WAIT_PHASES=new Set(['inside','active','deferred','queued-entry','queued-exit','settling']);
const finitePoint=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z);
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const destinationOf=n=>finitePoint(n.destination)?n.destination:n.route?.at(-1);
const sameDestination=(a,b)=>finitePoint(a)&&finitePoint(b)&&distance(a,b)<.02;

// motionQueued is also used for some rendering-only recovery states. This
// module takes canonical walkers, and errs on the side of not diagnosing an
// ambiguous presentation queue.
export function classifyGodMovement(n) {
 if (!finitePoint(n) || typeof n.id!=='string' || !n.id) return 'unknown';
 if (n.held||n.heldInterior||n.motionQueued||WAIT_PHASES.has(n.motionPhase)||WAIT_PHASES.has(n.streetTransitionPhase)) return 'waiting';
 if (n.walking!==true||!Array.isArray(n.route)||!n.route.length||!finitePoint(n.route[0])) return 'stationary';
 const goal=destinationOf(n);
 if (!finitePoint(goal)||distance(n,goal)<.12) return 'stationary';
 if (Number.isFinite(n.trafficWait)&&n.trafficWait>=.35) return 'obstructed';
 if (Number.isFinite(n.detourCooldown)&&n.detourCooldown>0) return 'detouring';
 return 'in-motion';
}

export function createGodMovementMonitor() {
 const watched=new Map();
 let last=null,sequence=0;
 const reset=()=>{watched.clear();last=null;};
 return Object.freeze({reset,sample({residents,now,enabled=true,discontinuous=false,onRecovered}={}) {
   if (!enabled||discontinuous||!Number.isFinite(now)||!Array.isArray(residents)) {reset();return [];}
   if (last!==null&&now===last) return [];
   if (last!==null&&(now<last||now-last>MAX_GAP)) reset();
   if (last!==null&&now-last<MIN_SAMPLE) return [];
   last=now;
   const incidents=[],seen=new Set();
   for(const n of residents.slice(0,MAX_RESIDENTS)) {
     const id=n?.id;
     if(typeof id!=='string'||!id||seen.has(id)) continue;
     seen.add(id);
     const kind=classifyGodMovement(n);
     const place=typeof n.plan?.place==='string'?n.plan.place:null;
     const plan=typeof n.plan?.key==='string'?n.plan.key:null;
     const goal=destinationOf(n),generation=Number.isSafeInteger(n.routeGeneration)?n.routeGeneration:null;
     let item=watched.get(id);
     if(item&&(item.plan!==plan||item.place!==place||item.generation!==generation||!sameDestination(item.goal,goal))){
       watched.delete(id);item=null;
     }
     const active=kind==='in-motion'||kind==='detouring'||kind==='obstructed';
     const remaining=finitePoint(goal)&&kind!=='unknown'?distance(n,goal):Infinity;
     const arrived=kind==='stationary'&&!n.route?.length&&remaining<1e-6;
     if(item?.reported&&kind==='waiting'){
       item.waiting=true;
       continue;
     }
     if(item?.waiting){
       if(!active){watched.delete(id);continue;}
       item.best=remaining;
       item.waiting=false;
     }
     if(item?.reported&&(active||arrived)){
       // A lateral or backwards leg is not a recovery. Require net progress
       // toward the original anchor, or completion at that same anchor.
       const progress=item.best-remaining;
       // The route walker snaps to the final waypoint; that exact arrival
       // can be observed even when the last leg is shorter than MIN_PROGRESS.
       if((arrived&&progress>=.119)||(kind==='in-motion'&&progress>=.75)){
         onRecovered?.({residentId:id,place,key:item.key});watched.delete(id);
       }
       continue;
     }
     if(!active){watched.delete(id);continue;}
     if(item&&(item.best-remaining>=MIN_PROGRESS||now-item.lastBlocked>RETRY_GAP_SECONDS)){
       watched.delete(id);item=null;
     }
     if(kind==='obstructed'){
       if(!item){
         item={plan,place,generation,goal:{x:goal.x,z:goal.z},best:remaining,since:now,lastBlocked:now,reported:false};
         watched.set(id,item);
       }
       item.lastBlocked=now;
     }
     // A detour is not a blockage by itself, but a series of failed
     // attempts can bridge observations while the same goal goes nowhere.
     if(kind!=='obstructed'||!item||now-item.since<HOLD_SECONDS) continue;
     item.reported=true;
     item.key='movement:'+id+':'+(++sequence);
     incidents.push(Object.freeze({key:item.key,residentId:id,place,heldSeconds:Math.floor(now-item.since),
       anchor:Object.freeze({plan:item.plan,x:item.goal.x,z:item.goal.z,...(item.generation===null?{}:{generation:item.generation})})}));
   }
   for(const id of watched.keys()) if(!seen.has(id)) watched.delete(id);
   return incidents;
 }});
}
