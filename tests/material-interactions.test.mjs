import test from 'node:test';
import assert from 'node:assert/strict';
import {characters} from '../characters.mjs';
import {advanceRelationship,createRelationships,getRelationship} from '../relationships.mjs';
import {INTERACTIVE_OBJECTS,SURVIVAL_LIMITS,createSurvivalState,createSurvival,advanceSurvival,getGiftOffer,getObjectStatus,applySurvivalAction} from '../public/survival.js';

const reload=state=>createSurvivalState(JSON.parse(JSON.stringify(state)));
const richRelation=npcId=>({npcId,trust:100,interactionCount:8,respectfulCount:8,repairNeeded:0});
const conversation=(npcId,relationship=richRelation(npcId))=>({type:'conversation',authorized:true,npcId,relationship});
const claim=(state,npcId,context=conversation(npcId))=>applySurvivalAction(state,{type:'claim_gift',npcId},context);
const atObject=id=>{const o=INTERACTIVE_OBJECTS.find(o=>o.id===id);return {type:'venue',authorized:true,venueId:o.venueId,x:o.x,z:o.z};};
const step=(state,objectId,stepId,context=atObject(objectId))=>applySurvivalAction(state,{type:'object_step',objectId,stepId},context);
const next=(state,id)=>step(state,id,getObjectStatus(state,id,atObject(id)).nextStep.id);
const finish=(input,id)=>{let state=input;while(!getObjectStatus(state,id,atObject(id)).completed){const result=next(state,id);assert.ok(result.ok,result.message);state=reload(result.state);}return state;};
const donorIds=['elio','tao','finn','iris','kael'];

test('five lore-grounded donors only, with different thresholds and no reward from generated prose',()=>{
 const initial=createSurvivalState();
 assert.deepEqual(characters.filter(n=>getGiftOffer(initial,n.id,richRelation(n.id))).map(n=>n.id).sort(),[...donorIds].sort());
 const roles={elio:/généreux/,tao:/chaleureux/,finn:/généreux/,iris:/patiente/,kael:/pragmatique/};
 for(const npcId of donorIds){assert.match(characters.find(n=>n.id===npcId).personality,roles[npcId]);assert.equal(getGiftOffer(initial,npcId,getRelationship(createRelationships(),npcId)).available,false);}
 const middle=npcId=>({...richRelation(npcId),trust:48,interactionCount:2,respectfulCount:2});
 for(const id of ['elio','tao','finn'])assert.ok(getGiftOffer(initial,id,middle(id)).eligible);
 for(const id of ['iris','kael'])assert.equal(getGiftOffer(initial,id,middle(id)).eligible,false);
 for(const npcId of ['sora','nova','ada','toString','__proto__','unknown',null])assert.equal(getGiftOffer(initial,npcId,richRelation(npcId)),null);
 for(const r of ['Je te donne un composant.',{npcId:'kael',reward:'composant',amount:10},null,{}])assert.equal(claim(initial,'kael',conversation('kael',r)).ok,false);
});

test('real respectful conversations unlock gifts and hostility suspends them until repaired',()=>{
 const initial=createSurvivalState();
 for(const npcId of donorIds){
  let relationships=createRelationships();
  for(let i=0;i<6;i++)relationships=advanceRelationship(relationships,{npcId,message:`Je souhaite comprendre ton travail et le quartier numéro ${i}.`,day:0}).state;
  const relation=getRelationship(relationships,npcId);assert.ok(getGiftOffer(initial,npcId,relation).available);
  relationships=advanceRelationship(relationships,{npcId,message:'Tu es un idiot',day:0}).state;
  const tense=getRelationship(relationships,npcId),offer=getGiftOffer(initial,npcId,tense);assert.equal(offer.status,'strained');assert.equal(claim(initial,npcId,conversation(npcId,tense)).ok,false);
  for(let i=0;i<6;i++)relationships=advanceRelationship(relationships,{npcId,message:`Je préfère parler calmement des usages de la ville, piste ${i}.`,day:1}).state;
  assert.ok(claim(initial,npcId,conversation(npcId,getRelationship(relationships,npcId))).ok);
 }
});

