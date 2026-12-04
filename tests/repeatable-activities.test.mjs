import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {characters} from '../characters.mjs';
import {createInteriorRoom} from '../interiors.mjs';
import {REPEATABLE_ACTIVITIES,INTERACTIVE_OBJECTS,SURVIVAL_LIMITS,createSurvivalState,createSurvival,advanceSurvival,applySurvivalAction,getRepeatableStatus,getObjectStatus,getRecoveryPoints,getGiftOffer,getSurvivalView} from '../public/survival.js';

const sequences={cook_meal:['bread_meal','clean_worktop','finish_meal'],sort_parts:['read_labels','sort_materials','count_parts'],repair_radio:['inspect_module','align_module','test_radio'],grow_planter:['prepare_bed','water_cycle','harvest_cycle']};
const wrongChoices={cook_meal:[null,'skip_cleaning','serve_empty'],sort_parts:['guess_labels','mix_materials','skip_count'],repair_radio:['polish_case','force_module','skip_radio_test'],grow_planter:['crowd_bed','harvest_seedlings','pull_roots']};
const reload=state=>createSurvivalState(JSON.parse(JSON.stringify(state)));
const fresh=()=>{const state=createSurvivalState();state.inventory={...state.inventory,pain:8,fruits:4,eau:8,composant:4};return state;};
const venue=id=>({type:'venue',venueId:id,authorized:true,serviceState:{deskOpen:true}});
const context=id=>{const a=REPEATABLE_ACTIVITIES.find(a=>a.id===id);return {...venue(a.venueId),x:a.x,z:a.z};};
const command=(state,id,stepId,ctx=context(id))=>{const status=getRepeatableStatus(state,id,ctx);return {type:'repeatable_step',activityId:id,stepId:stepId??sequences[id][status.stage],cycle:status.cycle,stage:status.stage};};
const act=(state,id,stepId,ctx=context(id))=>applySurvivalAction(state,command(state,id,stepId,ctx),ctx);
const next=(state,id,ctx=context(id))=>{const result=act(state,id,undefined,ctx);assert.equal(result.ok,true,result.message);return result;};
function finish(input,id,ctx=context(id)){
 let state=input,last;
 for(let guard=0;guard<4;guard++){
  const status=getRepeatableStatus(state,id,ctx);
  if(status.waitingMinutes)state=advanceSurvival(state,status.waitingMinutes);
  last=next(state,id,ctx);state=reload(last.state);
  if(last.activityEvent)return {...last,state};
 }
 assert.fail('activity must terminate within three successful stages');
}
const home=npc=>{
 const room=createInteriorRoom({id:'building-test',h:32,venueIds:[],apartmentIds:[npc.id]},{type:'apartment',residentId:npc.id},[npc]);
 const kitchen=room.hotspots.find(h=>h.id==='meal');
 return {type:'apartment',authorized:true,hasKitchen:true,residentId:npc.id,x:kitchen.x,z:kitchen.z};
};
const denied=(before,result)=>{assert.equal(result.ok,false,result.message);assert.equal(result.minutesSpent,0);assert.equal(result.activityEvent,undefined);assert.deepEqual(result.state,before);};

test('four fixed local cycles leave the three original unique objects unchanged',()=>{
 assert.deepEqual(REPEATABLE_ACTIVITIES.map(({id,venueId,x,z})=>({id,venueId,x,z})),[
  {id:'cook_meal',venueId:'cantine',x:3.2,z:-5.8},{id:'sort_parts',venueId:'atelier',x:-3.2,z:3.8},
  {id:'repair_radio',venueId:'atelier',x:3.2,z:-2.3},{id:'grow_planter',venueId:'jardin',x:3.2,z:4}
 ]);
 assert.ok(Object.isFrozen(REPEATABLE_ACTIVITIES));assert.ok(REPEATABLE_ACTIVITIES.every(Object.isFrozen));
 assert.deepEqual(INTERACTIVE_OBJECTS.map(o=>o.id),['repair_lamp','harvest_planter','read_archive']);
 const state=fresh(),before=structuredClone(state);
 for(const a of REPEATABLE_ACTIVITIES){
  const view=getRepeatableStatus(state,a.id,context(a.id));
  assert.equal(view.available,true);assert.equal(view.stage,0);assert.equal(view.cycle,1);assert.equal(view.totalStages,3);assert.equal(view.completedCount,0);
  assert.equal(view.phase,'ready');assert.equal(view.waitingMinutes,0);assert.equal(view.cooldownMinutes,0);
  assert.equal(view.options.length,2);assert.ok(view.options.every(o=>!Object.hasOwn(o,'success')&&o.minutes>0));
  assert.ok(Number.isFinite(view.totalMinutes));assert.deepEqual(view.steps,view.options);
 }
 for(const id of ['unknown','__proto__','constructor',null,{},[]])assert.equal(getRepeatableStatus(state,id),null);
 assert.deepEqual(state,before);
});

