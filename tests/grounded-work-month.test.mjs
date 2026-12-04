import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {characters} from '../characters.mjs';
import {createLifeSimulation, lifePlan, LIFE_PROFILES, PLACES, GARDEN_CARE_ROUNDS, PLACE_ACCESS_INSPECTION} from '../simulation.mjs';
import {createCityDirector} from '../public/city-director.js';
import {GROWTH_SITES} from '../public/city-expansion.js';
import {createStreetSpaces} from '../public/street-spaces.js';
import {createStreetTransitions} from '../public/street-transitions.js';
import {buildInteriorCatalog, ensureSafeEntrances, residentInterior, streetDoorFor} from '../interiors.mjs';
import {RELATIONSHIP_VENUES} from '../relationships.mjs';
import {prepareSaveExport,parseSaveImport} from '../public/save-transfer.js';

const source=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
const buildings=new Function(source.slice(source.indexOf('let seed=7814'),source.indexOf('const vertexSrc'))+';return [...colliders,{x:0,z:-115,w:16,d:13,h:64}];')();
const catalog=ensureSafeEntrances(buildInteriorCatalog(buildings,characters,{...PLACES,...Object.fromEntries(RELATIONSHIP_VENUES.map(v=>[v.id,{name:v.label,...v.position}]))},{streetFrontages:true}));
const spaces=createStreetSpaces(),fixtures=[...buildings,...spaces.colliders];
const options={openAvenue:true,pocketVisits:true,minutesPerSecond:1/60,offlineCatchUp:false};
const only=(id,minute,extra={})=>createLifeSimulation(characters.filter(row=>row.id===id),null,0,{...options,startMinute:minute,...extra});
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const day=1440,month=30*day,events=(n)=>[n.xp,n.project,n.credits,n.workProgress];

test('30-day census of all 50 actual work scopes: authored indoor workers and only grounded outer sites',t=>{
 // Active runtime routing with a real economic director. alignClock
 // intentionally changes only plans; this is not a claim
 // that 30 live days were rendered or that any worker attended a shift.
 const city=createLifeSimulation(characters,null,0,{...options,startMinute:0,hasSkate:id=>id==='rio',
  directorFactory:sim=>createCityDirector({residents:sim.residents,fresh:true,enableExpansion:true,minute:0})});
 const statuses=new Set(),people=new Set();let shifts=0,outdoorSamples=0;
 // Fast-path 15-minute sampling also touches all short outdoor windows.
 for(let dayStart=0;dayStart<month;dayStart+=day){
  for(let local=0;local<day;local+=15){
   city.alignClock(dayStart+local);
   for(const n of city.residents){
    const p=n.plan;if(p.kind!=='work')continue;
    people.add(n.id);shifts++;
    const outside=p.outdoor===true||p.expansionSite;
    if(!outside){
     const location=residentInterior({...n,walking:false,route:[]},catalog);
     assert.ok(location&&(location.venueId===p.place||p.place==='home'&&location.residentId===n.id),n.id+':'+p.key+':'+p.place);
    }else{
     outdoorSamples++;
     if(p.careFixture)assert.equal(p.careFixture,GARDEN_CARE_ROUNDS[n.id]?.fixture);
     else if(p.accessFixture)assert.equal(n.id,'vega');
     else if(p.leisureSpot)assert.equal(n.id,'rio');
     else if(p.outreachId)assert.equal(n.id,'ines');
     else assert.fail(JSON.stringify({id:n.id,p}));
     const kind=p.careFixture||p.accessFixture||(p.leisureSpot?'sport':'outreach');
     statuses.add(kind);
    }
   }
  }
 }
 assert.equal(people.size,50);assert.ok(shifts>35000);
 assert.ok(statuses.has('place-entry')&&statuses.has('mist-regulator')&&statuses.has('resonant-membranes'));
 assert.ok(outdoorSamples>250);
 // Raw plans at every minute are separately checked so hourly samples cannot
 // hide a short unsupported street work slot. Two tasks are routed at runtime.
 const rawOuter=new Set();
 for(let m=0;m<month;m++)for(const n of characters){
  const p=lifePlan(n.id,m,{parkPlans:true,pocketVisits:true,greenhouseWork:true});
  if(p.kind!=='work')continue;
  if(!p.outdoor&&(!['place','jardin'].includes(p.place)||p.serviceInterior)){
   assert.ok(catalog.venueBuilding[p.place]||p.place==='home',n.id+':'+p.place);
   continue;
  }
  rawOuter.add(n.id+':'+(p.careFixture||p.accessFixture||'requires-routing'));
 }
 assert.deepEqual([...rawOuter].sort(),['hana:mist-regulator','ines:requires-routing','rio:requires-routing','vega:place-entry','yuna:resonant-membranes']);
 t.diagnostic(JSON.stringify({residents:people.size,calendarMinutes:month*50,runtimeSampleMinutes:month/15*50,workSamples:shifts,outdoorSamples,weatherAndOutdoor:[...statuses]}));
});

