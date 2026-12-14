import test from 'node:test';
import assert from 'node:assert/strict';
import {characters} from '../characters.mjs';
import {createLifeSimulation,lifePlan,LIFE_PROFILES,PLACES,pocketParkStop,supperPlan} from '../simulation.mjs';
import {buildServiceCatalog,cityVenueOpenAt} from '../services.mjs';
import {createCityDirector} from '../public/city-director.js';
import {createCityOwnership} from '../public/city-ownership.js';
import {createInteriorRoom,residentInterior,layoutInteriorResidents} from '../interiors.mjs';
import {createInteriorMotion} from '../public/interior-motion.js';
import {prepareSaveExport,parseSaveImport} from '../public/save-transfer.js';
import {residentActivityPose} from '../public/visuals.js';
import {REAL_GAME_MINUTES_PER_SECOND,advanceSessionGame} from '../public/real-game-clock.js';

const at=(minute,ids=['kael'],saved=null,options={})=>createLifeSimulation(characters.filter(n=>ids.includes(n.id)),saved,1e9,{startMinute:minute,minutesPerSecond:REAL_GAME_MINUTES_PER_SECOND,offlineCatchUp:false,openAvenue:true,pocketVisits:true,...options});
const play=(s,seconds)=>{for(let t=0;t<seconds;t+=.25)advanceSessionGame(s,Math.min(.25,seconds-t));};
const building={id:'test-home-tower',label:'Tour de test',floorCount:10,venueIds:[],apartmentIds:characters.map(n=>n.id)};
const roomOf=(n,options={})=>createInteriorRoom(building,{type:'apartment',residentId:n.id},[n],options);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);

// This uses the production clock rate and life simulator, not an invented
// history, timetable inspection or single direct call to grant a completion.
test('cleaning and tidying complete autonomously at home, with no credit or job grant',()=>{
 const sim=at(1280),n=sim.get('kael'),before={credits:n.credits,project:n.project,xp:n.xp};
 assert.equal(n.plan.homeTask,'clean');assert.equal(n.plan.place,'home');assert.equal(n.walking,false);assert.equal(n.homeRoutine.seconds,0);assert.equal(n.homeRoutine.last,undefined);
 assert.equal(residentInterior(n,{homeBuilding:{kael:building.id}}).buildingId,building.id);
 play(sim,18.75);assert.equal(n.homeRoutine.last,undefined);
 play(sim,.5);assert.equal(n.homeRoutine.last.task,'clean');assert.equal(n.plan.homeTask,'tidy');assert.equal(n.homeRoutine.care,70);
 play(sim,17);assert.equal(n.homeRoutine.last.task,'tidy');assert.equal(n.plan.homeTask,'personal');assert.equal(n.homeRoutine.care,77);
 const learned=structuredClone(n.homeRoutine.last);
 play(sim,120);assert.deepEqual(n.homeRoutine.last,learned);assert.equal(n.journal.length,2);assert.match(n.journal[0].text,/nettoyé le comptoir/);assert.match(n.journal[1].text,/remis de l’ordre/);
 assert.deepEqual({credits:n.credits,project:n.project,xp:n.xp},before);
});

