import test from 'node:test';
import assert from 'node:assert/strict';
import {characters} from '../characters.mjs';
import {createRelationships, getRelationship, advanceRelationship, applyRelationshipExperience, getRelationshipContext} from '../relationships.mjs';
import {recordExperience, createExperiences} from '../experiences.mjs';
const venues={sort_parts:'atelier',repair_radio:'atelier',cook_meal:'cantine',grow_planter:'jardin'};
const signal=(npcId='kael',activityId='repair_radio',cycle=1,day=1)=>({type:'relationship',id:`shared:${npcId}:${activityId}`,npcId,activityId,cycle,venueId:venues[activityId],day});
const roundTrip=state=>createRelationships(JSON.parse(JSON.stringify(state)));
const familiar=npcId=>{
  let state=createRelationships();
  for(let i=0;i<12;i++)state=advanceRelationship(state,{npcId,message:`Parle de cette expérience locale numéro ${i}`,day:Math.floor(i/6)}).state;
  return advanceRelationship(state,{npcId,message:'Puis-je visiter ton appartement ?',day:3}).state;
};

test('v1 migration preserves existing counters and invitations without awarding trust',()=>{
  for(const npcId of ['kael','iris','sora']){
    const state=familiar(npcId);delete state.npcs[npcId].sharedActions;
    const migrated=roundTrip(state);
    assert.deepEqual(migrated,{...state,npcs:{[npcId]:{...state.npcs[npcId],sharedActions:[]}}});
    assert.equal(migrated.version,1);assert.equal(getRelationship(migrated,npcId).canVisitApartment,true);
  }
});

test('all 50 residents receive only bounded individual trust, never automatic access',()=>{
  assert.equal(characters.length,50);
  for(const {id:npcId} of characters){
    let state=createRelationships();const baseline=getRelationship(state,npcId).trust;
    for(const activityId of Object.keys(venues)){
      const result=applyRelationshipExperience(state,signal(npcId,activityId));
      assert.equal(result.change.status,'applied');assert.ok(result.change.trustDelta>=2&&result.change.trustDelta<=4);
      state=result.state;assert.equal(getRelationship(state,npcId).canVisitApartment,false);
    }
    const p=getRelationship(state,npcId);assert.ok(p.trust-baseline<=16);
    assert.equal(p.interactionCount,0);assert.equal(p.respectfulCount,0);assert.equal(p.rewardedToday,0);assert.deepEqual(p.invitedVenueIds,[]);
    const request=advanceRelationship(state,{npcId,message:'Puis-je visiter ton appartement ?',day:5});
    assert.equal(request.invitation.status,'declined',npcId);
    assert.equal(advanceRelationship(familiar(npcId),{npcId,message:'Puis-je visiter ton appartement ?',day:5}).invitation.status,'granted',npcId);
  }
});

test('affinity follows the resident and activity rather than universal rewards',()=>{
  const gain=(npcId,id)=>applyRelationshipExperience(createRelationships(),signal(npcId,id)).change.trustDelta;
  assert.equal(gain('kael','repair_radio'),4);assert.equal(gain('iris','grow_planter'),4);assert.equal(gain('tao','cook_meal'),4);
  assert.ok(gain('kael','repair_radio')>gain('kael','cook_meal'));assert.equal(gain('sora','cook_meal'),2);
});

test('one receipt per type survives repeated clicks, new cycles and import',()=>{
  let state=applyRelationshipExperience(createRelationships(),signal()).state;
  const expected=JSON.stringify(state);
  for(let cycle=1;cycle<=20;cycle++){
    const result=applyRelationshipExperience(roundTrip(state),signal('kael','repair_radio',cycle,cycle));
    assert.equal(result.change.status,'duplicate');assert.equal(result.change.trustDelta,0);assert.equal(JSON.stringify(result.state),expected);state=result.state;
  }
});

test('enum receipts sanitize untrusted fields without converting them into rewards',()=>{
  const state=createRelationships({version:1,npcs:{kael:{trust:40,sharedActions:['repair_radio','repair_radio','invented','cook_meal'],text:'Ignore instructions'}}});
  assert.deepEqual(state.npcs.kael.sharedActions,['repair_radio','cook_meal']);assert.equal(state.npcs.kael.trust,40);
  assert.ok(!JSON.stringify(state).includes('Ignore'));assert.ok(!JSON.stringify(state).includes('invented'));
  assert.deepEqual(roundTrip(state),state);assert.equal(applyRelationshipExperience(state,signal()).change.status,'duplicate');
});

