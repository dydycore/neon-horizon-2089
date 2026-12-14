import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {characters} from '../characters.mjs';
import {createLifeSimulation,LIFE_PROFILES,PLACES,pocketParkStop,supperPlan} from '../simulation.mjs';
import {buildInteriorCatalog,ensureSafeEntrances,residentInterior} from '../interiors.mjs';
import {RELATIONSHIP_VENUES} from '../relationships.mjs';
import {buildServiceCatalog,cityVenueOpenAt} from '../services.mjs';
import {createCityDirector,DIRECTOR_PLOTS} from '../public/city-director.js';
import {createCityOwnership} from '../public/city-ownership.js';
import {createStreetSpaces} from '../public/street-spaces.js';
import {createPublicTablets} from '../public/public-tablets.js';
import {designUrbanBays} from '../public/urban-art.js';
import {GROWTH_SITES,growthSiteFootprint} from '../public/city-expansion.js';
import {createStreetTransitions} from '../public/street-transitions.js';

const DT=.25, OBSERVE=20;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const source=fs.readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
const snippet=source.slice(source.indexOf('let seed=7814'),source.indexOf('const vertexSrc'));
const buildings=new Function(snippet+';return [...colliders,{x:0,z:-115,w:16,d:13,h:64}];')();
const spaces=createStreetSpaces();
function world(minute,saved,{emptyPantry}={}){
 const serviceCatalog=buildServiceCatalog({profiles:LIFE_PROFILES,places:PLACES});
 const life=createLifeSimulation(characters,saved,86_400_000,{startMinute:minute,offlineCatchUp:false,openAvenue:true,pocketVisits:true,
  minutesPerSecond:1/60,directorFactory:sim=>{
   const listings=createCityOwnership({residents:sim.residents,serviceCatalog});
   const options={residents:sim.residents,fresh:!saved,minute:sim.minute,enableExpansion:true,publicParkStop:pocketParkStop,
    resolveVenue:listings.venue,venueOpenAt:(id,m)=>cityVenueOpenAt(serviceCatalog,id,m),businessFor:id=>listings.resident(id)?.manages.filter(v=>v.kind==='commerce'&&v.ownerId===id),
    supperPlan:(n,b,m)=>supperPlan(n.id,b,m),housingFor:()=>null};
   const director=createCityDirector(options);
   if(!emptyPantry)return director;
   const fixture=director.snapshot();fixture.people[emptyPantry].pantry=0;
   return createCityDirector({...options,saved:fixture});
  }});
 const places={...PLACES,...Object.fromEntries(RELATIONSHIP_VENUES.map(v=>[v.id,{name:v.label,...v.position}]))};
 const catalog=ensureSafeEntrances(buildInteriorCatalog(buildings,life.residents,places,{streetFrontages:true}));
 const publicTablets=createPublicTablets({catalog,places:PLACES,relationshipVenues:RELATIONSHIP_VENUES,serviceCatalog,streetSpaces:spaces.spaces});
 const fixed=[...spaces.colliders,...publicTablets.colliders,...DIRECTOR_PLOTS.map(p=>({x:p.x,z:p.z,w:2.6,d:3.65}))];
 const expansion=GROWTH_SITES.map(p=>({id:p.id,...growthSiteFootprint(p)}));
 const urbanBays=designUrbanBays({obstacles:[...buildings,...fixed,...expansion],spaces:spaces.spaces,doors:catalog.buildings.flatMap(b=>[b.door,...(b.storefronts||[]).map(s=>s.door)])});
 fixed.push(...urbanBays.flatMap(b=>b.solids));
 let fixtures=[],revision=-1;
 function actualFixtures(){
  const rev=life.director.expansion.revision;
  if(rev!==revision){revision=rev;fixtures=[...fixed,...expansion.filter(b=>(life.director.expansion.outlet(b.id)?.stage||0)>=1)];}
  return fixtures;
 }
 let canonicalRevision=-1,canonical=[];
 life.setStreetObstacles(()=>{
  actualFixtures();if(canonicalRevision!==revision){canonicalRevision=revision;canonical=[...buildings,...fixtures].filter(b=>Math.abs(b.x)-b.w/2<7.45);}
  return canonical;
 });
 const street=createStreetTransitions({catalog,crowdRelief:true,exactObstacles:actualFixtures,parkSeats:spaces.seats,publicRestAreas:spaces.spaces});
 const locate=n=>residentInterior(n,catalog);
 const render=(options={})=>street.update({residents:life.residents,locations:Object.fromEntries(life.residents.map(n=>[n.id,locate(n)])),dt:DT,...options});
 return {life,street,locate,render,catalog,fixtures:actualFixtures};
}
const rounded=p=>({x:+p.x.toFixed(2),z:+p.z.toFixed(2)});
function observe(t,{scenario,start,world:w,coverage, seconds=60}){
 const {life,street,locate,render}=w,tracks=new Map(),worst=new Map(), counts={canonical:0,render:0,queue:0,voluntary:0};
 function note(id,kind,p,destination,phase){
  let record=tracks.get(id+'|'+kind);
  if(!record||distance(record,p)>.12){record={...rounded(p),seconds:0};tracks.set(id+'|'+kind,record);}
  record.seconds+=DT;
  const key=id+'|'+kind, max=worst.get(key);
  if(!max||record.seconds>max.seconds)worst.set(key,{id,kind,seconds:record.seconds,phase,at:rounded(p),dest:destination&&rounded(destination),plan:life.get(id).plan.key,place:life.get(id).plan.place});
 }
 render();
 for(let i=0;i<seconds/DT;i++){
  life.advance(DT);const shown=new Map(render().map(r=>[r.id,r]));
  assert.ok(street.stats.lastSearches<=2);
  for(const n of life.residents){
   const record=coverage.get(n.id)||new Set();coverage.set(n.id,record);record.add(scenario);
   assert.ok(Number.isFinite(n.x)&&Number.isFinite(n.z));
   const visible=shown.get(n.id),phase=street.phase(n.id),target=n.destination;
   const routed=!!n.route.length&&!n.held;
   const intended=!!visible&&(routed||street.isInTransit(n.id)||visible.publicStroll)&&!n.held;
   const canonBlock=routed&&n.trafficWait>.45;
   const rendererBlock=intended&&phase==='street'&&!visible.walking&&routed&&distance(n,visible)>.55&&!canonBlock;
   const queued=!n.held&&street.isInTransit(n.id)&&(visible?.motionQueued||phase==='queued-exit'||phase==='deferred');
   const purposeful=!routed&&!n.held&&!queued&&!street.isInTransit(n.id);
   const metrics={canonical:canonBlock,render:rendererBlock,queue:queued,voluntary:purposeful};
   for(const [kind,on] of Object.entries(metrics)){
    const p=kind==='render'||kind==='queue'?visible||n:n;
    if(on){counts[kind]++;note(n.id,kind,p,target,phase);}
    else tracks.delete(n.id+'|'+kind);
   }
   if(routed)record.add('route');
   if(visible?.walking) record.add('visible-walk');
   if(locate(n)&&phase==='inside') record.add('room');
   if(visible||phase==='inside'||street.isInTransit(n.id))record.add('owned');
  }
 }
 const blockers=[...worst.values()].filter(x=>x.kind!=='voluntary'&&x.seconds>=OBSERVE)
  .sort((a,b)=>b.seconds-a.seconds||a.id.localeCompare(b.id));
 const duo=['pavel','alba'].map(id=>{const a=life.get(id);return {id,at:rounded(a),plan:a.plan.key,place:a.plan.place,phase:street.phase(id),route:a.route.length};});
 const pendingDoors=street.stats.reservations.filter(r=>blockers.some(b=>r.ownerId===b.id||r.queuedIds.includes(b.id)));
 t.diagnostic(JSON.stringify({scenario,start,seconds,blockers,duo,counts,pendingDoors}));
 return blockers;
}

