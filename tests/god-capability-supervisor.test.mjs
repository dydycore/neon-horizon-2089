import test from 'node:test';
import assert from 'node:assert/strict';
import {createGodWorkshop,validateGodWorkshop,queueExternalScreenVerification} from '../public/god-workshop.js';
import {createCinemaSurfaceCases,CINEMA_SURFACE} from '../public/cinema-surface.js';

function fixture({saved,scope={cycle:'daybook-a',version:'v106'},time=50,builder=true}={}){
 const workshop=createGodWorkshop(saved);
 let owner=true,active=true;const trusted=new Map();
 const supervisor=workshop.capabilitySupervisor({authority:()=>owner,active:()=>active,scope:()=>scope,minute:()=>time,
  builderAvailable:()=>builder,witness:({receipt})=>trusted.get(receipt)});
 const capability='projector-action',venue='building-8:venue:cinema';
 const request=()=>supervisor.request({capability,venue});
 const advance=(ticket,step,receipt)=>supervisor.advance({capability,ticket,step,receipt});
 const control=(ticket,action)=>supervisor.control({capability,ticket,action});
 const observe=(ticket,token,fields)=>trusted.set(token,{...scope,generation:ticket.generation,capability,minute:time,...fields});
 return {reference:scope,workshop,supervisor,request,advance,control,observe,venue,
  pause(v){active=!v;},owner(v){owner=v;},time(v){time=v;},scope(v){scope=v;},builder(v){builder=v;}};
}
test('without an installed builder, God persists a named blocked task rather than pretending to deliver',()=>{
 const f=fixture({builder:false}), first=f.request();
 const blocked=f.advance(first,'delegate');
 assert.equal(f.supervisor.tasks()[0].stage,'no_builder');
 assert.equal(f.advance(blocked,'confirm',{success:true}),null);
 assert.equal(f.workshop.record({kind:'capacite',target:first.target,reason:'cap_active',minute:50}),null);
 assert.equal(f.workshop.verify({kind:'capacite',target:first.target,proof:'capacity_effect_seen',minute:50}),null);
 assert.ok(validateGodWorkshop(f.workshop.snapshot()));
 const r=fixture({saved:f.workshop.snapshot(),time:400,builder:false});
 assert.equal(r.supervisor.tasks()[0].stage,'no_builder');
 const other=r.workshop.capabilitySupervisor({authority:()=>false,active:()=>true,scope:()=>f.reference,minute:()=>400});
 assert.equal(other.request({capability:'lamp-module'}),null);
 assert.equal(r.workshop.revision,0);
});
test('interruption/reload invalidates late build results; candidate cycle and release are required',()=>{
 const f=fixture(),delegated=f.advance(f.request(),'delegate');
 f.observe(delegated,'stale',{result:'tests-passed'});
 const wait=f.advance(delegated,'wait');
 const interrupted=f.control(wait,'interrupt');
 const r=fixture({saved:f.workshop.snapshot(),time:80});
 r.pause(true);assert.equal(r.control(interrupted,'resume'),null);
 r.pause(false);const resumed=r.control(interrupted,'resume');assert.ok(resumed);
 r.owner(false);assert.equal(r.advance(resumed,'delegate'),null);
 r.owner(true);const newBuild=r.advance(resumed,'delegate');assert.ok(newBuild);
 assert.equal(r.advance(delegated,'tested','stale'),null);
 r.observe(newBuild,'wrong-release',{result:'tests-passed',version:'v105'});
 assert.equal(r.advance(newBuild,'tested','wrong-release'),null);
 r.scope({cycle:'daybook-b',version:'v106'});assert.ok(r.supervisor.tasks()[0].stale);
 assert.equal(r.advance(newBuild,'tested','wrong-release'),null);
});
test('tested/release-active are distinct from observed action; the actual cinema frame proof closes only once',()=>{
 const f=fixture(),s=createCinemaSurfaceCases(),delegated=f.advance(f.request(),'delegate');
 f.observe(delegated,'tests',{result:'tests-passed'});
 const checked=f.advance(delegated,'tested','tests');assert.ok(checked);
 f.observe(checked,'launch',{result:'release-active'});
 const launched=f.advance(checked,'activate','launch');assert.ok(launched);
 assert.equal(f.supervisor.tasks()[0].state,'diagnostic');
 const roomId=f.venue,film='last-tram',at=50,r=s.start({roomId,film,requester:'hugo',at});
 const frame={roomId,screenId:CINEMA_SURFACE.id,sequence:r.sequence,attempt:r.attempts,at,sampleMask:3,visible:true};
 assert.equal(s.observe({...frame,mediaTime:0,sample:501}),false);
 assert.equal(f.advance(launched,'confirm','first-frame'),null);
 assert.equal(s.observe({...frame,mediaTime:.1,sample:502}),true);
 const proof=s.live();
 f.observe(launched,'observed',{result:'engine-and-scene',scene:proof.roomId,effectId:proof.screenId,minute:proof.verifiedAt});
 assert.ok(f.advance(launched,'confirm','observed'));
 assert.equal(f.advance(launched,'confirm','observed'),null);
 const row=f.supervisor.tasks()[0];assert.equal(row.state,'verified');assert.equal(row.proof,'capacity_effect_seen');
});

