import test from 'node:test';
import assert from 'node:assert/strict';
import {characters} from '../characters.mjs';
import {LIFE_PROFILES,createLifeSimulation} from '../simulation.mjs';
import {createNeighbourLife} from '../public/neighbour-life.js';
import {createResidentInitiatives,RESIDENT_FIELDS,validateResidentInitiatives} from '../public/resident-initiative.js';

function setup(opts={}){
 const pick=(id,x,place='fabrique')=>({id,name:characters.find(c=>c.id===id).name,energy:90,hunger:18,x,z:1,xp:4,route:[],plan:{kind:'work',place,key:'work'}});
 const a=pick('theo',1),b=pick('kael',2),c=pick('tao',3,'cafe'),d=pick('malik',3);b.xp=8;
 const residents=[a,b,c,d],locate=n=>n.plan.place==='home'?{type:'apartment',buildingId:'home'}:
  {type:'venue',venueId:n.plan.place,buildingId:n.plan.place+'-venue'},results=[];
 const args={residents,profiles:LIFE_PROFILES,venueOpen:()=>true,onVerified:e=>results.push(e),...opts};
 const world=createResidentInitiatives(args);
 const tick=(from,to)=>{for(let minute=from;minute<=to;minute++)world.advance({minute,locate});};
 return {a,b,c,d,world,tick,locate,residents,results,args};
}
test('all 50 existing residents have an authored goal and a problem domain',()=>{
 const life=createLifeSimulation(characters);
 assert.equal(life.residents.length,50);
 const w=createResidentInitiatives({residents:life.residents,profiles:LIFE_PROFILES});
 for(const n of life.residents){assert.ok(RESIDENT_FIELDS.includes(n.profile.work));assert.equal(w.report(n.id).goal,n.profile.goal);}
});
test('failed test picks suitable actual peer; finished advice persists and changes result only after real retry',()=>{
 const f=setup(); const {world,a,b,c,d,locate}=f;
 f.tick(0,30);assert.equal(world.report(a.id).status.stage,'blocked');
 a.plan={...a.plan,kind:'leisure'};
 b.plan={kind:'work',place:'atelier',key:'atelier-shift'};d.busy=true;
 f.tick(31,31);
 assert.equal(world.report(a.id).target,b.name);
 assert.match(world.route(a,a.plan,32).label,/Kaël/);
 assert.equal(world.route(a,{...a.plan,kind:'work'},32),null);
 assert.equal(world.scene(a,b,{place:'fabrique',minute:32,locate}),null);
 assert.equal(world.scene(a,c,{place:'fabrique',minute:32,locate}),null);
 a.plan=world.route(a,a.plan,32);
 const talk=world.scene(a,b,{place:'atelier',minute:32,locate});
 assert.equal(talk.lines.length,10);assert.match(talk.lines[4].text,/composant/);assert.match(talk.lines[5].text,/alimentation/);
 assert.equal(world.report(a.id).status.stage,'blocked');
 assert.ok(world.complete(talk.consultation,33));assert.equal(world.complete(talk.consultation,34),false);
 a.plan={kind:'work',place:'fabrique',key:'work-b'};
 f.tick(34,48);
 assert.ok(world.solved(a.id));assert.equal(f.results.filter(x=>x.actor===a.id).length,1);
 const restored=createResidentInitiatives({...f.args,saved:world.snapshot()});
 assert.deepEqual(restored.report(a.id),world.report(a.id));
 assert.match(restored.reply(a.id,'Raconte ton projet : quel résultat ?'),/Kaël/);
 assert.equal(restored.scene(a,b,{place:'atelier',minute:49,locate}),null);
});
test('neighbour consultation changes memory only on a completed exchange',()=>{
 for(const interrupted of [true,false]){
  const f=setup(),{world,a,b,c,d,locate}=f;f.tick(0,30);c.busy=d.busy=true;
  const finished=[];
  const social=createNeighbourLife({residents:[a,b],worldScene:(x,y,info)=>world.scene(x,y,{...info,locate}),onConsulted:(token,m)=>{finished.push([token,m]);world.complete(token,m);}});
  for(let time=0;time<53;time+=.5){
   if(interrupted&&time===3)b.walking=true;
   social.advance({time,minute:30+time/4,locate});
  }
  const relevant=finished.filter(([e])=>e.actor===a.id||e.actor===b.id);
  if(interrupted){assert.equal(relevant.length,0);assert.deepEqual(world.causalView(),[]);}
  else {assert.ok(relevant.length>=1);assert.ok(social.archive().rows.some(r=>r.outcome==='complete'&&r.lines.length===10));assert.ok(world.causalView().some(r=>r.transmission.stage==='advised'));}
 }
});
test('pause, urgent needs, bad relationship and closed counsel venue never make fake progress',()=>{
 const f=setup({venueOpen:id=>id!=='atelier',relation:()=>({enmity:50})});
 const {a,b,world,locate}=f;f.tick(0,30);a.plan.kind='leisure';b.plan.place='atelier';f.tick(31,60);
 assert.equal(world.report(a.id).target,null);
 assert.equal(world.scene(a,b,{place:'atelier',minute:60,locate}),null);
 a.plan.kind='work';a.plan.place='fabrique';a.hunger=95;
 world.advance({paused:true});f.tick(61,100);assert.equal(world.report(a.id).status.stage,'blocked');
 const bad=world.snapshot();bad.rows[0].stage='verified';assert.equal(validateResidentInitiatives(bad,()=>true),false);
});

