import test from 'node:test';
import assert from 'node:assert/strict';
import {createCityWater,validateCityWater} from '../public/city-water.js';
import {createRoofGarden} from '../public/roof-garden.js';
import {createSurvival} from '../public/survival.js';

test('the rooftop faucet shares a finite treated reserve with future fixtures',()=>{
 const water=createCityWater({version:1,raw:1,potable:2,drinks:[]});
 const roof=createRoofGarden(),bag=createSurvival({version:2,inventory:{eau:20}});
 const now={near:true,minute:600},irrigate=()=>water.draw('irrigation',()=>roof.apply('eau',now));
 assert.equal(water.draw('gourde',()=>bag.moveBagItem('eau',1)),false);
 assert.deepEqual(water.view(),{raw:1,potable:2});
 assert.ok(irrigate());assert.equal(irrigate(),false);
 assert.equal(water.draw('cafe',()=>true),false);
 water.advance(600,true);water.advance(680,true);water.advance(680,true);
 assert.deepEqual(water.view(),{raw:1,potable:0});
 water.advance(681,true);assert.deepEqual(water.view(),{raw:0,potable:1});
 assert.ok(water.draw('lavabo',()=>true));assert.equal(water.draw('gourde',()=>true),false);
 assert.equal(roof.view().inputs.eau.added,true);
 assert.ok(validateCityWater(water.snapshot()));
 assert.deepEqual(createCityWater(water.snapshot()).view(),{raw:0,potable:0});
});
test('refilling alone is not drinking, and daily drinking is tracked by character',()=>{
 const water=createCityWater(),bag=createSurvival({version:2});
 assert.ok(water.draw('gourde',()=>bag.moveBagItem('eau',1)));
 assert.deepEqual(water.hydration('player',600),{drank:0,goal:4,remaining:4});
 const action=bag.act({type:'consume',itemId:'eau'});
 assert.ok(action.ok);
 assert.ok(water.recordDrink('player',600));
 for(let i=0;i<4;i++)assert.ok(water.recordDrink('iris',600+i));
 assert.deepEqual(water.hydration('player',601),{drank:1,goal:4,remaining:3});
 assert.equal(water.hydration('iris',605).remaining,0);
 const restored=createCityWater(water.snapshot());
 assert.equal(restored.hydration('player',1439).drank,1);
 assert.equal(restored.hydration('player',1440).drank,0);
 assert.equal(restored.hydration('iris',1440).drank,0);
 assert.ok(restored.recordDrink('player',1440));assert.equal(restored.recordDrink('player',1439),false);
 assert.ok(validateCityWater(restored.snapshot(),id=>id==='iris'));
 assert.equal(validateCityWater(restored.snapshot(),()=>false),false);
});

test('residents do not drink in transit and return to their schedule after a witnessed sip',async()=>{
 const {createResidentWaterRounds}=await import('../public/city-water.js');
 const network=createCityWater({version:1,potable:1,raw:0,drinks:[]}),events=[];
 const round=createResidentWaterRounds(network,{onDrink:(id,minute)=>events.push([id,minute])});
 const iris={id:'iris',toilet:25,hunger:25,energy:70},nami={...iris,id:'nami'},base={kind:'leisure',day:0,key:'visit'};
 assert.equal(round.plan(iris,{...base,kind:'work'},860,true),null);
 assert.equal(round.plan(iris,{...base,meetingId:'met'},860,true),null);
 assert.equal(round.pace('iris',860),.9);
 assert.equal(round.pace('oscar',860),1);
 const plan=round.plan(iris,base,860,true);assert.equal(plan.place,'cafe');assert.equal(plan.waterDuty,true);
 assert.equal(round.plan(nami,base,860,true),null,'one real fixture, no simultaneous reservations');
 for(let t=0;t<20;t++)round.advance(861,.2,{active:true,at:()=>false});
 for(let t=0;t<20;t++)round.advance(861,.2,{active:false,at:()=>true});
 assert.equal(network.view().potable,1);
 assert.equal(network.hydration('iris',861).drank,0);
 for(let t=0;t<6;t++)round.advance(862,.25,{active:true,at:(id,key)=>id==='iris'&&key===plan.key});
 assert.equal(network.hydration('iris',862).drank,1);
 assert.deepEqual(events,[['iris',862]]);
 assert.equal(round.pace('iris',862),.96);
 assert.equal(round.plan(iris,base,862,true),null);
 assert.equal(round.plan(nami,base,862,true),null,'dry faucet must not create another errand');
});

test('all 50 residents retain one reusable bottle, and stored water is not consumption',async()=>{
 const {characters}=await import('../characters.mjs');
 const residents=characters.map(n=>n.id);
 assert.equal(residents.length,50);
 const water=createCityWater({version:1,raw:0,potable:2,drinks:[]},{residents});
 for(const id of residents)assert.deepEqual(water.bottle(id),{id:'gourde_reutilisable',name:'Gourde réutilisable',quantity:1,portions:0,capacity:2});
 assert.ok(water.fillBottle('iris'));assert.ok(water.fillBottle('iris'));
 assert.equal(water.hydration('iris',640).drank,0);assert.equal(water.bottle('iris').portions,2);
 assert.equal(water.fillBottle('nami'),false);assert.equal(water.fillBottle('player'),false);
 const snapshot=water.snapshot();assert.ok(validateCityWater(snapshot,id=>residents.includes(id)));
 const restored=createCityWater(snapshot,{residents});
 assert.ok(restored.sipBottle('iris',640));assert.ok(restored.sipBottle('iris',641));assert.equal(restored.sipBottle('iris',642),false);
 assert.equal(restored.bottle('iris').quantity,1);assert.equal(restored.hydration('iris',642).drank,2);
 assert.equal(restored.view().potable,0);
});

test('a refused drink cannot consume the network or leave a phantom portion in the bottle',()=>{
 const w=createCityWater({version:1,potable:1,raw:0,drinks:[['iris',3,2]]});
 assert.equal(w.drinkFromBottleOrTap('iris',600),false,'cannot write a drink before the last recorded day');
 assert.equal(w.drinkFromBottleOrTap('not-present',700),false);
 assert.equal(w.view().potable,1);
 assert.equal(w.bottle('iris').portions,0);
 assert.equal(w.hydration('iris',3*1440).drank,2);
 assert.equal(w.drinkFromBottleOrTap('iris',3*1440+640),true);
 assert.equal(w.view().potable,0);
 assert.equal(w.bottle('iris').portions,0);
 assert.equal(w.hydration('iris',3*1440+640).drank,3);
});