test('a loaded external screen complaint opens one scoped and durable task in the real workshop',async()=>{
 const {parseSaveImport,prepareSaveExport}=await import('../public/save-transfer.js');
 const {createLifeSimulation}=await import('../simulation.mjs');
 const {characters}=await import('../characters.mjs');
 const f=fixture({builder:false});
 const queue=ctx=>queueExternalScreenVerification(f.supervisor,ctx);
 const live={scene:'cinema',readerActive:true,url:'https://example.invalid/private'};
 assert.equal(queue({scene:'atelier',readerActive:true}),null);
 assert.equal(queue({scene:'cinema',readerActive:false}),null);
 f.pause(true);assert.equal(queue(live),null);f.pause(false);
 f.owner(false);assert.equal(queue(live),null);f.owner(true);
 const row=queue(live);
 assert.equal(row.stage,'no_builder');
 assert.equal(row.proof,null);
 const rev=f.workshop.revision;
 assert.equal(queue(live).target,row.target);
 assert.equal(f.workshop.revision,rev);
 const checkpoint=f.workshop.snapshot();
 assert.doesNotMatch(JSON.stringify(checkpoint),/private|https/);
 const date=Date.UTC(2026,10,29),base=createLifeSimulation(characters,null,date).snapshot(date);
 const restored=parseSaveImport(prepareSaveExport({...base,godWorkshop:checkpoint},{exportedAt:date}).text).save;
 assert.equal(fixture({saved:restored.godWorkshop,builder:false}).supervisor.tasks()[0].reason,'cap_no_builder');
 assert.equal(fixture({saved:restored.godWorkshop,scope:{cycle:'daybook-a',version:'next'}}).supervisor.tasks()[0].stale,true);
});

test('bounded mandate renewal does not permit an expired or replaced builder to report a result',()=>{
 const f=fixture(),first=f.advance(f.request(),'delegate');
 const renew=ticket=>f.supervisor.renew({capability:'projector-action',ticket});
 f.time(54);assert.equal(renew(first),true);
 f.time(55);assert.equal(f.supervisor.reconcile(),0);
 f.time(59);assert.equal(renew(first),false);
 f.observe(first,'late',{result:'tests-passed'});
 assert.equal(f.advance(first,'tested','late'),null);
 f.pause(true);assert.equal(f.supervisor.reconcile(),0);
 f.pause(false);assert.equal(f.supervisor.reconcile(),1);
 assert.equal(f.supervisor.reconcile(),0);
 const [waiting]=f.supervisor.tasks();assert.equal(waiting.stage,'waiting');assert.equal(waiting.proof,null);
 const replacement=f.advance(f.request(),'delegate');assert.ok(replacement.generation>first.generation);
 assert.equal(f.advance(first,'tested','late'),null);
 f.observe(replacement,'new',{result:'tests-passed'});
 assert.ok(f.advance(replacement,'tested','new'));
 assert.equal(f.supervisor.tasks()[0].proof,null);
});

