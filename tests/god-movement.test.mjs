import test from 'node:test';
import assert from 'node:assert/strict';
import {classifyGodMovement,createGodMovementMonitor} from '../public/god-movement.js';

const walker=(patch={})=>({id:'axel',x:2,z:5,plan:{key:'0:work-a',place:'fabrique'},walking:true,
 route:[{x:2,z:9}],destination:{x:2,z:9},trafficWait:1,...patch});
function run(monitor,getResidents,start,end) {
 return Array.from({length:end-start+1},(_,i)=>monitor.sample({residents:getResidents(i+start),now:i+start})).flat();
}
test('one diagnostic for continuous obstruction, without changing or rerouting the resident',()=>{
 const n=Object.freeze(walker()),watch=createGodMovementMonitor();
 assert.deepEqual(run(watch,()=>[n],0,6),[]);
 assert.deepEqual(watch.sample({residents:[n],now:7}),[{key:'movement:axel:1',residentId:'axel',place:'fabrique',heldSeconds:7,anchor:{plan:'0:work-a',x:2,z:9}}]);
 assert.deepEqual(run(watch,()=>[n],8,30),[]);
 assert.equal(n.route[0].z,9);
});
test('voluntary conversation, gate queues, idle activity, and arrivals do not open incidents',()=>{
 const cases=[{held:true},{walking:false},{motionQueued:true},{streetTransitionPhase:'queued-exit'},
  {route:[]},{destination:{x:2,z:5.04}},{walking:false,plan:{kind:'social'}}];
 for (const patch of cases) {
   const n=walker(patch);
   assert.notEqual(classifyGodMovement(n),'obstructed');
   assert.deepEqual(run(createGodMovementMonitor(),()=>[n],0,20),[]);
 }
});
test('actual progress and plan changes start a fresh observation window',()=>{
 const watch=createGodMovementMonitor();
 assert.equal(run(watch,t=>[walker({z:5+t*.08})],0,20).length,0);
 assert.equal(run(watch,t=>[walker({plan:{key:'1:'+Math.floor(t/5),place:'rue'}})],21,60).length,0);
 assert.equal(run(watch,()=>[walker()],61,69).length,1);
 assert.equal(run(watch,()=>[walker({x:3})],70,77).length,0);
});
test('repeated recovery tries can bridge waits but do not alone count as an obstruction',()=>{
 const watch=createGodMovementMonitor();
 assert.equal(run(watch,t=>[walker(t%2?{trafficWait:0,detourCooldown:1}:{})],0,12).length,1);
 assert.deepEqual(run(createGodMovementMonitor(),()=>[walker({trafficWait:0,detourCooldown:1})],0,20),[]);
});
test('paused, hidden, discontinuous or missing observations cannot backfill persistence',()=>{
 const watch=createGodMovementMonitor(),n=walker();
 run(watch,()=>[n],0,6);
 watch.sample({residents:[n],now:7,enabled:false});
 assert.deepEqual(run(watch,()=>[n],20,25),[]);
 watch.sample({residents:[n],now:26,discontinuous:true});
 assert.deepEqual(run(watch,()=>[n],35,39),[]);
 assert.deepEqual(run(watch,()=>[n],45,50),[]);
 assert.deepEqual(run(watch,()=>[],51,51),[]);
 assert.deepEqual(run(watch,()=>[n],52,58),[]);
 assert.equal(watch.sample({residents:[n],now:59}).length,1);
});

test('only observed travel along the same goal clears a recorded traffic obstruction',()=>{
 const m=createGodMovementMonitor(),recovered=[];
 const n={id:'iris',x:0,z:0,walking:true,route:[{x:10,z:0}],destination:{x:10,z:0},plan:{key:'route',place:'cafe'},trafficWait:.8};
 const sample=now=>m.sample({residents:[n],now,onRecovered:event=>recovered.push(event)});
 for(let t=0;t<=7;t+=.5)sample(t);
 n.trafficWait=0;n.x=.3;sample(7.5);assert.equal(recovered.length,0);
 n.x=.9;sample(8);assert.deepEqual(recovered,[{residentId:'iris',place:'cafe',key:'movement:iris:1'}]);
});

test('same venue and routine do not prove a different anchor or a sideways detour recovered the original trip',()=>{
 for(const moved of [{x:4,z:5},{x:2,z:6,destination:{x:2,z:12},route:[{x:2,z:12}]}]){
  const watch=createGodMovementMonitor(),n=walker(),recovered=[];
  assert.equal(run(watch,()=>[n],0,7).length,1);
  watch.sample({residents:[walker({trafficWait:0,...moved})],now:8,onRecovered:e=>recovered.push(e)});
  assert.deepEqual(recovered,[]);
 }
});

