import test from 'node:test';
import assert from 'node:assert/strict';
import {createCityDirector} from '../public/city-director.js';
import {applySurvivalAction,createSurvivalState} from '../public/survival.js';
import {buildServiceCatalog,getVenueServiceStatus} from '../services.mjs';
import {PLACES,advanceMealHunger} from '../simulation.mjs';

test('when the Cantine has no prepared meal a resident can eat free at the refuge, without touching the shop reserve',()=>{
 let ready=0;
 const nova={id:'nova',name:'Nova',x:1,z:1,route:[],credits:25,hunger:95,plan:{key:'day-1:meal',place:'cantine',kind:'meal',day:1}};
 const plan=nova.plan;
 const director=createCityDirector({residents:[nova],separateCantineStock:true,preparedCantine:()=>ready,venueOpenAt:()=>true});
 const common=director.overview().food;
 const fallback=director.route(nova,plan,600);
 assert.equal(fallback.place,'place');
 assert.equal(fallback.directorTag,'refuge');
 assert.equal(director.route(nova,plan,601).key,fallback.key);
 nova.plan=fallback;
 assert.ok(director.consumeMeal(nova,610));
 assert.equal(nova.credits,25);
 assert.equal(director.overview().food,common);
 assert.equal(director.capacityStatus().cantineFood,0);
 ready=1;assert.equal(director.route(nova,plan,611).place,'place');
 assert.equal(director.journal().filter(e=>e.action==='refuge'&&e.cost===0).length,1);
});

test('at 2 AM the real refuge serves the player on zero credits, without a staff shift or a commercial stock',()=>{
 const serviceState=getVenueServiceStatus('place',{minute:120,catalog:buildServiceCatalog({places:PLACES}),residents:[]});
 assert.equal(serviceState.venueOpen,true);assert.equal(serviceState.deskOpen,false);
 const zero={...createSurvivalState(),credits:0,needs:{food:0,water:0},inventory:{}};
 const place={type:'venue',venueId:'place',authorized:true,serviceState};
 const served=applySurvivalAction(zero,{type:'aid'},place);
 assert.equal(served.ok,true);assert.equal(served.state.credits,0);assert.equal(served.state.needs.food,55);
 assert.equal(applySurvivalAction(zero,{type:'aid'},{...place,venueId:'cantine'}).ok,false);
});

test('emergency meals reduce hunger only to the safety floor; normal food can satisfy it',()=>{
 assert.equal(advanceMealHunger(95,60,true,true),45);
 assert.equal(advanceMealHunger(45,15,true,true),45);
 assert.equal(advanceMealHunger(30,15,true,true),30);
 assert.equal(advanceMealHunger(95,120,true,false),0);
});

test('an eligible inhabitant who dislikes the refuge prefers a staffed paid café, but hunger keeps the emergency option',()=>{
 const open=place=>['place','cafe','cantine'].includes(place);
 const buyer={id:'nova',name:'Nova',x:1,z:1,hunger:70,credits:30,route:[],profile:{refugePreference:'avoid'},
  plan:{key:'meal-1',place:'cantine',kind:'meal'}};
 const oscar={id:'oscar',name:'Oscar',x:1,z:1,credits:35,route:[],plan:{key:'oscar',kind:'work',place:'cafe'}};
 const opts={residents:[buyer,oscar],preparedCantine:()=>0,venueOpenAt:open,resolveVenue:v=>v==='cafe'?{ownerId:'oscar',operatorId:'oscar'}:null};
 const director=createCityDirector(opts);const original=buyer.plan;
 buyer.plan=director.route(buyer,original,600);
 assert.equal(buyer.plan.place,'cafe');assert.ok(director.consumeMeal(buyer,605));assert.equal(buyer.credits,27);
 buyer.plan={...original,key:'meal-2'};buyer.credits=30;oscar.walking=true;
 assert.equal(director.route(buyer,buyer.plan,700).place,'cantine','may choose to wait rather than use the refuge');
 buyer.hunger=94;
 buyer.plan=director.route(buyer,buyer.plan,704);
 assert.equal(buyer.plan.place,'place');assert.ok(director.consumeMeal(buyer,705));assert.equal(buyer.credits,30);
});

test('Cantine plans use the actual bol price and stock even when the city pantry is different',()=>{
 const planned={key:'lunch',place:'cantine',kind:'meal',day:1};
 const buyer={id:'nova',name:'Nova',x:0,z:0,route:[],credits:4,hunger:72,plan:planned};
 const clerk={id:'tao',name:'Tao',x:1,z:1,route:[],credits:20,plan:{key:'shift',place:'cantine',kind:'work'}};
 const common={residents:[buyer,clerk],separateCantineStock:true,preparedCantine:()=>1,venueOpenAt:()=>true,
  resolveVenue:id=>id==='cantine'?{operatorId:'tao',ownerId:'tao'}:null};
 let portions=1;
 const stocked=createCityDirector({...common,preparedCantine:()=>portions});
 buyer.plan=stocked.route(buyer,planned,600);
 assert.equal(buyer.plan.place,'place');
 assert.ok(stocked.consumeMeal(buyer,601));
 assert.equal(buyer.credits,4);assert.equal(portions,1);

 const seed=createCityDirector(common).snapshot();seed.stock.food=0;
 buyer.credits=6;buyer.plan={...planned,key:'lunch-next'};
 const depleted=createCityDirector({...common,saved:seed,preparedCantine:()=>portions,
  onPaidMeal:()=>{portions--;return {id:'banane:10:0'};}});
 assert.equal(depleted.overview().food,0);
 buyer.plan=depleted.route(buyer,buyer.plan,960);
 assert.equal(buyer.plan.place,'cantine');
 assert.ok(depleted.consumeMeal(buyer,961));
 assert.equal(buyer.credits,0);assert.equal(portions,0);
});
