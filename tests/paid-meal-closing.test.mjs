import test from 'node:test';
import assert from 'node:assert/strict';
import {createCityDirector} from '../public/city-director.js';

for (const reloaded of [false,true]){
 test('a diner whose fallback café closes leaves without paying again'+(reloaded?' after reload':''),()=>{
  const base={day:0,key:'lunch:market',place:'marche',kind:'meal'};
  const diner={id:'nova',name:'Nova',x:1,z:1,credits:30,hunger:70,route:[],plan:base};
  const staff={id:'oscar',name:'Oscar',x:1,z:1,credits:20,route:[],plan:{key:'work',place:'cafe',kind:'work'}};
  let open=true,presence='cafe';
  const options={residents:[diner,staff],venueOpenAt:p=>p==='cafe'?open:p==='place',
   resolveVenue:p=>p==='cafe'?{ownerId:'oscar',operatorId:'oscar'}:null,
   mealFallbackStaff:p=>p==='cafe'&&open?'oscar':null,mealFallbackPresence:(_,p)=>presence===p};
  const seed=createCityDirector(options).snapshot();
  seed.people.nova.pantry=0;
  let model=createCityDirector({...options,saved:seed});
  diner.plan=model.route(diner,base,650);
  assert.equal(diner.plan.place,'cafe');
  assert.equal(model.consumeMeal(diner,651),true);
  assert.equal(diner.credits,27);
  const reload=()=>createCityDirector({...options,saved:JSON.parse(JSON.stringify(model.snapshot()))});
  if(reloaded)model=reload();
  assert.equal(model.route(diner,base,652).place,'cafe','stay with the same portion while the venue is open');
  open=false;presence='street';
  diner.plan=model.route(diner,base,653);
  assert.equal(diner.plan.place,'home','a paid receipt is not permission to wait forever at a closed venue');
  assert.equal(diner.plan.kind,'leisure');
  assert.equal(diner.plan.label,'Reprend sa pause chez soi.','a receipt does not prove the meal was eaten');
  assert.equal(model.consumeMeal(diner,654),false);
  model=reload();
  open=true;
  const resumed=model.route(diner,base,655);
  assert.equal(resumed.place,'home','a closed-out meal does not restart after reload or reopening');
  assert.equal(resumed.label,'Reprend sa pause chez soi.','restoration must not invent a completed meal');
  assert.equal(model.journal().filter(e=>e.action==='meal').length,1);
  assert.equal(diner.credits,27);
  assert.equal(diner.hunger,70,'no food effect without a witnessed completed meal');
 });
}