test('after a reload, a saved delegation keeps its case but never inherits the old execution lease',()=>{
 const f=fixture(),ticket=f.advance(f.request(),'delegate');
 const reopened=fixture({saved:f.workshop.snapshot(),time:51});
 reopened.observe(ticket,'old',{result:'tests-passed'});
 assert.equal(reopened.advance(ticket,'tested','old'),null);
 assert.equal(reopened.supervisor.reconcile(),1);
 const resumed=reopened.request();
 assert.equal(resumed.target,ticket.target);assert.ok(resumed.generation>ticket.generation);
 assert.equal(reopened.supervisor.tasks()[0].stage,'waiting');
 assert.ok(validateGodWorkshop(reopened.workshop.snapshot()));
});

test('suspending and resuming a blocked capability does not invent a builder or duplicate the case',()=>{
 const f=fixture({builder:false}),first=f.advance(f.request(),'delegate');
 const held=f.control(first,'interrupt');assert.ok(held);
 assert.equal(f.request(),null);
 const resumed=f.control(held,'resume');assert.ok(resumed);
 assert.equal(f.supervisor.tasks()[0].stage,'no_builder');
 assert.equal(f.advance(first,'delegate'),null);
 assert.equal(f.supervisor.tasks().length,1);
});

test('repeated releases do not fill the journal with unbuilt copies of the same real cinema issue',()=>{
 let saved,old;
 for(let version=1;version<=11;version++){
  const f=fixture({saved,scope:{cycle:'daybook-a',version:'v'+version},builder:false,time:50+version});
  const task=queueExternalScreenVerification(f.supervisor,{scene:'cinema',readerActive:true});
  assert.equal(task.stage,'no_builder');assert.equal(task.proof,null);assert.equal(task.version,'v'+version);
  assert.ok(f.supervisor.tasks().length<=8);
  assert.ok(f.supervisor.tasks().filter(r=>!r.stale).length===1);
  if(version===1)old={target:task.target,generation:task.count};
  else assert.equal(f.supervisor.advance({capability:task.capability,ticket:old,step:'confirm',receipt:'old-proof'}),null);
  saved=f.workshop.snapshot();assert.ok(validateGodWorkshop(saved));
 }
 const rollback=fixture({saved,scope:{cycle:'daybook-a',version:'v1'},builder:false,time:101});
 const task=queueExternalScreenVerification(rollback.supervisor,{scene:'cinema',readerActive:true});
 assert.equal(task.target,old.target);assert.ok(task.count>old.generation);
 assert.equal(rollback.supervisor.control({capability:task.capability,ticket:old,action:'interrupt'}),null);
});

test('a new scope never evicts suspended work or a different capability to make room',()=>{
 let saved;
 for(let version=1;version<=8;version++){
  const f=fixture({saved,scope:{cycle:'daybook-a',version:'v'+version},time:50+version,builder:false});
  const blocked=f.advance(f.request(),'delegate');
  assert.ok(f.control(blocked,'interrupt'));
  saved=f.workshop.snapshot();
 }
 const last=fixture({saved,scope:{cycle:'daybook-a',version:'v9'},time:100,builder:false});
 assert.equal(last.request(),null);
 assert.deepEqual(last.workshop.snapshot(),saved);
 assert.equal(queueExternalScreenVerification(last.supervisor,{scene:'cinema',readerActive:true}),null);
});

