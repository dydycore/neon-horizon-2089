import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as pilot from '../public/resident-careers.js';
import {buildServiceCatalog,getVenueServiceStatus} from '../services.mjs';
import {createLifeSimulation,LIFE_PROFILES,PLACES,supperPlan} from '../simulation.mjs';

const start=2300,end=2540,venue='electronique';
function fixture(){
 const roster=[{npcId:'lucas',blocks:[{start:860,duration:240}]},{npcId:'malik',blocks:[{start:860,duration:240}]}];
 const catalog={[venue]:{roster,windows:[{start:860,end:1100}],openingStarts:[860],alwaysAvailable:[]}};
 const cast=['lucas','malik'].map(id=>({id,plan:{place:venue,kind:'work'},route:[]}));
 const publicDesk={type:'venue',venueId:venue,buildingId:'desk'};
 const locations={lucas:publicDesk,malik:null};
 const col={qualification:2,planAt:()=>({kind:'leisure',place:'parc'}),offer:true,exercise:true,work:true};
 const args={
  skillLevel:(id,skill)=>id==='malik'&&skill==='repair'?col.qualification:0,
  planAt:(...x)=>col.planAt(...x),
  observe:(kind,ctx)=>kind==='consent'?col.offer:kind==='exercise'?col.exercise:
   col.work&&getVenueServiceStatus(venue,{minute:ctx.minute,catalog,residents:cast,residentLocations:locations}).staffPresentIds.includes('malik'),
  location:id=>locations[id], onReceipt:r=>f.receipts.push(r),
 };
 const f={col,cast,locations,publicDesk,args,receipts:[],make(argsPatch={}){return pilot.createAudioReliefPilot?.({...args,...argsPatch});}};
 return f;
}
test('a qualified volunteer cannot free Lucas by abandoning an overlapping duty or a protected need',()=>{
 const f=fixture(),p=f.make();
 assert.ok(p,'a pilot controller Propose → Consent → Exercise → Witness is required');
 assert.deepEqual(p.propose({start,end,minute:2000}),{ok:true});
 f.col.planAt=(_,m)=>m===start+12?{kind:'work',place:'fabrique'}:{kind:'leisure'};
 assert.deepEqual(p.accept({actor:'malik',minute:2100}),{ok:false,reason:'schedule'});
 assert.equal(p.snapshot().row.accepted,null);
 f.col.planAt=(_,m)=>m===start+13?{kind:'meal',place:'cantine'}:{kind:'leisure'};
 assert.equal(p.accept({actor:'malik',minute:2100}).reason,'schedule');
 f.col.planAt=()=>({kind:'leisure'});f.col.qualification=1;
 assert.equal(p.accept({actor:'malik',minute:2100}).reason,'skill');
 f.col.qualification=2;f.col.offer=false;
 assert.equal(p.accept({actor:'malik',minute:2100}).reason,'consent');
 assert.equal(p.snapshot().row.relay,null);
});

test('real desk presence and a witnessed handoff are separate from acceptance, preserved once after reload',()=>{
 const f=fixture();let p=f.make();
 assert.equal(p.propose({start,end,minute:2000}).ok,true);
 assert.equal(p.accept({actor:'malik',minute:2080}).ok,true);
 assert.equal(p.handoff({minute:start}).reason,'unprepared');
 assert.equal(p.exercise({actor:'malik',minute:2100}).ok,true);
 p=f.make({saved:p.snapshot()});
 assert.equal(p.handoff({minute:start}).reason,'presence');
 f.locations.malik={...f.publicDesk,buildingId:'other'};
 assert.equal(p.handoff({minute:start}).reason,'presence');
 f.locations.malik=f.publicDesk;f.cast[1].walking=true;
 assert.equal(p.handoff({minute:start}).reason,'work');
 f.cast[1].walking=false;f.col.work=false;
 assert.equal(p.handoff({minute:start}).reason,'work');
 f.col.work=true;
 f.col.planAt=(_,m)=>m===start+1?{kind:'work',place:'fabrique'}:{kind:'leisure'};
 assert.equal(p.handoff({minute:start}).reason,'schedule');
 f.col.planAt=()=>({kind:'leisure'});
 assert.equal(p.handoff({minute:start+1}).ok,true);
 assert.equal(f.receipts.length,1);
 p=f.make({saved:p.snapshot()});
 assert.equal(p.snapshot().row.relay,start+1);
 assert.equal(p.handoff({minute:start+2}).reason,'duplicate');
 assert.equal(f.receipts.length,1);
});

