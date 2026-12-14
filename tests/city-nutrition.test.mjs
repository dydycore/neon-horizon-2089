import test from 'node:test';
import assert from 'node:assert/strict';
import {characters} from '../characters.mjs';
import {createLifeSimulation} from '../simulation.mjs';
import {applySurvivalAction,createSurvivalState,SURVIVAL_PRODUCTS} from '../public/survival.js';
import {CITY_NUTRITION_LIMITS,createCityNutrition,validateCityNutrition} from '../public/city-nutrition.js';
const raw=(id='nova')=>({id,height:1,x:0,z:0,plan:{key:'rest',kind:'rest',place:'home'},lastMealKey:'',route:[],walking:false});
function fixture({actors=[raw()],saved}={}){
 const model=createCityNutrition({residents:actors,saved});
 let minute=0;
 model.observe({minute,elapsedSeconds:0});
 return {model,actors,tick(minutes,opts={},advance){
  for(let left=minutes;left>0;left-=8){
   const dt=Math.min(left,8);minute+=dt;advance?.(minute,actors);
   model.observe({minute,elapsedSeconds:1,...opts});
  }
 },get minute(){return minute;},input:(itemId,eventId)=>model.recordPlayerIntake({itemId,eventId})};
}
const food=(a,key,place='cantine',done=true)=>{
 a.plan={kind:'meal',key,place};if(done)a.lastMealKey=key;
};
test('A single meal does not change weight or size; repeated excess moves gradual fictional trend',()=>{
 const f=fixture(),base=f.model.report();
 assert.equal(f.input('eau','water'),false);
 assert.equal(f.input('repas','one'),true);assert.equal(f.input('repas','one'),false);
 assert.deepEqual(f.model.report(),base);
 f.tick(360);
 assert.deepEqual(f.model.report(),base,'No gain after only one isolated positive window');
 f.tick(360);assert.deepEqual(f.model.report(),base,'It does not retroactively gain weight later');
 for(let week=0;week<2;week++){
  assert.equal(f.input('repas','meal-'+week),true);assert.equal(f.input('soupe','soup-'+week),true);
  f.tick(360);
  if(!week)assert.deepEqual(f.model.report(),base);
 }
 const result=f.model.report();
 assert.equal(result.trend,'up');assert.ok(result.changeKg>0&&result.changeKg<=.2);
 assert.ok(result.bodyScale>1&&result.bodyScale<1.01);
});
test('Walk, run, work and rest have distinct fictional expenditure for identical intake',()=>{
 const reports={};
 for(const playerActivity of ['rest','idle','work','walk','run']){
  const f=fixture();
  for(let day=0;day<6;day++){f.input('repas','meal:'+day);f.input('fruits','fruit:'+day);f.tick(360,{playerActivity});}
  reports[playerActivity]=f.model.snapshot().player.deltaKg;
 }
 assert.ok(reports.rest>reports.idle&&reports.idle>reports.work&&reports.work>reports.walk&&reports.walk>reports.run);
});
test('NPC meal must be lived and lastMealKey must match actual meal block, with no per-frame duplicate',()=>{
 const a=raw();a.lastMealKey='old';
 const f=fixture({actors:[a]});
 assert.equal(f.model.snapshot().npcs.nova.refs.length,0,'existing marker never credited at opening');
 food(a,'breakfast','home',false);f.tick(8);
 assert.equal(f.model.snapshot().npcs.nova.refs.length,0,'planning food gives no intake');
 a.lastMealKey='other';f.tick(8);
 assert.equal(f.model.snapshot().npcs.nova.refs.length,0,'wrong mark gives no intake');
 a.lastMealKey='breakfast';f.tick(8);f.tick(32);
 assert.equal(f.model.snapshot().npcs.nova.refs.length,1,'one reference even across multiple samples');
 food(a,'lunch','cantine',false);f.tick(8);
 a.lastMealKey='lunch';a.plan={key:'errand',kind:'errand',place:'marche'};f.tick(8);
 assert.equal(f.model.snapshot().npcs.nova.refs.length,2,'Meal concurrent with move to next plan is independently confirmed');
 food(a,'breakfast','home');f.tick(8);
 assert.equal(f.model.snapshot().npcs.nova.refs.length,2,'Reobserving same reference does not create a second meal');
 assert.equal(f.model.report('nova').changeKg,0);
});
test('A route announcement without motion does not make a resident expend as a walker',()=>{
 const a=raw('nova'),b=raw('iris');a.plan={key:'x',kind:'errand',place:'marche'};b.plan={...a.plan};
 a.walking=b.walking=true;a.route=b.route=[{x:5,z:0}];
 const f=fixture({actors:[a,b]});f.tick(160,{},()=>a.x+=.1);
 const r=f.model.snapshot().npcs;
 assert.equal(r.nova.minutes,r.iris.minutes);
 assert.ok(r.nova.balance<r.iris.balance);
});
test('No clock catch-up: suspension, frozen time, pause and clock jumps do not charge or feed residents',()=>{
 const a=raw(),f=fixture({actors:[a]});f.tick(8);
 const before=f.model.snapshot();
 food(a,'meal-during-away');f.model.observe({minute:2000,elapsedSeconds:1800});
 f.model.observe({minute:2001,elapsedSeconds:1,enabled:false});
 food(a,'other-during-pause');f.model.observe({minute:2120,elapsedSeconds:0,enabled:true,discontinuous:true});
 f.model.observe({minute:2120,elapsedSeconds:1,enabled:true});
 f.model.observe({minute:12,elapsedSeconds:1,enabled:true});
 assert.deepEqual(f.model.snapshot(),before);
});
test('bounded snapshots survive reload, never store original receipt text, reject malformed data',()=>{
 const f=fixture();
 for(let i=0;i<45;i++){
  f.input('repas','receipt-used:'+i);f.input('repas','repeated-portion:'+i);f.tick(360);
 }
 const view=f.model.report(),snapshot=f.model.snapshot();
 assert.ok(Math.abs(view.changeKg)<=CITY_NUTRITION_LIMITS.maxChangeKg);assert.equal(view.trend,'up');
 assert.ok(!JSON.stringify(snapshot).includes('receipt-used'));
 assert.equal(validateCityNutrition(snapshot,['nova']),true);
 const restored=fixture({saved:JSON.parse(JSON.stringify(snapshot))});
 assert.deepEqual(restored.model.report(),view);
 assert.equal(restored.input('repas','receipt-used:44'),false);
 assert.equal(restored.model.report('unknown'),null);
 assert.equal(validateCityNutrition(undefined,['nova']),true);
 assert.equal(validateCityNutrition({...snapshot,npcs:{unknown:snapshot.npcs.nova}},['nova']),false);
 assert.equal(validateCityNutrition({...snapshot,player:{...snapshot.player,minutes:360}},['nova']),false);
 assert.equal(validateCityNutrition({...snapshot,player:{...snapshot.player,deltaKg:10}},['nova']),false);
 assert.equal(validateCityNutrition({...snapshot,player:{...snapshot.player,refs:['dup','dup']}},['nova']),false);
 assert.equal(validateCityNutrition({...snapshot,untrusted:'field'},['nova']),false);
});
test('All 50 residents have independent profiles and persist observed progress through actual life simulation',()=>{
 const sim=createLifeSimulation(characters,null,0,{offlineCatchUp:false,startMinute:450});
 const model=createCityNutrition({residents:sim.residents});model.observe({minute:sim.minute,elapsedSeconds:0});
 for(let i=0;i<880;i++){sim.advance(1);model.observe({minute:sim.minute,elapsedSeconds:1,playerActivity:'__proto__'});}
 const snapshot=model.snapshot(),views=sim.residents.map(n=>model.report(n.id));
 assert.equal(views.length,50);assert.ok(new Set(views.map(v=>v.baseKg)).size>=40);
 assert.ok(Object.values(snapshot.npcs).every(r=>r.refs.length>0));
 assert.ok(Object.values(snapshot.npcs).every(r=>r.minutes>=0&&r.minutes<360));
 assert.equal(validateCityNutrition(snapshot,characters),true);
});

test('every edible inventory product counts once in the fictional meal log, including roof fruit and Café snacks',()=>{
 const model=createCityNutrition();
 for(const product of SURVIVAL_PRODUCTS){
  const itemId=product.id, start=createSurvivalState();
  start.inventory[itemId]=1;start.needs.food=10;
  const use=applySurvivalAction(start,{type:'consume',itemId});
  assert.equal(use.ok,true,`can consume ${itemId}`);
  assert.equal(use.state.inventory[itemId],0);
  const food=product.effects.food>0;
  const before=model.snapshot().player.refs.length,eventId='consume:'+itemId;
  assert.equal(model.recordPlayerIntake({eventId,itemId}),food,`intake for ${itemId}`);
  assert.equal(model.recordPlayerIntake({eventId,itemId}),false,'same event is not counted twice');
  assert.equal(model.snapshot().player.refs.length,before+Number(food));
 }
 assert.equal(model.recordPlayerIntake({eventId:'seed',itemId:'semence_baie_azur'}),false);
 assert.equal(model.recordPlayerIntake({eventId:'metal',itemId:'ferraille'}),false);
 assert.equal(model.report().changeKg,0,'one snack does not immediately change a body');
});