test('canonical activity standing positions remain walkable beside real equipment',()=>{
 for(const activity of REPEATABLE_ACTIVITIES){
  const room=createInteriorRoom({id:'building-test',h:32,venueIds:[activity.venueId],apartmentIds:[]},{type:'venue',venueId:activity.venueId},[]);
  const blocked=p=>room.colliders.some(c=>Math.abs(p.x-c.x)<c.w/2+.32&&Math.abs(p.z-c.z)<c.d/2+.32);
  const middle={x:0,z:activity.z};
  for(const [from,to]of [[room.spawn,middle],[middle,activity]])for(let i=0;i<=100;i++)assert.equal(blocked({x:from.x+(to.x-from.x)*i/100,z:from.z+(to.z-from.z)*i/100}),false,activity.id+' remains reachable');
 }
});

test('every step rechecks actual venue, finite proximity, access and staffed counters',()=>{
 for(const activity of REPEATABLE_ACTIVITIES){
  const state=fresh(),ctx=context(activity.id),step=command(state,activity.id);
  for(const bad of [{},null,{...ctx,authorized:false},{...ctx,type:'street'},{...ctx,venueId:'hopital'},{...ctx,venueId:'atelier_reversible'},{...ctx,x:NaN},{...ctx,z:Infinity},{...ctx,x:String(ctx.x)},{...ctx,z:ctx.z+SURVIVAL_LIMITS.objectRadius+.01}])denied(state,applySurvivalAction(state,step,bad));
  if(activity.id!=='grow_planter')for(const serviceState of [undefined,{},null,{deskOpen:false},{deskOpen:'true'},{deskOpen:false,alwaysAvailable:['repeatable_step']}])denied(state,applySurvivalAction(state,step,{...ctx,serviceState}));
  else assert.equal(applySurvivalAction(state,step,{...ctx,serviceState:{deskOpen:false}}).ok,true,'garden is autonomous');
  assert.equal(applySurvivalAction(state,step,{...ctx,z:ctx.z+2.79}).ok,true);
  const started=next(state,activity.id).state;
  denied(started,act(started,activity.id,undefined,{...ctx,authorized:false}));
  denied(started,act(started,activity.id,undefined,{...ctx,z:ctx.z+5}));
 }
});

test('all 50 real apartment kitchens match their deterministic geometry and invitation is rechecked',()=>{
 for(const npc of characters){
  const ctx=home(npc),state=fresh(),status=getRepeatableStatus(state,'cook_meal',ctx);
  assert.equal(status.available,true,npc.id);assert.equal(status.venueId,'apartment');assert.equal(status.x,ctx.x);assert.equal(status.z,ctx.z);
  for(const bad of [{...ctx,hasKitchen:false},{...ctx,authorized:false},{...ctx,hasKitchen:undefined},{...ctx,x:ctx.x+4},{...ctx,residentId:'../../secret'},{...ctx,residentId:'x'.repeat(33)}])denied(state,act(state,'cook_meal',undefined,bad));
  for(const id of ['sort_parts','repair_radio','grow_planter'])assert.equal(getRepeatableStatus(state,id,ctx).available,false);
 }
 const state=fresh(),ctx=home(characters[0]),started=next(state,'cook_meal',ctx).state;
 denied(started,act(started,'cook_meal',undefined,home(characters[1])));
 denied(started,act(started,'cook_meal',undefined,context('cook_meal')));
 denied(started,act(started,'cook_meal',undefined,{...ctx,authorized:false}));
 const result=finish(reload(started),'cook_meal',ctx);assert.equal(result.activityEvent.venueId,'apartment');
 assert.equal(getRepeatableStatus(result.state,'cook_meal',context('cook_meal')).available,false,'home and canteen share the same cycle and cooldown');
});

