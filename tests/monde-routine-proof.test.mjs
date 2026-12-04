import test from 'node:test';
import assert from 'node:assert/strict';
import {routineEvidence as read,formatRoutineEvidence as label} from '../public/monde-routine-proof.js';

const resident=(patch={})=>({plan:{key:'1:shift',kind:'work',place:'fabrique'},x:5,z:7,destination:{x:5,z:7},walking:false,route:[],...patch});
test('the schedule itself and an empty route at the wrong position are not arrival proof',()=>{
 assert.deepEqual(read(resident({x:8})),{state:'planned',place:'fabrique'});
 assert.equal(read(resident({x:NaN})).state,'planned');
 assert.equal(read(resident({destination:null})).state,'planned');
 assert.equal(read(resident({plan:null})).state,'unknown');
});
test('arrival is canonical proximity, never proof of room, workstation or activity',()=>{
 const n=Object.freeze(resident());
 assert.deepEqual(read(n),{state:'anchor_reached',place:'fabrique'});
 assert.match(label(read(n),()=> 'Fabrique de verre'),/Point d’arrivée atteint · Destination : Fabrique de verre.*activité elle-même n’est pas confirmée/);
 assert.equal(read(resident({plan:{key:'2:bed',kind:'rest',place:'ancienne-place'}})).place,'home');
});
test('a route or threshold motion takes precedence over anchor proximity',()=>{
 assert.equal(read(resident({route:[{x:9,z:7}]})).state,'traveling');
 assert.equal(read(resident({motionPhase:'arriving'})).state,'traveling');
 assert.equal(read(resident({walking:true,trafficWait:2})).state,'traffic');
 assert.equal(read(resident({trafficWait:2})).state,'anchor_reached');
});
test('social pauses and entrance queues do not masquerade as successful activities',()=>{
 assert.equal(read(resident({held:true,walking:true,trafficWait:3})).state,'engaged');
 assert.equal(read(resident({streetTransitionPhase:'queued-exit',walking:true,trafficWait:3})).state,'queued');
 assert.equal(read(resident({motionQueued:true})).state,'waiting');
});
test('generation only depicts present signals and cannot advance or catch up a clock',()=>{
 const n=resident({x:4}); const initial=JSON.stringify(read(n));
 for(let minute=0;minute<2880;minute+=20) assert.equal(JSON.stringify(read(n,{minute})),initial);
});