test('pause, hidden, a held resident, and a closed tab do not finish a chore; export continues only the remaining work',()=>{
 const sim=at(1280),n=sim.get('kael');play(sim,7.25);assert.equal(n.homeRoutine.seconds,7.25);
 sim.paused=true;assert.equal(advanceSessionGame(sim,4),0);sim.paused=false;
 assert.equal(advanceSessionGame(sim,4,{active:false}),0);assert.equal(advanceSessionGame(sim,3600),0);
 sim.meet('kael');play(sim,16);sim.release('kael');assert.equal(n.homeRoutine.seconds,7.25);assert.equal(n.homeRoutine.last,undefined);
 const raw=sim.snapshot(1000),save=prepareSaveExport(raw,{exportedAt:2000});
 const restored=at(500,['kael'],parseSaveImport(save.text).save),r=restored.get('kael');
 assert.equal(restored.minute,sim.minute);assert.deepEqual(r.homeRoutine,n.homeRoutine);assert.equal(restored.offlineMinutes,0);
 play(restored,11.5);assert.equal(r.homeRoutine.last,undefined);play(restored,.75);
 assert.equal(r.homeRoutine.last.task,'clean');
 const one=r.homeRoutine.last.id;
 const post=at(500,['kael'],parseSaveImport(prepareSaveExport(restored.snapshot(1000),{exportedAt:2000}).text).save);
 assert.equal(post.get('kael').homeRoutine.last.id,one);play(post,1);
 assert.equal(post.get('kael').journal.filter(e=>e.text.includes('nettoyé le comptoir')).length,1);
 const invalid=JSON.parse(save.text);invalid.save.residents[0].homeRoutine.seconds=500;
 assert.throws(()=>parseSaveImport(JSON.stringify(invalid)),{code:'INVALID_SAVE'});
 const legacy=structuredClone(raw);delete legacy.residents[0].homeRoutine;
 assert.deepEqual(parseSaveImport(JSON.stringify(legacy)).save,legacy);
});

test('a loaded resident walks all the way home before earning household progress',()=>{
 const saved={version:1,minute:1280,residents:[{id:'kael',x:5.6,z:22,credits:61}]};
 const sim=at(500,['kael'],saved),n=sim.get('kael'),origin={x:n.x,z:n.z};
 assert.equal(n.plan.homeTask,'clean');assert.ok(n.walking);assert.equal(residentInterior(n,{homeBuilding:{kael:building.id}}),null);
 play(sim,3);assert.ok(dist(n,origin)>1);assert.equal(n.homeRoutine.seconds,0);
 let diff=0;
 for(let i=0;i<400&&n.walking;i++){const old={x:n.x,z:n.z};play(sim,.25);diff=Math.max(diff,dist(n,old));}
 assert.equal(n.walking,false);assert.ok(diff<.5);assert.equal(n.homeRoutine.last,undefined);assert.ok(n.homeRoutine.seconds<=.25);
 play(sim,19);assert.equal(n.homeRoutine.last.task,'clean');assert.equal(n.credits,61);
});

test('real household poses use actual kitchen, lounge and desk stations; walking stays on an unobstructed route',()=>{
 const sim=at(1280),n=sim.get('kael'),r=roomOf(n),motion=createInteriorMotion({layoutResidents:layoutInteriorResidents});
 let [current]=motion.update({room:r,residents:[n],dt:0});
 assert.equal(current.activityPose,'home-clean');assert.equal(residentActivityPose(current,1).prop,'cloth');
 assert.notDeepEqual(residentActivityPose(current,1).hands,residentActivityPose(current,2).hands);
 const start=current.activityStationId;
 let moving=0,seenTidy=false,seenBox=false,seenSofa=false;
 for(let i=0;i<460;i++){
  play(sim,.1);const previous=current;
  [current]=motion.update({room:r,residents:[n],dt:.1});
  assert.ok(dist(current,previous)<.22);
  const support=r.activityStations.find(s=>s.id===current.activityStationId)?.supportCollider;
  for(let j=0;j<r.colliders.length;j++)if(j!==support){const c=r.colliders[j];assert.ok(Math.abs(c.x-current.x)>=c.w/2+.31-1e-5||Math.abs(c.z-current.z)>=c.d/2+.31-1e-5,'no passage inside furniture');}
  if(current.walking){moving++;assert.equal(current.activityPose,'walk');}
  if(current.activityPose==='home-tidy'){seenTidy=true;assert.notEqual(current.activityStationId,start);seenBox||=residentActivityPose(current,i*.1).prop==='sorting-box';}
  if(current.activityPose==='sit-social')seenSofa=true;
 }
 assert.ok(moving>10&&seenTidy&&seenBox&&seenSofa);
 const full=at(1280,characters.map(n=>n.id));for(const actor of full.residents){
  const room=roomOf(actor,{apartmentFormat:{label:'Loft',layoutScale:1.03}});
  const slots=['clean','tidy','project','personal'].map(homeTask=>layoutInteriorResidents([{...actor,plan:{kind:'leisure',place:'home',homeTask}}],room)[0]?.activityStationId);
  assert.equal(slots.filter(Boolean).length,4,actor.id);assert.equal(new Set(slots).size,4,actor.id);
 }
});

