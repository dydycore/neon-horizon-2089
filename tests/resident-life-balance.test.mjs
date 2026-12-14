import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createResidentLifeBalance} from '../scripts/resident-life-balance.mjs';

const id='romy', plan={key:'rest-1',kind:'rest'}, person={id,plan,credits:25,hunger:63,energy:40};
test('the balance audit separates scheduled rest, own-home presence and unexplained energy gains',()=>{
 const a=createResidentLifeBalance({start:1440,end:2880});
 const elsewhere=new Map([[id,{actor:{...person,motionPhase:'active'},room:{type:'apartment',residentId:'tao'}}]]);
 const home=new Map([[id,{actor:{...person,motionPhase:'active'},room:{type:'apartment',residentId:id}}]]);
 a.sample(1500,[person],elsewhere);
 a.sample(1501,[{...person,energy:41}],elsewhere);
 a.sample(1502,[{...person,energy:42}],home);
 a.breakAtReload();
 a.sample(1560,[{...person,energy:43}],home);
 const row=a.report().days[0];
 assert.equal(row.fullDay,true);
 assert.equal(row.plannedRestMinutes,2);
 assert.equal(row.atOwnHomeRestMinutes,1);
 assert.equal(row.restGainsWithoutHomeWitnessSamples,1);
 assert.equal(row.restGainsInOtherRoomSamples,1);
});
test('journal receipts are deduplicated, and a meal plan alone counts as no meal',()=>{
 const a=createResidentLifeBalance({start:600,end:2880});
 a.sample(600,[{...person,plan:{key:'meal-0',kind:'meal'}}],new Map());
 assert.equal(a.report().days[0].homeMeals,0);
 const meal={npc:id,minute:650,action:'home_meal',cost:0,note:'Pantry'};
 const wages={npc:id,minute:732,action:'wage',cost:3,note:'Work'};
 a.ingest([meal,wages]);a.ingest([meal,wages,{...meal,minute:2999}]);
 const row=a.report().days[0];
 assert.equal(row.fullDay,false);
 assert.equal(row.homeMeals,1);assert.equal(row.paidMeals,0);
 assert.equal(row.wages,1);assert.equal(row.creditsEarned,3);
});
test('real observed leisure is counted; idle poses and work pauses are not assigned to passions',()=>{
 const a=createResidentLifeBalance({start:1440,end:2880});
 const plan={key:'g',kind:'leisure'},n={...person,plan,route:[]};
 const row=(patch={})=>new Map([[id,{actor:{...n,...patch}}]]);
 a.sample(1510,[n],row());a.sample(1511,[n],row());
 a.sample(1512,[n],row({publicLookout:true}));
 a.sample(1513,[n],row({publicLookout:true,walking:true}));
 const work={...n,plan:{key:'w',kind:'work'}};
 a.sample(1514,[work],new Map([[id,{actor:{...work,publicLookout:true}}]]));
 assert.equal(a.report().days[0].leisureMinutes,1);
});

test('a daily balance distinguishes wages, paid food, free food and missing drink evidence',()=>{
 const ledger=[{npc:id,minute:1510,action:'wage',cost:6},
  {npc:id,minute:1520,action:'meal',cost:4},
  {npc:id,minute:1530,action:'pantry',cost:2},
  {npc:id,minute:1540,action:'refuge',cost:0},
  {npc:id,minute:1550,action:'home_meal',cost:0}];
 const get=drinksOnDay=>{
  const a=createResidentLifeBalance({start:1440,end:2880,drinksOnDay});
  a.ingest([...ledger,...ledger]);return a.report().days[0];
 };
 const r=get();
 assert.equal(r.creditsEarned,6);assert.equal(r.paidMealCredits,4);assert.equal(r.pantryCredits,2);
 assert.equal(r.wageMinusObservedFood,0);assert.equal(r.paidMeals,1);assert.equal(r.refugeMeals,1);assert.equal(r.homeMeals,1);
 assert.equal(r.drinksConfirmed,null);
 assert.equal(get(()=>0).drinksConfirmed,0);
 assert.equal(get((resident,day)=>resident===id&&day===1?2:null).drinksConfirmed,2);
});
