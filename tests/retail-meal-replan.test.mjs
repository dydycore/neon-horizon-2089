import test from 'node:test';
import assert from 'node:assert/strict';
import {createCityDirector,validateDirectorSave} from '../public/city-director.js';
import {createPlayerShopOrders} from '../public/player-shop-orders.js';
import {createVenueBudgets} from '../public/venue-budgets.js';
const worker=(id,place)=>({id,name:id,x:0,z:0,credits:30,hunger:20,walking:false,route:[],plan:{kind:'work',key:'work-'+id,place}});
function fixture({empty=false,poor=false,pantry=3,globalFood=350,staffed='cafe',venueOpenAt=()=>true,cantineStock,emptyBread=false}={}){
 const buyer={id:'iris',name:'Iris',credits:poor?1:20,hunger:60,x:0,z:0,route:[],walking:false};
 if(cantineStock!==undefined)buyer.profile={refugePreference:'avoid'};
 const cast=[buyer,worker('finn','epicerie'),worker('leon','boulangerie'),worker('oscar','cafe')];
 const sites={epicerie:'finn',boulangerie:'leon',cafe:'oscar'};
 let location=null,register=staffed;
 const atCounter=place=>Array.isArray(register)?register.includes(place):place===register;
 const storeOptions={known:id=>cast.some(n=>n.id===id),isClerkAtCounter:(place,id)=>sites[place]===id&&atCounter(place)};
 const snap=createPlayerShopOrders(storeOptions).snapshot();
 if(emptyBread)snap.stock['boulangerie:pain']=0;
 if(empty)for(const id of ['pain','soupe','fruits'])snap.stock['epicerie:'+id]=0;
 const shop=createPlayerShopOrders({...storeOptions,saved:snap});
 const saved=createCityDirector({residents:cast}).snapshot();saved.people.iris.pantry=pantry;saved.stock.food=globalFood;
 const director=createCityDirector({residents:cast,saved,venueOpenAt,preparedCantine:cantineStock===undefined?undefined:()=>cantineStock,requireCantineArrival:true,resolveVenue:place=>({name:place==='epicerie'?'L’Épicerie':place,ownerId:sites[place],operatorId:sites[place]}),
  mealFallbackPresence:(id,place)=>id===buyer.id&&location===place,mealFallbackStaff:place=>atCounter(place)?sites[place]:null,
  grocerMeal:shop.groceryMeal,settleGrocerMeal:e=>shop.takeGroceryMeal(e.credits,e.settle,{clerk:e.clerkId,minute:e.minute}),
  bakeryBread:shop.bakeryBread,settleBakeryBread:e=>shop.takeBakeryBread(e.settle,{clerk:e.clerkId,minute:e.minute})});
 const base=(place='epicerie')=>({kind:'meal',place,key:'today:meal',day:0});
 const choose=(place,m=620)=>buyer.plan=director.route(buyer,base(place),m);
 return {buyer,cast,director,shop,base,choose,present:place=>location=place,staff:place=>register=place};
}