test('wrong choices are non-punitive and every completed step survives JSON reload',()=>{
 for(const activity of REPEATABLE_ACTIVITIES){
  let state=fresh();const before=fresh();
  for(let stage=0;stage<3;stage++){
   const waiting=getRepeatableStatus(state,activity.id,context(activity.id)).waitingMinutes;if(waiting)state=advanceSurvival(state,waiting);
   const wrong=wrongChoices[activity.id][stage];if(wrong)denied(state,act(state,activity.id,wrong));
   const input=structuredClone(state),result=next(state,activity.id);
   assert.deepEqual(state,input);assert.ok(result.minutesSpent>0);
   assert.equal(!!result.activityEvent,stage===2);
   state=reload(result.state);assert.deepEqual(state,result.state);
   assert.equal(getRepeatableStatus(state,activity.id,context(activity.id)).stage,stage===2?0:stage+1);
  }
  assert.equal(state.repeatableProgress[activity.id].completedCount,1);assert.deepEqual(state.objectProgress,before.objectProgress);
 }
});

test('stale, duplicate, out-of-order and injected actions cannot create rewards or spend time',()=>{
 for(const activity of REPEATABLE_ACTIVITIES){
  let state=fresh(),ctx=context(activity.id),old=command(state,activity.id);
  for(const stepId of ['invented','__proto__','constructor',{},null,sequences[activity.id][2]])denied(state,applySurvivalAction(state,{...old,stepId},ctx));
  for(const tamper of [{cycle:0},{cycle:1.5},{cycle:'1'},{stage:-1},{stage:1},{stage:'0'},{reward:999},{itemId:'repas'},{credits:9999},{quantity:20},{minutes:-10},{venueId:'atelier'},{result:{ok:true}},{activityEvent:{type:'repeatable_activity'}}])denied(state,applySurvivalAction(state,{...old,...tamper},ctx));
  for(const missing of ['cycle','stage','activityId','stepId']){const action={...old};delete action[missing];denied(state,applySurvivalAction(state,action,ctx));}
  const once=applySurvivalAction(state,old,ctx);assert.ok(once.ok);state=reload(once.state);
  for(let i=0;i<20;i++)denied(state,applySurvivalAction(state,old,ctx));
  const result=finish(state,activity.id),finalAction={...command(result.state,activity.id),cycle:1,stage:2,stepId:sequences[activity.id][2]};
  for(let i=0;i<20;i++)denied(result.state,applySurvivalAction(result.state,finalAction,ctx));
 }
});

test('both cooking recipes exchange real ingredients for one usable meal only at completion',()=>{
 for(const recipe of ['bread_meal','fruit_meal']){
  let state=fresh();const inventory={...state.inventory};
  const status=getRepeatableStatus(state,'cook_meal',context('cook_meal'));
  assert.deepEqual(status.reward,{credits:0,items:{repas:1}});assert.deepEqual(status.options.find(o=>o.id===recipe).costs,recipe==='bread_meal'?{pain:2}:{pain:1,fruits:1});
  const chosen=act(state,'cook_meal',recipe);assert.ok(chosen.ok);state=chosen.state;
  assert.deepEqual(state.inventory,inventory);state=next(state,'cook_meal').state;assert.deepEqual(state.inventory,inventory);
  const result=next(state,'cook_meal');assert.equal(result.state.inventory.repas,inventory.repas+1);assert.equal(result.state.inventory.pain,inventory.pain-(recipe==='bread_meal'?2:1));assert.equal(result.state.inventory.fruits,inventory.fruits-(recipe==='bread_meal'?0:1));assert.equal(result.state.credits,0);
  assert.equal(result.state.elapsedMinutes,15);assert.equal(result.activityEvent.itemId,'repas');assert.equal(result.activityEvent.quantity,1);
  const hungry={...result.state,needs:{...result.state.needs,food:1}};
  assert.equal(applySurvivalAction(hungry,{type:'consume',itemId:'repas'}).state.needs.food,61);
 }
 const missing=fresh();missing.inventory.pain=1;missing.inventory.fruits=0;
 denied(missing,act(missing,'cook_meal','bread_meal'));denied(missing,act(missing,'cook_meal','fruit_meal'));
});

