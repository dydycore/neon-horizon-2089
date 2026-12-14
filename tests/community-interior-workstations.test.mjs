import test from 'node:test';
import assert from 'node:assert/strict';
import {buildInteriorCatalog, ensureSafeEntrances, createInteriorRoom, layoutInteriorResidents, residentInterior} from '../interiors.mjs';

const people=['pavel','alba','visitor'].map((id,index)=>({id,profile:{index},
 plan:{kind:'work',place:'place',serviceInterior:true,communityWorkstation:id==='alba'?'party-prep':'chess-work'}}));
const catalog=ensureSafeEntrances(buildInteriorCatalog([{x:-17,z:0,w:8,d:12,h:40}],people,{place:{x:-9.5,z:0,name:'Maison des possibles'}},{streetFrontages:true}));
const room=createInteriorRoom(catalog.buildings[0],{type:'venue',venueId:'place'},people);

test('Pavel and Alba converge on their real, navigable community stations without blocking the exits',()=>{
 const result=layoutInteriorResidents(people,room);
 for(const actor of people.slice(0,2)){
  const location=residentInterior(actor,catalog),s=room.activityStations.find(s=>s.communityWorkstation===actor.plan.communityWorkstation),shown=result.find(n=>n.id===actor.id);
  assert.equal(location?.venueId,'place');
  assert.equal(shown.activityStationId,s.id);
  assert.equal(shown.activityPose,actor.id==='pavel'?'sit-work':'work');
  assert.ok(s.approach.length);
  assert.ok(shown.activityApproach.length);
  for(const anchor of [room.spawn,room.exit])assert.ok(Math.hypot(s.x-anchor.x,s.z-anchor.z)>3);
 }
 const reserved=new Set(room.activityStations.filter(s=>s.communityWorkstation).map(s=>s.id));
 assert.ok(!reserved.has(result.find(n=>n.id==='visitor').activityStationId));
 assert.ok(!reserved.has(layoutInteriorResidents([{...people[0],plan:{...people[0].plan,communityWorkstation:'party-prep'}}],room)[0].activityStationId));
 assert.ok(!reserved.has(layoutInteriorResidents([{...people[0],plan:{...people[0].plan,serviceInterior:false}}],room)[0].activityStationId));
 assert.equal(residentInterior({...people[0],plan:{...people[0].plan,serviceInterior:false}},catalog),null);
});

test('the room draws all 64 chess squares and has no new unsupported player action',()=>{
 const boxes=[];
 room.draw({box:(...args)=>boxes.push(args),sphere(){},cylinder(){}});
 const squares=boxes.filter(([x,y,z,w,h,d])=>y===1&&w===.115&&d===.115&&h===.024&&x<-4.9&&z<-3.3);
 assert.equal(squares.length,64);
 assert.equal(new Set(squares.map(v=>v[6].join(','))).size,2);
 assert.ok(!room.hotspots.some(h=>h.id==='chess-work'||h.id==='party-prep'));
});

test('at 1 PM the actual new-game work plans put Pavel and Alba at their supported community stations, not in the street',async()=>{
 const {characters}=await import('../characters.mjs');
 const {createLifeSimulation}=await import('../simulation.mjs');
 const city=createLifeSimulation(characters,null,0,{openAvenue:true,pocketVisits:true,startMinute:780,minutesPerSecond:1/60});
 const actors=['pavel','alba'].map(id=>city.get(id));
 const active=layoutInteriorResidents(actors,room);
 for(const n of actors){
  assert.equal(residentInterior(n,catalog)?.venueId,'place');
  const view=active.find(a=>a.id===n.id);
  const station=room.activityStations.find(s=>s.id===view.activityStationId);
  assert.equal(station.actorId,n.id);
  const {resolveVisibleResidentActivity}=await import('../public/visible-resident-activity.js');
  assert.match(resolveVisibleResidentActivity({...view,motionPhase:'active'},{indoors:true,stations:room.activityStations}).label,/^Prépare/);
 }
});

test('four days of the 50 work schedules leave no generic street workshop: only named work that belongs outdoors',async()=>{
 const {characters}=await import('../characters.mjs');
 const {lifePlan}=await import('../simulation.mjs');
 const outside=new Set();
 for(const n of characters)for(let minute=0;minute<4*1440;minute+=5){
  const p=lifePlan(n.id,minute,{parkPlans:true,pocketVisits:true,greenhouseWork:true});
  if(p.kind==='work'&&(p.outdoor||!p.serviceInterior&&['place','jardin'].includes(p.place)))outside.add(n.id);
 }
 assert.deepEqual([...outside].sort(),['hana','ines','rio','vega','yuna']);
});

test('a generic fallback at the Maison does not reserve a workstation or take a wage',async()=>{
 const {characters}=await import('../characters.mjs');
 const {createLifeSimulation,LIFE_PROFILES,PLACES,supperPlan,pocketParkStop}=await import('../simulation.mjs');
 const {buildServiceCatalog,cityVenueOpenAt}=await import('../services.mjs');
 const {createCityDirector}=await import('../public/city-director.js');
 const {createCityOwnership}=await import('../public/city-ownership.js');
 const services=buildServiceCatalog({profiles:LIFE_PROFILES,places:PLACES});
 const sim=createLifeSimulation(characters,null,1000,{startMinute:1080,offlineCatchUp:false,openAvenue:true,
  pocketVisits:true,autonomousLife:true,minutesPerSecond:1.5,directorFactory:simulation=>{
   const ownership=createCityOwnership({residents:simulation.residents,serviceCatalog:services});
   return createCityDirector({residents:simulation.residents,fresh:true,minute:simulation.minute,publicParkStop:pocketParkStop,
    resolveVenue:ownership.venue,venueOpenAt:(id,m)=>cityVenueOpenAt(services,id,m),supperPlan:(n,b,m)=>supperPlan(n.id,b,m)});
  }});
 for(const id of ['romy','lila']){
  const n=sim.get(id);
  assert.equal(n.plan.kind,'leisure');
  assert.match(n.plan.key,/pause-sans-poste/);
  assert.equal(n.plan.paidSideShift,false);assert.equal(n.plan.advancesCraft,false);
  assert.equal(residentInterior(n,catalog),null,'does not reserve an indoor workplace');
 }
 assert.equal(sim.get('alba').plan.kind,'work');
 assert.equal(sim.get('alba').plan.place,'cantine');
});