test('an open but empty grocery shelf no longer holds guests in a phantom meal queue',()=>{
 const f=fixture({empty:true});
 f.choose();assert.equal(f.buyer.plan.place,'epicerie');
 assert.equal(f.director.consumeMeal(f.buyer,620),false);
 f.present('epicerie');f.choose(undefined,621);
 assert.equal(f.buyer.plan.place,'home');
 assert.match(f.buyer.plan.label,/ne trouve rien à manger/i);
 assert.equal(f.director.consumeMeal(f.buyer,622),false,'no consumption on the way home');
 f.present('home');assert.equal(f.director.consumeMeal(f.buyer,626),true);
 f.director.consumeMeal(f.buyer,627);
 assert.equal(f.director.snapshot().people.iris.pantry,2);
 assert.equal(f.buyer.credits,20);
 assert.equal(f.director.journal().filter(e=>e.action==='home_meal').length,1);
});
test('the empty shelf sends one person to a staffed affordable alternative and another to the free Refuge',()=>{
 const paid=fixture({empty:true,pantry:0});
 paid.choose();paid.present('epicerie');paid.choose();
 assert.equal(paid.buyer.plan.place,'cafe');
 paid.present('cafe');assert.ok(paid.director.consumeMeal(paid.buyer,624));
 paid.director.consumeMeal(paid.buyer,625);
 assert.equal(paid.buyer.credits,17);
 const emergency=fixture({empty:true,pantry:0,poor:true});
 emergency.choose();emergency.present('epicerie');emergency.choose();
 assert.equal(emergency.buyer.plan.directorTag,'refuge');
 emergency.present('place');assert.ok(emergency.director.consumeMeal(emergency.buyer,626));
 assert.equal(emergency.buyer.credits,1);
});
test('the retailer uses its own finite stock and a cashier being briefly busy does not redirect',()=>{
 const f=fixture({globalFood:0,staffed:null});
 f.choose();assert.equal(f.buyer.plan.place,'epicerie');
 f.present('epicerie');f.choose();assert.equal(f.buyer.plan.place,'epicerie');
 assert.equal(f.director.consumeMeal(f.buyer,621),false);
 f.staff('epicerie');assert.ok(f.director.consumeMeal(f.buyer,622));
 assert.equal(f.buyer.credits,16);
 assert.equal(f.director.overview().food,0);
});
test('an unaffordable bakery meal redirects to available home provisions instead of debiting',()=>{
 const f=fixture({poor:true,staffed:'boulangerie'});
 f.choose('boulangerie');assert.equal(f.buyer.plan.place,'boulangerie');
 f.present('boulangerie');f.choose('boulangerie',621);assert.equal(f.buyer.plan.place,'home');
 assert.match(f.buyer.plan.label,/trop élev[ée]/i);
 assert.equal(f.buyer.credits,1);
 assert.equal(f.shop.bakeryBread().stock,10);
});

test('without a clerk an arrived bakery guest waits briefly then uses real home provisions',()=>{
 const f=fixture({staffed:null});
 f.choose('boulangerie',620);
 f.choose('boulangerie',625);
 assert.equal(f.buyer.plan.place,'boulangerie','time outside is not counted');
 f.present('boulangerie');f.choose('boulangerie',626);
 f.choose('boulangerie',629.9);
 assert.equal(f.buyer.plan.place,'boulangerie','do not turn a momentary absence into a detour');
 f.choose('boulangerie',630);
 assert.equal(f.buyer.plan.place,'home');
 assert.match(f.buyer.plan.label,/personne ne peut servir/i);
 assert.equal(f.director.consumeMeal(f.buyer,631),false);
 f.present('home');assert.equal(f.director.consumeMeal(f.buyer,634),true);
 assert.equal(f.shop.bakeryBread().stock,10);
 assert.equal(f.buyer.credits,20);
 assert.equal(f.director.snapshot().people.iris.pantry,2);
 assert.equal(f.director.journal().filter(e=>e.action==='home_meal').length,1);
});

test('a returning grocery clerk resets the wait, and a paid meal is never rerouted by their departure',()=>{
 const f=fixture({staffed:null});
 f.choose('epicerie',620);
 f.present('epicerie');f.choose('epicerie',621);
 f.staff('epicerie');f.choose('epicerie',623);
 f.staff(null);f.choose('epicerie',624);
 f.choose('epicerie',627);
 assert.equal(f.buyer.plan.place,'epicerie');
 f.staff('epicerie');f.choose('epicerie',628);
 assert.equal(f.director.consumeMeal(f.buyer,628),true);
 f.staff(null);f.choose('epicerie',638);
 assert.equal(f.buyer.plan.place,'epicerie');
 assert.equal(f.director.consumeMeal(f.buyer,638),true);
 assert.equal(f.director.journal().filter(e=>e.action==='meal').length,1);
 assert.equal(f.buyer.credits,16);
});

test('a served-capable detour is kept when a second counter opens while the resident is walking',()=>{
 const closed=new Set(['cantine']);
 const f=fixture({pantry:0,staffed:'boulangerie',venueOpenAt:place=>!closed.has(place)});
 f.choose('cantine',620);
 assert.equal(f.buyer.plan.place,'boulangerie');
 assert.equal(f.director.consumeMeal(f.buyer,620),false);
 f.buyer.walking=true;
 f.staff(['cafe','boulangerie']);
 f.choose('cantine',621);
 assert.equal(f.buyer.plan.place,'boulangerie','a higher-ranked counter does not reverse a valid trip');
 assert.equal(f.director.consumeMeal(f.buyer,621),false);
 assert.equal(f.buyer.credits,20);
 closed.add('boulangerie');
 f.choose('cantine',622);
 assert.equal(f.buyer.plan.place,'cafe','an actual closure permits a new destination');
 f.buyer.walking=false;
 f.present('cafe');
 assert.ok(f.director.consumeMeal(f.buyer,624));
 assert.equal(f.buyer.credits,17);
 assert.equal(f.director.journal().filter(e=>e.action==='meal').length,1);
});

