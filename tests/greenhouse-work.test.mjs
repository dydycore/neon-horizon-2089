import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {characters} from '../characters.mjs';
import {createLifeSimulation,LIFE_PROFILES,PLACES,lifePlan} from '../simulation.mjs';
import {buildServiceCatalog,cityVenueOpenAt} from '../services.mjs';
import {createCityDirector} from '../public/city-director.js';
import {createCityOwnership} from '../public/city-ownership.js';
import {buildInteriorCatalog,ensureSafeEntrances,residentInterior,createInteriorRoom,layoutInteriorResidents} from '../interiors.mjs';
import {createInteriorMotion} from '../public/interior-motion.js';
import {createStreetTransitions} from '../public/street-transitions.js';
import {advanceSessionGame,REAL_GAME_MINUTES_PER_SECOND} from '../public/real-game-clock.js';
const players=['nami','yuna','finn'];
const source=fs.readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
const geometry=source.slice(source.indexOf('let seed=7814'),source.indexOf('const vertexSrc'));
const walls=new Function(geometry+';return colliders;')();
const services=buildServiceCatalog({profiles:LIFE_PROFILES,places:PLACES});
function at(saved=null){return createLifeSimulation(characters,null===saved?null:saved,3000,{startMinute:540,openAvenue:true,pocketVisits:true,offlineCatchUp:false,minutesPerSecond:REAL_GAME_MINUTES_PER_SECOND,directorFactory:sim=>{
 const own=createCityOwnership({residents:sim.residents,serviceCatalog:services});
 return createCityDirector({residents:sim.residents,resolveVenue:own.venue,venueOpenAt:(id,m)=>cityVenueOpenAt(services,id,m),minute:sim.minute});
 }});}
const fit=(p,rect,r=.31)=>Math.abs(p.x-rect.x)>=rect.w/2+r-1e-5||Math.abs(p.z-rect.z)>=rect.d/2+r-1e-5;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const location=(s,n,c)=>residentInterior(s.get(n),c);

test('at 09:00 Nami, Yuna and Finn are working at separate real greenhouse planters, not on the street',()=>{
 const s=at(),c=ensureSafeEntrances(buildInteriorCatalog(walls,s.residents,PLACES,{streetFrontages:true}));
 const building=c.buildings.find(b=>b.id===c.venueBuilding.jardin);assert.ok(building);
 for(const id of players){
  const n=s.get(id);assert.equal(n.plan.kind,'work');assert.equal(n.plan.place,'jardin');
  assert.equal(n.plan.serviceInterior,true);assert.equal(n.plan.outdoor,undefined);assert.equal(n.publicMotion,null);
  assert.deepEqual(location(s,id,c),{type:'venue',buildingId:building.id,venueId:'jardin'});
  assert.ok(Math.abs(n.z+17)<3,'exterior arrival projects near the actual garden rather than along the avenue');
 }
 const rows=players.map(id=>s.get(id));
 const room=createInteriorRoom(building,{type:'venue',venueId:'jardin'},s.residents);
 const metro=new Map(room.activityStations.map(a=>[a.id,a]));
 const assigned=layoutInteriorResidents(rows,room);
 assert.deepEqual(assigned.map(a=>[a.x,a.z]),[[3.28,-1.5],[-3.28,-6.8],[3.28,4]]);
 assert.equal(new Set(assigned.map(a=>a.activityStationId)).size,3);
 for(const actor of assigned){
  assert.equal(actor.activityPose,'work');assert.ok(metro.get(actor.activityStationId)?.approach?.length);
  assert.ok(room.colliders.every(c=>fit(actor,c)));
  assert.ok(room.colliders.some(c=>c.w===3.8&&c.d===2.3&&Math.sign(c.x)===Math.sign(actor.x)&&c.z===actor.z));
 }
 const street=createStreetTransitions({catalog:c,exactObstacles:()=>walls});
 const scene=street.update({residents:rows,locations:Object.fromEntries(rows.map(n=>[n.id,residentInterior(n,c)])),dt:0});
 assert.equal(scene.length,0,'no copy remaining on the road for settled greenhouse workers');
});

test('existing save positions walk through the actual door and to their allocated planter without replacing the save',()=>{
 const legacy={version:1,minute:540,residents:players.map((id,i)=>({id,x:5.1,z:-9.5+i*3,credits:31+i}))};
 const s=at(legacy),c=ensureSafeEntrances(buildInteriorCatalog(walls,s.residents,PLACES,{streetFrontages:true}));
 const saved=structuredClone(legacy),rows=players.map(id=>s.get(id));
 assert.ok(rows.every(n=>n.walking&&residentInterior(n,c)===null));
 const street=createStreetTransitions({catalog:c,crowdRelief:true,exactObstacles:()=>walls});
 const building=c.buildings.find(b=>b.id===c.venueBuilding.jardin);
 const doors=street.update({residents:rows,locations:{},dt:0});assert.equal(doors.length,3);
 const room=createInteriorRoom(building,{type:'venue',venueId:'jardin'},s.residents),indoors=createInteriorMotion({layoutResidents:layoutInteriorResidents});
 indoors.update({room,residents:[],dt:0});
 let streetFrames=0,interiorFrames=0,done=[];
 for(let i=0;i<920;i++){
  advanceSessionGame(s,.15);
  const loc=Object.fromEntries(rows.map(n=>[n.id,residentInterior(n,c)]));
  const outside=street.update({residents:rows,locations:loc,dt:.15});
  const inside=rows.filter(n=>loc[n.id]&&!street.ownsStreet(n.id)&&!street.isInTransit(n.id));
  const rendered=indoors.update({room,residents:inside,allResidents:rows,dt:.15});
  assert.equal(new Set([...outside,...rendered].map(n=>n.id)).size,outside.length+rendered.length,'one copy per resident');
  for(const n of outside){assert.ok(walls.every(w=>fit(n,w)));if(n.walking)streetFrames++;}
  for(const n of rendered){assert.ok(room.colliders.every(w=>fit(n,w)));if(n.walking)interiorFrames++;}
  done=rendered.filter(n=>n.motionPhase==='active'&&n.activityStationId);
  if(done.length===3)break;
 }
 assert.ok(streetFrames>10);assert.ok(interiorFrames>10);assert.equal(done.length,3);
 assert.ok(done.every(a=>done.every(b=>a===b||dist(a,b)>.645)));
 assert.deepEqual(legacy,saved);assert.deepEqual(rows.map(n=>n.credits),[31,32,33]);
});

test('same schedules, meals, pay labels and separate public itineraries: no new task is claimed',()=>{
 const options={parkPlans:true,pocketVisits:true};
 for(const id of ['iris','nami','yuna','finn','hana'])for(let minute=0;minute<2880;minute+=5){
  const old=lifePlan(id,minute,options),current=lifePlan(id,minute,{...options,greenhouseWork:true});
  if(!current.gardenWorkStation){assert.deepEqual(current,old);continue;}
  assert.equal(old.kind,'work');assert.equal(old.place,'jardin');assert.ok(!old.outdoor);
  const {serviceInterior,gardenWorkStation,...rest}=current;
  assert.ok(serviceInterior);assert.ok(gardenWorkStation);assert.deepEqual(rest,old);
 }
 const yuna=lifePlan('yuna',402,{...options,greenhouseWork:true});
 assert.equal(yuna.careFixture,'resonant-membranes');assert.equal(yuna.stewardVenue,'east-resonance');assert.equal(yuna.gardenWorkStation,undefined);
});
