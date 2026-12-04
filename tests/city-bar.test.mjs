import {test} from 'node:test';
import assert from 'node:assert/strict';
import {characters} from '../characters.mjs';
import {PLACES,LIFE_PROFILES,LATE_SLEEP_ROUTINES,lifePlan,createLifeSimulation} from '../simulation.mjs';
import {buildServiceCatalog,getVenueServiceStatus} from '../services.mjs';
import {buildInteriorCatalog,createInteriorRoom,getBuildingFloors,layoutInteriorResidents,residentInterior} from '../interiors.mjs';
import {createCityOwnership} from '../public/city-ownership.js';

function setup(){
 const buildings=[];
 for(const side of [-1,1])for(let z=22;z>-110;z-=18){
  if(z===-32)continue;
  for(const [x,w,d,h] of [[18,15,13,32],[38,18,14,60],[60,20,17,80]])buildings.push({x:side*x,z,w,d,h});
 }
 buildings.push({x:0,z:-115,w:16,d:13,h:64});
 const interiorCatalog=buildInteriorCatalog(buildings,characters,PLACES);
 const building=interiorCatalog.buildings.find(b=>b.id===interiorCatalog.venueBuilding.bar);
 const room=createInteriorRoom(building,{type:'venue',venueId:'bar'},characters);
 const serviceCatalog=buildServiceCatalog({profiles:LIFE_PROFILES,places:PLACES});
 const directory=createCityOwnership({residents:characters,interiorCatalog,serviceCatalog});
 return {interiorCatalog,building,room,serviceCatalog,directory};
}

test('the Virage is an actual public room with an accessible exterior door, landing and different identity from the café',()=>{
 const {interiorCatalog,building,room,serviceCatalog}=setup();
 const cafeId=interiorCatalog.venueBuilding.cafe;
 assert.equal(PLACES.bar.name,'Le Virage · Bar du quartier');
 assert.equal(PLACES.bar.z,-11);assert.equal(building.door.z,-14);assert.ok(building.door.x>0);
 assert.notEqual(building.id,cafeId);
 assert.equal(serviceCatalog.bar.access,'public');
 assert.match(room.title,/Virage/);assert.equal(room.identity.kind,'listeningbar');
 assert.ok(room.signs.some(s=>s.text==='LE VIRAGE'));
 const landing=getBuildingFloors(building,characters)[room.floor];
 assert.ok(landing.rooms.some(r=>r.type==='venue'&&r.venueId==='bar'));
 assert.ok(room.hotspots.some(h=>h.id==='bar-counter'&&/sans alcool/.test(h.description)));
 assert.ok(room.hotspots.some(h=>h.id==='bar-water'&&h.kind==='water'));
 assert.ok(room.hotspots.some(h=>h.id==='bar-toilet'&&h.kind==='toilet'));
});

test('Noor owns the bar, Nova and Sacha are staffed workers, and the public counter has no opening-hour gaps',()=>{
 const {interiorCatalog,serviceCatalog,directory,room}=setup(),v=directory.venue('bar');
 assert.equal(v.ownerId,'noor');assert.equal(v.operatorName,'Noor');
 assert.deepEqual(v.staff.map(s=>s.npcId).sort(),['noor','nova','sacha']);
 assert.deepEqual(v.employees.sort(),['nova','sacha']);
 assert.deepEqual(serviceCatalog.bar.windows,[{start:840,end:1440}]);
 for(const [id,begin,end,original] of [['nova',840,1080,'atelier'],['sacha',960,1200,'galerie'],['noor',1200,1440,'galerie']]){
  assert.equal(lifePlan(id,begin-225).place,original,'first job is preserved');
  assert.equal(lifePlan(id,begin).kind,'work');
  assert.equal(lifePlan(id,begin).place,'bar');
  assert.equal(lifePlan(id,end-1).place,'bar');
  assert.notEqual(lifePlan(id,end).place,'bar');
  const worker={...characters.find(c=>c.id===id),plan:lifePlan(id,begin+25),walking:false,route:[]};
  const loc=residentInterior(worker,interiorCatalog);
  const clock={minute:begin+25,catalog:serviceCatalog,residents:[worker],residentLocations:{[id]:loc}};
  assert.equal(loc?.venueId,'bar');
  assert.equal(getVenueServiceStatus('bar',clock).deskOpen,true);
  assert.equal(getVenueServiceStatus('bar',{...clock,residents:[{...worker,walking:true}]}).deskOpen,false);
  assert.equal(getVenueServiceStatus('bar',{...clock,minute:200}).venueOpen,false);
  assert.ok(layoutInteriorResidents([worker],room).some(n=>n.activityPose==='serve'));
 }
 assert.ok(serviceCatalog.atelier.roster.length>=7);
 assert.ok(serviceCatalog.galerie.roster.length>=5);
});