test('a Cantine without a ready meal only sends a willing buyer to a stocked staffed counter',()=>{
 const f=fixture({pantry:0,staffed:['boulangerie','epicerie'],cantineStock:0,emptyBread:true});
 assert.equal(f.shop.bakeryBread().stock,0);
 f.choose('cantine',620);
 assert.equal(f.buyer.plan.place,'epicerie','the Café has no verified clerk and bakery has no bread');
 assert.equal(f.director.consumeMeal(f.buyer,621),false);
 f.present('epicerie');
 assert.equal(f.director.consumeMeal(f.buyer,622),true);
 f.staff('cafe');f.choose('cantine',623);
 assert.equal(f.buyer.plan.place,'epicerie','do not interrupt the meal because another counter opens');
 assert.equal(f.director.consumeMeal(f.buyer,623),true);
 assert.equal(f.buyer.credits,16);
 assert.equal(f.director.journal().filter(e=>e.action==='meal').length,1);
});

test('a willing buyer may wait at the Cantine instead of walking to unverified or empty counters',()=>{
 const f=fixture({pantry:0,staffed:'boulangerie',cantineStock:0,emptyBread:true});
 f.choose('cantine',620);
 assert.equal(f.buyer.plan.place,'cantine');
 f.buyer.hunger=94;f.choose('cantine',621);
 assert.equal(f.buyer.plan.directorTag,'refuge');
});

test('an open grocery or bakery can sell one stocked meal to a resident while the clerk is occupied',()=>{
 for(const venue of ['epicerie','boulangerie']){
  const buyer={id:'iris',name:'Iris',credits:20,hunger:60,x:0,z:0,route:[],walking:false};
  let open=true,present=false;
  const book=createVenueBudgets({administrator:'echo',venues:()=>[{id:venue,kind:'commerce',operatorId:'finn'}]});
  const shop=createPlayerShopOrders({known:id=>id==='iris',isClerkAtCounter:()=>false,residentMealTerminalOpen:(v)=>v===venue&&open});
  const contents=()=>shop.catalogue(venue).reduce((n,p)=>n+p.stock,0),start=contents();
  const city=createCityDirector({residents:[buyer],resolveVenue:()=>({name:venue}),venueOpenAt:()=>open,
   mealFallbackPresence:()=>present,mealFallbackStaff:()=>null,retailTerminalOpen:()=>open,preparedShelfMealTerminal:true,
   bakeryBread:shop.bakeryBread,settleBakeryBread:e=>shop.takeBakeryBread(e.settle,{clerk:e.clerkId,minute:e.minute}),
   grocerMeal:shop.groceryMeal,settleGrocerMeal:e=>shop.takeGroceryMeal(e.credits,e.settle,{clerk:e.clerkId,minute:e.minute})});
  city.installVenueBudgets(book);
  const plan={kind:'meal',place:venue,key:'today:meal',day:0};
  buyer.plan=city.route(buyer,plan,620);
  assert.equal(city.consumeMeal(buyer,620),false,'cannot pay from the street');
  present=true;
  open=false;assert.equal(city.consumeMeal(buyer,621),false,'cannot use a closed terminal');
  assert.equal(contents(),start);assert.equal(buyer.credits,20);
  open=true;assert.equal(city.consumeMeal(buyer,622),true);
  assert.equal(city.consumeMeal(buyer,623),true);
  assert.equal(contents(),start-1);
  const rows=city.journal().filter(e=>e.action==='meal');
  assert.equal(rows.length,1);assert.equal(rows[0].receipt.clerkId,'echo');
  assert.equal(buyer.credits,20-rows[0].cost);
  assert.equal(validateDirectorSave(city.snapshot(),id=>id==='iris'),true);
 }
});
