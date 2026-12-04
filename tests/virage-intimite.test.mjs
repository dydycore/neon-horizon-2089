import assert from 'node:assert/strict';
import test from 'node:test';
import {createInteriorRoom} from '../interiors.mjs';
import {createIndoorSanitaryDoor,drawIndoorSanitaryCabin} from '../public/street-spaces.js';
import {getSurvivalServices,createSurvivalState,applySurvivalAction} from '../public/survival.js';

const room=createInteriorRoom({id:'bar-probe',venueIds:['bar'],floorCount:3},{type:'venue',venueId:'bar'});
const layout=room.privacyCabin;
const advance=d=>{for(let n=0;n<12;n++)d.step(.08);};
const resolve=(d,p)=>d.publishPresence([p]);
const approach=layout.outside,seat=layout.use,hinge={x:layout.x,z:layout.front-.34},atDoor={x:layout.x,z:layout.front};

test('physically opening, crossing, closing, using and leaving the cabin preserves player clearance',()=>{
 const d=createIndoorSanitaryDoor(layout);
 const openAt=(x,z)=>![...room.colliders,...(d.collider?[d.collider]:[])].some(c=>Math.abs(x-c.x)<c.w/2+.22&&Math.abs(z-c.z)<c.d/2+.22);
 resolve(d,approach);assert.equal(d.opaque,false);assert.equal(openAt(atDoor.x,atDoor.z),false);
 assert.ok(d.toggle(approach));advance(d);
 for(let z=approach.z;z>seat.z-.001;z-=.025)assert.ok(openAt(layout.x,z),String(z));
 resolve(d,atDoor);advance(d);assert.equal(d.opaque,true);assert.equal(d.phase,1,'never closes over the player');
 resolve(d,seat);advance(d);assert.equal(d.phase,0);
 assert.equal(d.privateUse(seat),true);assert.equal(openAt(seat.x,seat.z),true);
 assert.equal(d.privateUse(approach),false);assert.equal(d.toggle(approach),false);
 resolve(d,hinge);assert.equal(d.toggle(hinge),true,'always able to unlock from within');
 advance(d);assert.equal(d.phase,1);
 resolve(d,atDoor);advance(d);assert.equal(d.phase,1);
 resolve(d,approach);advance(d);assert.equal(d.opaque,false);
});

test('unknown or occupied is opaque and emits no transparent triangles; occupancy hides both door and walls',()=>{
 const d=createIndoorSanitaryDoor(layout);
 const colors=()=>{const tris=[],boxes=[];drawIndoorSanitaryCabin({tri:(...t)=>tris.push(t),box:(...b)=>boxes.push(b)},layout,d);return {tris,boxes};};
 const unknown=colors();assert.ok(!unknown.tris.some(t=>t[5]===43));
 resolve(d,approach);const free=colors();assert.ok(free.tris.some(t=>t[5]===43));assert.equal(free.tris.some(t=>t[5]===42),false);
 d.publishPresence([approach,seat]);const occupied=colors();
 assert.equal(occupied.tris.some(t=>t[5]===43),false);
 assert.ok(occupied.tris.some(t=>t[5]===42));
 assert.ok(occupied.boxes.some(b=>b[7]===1.8));
 assert.equal(d.toggle(approach),false);
 d.publishPresence([approach,{x:NaN,z:0}]);assert.equal(d.opaque,true);
 assert.equal(d.privateUse(seat),false);
});

test('the Virage cannot grant the toilet action from the hall or through an open door',()=>{
 const ctx={authorized:true,type:'venue',venueId:'bar'},state=createSurvivalState();
 const d=createIndoorSanitaryDoor(layout);
 resolve(d,approach);
 for(const xy of [approach,seat]){
  const context={...ctx,privateWc:d.privateUse(xy)};
  assert.equal(getSurvivalServices(context).toilet,false);
  assert.equal(applySurvivalAction(state,{type:'toilet'},context).ok,false);
 }
 resolve(d,seat);
 assert.equal(applySurvivalAction(state,{type:'toilet'},{...ctx,privateWc:d.privateUse(seat)}).state.needs.toilet,100);
});

test('the indoor service requires the observed user to be alone inside',()=>{
 const d=createIndoorSanitaryDoor(layout);
 const ctx={authorized:true,type:'venue',venueId:'bar'},state=createSurvivalState();
 for(const people of [null,[hinge],[hinge,seat],[]]){
  d.publishPresence(people);
  assert.equal(d.privateUse(seat),false);
  assert.equal(applySurvivalAction(state,{type:'toilet'},{...ctx,privateWc:d.privateUse(seat)}).ok,false);
  assert.equal(d.opaque,people===null||people.length>0);
 }
 d.publishPresence([approach,seat]);
 assert.equal(d.privateUse(seat),true);
});