test('full meal bag or later missing ingredient preserves final cooking stage atomically',()=>{
 let state=fresh();state=next(next(state,'cook_meal').state,'cook_meal').state;
 state.inventory.repas=20;const ingredients={...state.inventory};denied(state,act(state,'cook_meal'));assert.deepEqual(state.inventory,ingredients);
 assert.equal(getRepeatableStatus(state,'cook_meal',context('cook_meal')).full,true);
 state.inventory.repas=19;state.inventory.pain=1;denied(state,act(state,'cook_meal'));
 state.inventory.pain=2;const result=next(reload(state),'cook_meal');assert.equal(result.state.inventory.repas,20);assert.equal(result.state.inventory.pain,0);
});

test('repair uses one actual component, pays only after test, and is atomic at wallet limit',()=>{
 let state=fresh();const inventory={...state.inventory};
 state=next(state,'repair_radio').state;state=next(state,'repair_radio').state;assert.deepEqual(state.inventory,inventory);assert.equal(state.credits,0);
 state.credits=9990;denied(state,act(state,'repair_radio'));assert.equal(state.inventory.composant,4);
 state.credits=9989;state.inventory.composant=0;denied(state,act(state,'repair_radio'));
 state.inventory.composant=1;const result=next(reload(state),'repair_radio');assert.equal(result.state.credits,9999);assert.equal(result.state.inventory.composant,0);assert.equal(result.state.elapsedMinutes,15);
 assert.equal(result.activityEvent.credits,10);assert.ok(!Object.hasOwn(result.activityEvent,'itemId'));
});

test('staged work and legacy work share one cooldown, and unfinished lots cannot be bypassed',()=>{
 let state=fresh();state=next(state,'sort_parts').state;
 for(const id of ['atelier','fabrique'])denied(state,applySurvivalAction(state,{type:'work'},venue(id)));
 state=next(state,'sort_parts').state;assert.equal(state.credits,0);state.credits=9994;denied(state,act(state,'sort_parts'));
 state.credits=0;const worked=finish(state,'sort_parts');assert.equal(worked.state.elapsedMinutes,45);assert.equal(worked.state.credits,6);assert.equal(worked.state.nextWorkAt,165);
 for(const id of ['atelier','fabrique'])denied(worked.state,applySurvivalAction(worked.state,{type:'work'},venue(id)));
 const later=advanceSurvival(worked.state,120),legacy=applySurvivalAction(later,{type:'work'},venue('fabrique'));assert.ok(legacy.ok);assert.equal(legacy.state.credits,12);
 denied(legacy.state,act(legacy.state,'sort_parts'));
 const exhausted=fresh();exhausted.needs.energy=0;denied(exhausted,act(exhausted,'sort_parts'));
 const restored=applySurvivalAction(exhausted,{type:'aid'},venue('place')).state;assert.ok(next(restored,'sort_parts').ok);
});

test('new garden consumes one water once, matures only in lived time and remains separate from unique harvest',()=>{
 let state=fresh();state.objectProgress.harvest_planter=2;const originalUnique=getObjectStatus(state,'harvest_planter').completed,fruit=state.inventory.fruits,water=state.inventory.eau;
 state=next(state,'grow_planter').state;assert.equal(state.inventory.eau,water);
 const watering=command(state,'grow_planter');state=next(state,'grow_planter').state;assert.equal(state.inventory.eau,water-1);assert.equal(state.inventory.fruits,fruit);assert.equal(state.elapsedMinutes,8);
 assert.equal(getRepeatableStatus(state,'grow_planter',context('grow_planter')).waitingMinutes,120);
 denied(state,applySurvivalAction(state,watering,context('grow_planter')));denied(state,act(state,'grow_planter'));
 state=advanceSurvival(reload(state),119.5);assert.equal(getRepeatableStatus(state,'grow_planter',context('grow_planter')).waitingMinutes,1);denied(state,act(state,'grow_planter'));
 state=advanceSurvival(state,.5);const harvested=next(state,'grow_planter');assert.equal(harvested.state.inventory.fruits,fruit+2);assert.equal(harvested.state.inventory.eau,water-1);assert.equal(harvested.activityEvent.quantity,2);assert.equal(harvested.state.elapsedMinutes,132);
 assert.equal(getObjectStatus(harvested.state,'harvest_planter').completed,originalUnique);assert.equal(harvested.state.objectProgress.harvest_planter,2);
});

