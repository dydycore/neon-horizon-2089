import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createPlayerPractice,skillGainCents,validatePlayerPractice} from '../public/player-practice.js';
import {advanceSurvival,applySurvivalAction,createSurvivalState,getRepeatableStatus,REPEATABLE_ACTIVITIES} from '../public/survival.js';

const ordinary={difficulty:50,quality:80,novelty:50,participation:100,weight:100};
test('C-SKILL uses exact integer cents for the six published examples',()=>{
 const adapted={...ordinary,difficulty:100,novelty:100};
 for(const [mods,gain] of [[{},200],[{difficulty:100,novelty:100},800],[{difficulty:100,novelty:100,quality:100,weight:80},800],
  [{difficulty:100,novelty:100,quality:100,weight:20},200],[{difficulty:100,novelty:100,participation:50},400],
  [{difficulty:100,novelty:100,quality:25},250],[{difficulty:150,novelty:100,quality:100},1500]]){
  assert.equal(skillGainCents({...ordinary,...mods}),gain);
 }
 assert.equal(skillGainCents({...adapted,participation:0}),0);
 assert.equal(skillGainCents({...adapted,quality:77}),null);
});
test('real meals and harvested fruit earn their own skill only after the engine commits; reload and old buttons cannot duplicate XP',()=>{
 const practice=createPlayerPractice(),recipes={cook_meal:['bread_meal','clean_worktop','finish_meal'],grow_planter:['prepare_bed','water_cycle','harvest_cycle']};
 for(const [id,steps] of Object.entries(recipes)){
  const {x,z,venueId}=REPEATABLE_ACTIVITIES.find(a=>a.id===id);const ctx={type:'venue',venueId,x,z,authorized:true,serviceState:{deskOpen:true}};
  let state={...createSurvivalState(),inventory:{pain:8,fruits:4,eau:8}};
  let actual;
  for(let i=0;i<steps.length;i++){
   let status=getRepeatableStatus(state,id,ctx);
   if(status.waitingMinutes)state=advanceSurvival(state,status.waitingMinutes);
   status=getRepeatableStatus(state,id,ctx);
   const action={type:'repeatable_step',activityId:id,stepId:steps[i],cycle:status.cycle,stage:status.stage};
   const result=applySurvivalAction(state,action,ctx);
   assert.ok(result.ok,result.message);state=result.state;
   if(i<2){assert.equal(result.activityEvent,undefined);assert.equal(practice.record(result.activityEvent,800),null);state=createSurvivalState(structuredClone(state));}
   else{
    actual=result.activityEvent;assert.equal(practice.record(actual,800).cents,200);
    const repeat=applySurvivalAction(state,action,ctx);assert.equal(repeat.ok,false);assert.equal(practice.record(repeat.activityEvent,801),null);
   }
  }
  assert.equal(practice.record(actual,900),null);
  assert.equal(practice.record({...actual,cycle:2,itemId:'cadeau'},901),null);
 }
 const r=practice.snapshot();
 assert.equal(validatePlayerPractice(r),true);
 const reopened=createPlayerPractice(JSON.parse(JSON.stringify(r)));
 assert.deepEqual(reopened.report().map(x=>[x.label,x.h,x.g,x.rank]),[['Cuisine',0,2,'Novice'],['Jardinage',0,2,'Novice']]);
 const corrupted=structuredClone(r);corrupted.cursor.cook_meal.cents++;
 assert.equal(validatePlayerPractice(corrupted),false);
 const scene=readFileSync(new URL('../public/exploration.js',import.meta.url),'utf8');
 assert.match(scene,/if\(result.ok\)\{if\(result.activityEvent\)practice=host.onPlayerPractice/);
 assert.match(scene,/section\('Mes compétences',progression/);
});

test('ARCH-T11: two recipes commit ingredient costs and their own gains, but cloned proof cannot award XP',()=>{
 const {x,z,venueId}=REPEATABLE_ACTIVITIES.find(a=>a.id==='cook_meal'),ctx={type:'venue',venueId,x,z,authorized:true,serviceState:{deskOpen:true}};
 let state={...createSurvivalState(),inventory:{pain:4,fruits:2}};
 let practice=createPlayerPractice(),last;
 for(const recipe of ['bread_meal','fruit_meal']){
  for(const stepId of [recipe,'clean_worktop','finish_meal']){
   let status=getRepeatableStatus(state,'cook_meal',ctx);
   if(status.cooldownMinutes)state=advanceSurvival(state,status.cooldownMinutes);
   status=getRepeatableStatus(state,'cook_meal',ctx);
   last=applySurvivalAction(state,{type:'repeatable_step',activityId:'cook_meal',stepId,stage:status.stage,cycle:status.cycle},ctx);
   assert.ok(last.ok,last.message);state=last.state;
   assert.equal(practice.record(last.activityEvent&&{...last.activityEvent},812),null);
  }
  assert.equal(practice.record(last.activityEvent,812).cents,200);
  practice=createPlayerPractice(practice.snapshot());
  assert.equal(practice.record(last.activityEvent,813),null);
 }
 assert.deepEqual(['pain','fruits','repas'].map(id=>state.inventory[id]),[1,1,2]);
 assert.equal(practice.view('cook_meal').g,4);
});
