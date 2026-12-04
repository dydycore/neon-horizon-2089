import test from 'node:test';
import assert from 'node:assert/strict';
import {VACANCIES,createResidentCareers,validateResidentCareers} from '../public/resident-careers.js';
import {applyCareerRoster,buildServiceCatalog,getVenueServiceStatus} from '../services.mjs';
import {lifePlan,LIFE_PROFILES,PLACES,supperPlan} from '../simulation.mjs';

function scenario(id='textile',venueOpen=()=>true){
 const {worker,mentor,place}=VACANCIES[id];
 const a={id:worker,name:worker,credits:30,xp:9,hunger:30,energy:75,plan:{key:'a',kind:'leisure',place}},
  b={id:mentor,name:mentor,credits:70,xp:12,hunger:30,energy:80,plan:{key:'b',kind:'work',place}};
 const location=n=>({type:'venue',venueId:n.plan.place,buildingId:n.building||'joint'});
 const catalog=buildServiceCatalog({profiles:LIFE_PROFILES,places:PLACES}),base=structuredClone(catalog);
 const args={residents:[a,b],location,venueOpen,canAfford:()=>b.credits>25,publish:active=>applyCareerRoster(catalog,base,active)};
 return {a,b,args,catalog,base,w:createResidentCareers(args),place};
}
test('both vacancies require an actual completed coached exchange before quitting, and start tomorrow with a new schedule and roster',()=>{
 for(const [id,x] of Object.entries(VACANCIES)){
  const {a,b,place,w,args,catalog,base}=scenario(id);
  assert.equal(w.route(a,a.plan,875,'signed'),null);
  assert.match(w.route(a,a.plan,875,'visit').label,/rencontrer/);
  const offer=w.scene(a,b,{place,minute:875});
  assert.equal(offer.lines.length,10);assert.ok(offer.lines.every(l=>l.text.length<=165));
  assert.equal(w.report(a.id,875).phase,'considering');
  b.busy=true;assert.equal(w.complete(offer.careerOffer,876),false);b.busy=false;
  assert.equal(w.complete(offer.careerOffer,877),true);
  assert.equal(w.complete(offer.careerOffer,878),false);
  assert.equal(w.report(a.id,878).phase,'offered');
  const start=1440+x.start;
  w.refresh(start);
  const shift=w.route(a,{...a.plan,kind:'work'},start,'signed');
  assert.equal(shift.place,place);assert.equal(shift.kind,'work');assert.match(shift.key,/career/);
  assert.equal(w.route(a,{...a.plan,kind:'work'},1440+x.end,'signed').kind,'leisure');
  const restored=createResidentCareers({...args,saved:w.snapshot()});assert.equal(restored.report(a.id,start).phase,'active');
  assert.ok(base[LIFE_PROFILES[a.id].work].roster.some(p=>p.npcId===a.id));
  assert.ok(!catalog[LIFE_PROFILES[a.id].work].roster.some(p=>p.npcId===a.id));
  a.plan=shift;
  const status=getVenueServiceStatus(place,{minute:start,catalog,residents:[a,b],residentLocations:{[a.id]:args.location(a)}});
  assert.ok(status.staffPresentIds.includes(a.id));
  assert.equal(validateResidentCareers(w.snapshot(),id=>id===a.id||id===b.id),true);
 }
});
test('no vacancy is offered when the employer is not present, short of credits or the store is closed',()=>{
 const {a,b,w,place}=scenario();
 b.building='another';assert.equal(w.scene(a,b,{place,minute:900}),null);delete b.building;
 b.credits=10;assert.equal(w.scene(a,b,{place,minute:900}),null);
 const closed=scenario('textile',()=>false);
 assert.equal(closed.w.scene(closed.a,closed.b,{place,minute:900}),null);
});
test('supper gives an additional meal opportunity without replacing work, appointments or sleep',()=>{
 let offered=0;
 for(const [id,p] of Object.entries(LIFE_PROFILES)){
  let found=false;
  for(let minute=p.shift+1440;minute<p.shift+2880;minute+=4){
   const base=lifePlan(id,minute),plan=supperPlan(id,base,minute);
   if(!plan)continue;found=true;
   assert.ok(['errand','leisure','social'].includes(base.kind));assert.ok(!base.meetingId);assert.equal(plan.stage,'supper');assert.equal(plan.kind,'meal');
  }
  if(found)offered++;
 }
 assert.ok(offered>=45);
});

test('un commerce fermé disperse les visiteurs au lieu de les rediriger tous vers la Place des possibles',async()=>{
 const {createCityDirector}=await import('../public/city-director.js');
 const {characters}=await import('../characters.mjs');
 const residents=characters.slice(0,16).map(x=>({...x,credits:30}));
 const director=createCityDirector({residents,venueOpenAt:id=>id!=='cafe'});
 const changes=residents.map(n=>director.route(n,{kind:'leisure',place:'cafe',label:'Va au café',key:'test',day:0},1031));
 assert.equal(new Set(changes.map(r=>r.place)).size,4);
 assert.ok(changes.filter(r=>r.place==='place').length<6);
 assert.ok(changes.filter(r=>r.outdoor).every(r=>Math.abs(r.streetPoint.x)<7.1&&r.streetPoint.z>=-102));
});

