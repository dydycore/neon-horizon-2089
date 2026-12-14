import test from 'node:test';
import assert from 'node:assert/strict';
import {createCityDirector} from '../public/city-director.js';
import {applySurvivalAction,createSurvivalState} from '../public/survival.js';
import {buildServiceCatalog,cityVenueOpenAt,getVenueServiceStatus} from '../services.mjs';
import {LIFE_PROFILES,PLACES,advanceMealHunger} from '../simulation.mjs';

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

test('Cantine fermée : le garde-manger a priorité, sinon caisse présente puis Refuge, sans second repas',()=>{
 const make=(credits=30,hunger=70)=>({id:'nova',name:'Nova',x:1,z:1,credits,hunger,route:[],plan:{day:0,key:'meal',place:'cantine',kind:'meal'}});
 const staff={id:'oscar',name:'Oscar',x:1,z:1,credits:20,route:[],plan:{key:'work',place:'cafe',kind:'work'}};
 let cantineReopens=false;
 const open=v=>v==='cafe'||v==='place'||v==='cantine'&&cantineReopens;
 let clerk='oscar',inside=true;
 const options={preparedCantine:()=>1,venueOpenAt:open,resolveVenue:v=>v==='cafe'?{ownerId:'oscar',operatorId:'oscar'}:null,mealFallbackStaff:v=>v==='cafe'?clerk:null,mealFallbackPresence:()=>inside};
 const pantry=make(),base=pantry.plan;
 const home=createCityDirector({...options,residents:[pantry,staff]});
 pantry.plan=home.route(pantry,base,840);
 assert.equal(pantry.plan.place,'home');
 assert.equal(pantry.plan.stage,'meal-closed-home');
 inside=false;assert.equal(home.consumeMeal(pantry,842),false,'la rue ne donne pas accès au réfrigérateur');
 inside=true;assert.ok(home.consumeMeal(pantry,843));assert.equal(pantry.credits,30);
 assert.equal(home.route(pantry,base,844).kind,'meal');
 pantry.hunger=27;assert.equal(home.route(pantry,base,870).kind,'leisure');
 assert.equal(home.journal().filter(x=>x.action==='home_meal').length,1);
 const empty=home.snapshot();empty.people.nova.pantry=0;empty.people.nova.done={};empty.events=[];
 const buyer=make(),placed=createCityDirector({...options,residents:[buyer,staff],saved:empty});
 buyer.plan=placed.route(buyer,base,845);assert.equal(buyer.plan.place,'cafe');
 clerk=null;assert.equal(placed.consumeMeal(buyer,846),false);
 assert.equal(buyer.credits,30);assert.equal(placed.route(buyer,base,846).place,'place');
 clerk='oscar';buyer.plan=placed.route(buyer,base,847);
 assert.ok(placed.consumeMeal(buyer,848));assert.equal(buyer.credits,27);
 cantineReopens=true;
 assert.equal(placed.route(buyer,base,849).place,'cafe','ne quitte pas son repas commencé pour une autre caisse');
 inside=false;assert.equal(placed.consumeMeal(buyer,850),false,'le reçu ne nourrit pas un habitant ailleurs');
 inside=true;assert.equal(placed.consumeMeal(buyer,851),true);assert.equal(buyer.credits,27);
 assert.equal(placed.journal().filter(e=>e.action==='meal').length,1);
 buyer.hunger=27;buyer.plan=placed.route(buyer,base,880);
 assert.equal(buyer.plan.stage,'meal-closed-done');
 assert.equal(placed.route(buyer,base,881).stage,'meal-closed-done');
 cantineReopens=false;
 const hungry=make(1,96),safety=createCityDirector({...options,residents:[hungry,staff],saved:empty});
 hungry.plan=safety.route(hungry,base,845);assert.equal(hungry.plan.directorTag,'refuge');
 assert.ok(safety.consumeMeal(hungry,850));assert.equal(hungry.credits,1);
 assert.equal(safety.journal().find(x=>x.action==='refuge').cost,0);
});

test('open Cantine fallback checks available home food, keeps emergency aid, and never uses a carried portion as home stock',()=>{
 const original={day:0,key:'lunch-stock',place:'cantine',kind:'meal'};
 const make=(credits,hunger,ready,fridge,carried)=>{
  const n={id:'nova',name:'Nova',x:1,z:1,credits,hunger,route:[],plan:original,profile:{refugePreference:'accept'}};
  let atHome=false;
  const opts={residents:[n],preparedCantine:()=>ready,requireCantineArrival:true,venueOpenAt:()=>true,
   resolveVenue:()=>null,mealFallbackPresence:(id,place)=>place==='home'?atHome:true};
  const saved=createCityDirector(opts).snapshot();
  saved.people.nova.pantry=fridge+carried;saved.people.nova.logistics.cargo.pantry=carried;
  return {n,d:createCityDirector({...opts,saved}),arrive(){atHome=true;}};
 };
 const cost=make(2,65,1,1,0);
 assert.equal(cost.d.route(cost.n,original,700).place,'home');
 cost.n.plan=cost.d.route(cost.n,original,701);
 assert.equal(cost.d.consumeMeal(cost.n,702),false,'no free stove before arrival');
 cost.arrive();assert.ok(cost.d.consumeMeal(cost.n,703));assert.equal(cost.n.credits,2);
 assert.equal(cost.d.report('nova').fridgeFood,0);
 const cargo=make(10,65,0,0,3);
 assert.equal(cargo.d.route(cargo.n,original,700).place,'place');
 assert.equal(cargo.d.report('nova').cargo.pantry,3);
 const urgent=make(0,96,0,1,0);
 urgent.n.plan=urgent.d.route(urgent.n,original,700);
 assert.equal(urgent.n.plan.directorTag,'refuge');
 assert.ok(urgent.d.consumeMeal(urgent.n,701));
 assert.equal(urgent.n.credits,0);
 assert.equal(urgent.d.report('nova').fridgeFood,1);
});