test('returning to a release still in the journal retires old activation before a new mandate',()=>{
 const a={cycle:'daybook-a',version:'v136'},b={cycle:'daybook-a',version:'v137'};
 const f=fixture({scope:a});
 const delegated=f.advance(f.request(),'delegate');
 f.observe(delegated,'compiled',{result:'tests-passed'});
 const tested=f.advance(delegated,'tested','compiled');
 f.observe(tested,'active',{result:'release-active'});
 const activated=f.advance(tested,'activate','active');
 assert.ok(activated);
 const next=fixture({scope:b,saved:f.workshop.snapshot(),time:51});
 const nextTask=next.request();
 assert.ok(nextTask.generation>activated.generation);
 const saved=JSON.parse(JSON.stringify(next.workshop.snapshot())),back=fixture({scope:a,saved,time:52});
 back.observe(activated,'late',{result:'engine-and-scene',scene:back.venue,effectId:'screen'});
 assert.equal(back.supervisor.tasks().find(r=>r.target===activated.target).stale,true);
 assert.equal(back.advance(activated,'confirm','late'),null);
 assert.equal(back.control(activated,'interrupt'),null);
 const fresh=back.request();assert.equal(fresh.target,activated.target);
 assert.ok(fresh.generation>nextTask.generation);
 const row=back.supervisor.tasks().find(r=>r.target===fresh.target);
 assert.equal(row.stage,'observed');assert.equal(row.stale,false);assert.equal(row.proof,null);
 assert.equal(back.advance(activated,'confirm','late'),null);
 assert.ok(validateGodWorkshop(back.workshop.snapshot()));
});

test('GOD-T17: only the newest open case can be replanned into a new release, never into a new cycle',()=>{
 const old=fixture({builder:false});
 const ticket=old.advance(old.request(),'delegate'),saved=old.workshop.snapshot();
 const f=fixture({saved,scope:{cycle:'daybook-a',version:'v172'},time:60,builder:false});
 const replan=t=>f.supervisor.replan({capability:'projector-action',ticket:t});
 assert.equal(f.supervisor.tasks()[0].canReplan,true);
 f.owner(false);assert.equal(replan(ticket),null);f.owner(true);
 f.pause(true);assert.equal(replan(ticket),null);f.pause(false);
 f.scope({cycle:'daybook-b',version:'v172'});assert.equal(replan(ticket),null);
 f.scope({cycle:'daybook-a',version:'v172'});
 assert.equal(replan({...ticket,generation:ticket.generation-1}),null);
 assert.deepEqual(f.workshop.snapshot(),saved);
 const fresh=replan(ticket);assert.ok(fresh.generation>ticket.generation);assert.notEqual(fresh.target,ticket.target);
 assert.equal(replan(ticket),null);assert.equal(f.advance(ticket,'tested','old'),null);
 assert.equal(f.supervisor.tasks().find(r=>r.target===fresh.target).stage,'observed');
 assert.equal(f.supervisor.tasks().find(r=>r.target===fresh.target).proof,null);
 assert.ok(f.advance(fresh,'delegate'));
 assert.equal(f.supervisor.tasks().filter(r=>!r.stale).length,1);
 assert.equal(f.supervisor.tasks().find(r=>r.target===fresh.target).stage,'no_builder');
 assert.ok(validateGodWorkshop(f.workshop.snapshot()));
 const held=old.control(ticket,'interrupt');assert.ok(held);
 const blocked=fixture({saved:old.workshop.snapshot(),scope:{cycle:'daybook-a',version:'v173'},time:62});
 assert.equal(blocked.supervisor.replan({capability:'projector-action',ticket:held}),null);
});

