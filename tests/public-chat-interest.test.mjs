import test from 'node:test';
import assert from 'node:assert/strict';
import {createNeighbourLife,publicChatInterest} from '../public/neighbour-life.js';
const actor=(id,personality,x=7)=>({id,name:id,personality,x,z:-25,energy:70,hunger:36,toilet:34,social:53,
 plan:{key:'free:'+id,kind:'leisure',place:'jardin',parkPause:true}});
const reserved=actor('lea','réservée'),curious=actor('jean','curieux',8);
const settings={place:'street',distance:1};
test('initiative, familiarity and tension change the odds, not the outcome',()=>{
 const mixed=publicChatInterest(reserved,curious,settings);
 const quiet=publicChatInterest(reserved,{...curious,personality:'discret'},settings);
 const familiar=publicChatInterest(reserved,curious,{...settings,relation:{friendship:83},tie:{count:4,affinity:5}});
 const tense=publicChatInterest(reserved,curious,{...settings,relation:{enmity:63}});
 assert.equal(mixed.first,curious.id);
 assert.ok(quiet.chance<mixed.chance&&mixed.chance<familiar.chance&&familiar.chance<1&&tense.chance<mixed.chance&&tense.chance>0);
 assert.deepEqual(publicChatInterest(curious,reserved,settings),mixed);
});
test('no new public initiative during service, transitions, obligations or outside conversational distance',()=>{
 for(const a of [{...curious,plan:{...curious.plan,kind:'work'}},{...curious,plan:{...curious.plan,serviceInterior:true}},
  {...curious,plan:{...curious.plan,communityDuty:true}},{...curious,walking:true},{...curious,route:[1]},
  {...curious,motionPhase:'moving'},{...curious,streetTransitionPhase:'entering'},{...curious,toilet:90},{...curious,busy:true}])
  assert.equal(publicChatInterest(a,reserved,settings),null);
 for(const ctx of [{...settings,clear:false},{...settings,distance:4},{...settings,place:'home'}])
  assert.equal(publicChatInterest(curious,reserved,ctx),null);
});
test('two idle residents can start and finish one exchange without repeating it each tick',()=>{
 const sim=createNeighbourLife({residents:[reserved,curious],groundedOnly:true,realTime:true,canStopHere:()=>true});
 for(let time=1;time<=105;time+=.5)sim.advance({time,minute:600+Math.floor(time/60),locate:()=>null});
 const rows=sim.archive().rows.filter(r=>r.outcome==='complete');
 assert.equal(rows.length,1);
 assert.equal(rows[0].lines[0][0],curious.id);
 assert.ok(rows[0].lines.length>=4);
});

test('the stricter street mode leaves passing neighbours alone unless a grounded encounter is present',()=>{
 const a={...reserved},b={...curious};
 const make=cues=>createNeighbourLife({residents:[a,b],realTime:true,groundedOnly:true,streetGrounding:true,canStopHere:()=>true,
  worldScene:cues?()=>({cue:'mist_garden',moment:'park:pair',topic:'Pause au jardin',delta:1,
   lines:[{speakerId:a.id,listenerId:b.id,text:'Tu veux t’arrêter un peu dans le jardin ?'},{speakerId:b.id,listenerId:a.id,text:'Oui, je peux prendre une pause.'}]}):undefined});
 for(const observed of [false,true]){
  const sim=make(observed);
  for(let time=1;time<=70;time+=.5)sim.advance({time,minute:630+Math.floor(time/60),locate:()=>null,visibleRoom:'street',visibleActors:[a,b]});
  assert.equal(sim.archive().rows.some(r=>r.outcome==='complete'),observed);
 }
});