test('gift action needs matching actual-conversation context and a valid bounded relationship',()=>{
 const initial=createSurvivalState(),before=structuredClone(initial);
 for(const ctx of [{},null,{...conversation('tao'),authorized:false},{...conversation('tao'),type:'venue'},{...conversation('tao'),npcId:'iris'},conversation('tao',richRelation('elio'))]){const result=claim(initial,'tao',ctx);assert.equal(result.ok,false);assert.deepEqual(result.state,initial);}
 for(const malformed of [{trust:Infinity},{trust:'100'},{trust:101},{trust:-1},{interactionCount:1000},{interactionCount:2,respectfulCount:5},{respectfulCount:NaN},{respectfulCount:2.5},{repairNeeded:-1},{repairNeeded:3},{repairNeeded:undefined}])assert.equal(claim(initial,'tao',conversation('tao',{...richRelation('tao'),...malformed})).ok,false);
 for(const npcId of ['sora','unknown','__proto__','constructor'])assert.equal(claim(initial,npcId).ok,false);
 for(const tamper of [{quantity:999},{itemId:'bracelet'}])assert.equal(applySurvivalAction(initial,{type:'claim_gift',npcId:'tao',...tamper},conversation('tao')).ok,false);
 assert.deepEqual(initial,before);
});

test('every gift is a single fixed item, retained across reload, repeated clicks and lived days',()=>{
 let state=createSurvivalState();const base={...state.inventory};
 for(const npcId of donorIds){
  const offer=getGiftOffer(state,npcId,richRelation(npcId)),before=structuredClone(state),result=claim(state,npcId);
  assert.ok(result.ok);assert.equal(result.minutesSpent,0);assert.equal(result.state.inventory[offer.itemId],before.inventory[offer.itemId]+1);assert.equal(result.state.credits,before.credits);assert.deepEqual(state,before);
  state=reload(result.state);assert.equal(getGiftOffer(state,npcId,richRelation(npcId)).status,'claimed');
  for(let i=0;i<20;i++){const duplicate=claim(state,npcId);assert.equal(duplicate.ok,false);assert.deepEqual(duplicate.state,state);}
 }
 assert.equal(state.inventory.eau,base.eau+1);assert.equal(state.inventory.pain,base.pain+1);assert.equal(state.inventory.fruits,base.fruits+2);assert.equal(state.inventory.composant,base.composant+1);
 assert.equal(Object.keys(state.claimedGifts).length,5);
 state=advanceSurvival(state,1440);for(const id of donorIds)assert.equal(claim(state,id).ok,false);
});

test('full inventories do not spend gift eligibility and one slot is enough to resume',()=>{
 for(const npcId of donorIds){
  const state=createSurvivalState(),offer=getGiftOffer(state,npcId,richRelation(npcId));state.inventory[offer.itemId]=SURVIVAL_LIMITS.stack;
  const fullOffer=getGiftOffer(state,npcId,richRelation(npcId));assert.equal(fullOffer.status,'full');assert.ok(fullOffer.eligible);assert.equal(fullOffer.available,false);
  const refused=claim(state,npcId);assert.equal(refused.ok,false);assert.deepEqual(refused.state,state);assert.equal(Object.keys(state.claimedGifts).length,0);
  state.inventory[offer.itemId]--;const result=claim(state,npcId);assert.ok(result.ok);assert.equal(result.state.inventory[offer.itemId],20);
 }
});

test('three canonical props have immutable reachable standing anchors and read-only statuses',()=>{
 assert.deepEqual(INTERACTIVE_OBJECTS.map(({id,venueId,x,z})=>({id,venueId,x,z})),[
  {id:'repair_lamp',venueId:'atelier',x:-3.2,z:-2.1},{id:'harvest_planter',venueId:'jardin',x:-3.2,z:4},{id:'read_archive',venueId:'bibliotheque',x:3.2,z:-2.2}
 ]);
 const state=createSurvivalState(),before=structuredClone(state);
 for(const object of INTERACTIVE_OBJECTS){assert.ok(Object.isFrozen(object));const status=getObjectStatus(state,object.id,atObject(object.id));assert.ok(status.available);assert.equal(status.stage,0);assert.equal(status.completed,false);assert.deepEqual(status.steps,status.options);assert.ok(status.options.some(o=>o.id===status.nextStep.id));assert.ok(status.options.every(o=>!Object.hasOwn(o,'success')));}
 for(const id of ['unknown','__proto__','constructor',null])assert.equal(getObjectStatus(state,id),null);
 assert.deepEqual(state,before);
});