test('ARCH-T28: three supervisors share one runtime lease and only one can take over a timed-out mandate',async()=>{
 const f=fixture(),first=f.advance(f.request(),'delegate');
 const capability='projector-action';
 f.observe(first,'late',{result:'tests-passed'});
 let now=54;
 const adapter={authority:()=>true,active:()=>true,scope:()=>f.reference,minute:()=>now,builderAvailable:()=>true,
  witness:({ticket})=>({...f.reference,generation:ticket.generation,capability,minute:now,result:'tests-passed'})};
 const b=f.workshop.capabilitySupervisor(adapter),c=f.workshop.capabilitySupervisor(adapter);
 const send=(worker,ticket,step)=>worker.advance({capability,ticket,step,receipt:'tests'});
 for(const worker of [b,c]){
  assert.equal(worker.reconcile(),0);
  assert.equal(worker.renew({capability,ticket:first}),false);
  assert.equal(send(worker,first,'wait'),null);
  assert.equal(send(worker,first,'tested'),null);
 }
 f.time(55);now=55;
 const recovered=await Promise.all([b,c].map(worker=>Promise.resolve().then(()=>worker.reconcile())));
 assert.equal(recovered.reduce((a,b)=>a+b),1);
 const waiting=b.request({capability,venue:f.venue});assert.ok(waiting.generation>first.generation);
 const workers=[b,c];
 const attempts=await Promise.all(workers.map(worker=>Promise.resolve().then(()=>send(worker,waiting,'delegate'))));
 assert.equal(attempts.filter(Boolean).length,1);
 const index=attempts.findIndex(Boolean),replacement=attempts[index];
 assert.equal(f.advance(first,'tested','late'),null);
 assert.equal(send(workers[1-index],replacement,'tested'),null);
 assert.ok(send(workers[index],replacement,'tested'));
 assert.equal(send(workers[index],replacement,'tested'),null);
 assert.equal(f.supervisor.tasks()[0].stage,'tested');
 assert.equal(f.supervisor.tasks()[0].proof,null,'the late worker produced no world effect or activation');
 assert.equal(f.supervisor.tasks().length,1);
});

test('a reentrant observer cannot write a result on top of a newer mandate',()=>{
 const workshop=createGodWorkshop();
 const capability='projector-action',scope={cycle:'daybook-a',version:'v106'};
 let s,entered=false;
 s=workshop.capabilitySupervisor({authority:()=>true,active:()=>true,scope:()=>scope,minute:()=>50,
  builderAvailable:()=>true,witness:({ticket})=>{
   if(!entered){entered=true;assert.ok(s.control({capability,ticket,action:'interrupt'}));}
   return {...scope,generation:ticket.generation,capability,minute:50,result:'tests-passed'};
  }});
 const ticket=s.advance({capability,ticket:s.request({capability}),step:'delegate'});
 assert.equal(s.advance({capability,ticket,step:'tested',receipt:'race'}),null);
 assert.equal(s.tasks()[0].state,'suspended');
});

test('ARCH-T28: an observation that arrives as write authority changes cannot advance the mandate',()=>{
 const capability='projector-action',base={cycle:'daybook-a',version:'v106'};
 for(const loss of ['pause','owner','release','expiry','superseded','none']){
  const workshop=createGodWorkshop();
  let owner=true,active=true,now=50,scope=base;
  const adapter={authority:()=>owner,active:()=>active,scope:()=>scope,minute:()=>now,builderAvailable:()=>true};
  const next=workshop.capabilitySupervisor({...adapter,authority:()=>true,active:()=>true,scope:()=>({...base,version:'v107'})});
  const worker=workshop.capabilitySupervisor({...adapter,witness:({ticket})=>{
   if(loss==='pause')active=false;
   if(loss==='owner')owner=false;
   if(loss==='release')scope={...base,version:'v107'};
   if(loss==='expiry')now=55;
   if(loss==='superseded')assert.ok(next.request({capability}));
   return {...base,generation:ticket.generation,capability,minute:50,result:'tests-passed'};
  }});
  const ticket=worker.advance({capability,ticket:worker.request({capability}),step:'delegate'});
  const result=worker.advance({capability,ticket,step:'tested',receipt:'observed'});
  const before=worker.tasks().find(row=>row.target===ticket.target);
  if(loss==='none'){
   assert.ok(result);
   assert.equal(before.stage,'tested');
  }else{
   assert.equal(result,null,loss);
   assert.equal(before.stage,'delegated',loss);
   assert.equal(before.count,ticket.generation,loss);
   assert.equal(before.proof,null,loss);
  }
 }
});
