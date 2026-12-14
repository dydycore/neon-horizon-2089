import test from 'node:test';
import assert from 'node:assert/strict';
import {foodWorkVenue} from '../simulation.mjs';
import {createCityDirector} from '../public/city-director.js';
import {createCityFoodChain} from '../public/city-food-chain.js';

test('les clients du bol marchent jusqu’à la vraie porte et le trottoir ne débite personne',()=>{
 const meal={kind:'meal',place:'cantine',key:'romy:bol'};
 assert.equal(foodWorkVenue(meal),null);
 assert.equal(foodWorkVenue(meal,{includeCantineMeals:true}),'cantine');
 assert.equal(foodWorkVenue({...meal,outdoor:true}),null);
 assert.equal(foodWorkVenue({...meal,place:'boulangerie'}),null);
 const romy={id:'romy',name:'Romy',x:0,z:0,credits:23,energy:70,hunger:80,route:[],plan:meal};
 const alba={...romy,id:'alba',name:'Alba',credits:40,plan:{kind:'work',place:'cantine',key:'alba:soir'}};
 const known=id=>id==='romy'||id==='alba',lot={id:'banane:10:1',grower:'alba',dispatchedAt:100,receivedAt:125,
  receivedBy:'alba',preparedAt:140,preparedBy:'alba',servedAt:null,buyerId:null,clerkId:null,carrier:null,moved:false,left:0};
 const chain=createCityFoodChain({saved:{version:3,lots:[lot]},known,findClerk:()=> 'alba',operations:{}});
 let inside=false,checks=0;
 const d=createCityDirector({residents:[romy,alba],preparedCantine:m=>chain.menu(m).ready,
  resolveVenue:()=>({ownerId:'alba',operatorId:'alba'}),venueOpenAt:()=>true,requireCantineArrival:true,
  mealFallbackPresence:(id,place)=>{checks++;return inside&&id==='romy'&&place==='cantine';},
  settlePreparedCantine:e=>chain.paidMeal(e)});
 assert.equal(d.consumeMeal(romy,151),false);assert.equal(romy.credits,23);assert.equal(chain.menu(151).ready,1);
 inside=true;assert.equal(d.consumeMeal(romy,152),true);assert.equal(romy.credits,17);
 assert.equal(chain.menu(152).ready,0);assert.equal(checks,2);
 assert.equal(chain.status()[0].buyerId,'romy');
 // Canonical path can be empty while the presentation is at a threshold,
 // or while a previously witnessed diner was diverted without a new meal key.
 inside=false;
 assert.equal(d.consumeMeal(romy,153),false,'a paid bol is not an active meal outside the physical Cantine');
 assert.equal(romy.credits,17);
 inside=true;
 assert.equal(d.consumeMeal(romy,154),true,'resume the same served meal without charging again');
 assert.equal(romy.credits,17);
 assert.equal(chain.menu(154).ready,0);
 assert.equal(d.journal().filter(r=>r.npc==='romy'&&r.action==='meal').length,1);
});
