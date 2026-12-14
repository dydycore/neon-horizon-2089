// Optional, non-rendered audit. Uses the game water rules and real room station
// geometry; the caller supplies the witnessed body in each simulation frame.
import {residentEarlyHydration} from '../simulation.mjs';
import {stationClear} from '../interiors.mjs';
import {createCityWater,createResidentWaterRounds,nearestResidentWaterPoints,canWaterAfterHomeMeal} from '../public/city-water.js';
import {auroraRainLevel} from '../public/street-spaces.js';

const points=['cafe','bar','bibliotheque','cantine','place','gare'];
export function auditWaterStation(id,key,place,view){
 const {actor:a,room:r}=view||{};
 if(!key||a?.id!==id||a.plan?.key!==key||!a.plan.waterDuty||a.motionPhase!=='active'||a.walking||a.held||a.motionQueued||!r)return false;
 const home=place==='home:'+id;
 if(home?r.type!=='apartment'||r.residentId!==id:r.type!=='venue'||r.venueId!==place)return false;
 const kind=home?'home-water':place==='cafe'&&a.plan.kind==='work'?'food-water-staff':'food-water';
 const s=r.activityStations?.find(s=>s.id===a.activityStationId&&s.kinds.includes(kind));
 return !!(s&&Math.hypot(a.x-s.x,a.z-s.z)<=.28&&stationClear(r,s));
}

export function createResidentWaterAudit({life,visible,approach,venueOpen,rosterFor,saved,record}){
 const residents=life.residents.map(n=>n.id),offsets=new Map(residents.map((id,i)=>[id,i%8*4]));
 const network=createCityWater(saved,{residents,rainAt:auroraRainLevel});
 const closeToZero=new Set();let lastMinute=null;
 const view=id=>visible().get(id);
 const grounded=id=>{
  const n=life.get(id),{actor,room}=view(id)||{};
  return n&&actor?.id===id&&room&&actor.motionPhase!=='leaving'?room:null;
 };
 const homeOpen=id=>{
  const room=grounded(id);
  return room?.type==='apartment'&&room.residentId===id&&room.activityStations.some(s=>s.id==='home:kitchen-water'&&stationClear(room,s));
 };
 const isStaff=(id,p)=>life.get(id)?.plan?.kind==='work'&&life.get(id).plan.place===p&&grounded(id)?.venueId===p;
 const water=createResidentWaterRounds(network,{
  pilot:residents,earlyHydration:residentEarlyHydration,allowPublicWait:true,stagger:id=>offsets.get(id),
  outletOpen:(place,m)=>place.startsWith('home:')?homeOpen(place.slice(5)):
   points.includes(place)&&venueOpen(place,m)===true&&(place==='place'||rosterFor(place).some(({npcId})=>isStaff(npcId,place))),
  insideRefuge:(id,key)=>view(id)?.actor?.plan?.key===key&&grounded(id)?.venueId==='place',
  homeOutletFor:n=>homeOpen(n.id)?'home:'+n.id:null,
  mealOutletFor:n=>grounded(n.id)?.venueId==='cantine'?'cantine':null,
  outletFor:n=>{
   const {actor,room}=view(n.id)||{};
   return nearestResidentWaterPoints(points,{position:room?approach(room.venueId):actor||n,insideVenue:room?.venueId,approach});
  },
  workplaceFor:(n,p)=>points.includes(p.place)&&!p.outdoor&&!p.expansionSite&&!p.foodDuty&&!n.plan?.foodDuty&&
   !n.walking&&!n.route?.length&&!n.held&&!n.busy&&isStaff(n.id,p.place)&&
   (n.plan?.waterDuty||view(n.id)?.actor?.motionPhase==='active'&&view(n.id)?.actor?.activityStationId)?p.place:null,
  portablePlace:id=>{
   const n=life.get(id),p=n?.plan;
   if(!n||!p||n.held||n.busy||n.walking||n.route?.length||n.energy<22||n.toilet>=86||n.hunger>=80||
     p.meetingId||p.companionId||p.foodDuty||p.communityDuty||p.waterDuty||!['leisure','errand','social','work','home'].includes(p.kind)&&!canWaterAfterHomeMeal(n,p))return null;
   const room=grounded(id);
   return room?.type==='apartment'&&room.residentId===id?'home':room?.venueId||null;
  },
  onDrink(id,minute,place,fromBottle,portable){
   record?.({id,minute,place,fromBottle,portable:!!portable});
  }
 });
 return {
  plan:(n,p,m)=>water.plan(n,p,m,!n.plan?.waterDuty||n.plan.place==='home'||venueOpen(n.plan.place,m)===true),
  pace:water.pace,
  tick(m,dt){
   const minute=Math.floor(m);
   if(lastMinute!==minute){network.advance(minute,true);lastMinute=minute;if(network.view().potable===0)closeToZero.add(minute);}
   return water.advance(m,dt,{active:true,at:(id,key,place)=>auditWaterStation(id,key,place,view(id))});
  },
  snapshot:network.snapshot,
  hydrationAt:network.hydration,
  report:()=>({dryStartOfMinuteCount:closeToZero.size,endingReserve:network.view(),tracked:residents.length,
   note:'Game water logic + grounded stations; excludes player, competing café/cooking/irrigation draws, door interactions and live browser.'})
 };
}