test('expired, unknown-calendar and malformed relay records do not turn into evidence',()=>{
 const f=fixture(),p=f.make();
 assert.equal(p.propose({start:start+1,end,minute:2000}).reason,'window');
 assert.equal(p.propose({start,end,minute:2000}).ok,true);
 f.col.planAt=()=>null;
 assert.equal(p.accept({actor:'malik',minute:2080}).reason,'schedule');
 f.col.planAt=()=>({kind:'leisure'});
 assert.equal(p.accept({actor:'malik',minute:2080}).ok,true);
 f.col.exercise=false;assert.equal(p.exercise({actor:'malik',minute:2100}).reason,'exercise');
 f.col.exercise=true;assert.equal(p.exercise({actor:'malik',minute:2100}).ok,true);
 assert.equal(p.handoff({minute:end}).reason,'window');
 const saved=p.snapshot();saved.row.accepted=null;saved.row.relay=start;
 assert.equal(f.make({saved}).snapshot().row,null);
 assert.equal(f.receipts.length,0);
});

test('the simulated encounter must finish its actual acceptance before consent can be recorded',async()=>{
 const {createNeighbourLife}=await import('../public/neighbour-life.js');
 const shop={type:'venue',venueId:venue,buildingId:'desk'};
 const make=(id,x,kind)=>({id,x,z:1,plan:{kind,place:venue,key:id+'-now'},hunger:20,energy:85,route:[],credits:45});
 const malik=make('malik',1,'errand'),lucas=make('lucas',0,'work');
 let willing=false;
 const adapter=pilot.createAudioReliefConsent?.({planAt:()=>({kind:'errand'}),skillLevel:()=>2,location:()=>shop,willing:()=>willing});
 assert.ok(adapter);
 assert.ok(adapter.pilot.propose({start,end,minute:2000}).ok);
 const view={place:venue,minute:2050};
 assert.equal(adapter.scene(malik,lucas,view),null);
 willing=true;
 const conversations=createNeighbourLife({residents:[malik,lucas],groundedOnly:true,purposefulSpeech:true,
  worldScene:adapter.scene,onHire:adapter.complete});
 function step(time){conversations.advance({time,minute:2050,locate:()=>shop});}
 step(0);
 assert.equal(adapter.pilot.snapshot().row.accepted,null);
 const forged=adapter.scene(malik,lucas,view);
 assert.ok(forged);
 assert.equal(adapter.complete({id:'audio-relief'},2050,{outcome:'complete',place:venue,lines:forged.lines.map(l=>[l.speakerId,l.text])}),false);
 for(let time=.25;time<65&&adapter.pilot.snapshot().row.accepted===null;time+=.25)step(time);
 const published=conversations.archive().rows.find(r=>r.outcome==='complete'&&r.lines.some(l=>l[0]==='malik'&&l[1].includes('J’accepte')));
 assert.ok(published,'accepted in an actual exchange');
 assert.equal(adapter.pilot.snapshot().row.accepted,2050);
 assert.equal(adapter.pilot.snapshot().row.exchange,undefined);
 assert.equal(adapter.pilot.snapshot().row.exercise,null);
 assert.equal(adapter.pilot.snapshot().row.relay,null);
});

