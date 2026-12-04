import test from 'node:test';
import assert from 'node:assert/strict';
import {createGardenTrolley,validateGardenTrolley} from '../public/garden-trolley.js';
import {createCityFoodChain} from '../public/city-food-chain.js';

test('one physical trolley pairs two different receipts and comes back empty at its own depot',()=>{
 const cereal='cereales-serre:100:0',banana='banane:34:0',minute=3500;
 const roster=new Set(['nami','miko','tao']),known=id=>roster.has(id);
 let moved=false,atCounter=false,onShelf=1,extraReceipts=0;
 let trolley=createGardenTrolley(null,known);
 const food=createCityFoodChain({known,harvests:()=>onShelf?[{id:banana,actor:'nami',recipe:'banane',created:3000}]:[],
  withdraw:n=>{if(onShelf!==n)return false;onShelf-=n;return true;},findClerk:()=> 'tao',
  operations:{moved:()=>moved,at:(_,task)=>task==='deliver'&&atCounter,hasStaple:()=>true},
  onEvent:e=>{if(e.kind==='receive'){extraReceipts++;trolley.receipt(e.id,e.minute);}}});
 const take=()=>food.loadTrolleyFruit({carrier:'nami',minute,atDepot:true,sameCrate:true});
 assert.equal(food.loadTrolleyFruit({carrier:'nami',minute,atDepot:true,sameCrate:false}),null);
 const loan={actor:'nami',lot:cereal,minute,atDepot:true,pathClear:true,takeFruit:take};
 assert.equal(trolley.loan({...loan,pathClear:false}),false);
 assert.equal(trolley.loan({...loan,atDepot:false}),false);assert.equal(onShelf,1);
 assert.equal(trolley.loan(loan),true);assert.equal(onShelf,0);
 assert.equal(trolley.loan({...loan,actor:'miko'}),false);
 assert.equal(food.status().length,1);
 assert.equal(trolley.returnCart('nami',minute+1,true),false);
 assert.equal(trolley.receipt(cereal,minute),false);
 assert.equal(trolley.receipt(cereal,minute+1),true);
 assert.equal(trolley.receipt(cereal,minute+2),false);
 const inTransit=trolley.snapshot();assert.ok(validateGardenTrolley(inTransit,known));
 trolley=createGardenTrolley(inTransit,known);
 atCounter=true;food.advance({minute:minute+1});food.advance({minute:minute+2});assert.equal(extraReceipts,0);
 moved=true;food.advance({minute:minute+3});assert.equal(extraReceipts,1);assert.ok(trolley.returnDue('nami'));
 assert.equal(trolley.returnCart('miko',minute+4,true),false);
 assert.equal(trolley.returnCart('nami',minute+4,false),false);
 assert.ok(trolley.returnCart('nami',minute+4,true));
 assert.equal(trolley.owns('nami'),false);
 assert.equal(trolley.returnCart('nami',minute+5,true),false);
 assert.equal(trolley.loan({...loan,minute:minute+6}),false);
 assert.equal(food.status()[0].id,banana);
});