test('a material prototype cannot be declared finished before the resident can pay and preserve the living reserve',()=>{
 let capacity=0,transactions=0;const {world,a,b,c,d,locate,tick}=setup({
  invest:(n,cost,options)=>{if(n.id!=='theo'||capacity===0||n.credits-cost<options.reserve)return false;
   capacity--;transactions++;n.credits-=cost;return true;}
 });
 a.credits=12;d.busy=c.busy=true;
 tick(0,30);
 const dialogue=world.scene(a,b,{place:'fabrique',minute:32,locate});
 assert.ok(world.complete(dialogue.consultation,33));
 tick(34,48);assert.equal(world.report(a.id).status.stage,'adapted');assert.equal(transactions,0);
 capacity=2;tick(49,63);assert.equal(world.report(a.id).status.stage,'adapted');
 a.credits=42;tick(64,70);assert.equal(transactions,1);assert.equal(a.credits,36);
 assert.ok(world.solved(a.id));tick(71,84);assert.equal(transactions,1);
});

test('ARCH-T34: the same completed indoor trial is read differently by two present residents, not an absent advisor',async()=>{
 const {createResidentBeliefs,validateResidentBeliefs}=await import('../public/resident-beliefs.js');
 const {parseSaveImport,prepareSaveExport}=await import('../public/save-transfer.js');
 for(const physical of [false,true]){
  const beliefs=createResidentBeliefs({residents:[{id:'theo',outlook:'believer'},{id:'kael',outlook:'skeptic'}]});
  let event,invoices=0;
  const f=setup({invest:()=>{invoices++;return true;},onVerified:e=>{if(e.actor==='theo'){event=e;beliefs.observeSharedProject(e);}}});
  const {world,a,b,c,d,locate}=f;c.busy=d.busy=true;b.plan.key='kael-shift';
  const locateWitness=n=>!physical&&n.id==='kael'?{type:'not-public'}:locate(n);
  for(let minute=0;minute<=30;minute++)world.advance({minute,locate,locateWitness});
  const dialogue=world.scene(a,b,{place:'fabrique',minute:32,locate});
  assert.ok(dialogue&&world.complete(dialogue.consultation,33));
  assert.equal(beliefs.observeSharedProject({actor:'theo',partner:'kael',place:'fabrique',minute:34,stage:'advised',present:true}),false);
  for(let minute=34;minute<=48;minute++)world.advance({minute,locate,locateWitness});
  assert.equal(event.present,physical);assert.equal(event.stage,'verified');
  assert.equal(invoices,1);assert.equal(beliefs.observeSharedProject(event),false);
  const rows=beliefs.sharedGodView();assert.equal(rows.length,physical?1:0);
  if(!physical)continue;
  assert.equal(rows[0].eventId,'initiative:theo:'+event.minute);
  assert.deepEqual(rows[0].reactions,[
   {residentId:'theo',interpretation:'prière entendue'},{residentId:'kael',interpretation:'résultat des démarches'}]);
  const saved=beliefs.snapshot(),residents=[{id:'theo',outlook:'believer'},{id:'kael',outlook:'skeptic'}];
  const copy=parseSaveImport(prepareSaveExport({version:1,minute:48,residents:residents.map(({id})=>({id})),residentBeliefs:saved},{exportedAt:1700000000000}).text).save;
  assert.deepEqual(createResidentBeliefs({saved:copy.residentBeliefs,residents}).sharedGodView(),rows);
  assert.equal(validateResidentBeliefs({...saved,witnesses:[...saved.witnesses,...saved.witnesses]},residents),false);
  assert.equal(validateResidentBeliefs({...saved,witnesses:[{...saved.witnesses[0],interpretation:'injection'}]},residents),false);
  assert.deepEqual(beliefs.reset().learning,saved.learning);
  assert.deepEqual(beliefs.sharedGodView(),[]);
 }
});