test('indoor progress and pay wait for actual matching doorway ownership; no fabricated XP when blocked',()=>{
 const sim=only('hugo',17*60),actor=sim.get('hugo'),initial=events(actor);
 const location=residentInterior({...actor,walking:false,route:[]},catalog);
 assert.equal(location.venueId,'galerie');
 const building=catalog.buildings.find(b=>b.id===location.buildingId),door=streetDoorFor(building,location.venueId);
 const wall={x:Math.sign(door.x)*1.5,z:-40,w:.75,d:180},street=createStreetTransitions({catalog,exactObstacles:()=>[wall],crowdRelief:true});
 // Start the replica in the avenue, then try joining the intended public room.
 street.update({residents:[{...actor,x:0,z:-69}],locations:{},dt:.2});
 sim.setWorkPresence((id,place)=>street.phase(id)==='inside'&&place===location.venueId);
 for(let i=0;i<140;i++){
  street.update({residents:[actor],locations:{hugo:location},dt:.2});sim.advance(.2);
 }
 assert.notEqual(street.phase('hugo'),'inside');
 assert.deepEqual(events(actor),initial);
 // Merely being in a different room must not satisfy this assignment.
 sim.setWorkPresence((id,place)=>id==='hugo'&&place==='cinema');
 sim.advance(60);assert.deepEqual(events(actor),initial);
 // Confirm actual route ownership via another geometry-clear engine.
 const safe=createStreetTransitions({catalog,crowdRelief:true});
 safe.update({residents:[{...actor,x:0,z:-69}],locations:{},dt:.2});
 sim.setWorkPresence((id,place)=>safe.phase(id)==='inside'&&place===location.venueId);
 for(let i=0;i<240&&safe.phase('hugo')!=='inside';i++){
  safe.update({residents:[actor],locations:{hugo:location},dt:.2});sim.advance(.2);
 }
 assert.equal(safe.phase('hugo'),'inside');assert.ok(actor.workProgress>initial[3]);
 const before=events(actor);sim.paused=true;sim.advance(12);assert.deepEqual(events(actor),before);
});

test('Hana and Vega use real physical fixtures, never inspection from a moved or blocked anchor',t=>{
 const {point,target}=PLACE_ACCESS_INSPECTION;
 const venue=catalog.buildings.find(b=>b.id===catalog.venueBuilding.place),door=streetDoorFor(venue,'place');
 assert.ok(dist(door,target)<.01&&dist(door,point)>3&&dist(door,point)<3.5);
 for(const [id,minute,site,object] of [
  ['hana',6*60,GARDEN_CARE_ROUNDS.hana,spaces.hotspots.find(o=>o.id==='mist-regulator').interactionAnchor],
  ['vega',17*60,PLACE_ACCESS_INSPECTION,door],
 ]){
  const sim=only(id,minute),n=sim.get(id);
  assert.ok(dist(site.point,object)>1&&dist(site.point,object)<3.5);
  sim.setStreetObstacles(()=>fixtures.filter(b=>Math.abs(b.x)-b.w/2<7.45),{activities:()=>fixtures});
  const saved=sim.snapshot(0);
  const portable=parseSaveImport(prepareSaveExport(saved,{exportedAt:2000}).text).save;
  const reload=createLifeSimulation(characters.filter(row=>row.id===id),portable,0,options);
  assert.deepEqual([reload.get(id).x,reload.get(id).z],[n.x,n.z]);
  const prior=events(n);
  sim.setWorkPresence(()=>false,{outdoor:()=>false});
  sim.advance(1);assert.deepEqual(events(n),prior);assert.equal(n.outdoorWork??null,null);
  sim.setWorkPresence(()=>false,{outdoor:(actor,s)=>actor===id&&s.id===site.fixture&&dist(s.point,site.point)<.01});
  for(let i=0;i<360&&!n.outdoorWork;i++)sim.advance(.2);
  assert.ok(n.outdoorWork&&n.outdoorWork.id===site.fixture&&dist(n,site.point)<.22);
  assert.ok(n.workProgress>prior[3]);
  const blocked={...site.point,w:1,d:1};
  sim.setStreetObstacles(()=>fixtures.filter(b=>Math.abs(b.x)-b.w/2<7.45),{activities:()=>[...fixtures,blocked]});
  sim.advance(.2);
  assert.equal(n.plan.outdoor,false);
  assert.equal(n.outdoorWork,null);
  if(id==='hana')assert.ok(n.plan.gardenWorkStation);
  else {assert.equal(n.plan.place,'place');assert.equal(n.plan.advancesCraft,false);assert.equal(n.plan.communityWorkstation,undefined);}
  t.diagnostic(JSON.stringify({id,fixture:site.fixture,point:site.point,distanceToFixture:dist(site.point,object),blockedFallback:n.plan.place}));
 }
});

