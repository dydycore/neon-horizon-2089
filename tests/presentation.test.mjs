import test from 'node:test';
import assert from 'node:assert/strict';
import {createSceneClock,createResidentOrientations} from '../public/presentation.js';

test('scene clock freezes before arrival, during pause and hidden tabs', () => {
 const clock=createSceneClock();
 for(const options of [{},{started:true,paused:true},{started:true,hidden:true}])assert.equal(clock.advance(.5,options),0);
 assert.equal(clock.advance(.5,{started:true}),.5);
 assert.equal(clock.advance(.5,{started:true,speed:4}),2.5);
 for(const elapsed of [NaN,Infinity,-1,0])assert.equal(clock.advance(elapsed,{started:true}),2.5);
 assert.equal(clock.advance(120,{started:true}),3.5,'no animation catchup after a suspended tab');
});
test('indoor orientation converges across disposable resident copies', () => {
 const angles=createResidentOrientations();
 angles.resolve('nova',0,1/60,'atelier');
 let heading=0;
 for(let frame=0;frame<60;frame++)heading=angles.resolve({...{id:'nova'}}.id,Math.PI/2,1/60,'atelier');
 assert.ok(Math.abs(heading-Math.PI/2)<.001);
 assert.equal(angles.resolve('nova',-1,1/60,'street'),-1,'station transitions do not retain the previous room heading');
});
test('orientation smoothing is frame independent and follows the shortest turn', () => {
 function run(dt){const a=createResidentOrientations();a.resolve('iris',3.1,dt);let last;for(let t=0;t<1-1e-9;t+=dt)last=a.resolve('iris',-3.1,dt);return last;}
 assert.ok(Math.abs(run(1/30)-run(1/60))<1e-9);
 const a=createResidentOrientations();a.resolve('a',0,0);assert.equal(a.resolve('a',1,0),0);assert.equal(a.resolve('a',NaN,.1),0);
});

import {presentWalkingResident} from '../public/presentation.js';
test('pedestrians stop their walking pose while yielding without losing their route',()=>{
 const resident={id:'nova',walking:true,trafficWait:.2,route:[{x:4,z:5}]},before=structuredClone(resident),view=presentWalkingResident(resident);
 assert.equal(view.walking,false);assert.equal(view.route,resident.route);assert.deepEqual(resident,before);
 for(const trafficWait of [0,-1,undefined,NaN,Infinity]){const active={...resident,trafficWait};assert.equal(presentWalkingResident(active),active);}
 const room={...resident,motionPhase:'moving'};assert.equal(presentWalkingResident(room),room);assert.equal(room.walking,true);
});