test('ARCH-T38: a completed social transmission names the cause, advisor and later individual reaction without a moral score',()=>{
 const f=setup(),{world,a,b,c,d,locate,args,tick}=f;
 a.credits=9;a.hunger=31;c.busy=d.busy=true;
 tick(0,30);
 assert.equal(world.report(a.id).status.stage,'blocked');
 assert.deepEqual(world.causalView(),[]);
 const exchange=world.scene(a,b,{place:'fabrique',minute:32,locate});
 assert.ok(exchange);assert.deepEqual(world.causalView(),[],'an offered conversation is not a transmitted idea');
 assert.equal(world.complete({...exchange.consultation},33),false);
 assert.equal(world.complete(exchange.consultation,NaN),false);
 assert.ok(world.complete(exchange.consultation,33));
 assert.equal(world.complete(exchange.consultation,34),false);
 let [record]=world.causalView();
 assert.deepEqual(Object.keys(record).sort(),['actorId','cause','id','reaction','result','transmission']);
 assert.equal(record.actorId,a.id);
 assert.equal(record.cause.stage,'blocked');assert.ok(record.cause.minute<33);
 assert.equal(record.transmission.partner,b.id);assert.equal(record.transmission.minute,33);
 assert.equal(record.reaction,null);assert.equal(record.result,null);
 tick(34,48);
 [record]=world.causalView();
 assert.equal(record.reaction.stage,'adapted');assert.ok(record.reaction.minute>33);
 assert.equal(record.result.stage,'verified');assert.ok(record.result.minute>record.reaction.minute);
 assert.equal(a.credits,9);assert.equal(a.hunger,31);
 assert.equal(world.causalView().length,1);
 const restored=createResidentInitiatives({...args,saved:world.snapshot()});
 assert.deepEqual(restored.causalView(),[record]);
 assert.equal(restored.complete(exchange.consultation,60),false);
});

test('Nova keeps her job but only begins her own project after a voluntary reflection',async()=>{
 const {createResidentBeliefs}=await import('../public/resident-beliefs.js');
 const nova={id:'nova',energy:72,hunger:32,toilet:20,credits:30,x:2,z:1,route:[],
  plan:{kind:'work',place:LIFE_PROFILES.nova.work,key:'ordinary-shift'}};
 const place={type:'venue',venueId:nova.plan.place,buildingId:'nova-work'};
 const residents=[nova],options={residents,profiles:LIFE_PROFILES,venueOpen:()=>true};
 let beliefs=createResidentBeliefs({residents}),world=createResidentInitiatives({...options,
  canExploreProject:(n,m,witnessAt)=>witnessAt()?.venueId===n.plan.place&&beliefs.mayExploreProject(n.id,m)});
 const advance=(from,to,witnessed=true)=>{for(let minute=from;minute<=to;minute++)world.advance({minute,locate:()=>place,locateWitness:()=>witnessed?place:null});};
 const project={kind:'project',target:'nova'},startCredits=nova.credits;
 advance(720,737);
 assert.equal(world.report('nova').status,null);
 assert.equal(nova.plan.key,'ordinary-shift');
 assert.equal(beliefs.consider({residentId:'nova',minute:738,goal:project,quiet:false}),null);
 const considered=beliefs.consider({residentId:'nova',minute:741,goal:project,quiet:true});
 assert.ok(considered);assert.equal(considered.interpretation,null);
 assert.equal(beliefs.mayExploreProject('nova',741),false);
 beliefs=createResidentBeliefs({residents,saved:beliefs.snapshot()});
 assert.equal(beliefs.mayExploreProject('nova',742),true);
 advance(741,742);
 assert.equal(world.report('nova').status,null,'work done before the decision cannot count retroactively');
 advance(743,750,false);
 assert.equal(world.report('nova').status,null,'a plan for work is not physical project evidence');
 advance(751,757);
 assert.equal(world.report('nova').status.stage,'goal');
 assert.equal(beliefs.snapshot().learning.project,0);
 assert.equal(nova.credits,startCredits);
 const blocked=createResidentBeliefs({residents});
 assert.ok(blocked.consider({residentId:'nova',minute:741,goal:project,quiet:true,facts:{materialsReady:false}}));
 assert.equal(blocked.mayExploreProject('nova',742),false);
});

test('a resident reconsiders where to seek advice as soon as the chosen workshop closes',()=>{
 const closed=new Set();
 const {a,b,c,d,world,tick,locate}=setup({venueOpen:id=>!closed.has(id)});
 c.busy=d.busy=true;
 tick(0,30);
 assert.equal(world.report(a.id).status.stage,'blocked');
 a.plan={kind:'leisure',place:'cafe',key:'free'};
 b.plan={kind:'work',place:'atelier',key:'atelier-shift'};
 tick(31,31);
 assert.equal(world.report(a.id).target,b.name);
 assert.equal(world.route(a,a.plan,31).place,'atelier');
 closed.add('atelier');
 d.busy=false;
 tick(32,32);
 assert.equal(world.report(a.id).target,d.name);
 assert.equal(world.route(a,a.plan,32).place,'fabrique');
 assert.equal(world.scene(a,b,{place:'atelier',minute:32,locate}),null);
 closed.add('fabrique');
 tick(33,33);
 assert.equal(world.report(a.id).target,null);
 assert.equal(world.route(a,a.plan,33),null);
 assert.deepEqual(world.causalView(),[],'choosing an advisor is not receiving advice');
 assert.equal(world.report(a.id).status.stage,'blocked');
});
