// Per-resident, per-calendar-day evidence for the offline motor bench.
// It does not equate a plan, or an "eat" pose, with a consumed portion.
import {resolveVisibleResidentActivity} from '../public/visible-resident-activity.js';

const kinds=new Set(['wage','meal','pantry','home_meal','refuge','resident_rent','bar_drink']);
const round=n=>Math.round(n*10)/10;
export function createResidentLifeBalance({start,end,drinksOnDay}){
 const rows=new Map(),receipts=new Set();
 let lastMinute=null;
 const row=(id,day)=>{
  const key=day+'|'+id;
  if(!rows.has(key))rows.set(key,{id,day,samples:0,maxHunger:null,minEnergy:null,awakeHighHungerMinutes:0,
   plannedRestMinutes:0,atOwnHomeRestMinutes:0,restGainsWithoutHomeWitnessSamples:0,restGainsInOtherRoomSamples:0,leisureMinutes:0,
   paidMeals:0,homeMeals:0,refugeMeals:0,wages:0,creditsEarned:0,paidMealCredits:0,pantryCredits:0,rentCredits:0,barCredits:0,firstBalance:null,lastBalance:null});
  return rows.get(key);
 };
 let previous=new Map();
 function sample(minute,people,visible){
  // Never accrue time across a reload or divide a tick between days
  // based on the wrong side of midnight.
  const day=Math.floor(minute/1440);
  const duration=lastMinute===null?0:Math.min(1,Math.max(0,minute-Math.max(lastMinute,day*1440)));
  for(const n of people){
   const r=row(n.id,day),v=visible.get(n.id),a=v?.actor,room=v?.room,p=n.plan,prior=previous.get(n.id);
   const stable=!!a&&a.id===n.id&&a.plan?.key===p?.key&&!a.walking&&!a.held&&!a.motionQueued&&
    !a.streetWaiting&&!a.physicalAccessBlocked&&(room?a.motionPhase==='active':!n.route?.length);
   const ownHome=stable&&room?.type==='apartment'&&room.residentId===n.id;
   const rest=['rest','sleep'].includes(p?.kind);
   r.samples++;r.firstBalance??=n.credits;r.lastBalance=n.credits;
   r.maxHunger=Math.max(r.maxHunger??0,n.hunger);r.minEnergy=Math.min(r.minEnergy??100,n.energy);
   if(!rest&&n.hunger>=80)r.awakeHighHungerMinutes+=duration;
   if(rest){
    r.plannedRestMinutes+=duration;
    if(ownHome)r.atOwnHomeRestMinutes+=duration;
    else if(duration&&prior?.plan===p.key&&n.energy>prior.energy+.001){
     r.restGainsWithoutHomeWitnessSamples++;
     if(stable&&room&&(room.type!=='apartment'||room.residentId!==n.id))r.restGainsInOtherRoomSamples++;
    }
   }
   if(stable&&['leisure','social'].includes(p?.kind)){
    const atStation=room?.activityStations?.some(s=>s.id===a.activityStationId&&Math.hypot(s.x-a.x,s.z-a.z)<=.30);
    const act=resolveVisibleResidentActivity(a,{indoors:!!room,venueId:room?.venueId,stations:room?.activityStations,outdoorArea:v.outdoorArea});
    // Exclude generic idling, waiting at a closed door, cleaning and work.
    if((ownHome&&p.homeTask==='personal'&&atStation&&act?.pose==='home-project')||
       (!p.homeTask&&(act?.gymWarmup||act?.confirmedLookout||a.observedLeisure||a.publicLookout||
         ((a.seatId||atStation)&&act?.pose==='sit-social'))))r.leisureMinutes+=duration;
   }
   previous.set(n.id,{plan:p?.key,energy:n.energy});
  }
  lastMinute=minute;
 }
 function ingest(entries){
  for(const e of entries){
   if(!kinds.has(e.action)||e.minute<start||e.minute>=end)continue;
   const key=JSON.stringify([e.npc,e.minute,e.action,e.cost,e.note]);
   if(receipts.has(key))continue;receipts.add(key);
   const r=row(e.npc,Math.floor(e.minute/1440));
   if(e.action==='wage'){r.wages++;r.creditsEarned+=e.cost;}
   else if(e.action==='meal'){r.paidMeals++;r.paidMealCredits+=e.cost;}
   else if(e.action==='pantry')r.pantryCredits+=e.cost;
   else if(e.action==='resident_rent')r.rentCredits+=e.cost;
   else if(e.action==='bar_drink')r.barCredits+=e.cost;
   else r[{home_meal:'homeMeals',refuge:'refugeMeals'}[e.action]]++;
  }
 }
 function report(){return {
  limits:'Meal counts are director receipts, not physical proofs. Leisure is only recognised at explicitly observed activities; uncounted time is unknown. Rest at home means room witnessed, not bed pose. Food spending uses purchases only; does not account for unmodeled living costs. Missing hydration instrumentation remains null.',
  days:[...rows.values()].map(r=>({...r,fullDay:r.day*1440>=start&&(r.day+1)*1440<=end,
   wageMinusObservedFood:r.creditsEarned-r.paidMealCredits-r.pantryCredits,
   wageMinusTrackedExpenses:r.creditsEarned-r.paidMealCredits-r.pantryCredits-r.rentCredits-r.barCredits,
   drinksConfirmed:drinksOnDay?.(r.id,r.day)??null,
   maxHunger:r.maxHunger===null?null:round(r.maxHunger),minEnergy:r.minEnergy===null?null:round(r.minEnergy),
   awakeHighHungerMinutes:round(r.awakeHighHungerMinutes),plannedRestMinutes:round(r.plannedRestMinutes),
   atOwnHomeRestMinutes:round(r.atOwnHomeRestMinutes),leisureMinutes:round(r.leisureMinutes)}))
 };}
 return {sample,ingest,breakAtReload(){lastMinute=null;previous=new Map();},report};
}