test('an interrupted relay scene does not silently accept or schedule anything',async()=>{
 const {createNeighbourLife}=await import('../public/neighbour-life.js');
 const place={type:'venue',venueId:venue,buildingId:'desk'};
 const male={id:'malik',x:1,z:1,plan:{kind:'errand',place:venue,key:'m'},route:[],energy:90,hunger:20};
 const incumbent={id:'lucas',x:0,z:1,plan:{kind:'work',place:venue,key:'l'},route:[],energy:90,hunger:20};
 const adapter=pilot.createAudioReliefConsent({planAt:()=>({kind:'errand'}),skillLevel:()=>2,location:()=>place,willing:()=>true});
 adapter.pilot.propose({start,end,minute:2000});
 const sim=createNeighbourLife({residents:[male,incumbent],worldScene:adapter.scene,onHire:adapter.complete,groundedOnly:true,purposefulSpeech:true});
 for(let t=0;t<40;t+=.25){
  sim.advance({time:t,minute:2050,locate:()=>place});
  if(sim.archive().rows.some(r=>r.lines.length===2)){male.held=true;sim.advance({time:t+1,minute:2050,locate:()=>place});break;}
 }
 assert.ok(sim.archive().rows.some(r=>r.outcome==='interrupted'&&r.lines.length===2));
 assert.equal(adapter.pilot.snapshot().row.accepted,null);
 assert.equal(adapter.pilot.snapshot().row.relay,null);
 assert.equal(incumbent.plan.kind,'work');
});

test('une preuve audio supervisée dépend du signal observé et non d’une promesse de réparer',()=>{
 const f=fixture();
 f.locations.malik=f.publicDesk;
 let active=true;
 const trial=pilot.createAudioRelayExercise?.({start,location:id=>f.locations[id],active:()=>active});
 assert.ok(trial,'il manque un exercice audio mesurable');
 const p=f.make({observe:(kind,ctx)=>kind==='exercise'?trial.witness(ctx):f.args.observe(kind,ctx)});
 assert.equal(p.propose({start,end,minute:2000}).ok,true);
 assert.equal(p.accept({actor:'malik',minute:2080}).ok,true);
 const step=(action,minute,actor='malik')=>trial.act({action,actor,minute});
 assert.equal(step('reference',2085).ok,true);
 assert.equal(step('suspect',2086).reading,'parasites');
 assert.equal(step('accuser-lecteur',2087).ok,false);
 assert.equal(p.exercise({actor:'malik',minute:2087}).reason,'exercise');
 assert.equal(step('remplacement',2088,'lucas').ok,false);
 assert.equal(step('remplacement',2088).ok,true);
 active=false;
 assert.equal(step('contre-essai',2089).ok,false);
 active=true;f.locations.lucas=null;
 assert.equal(step('contre-essai',2090).ok,false);
 f.locations.lucas=f.publicDesk;
 assert.equal(step('contre-essai',2091).reading,'signal-clair');
 assert.equal(trial.witness({start:start+1440,candidate:'malik',incumbent:'lucas',accepted:2080,minute:2091}),false);
 assert.equal(trial.witness({start,candidate:'malik',incumbent:'lucas',accepted:2091,minute:2091}),false);
 assert.equal(p.exercise({actor:'malik',minute:2091}).ok,true);
 assert.equal(p.snapshot().row.relay,null,'un essai réussi ne constitue jamais une relève');
 assert.equal(p.handoff({minute:start}).ok,true);
 assert.equal(f.receipts.length,1);
});