test('residents leave a closed-venue outdoor fallback, keep protected obligations, and vary later household work',t=>{
 const service=buildServiceCatalog({profiles:LIFE_PROFILES,places:PLACES});
 const sim=at(1200,characters.map(n=>n.id),null,{directorFactory:s=>{
  const ownership=createCityOwnership({residents:s.residents,serviceCatalog:service});
  return createCityDirector({residents:s.residents,resolveVenue:ownership.venue,fresh:true,minute:s.minute,publicParkStop:pocketParkStop,
   supperPlan:(n,b,m)=>supperPlan(n.id,b,m),venueOpenAt:(id,m)=>cityVenueOpenAt(service,id,m)});
 }});
 const initial=sim.residents.filter(n=>n.plan.stage==='closed-venue'&&n.plan.outdoor),moved=new Set(),completed=new Set(),preserved=new Set();
 const first=new Map(initial.map(n=>[n.id,{x:n.x,z:n.z}]));
 assert.ok(initial.length>=3,'real service director has closed-venue fallbacks at this hour');
 const workers=sim.residents.filter(n=>n.plan.kind==='work').map(n=>n.id);
 for(let i=0;i<600;i++){
  play(sim,.25);
  for(const n of initial){if(dist(n,first.get(n.id))>2)moved.add(n.id);if(n.homeRoutine?.last&&n.plan.place==='home')completed.add(n.id);}
  for(const id of workers)if(sim.get(id).plan.kind==='work')preserved.add(id);
 }
 assert.equal(moved.size,initial.length);assert.ok(completed.size>=Math.ceil(initial.length*.65),[...completed].join(','));
 assert.equal(workers.length,preserved.size);
 const variants=new Set();for(let day=0;day<4;day++){
  const m=1280+day*1440,solo=at(m),n=solo.get('kael');
  if(n.plan.homeTask){play(solo,40);variants.add(n.journal.map(r=>r.text).join('|'));}
  for(const delta of [0,80,200,355,480,850,950,1370,1410]){
   const minute=LIFE_PROFILES.kael.shift+day*1440+delta,expected=lifePlan('kael',minute),actual=at(minute).get('kael').plan;
   if(['work','meal','rest','hygiene'].includes(expected.kind))assert.equal(actual.key,expected.key);
  }
 }
 assert.ok(variants.size>=3);t.diagnostic(JSON.stringify({closedOutdoor:initial.length,moved:moved.size,completedAtHome:completed.size,protectedWorkers:workers.length,homeVariations:variants.size}));
});

test('a blocked route to the home counter cannot credit an unobserved chore',()=>{
 const sim=at(1280),n=sim.get('kael');
 let witnessed=false;
 sim.setHouseholdPresence?.((id,key,task)=>witnessed&&id===n.id&&key===n.plan.key&&task==='clean');
 play(sim,20);
 assert.equal(n.homeRoutine.seconds,0);
 assert.equal(n.homeRoutine.last,undefined);
 witnessed=true;play(sim,7.25);
 assert.equal(n.homeRoutine.seconds,7.25);
 witnessed=false;play(sim,20);assert.equal(n.homeRoutine.seconds,7.25);
 witnessed=true;play(sim,12);
 assert.equal(n.homeRoutine.last.task,'clean');
 assert.equal(n.plan.homeTask,'tidy');
});