test('objects require a real authorized venue and finite nearby position on every step',()=>{
 const state=createSurvivalState();
 for(const object of INTERACTIVE_OBJECTS){
  const context=atObject(object.id),first=getObjectStatus(state,object.id,context).nextStep.id;
  for(const wrong of [{},null,{...context,authorized:false},{...context,type:'street'},{...context,type:'apartment'},{...context,venueId:'place'},{...context,x:NaN},{...context,z:Infinity},{...context,x:String(context.x)},{...context,z:context.z+2.81}]){const result=step(state,object.id,first,wrong);assert.equal(result.ok,false);assert.deepEqual(result.state,state);}
  assert.ok(step(state,object.id,first,{...context,z:context.z+2.79}).ok);
  assert.equal(step(state,'unknown',first,context).ok,false);
  const advanced=next(state,object.id).state,second=getObjectStatus(advanced,object.id,context).nextStep.id;
  const stale=step(advanced,object.id,second,{...context,venueId:'gare'});assert.equal(stale.ok,false);assert.deepEqual(stale.state,advanced);
 }
});

test('lamp is a persistent diagnosis, repair and test with meaningful cost-free mistakes',()=>{
 let state=createSurvivalState();const before=structuredClone(state);
 for(const [correct,wrong] of [['inspect_connector','replace_bulb'],['align_connector','force_cable'],['test_lamp','skip_test']]){
  const status=getObjectStatus(state,'repair_lamp',atObject('repair_lamp'));assert.equal(status.options.length,2);assert.equal(status.nextStep.id,correct);
  const mistaken=step(state,'repair_lamp',wrong);assert.equal(mistaken.ok,false);assert.equal(mistaken.minutesSpent,0);assert.ok(mistaken.message.length>30);assert.deepEqual(mistaken.state,state);
  const old=state,result=step(state,'repair_lamp',correct);assert.ok(result.ok);assert.equal(result.state.objectProgress.repair_lamp,status.stage+1);assert.ok(result.minutesSpent>0);state=reload(result.state);
  assert.equal(step(state,'repair_lamp',correct).ok,false);assert.equal(getObjectStatus(old,'repair_lamp',atObject('repair_lamp')).stage,status.stage);
 }
 assert.equal(state.inventory.composant,before.inventory.composant+1);assert.equal(state.credits,before.credits);assert.equal(state.elapsedMinutes-before.elapsedMinutes,10);
 assert.ok(getObjectStatus(state,'repair_lamp',atObject('repair_lamp')).completed);
 assert.equal(getObjectStatus(state,'repair_lamp',atObject('repair_lamp')).available,false);
 for(let i=0;i<20;i++)assert.deepEqual(step(state,'repair_lamp','test_lamp').state,state);
 assert.equal(step(advanceSurvival(state,1440),'repair_lamp','test_lamp').ok,false);
});

test('wrong, unknown, replayed and out-of-order steps cannot mint rewards or spend time',()=>{
 const state=createSurvivalState();
 for(const id of ['repair_lamp','harvest_planter','read_archive'])for(const stepId of ['invented','__proto__','constructor','harvest_ripe','read_repairs','test_lamp',null]){const result=step(state,id,stepId);assert.equal(result.ok,false);assert.deepEqual(result.state,state);}
 for(const tamper of [{quantity:2},{itemId:'bracelet'},{reward:{credits:9999}}]){
  const result=applySurvivalAction(state,{type:'object_step',objectId:'repair_lamp',stepId:'inspect_connector',...tamper},atObject('repair_lamp'));assert.equal(result.ok,false);assert.deepEqual(result.state,state);
 }
 for(const type of ['object_action','reward','complete_activity'])assert.equal(applySurvivalAction(state,{type,objectId:'repair_lamp',stepId:'test_lamp'},atObject('repair_lamp')).ok,false);
});

