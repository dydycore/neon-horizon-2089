import assert from 'node:assert/strict';
import test from 'node:test';
import {createInteriorRoom} from '../interiors.mjs';
import {createIndoorSanitaryDoor,drawIndoorSanitaryCabin} from '../public/street-spaces.js';
import {roomPaths} from '../public/room-layout.js';
import {applySurvivalAction,createSurvivalState} from '../public/survival.js';

const r=createInteriorRoom({id:'refuge-test',venueIds:['place'],floorCount:3},{type:'venue',venueId:'place'});
const c=r.privacyCabin, reach=roomPaths(r);
const ctrl=()=>createIndoorSanitaryDoor(c);
test('west-facing cubicle fits its original alcove; free meal, water, washing, rest and exit are still reachable',()=>{
 assert.ok(c.outside.x<c.closed.x&&c.closed.x<c.use.x);
 assert.ok(c.closed.d>c.closed.w*6);
 for(const id of ['refuge-meal','refuge-water','refuge-wash','refuge-rest','refuge-toilet','exit'])assert.ok(reach(r.hotspots.find(h=>h.id===id)),id);
 const ctx={authorized:true,type:'venue',venueId:'place',privateWc:false}, state=createSurvivalState();
 state.needs.food=15;state.credits=0;
 assert.equal(applySurvivalAction(state,{type:'toilet'},ctx).ok,false);
 assert.equal(applySurvivalAction(state,{type:'aid'},ctx).ok,true);
});

test('after loading inside, no one sees the occupant and the west door still opens from inside',()=>{
 const d=ctrl(),calls=[];
 drawIndoorSanitaryCabin({box(){},tri:(...x)=>calls.push(x)},c,d);
 assert.ok(calls.some(t=>t[5]===42)&&calls.every(t=>t[5]!==43));
 d.publishPresence([c.use]);assert.equal(d.opaque,true);assert.ok(d.privateUse(c.use));
 assert.equal(d.toggle(c.outside),false);assert.ok(d.toggle(c.inside));
 for(let i=0;i<11;i++)d.step(.08);
 assert.equal(d.collider,null);assert.equal(d.privateUse(c.use),false);
 d.publishPresence([c.outside]);assert.equal(d.opaque,false);
});
