import test from 'node:test';
import assert from 'node:assert/strict';
import {createResidentMoves,validateResidentMoves} from '../public/resident-moves.js';
const local=(index=0)=>({id:'noor',profile:{index},energy:66,hunger:45,toilet:24,credits:53,route:[]});
test('storage pressure becomes a real move only after a trip to the agency and payment',()=>{
 const n=local(),steps=[],money=[],position={loc:{type:'apartment'}};
 const config={residents:[n],household:()=>({storage:{used:4,capacity:4},apartment:{size:'compact'}}),findVacancy:(id,floor)=>floor||5,
  settle:(actor,row,cost,minute,floor)=>{money.push({actor:actor.id,cost,minute,floor});actor.credits-=cost;return true;},onEvent:e=>steps.push(e)};
 const world=createResidentMoves(config),tick=(minute,active=true)=>world.tick({minute,active,locate:()=>position.loc});
 tick(591);tick(592);assert.equal(world.get(n.id)?.stage,'looking');assert.equal(money.length,0);
 assert.equal(world.plan(n,{kind:'work'},593),null);
 n.plan=world.plan(n,{kind:'leisure'},593);assert.equal(n.plan.stage,'move-lease');
 assert.equal(n.plan.place,'place');
 tick(593);assert.equal(money.length,0);position.loc={type:'venue',venueId:'place'};
 tick(594,false);tick(610);assert.equal(money.length,0);tick(611);
 assert.equal(money.length,1);assert.equal(n.credits,32);assert.equal(world.get(n.id).floor,5);
 assert.equal(world.format(n.id).storage,7);assert.equal(steps[1].type,'moved');
 tick(612);assert.equal(money.length,1);
 const saved=world.snapshot();assert.ok(validateResidentMoves(saved,id=>id==='noor'));
 assert.equal(createResidentMoves({...config,saved}).restored()[0].stage,'moved');
});
test('an empty home and a person without enough money do not start speculative moves',()=>{
 const n=local();n.credits=37;
 const world=createResidentMoves({residents:[n],household:()=>({storage:{used:0,capacity:4},apartment:{size:'compact'}}),findVacancy:()=>6,settle:()=>{assert.fail('No loan or forced move');}});
 const tick=minute=>world.tick({minute,active:true,locate:()=>({type:'apartment'})});
 tick(591);tick(592);assert.equal(world.get('noor'),null);
});