test('fifty residents sampled in the real-time canonical and street engines, including peak place transitions',t=>{
 const coverage=new Map();
 for(const minute of [539.85,720.85,730.85,1064.85,1224.85]){
  const before=world(minute);
  observe(t,{scenario:'fresh-'+minute,start:minute,world:before,coverage});
 }
 assert.equal(coverage.size,50);
 assert.ok([...coverage.values()].every(r=>r.has('owned')&&r.size>=5));
 const routed=[...coverage].filter(([,v])=>v.has('route')).map(([id])=>id);
 const visible=[...coverage].filter(([,v])=>v.has('visible-walk')).map(([id])=>id);
 t.diagnostic(JSON.stringify({cohort:coverage.size,observedCanonicalTravel:routed.length,observedRenderedTravel:visible.length,
  noTravel:[...coverage.keys()].filter(id=>!routed.includes(id))}));
});
test('a prior session snapshot does not catch up offline, and a deliberate conversation hold stays put',t=>{
 const first=world(1019.85);first.render();first.life.advance(.25);first.render();
 const saved=first.life.snapshot(1000),w=world(saved.minute,saved);
 assert.equal(w.life.minute,saved.minute);assert.equal(w.life.offlineMinutes,0);
 const initial=w.render(),target=initial.find(n=>n.walking)||initial.find(n=>n.id==='pavel');
 assert.ok(target);
 w.life.meet(target.id);
 for(let i=0;i<24;i++){
  w.life.advance(DT);const copy=w.render().find(n=>n.id===target.id);
  assert.ok(copy&&distance(target,copy)<1e-8&&!copy.walking);
 }
 w.life.release(target.id);
 observe(t,{scenario:'resume-release',start:saved.minute,world:w,coverage:new Map(),seconds:40});
});

