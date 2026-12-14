import test from 'node:test';
import assert from 'node:assert/strict';
import {cantineWalkInPlan} from '../public/city-food-chain.js';

test('un voisin sur place peut choisir le bol sans detourner une obligation',()=>{
 const args={resident:{hunger:56,credits:17,energy:65,toilet:34,plan:{kind:'social'}},
  base:{kind:'social',key:'jour:pause',day:0},minute:1150,
  menu:{id:'banane-region:745:1:5',ready:1},inCantine:true,staffed:true,freeNext:true};
 const p=cantineWalkInPlan(args);
 assert.equal(p?.place,'cantine');assert.equal(p?.kind,'meal');
 assert.match(p.key,/jour:pause\|cantine-walkin:/);
 assert.equal(cantineWalkInPlan({...args,staffed:false}),null);
 assert.equal(cantineWalkInPlan({...args,inCantine:false}),null);
 assert.equal(cantineWalkInPlan({...args,freeNext:false}),null);
 assert.equal(cantineWalkInPlan({...args,menu:{...args.menu,ready:0}}),null);
 for(const field of [{hunger:30},{credits:6},{held:true},{plan:{kind:'work'}},{plan:{kind:'social',waterDuty:true}}]){
  assert.equal(cantineWalkInPlan({...args,resident:{...args.resident,...field}}),null);
 }
 assert.equal(cantineWalkInPlan({...args,base:{...args.base,meetingId:'ami'}}),null);
 assert.ok(cantineWalkInPlan({...args,finishedWater:true,resident:{...args.resident,plan:{kind:'social',waterDuty:true}}}));
});
