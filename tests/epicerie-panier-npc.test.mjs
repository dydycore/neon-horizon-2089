import test from 'node:test';
import assert from 'node:assert/strict';
import {createCityDirector} from '../public/city-director.js';
import {createPlayerShopOrders} from '../public/player-shop-orders.js';
import {foodWorkVenue} from '../simulation.mjs';

test('un panier prend trois produits affichés, une seule fois et seulement si le commis encaisse',()=>{
 let open=true,serving=true,inside=false,till=30,pricePaid=0;
 const buyer={id:'ilan',name:'Ilan',credits:13,x:0,z:0,hunger:76,energy:75,held:false,route:[],
  plan:{kind:'errand',key:'ilan:epicerie',place:'epicerie',directorTag:'pantry',groceryDoor:true}};
 const clerk={id:'finn',name:'Finn',credits:19,x:1,z:0,hunger:10,energy:70,held:false,route:[],
  plan:{kind:'work',key:'finn:epicerie',place:'epicerie'}};
 const hooks={known:id=>['ilan','finn'].includes(id),isClerkAtCounter:(venue,id)=>venue==='epicerie'&&id==='finn'&&open&&serving};
 const shop=createPlayerShopOrders(hooks);
 const d=createCityDirector({residents:[buyer,clerk],resolveVenue:()=>({ownerId:'finn',operatorId:'finn'}),enableExpansion:true,
  venueOpenAt:()=>open,mealFallbackPresence:id=>id==='ilan'&&inside,mealFallbackStaff:()=>serving?'finn':null,
  grocerBasket:shop.groceryBasket,settleGrocerBasket:e=>shop.takeGroceryBasket(e.credits,e.settle,{clerk:e.clerkId,minute:e.minute,maximum:e.maximum})});
 d.installVenueBudgets({get:()=>({balance:till}),receive:({amount,clerk})=>{assert.equal(clerk,'finn');pricePaid+=amount;till+=amount;return true;}});
 const initial=d.capacityStatus().food,shelf=()=>shop.catalogue('epicerie').map(p=>p.stock);
 assert.equal(foodWorkVenue(buyer.plan),'epicerie');
 const before=shelf();d.act(buyer,800);d.act(buyer,812);
 assert.deepEqual(shelf(),before);assert.equal(till,30);
 inside=true;open=false;d.act(buyer,813);assert.deepEqual(shelf(),before);
 open=true;serving=false;d.act(buyer,814);assert.equal(till,30);
 serving=true;assert.equal(d.act(buyer,815),true);
 const after=shelf();
 assert.deepEqual(before.map((n,i)=>n-after[i]),[0,1,1,0,1,0]);
 assert.equal(d.capacityStatus().food,initial);
 assert.equal(pricePaid,9);assert.equal(till,39);assert.equal(buyer.credits,4);assert.equal(clerk.credits,19);
 const person=d.snapshot().people.ilan;
 assert.equal(person.logistics.cargo.pantry,3);
 assert.equal(d.act(buyer,816),false);assert.deepEqual(shelf(),after);assert.equal(pricePaid,9);
 assert.deepEqual(createPlayerShopOrders({...hooks,saved:shop.snapshot()}).catalogue('epicerie').map(p=>p.stock),after);
 const sale=d.journal().find(e=>e.action==='pantry');assert.equal(sale.receipt.clerkId,'finn');assert.equal(sale.receipt.units,3);
 assert.match(sale.note,/rayon.*caisse du lieu/);
});