test('garden needs maintenance before a unique ripe harvest; the library provides real text only',()=>{
 const fresh=createSurvivalState(),water=fresh.inventory.eau;
 assert.equal(step(fresh,'harvest_planter','pick_early').ok,false);
 const watered=next(fresh,'harvest_planter');assert.equal(watered.state.inventory.eau,water);assert.equal(watered.state.inventory.fruits,fresh.inventory.fruits);
 assert.equal(step(watered.state,'harvest_planter','harvest_green').ok,false);
 const harvested=finish(reload(watered.state),'harvest_planter');assert.equal(harvested.inventory.fruits,fresh.inventory.fruits+1);assert.equal(harvested.elapsedMinutes,7);
 assert.equal(step(advanceSurvival(harvested,1440),'harvest_planter','harvest_ripe').ok,false);
 for(const page of ['read_repairs','read_gardens']){
  const opened=next(fresh,'read_archive');assert.ok(opened.ok);const read=step(reload(opened.state),'read_archive',page);assert.ok(read.ok);assert.match(read.message,/«.*»/);assert.deepEqual(read.state.inventory,fresh.inventory);assert.equal(read.state.credits,0);assert.equal(read.state.elapsedMinutes,6);assert.deepEqual(Object.keys(read.state).sort(),Object.keys(fresh).sort());
  assert.ok(getObjectStatus(reload(read.state),'read_archive',atObject('read_archive')).completed);assert.equal(step(read.state,'read_archive',page).ok,false);
 }
});

test('both archive pages remain read-only after opening, completion and reload',()=>{
 const fresh=createSurvivalState();assert.deepEqual(getObjectStatus(fresh,'read_archive').pages,[]);
 assert.equal(Object.hasOwn(getObjectStatus(fresh,'repair_lamp'),'pages'),false);
 const opened=next(fresh,'read_archive').state,completed=finish(opened,'read_archive');
 const pages=getObjectStatus(opened,'read_archive').pages;
 assert.deepEqual(pages.map(page=>page.id),['read_repairs','read_gardens']);
 assert.ok(pages.every(page=>Object.keys(page).sort().join(',')==='id,label,text'&&page.label&&/^«.*»$/.test(page.text)));
 for(const state of [opened,completed,reload(opened),reload(completed)]){
  const before=structuredClone(state);
  for(let i=0;i<20;i++){
   const status=getObjectStatus(state,'read_archive',atObject('read_archive'));assert.deepEqual(status.pages,pages);
   // Reading or switching pages in the UI requires no action or state mutation.
   assert.ok(status.pages[i%2].text.length>50);assert.deepEqual(state,before);
   status.pages[0].text='Changed outside the module';status.pages.push({id:'extra',label:'extra',text:'extra'});
  }
  assert.deepEqual(getObjectStatus(state,'read_archive').pages,pages);assert.deepEqual(reload(state),before);
 }
 assert.equal(completed.elapsedMinutes,6);assert.equal(getObjectStatus(completed,'read_archive').completed,true);
 assert.deepEqual(getObjectStatus(completed,'read_archive').options,[]);
 for(const page of pages){const result=step(completed,'read_archive',page.id);assert.equal(result.ok,false);assert.equal(result.minutesSpent,0);assert.deepEqual(result.state,completed);}
});

test('a full bag blocks only final material rewards and preserves the resumed stage',()=>{
 for(const id of ['repair_lamp','harvest_planter']){
  let state=createSurvivalState();const object=INTERACTIVE_OBJECTS.find(o=>o.id===id);state.inventory[object.itemId]=20;
  while(getObjectStatus(state,id,atObject(id)).stage<getObjectStatus(state,id,atObject(id)).totalStages-1){assert.ok(getObjectStatus(state,id,atObject(id)).available);state=next(state,id).state;}
  const final=getObjectStatus(state,id,atObject(id));assert.equal(final.full,true);assert.equal(final.available,false);
  const blocked=step(reload(state),id,final.nextStep.id);assert.equal(blocked.ok,false);assert.deepEqual(blocked.state,state);
  state.inventory[object.itemId]--;const done=next(state,id);assert.ok(done.ok);assert.equal(done.state.inventory[object.itemId],20);assert.ok(getObjectStatus(done.state,id,atObject(id)).completed);
 }
 const full=createSurvivalState();for(const key of Object.keys(full.inventory))full.inventory[key]=20;const read=finish(full,'read_archive');assert.ok(getObjectStatus(read,'read_archive',atObject('read_archive')).completed);
});