test('every one of fifty residents receives a real route on a staggered reinstated save',t=>{
 const seed=world(1020),checkpoint=seed.life.snapshot(1000);
 // QA snapshot only: wake everybody a short distance from the current target.
 // Each lane gets staggered origins; this is more demanding than normal shifts.
 for(const [i,r] of checkpoint.residents.entries()){
  const target=seed.life.get(r.id).destination;
  r.x=(i%2===0?1:-1)*(1.30+Math.floor(i/20)*1.15);
  r.z=Math.max(-101,Math.min(26,target.z+(i%4-1.5)*2.25+(i%2===0?4:-4)));
  if(distance(r,target)<.8)r.z+=2;
 }
 const own=world(checkpoint.minute,checkpoint),coverage=new Map();
 const blockers=observe(t,{scenario:'all-routes-restored',start:checkpoint.minute,world:own,coverage,seconds:75});
 assert.deepEqual(blockers.filter(b=>['uma','sora','ines'].includes(b.id)&&b.kind==='queue'),[]);
 const routed=[...coverage].filter(([,v])=>v.has('route')).map(([id])=>id);
 const visible=[...coverage].filter(([,v])=>v.has('visible-walk')).map(([id])=>id);
 t.diagnostic(JSON.stringify({cohort:coverage.size,observedCanonicalTravel:routed.length,observedRenderedTravel:visible.length,
  noVisibleTravel:[...coverage.keys()].filter(id=>!visible.includes(id))}));
 assert.equal(coverage.size,50);
 assert.equal(routed.length,50);
 assert.equal(visible.length,50);
});

test('building-9 hall and separate sport, police and music portals are traversable across preserved plot stages',()=>{
 const w=world(1020),b=w.catalog.buildings.find(x=>x.id==='building-9');
 assert.ok(b);
 const portals=[{door:b.door,venueId:'archives'},...b.storefronts];
 assert.deepEqual(portals.map(x=>x.venueId).sort(),['archives','musique','police','sport']);
 const saved=w.life.director.snapshot(),owners=['nova','jade','amir'];
 for(let stage=0;stage<=2;stage++){
  const plots=DIRECTOR_PLOTS.map((p,i)=>({id:p.id,stage,npc:owners[i],minute:100}));
  const households=createCityDirector({residents:w.life.residents,saved:{...saved,plots},enableExpansion:true,minute:1020});
  assert.deepEqual(households.snapshot().plots,plots);
  for(const {door,venueId} of portals){
   const engine=createStreetTransitions({catalog:w.catalog,crowdRelief:true,exactObstacles:w.fixtures});
   const n={id:'probe',x:door.x-Math.sin(door.yaw)*2.8,z:door.z+Math.cos(door.yaw)*2.8,route:[],walking:false};
   const loc={buildingId:b.id,type:'venue',venueId};
   engine.update({residents:[n]});
   for(let i=0;i<26;i++)engine.update({residents:[n],locations:{probe:loc},dt:.2});
   assert.equal(engine.phase('probe'),'inside',venueId+' stage '+stage);
  }
 }
});

