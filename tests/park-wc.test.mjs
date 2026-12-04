import test from 'node:test';
import assert from 'node:assert/strict';
import * as park from '../public/street-spaces.js';
import {applySurvivalAction,createSurvivalState} from '../public/survival.js';
test('the park cabin does not obstruct the axis and is private only with its opaque door shut',()=>{
 const p=park.PARK_WC;assert.equal(p.park,'east-resonance');
 const street=park.createStreetSpaces({parkToilet:true});
 for(let x=12.5;x<=28.25;x+=.25)assert.ok(street.isPositionSafe(x,-32,.22),String(x));
 const w=park.createParkToiletDoor();
 assert.equal(w.inPrivateRoom(p.toilet),false);
 assert.equal(w.inPrivateRoom(p.outside),false);
 w.publishPresence([p.outside]);assert.ok(w.toggle(p.outside));w.advance(1);
 assert.equal(w.phase,1);assert.equal(w.inPrivateRoom(p.toilet),false);
 assert.equal(w.toggle({x:p.x,z:p.front}),false);
 w.publishPresence([p.inside]);assert.ok(w.toggle(p.inside));w.advance(1);
 w.publishPresence([p.toilet]);
 const state=createSurvivalState();state.needs.toilet=17;
 assert.equal(applySurvivalAction(state,{type:'toilet'},w.context(p.toilet)).state.needs.toilet,100);
 assert.equal(applySurvivalAction(state,{type:'toilet'},w.context(p.outside)).ok,false);
});

test('a player-width route walks through the open threshold and can reopen from the protected side',()=>{
 const p=park.PARK_WC,w=park.createParkToiletDoor(),street=park.createStreetSpaces({parkToilet:true});
 const clear=(x,z)=>park.auroraPublicGround(x,z,.22)&&!street.colliders.some(c=>w.colliderLive(c)&&Math.abs(x-c.x)<c.w/2+.22&&Math.abs(z-c.z)<c.d/2+.22);
 assert.equal(clear(p.x,p.front),false);
 w.publishPresence([p.outside]);w.toggle(p.outside);w.advance(1);
 const fixture=p.toilet;
 for(let z=p.outside.z;z>=fixture.z;z-=.05)assert.ok(clear(p.x,z),String(z));
 for(let x=p.x;x<=fixture.x;x+=.05)assert.ok(clear(x,fixture.z),String(x));
 assert.ok(clear(fixture.x,fixture.z));
 w.publishPresence([p.inside]);assert.ok(w.toggle(p.inside));w.advance(1);
 w.publishPresence([fixture]);assert.ok(w.inPrivateRoom(fixture));w.publishPresence([p.inside]);assert.ok(w.toggle(p.inside));w.advance(1);
 assert.ok(clear(p.x,p.front));
});

test('vacancy makes the sliding leaf transparent; multiple occupants and unknown data never do',()=>{
 const p=park.PARK_WC,w=park.createParkToiletDoor();
 assert.equal(w.opaque,true);
 assert.equal(w.toggle(p.outside),false);
 w.publishPresence([p.outside]);assert.equal(w.opaque,false);
 assert.ok(w.toggle(p.outside));w.advance(.2);
 w.publishPresence([p.inside,p.toilet]);assert.equal(w.opaque,true);
 w.advance(1);assert.equal(w.phase,1);
 w.publishPresence([p.toilet]);assert.equal(w.opaque,true);
 w.publishPresence([p.outside,{x:NaN,z:p.front}]);assert.equal(w.opaque,true);
 w.publishPresence([p.outside]);assert.equal(w.opaque,false);
});
test('a moving closed target reverses if a second actor crosses the threshold',()=>{
 const p=park.PARK_WC,w=park.createParkToiletDoor();
 w.publishPresence([p.outside]);w.toggle(p.outside);w.advance(1);
 w.publishPresence([p.inside]);w.toggle(p.inside);w.advance(.12);
 w.publishPresence([p.inside,{x:p.x,z:p.front+.1}]);w.advance(1);
 assert.equal(w.phase,1);assert.equal(w.opaque,true);
});
test('opaque occupancy fills shell panels and cap, vacant shell uses transmissive panels plus iridescent edge detail',()=>{
 const sample=opaque=>{
  const faces=[],boxes=[];
  park.drawParkToiletShell({tri:(...t)=>faces.push(t),box:(...b)=>boxes.push(b)},opaque);
  return { faces, boxes };
 };
 const privateShell=sample(true), glass=sample(false);
 const wall=t=>t.slice(0,3).some(p=>p[1]<.10)&&t.slice(0,3).some(p=>p[1]>2.3);
 const cap=t=>t.slice(0,3).every(p=>p[1]===2.90);
 assert.ok(privateShell.faces.some(wall));assert.ok(privateShell.faces.some(cap));
 assert.ok(privateShell.boxes.some(b=>b[4]>2.3&&b[3]>1));
 assert.ok(glass.faces.filter(wall).every(t=>t[5]===43));assert.ok(glass.faces.some(t=>wall(t)&&t[5]===43));assert.ok(glass.faces.some(t=>cap(t)&&t[5]===43));
 assert.equal(glass.boxes.some(b=>b[4]>1&&b[3]>.1),false);
 assert.ok(new Set(glass.faces.map(b=>String(b[4]))).size>=4);
});

test('the garden refuses toilet use for a stale position or two people, while keeping the cabin opaque',()=>{
 const p=park.PARK_WC,w=park.createParkToiletDoor();
 const state=createSurvivalState();state.needs.toilet=17;
 for(const people of [null,[p.inside],[p.inside,p.toilet],[]]){
  w.publishPresence(people);
  assert.equal(w.inPrivateRoom(p.toilet),false);
  assert.equal(applySurvivalAction(state,{type:'toilet'},w.context(p.toilet)).ok,false);
  assert.equal(w.opaque,people===null||people.length>0);
 }
 w.publishPresence([p.outside,p.toilet]);
 assert.equal(applySurvivalAction(state,{type:'toilet'},w.context(p.toilet)).state.needs.toilet,100);
});