test('Tome II : distinguer une confirmation déclarée du contre-essai sur des cas hors du parcours nominal',()=>{
 const cases=[
  {id:'parcours complet',steps:['reference','suspect','remplacement','contre-essai'],expected:true},
  {id:'annonce sans contre-essai',steps:['reference','suspect','remplacement'],expected:false},
  {id:'contre-essai demandé en premier',steps:['contre-essai'],expected:false},
  {id:'superviseur quitte avant le contrôle',steps:['reference','suspect','remplacement','contre-essai'],depart:3,expected:false},
  {id:'changement de bâtiment après le résultat',steps:['reference','suspect','remplacement','contre-essai'],otherBench:true,expected:false}
 ];
 let unsupportedClaims=0,unsupportedWitnesses=0,validWitnesses=0;
 for(const scenario of cases){
  for(const mode of ['déclaration','preuve']){
   const f=fixture();f.locations.malik=f.publicDesk;
   const bench=pilot.createAudioRelayExercise({start,location:id=>f.locations[id],active:()=>true});
   const relay=f.make({observe:(kind,ctx)=>kind==='exercise'?(mode==='déclaration'||bench.witness(ctx)):f.args.observe(kind,ctx)});
   assert.equal(relay.propose({start,end,minute:2040}).ok,true);
   assert.equal(relay.accept({actor:'malik',minute:2050}).ok,true);
   scenario.steps.forEach((action,i)=>{
    if(i===scenario.depart)f.locations.lucas=null;
    bench.act({actor:'malik',action,minute:2060+i});
   });
   if(scenario.otherBench)f.locations.lucas=f.locations.malik={...f.publicDesk,buildingId:'another-bench'};
   const observed=relay.exercise({actor:'malik',minute:2067}).ok;
   if(mode==='déclaration'&&observed&&!scenario.expected)unsupportedClaims++;
   if(mode==='preuve'){
    if(observed&&!scenario.expected)unsupportedWitnesses++;
    if(observed&&scenario.expected)validWitnesses++;
    assert.equal(observed,scenario.expected,scenario.id);
   }
   assert.equal(relay.snapshot().row.relay,null);
   assert.equal(f.receipts.length,0);
  }
 }
 assert.deepEqual({unsupportedClaims,unsupportedWitnesses,validWitnesses},{unsupportedClaims:4,unsupportedWitnesses:0,validWitnesses:1});
});

test('un conflit d’horaire connu donne un refus parlé, pas un accord que le moteur rejettera',async()=>{
 const {createNeighbourLife}=await import('../public/neighbour-life.js');
 const place={type:'venue',venueId:venue,buildingId:'desk'};
 const actors=[
  {id:'malik',x:1,z:1,plan:{kind:'errand',place:venue,key:'m'},route:[],energy:90,hunger:20},
  {id:'lucas',x:0,z:1,plan:{kind:'work',place:venue,key:'l'},route:[],energy:90,hunger:20},
 ];
 const adapter=pilot.createAudioReliefConsent({planAt:(_id,m)=>m===start+30?{kind:'meal'}:{kind:'leisure'},skillLevel:()=>2,location:()=>place,willing:()=>true});
 assert.ok(adapter.pilot.propose({start,end,minute:2000}).ok);
 const spoken=createNeighbourLife({residents:actors,worldScene:adapter.scene,onHire:adapter.complete,groundedOnly:true,purposefulSpeech:true});
 for(let t=0;t<56;t+=.25)spoken.advance({time:t,minute:2050,locate:()=>place});
 const row=spoken.archive().rows.find(r=>r.outcome==='deferred'&&r.lines.some(l=>l[1].includes('quart')));
 assert.ok(row,'le conflit doit rester visible dans cet échange');
 assert.doesNotMatch(row.lines.map(l=>l[1]).join(' '),/J’accepte/);
 assert.ok(row.lines.some(l=>l[0]==='malik'&&/horaire|engagement/.test(l[1])));
 assert.equal(adapter.pilot.snapshot().row.accepted,null);
 assert.equal(adapter.pilot.snapshot().row.relay,null);
 assert.equal(actors[1].plan.kind,'work');
});

test('calendar witness catches the supper omitted by a raw schedule in the proposed relief',()=>{
 const catalog=buildServiceCatalog({profiles:LIFE_PROFILES,places:PLACES});
 const [block]=catalog[venue].roster.find(r=>r.npcId==='lucas').blocks;
 assert.deepEqual([block.start,block.duration],[860,240]);
 const life=createLifeSimulation([],null,0,{openAvenue:true,pocketVisits:true,foundPropertyRound:true,minutesPerSecond:1/60});
 const planAt=(id,t)=>{
  const base=life.calendarPlan(id,t);
  return supperPlan(id,base,t)||base;
 };
 const f=fixture(),raw=f.make({planAt:life.calendarPlan}),live=f.make({planAt});
 for(const p of [raw,live])assert.equal(p.propose({start,end,minute:start-1}).ok,true);
 const check={actor:'malik',minute:start-1};
 assert.equal(raw.assessConsent(check).ok,true,'base calendar alone would give a false green');
 assert.equal(live.assessConsent(check).reason,'schedule','the authored meal closes that offer');
 assert.equal(live.snapshot().row.accepted,null);
});