test('missing water and full harvest capacity preserve the garden stage without losing the cycle',()=>{
 let state=next(fresh(),'grow_planter').state;state.inventory.eau=0;denied(state,act(state,'grow_planter'));
 state.inventory.eau=1;state=next(state,'grow_planter').state;state=advanceSurvival(state,120);state.inventory.fruits=19;
 const status=getRepeatableStatus(state,'grow_planter',context('grow_planter'));assert.equal(status.full,true);denied(state,act(state,'grow_planter'));
 state.inventory.fruits=18;const result=next(reload(state),'grow_planter');assert.equal(result.state.inventory.fruits,20);assert.equal(result.state.inventory.eau,0);
});

test('every activity repeats after its lived cooldown with increasing global cycle and fixed rewards',()=>{
 for(const activity of REPEATABLE_ACTIVITIES){
  const first=finish(fresh(),activity.id),status=getRepeatableStatus(first.state,activity.id,context(activity.id));
  assert.equal(status.cooldownMinutes,activity.cooldownMinutes);assert.equal(status.completedCount,1);assert.equal(status.cycle,2);assert.equal(status.completed,true);
  denied(first.state,act(first.state,activity.id));
  let state=advanceSurvival(first.state,activity.cooldownMinutes-.5);denied(state,act(state,activity.id));
  state=advanceSurvival(state,.5);assert.equal(getRepeatableStatus(state,activity.id,context(activity.id)).available,true);
  const second=finish(reload(state),activity.id);assert.equal(second.activityEvent.cycle,2);assert.equal(second.state.repeatableProgress[activity.id].completedCount,2);
  const previousFirst={type:'repeatable_step',activityId:activity.id,cycle:1,stage:0,stepId:sequences[activity.id][0]};denied(second.state,applySurvivalAction(second.state,previousFirst,context(activity.id)));
 }
});

test('menus, dialogue, pause, hidden tabs, suspended tabs and reload never mature plants or reset cooldown',()=>{
 let state=next(next(fresh(),'grow_planter').state,'grow_planter').state;
 const session=createSurvival(reload(state)),ctx=context('grow_planter');
 session.tick(0,{clock:{minute:0}});session.tick(.5,{clock:{minute:1}});state=session.snapshot();assert.equal(state.elapsedMinutes,9);
 session.tick(1,{enabled:false,clock:{minute:2}});session.tick(1000,{enabled:false,clock:{minute:2000}});
 session.tick(1001,{clock:{minute:2002,paused:true}});session.tick(1002,{hidden:true,clock:{minute:2004}});session.tick(2000,{clock:{minute:4000}});
 assert.deepEqual(session.snapshot(),state);assert.equal(getRepeatableStatus(session.snapshot(),'grow_planter',ctx).waitingMinutes,119);
 const reloadSession=createSurvival(session.snapshot());reloadSession.tick(300000,{clock:{minute:600000}});assert.deepEqual(reloadSession.snapshot(),state);
 for(const activity of REPEATABLE_ACTIVITIES){const result=finish(fresh(),activity.id),s=createSurvival(result.state);s.tick(999999999,{clock:{minute:999999999}});assert.deepEqual(s.snapshot(),result.state);assert.equal(getRepeatableStatus(s.snapshot(),activity.id,context(activity.id)).cooldownMinutes,activity.cooldownMinutes);}
});