test('une Cantine fermée utilise le stock réel des commerces, puis le Refuge sans débit',()=>{
 const base={day:0,key:'0:meal',place:'cantine',kind:'meal'};
 const catalog=buildServiceCatalog({profiles:LIFE_PROFILES,places:PLACES});
 const minute=805; // La vraie fermeture de la Cantine entre ses deux services.
 assert.equal(cityVenueOpenAt(catalog,'cantine',minute),false);
 const worker=(id,place)=>({id,name:id,x:1,z:1,route:[],credits:30,plan:{key:'work-'+id,kind:'work',place}});
 const bakery=worker('leon','boulangerie'),grocer=worker('finn','epicerie');
 function run({bread,groceries,fund=20,communal=350,expected}){
  const buyer={id:'nova',name:'Nova',x:1,z:1,credits:fund,hunger:66,route:[],plan:base};
  const residents=[buyer,bakery,grocer];
  const saved=createCityDirector({residents}).snapshot();saved.people.nova.pantry=0;saved.stock.food=communal;
  const staff={boulangerie:'leon',epicerie:'finn'};
  let inside=null;
  const initialStock={bread,groceries};
  const model=createCityDirector({residents,saved,preparedCantine:()=>3,
   requireCantineArrival:true,separateCantineStock:true,
   venueOpenAt:(v,m)=>cityVenueOpenAt(catalog,v,m),
   mealFallbackStaff:v=>staff[v]||null,mealFallbackPresence:(_id,where)=>where===inside,
   resolveVenue:v=>staff[v]?{operatorId:staff[v],ownerId:staff[v]}:null,
   bakeryBread:()=>({stock:bread,price:2}),
   settleBakeryBread:({settle})=>bread>0&&settle({price:2})?(bread--,true):null,
   grocerMeal:credits=>groceries&&credits>=4?{id:'soupe',price:4}:null,
   settleGrocerMeal:({settle})=>groceries&&settle({id:'soupe',price:4})?(groceries--,{id:'soupe',name:'Soupe'}):null});
  buyer.plan=model.route(buyer,base,minute);
  assert.equal(buyer.plan.place,expected);
  assert.equal(model.consumeMeal(buyer,minute+1),false,'pas de repas en transit');
  inside=expected;
  assert.equal(model.consumeMeal(buyer,minute+2),true);
  assert.equal(model.consumeMeal(buyer,minute+3),true);
  const receipts=model.journal().filter(e=>['meal','refuge'].includes(e.action));
  const cost=expected==='boulangerie'?2:expected==='epicerie'?4:0;
  assert.equal(receipts.length,1);
  assert.equal(receipts[0].cost,cost);
  assert.equal(buyer.credits,fund-cost);
  assert.equal(model.overview().food,communal);
  assert.equal(bread,initialStock.bread-(expected==='boulangerie'?1:0));
  assert.equal(groceries,initialStock.groceries-(expected==='epicerie'?1:0));
 }
 run({bread:0,groceries:1,expected:'epicerie'});
 run({bread:1,groceries:1,communal:0,expected:'boulangerie'});
 run({bread:0,groceries:0,expected:'place'});
 run({bread:0,groceries:1,fund:11,expected:'place'});
});

test('a rested stomach never gets a fictitious meal receipt when the Refuge only helps with fatigue',()=>{
 const place={type:'venue',venueId:'place',authorized:true,refugeSharedWater:true,serviceState:{venueOpen:true,deskOpen:false}};
 const state={...createSurvivalState(),credits:0,needs:{food:70,water:8,energy:8,toilet:80,hygiene:80},inventory:{}};
 const served=applySurvivalAction(state,{type:'aid'},place);
 assert.ok(served.ok);
 assert.equal(served.state.needs.energy,40);
 assert.equal(served.state.needs.food,70);
 assert.equal(served.state.needs.water,8);
 assert.doesNotMatch(served.message,/vous sert un repas/);
 const hungry=applySurvivalAction({...state,needs:{...state.needs,food:12}},{type:'aid'},place);
 assert.equal(hungry.state.needs.food,55);
 assert.match(hungry.message,/vous sert un repas/);
});