test('un panier s’adapte au budget, respecte les ruptures et ne transforme pas de l’eau en provisions',()=>{
 const opts={known:id=>id==='finn',isClerkAtCounter:(_v,id)=>id==='finn'};
 const shop=createPlayerShopOrders(opts);
 assert.equal(shop.groceryBasket(1),null);
 assert.deepEqual(shop.groceryBasket(5).items.map(p=>[p.id,p.quantity]),[['pain',2]]);
 assert.deepEqual(shop.groceryBasket(5,1).items.map(p=>[p.id,p.quantity]),[['pain',1]]);
 assert.deepEqual(shop.groceryBasket(6).items.map(p=>[p.id,p.quantity]),[['pain',3]]);
 const snap=shop.snapshot();
 for(const id of ['pain','fruits','soupe'])snap.stock['epicerie:'+id]=0;
 const empty=createPlayerShopOrders({...opts,saved:snap});
 assert.equal(empty.groceryBasket(100),null);
 let charged=false;
 assert.equal(empty.takeGroceryBasket(100,()=>{charged=true;return true;},{clerk:'finn',minute:810}),null);
 assert.equal(charged,false);assert.equal(empty.catalogue('epicerie').find(i=>i.id==='eau').stock,12);
});

test('le repas sur place passe par le vrai rayon, même quand la réserve globale est différente',()=>{
 let open=true,inside=false,serving=true,till=0;
 const buyer={id:'ilan',name:'Ilan',credits:9,x:0,z:0,hunger:76,held:false,route:[],
  plan:{kind:'meal',key:'ilan:repas',place:'epicerie',grocerMealDoor:true}};
 const clerk={id:'finn',name:'Finn',credits:19,x:1,z:0,held:false,route:[],plan:{kind:'work',key:'finn:epicerie',place:'epicerie'}};
 const shop=createPlayerShopOrders({known:id=>['ilan','finn'].includes(id),isClerkAtCounter:()=>open&&serving});
 const d=createCityDirector({residents:[buyer,clerk],resolveVenue:()=>({ownerId:'finn',operatorId:'finn'}),enableExpansion:true,
  venueOpenAt:()=>open,mealFallbackPresence:id=>id==='ilan'&&inside,mealFallbackStaff:()=>serving?'finn':null,
  grocerMeal:shop.groceryMeal,settleGrocerMeal:e=>shop.takeGroceryMeal(e.credits,e.settle,{clerk:e.clerkId,minute:e.minute})});
 d.installVenueBudgets({get:()=>({balance:till}),receive:({amount})=>{till+=amount;return true;}});
 const total=d.capacityStatus().food;
 assert.equal(foodWorkVenue(buyer.plan,{includeGrocerMeals:true}),'epicerie');
 assert.equal(d.consumeMeal(buyer,850),false);
 inside=true;open=false;assert.equal(d.consumeMeal(buyer,851),false);
 open=true;serving=false;assert.equal(d.consumeMeal(buyer,852),false);
 assert.equal(till,0);assert.equal(shop.catalogue('epicerie').find(p=>p.id==='soupe').stock,6);
 serving=true;assert.equal(d.consumeMeal(buyer,853),true);
 assert.equal(till,4);assert.equal(buyer.credits,5);assert.equal(clerk.credits,19);
 assert.equal(d.capacityStatus().food,total);
 assert.equal(shop.catalogue('epicerie').find(p=>p.id==='soupe').stock,5);
 d.consumeMeal(buyer,854);
 assert.equal(till,4);assert.equal(shop.catalogue('epicerie').find(p=>p.id==='soupe').stock,5);
});