test('normalization preserves v1/v2 balances, five gift claims, three unique props and recovery markers',()=>{
 const initial=fresh();initial.elapsedMinutes=2000;initial.credits=287;initial.claimedGifts={elio:true,tao:true,finn:true,iris:true,kael:true};initial.objectProgress={repair_lamp:3,harvest_planter:2,read_archive:2};initial.collectedRecovery={bracelet_dons:0,pendentif_dons:0,canette_cafe:1};initial.nextWorkAt=2050;
 for(const version of [1,2]){
  const saved={...initial,version};delete saved.repeatableProgress;const migrated=createSurvivalState(saved);
  for(const key of ['needs','credits','inventory','elapsedMinutes','claimedGifts','objectProgress','collectedRecovery','nextWorkAt'])assert.deepEqual(migrated[key],saved[key]);
  assert.deepEqual(migrated.repeatableProgress,{});assert.deepEqual(reload(migrated),migrated);
  assert.equal(getRecoveryPoints(migrated).find(p=>p.id==='bracelet_dons').collected,true);
  for(const id of ['elio','tao','finn','iris','kael'])assert.equal(getGiftOffer(migrated,id,{npcId:id,trust:100,interactionCount:8,respectfulCount:8,repairNeeded:0}).claimed,true);
 }
 let state=initial;for(const activity of REPEATABLE_ACTIVITIES){if(activity.id==='sort_parts')state=advanceSurvival(state,50);state=finish(state,activity.id).state;}
 for(const key of ['claimedGifts','objectProgress','collectedRecovery'])assert.deepEqual(state[key],initial[key]);
 assert.equal(Object.keys(state.repeatableProgress).length,4);assert.equal(state.version,2);
});

test('only four bounded records are serialized; arbitrary prose, rewards, secrets and inherited keys are dropped',()=>{
 const noise=Object.fromEntries(Array.from({length:2000},(_,i)=>['unknown_'+i,{text:'private fiction'}]));
 const source={...fresh(),repeatableProgress:{...noise,
  cook_meal:{stage:2,completedCount:5,nextAt:1e30,locationId:'cantine',recipe:'bread_meal',secret:'PRIVATE_TOKEN',reward:9999999999},
  sort_parts:{stage:1,completedCount:Infinity,nextAt:-1,locationId:'atelier',comment:'private'},
  repair_radio:{stage:2,completedCount:1e30,nextAt:Infinity,locationId:'atelier'},
  grow_planter:{stage:2,completedCount:1,nextAt:0,locationId:'jardin',readyAt:1e30}
 }};
 const clean=createSurvivalState(source);assert.equal(Object.keys(clean.repeatableProgress).length,4);
 assert.deepEqual(clean.repeatableProgress.cook_meal,{stage:2,completedCount:5,nextAt:60,locationId:'cantine',recipe:'bread_meal'});
 assert.equal(clean.repeatableProgress.repair_radio.completedCount,999999);assert.equal(clean.repeatableProgress.grow_planter.readyAt,120);
 assert.doesNotMatch(JSON.stringify(clean),/PRIVATE_TOKEN|private|unknown_|reward|comment/);assert.ok(JSON.stringify(clean).length<2000);assert.deepEqual(reload(clean),clean);
 const inherited={...fresh(),repeatableProgress:Object.create({cook_meal:{stage:2,locationId:'cantine',recipe:'bread_meal'}})};assert.deepEqual(createSurvivalState(inherited).repeatableProgress,{});
 const inheritedRecord={...fresh(),repeatableProgress:{cook_meal:Object.create({stage:2,completedCount:999,locationId:'cantine',recipe:'bread_meal'})}};assert.deepEqual(createSurvivalState(inheritedRecord).repeatableProgress.cook_meal,{stage:0,completedCount:0,nextAt:0});
 for(const value of [null,true,12,'secret',[]])assert.deepEqual(createSurvivalState({...fresh(),repeatableProgress:{cook_meal:value}}).repeatableProgress,{});
 for(const stage of [-1,3,100,1.5,'2',NaN,Infinity])assert.equal(createSurvivalState({...fresh(),repeatableProgress:{cook_meal:{stage,locationId:'cantine',recipe:'bread_meal'}}}).repeatableProgress.cook_meal.stage,0);
 for(const recipe of ['unknown','constructor','__proto__'])assert.equal(createSurvivalState({...fresh(),repeatableProgress:{cook_meal:{stage:2,locationId:'cantine',recipe}}}).repeatableProgress.cook_meal.stage,0);
 for(const readyAt of [null,NaN,Infinity,-1,0,'120'])assert.equal(createSurvivalState({...fresh(),repeatableProgress:{grow_planter:{stage:2,locationId:'jardin',readyAt}}}).repeatableProgress.grow_planter.stage,0);
});

