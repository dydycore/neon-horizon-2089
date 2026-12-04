// Headless checkpoints using the canonical runtime, catalog, stations and
// visible activity resolver. Clean checkpoint starts isolate schedule/geometry
// compatibility. This is deliberately not continuous simulation or save use.
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {characters} from '../characters.mjs';
import {createLifeSimulation,LIFE_PROFILES,PLACES,supperPlan} from '../simulation.mjs';
import {ensureSafeEntrances,buildInteriorCatalog,createInteriorRoom,layoutInteriorResidents,residentInterior} from '../interiors.mjs';
import {buildServiceCatalog,cityVenueOpenAt} from '../services.mjs';
import {createCityDirector} from '../public/city-director.js';
import {RELATIONSHIP_VENUES} from '../relationships.mjs';
import {apartmentFormat} from '../public/city-housing.js';
import {createCityOwnership} from '../public/city-ownership.js';
import {resolveVisibleResidentActivity} from '../public/visible-resident-activity.js';
import {residentActivityPose} from '../public/visuals.js';

const catalogPlaces={...PLACES,...Object.fromEntries(RELATIONSHIP_VENUES.map(v=>[v.id,{name:v.label,...v.position}]))};
const serviceCatalog=buildServiceCatalog({profiles:LIFE_PROFILES,places:PLACES});
const byId=(xs,id)=>xs.find(x=>x.id===id);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const stamp=n=>[n.id,n.plan.place,n.plan.kind,n.plan.stage,n.plan.communityWorkstation||n.plan.gardenWorkStation||''].join(':');
const locKey=l=>l.buildingId+':'+(l.venueId||l.residentId);
function productionBuildings(){
 const source=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 const start=source.indexOf('let seed=7814'),end=source.indexOf('const vertexSrc',start);
 if(start<0||end<=start)throw new Error('Les données de disposition des bâtiments ont changé.');
 return new Function(source.slice(start,end)+'; return [...colliders,{x:0,z:-115,w:16,d:13,h:64}];')();
}
const reservedHomeKinds=new Set(['hygiene','rest']);
function knownPose(room,actor){
 const station=byId(room.activityStations,actor.activityStationId);
 const visible={...actor,motionPhase:'active'};
 const activity=resolveVisibleResidentActivity(visible,{indoors:true,stations:room.activityStations});
 const animation=residentActivityPose({...visible,activityPose:activity.pose},.3);
 return {station,activity,animation};
}