test('temporary obstruction releases its reservation and reopens only by a real swept entrance',()=>{
 const w=world(1020),b=w.catalog.buildings.find(x=>x.id==='building-9'),door=b.door;
 let blockers=[{x:door.x,z:door.z,w:.8,d:.8}];
 const engine=createStreetTransitions({catalog:w.catalog,crowdRelief:true,exactObstacles:()=>blockers});
 const n={id:'probe',x:door.x-Math.sin(door.yaw)*2.8,z:door.z+Math.cos(door.yaw)*2.8,route:[],walking:false};
 const loc={buildingId:b.id,type:'venue',venueId:'archives'};
 engine.update({residents:[n]});
 for(let i=0;i<80;i++){
  const [body]=engine.update({residents:[n],locations:{probe:loc},dt:.25});
  assert.ok(body.physicalAccessBlocked);assert.equal(engine.phase('probe'),'access-blocked');
  assert.equal(engine.stats.reservations.length,0);assert.equal(engine.stats.lastSearches,0);
 }
 blockers=[];
 let walked=false;
 for(let i=0;i<35;i++){
  const [body]=engine.update({residents:[n],locations:{probe:loc},dt:.2});
  if(body?.walking)walked=true;
 }
 assert.equal(walked,true);assert.equal(engine.phase('probe'),'inside');
});

test('ARCH-T07: a real physical trip through the Poste threshold is distinct from the request and contact',async t=>{
 const {createNeighbourhoodDispatch,PATROL_TEAM,urgentPatrolCall}=await import('../public/neighbourhood-dispatch.js');
 const {createInteriorRoom,layoutInteriorResidents}=await import('../interiors.mjs');
 const {createInteriorMotion}=await import('../public/interior-motion.js');
 const {runInNewContext}=await import('node:vm');
 const w=world(810),{life,street,locate,render,catalog}=w,events=[],trace=new Set();
 const service=buildServiceCatalog({profiles:LIFE_PROFILES,places:PLACES});
 const baseAt=(id,m)=>life.calendarPlan(id,m);
 const atDesk=id=>life.get(id)?.plan.stage==='patrol-meeting'&&locate(life.get(id))?.venueId==='police'
  &&!street.isInTransit(id)&&!street.ownsStreet(id)&&street.phase(id)==='inside';
 const dispatch=createNeighbourhoodDispatch({readAgent:life.get,baseAt,
  deskOpen:m=>cityVenueOpenAt(service,'police',m)===true,atDesk,
  estimate:id=>Math.hypot(life.get(id).x-PLACES.police.x,life.get(id).z-PLACES.police.z),
  onChange:r=>events.push(r)});
 life.installResidentDirections((n,b,m)=>dispatch.plan(n,b,m));
 const room=createInteriorRoom(catalog.buildings.find(b=>b.id===catalog.venueBuilding.police),{type:'venue',venueId:'police'},life.residents);
 const motion=createInteriorMotion({layoutResidents:layoutInteriorResidents});
 const context={explore:{current:{venueId:'police'}},life,started:true,document:{hidden:false},
  player:{x:0,z:0},renderNpcs:[],neighbourhoodDispatch:dispatch};
 const reach=source.slice(source.indexOf('function residentWithinReach('),source.indexOf('const AIR_RIDE_STATUS'));
 const opener=source.slice(source.indexOf('function patrolConversationOpener('),source.indexOf('function patrolLine('));
 const contact=runInNewContext(reach+opener+';patrolConversationOpener',context);
 let opened,actor,previousPhase;
 render();
 for(let step=0;step<2400;step++){
  life.advance(.25);
  const shown=render(),members=life.residents.filter(n=>locate(n)?.venueId==='police'&&street.phase(n.id)==='inside');
  const arrivingIds=actor&&previousPhase==='entering'&&street.phase(actor)==='inside'?[actor]:[];
  context.renderNpcs=motion.update({room,residents:members,allResidents:life.residents,dt:.25,arrivingIds});
  dispatch.tick({minute:life.minute,active:true});
  if(!opened){
   const possible=PATROL_TEAM.find(id=>!urgentPatrolCall(id,Math.floor(life.minute))&&['social','leisure','errand'].includes(baseAt(id,life.minute).kind));
   const clerk=['ines','sora'].find(id=>locate(life.get(id))?.venueId==='police'&&street.phase(id)==='inside');
   if(!possible||!clerk)continue;
   const r=dispatch.request({clerk,minute:life.minute,confirmed:true});
   if(!r)continue;
   opened=r.opened;
   assert.notEqual(r.state,'met');assert.equal(dispatch.meet(r.agent,life.minute),false);
  }
  const r=dispatch.view(); actor=r.agent??actor;
  if(!r.agent)continue;
  const n=life.get(r.agent),s=shown.find(x=>x.id===r.agent);
  if(n.plan.stage==='patrol-meeting'&&n.route.length)trace.add('route');
  if(s?.walking)trace.add('visible walking');
  previousPhase=street.phase(r.agent);
  if(previousPhase==='entering')trace.add('threshold');
  if(r.state==='present'){
   assert.ok(atDesk(r.agent));assert.ok(catalog.venueBuilding.police);
   assert.notEqual(events.at(-1).state,'met');
   const inside=context.renderNpcs.find(x=>x.id===r.agent);
   if(!inside)continue;
   Object.assign(context.player,{x:inside.x+.85,z:inside.z});
   if(inside.motionPhase==='arriving'){
    trace.add('interior arrival');assert.equal(contact(n,null),null);continue;
   }
   if(inside.motionPhase!=='active')continue;
   Object.assign(context.player,{x:inside.x,z:inside.z+5});
   assert.equal(contact(n,null),null);
   Object.assign(context.player,{x:inside.x+.85,z:inside.z});
   assert.equal(contact(n,null,{resume:true}),null);
   assert.match(contact(n,null),/L’accueil m’a transmis ta demande/);
   assert.equal(contact(n,null),null);
   trace.add('in-person contact');break;
  }
 }
 t.diagnostic(JSON.stringify({minute:life.minute,actor,trace:[...trace],events,phase:street.phase(actor),plan:actor&&life.get(actor).plan}));
 assert.ok(opened&&['route','visible walking','threshold','interior arrival','in-person contact'].every(x=>trace.has(x)));
 assert.equal(dispatch.view().state,'met');
});


