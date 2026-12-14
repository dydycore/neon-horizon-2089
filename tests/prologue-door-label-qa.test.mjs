import test from 'node:test';
import assert from 'node:assert/strict';
import {createArrivalOpening,arrivalFocus,arrivalNextStep,arrivalCanStand} from '../public/arrival-opening.js';
test('the door target distinguishes locked, missing bag, and passable without changing the opening state',()=>{
 const flow=createArrivalOpening(),player={x:0,z:-3.8,yaw:0};
 const focus=()=>arrivalFocus(player,flow.view(),x=>({x:x===0?0:2,y:0,w:1}));
 assert.equal(focus()?.text,'Examiner la porte');
 flow.act('inspect');flow.act('power');
 assert.equal(flow.view().ready,false);
 assert.equal(arrivalCanStand(0,-5.25,flow.view()),false);
 assert.match(arrivalNextStep(flow.view()),/mallette/i);
 assert.match(focus()?.text,/mallette/i);
 assert.equal(flow.act('exit'),false);
 flow.act('bag');
 assert.equal(focus()?.text,'Passer la porte');
 assert.equal(arrivalCanStand(0,-5.25,flow.view()),true);
});