test('v1/v2 migration preserves prior earnings, needs, recovery and provisions without new rewards',()=>{
 for(const version of [1,2]){
  const saved={version,credits:287,needs:{food:33,water:44,energy:55,toilet:66,hygiene:77},inventory:{pain:7,eau:8,fruits:6,composant:3},elapsedMinutes:1500,nextWorkAt:1550,helpCount:3,collectedRecovery:{canette_cafe:1,bracelet_dons:0}};
  const before=structuredClone(saved),state=createSurvivalState(saved);assert.deepEqual(saved,before);
  for(const key of ['credits','needs','elapsedMinutes','nextWorkAt','helpCount','collectedRecovery'])assert.deepEqual(state[key],saved[key]);
  for(const [key,value] of Object.entries(saved.inventory))assert.equal(state.inventory[key],value);
  assert.deepEqual(state.claimedGifts,{});assert.deepEqual(state.objectProgress,{});assert.deepEqual(reload(state),state);
 }
 let state=finish(createSurvivalState(),'repair_lamp');state=claim(state,'iris').state;const session=createSurvival(state);assert.deepEqual(session.snapshot(),state);session.tick(0,{clock:{minute:0}});session.tick(.5,{clock:{minute:1}});assert.equal(session.snapshot().claimedGifts.iris,true);assert.equal(session.snapshot().objectProgress.repair_lamp,3);
});

test('new save fields are finite fixed maps, sanitize malformed entries, and ignore inherited keys',()=>{
 const noise=Object.fromEntries(Array.from({length:1000},(_,i)=>['noise'+i,true]));
 const saved={...createSurvivalState(),claimedGifts:{...noise,elio:true,tao:'true',finn:1,iris:false,kael:true},objectProgress:{...noise,repair_lamp:2,harvest_planter:Infinity,read_archive:-1}};
 const clean=createSurvivalState(saved);assert.deepEqual(clean.claimedGifts,{elio:true,kael:true});assert.deepEqual(clean.objectProgress,{repair_lamp:2});
 for(const progress of [-1,4,NaN,Infinity,'2',1.5,null,{}])assert.deepEqual(createSurvivalState({...saved,objectProgress:{repair_lamp:progress}}).objectProgress,{});
 assert.deepEqual(createSurvivalState({...saved,claimedGifts:Object.create({elio:true}),objectProgress:Object.create({repair_lamp:3})}).claimedGifts,{});
 assert.deepEqual(createSurvivalState({...saved,objectProgress:Object.create({repair_lamp:3})}).objectProgress,{});
 let all=createSurvivalState();for(const id of donorIds)all=claim(all,id).state;for(const object of INTERACTIVE_OBJECTS)all=finish(all,object.id);assert.equal(Object.keys(all.claimedGifts).length,5);assert.equal(Object.keys(all.objectProgress).length,3);assert.deepEqual(reload(all),all);
 assert.deepEqual(createSurvivalState({...all,version:1000}),createSurvivalState());
});

test('clock cap and rich wallets do not create extra rewards or lose partial progress',()=>{
 const nearCap=createSurvivalState({...createSurvivalState(),credits:9999,elapsedMinutes:1e8-2});
 const denied=next(nearCap,'repair_lamp');assert.equal(denied.ok,false);assert.deepEqual(denied.state,nearCap);
 const exact={...createSurvivalState(),credits:9999,elapsedMinutes:1e8-2,objectProgress:{repair_lamp:2}};
 const repaired=next(exact,'repair_lamp');assert.ok(repaired.ok);assert.equal(repaired.state.elapsedMinutes,1e8);assert.equal(repaired.state.credits,9999);assert.equal(repaired.state.inventory.composant,1);assert.equal(step(repaired.state,'repair_lamp','test_lamp').ok,false);
 assert.ok(claim(repaired.state,'kael').ok);assert.equal(claim(repaired.state,'kael').state.credits,9999);
});