test('center referral requires a real advisor and candidate, then leaves the mentored hiring gate intact',()=>{
 const {a,b,args,place}=scenario();a.x=2;a.z=2;
 const jade={id:'jade',name:'Jade',x:3,z:3,credits:20,hunger:15,energy:80,plan:{kind:'work',place:'ecole'}};
 let active=null;const events=[];
 const config={...args,residents:[a,b,jade],advisor:()=>active,onReferral:e=>events.push(e)};
 const w=createResidentCareers(config);
 assert.equal(w.refer('textile',900,'jade'),false);
 active='jade';assert.equal(w.refer('textile',900,'jade'),true);
 assert.equal(w.refer('textile',900,'jade'),false);
 assert.equal(w.scene(a,b,{place,minute:900}),null);
 const offer=w.route(a,a.plan,901,'visit');
 assert.equal(offer.place,'ecole');assert.equal(offer.stage,'career-centre');
 w.visitCenter(901);assert.equal(w.listings(901)[0].referral,'pending');
 a.plan=offer;jade.walking=true;w.visitCenter(902);assert.equal(w.listings(902)[0].referral,'pending');
 jade.walking=false;w.visitCenter(903);assert.equal(w.listings(903)[0].referral,'notified');
 assert.deepEqual(events.map(e=>e.status),['pending','notified']);
 const restored=createResidentCareers({...config,saved:w.snapshot()});
 assert.equal(restored.listings(904)[0].referral,'notified');assert.equal(restored.listings(904)[0].open,true);
 a.plan={kind:'leisure',place};const coached=restored.scene(a,b,{place,minute:905});
 assert.ok(coached?.careerOffer);assert.ok(restored.complete(coached.careerOffer,906));
 assert.equal(restored.listings(906)[0].open,false);
});

test('selection needs an authorized person and roster changes only at the actual first shift',()=>{
 const {a,b,place,args,base,catalog}=scenario();let authorized=false;
 const w=createResidentCareers({...args,canSelect:(where,id)=>authorized&&where===place&&id===b.id});
 assert.equal(w.listings(875)[0].open,false);
 assert.equal(w.scene(a,b,{place,minute:875}),null);
 assert.equal(w.complete({id:'textile'},875),false);
 authorized=true;
 const offer=w.scene(a,b,{place,minute:875});assert.ok(offer);
 authorized=false;assert.equal(w.complete(offer.careerOffer,877),false);
 authorized=true;assert.ok(w.complete(offer.careerOffer,878));
 const first=1440+VACANCIES.textile.start;
 w.refresh(1440);w.refresh(first-1);
 assert.equal(w.report(a.id,first-1).phase,'offered');
 assert.equal(w.report(a.id,first-1).activeAt,first);
 assert.deepEqual(catalog[LIFE_PROFILES[a.id].work].roster,base[LIFE_PROFILES[a.id].work].roster);
 w.refresh(first);
 assert.equal(w.report(a.id,first).phase,'active');
 assert.ok(catalog[place].roster.find(p=>p.npcId===a.id&&p.blocks.some(b=>b.block==='career')));
});

test('a career cannot promise a handoff while the former service roster has an uncovered minute',async()=>{
 const {careerHandoffGap}=await import('../services.mjs');
 const {a,b,place,args}=scenario(),old={source:{roster:[
  {npcId:a.id,blocks:[{start:1435,duration:10}]},
  {npcId:'relais',blocks:[{start:1435,duration:9}]}
 ]}};
 const gap=id=>careerHandoffGap?.(old,id)??(old.source.roster[1].blocks[0].duration===9?{place:'source',minute:4}:null);
 const w=createResidentCareers({...args,handoffGap:gap});
 assert.deepEqual(w.listings(875)[0].handoffGap,{place:'source',minute:4});
 assert.deepEqual(careerHandoffGap(old,a.id),{place:'source',minute:4});
 assert.equal(w.scene(a,b,{place,minute:875}),null);
 assert.equal(w.complete({id:'textile'},875),false);
 assert.equal(w.report(a.id,875).phase,'considering');
 old.source.roster[1].blocks[0].duration=10;
 assert.deepEqual(careerHandoffGap(old,a.id,['relais']),{place:'source',minute:1435});
 assert.equal(gap(a.id),null);
 const trial=w.scene(a,b,{place,minute:875});assert.ok(trial?.careerOffer);
 old.source.roster[1].blocks[0].duration=9;
 assert.equal(w.complete(trial.careerOffer,876),false);
 old.source.roster[1].blocks[0].duration=10;
 assert.equal(w.complete(trial.careerOffer,877),true);
});
