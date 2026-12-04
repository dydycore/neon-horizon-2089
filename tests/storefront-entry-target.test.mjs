import test from 'node:test';
import assert from 'node:assert/strict';
import {buildInteriorCatalog, ensureSafeEntrances, selectStreetEntrance, streetDoorFor} from '../interiors.mjs';
import {createCityDirectory} from '../public/city-directory.js';

const catalog=ensureSafeEntrances(buildInteriorCatalog([
 {x:-17,z:0,w:8,d:8,h:38},{x:17,z:0,w:8,d:8,h:38},{x:0,z:-114,w:12,d:12,h:45}
],[],{cafe:{x:-9,z:0,name:'Café'},boulangerie:{x:-9,z:1,name:'Boulangerie'},bar:{x:9,z:0,name:'Bar'},atelier:{x:9,z:-1,name:'Atelier'},archives:{x:9,z:1,name:'Archives'}},{streetFrontages:true}));
const entries=catalog.buildings.flatMap(b=>[{b,door:b.door},...b.storefronts.map(shop=>({b,door:shop.door,shop}))]);
function aim(from,door){
 return {...from,yaw:Math.atan2(door.x-from.x,-(door.z-from.z))};
}
function front(door,distance){
 return {x:door.x-Math.sin(door.yaw)*distance,z:door.z+Math.cos(door.yaw)*distance,yaw:door.yaw};
}

test('every drawn shop has its own independent physical F target from its street arrival, both sides of the avenue',()=>{
 const directory=createCityDirectory({catalog,residents:[],accessIssue:(_,selection)=>selection.venueId==='bar'?'Ce lieu est fermé.':null});
 for(const e of entries.filter(e=>e.shop)){
  const id=e.shop.venueId;
  const row=directory.entries.find(r=>r.id==='venue:'+id);
  assert.equal(row.buildingId,e.b.id);
  assert.equal(row.selection.venueId,id);
  assert.equal(streetDoorFor(e.b,id),e.door);
  assert.equal(selectStreetEntrance(entries,front(e.door,3.15))?.shop?.venueId,id);
  assert.equal(selectStreetEntrance(entries,front(e.door,1.2))?.shop?.venueId,id);
  assert.equal(row.issue,id==='bar'?'Ce lieu est fermé.':null);
 }
});

test('looking toward a shop beats a nearer lobby, and turning toward the lobby selects only it',()=>{
 const cafe=entries.find(e=>e.shop?.venueId==='cafe');
 const lobby=entries.find(e=>e.b===cafe.b&&!e.shop);
 const a=front(lobby.door,2.1);
 const from={x:a.x,z:lobby.door.z*.65+cafe.door.z*.35};
 assert.ok(Math.hypot(from.x-lobby.door.x,from.z-lobby.door.z)<Math.hypot(from.x-cafe.door.x,from.z-cafe.door.z));
 assert.equal(selectStreetEntrance(entries,aim(from,cafe.door))?.door,cafe.door);
 assert.equal(selectStreetEntrance(entries,aim(from,lobby.door))?.door,lobby.door);
 assert.equal(selectStreetEntrance(entries,{...front(cafe.door,2),yaw:cafe.door.yaw+Math.PI}),undefined);
 assert.equal(selectStreetEntrance(entries,front(cafe.door,-.8)),undefined);
 assert.equal(selectStreetEntrance(entries,front(cafe.door,3.45)),undefined);
 assert.equal(selectStreetEntrance(entries,aim(from,cafe.door),{frontages:false})?.door,lobby.door);
});
