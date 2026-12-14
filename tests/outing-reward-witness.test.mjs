import test from 'node:test';
import assert from 'node:assert/strict';
import {characters} from '../characters.mjs';
import {createLifeSimulation} from '../simulation.mjs';
import {createCityOutings} from '../public/city-outings.js';

test('a booked outing does not grow friendship while the actual encounter is interrupted or unconfirmed',()=>{
 const ids=['alba','vega'];
 const life=createLifeSimulation(characters.filter(n=>ids.includes(n.id)),null,0,
  {startMinute:1020,openAvenue:true,minutesPerSecond:1/60,offlineCatchUp:false});
 const people=ids.map(life.get),free={day:0,key:'free',kind:'leisure',place:'place'};
 for(const n of people)Object.assign(n,{plan:{...free},energy:80,hunger:20,toilet:20,social:30,friendship:0,socialProgress:0,route:[],walking:false,sleeping:false});
 let witness=false,rewards=0;
 const outings=createCityOutings({residents:people,planAt:()=>free,places:{place:{}},relation:()=>({friendship:70}),
  canMeet:()=>witness,onAction:r=>{if(r.status==='met'){rewards++;for(const n of people)n.social+=8;}}});
 const offer=outings.scene(...people,{place:'place',minute:1020}).outing;
 assert.ok(outings.complete(offer,{minute:1021}));
 life.installResidentDirections((n,_base,minute)=>outings.plan(n,free,minute));
 life.alignClock(offer.start);
 for(const [i,n] of people.entries())Object.assign(n,{x:5.55,z:-43.35+i*.8,route:[],walking:false});
 const locate=()=>({type:'venue',venueId:'place'});
 // Close dots on the city map do not prove the occupants have reached
 // one another. Twenty-one normal-clock minutes was sufficient to grant
 // the old shortcut friendship, even with an interrupted/missing witness.
 for(let i=0;i<21*60;i++){life.advance(1);outings.advance({minute:life.minute,locate});}
 assert.equal(outings.report('alba')[0].status,'planned');
 assert.equal(rewards,0);
 for(const n of people){
  assert.equal(n.friendship,0);
  assert.equal(n.socialProgress,0);
  assert.equal(n.journal.some(e=>e.text.includes('apprennent à mieux se connaître')),false);
 }
 const before=people.map(n=>n.social);
 witness=true;outings.advance({minute:life.minute,locate});outings.advance({minute:life.minute,locate});
 assert.equal(outings.report('alba')[0].status,'met');
 assert.equal(rewards,1);
 assert.deepEqual(people.map(n=>n.social),before.map(x=>x+8));
});
