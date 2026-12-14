import test from 'node:test';
import assert from 'node:assert/strict';
import {createStreetTransitions} from '../public/street-transitions.js';

const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const resident = (id = 'one', x = 0, z = 0) => ({id, x, z, heading: 0, walking: false, route: [], plan: {kind: 'work', place: 'cafe'}});
const location = buildingId => ({buildingId, type: 'venue', venueId: 'cafe'});
const catalog = {buildings: [{id: 'cafe', x: 10, z: 0, w: 6, d: 10, door: {x: 6.35, z: 0, yaw: Math.PI / 2}}]};
const room = location('cafe');
const collides = (p, b, r = .31) => Math.abs(p.x - b.x) < b.w / 2 + r - 1e-6 && Math.abs(p.z - b.z) < b.d / 2 + r - 1e-6;
function safe(scene, buildings) {
  assert.equal(new Set(scene.map(n => n.id)).size, scene.length);
  for (const n of scene) {
    assert.ok(Number.isFinite(n.x) && Number.isFinite(n.z) && Number.isFinite(n.heading));
    assert.ok(n.x >= -64.69 && n.x <= 64.69 && n.z >= -104.69 && n.z <= 31.69);
    assert.ok(!buildings.some(b => collides(n, b)), `${n.id} intersects a building at ${n.x},${n.z}`);
  }
}
function ownership(engine, scene, residents, locations) {
  for (const n of residents) {
    const street = scene.filter(p => p.id === n.id).length;
    const interior = (locations[n.id] && !engine.isInTransit(n.id)) || ['queued-exit', 'deferred'].includes(engine.phase(n.id)) ? 1 : 0;
    assert.equal(street + interior, 1, `${n.id} exists in exactly one scene`);
  }
}

test('a late arrival still outside ready range yields fairly when the first reservation was made far away',()=>{
 const far=resident('a-far',-36,-2),near=resident('z-near',-2,3),people=[far,near];
 const engine=createStreetTransitions({catalog,crowdRelief:true});
 engine.update({residents:people});
 engine.update({residents:people, locations:{[far.id]:room},dt:.05});
 assert.equal(engine.stats.reservations[0].ownerId,far.id);
 const locations=Object.fromEntries(people.map(n=>[n.id,room]));
 const previous=new Map(), arrived=[];
 for(let i=0;i<1200&&arrived.length<2;i++){
  const scene=engine.update({residents:people,locations,dt:.05});
  if(i===0)assert.equal(engine.stats.reservations[0].ownerId,near.id);
  safe(scene,catalog.buildings);
  ownership(engine,scene,people,locations);
  for(const n of scene){
   if(previous.has(n.id))assert.ok(distance(n,previous.get(n.id))<=.0775001);
   previous.set(n.id,n);
  }
  for(const n of people)if(engine.phase(n.id)==='inside'&&!arrived.includes(n.id))arrived.push(n.id);
 }
 assert.deepEqual(arrived,[near.id,far.id]);
});
