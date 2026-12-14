import test from 'node:test';
import assert from 'node:assert/strict';
import {createCityFoodChain,validateCityFoodChain} from '../public/city-food-chain.js';

const known=id=>['hugo','finn','tao','alba','romy','nami'].includes(id);
const lot={id:'banane-region:745:1:5',grower:'finn',dispatchedAt:804,left:0,carrier:'hugo',moved:true,receivedAt:null,receivedBy:null,preparedAt:null,preparedBy:null,servedAt:null,buyerId:null,clerkId:null};
const save=(...lots)=>({version:3,lots});

test('dépôt, réception, cuisson et vente restent quatre faits distincts, même après une reprise',()=>{
 let receiver=null,atPlate=false,base=1,water=1,shares=0;
 const journal=[];
 const opts={known,onEvent:e=>journal.push(e.kind),findClerk:()=> 'alba',operations:{
  coldReceiver:()=>receiver,hasStaple:()=>base>0,takeStaple:()=>base>0&&(base--,true),
  hasWater:()=>water>0,withWater:commit=>water>0&&commit()&&(water--,true),
  pickCook:()=> 'tao',at:(_,task)=>atPlate&&task==='cook'
 }};
 let s=createCityFoodChain({...opts,saved:save(lot)});
 assert.equal(s.depositCold({carrier:'hugo',minute:914,atLocker:false}),null);
 assert.equal(s.depositCold({carrier:'hugo',minute:804,atLocker:true}),null);
 assert.equal(s.depositCold({carrier:'nami',minute:914,atLocker:true}),null);
 assert.equal(s.depositCold({carrier:'hugo',minute:914,atLocker:true}),lot.id);
 assert.equal(s.depositCold({carrier:'hugo',minute:915,atLocker:true}),null);
 assert.equal(s.carrying('hugo'),false);
 assert.equal(s.duty('hugo'),null);
 assert.equal(s.transport().status,'locker');
 assert.equal(s.menu(920).ready,0);
 const checkpoint=JSON.parse(JSON.stringify(s.snapshot()));
 assert.ok(validateCityFoodChain(checkpoint,known));
 s=createCityFoodChain({...opts,saved:checkpoint});
 s.advance({minute:1000});s.advance({minute:1001});
 assert.deepEqual(journal,['deposit']);
 receiver='hugo';s.advance({minute:1002});assert.deepEqual(journal,['deposit']);
 receiver='alba';s.advance({minute:1003});s.advance({minute:1004});
 assert.deepEqual(journal,['deposit','receive']);
 assert.equal(s.status()[0].receivedAt,1003);assert.equal(s.menu(1004).ready,0);assert.equal(base,1);
 assert.equal(s.paidMeal({minute:1004,place:'cantine',clerkId:'alba',buyerId:'romy',settle:()=>true}),null);
 atPlate=true;for(let m=1005;m<=1016;m++)s.advance({minute:m});
 assert.deepEqual(journal,['deposit','receive','prepare']);
 assert.equal(s.menu(1016).ready,1);assert.equal(base,0);assert.equal(water,0);
 assert.ok(s.paidMeal({minute:1016,place:'cantine',clerkId:'alba',buyerId:'romy',settle:()=>{shares++;return true;}}));
 assert.equal(s.paidMeal({minute:1016,place:'cantine',clerkId:'alba',buyerId:'romy',settle:()=>{shares++;return true;}}),null);
 assert.equal(shares,1);assert.ok(validateCityFoodChain(s.snapshot(),known));
});

test('une seule place froide, réservée à un fruit réellement déplacé et daté',()=>{
 const second={...lot,id:'banane-region:745:1:4',carrier:'nami',dispatchedAt:805};
 const s=createCityFoodChain({known,operations:{},saved:save(lot,second)});
 assert.equal(s.depositCold({carrier:'hugo',minute:914,atLocker:true}),lot.id);
 assert.equal(s.depositCold({carrier:'nami',minute:915,atLocker:true}),null);
 assert.equal(s.carrying('nami'),true);
 for(const bad of [
  {...lot,lockerAt:804},{...lot,lockerAt:914,moved:false},{...lot,lockerAt:914,id:'banane:745:0'},
  {...lot,lockerAt:914,receivedAt:914,receivedBy:'alba'}
 ])assert.equal(validateCityFoodChain(save(bad),known),false);
 assert.equal(validateCityFoodChain(save({...lot,lockerAt:914},{...second,lockerAt:915}),known),false);
});