test('unconfirmed outreach does not earn street work, and a staffed stall must actually exist at its authored position',()=>{
 const outreach=only('ines',9*60),ines=outreach.get('ines');
 outreach.setWorkPresence(()=>false);let sawWalking=false,sawStation=false;
 for(let i=0;i<860;i++){
  outreach.advance(.2);
  if(ines.plan.outreachId){
   assert.equal(ines.plan.outreachTarget,undefined);
   sawWalking||=ines.walking;
   sawStation||=!ines.walking&&ines.route.length===0;
   assert.equal(ines.workProgress,0);
  }
 }
 assert.ok(sawWalking&&sawStation);
 assert.equal(outreach.completeNeighbourOutreach('fake'),false);
 assert.equal(ines.plan.serviceInterior,true);
 assert.equal(ines.plan.advancesCraft,false);
 assert.equal(ines.plan.communityWorkstation,undefined);
 const source=GROWTH_SITES[0],sample=only('aisha',LIFE_PROFILES.aisha.shift+10),aisha=sample.get('aisha');
 const seed=createCityDirector({residents:sample.residents,fresh:true,enableExpansion:true,minute:sample.minute});
 const saved=seed.snapshot();saved.expansion.outlets.find(o=>o.id===source.id).stage=3;
 const director=createCityDirector({residents:sample.residents,saved,enableExpansion:true,minute:sample.minute});
 sample.installDirector(director);
 assert.equal(aisha.plan.expansionTag,'exp_shift');
 sample.setWorkPresence(()=>false,{outdoor:()=>false});let old=events(aisha);
 for(let i=0;i<500&&aisha.route.length;i++)sample.advance(.2);
 assert.ok(dist(aisha,{x:source.workX,z:source.z})<.22);
 assert.deepEqual(events(aisha),old);
 sample.setWorkPresence(()=>false,{outdoor:(id,s)=>id==='aisha'&&s.id===source.id});sample.advance(10);
 assert.ok(aisha.workProgress>old[3]);
 const badStreet={...aisha.plan,key:'bogus-shift',stage:'work-a',expansionSite:'missing',streetPoint:{x:0,z:0}};
 sample.installDirector({route:()=>badStreet});
 assert.equal(aisha.plan.outdoor,false);
 assert.equal(aisha.plan.place,LIFE_PROFILES.aisha.work);
});

test('accelerated field checks do not count scheduled work before the confirmed arrival',()=>{
 const sim=only('oscar',10*60+2,{minutesPerSecond:2});
 const actor=sim.get('oscar');
 assert.equal(actor.plan.kind,'work');assert.equal(actor.plan.place,'cafe');
 let confirmed=false;
 sim.setWorkPresence((id,place)=>confirmed&&id==='oscar'&&place==='cafe');
 const initial=events(actor);
 sim.advance(32);
 assert.deepEqual(events(actor),initial,'waiting at the door yields no work, money or experience');
 confirmed=true;
 sim.advance(32);
 assert.ok(actor.xp>initial[0]);assert.ok(actor.credits>initial[2]);
});
