import test from 'node:test';
import assert from 'node:assert/strict';
import {createResidentSkills,validateResidentSkills} from '../public/resident-skills.js';
import {createCityFoodChain,suggestCantineTechnique} from '../public/city-food-chain.js';

const people=['alba','tao','romy','nami'].map(id=>({id}));
const known=id=>people.some(n=>n.id===id);
const receipt=(id,minute=800,actor='alba')=>({actor,id:'repas:'+id,mode:'work',variant:'portion-preparee',skill:'cuisine',minute});

test('Alba only gains kitchen practice from distinct completed lots, across reload',()=>{
 const skills=createResidentSkills({residents:people});
 const first=receipt('banane:600:0'), second=receipt('banane:601:1',801), third=receipt('fruit-toit:700:1',802);
 assert.equal(skills.practice(first),true);
 assert.equal(skills.practice({...first,minute:900}),false);
 assert.equal(skills.practice({...first,actor:'tao'}),false);
 assert.equal(skills.practice(receipt('fruit-invente')),false);
 assert.equal(skills.practice(second),true);
 assert.equal(skills.level('alba','cuisine'),1);
 assert.equal(skills.practice(third),true);
 assert.equal(skills.level('alba','cuisine'),2);
 const snap=skills.snapshot();assert.ok(validateResidentSkills(snap,known));
 const restored=createResidentSkills({residents:people,saved:snap});
 assert.equal(restored.level('alba','cuisine'),2);
 assert.equal(restored.practice(third),false);
 assert.equal(restored.practice({...third,actor:'tao'}),false);
});

function kitchen({classicAt,minute=601,reserve=true,skill=2}) {
 let base=3,water=3,proposals=0;
 const template={id:'banane:60:0',grower:'nami',carrier:'nami',moved:true,left:0,dispatchedAt:60,
  receivedAt:62,receivedBy:'tao',preparedAt:70,preparedBy:'alba',servedAt:classicAt,buyerId:'romy',clerkId:'tao'};
 const engine=createCityFoodChain({saved:classicAt?{version:3,lots:[template]}:undefined,known,findClerk:()=> 'tao',
  operations:{pickCook:()=> 'alba',at:(id,task)=>id==='alba'&&task==='cook',
   hasStaple:()=>base>0,takeStaple:()=>base>0&&!!base--,hasWater:()=>water>0,
   withWater:done=>{if(!water||!done())return false;water--;return true;},
   recipeReserve:()=>reserve&&base>=2&&water>=2,
   proposeRecipe:({source})=>{proposals++;return suggestCantineTechnique({source,skill});}}});
 const lot=engine.receiveRoofFruit({minute,clerkId:'tao',atCounter:true,take:()=>true});
 for(let m=minute+1;m<=minute+25;m++)engine.advance({minute:m});
 return {engine,lot,proposals,base,water};
}

test('a recent real classic sale unlocks one recipe even with no concurrent bowl',()=>{
 const {engine,lot,proposals,base,water}=kitchen({classicAt:590});
 assert.equal(engine.menu(626).id,lot.id);
 assert.equal(engine.menu(626).recipe?.by,'alba');assert.equal(proposals,1);
 assert.equal(base,2);assert.equal(water,2);
 assert.ok(engine.purchase({id:lot.id,minute:626,clerkId:'tao',settle:()=>true}));
 assert.equal(engine.purchase({id:lot.id,minute:626,clerkId:'tao',settle:()=>true}),null);
 const next=engine.receiveRoofFruit({minute:627,clerkId:'tao',atCounter:true,take:()=>true});
 for(let m=628;m<648;m++)engine.advance({minute:m});
 assert.equal(engine.menu(648).id,next.id);
 assert.equal(engine.menu(648).recipe,undefined);
});

test('no verified classic, an old ticket, low reserve or an untrained cook keeps the standard bowl',()=>{
 for(const x of [{},{classicAt:590,minute:2100},{classicAt:590,reserve:false},{classicAt:590,skill:1}]){
  const a=kitchen(x);
  assert.equal(a.engine.menu((x.minute??601)+25).id,a.lot.id);
  assert.equal(a.engine.menu((x.minute??601)+25).recipe,undefined);
  assert.equal(a.base,2);assert.equal(a.water,2);
 }
});
