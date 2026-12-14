import test from 'node:test';
import assert from 'node:assert/strict';
import {createStreetTransitions} from '../public/street-transitions.js';
const area={id:'east-resonance',bounds:{minX:12.5,maxX:28.5,minZ:-40.5,maxZ:-23.5}};
const p={kind:'leisure',key:'quiet',place:'jardin',pocketPark:'east-resonance',outdoor:true,parkPause:true};
const actor=(plan=p)=>({id:'iris',x:20,z:-32,plan,route:[],destination:{x:20,z:-32}});
const create=()=>createStreetTransitions({catalog:{buildings:[]},publicRestAreas:[area],crowdRelief:true});
const states=(engine,residents,n=100,opts={})=>Array.from({length:n},()=>engine.update({residents,dt:.25,...opts}));
const delta=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
test('a person physically idle in a verified park alternates real local walks and observation without pacing endlessly while the plan stays unchanged',()=>{
 const engine=create(),n=Object.freeze(actor());
 const output=states(engine,[n]).flat(),moving=output.filter(s=>s.publicStroll);
 assert.equal(output.slice(0,70).some(r=>r.publicStroll),false);
 assert.ok(moving.length>3&&moving.every(r=>r.walking));
 assert.ok(output.every(r=>delta(r,n)<=1.71));
 assert.ok(delta(output.at(-1),n)>1.6);assert.equal(output.at(-1).publicStroll,undefined);
 const later=states(engine,[n],180).flat();
 assert.ok(later.some(r=>r.publicStroll&&r.walking),'a long quiet stay must not freeze at the first lookout');
 assert.ok(later.some(r=>r.publicLookout&&!r.walking),'observes only after reaching a real lookout');
 assert.ok(later.every(r=>delta(r,n)<=1.71&&r.plan.key===n.plan.key));
 let departures=0;
 for(let i=0;i<later.length;i++)if(later[i].publicStroll&&!later[i-1]?.publicStroll)departures++;
 assert.ok(departures>=1&&departures<=2,'alternates pauses and strolls instead of constant pacing');
 const leaving={...n,plan:{key:'work',kind:'work',place:'atelier'}};
 assert.equal(states(engine,[leaving],30).flat().at(-1).x,n.x);
});
test('pause or conversation never accumulates immobility eligibility; priorities are protected',()=>{
 for(const plan of [{...p,kind:'work'},{...p,outdoor:false},{...p,leisureActivity:'practice-skate'},{...p,meetingId:'official'}]){
  assert.ok(states(create(),[actor(plan)]).flat().every(r=>!r.publicStroll));
 }
 const n=actor(),engine=create();
 assert.ok(states(engine,[n],100,{paused:true}).flat().every(s=>!s.publicStroll));
 assert.ok(states(engine,[n],100,{publicRestHoldIds:[n.id]}).flat().every(s=>!s.publicStroll));
 assert.ok(states(engine,[n],65).flat().every(s=>!s.publicStroll));
 assert.ok(states(engine,[n],14).flat().some(s=>s.publicStroll));
 const held=states(engine,[n],7,{publicRestHoldIds:[n.id]}).flat();
 assert.ok(held.every(s=>delta(s,held[0])===0&&!s.publicStroll));
});
test('the displayed endpoint may not overlap the player or another scheduled activity',()=>{
 const n=actor(),candidate=states(create(),[n]).flat().at(-1);
 const engine=create(),other={...actor({...p,leisureActivity:'play-ball'}),id:'other',x:candidate.x,z:candidate.z,destination:{x:candidate.x,z:candidate.z}};
 const scenes=states(engine,[n,other],100,{playerPosition:candidate});
 assert.ok(scenes.every(s=>delta(s[0],candidate)>=.645-1e-5));
});

test('an actual free bench takes priority, a moving canonical route is untouched and remains authoritative',()=>{
 const seat={id:'park-bench',spaceId:area.id,x:20,z:-34,yaw:Math.PI,seatHeight:.48,approach:{x:20,z:-33}};
 const bench=createStreetTransitions({catalog:{buildings:[]},publicRestAreas:[area],parkSeats:[seat],crowdRelief:true});
 const sitter=actor(),result=states(bench,[sitter]).flat();
 assert.ok(result.some(r=>r.activityPose==='sit-social'));
 assert.ok(result.every(r=>!r.publicStroll));
 const point=Object.freeze({x:21,z:-32}),route=Object.freeze([point]);
 const walker=Object.freeze({...actor(),walking:true,route});
 assert.ok(states(create(),[walker]).flat().every(r=>!r.publicStroll));
 assert.equal(walker.route,route);assert.equal(walker.route[0],point);
});

test('the outdoor parvis can use the same replan without treating the indoor Place as a public square',()=>{
 const n={id:'hugo',x:5.1,z:-43,destination:{x:5.1,z:-43},route:[],plan:{kind:'leisure',key:'free',place:'place'}};
 const outside={id:'place',bounds:{minX:3.5,maxX:7.05,minZ:-46.8,maxZ:-39.7}};
 const engine=()=>createStreetTransitions({catalog:{buildings:[]},publicRestAreas:[outside]});
 assert.ok(states(engine(),[n]).flat().some(a=>a.publicStroll));
 assert.ok(states(engine(),[{...n,plan:{...n.plan,serviceInterior:true}}]).flat().every(a=>!a.publicStroll));
});
