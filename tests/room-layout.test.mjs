import test from 'node:test';
import assert from 'node:assert/strict';
import {characters} from '../characters.mjs';
import {createInteriorRoom,buildInteriorCatalog} from '../interiors.mjs';
import {PLACES} from '../simulation.mjs';
import {SERVICE_PLACES} from '../services.mjs';
import {placeRoomFixtures,layoutAccessIssue,roomPaths} from '../public/room-layout.js';

test('two different grounded props get distinct spots, a reachable side, and keep each authored action reachable',()=>{
 const room={width:12,depth:14,spawn:{x:0,z:4},exit:{x:0,z:5},colliders:[{x:-4,z:1,w:1,d:1}],hotspots:[{id:'water',x:2.7,z:1},{id:'exit',x:0,z:5}]};
 const specs=[{id:'terminal',w:.8,d:.6,h:1.3,prefer:{x:0,z:5}},{id:'water-display',w:.8,d:.6,h:1.2,prefer:{x:0,z:5}}];
 const placed=placeRoomFixtures(room,specs),accessible=roomPaths(room,placed);
 assert.equal(placed.length,2);assert.notDeepEqual([placed[0].x,placed[0].z],[placed[1].x,placed[1].z]);assert.ok(accessible(room.exit));
 assert.ok(accessible(room.hotspots[0]));
 assert.equal(layoutAccessIssue(room,placed),null);
 assert.match(layoutAccessIssue(room,[{x:2.7,z:1,w:1,d:1}]),/bloque/);
 const full={...room,colliders:[...room.colliders,{x:-3.8,z:0,w:4.4,d:14},{x:3.8,z:0,w:4.4,d:14}]};
 assert.deepEqual(placeRoomFixtures(full,specs),[],'never fall back to an unchecked floor point');
});
test('private toilets across all layouts and three sizes stay away from apartment entrances',()=>{
 const world=[];for(const side of [-1,1])for(let z=22;z>-110;z-=18)if(z!==-32)
  for(const [x,w,d,h]of [[18,15,13,32],[38,18,14,60],[60,20,17,80]])world.push({x:side*x,z,w,d,h});
 const catalog=buildInteriorCatalog(world,characters,{...PLACES,...SERVICE_PLACES});
 let tested=0;
 for(const n of characters){
  const building=catalog.buildings.find(b=>b.id===catalog.homeBuilding[n.id]);
  for(const [label,layoutScale]of [['Compact',.88],['Standard',.97],['Spacieux',1.01]]){
   const room=createInteriorRoom(building,{type:'apartment',residentId:n.id},characters,{apartmentFormat:{label,layoutScale}});
   const bath=room.hotspots.find(h=>h.kind==='toilet');
   assert.ok(bath.z<1);assert.ok(roomPaths(room)(bath),n.name+' '+label+' sanitary approach');
   assert.ok(roomPaths(room)(room.exit));tested++;
  }
 }
 assert.equal(tested,150);
});