test('ARCH-T17: a superseded diagnosis is refused after a change of destination and back',async()=>{
 const {createLifeSimulation}=await import('../simulation.mjs');
 const {characters}=await import('../characters.mjs');
 const life=createLifeSimulation(characters.filter(n=>n.id==='axel'),null,0,{openAvenue:true,startMinute:800,offlineCatchUp:false});
 let chosen='garden-a';
 life.installResidentDirections((_n,base)=>({...base,key:chosen,place:chosen==='garden-a'?'jardin':'place'}));
 life.replanResident('axel');const n=life.get('axel'),prior=n.routeGeneration;
 const anchor={...n.destination,plan:n.plan.key,generation:prior};
 chosen='garden-b';life.replanResident('axel');chosen='garden-a';life.replanResident('axel');
 assert.equal(n.routeGeneration,prior+2);assert.deepEqual(n.destination,{x:anchor.x,z:anchor.z});
 n.walking=true;n.trafficWait=2;n.route=[{...n.destination}];
 const before=n.route;
 assert.equal(life.retryResidentRoute(n.id,'jardin',undefined,anchor),false);
 assert.equal(n.route,before);
 const monitor=createGodMovementMonitor(),proof=[];
 const first=run(monitor,()=>[walker({routeGeneration:prior})],0,7)[0];
 assert.equal(first.anchor.generation,prior);
 monitor.sample({residents:[walker({routeGeneration:n.routeGeneration,z:8,trafficWait:0})],now:8,onRecovered:e=>proof.push(e)});
 assert.deepEqual(proof,[],'return to the same point cannot close the old incident');
});

test('ARCH-T18: a queue is not another blockage or evidence of recovery',()=>{
 const m=createGodMovementMonitor(),recovered=[],n=walker();
 const issue=run(m,()=>[n],0,7)[0];
 const sample=now=>m.sample({residents:[n],now,onRecovered:e=>recovered.push(e)});
 n.motionQueued=true;
 for(let t=8;t<=18;t++)assert.deepEqual(sample(t),[]);
 n.z=7;n.trafficWait=0;n.motionQueued=false;
 sample(19);assert.deepEqual(recovered,[]);
 n.z=7.9;sample(20);
 assert.deepEqual(recovered,[{residentId:n.id,place:n.plan.place,key:issue.key}]);
});

test('ARCH-T31: a legitimate queue does not diagnose a stall or borrow time toward the next diagnostic',async()=>{
 const {npcActivityFact}=await import('../lore.mjs');
 assert.match(npcActivityFact({intent:'stall',kind:'street',waiting:true,obstructed:true}),/attends que le passage se libère/);
 assert.match(npcActivityFact({intent:'stall',kind:'room',performed:{spoken:'J’attends mon repas, assis ici.'}}),/attends mon repas/);
 assert.match(npcActivityFact({intent:'stall',kind:'street',obstructed:true}),/avançais plus/);
 const m=createGodMovementMonitor();
 assert.deepEqual(run(m,()=>[walker()],0,6),[]);
 assert.deepEqual(run(m,()=>[walker({motionQueued:true})],7,16),[]);
 assert.deepEqual(run(m,()=>[walker()],17,23),[]);
 assert.equal(run(m,()=>[walker()],24,25).length,1);
 const {readFileSync}=await import('node:fs');
 const app=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 const locator=readFileSync(new URL('../public/exploration.js',import.meta.url),'utf8');
 assert.match(locator,/const waitReason=outside.physicalAccessBlocked\?'blocked':outside.streetWaiting\|\|outside.motionQueued\?'queue'/);
 assert.match(app,/godMovement\.sample\(\{residents:npcs,now:t,enabled:started&&worldSession\.owned&&!life\.paused/);
 assert.match(app,/view\.waitReason==='queue'/);
 assert.match(app,/!performed&&!obstructed&&!waiting/);
});

test('GOD-T12: a short final leg proves arrival only at the exact original anchor',()=>{
 for(const [z,expected] of [[8.95,0],[9,1]]){
  const watch=createGodMovementMonitor(),recovered=[],n=walker({z:8.85,routeGeneration:4});
  const issue=run(watch,()=>[n],0,7)[0];
  assert.ok(issue);
  // The obstruction cleared only fifteen centimetres from the goal, less
  // than the general threshold for measuring significant street movement.
  watch.sample({residents:[{...n,z,walking:false,route:[],trafficWait:0}],now:8,onRecovered:e=>recovered.push(e)});
  assert.equal(recovered.length,expected);
  if(expected)assert.equal(recovered[0].key,issue.key);
 }
});

test('a witnessed exact arrival immediately after a queue verifies only the original movement case',async()=>{
 const {createGodWorkshop,createGodInterventionAgent}=await import('../public/god-workshop.js');
 for(const variant of ['exact','near','still-queued','different-route','hidden','absent']){
  const n=walker({z:8.85,routeGeneration:4}),watch=createGodMovementMonitor(),workshop=createGodWorkshop();
  let minute=900,recoveries=0;
  const god=createGodInterventionAgent({workshop,minute:()=>minute,isActive:()=>true});
  const sample=(now,options={})=>{
   for(const event of watch.sample({now,residents:[n],onRecovered:event=>{
    recoveries++;assert.equal(god.trafficRecovered(event),true);
   },...options}))god.traffic(event);
  };
  for(let i=0;i<=28;i++)sample(i/4);
  assert.equal(workshop.receipt('trajet:axel')?.proofCode,null);
  n.motionQueued=true;sample(7.25);
  assert.equal(recoveries,0);
  if(variant==='hidden')sample(7.5,{enabled:false});
  if(variant==='absent')sample(7.5,{residents:[]});
  Object.assign(n,{z:variant==='near'?8.97:9,walking:false,trafficWait:0,route:[],
   motionQueued:variant==='still-queued',routeGeneration:variant==='different-route'?5:4});
  minute++;
  sample(7.75);sample(8);
  assert.equal(recoveries,variant==='exact'?1:0,variant);
  assert.equal(workshop.receipt('trajet:axel').proofCode,variant==='exact'?'moved_same_goal':null,variant);
 }
});