test('events have fixed bounded fields and cannot leak caller prose or arbitrary reward definitions',()=>{
 for(const activity of REPEATABLE_ACTIVITIES){
  const result=finish(fresh(),activity.id,{...context(activity.id),privateNote:'SECRET',reward:9999,npcId:'private',residentId:'private'}),event=result.activityEvent;
  assert.ok(Object.isFrozen(event));assert.equal(event.type,'repeatable_activity');assert.equal(event.id,activity.id);assert.equal(event.venueId,activity.venueId);assert.equal(event.cycle,1);assert.equal(event.minute,result.state.elapsedMinutes);
  assert.ok(Object.keys(event).every(key=>['type','id','venueId','cycle','minute','credits','itemId','quantity'].includes(key)));assert.doesNotMatch(JSON.stringify(event),/SECRET|private|npcId|residentId/);assert.ok(JSON.stringify(event).length<250);
  assert.ok(!Object.hasOwn(result.state,'activityEvent'),'events are not copied into an unbounded save log');
 }
});

test('clock and cycle caps fail safely before consuming ingredients or water',()=>{
 for(const activity of REPEATABLE_ACTIVITIES){
  const state=createSurvivalState({...fresh(),elapsedMinutes:1e8});denied(state,act(state,activity.id));
  const capped={...fresh(),repeatableProgress:{[activity.id]:{stage:0,completedCount:999999,nextAt:0}}};denied(capped,act(capped,activity.id));
 }
 let state=next(fresh(),'grow_planter').state;state.elapsedMinutes=1e8-125;const normalized=createSurvivalState(state);denied(normalized,act(normalized,'grow_planter'));assert.equal(normalized.inventory.eau,8);
 let cook=next(next(fresh(),'cook_meal').state,'cook_meal').state;cook.elapsedMinutes=1e8-9;
 const exact=next(createSurvivalState(cook),'cook_meal');assert.equal(exact.state.elapsedMinutes,1e8);assert.equal(exact.state.inventory.repas,1);assert.equal(exact.state.repeatableProgress.cook_meal.nextAt,1e8);denied(exact.state,act(exact.state,'cook_meal'));
});

test('new activities never block free refuge, refilling, recovery or minimum movement',()=>{
 let state=next(next(fresh(),'grow_planter').state,'grow_planter').state;
 state.inventory={};state.credits=0;state.needs={food:0,water:0,energy:0,toilet:0,hygiene:0};state=createSurvivalState(state);
 const aided=applySurvivalAction(state,{type:'aid'},venue('place'));assert.ok(aided.ok);assert.ok(aided.state.inventory.pain>=1);assert.ok(aided.state.inventory.eau>=1);assert.equal(aided.state.credits,0);
 const water=applySurvivalAction(aided.state,{type:'refill'},venue('place'));assert.ok(water.ok);assert.equal(water.state.inventory.eau,2);
 const sleep=applySurvivalAction(state,{type:'sleep'},venue('place'));assert.ok(sleep.ok);assert.equal(sleep.state.needs.energy,100);assert.ok(sleep.state.needs.food>=55);assert.ok(sleep.state.needs.water>=65);
 assert.ok(getSurvivalView(state).moveMultiplier>=.7);assert.deepEqual(aided.state.repeatableProgress,state.repeatableProgress);
 assert.ok(getRecoveryPoints(state).some(p=>p.available));
});

test('repeatable engine remains local-only, without real timers, payments, network or medical state',async()=>{
 const source=await readFile(new URL('../public/survival.js',import.meta.url),'utf8');
 assert.doesNotMatch(source,/\b(fetch|XMLHttpRequest|WebSocket|localStorage|sessionStorage|setInterval|setTimeout)\s*[.(]/);
 assert.doesNotMatch(source,/Date\.now\(|new Date\(|apiKey|paymentIntent|cardNumber|diagnosisCode/);
 const state=fresh();assert.ok(!Object.hasOwn(state,'disease'));assert.ok(!Object.hasOwn(state,'dead'));assert.ok(!Object.hasOwn(state,'medical'));
});
