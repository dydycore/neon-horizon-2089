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
     // The last waypoint can be consumed between a queue and the next sample.
     // Keep the pre-queue baseline only for independently verified arrival.
     if(item?.waiting&&!arrived){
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

// Correlate consecutive observations, not a picture of a busy room.
// Local crowd evidence and a city-wide needs symptom have different clocks.
export function createCityHealthWatch(){
 let seenAt=null,food=null;
 const queues=new Map();
 const reset=()=>{seenAt=null;queues.clear();food=null;};
 return Object.freeze({reset,sample({now,minute,active,scene,scope=scene,door,portal=null,thresholds,actors=[],residents=[],pantry}={}){
  if(!active||!Number.isFinite(now)||!Number.isFinite(minute)){reset();return [];}
  if(seenAt!==null&&(now<=seenAt||now-seenAt>5)){reset();}
  seenAt=now;
  const reports=[];
  // The caller supplies the real street entrance or the exit of the room
  // being observed. Resting, working, or talking bodies are not a queue.
  const thresholdsNow=Array.isArray(thresholds)?thresholds.slice(0,64):[{scene,scope,door,portal}];
  const observed=new Set();
  for(const {scene,scope=scene,door,portal=null} of thresholdsNow){
   if(!finitePoint(door)||typeof scene!=='string')continue;
   const key=JSON.stringify([scene,scope,portal]);
   if(observed.has(key))continue;
   observed.add(key);
   const waiting=actors.filter(n=>finitePoint(n)&&typeof n.id==='string'&&
    // A nearby body can be queued at a different storefront or private hall.
    (scope!=='street'||portal!==null&&n.streetAccessPortal===portal)&&
    distance(door,n)<=6&&!n.held&&!n.heldInterior&&!n.seatId&&!n.conversationGesture&&
    (n.physicalAccessBlocked===true||n.streetWaiting===true||
     n.streetTransitionPhase==='queued-exit'||n.motionPhase==='queued-exit'));
   const unique=new Map(waiting.map(n=>[n.id,n]));
   if(unique.size<10){queues.delete(key);continue;}
   let traffic=queues.get(key);
   if(!traffic||!sameDestination(traffic.door,door)){
    traffic={door:{x:door.x,z:door.z},people:new Map(),reported:false};
    queues.set(key,traffic);
   }
   for(const id of traffic.people.keys())if(!unique.has(id))traffic.people.delete(id);
   let stalled=0,denied=0;
   for(const [id,n] of unique){
    let person=traffic.people.get(id);
    const deniedNow=n.physicalAccessBlocked===true;
    // Passersby do not reset the evidence for the residents still waiting.
    if(!person||distance(n,person)>=.5){
     person={x:n.x,z:n.z,since:now,deniedSince:null};
     traffic.people.set(id,person);
    }
    person.deniedSince=deniedNow?(person.deniedSince??now):null;
    if(now-person.since>=24)stalled++;
    if(person.deniedSince!==null&&now-person.deniedSince>=24)denied++;
   }
   if(stalled>=10&&!traffic.reported){
    traffic.reported=true;
    const reason=denied>=10?'door_refusal_persisted':'queue_stalled';
    reports.push({kind:'circulation',target:'seuil:'+scene,venue:scene,reason,minute:Math.floor(minute)});
   }
  }
  for(const key of queues.keys())if(!observed.has(key))queues.delete(key);
  const pop=new Map(residents.filter(n=>typeof n?.id==='string'&&Number.isFinite(n.hunger)).map(n=>[n.id,n.hunger]));
  const hungry=[...pop.values()].filter(h=>h>=80).length;
  if(pop.size<20||hungry<Math.ceil(pop.size/4))food=null;
  else {
   const reason=pantry?.ready===0?({staple:'food_no_staple',water:'food_no_water',intake:'food_intake_pending',cook:'food_no_cook'}[pantry.shortage]||'food_no_portions'):'food_cause_unconfirmed';
   if(!food||minute<food.since||food.reason!==reason)food={reason,since:minute,reported:false};
   if(minute-food.since>=8&&!food.reported){
    food.reported=true;reports.push({kind:'nutrition',target:'ville:repas',venue:'cantine',reason,minute:Math.floor(minute)});
   }
  }
  return reports;
 }});
}