export function auditMonthDispositions({startDay=1,days=30,minuteOfDay=Array.from({length:24},(_,i)=>60*i)}={}){
 if(!Number.isInteger(startDay)||startDay<1||!Number.isInteger(days)||days<1||days>62||
    !Array.isArray(minuteOfDay)||!minuteOfDay.length||new Set(minuteOfDay).size!==minuteOfDay.length||
    minuteOfDay.some(x=>!Number.isInteger(x)||x<0||x>=1440))throw new RangeError('Jours et heures des points de contrôle invalides.');
 const buildings=productionBuildings(),rooms=new Map(),seen=new Map(),issues={},workersByVenue=new Map(),hugo={scheduled:0,station:0,tool:0,missed:[]};
 const totals={checkpoints:0,residents:characters.length,actorChecks:0,indoorAssignments:0,outsideOrInTransit:0,assignedStation:0,
  allocatedWithoutStation:0,exactStationAssignments:0,visibleActionOrPose:0,physicalPropVisible:0,furnitureOverlap:0,
  residentsOverlap:0,wrongRoom:0,missingRoom:0,failedAllocation:0,indoorExpectedWithoutAssignment:0,expectedIndoorEnRoute:0,expectedIndoorUnassigned:0,closedVisitAssigned:0,privateRestWithoutStation:0,privateHygieneWithoutStation:0,publicWorkWithoutStation:0};
 const record=(kind,n,m,detail)=>{totals[kind]++;const key=stamp(n)+(detail?' '+detail:'');
  const tokens=issues[kind]??=new Map(),old=tokens.get(key);
  tokens.set(key,old?{...old,count:old.count+1}:{id:n.id,place:n.plan.place,kind:n.plan.kind,stage:n.plan.stage,
   day:Math.floor(m/1440)+1,minuteOfDay:m%1440,count:1,detail:detail||''});};
 let catalog;
 for(let day=startDay;day<startDay+days;day++)for(const t of minuteOfDay){
  const minute=(day-1)*1440+t;
  const life=createLifeSimulation(characters,null,0,{startMinute:minute,offlineCatchUp:false,minutesPerSecond:1/60,
   openAvenue:true,pocketVisits:true,directorFactory:sim=>{
    const ownership=createCityOwnership({residents:sim.residents,serviceCatalog});
    return createCityDirector({residents:sim.residents,fresh:true,minute:sim.minute,enableExpansion:true,resolveVenue:ownership.venue,
     venueOpenAt:(id,m)=>cityVenueOpenAt(serviceCatalog,id,m),supperPlan:(n,b,m)=>supperPlan(n.id,b,m)});
   }});
  catalog??=ensureSafeEntrances(buildInteriorCatalog(buildings,life.residents,catalogPlaces,{streetFrontages:true}));
  totals.checkpoints++;
  const groups=new Map();
  for(const n of life.residents){
   totals.actorChecks++;seen.set(n.id,(seen.get(n.id)||0)+1);
   const p=n.plan,loc=residentInterior(n,catalog);
   const projector=n.id==='hugo'&&p.communityWorkstation==='projection-prep';
   if(projector)hugo.scheduled++;
   if(!loc){
    totals.outsideOrInTransit++;
    if(!p.outdoor&&!p.expansionSite&&(p.serviceInterior||p.communityWorkstation||p.kind==='work'&&!['place','jardin'].includes(p.place))){
     const traveling=n.walking||n.route?.length;
     record('indoorExpectedWithoutAssignment',n,minute,traveling?'trajet présent':'point sans pièce');
     if(traveling)totals.expectedIndoorEnRoute++;
     else record('expectedIndoorUnassigned',n,minute,'aucun trajet immédiat');
    }
    if(projector&&hugo.missed.length<12)hugo.missed.push({day,minuteOfDay:t,reason:'no-room'});
    continue;
   }
   totals.indoorAssignments++;
   if(loc.type==='venue'?loc.venueId!==p.place:loc.residentId!==n.id||p.place!=='home'&&!reservedHomeKinds.has(p.kind))
    record('wrongRoom',n,minute,locKey(loc));
   if(loc.type==='venue'&&p.kind!=='work'&&cityVenueOpenAt(serviceCatalog,loc.venueId,minute)===false)
    record('closedVisitAssigned',n,minute,locKey(loc));
   const key=locKey(loc);if(!groups.has(key))groups.set(key,{loc,list:[]});groups.get(key).list.push(n);
  }
  for(const [key,{loc,list}]of groups){
   const building=byId(catalog.buildings,loc.buildingId);
   if(!building){for(const n of list)record('missingRoom',n,minute,key);continue;}
   if(!rooms.has(key))rooms.set(key,createInteriorRoom(building,loc,life.residents,{apartmentFormat:loc.residentId?apartmentFormat(loc.residentId):undefined}));
   const room=rooms.get(key),allocated=layoutInteriorResidents(list,room);
   for(const n of list)if(!byId(allocated,n.id))record('failedAllocation',n,minute,key);
   for(const [i,n]of allocated.entries()){
    const {station,activity,animation}=knownPose(room,n);
    if(loc.type==='venue'&&n.plan.kind==='work'){
     const tally=workersByVenue.get(loc.venueId)||{observations:0,withStation:0};
     tally.observations++;if(station)tally.withStation++;
     workersByVenue.set(loc.venueId,tally);
    }
    if(station){totals.assignedStation++;if(dist(n,station)<1e-6)totals.exactStationAssignments++;}
    else{
     record('allocatedWithoutStation',n,minute,activity.label);
     if(loc.type==='apartment'&&n.plan.kind==='rest')record('privateRestWithoutStation',n,minute,activity.label);
     if(loc.type==='apartment'&&n.plan.kind==='hygiene')record('privateHygieneWithoutStation',n,minute,activity.label);
     if(loc.type==='venue'&&n.plan.kind==='work')record('publicWorkWithoutStation',n,minute,activity.label);
    }
    if(activity.pose!=='idle'||activity.gesture!=='look-around')totals.visibleActionOrPose++;
    if(animation.prop)totals.physicalPropVisible++;
    if(room.colliders.some((c,j)=>j!==station?.supportCollider&&Math.abs(n.x-c.x)<c.w/2+.31-1e-6&&Math.abs(n.z-c.z)<c.d/2+.31-1e-6))
     record('furnitureOverlap',n,minute,key);
    if(allocated.slice(i+1).some(other=>dist(n,other)<.77))record('residentsOverlap',n,minute,key);
    if(n.id==='hugo'&&n.plan.communityWorkstation==='projection-prep'){
     if(station?.actorId==='hugo'&&station.communityWorkstation==='projection-prep'&&activity.pose==='repair')hugo.station++;
     else if(hugo.missed.length<12)hugo.missed.push({day,minuteOfDay:t,reason:'no-projector-pose'});
     if(animation.prop==='tool')hugo.tool++;
    }
   }
  }
 }
 const observations=Object.fromEntries([...seen].sort());
 const workByVenue=Object.fromEntries([...workersByVenue].sort(([a],[b])=>a.localeCompare(b)));
 const topIssues=Object.fromEntries(Object.entries(issues).map(([k,v])=>[k,[...v.values()].sort((a,b)=>b.count-a.count).slice(0,16)]));
 return {mode:'clean-runtime-checkpoints',startDay,days,minuteOfDay,totals,hugo,observations,workByVenue,topIssues,
  caveat:'Independent clean checkpoint allocations, not a replay of one continuous month. No completed trajectory, meals or actions inferred from these snapshots.'};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)console.log(JSON.stringify(auditMonthDispositions(),null,2));
