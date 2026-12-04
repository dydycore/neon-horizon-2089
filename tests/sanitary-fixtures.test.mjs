import test from 'node:test';
import assert from 'node:assert/strict';
import {characters} from '../characters.mjs';
import {createInteriorRoom,buildInteriorCatalog} from '../interiors.mjs';
import {PLACES} from '../simulation.mjs';
import {SERVICE_PLACES} from '../services.mjs';
import {drawStandardToilet,drawStandardBasin} from '../sanitary-fixtures.js';
import {roomPaths} from '../public/room-layout.js';

const world=[];for(const side of [-1,1])for(let z=22;z>-110;z-=18)
 for(const [x,w,d,h]of [[18,15,13,32],[38,18,14,60],[60,20,17,80]])world.push({x:side*x,z,w,d,h});
const catalog=buildInteriorCatalog(world,characters,{...PLACES,...SERVICE_PLACES});
const byId=id=>catalog.buildings.find(b=>b.id===id);
const origin=[];drawStandardToilet({tri:(...t)=>origin.push(t)},{x:0,z:0});
const axis=(t,k)=>t.map(([x,y,z])=>k===1?[-z,y,x]:k===3?[z,y,-x]:[x,y,z]);
function verify(room,fullMesh=true){
 const [f]=room.sanitaryFixtures||[],pt=room.hotspots.find(h=>h.kind==='toilet');
 assert.ok(f&&pt,room.id);
 const collider=room.colliders.find(c=>c.minW===f.w&&c.minD===f.d);
 assert.ok(collider&&collider.w>=f.w&&collider.d>=f.d,room.id);
 const reachable=roomPaths(room);
 assert.ok(reachable(pt)&&reachable(room.exit),room.id);
 if(fullMesh){
  const actual=[];
  room.draw({box(){},cylinder(){},sphere(){},tri:(...t)=>actual.push(t)});
  // This is the geometry drawn by createInteriorRoom, not merely the object metadata.
  assert.ok(actual.length>origin.length,room.id+' also draws a basin');
  const basin=actual.slice(origin.length);
  assert.ok(basin.some(t=>t[4].join(',')==='0.995,0.245,0.026'&&t[5]===59),room.id+' orange basin');
  const mold=[];drawStandardBasin({tri:(...t)=>mold.push(t)},{x:0,z:0});
  assert.equal(basin.length,mold.length,room.id+' uses the Café basin mesh');
  for(let i=0;i<origin.length;i++){
   assert.deepEqual(actual[i].slice(0,3),axis(origin[i].slice(0,3),f.quarterTurn).map(([x,y,z])=>[x+f.x,y,z+f.z]));
   assert.deepEqual(actual[i].slice(4),origin[i].slice(4));
  }
 }
}

test('Virage, library, hospital and Refuge draw the exact same colors, dimensions and surface materials',()=>{
 for(const venueId of ['bar','bibliotheque','hopital','place']){
  const room=createInteriorRoom(byId(catalog.venueBuilding[venueId]),{type:'venue',venueId},characters);
  verify(room);
 }
});

test('resizing every apartment layout moves the fixture, never rescales it or blocks access',()=>{
 for(const n of characters){
  const building=byId(catalog.homeBuilding[n.id]);
  for(const [label,layoutScale] of [['Compact',.88],['Standard',.97],['Spacieux',1.01]]){
   const room=createInteriorRoom(building,{type:'apartment',residentId:n.id},characters,{apartmentFormat:{label,layoutScale}});
   verify(room,n===characters[0]);
   assert.equal(room.sanitaryFixtures[0].w,.932);
   assert.equal(room.sanitaryFixtures[0].d,.736);
  }
 }
 for(const layoutScale of [.83,1.10]){
  const building={...byId(catalog.homeBuilding[characters[0].id]),playerHomes:{[characters[0].id]:{layoutScale}}};
  verify(createInteriorRoom(building,{type:'apartment',residentId:characters[0].id},characters));
 }
});
