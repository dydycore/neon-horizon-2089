import test from 'node:test';
import assert from 'node:assert/strict';
import {createCityDirector} from '../public/city-director.js';
import {createPlayerShopOrders} from '../public/player-shop-orders.js';
import {foodWorkVenue} from '../simulation.mjs';

const resident=(id,credits,kind)=>({id,name:id,credits,x:0,z:0,hunger:68,energy:75,held:false,route:[],
 plan:{kind,key:id+':test',place:'boulangerie'}});

test('un client ne paie le pain que dedans et à la personne en service',()=>{
 const buyer=resident('nova',18,'meal'),leon=resident('leon',33,'work');
 const shop=createPlayerShopOrders({known:id=>id==='leon'||id==='nova',isClerkAtCounter:(_v,id)=>open&&staff&&id==='leon'});
 let inside=false,open=true,staff=true;
 const d=createCityDirector({residents:[buyer,leon],resolveVenue:()=>({ownerId:'leon',operatorId:'leon'}),venueOpenAt:()=>open,
  mealFallbackPresence:(id,place)=>inside&&id==='nova'&&place==='boulangerie',
  mealFallbackStaff:()=>staff?'leon':null,bakeryBread:shop.bakeryBread,
  settleBakeryBread:e=>shop.takeBakeryBread(e.settle,{clerk:e.clerkId,minute:e.minute})});
 const before=d.capacityStatus().food,ep=shop.catalogue('epicerie').find(p=>p.id==='pain').stock;
 const stock=()=>shop.catalogue('boulangerie').find(p=>p.id==='pain').stock;
 assert.equal(foodWorkVenue(buyer.plan,{includeBakeryMeals:true}),'boulangerie');
 assert.equal(stock(),10);
 assert.equal(d.consumeMeal(buyer,801),false);assert.equal(buyer.credits,18);assert.equal(stock(),10);
 inside=true;open=false;assert.equal(d.consumeMeal(buyer,802),false);assert.equal(stock(),10);
 open=true;staff=false;assert.equal(d.consumeMeal(buyer,803),false);assert.equal(stock(),10);
 staff=true;assert.equal(d.consumeMeal(buyer,804),true);assert.equal(stock(),9);assert.equal(buyer.credits,16);
 assert.equal(d.capacityStatus().food,before);assert.equal(shop.catalogue('epicerie').find(p=>p.id==='pain').stock,ep);
 d.consumeMeal(buyer,805);assert.equal(stock(),9);assert.equal(buyer.credits,16);
 const [sale]=d.journal().filter(x=>x.action==='meal');assert.equal(sale.cost,2);assert.equal(sale.receipt.clerkId,'leon');
 assert.match(sale.note,/pain aux céréales/);
});

test('le pain est une réserve finie et part seulement si le règlement aboutit',()=>{
 const hooks={known:id=>id==='leon',isClerkAtCounter:(_v,id)=>id==='leon'};
 const s=createPlayerShopOrders(hooks);
 const take=(clerk,fn)=>s.takeBakeryBread(fn,{clerk,minute:800});
 assert.equal(take('absent',()=>true),null);
 assert.equal(take('leon',()=>false),null);assert.equal(s.bakeryBread().stock,10);
 for(let i=0;i<10;i++)assert.ok(take('leon',()=>true));
 assert.equal(s.bakeryBread().stock,0);
 assert.equal(take('leon',()=>{throw new Error('a false checkout');}),null);
 const r=createPlayerShopOrders({...hooks,saved:s.snapshot()});
 assert.equal(r.bakeryBread().stock,0);
});

test('le journal distingue la caisse du commerce de la personne qui sert',async()=>{
 const {createEconomyView}=await import('../public/economy-observer.js');
 const residents=[resident('nova',18,'meal'),resident('leon',33,'work')];
 const row={npc:'nova',minute:840,action:'meal',cost:2,note:'Paie et mange un pain aux céréales. Paiement à la caisse du lieu.',
  receipt:{place:'boulangerie',clerkId:'leon',ownerId:'leon',asked:2,offer:2,units:1}};
 const e=createEconomyView({residents,director:{journal:()=>[row]},minute:841}).ledger[0];
 assert.deepEqual(e.to,{id:'boulangerie',name:'Caisse du lieu',kind:'venue'});
 assert.equal(e.clerk.id,'leon');
});