test('un panier réellement payé repart vers le foyer et ne remplit pas le garde-manger au trottoir',()=>{
 const shopper={id:'ilan',name:'Ilan',credits:18,x:0,z:0,hunger:76,energy:76,walking:false,route:[]};
 const clerk={id:'finn',name:'Finn',credits:30,x:1,z:0,plan:{kind:'work',place:'epicerie',key:'finn-quart'},route:[]};
 let loc='epicerie';
 const shop=createPlayerShopOrders({known:id=>['finn','ilan'].includes(id),isClerkAtCounter:(v,id)=>v==='epicerie'&&id==='finn'});
 const options={residents:[shopper,clerk],resolveVenue:()=>({ownerId:'finn',operatorId:'finn'}),venueOpenAt:()=>true,
  mealFallbackStaff:()=> 'finn',mealFallbackPresence:(_id,place)=>loc===place,
  grocerBasket:shop.groceryBasket,settleGrocerBasket:e=>shop.takeGroceryBasket(e.credits,e.settle,{clerk:e.clerkId,minute:e.minute,maximum:e.maximum})};
 const initial=createCityDirector(options).snapshot();initial.people.ilan.pantry=0;
 let model=createCityDirector({...options,saved:initial});
 const base={kind:'errand',key:'j0:errand',place:'epicerie',day:0};
 shopper.plan=model.route(shopper,base,600);
 assert.equal(shopper.plan.place,'epicerie');
 model.act(shopper,600);
 assert.equal(model.route(shopper,base,607).place,'epicerie');
 assert.equal(model.act(shopper,612),true);
 const saved=model.snapshot(),position=loc;
 shopper.plan=model.route(shopper,base,613);
 assert.equal(shopper.plan.place,'home');assert.equal(shopper.plan.directorTag,'delivery');
 assert.equal(saved.people.ilan.logistics.cargo.pantry,3);
 model=createCityDirector({...options,saved});
 assert.equal(model.route(shopper,base,614).key,shopper.plan.key);
 loc=null;assert.equal(model.act(shopper,616),false);
 assert.equal(model.snapshot().people.ilan.logistics.cargo.pantry,3);
 assert.equal(position,'epicerie');
 loc='home';model.act(shopper,618);
 assert.equal(model.snapshot().people.ilan.logistics.cargo.pantry,0);
 assert.equal(model.snapshot().people.ilan.pantry,3);
 assert.equal(model.journal().filter(e=>e.action==='pantry').length,1);
 assert.equal(model.journal().filter(e=>e.action==='delivery').length,1);
 assert.equal(shopper.credits,9);
 assert.equal(model.route(shopper,{kind:'work',place:'archives',key:'j0:work'},629).place,'archives');
});

test('une seule place au frigo limite l’achat et les paroles reprennent le reçu exact',()=>{
 const buyer={id:'ilan',name:'Ilan',credits:20,x:0,z:0,hunger:78,energy:70,route:[],
  plan:{kind:'errand',key:'course-courte',place:'epicerie',directorTag:'pantry',groceryDoor:true}};
 const clerk={id:'finn',name:'Finn',credits:30,x:1,z:0,route:[],plan:{kind:'work',key:'quart',place:'epicerie'}};
 const shop=createPlayerShopOrders({isClerkAtCounter:(v,id)=>v==='epicerie'&&id==='finn'});
 const config={residents:[buyer,clerk],resolveVenue:()=>({ownerId:'finn',operatorId:'finn'}),
  venueOpenAt:()=>true,mealFallbackPresence:()=>true,mealFallbackStaff:()=> 'finn',
  grocerBasket:shop.groceryBasket,settleGrocerBasket:e=>shop.takeGroceryBasket(e.credits,e.settle,{clerk:e.clerkId,minute:e.minute,maximum:e.maximum})};
 const seed=createCityDirector(config).snapshot();seed.people.ilan.pantry=7;
 const director=createCityDirector({...config,saved:seed});
 const planBefore={...buyer.plan};
 assert.equal(director.act(buyer,801),false);
 assert.equal(director.act(buyer,812),true);
 assert.equal(director.report('ilan').fridgeFood,7);
 assert.equal(director.report('ilan').cargo.pantry,1);
 assert.equal(director.journal().find(e=>e.action==='pantry')?.receipt.units,1);
 assert.equal(buyer.credits,18);
 const talk=director.marketScene(buyer,clerk,{place:'epicerie',minute:813,groundedOnly:true});
 assert.match(talk?.lines[0].text||'',/2 crédits pour une portion/);
 assert.equal(director.act(buyer,814),false);
 buyer.plan={...planBefore,key:'another-basket'};
 assert.equal(director.act(buyer,815),false);
 assert.equal(director.act(buyer,826),false,'no food on credit or beyond actual storage');
 assert.equal(buyer.credits,18);
});