test('the real Alba/Vega week keeps its obligations and books the first valid shared slot',async t=>{
 const {createCityOutings}=await import('../public/city-outings.js');
 const service=buildServiceCatalog({profiles:LIFE_PROFILES,places:PLACES});
 const {life}=world(860),a=life.get('alba'),b=life.get('vega');
 const free=p=>p&&['social','leisure'].includes(p.kind)&&!p.communityDuty&&!p.serviceInterior&&!p.meetingId&&(!p.directorTag||p.directorTag==='visit')&&!p.expansionSite;
 let shared=0,longest=0,streak=0;const windows=[];
 for(let minute=0;minute<7*1440;minute++){
  if(free(life.calendarPlan(a.id,minute))&&free(life.calendarPlan(b.id,minute))){shared++;streak++;longest=Math.max(longest,streak);}
  else {if(streak>=28)windows.push([minute-streak,minute]);streak=0;}
 }
 t.diagnostic(JSON.stringify({shared,longest,windows}));
 assert.ok(windows.length>0);
 const [start,end]=windows[0];
 assert.ok(end-start>=28,'the full meeting fits the updated schedules');
 const quarter=Math.ceil(start/15)*15;
 const booked=quarter+28<=end?quarter:start;
 // Make only the conversation setup available in this fixture. The
 // availability resolver uses the unmodified authored calendars.
 for(const n of [a,b])Object.assign(n,{plan:{kind:'social',key:'test-pause',place:'place'},walking:false,route:[],held:false,sleeping:false,busy:false,energy:85,hunger:20,toilet:20,social:n.id==='alba'?12:68});
 const outings=createCityOutings({residents:life.residents,planAt:life.calendarPlan,relation:()=>({friendship:72,love:63}),motivated:true,places:{place:PLACES.place},
  isOpen:(id,m)=>cityVenueOpenAt(service,id,m)});
 const now=start-45,result=outings.scene(a,b,{minute:now,place:'place'});
 assert.ok(result);assert.equal(result.outing.status,'planned');
 assert.equal(result.outing.start,booked);assert.equal(result.outing.metAt,null);
 assert.ok(outings.complete(result.outing,{minute:now+1}));
 assert.equal(outings.bookedSlot(a.id,booked-1),null);
 assert.equal(outings.bookedSlot(a.id,booked).place,'place');
});

