// Continuous, accelerated observation with the actual calendar, placement,
// street path, interior path and pose engines. Not a rendered playtest:
// network services, private save, cutscenes and paid API are not loaded.
import {readFileSync} from 'node:fs';
import {resolveVisibleResidentActivity,visibleResidentThought} from '../public/visible-resident-activity.js';
import {pathToFileURL} from 'node:url';
import {characters} from '../characters.mjs';
import {createLifeSimulation,GARDEN_ACTIVITY_SPOTS,LIFE_PROFILES,PLACES,supperPlan,pocketParkStop} from '../simulation.mjs';
import {ensureSafeEntrances,buildInteriorCatalog,createInteriorRoom,residentInterior,layoutInteriorResidents,venueWorkApproach} from '../interiors.mjs';
import {buildServiceCatalog,cityVenueOpenAt} from '../services.mjs';
import {RELATIONSHIP_VENUES} from '../relationships.mjs';
import {createCityDirector,DIRECTOR_PLOTS} from '../public/city-director.js';
import {createCityOwnership} from '../public/city-ownership.js';
import {createCityStreetActivityObserver,observedResidentPlace} from './resident-flow-observer.mjs';
import {createStreetSpaces,resonanceInspectionFrame} from '../public/street-spaces.js';
import {publicResidentLeisure} from '../public/public-resident-leisure.js';
import {createPublicTablets} from '../public/public-tablets.js';
import {designUrbanBays} from '../public/urban-art.js';
import {createStreetTransitions} from '../public/street-transitions.js';
import {createResidentLifeBalance} from './resident-life-balance.mjs';
import {createResidentRentAudit} from './resident-rent-audit.mjs';
import {createResidentWaterAudit} from './resident-water-audit.mjs';
import {createInteriorMotion} from '../public/interior-motion.js';
const places={...PLACES,...Object.fromEntries(RELATIONSHIP_VENUES.map(v=>[v.id,{name:v.label,...v.position}]))};
const serviceCatalog=buildServiceCatalog({profiles:LIFE_PROFILES,places:PLACES});
const source=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
const sceneStart=source.indexOf('let seed=7814'),sceneEnd=source.indexOf('const vertexSrc',sceneStart);
if(sceneStart<0||sceneEnd<=sceneStart)throw new Error('Layout changed');
const buildings=new Function(source.slice(sceneStart,sceneEnd)+'; return [...colliders,{x:0,z:-115,w:16,d:13,h:64}];')();
const spaces=createStreetSpaces();
const STEP=.25,RATE=1.5;
export const SIX_SUPPLY_POSTS=Object.freeze(['cafe','cantine','epicerie','boulangerie','gare','jardin']);
const BENCH_AUTHORED_WORK_POSTS=Object.freeze([...SIX_SUPPLY_POSTS,'place','bibliotheque','police']);
export function workPostWitness(resident,view,place){
 const {actor,room}=view||{};
 if(!resident||!actor||room?.type!=='venue'||room.venueId!==place||actor.id!==resident.id||
    resident.plan?.kind!=='work'||resident.plan.place!==place||actor.plan?.key!==resident.plan.key||
    actor.plan?.kind!=='work'||actor.plan.place!==place||actor.motionPhase!=='active'||
    actor.walking||actor.held||actor.motionQueued||!actor.activityStationId)return false;
 const station=room.activityStations?.find(s=>s.id===actor.activityStationId);
 return !!station&&Math.hypot(actor.x-station.x,actor.z-station.z)<=.28;
}
export function outdoorPostWitness(resident,view,site){
 const {actor,room,phase}=view||{},point=site?.point;
 return !!(resident&&actor&&point&&phase==='street'&&!room&&actor.id===resident.id&&
  resident.plan?.kind==='work'&&actor.plan?.key===resident.plan.key&&
  !actor.walking&&!actor.held&&!actor.streetWaiting&&!actor.motionQueued&&!actor.physicalAccessBlocked&&
  [actor.x,actor.z,point.x,point.z].every(Number.isFinite)&&Math.hypot(actor.x-point.x,actor.z-point.z)<=.30);
}
export function auditStreetActor(n,actors,obstacles){
 const frame=resonanceInspectionFrame(n);
 const actor=frame?{...n,activityPose:frame.activityPose,heading:frame.heading,observedResonance:frame}:n;
 // Use the renderer's gate: neither a plan nor a prop counts as movement.
 // This audit has no player viewpoint or owned-skate inventory.
 const leisure=publicResidentLeisure(actor,{spots:GARDEN_ACTIVITY_SPOTS,actors,obstacles});
 return leisure?{...actor,observedLeisure:leisure,heading:leisure.heading}:actor;
}
function world(minute,saved,rate,verifiedPosts,includeAuthoredWork,covered,hydrate,rent){
 let witnessed=new Map(),water=null;
 const atMealLocation=(id,place)=>{
  const {actor,room}=witnessed.get(id)||{};
  if(actor?.id!==id||!room)return false;
  return place==='home'?room.type==='apartment'&&room.residentId===id:
   room.type==='venue'&&room.venueId===place;
 };
 const life=createLifeSimulation(characters,saved,1000,{startMinute:minute,offlineCatchUp:false,openAvenue:true,pocketVisits:true,
   autonomousLife:true,...(hydrate?{movementFactor:id=>water?.pace(id,life.minute)??1}:{}),...(includeAuthoredWork?{authoredWorkSites:true}:{}),physicalCantineMeals:true,physicalGrocerMeals:true,physicalBakeryMeals:true,minutesPerSecond:rate,directorFactory:sim=>{
    const ownership=createCityOwnership({residents:sim.residents,serviceCatalog});
    return createCityDirector({residents:sim.residents,saved:saved?.cityDirector,fresh:!saved,minute:sim.minute,
     publicParkStop:pocketParkStop,resolveVenue:ownership.venue,venueOpenAt:(id,m)=>cityVenueOpenAt(serviceCatalog,id,m),
     supperPlan:(n,b,m)=>supperPlan(n.id,b,m),...(rent?{residentLeaseFor:rent.lease}:{}),...(verifiedPosts?{mealFallbackPresence:atMealLocation}:{})});
   }});
 const catalog=ensureSafeEntrances(buildInteriorCatalog(buildings,life.residents,places,{streetFrontages:true}));
 const publicTablets=createPublicTablets({catalog,places,relationshipVenues:RELATIONSHIP_VENUES,serviceCatalog,streetSpaces:spaces.spaces});
 const fixed=[...spaces.colliders,...publicTablets.colliders,...DIRECTOR_PLOTS.map(p=>({x:p.x,z:p.z,w:2.6,d:3.65}))];
 const bays=designUrbanBays({obstacles:[...buildings,...fixed],spaces:spaces.spaces,doors:catalog.buildings.flatMap(b=>[b.door,...(b.storefronts||[]).map(s=>s.door)])});
 fixed.push(...bays.flatMap(b=>b.solids));
 life.setStreetObstacles(()=>[...buildings,...fixed].filter(b=>Math.abs(b.x)-b.w/2<7.45));
 const street=createStreetTransitions({catalog,exactObstacles:()=>fixed,publicRestAreas:spaces.spaces,parkSeats:spaces.seats,crowdRelief:true});
 const rooms=new Map();
 if(hydrate){
  const stand=(x,z,r)=>![...buildings,...fixed].some(b=>Math.abs(x-b.x)<b.w/2+r&&Math.abs(z-b.z)<b.d/2+r);
  const venueOpen=(id,m)=>cityVenueOpenAt(serviceCatalog,id,m);
  water=createResidentWaterAudit({life,visible:()=>witnessed,saved:saved?.cityWater,record:hydrate,
   venueOpen,rosterFor:p=>serviceCatalog[p]?.roster||[],approach:id=>venueWorkApproach(catalog.buildings.find(b=>b.id===catalog.venueBuilding[id]),id,stand)});
  life.installResidentDirections(water.plan);
 }
 if(verifiedPosts)life.setWorkPresence(
  (id,place)=>!covered.has(place)||workPostWitness(life.get(id),witnessed.get(id),place),
  {outdoor:(id,site)=>outdoorPostWitness(life.get(id),witnessed.get(id),site)});
 function observe(){
  const locations=Object.fromEntries(life.residents.map(n=>[n.id,residentInterior(n,catalog)]));
  const arrivalsBefore=new Set(life.residents.filter(n=>street.phase(n.id)==='entering').map(n=>n.id));
  const streetRows=street.update({residents:life.residents,locations,dt:STEP});
  const obstacles=[...buildings,...fixed];
  const groups=new Map(),visible=new Map(streetRows.map(n=>[
   n.id,{actor:auditStreetActor(n,streetRows,obstacles),outdoorArea:!!n.plan?.pocketPark,phase:street.phase(n.id),construction:n.plan?.directorTag==='build'?life.director.constructionCue(n.id,life.minute):null}
  ]));
  for(const person of life.residents){
   const loc=locations[person.id];
   if(!loc||street.ownsStreet(person.id)||street.isInTransit(person.id))continue;
   const key=loc.buildingId+'|'+(loc.venueId||loc.residentId);
   if(!groups.has(key))groups.set(key,{own:[],arrival:[]});
   const g=groups.get(key);g.own.push(person);
   if(arrivalsBefore.has(person.id))g.arrival.push(person.id);
   if(!rooms.has(key)){
    const b=catalog.buildings.find(x=>x.id===loc.buildingId);
    if(!b)continue;
    rooms.set(key,{engine:createInteriorMotion({layoutResidents:layoutInteriorResidents}),room:createInteriorRoom(b,loc,life.residents,{foodStations:true})});
   }
  }
  for(const [key,{engine,room}] of rooms){
   const g=groups.get(key);
   const actors=engine.update({room,residents:g?.own||[],allResidents:life.residents,dt:STEP,...(water?{mobility:id=>water.pace(id,life.minute)}:{}),arrivingIds:g?.arrival||[]});
   for(const n of actors)if(!visible.has(n.id)&&g?.own.some(p=>p.id===n.id))
    visible.set(n.id,{actor:n,room,phase:n.motionPhase});
  }
  witnessed=visible;return {visible,locations};
 }
 return {life,observe,water};
}
export function auditDailyResidentFlow({start=570,end=1410,resumeAt=1080,rate=RATE,traceId=null,verifiedPosts=false,lifeBalance=false,includeAuthoredWork=false,hydration=false,rentScenario=false,minuteObserver=null}={}){
 const observe=createCityStreetActivityObserver({thresholdSeconds:20});
 const covered=new Set(includeAuthoredWork?BENCH_AUTHORED_WORK_POSTS:SIX_SUPPLY_POSTS);
 const drinks=new Map(), drinksOnDay=(id,day)=>drinks.get(day+'|'+id)||0;
 const hydrate=hydration?({id,minute})=>{const key=Math.floor(minute/1440)+'|'+id;drinks.set(key,(drinks.get(key)||0)+1);}:null;
 const rent=rentScenario?createResidentRentAudit({ids:characters.map(c=>c.id)}):null;
 let w=world(start,null,rate,verifiedPosts,includeAuthoredWork,covered,hydrate,rent),didResume=false;
 const transitions=[];
 const attendance=Object.fromEntries([...covered].map(id=>[id,{scheduledSamples:0,settledSamples:0,
  occupants:new Set(),workplaceWaitSamples:0}]));
 const wages=new Map(), balance=lifeBalance?createResidentLifeBalance({start,end,...(hydration?{drinksOnDay}:{})}):null;
 let lastJournalRead=-Infinity,lastRentMinute=null,lastObservation=null;
 const readWages=()=>{
  const entries=w.life.director.journal();balance?.ingest(entries);
  for(const row of entries)if(row.action==='wage'&&row.minute>=start){
   wages.set(JSON.stringify([row.npc,row.minute,row.cost,row.note]),row);
  }
 };
 const present=()=>{
  const {visible}=w.observe();
  balance?.sample(w.life.minute,w.life.residents,visible);
  observe.sample({seconds:STEP,minute:w.life.minute,residents:w.life.residents,visible});
  for(const resident of w.life.residents){
   const place=resident.plan?.place;
   if(resident.plan?.kind!=='work'||!covered.has(place))continue;
   const row=attendance[place],view=visible.get(resident.id);row.scheduledSamples++;
   if(workPostWitness(resident,view,place)||resident.plan.outdoor&&outdoorPostWitness(resident,view,{point:resident.plan.streetPoint})){
    row.settledSamples++;row.occupants.add(resident.id);
   }
   if(view?.room?.venueId===place&&view.actor?.waitingForWorkstation===true)row.workplaceWaitSamples++;
  }
  if(minuteObserver&&lastObservation!==Math.floor(w.life.minute)){
   lastObservation=Math.floor(w.life.minute);minuteObserver(lastObservation,w.life,visible,w.water);
  }
  if(w.life.minute-lastJournalRead>=10){readWages();lastJournalRead=w.life.minute;}
  if(traceId){
   const witness=visible.get(traceId),{actor,room}=witness||{},resident=w.life.get(traceId);
   const place=observedResidentPlace(witness,resident);
   const a=actor&&resolveVisibleResidentActivity(actor,{indoors:!!room,venueId:room?.venueId,stations:room?.activityStations,construction:witness?.construction});
   const event={place,label:a?.label,pose:a?.pose,station:actor?.activityStationId||null};
   const key=JSON.stringify(event);
   if(transitions.at(-1)?.key!==key){
    const diet=w.life.director.report(traceId);
    transitions.push({key,minute:w.life.minute,...event,plan:resident.plan?.key,intention:w.life.director.intention(traceId),credits:resident.credits,hunger:Math.round(resident.hunger),pantry:diet.pantry,cargo:diet.cargo.pantry,lastAction:w.life.director.lastAction(traceId),thought:visibleResidentThought(actor,a)});
   }
  }
 };
 present();
 while(w.life.minute<end){
  w.life.advance(STEP);
  if(!didResume&&w.life.minute>=resumeAt){
   readWages();
   const previous=w.life.minute,saved=JSON.parse(JSON.stringify(w.life.snapshot(1000)));
   saved.cityDirector=w.life.director.snapshot();if(w.water)saved.cityWater=w.water.snapshot();
   w=world(previous,saved,rate,verifiedPosts,includeAuthoredWork,covered,hydrate,rent);didResume=true;observe.breakAtReload(previous);balance?.breakAtReload();
  }
  present();w.water?.tick(w.life.minute,STEP);
  const m=Math.floor(w.life.minute);if(rent&&lastRentMinute!==m){rent.tick(w.life,m);lastRentMinute=m;}
 }
 readWages();
 const report=observe.report();
 const notObserved=Object.keys(serviceCatalog).filter(id=>!report.places.some(p=>p.id===id));
 return {scope:'continuous engine audit, not browser',start,end,resumed:didResume,secondsAtEachStep:STEP,gameMinutesPerSecond:rate,authoredWorkSites:includeAuthoredWork,notObserved,...report,
  labor:{gate:verifiedPosts?'observed supply posts':'legacy estimate',places:Object.fromEntries(Object.entries(attendance).map(([id,r])=>
   [id,{...r,occupants:[...r.occupants].sort()}])),wagesRecorded:wages.size,creditsRecorded:[...wages.values()].reduce((n,r)=>n+r.cost,0),
   wageScope:'all recorded venues; only listed venues are gated; no real production scene or inventory feed'},
  ...(rent?{rentScenario:rent.report()}:{}),
  ...(w.water?{hydration:w.water.report()}:{}),
  ...(balance?{lifeBalance:balance.report()}:{}),
  ...(traceId?{traceId,transitions:transitions.map(({key,...v})=>v)}:{})};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)console.log(JSON.stringify(auditDailyResidentFlow(),null,2));