test('some neighbors actually travel to the listening bar after work but never gain a new involuntary late shift',()=>{
 const guests=new Set();
 for(const {id} of characters){
  let work=0;
  for(let m=0;m<4320;m+=5){
   const plan=lifePlan(id,m);
   if(plan.kind==='work')work+=5;
   if(plan.place!=='bar'||plan.kind==='work')continue;
   assert.equal(plan.kind,'leisure');
   assert.ok(m%1440>=840);
   assert.match(plan.label,/Virage/);guests.add(id);
  }
  assert.equal(work,420*3,id);
 }
 assert.ok(guests.size>=6);
});

test('four late workers sleep at different real hours, keep their jobs, and take bathroom breaks after work',()=>{
 const expected={noor:[135,510],hugo:[120,465],orion:[250,480],axel:[430,495]};
 const m=(t)=>(t+1440)%1440;
 for(const [id,[start,rest]] of Object.entries(expected)){
  const p=LATE_SLEEP_ROUTINES[id];
  assert.deepEqual([p.start,p.duration],[start,rest]);
  assert.ok(rest>=7*60&&rest<=9*60);
  assert.equal(lifePlan(id,m(start-15)).stage,'hygiene-evening');
  assert.notEqual(lifePlan(id,m(start-16)).kind,'hygiene');
  for(let i=0;i<rest;i++){const sleep=lifePlan(id,m(start+i));assert.equal(sleep.kind,'rest',id);assert.equal(sleep.place,'home');}
  assert.equal(lifePlan(id,m(start+rest)).stage,'hygiene-morning');
  assert.equal(lifePlan(id,m(start+rest+15)).stage,'breakfast');
  const all=Array.from({length:1440},(_,i)=>lifePlan(id,i));
  assert.equal(all.filter(r=>r.kind==='work').length,420,id);
  assert.equal(all.filter(r=>r.kind==='rest').length,rest,id);
  assert.equal(all.filter(r=>r.kind==='hygiene').length,30,id);
  const pShift=LIFE_PROFILES[id].shift;
  assert.equal(lifePlan(id,m(pShift)).kind,'work');
  assert.equal(lifePlan(id,m(pShift+479)).kind,'work');
 }
 assert.equal(lifePlan('noor',1439).place,'bar');
 assert.equal(lifePlan('noor',1440+135).kind,'rest');
 assert.equal(lifePlan('axel',360).kind,'work');
 assert.equal(lifePlan('axel',450).kind,'rest');
 const early=lifePlan('leon',230);assert.notEqual(early.kind,lifePlan('axel',230).kind);
});

test('bar shifts pay a bounded wage once without crediting the worker’s unrelated primary craft',()=>{
 const pay=[];
 const worker=characters.find(n=>n.id==='nova');
 const sim=createLifeSimulation([worker],{version:1,minute:900,residents:[]},1000,
  {offlineCatchUp:false,directorFactory:()=>({route:(n,p)=>p,
   wage(n,minute){pay.push([n.id,n.plan.place,minute]);return true;}})});
 const nova=sim.get('nova'),before=sim.snapshot(1000).residents[0];
 assert.equal(nova.plan.place,'bar');assert.equal(nova.plan.paidSideShift,true);
 assert.equal(nova.plan.advancesCraft,false);
 for(let i=0;i<55;i++)sim.advance(1);
 assert.equal(nova.plan.place,'bar');assert.deepEqual(pay.map(p=>p.slice(0,2)),[['nova','bar']]);
 assert.equal(nova.xp,before.xp);assert.equal(nova.project,before.project);
});