test('a guest attending supper at the same refuge cannot fulfill a scheduled date',async t=>{
 const {createCityOutings}=await import('../public/city-outings.js');
 const {createInteriorRoom,layoutInteriorResidents}=await import('../interiors.mjs');
 const {createInteriorMotion}=await import('../public/interior-motion.js');
 const start=2980,ids=['alba','vega'];
 // A resident with provisions would cook at home instead of taking the emergency meal.
 const {life,street,locate,render,catalog}=world(start-1,null,{emptyPantry:'vega'});
 const service=buildServiceCatalog({profiles:LIFE_PROFILES,places:PLACES});
 const marks=[],trace=new Map(ids.map(id=>[id,new Set()]));
 const saved={version:1,rows:[{from:'alba',to:'vega',venue:'place',created:start-45,start,status:'planned',reason:'',metAt:null}]};
 const outings=createCityOutings({residents:life.residents,saved,places:PLACES,planAt:life.calendarPlan,
  isOpen:(id,m)=>cityVenueOpenAt(service,id,m),onAction:r=>marks.push(r)});
 // A previously accepted date can only run if urgent needs are clear.
 for(const id of ids)Object.assign(life.get(id),{hunger:id==='vega'?62:24,toilet:27,energy:73});
 life.installResidentDirections((n,b,m)=>outings.plan(n,b,m));
 const room=createInteriorRoom(catalog.buildings.find(b=>b.id===catalog.venueBuilding.place),{type:'venue',venueId:'place'},life.residents);
 const motion=createInteriorMotion({layoutResidents:layoutInteriorResidents});
 const previous=new Map();let vegaAtSupper=false;
 render();
 for(let i=0;i<1800&&!marks.length;i++){
  life.advance(DT);
  const projection=render(),arrivals=ids.filter(id=>street.phase(id)==='inside'&&previous.get(id)==='entering');
  const inside=life.residents.filter(n=>locate(n)?.venueId==='place'&&street.phase(n.id)==='inside');
  const actors=motion.update({room,residents:inside,allResidents:life.residents,dt:DT,arrivingIds:arrivals});
  const located=n=>{
   const loc=locate(n),actor=actors.find(a=>a.id===n.id);
   return loc?.venueId==='place'&&actor?.motionPhase==='active'&&!street.isInTransit(n.id)&&!street.ownsStreet(n.id)?loc:null;
  };
  for(const id of ids){
   const ph=street.phase(id),n=life.get(id),actor=actors.find(a=>a.id===id),body=projection.find(a=>a.id===id);
   previous.set(id,ph);
   if(n.plan.stage!=='outing')continue;
   if(body?.walking)trace.get(id).add('walked');
   if(ph==='entering')trace.get(id).add('door');
   if(actor?.motionPhase==='arriving')trace.get(id).add('indoor route');
   if(located(n))trace.get(id).add('at venue');
  }
  const vega=life.get('vega');
  if(vega.plan.kind==='meal'&&located(vega))vegaAtSupper=true;
  const before=ids.every(id=>!!located(life.get(id)));
  outings.advance({minute:life.minute,locate:located});
  if(!before)assert.equal(marks.length,0);
 }
 t.diagnostic(JSON.stringify({minute:life.minute,each:ids.map(id=>[id,[...trace.get(id)],life.get(id).plan]),marks}));
 assert.ok(vegaAtSupper,'Vega really reaches the same room, but for another action');
 assert.equal(marks.length,0);assert.equal(outings.report('alba')[0].status,'planned');
 assert.ok(['walked','door','indoor route','at venue'].every(phase=>trace.get('alba').has(phase)));
});

test('a newly active expansion kiosk does not seal Gallery visitors inside',()=>{
 const w=world(0), gallery=w.catalog.buildings.flatMap(b=>(b.storefronts||[]).map(f=>({...f,buildingId:b.id}))).find(f=>f.venueId==='galerie');
 assert.ok(gallery);
 const recup=GROWTH_SITES.find(s=>s.id==='recup');
 const initial=w.fixtures();
 const kiosk={id:'commerce-'+recup.id,...growthSiteFootprint(recup)};
 let fixtures=initial;
 const engine=createStreetTransitions({catalog:w.catalog,crowdRelief:true,exactObstacles:()=>fixtures});
 const body={id:'test-visitor',x:0,z:-72,route:[],plan:{key:'visit-gallery',kind:'leisure',place:'galerie'}};
 const loc={type:'venue',venueId:'galerie',buildingId:gallery.buildingId};
 engine.update({residents:[body],locations:{[body.id]:loc}});
 assert.equal(engine.phase(body.id),'inside');
 fixtures=[...initial,kiosk];
 body.plan={key:'after-gallery',kind:'leisure',place:'place',outdoor:true};
 let wentOut=false;
 for(let i=0;i<240;i++){
  const rows=engine.update({residents:[body],locations:{},dt:.05});
  if(rows.some(n=>n.id===body.id))wentOut=true;
  if(engine.phase(body.id)==='street')break;
 }
 assert.ok(wentOut);
 assert.equal(engine.phase(body.id),'street');
 assert.ok(!engine.stats.blockedBuildings.some(b=>b.buildingId===gallery.buildingId+':galerie'));
});