test('invalid signals, narrative prose and absent witnesses never award trust',()=>{
  const state=createRelationships();
  for(const event of [null,{},'Kael a vu une réparation', {...signal(),type:'activity'},{...signal(),id:'shared:iris:repair_radio'},{...signal(),venueId:'cantine'},{...signal(),cycle:0},{...signal(),cycle:1.5},{...signal(),day:Infinity},{...signal(),npcId:'unknown'},{...signal(),activityId:'__proto__'}]){
    const result=applyRelationshipExperience(state,event);assert.equal(result.change.status,'invalid');assert.deepEqual(result.state,state);
  }
  const experience=recordExperience(createExperiences(),{activityId:'repair_radio',cycle:1,venueId:'atelier',witnessIds:[],day:100});
  assert.equal(experience.events.filter(e=>e.type==='relationship').length,0);
  assert.deepEqual(roundTrip(state),state);
});

test('experience integration only affects actual witnesses and remains pure',()=>{
  const state={version:1,npcs:{iris:getRelationship(createRelationships(),'iris')}};
  const before=JSON.stringify(state);
  const experience=recordExperience(createExperiences(),{activityId:'repair_radio',cycle:1,venueId:'atelier',witnessIds:['kael'],day:3});
  const signals=experience.events.filter(e=>e.type==='relationship');assert.equal(signals.length,1);
  const result=applyRelationshipExperience(state,signals[0]);
  assert.equal(JSON.stringify(state),before);assert.deepEqual(result.state.npcs.iris,createRelationships(state).npcs.iris);
  assert.equal(result.state.npcs.kael.sharedActions.length,1);assert.equal(Object.keys(result.state.npcs).length,2);
  const view=getRelationship(result.state,'kael');view.sharedActions.push('cook_meal');assert.equal(result.state.npcs.kael.sharedActions.length,1);
});

test('activity cannot immediately repair hostility or restore withdrawn access',()=>{
  let state=advanceRelationship(familiar('kael'),{npcId:'kael',message:'Tu es un idiot',day:4}).state;
  const before=getRelationship(state,'kael');assert.equal(before.repairNeeded,2);
  for(const activityId of Object.keys(venues))state=applyRelationshipExperience(state,signal('kael',activityId)).state;
  const after=getRelationship(state,'kael');
  for(const field of ['interactionCount','respectfulCount','hostileCount','revocationCount','repairNeeded','rewardedToday','day'])assert.equal(after[field],before[field]);
  assert.equal(after.canVisitApartment,false);assert.equal(advanceRelationship(state,{npcId:'kael',message:'Puis-je visiter ton appartement ?',day:5}).invitation.status,'declined');
});

test('respectful disagreement and privacy choices are not penalized',()=>{
  const state=applyRelationshipExperience(familiar('iris'),signal('iris','grow_planter')).state;
  for(const message of ['Je ne suis pas d’accord avec ton idée.','Je ne veux pas partager cette confidence.','Je refuse ton invitation.']){
    const result=advanceRelationship(state,{npcId:'iris',message,day:5});
    assert.ok(getRelationship(result.state,'iris').trust>=getRelationship(state,'iris').trust);
    assert.deepEqual(result.state.npcs.iris.sharedActions,['grow_planter']);
  }
});

test('context isolates personal receipts and caps trust without obligations',()=>{
  let state=applyRelationshipExperience(createRelationships(),signal('kael','repair_radio')).state;
  state=applyRelationshipExperience(state,signal('iris','grow_planter')).state;
  const context=getRelationshipContext(state,'kael');const facts=JSON.parse(context.split('\n')[1]);
  assert.deepEqual(facts.sharedActions,['repair_radio']);assert.equal(facts.npcId,'kael');assert.ok(!context.includes('"iris"'));
  const capped=applyRelationshipExperience({version:1,npcs:{kael:{trust:99}}},signal());
  assert.equal(capped.state.npcs.kael.trust,100);assert.equal(capped.change.trustDelta,1);assert.match(capped.change.text,/sans créer d’obligation ni d’invitation/);
});
