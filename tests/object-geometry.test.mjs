import test from 'node:test';
import assert from 'node:assert/strict';
import {createInteriorRoom} from '../interiors.mjs';

const building={id:'building-0',h:32,floorCount:8,label:'Test',venueIds:['atelier','jardin','bibliotheque'],apartmentIds:[]};
const objects=[
 {venueId:'atelier',id:'repair_lamp',x:-3.2,z:-2.1},
 {venueId:'jardin',id:'harvest_planter',x:-3.2,z:4},
 {venueId:'bibliotheque',id:'read_archive',x:3.2,z:-2.2},
];
const make=(object,options={},b=building)=>createInteriorRoom(b,{type:'venue',venueId:object.venueId},[],options);
const primitives=room=>{const calls=[];room.draw(Object.fromEntries(['box','cylinder','sphere'].map(kind=>[kind,(...a)=>calls.push([kind,...a])])));return calls;};
const overlaps=(p,c,r=.32)=>Math.abs(p.x-c.x)<c.w/2+r&&Math.abs(p.z-c.z)<c.d/2+r;
const blocked=(room,p,r=.32)=>room.colliders.some(c=>overlaps(p,c,r));
const close=(a,b)=>Math.abs(a-b)<1e-8;
const segment=(from,to)=>Array.from({length:201},(_,i)=>({x:from.x+(to.x-from.x)*i/200,z:from.z+(to.z-from.z)*i/200}));
const completed=id=>({objectStates:{[id]:true}});

test('three canonical objects are reachable from spawn, beside visible equipment, without a hidden obstacle',()=>{
 for(const object of objects){
  const room=make(object),interactive=room.hotspots.filter(h=>h.kind==='object');
  assert.equal(interactive.length,1);
  const h=interactive[0];
  assert.equal(h.id,`object-${object.id}`);assert.equal(h.objectId,object.id);
  assert.equal(h.x,object.x);assert.equal(h.z,object.z);assert.ok(h.label&&h.description);
  assert.ok(Object.values(h.interactionAnchor).every(Number.isFinite));
  assert.ok(Math.hypot(h.x-h.interactionAnchor.x,h.z-h.interactionAnchor.z)<2.8,'physical object stays within reach');
  for(const p of [...segment(room.spawn,{x:0,z:h.z}),...segment({x:0,z:h.z},h)])assert.equal(blocked(room,p),false,`${object.id}: continuous player-radius path from the entrance`);
  assert.ok(room.colliders.some(c=>overlaps(h.interactionAnchor,c,0)),'object rests on solid existing furniture');
  for(const p of segment(h,h.interactionAnchor))for(const c of room.colliders)if(!overlaps(h.interactionAnchor,c,0))assert.equal(overlaps(p,c,0),false,'no other furnishing hides the object behind its support');
  for(const hotspot of room.hotspots)assert.equal(blocked(room,hotspot),false,`${object.id}: existing hotspot ${hotspot.id} stays open`);
 }
});

test('completion preserves the redesigned colliders, activity stations, exit and venue hotspots',()=>{
 for(const object of objects)for(const options of [{},completed(object.id)]){
  const room=make(object,options),legacy={colliders:room.colliders,activityStations:room.activityStations,hotspots:room.hotspots.filter(h=>h.kind!=='object')};
  const fresh=make(object);assert.deepEqual(legacy,{colliders:fresh.colliders,activityStations:fresh.activityStations,hotspots:fresh.hotspots.filter(h=>h.kind!=='object')});
  assert.deepEqual(room.spawn,{x:0,z:room.depth/2-3,yaw:0});assert.deepEqual(room.exit,{x:0,z:room.depth/2-2});
  assert.equal(room.id,`building-0:venue:${object.venueId}`);
 }
});

test('object completion changes only its visual result and survives a fresh room reconstruction',()=>{
 for(const object of objects){
  const b=structuredClone(building),request={type:'venue',venueId:object.venueId},residents=[],options=completed(object.id),before=structuredClone({b,request,residents,options});
  const room=createInteriorRoom(b,request,residents,options),beforeDraw=primitives(room),uncompleted=primitives(make(object));
  assert.notDeepEqual(beforeDraw,uncompleted,`${object.id}: visible completion result`);
  assert.deepEqual(primitives(createInteriorRoom(b,request,residents,JSON.parse(JSON.stringify(options)))),beforeDraw,'rebuilding from saved booleans preserves the result');
  assert.deepEqual({b,request,residents,options},before,'room construction and drawing never mutate caller inputs');
  options.objectStates[object.id]=false;
  assert.deepEqual(primitives(room),beforeDraw,'already built geometry does not retain a mutable state dependency');
  for(const invalid of [undefined,null,false,1,'true',{completed:true}])assert.deepEqual(primitives(make(object,{objectStates:{[object.id]:invalid}})),uncompleted,'only strict boolean completion is accepted');
  assert.deepEqual(primitives(make(object,null)),uncompleted);
  const otherStates=Object.fromEntries(objects.filter(o=>o.id!==object.id).map(o=>[o.id,true]));
  assert.deepEqual(primitives(make(object,{objectStates:otherStates})),uncompleted,'unrelated object completion never alters this room');
 }
 const alias={venueId:'serre_semences'};
 assert.deepEqual(primitives(make(alias,completed('harvest_planter'))),primitives(make(alias)),'another garden is not the same harvestable bed');
 assert.equal(make(alias).hotspots.some(h=>h.kind==='object'),false);
});

test('lamp bulb, ripe fruit and prism fragments provide distinct modeled state feedback',()=>{
 const lamp=objects[0],bulb=calls=>calls.find(([kind,x,y,z,r])=>kind==='sphere'&&close(x,-5)&&close(y,1.8)&&close(z,-2.1)&&r===.085);
 assert.equal(bulb(primitives(make(lamp)))[6],0);assert.equal(bulb(primitives(make(lamp,completed(lamp.id))))[6],1.35);
 const garden=objects[1],fruit=calls=>calls.filter(([kind,x,y,z,r])=>kind==='sphere'&&x<0&&z>2.8&&z<5.2&&close(y,2.09)&&r===.14);
 assert.equal(fruit(primitives(make(garden))).length,6);assert.equal(fruit(primitives(make(garden,completed(garden.id)))).length,0);
 const reader=objects[2],fragments=calls=>calls.filter(([kind,x,y,z,w,h,d])=>kind==='box'&&x>4.6&&x<4.71&&z>-2.3&&z<-2.1&&w===.045&&h===.035&&d>.4);
 const fresh=fragments(primitives(make(reader))),read=fragments(primitives(make(reader,completed(reader.id))));
 assert.equal(fresh.length,4,'four separate ribbons occupy the open frame');assert.equal(read.length,4);
 assert.ok(fresh.every(call=>call[8]===.46));assert.ok(read.every(call=>call[8]===1.1),'completed fragment is visibly brighter');
 assert.ok(fresh.every((call,i)=>JSON.stringify(call[7])!==JSON.stringify(read[i][7])),'completion also shifts the fragment color');
 assert.deepEqual(fresh.map(call=>call.slice(0,7)),read.map(call=>call.slice(0,7)),'the physical rails and fragments do not move when read');
});

test('detailed objects keep finite bounded meshes below the existing mobile room budget',()=>{
 let largest=0;
 for(let seed=0;seed<12;seed++)for(const object of objects)for(const done of [false,true]){
  const room=make(object,{objectStates:{[object.id]:done}},{...building,id:`building-${seed}`}),calls=primitives(room);
  assert.ok(calls.length<650,`${object.id}: original primitive ceiling`);
  const triangles=calls.reduce((sum,[kind,...a])=>sum+(kind==='box'?12:kind==='cylinder'?a[7]*3:120),0);
  largest=Math.max(largest,triangles);assert.ok(triangles<=15000,`${object.id}: original triangle ceiling`);
  for(const [kind,...a] of calls){
   const ci=kind==='box'?6:kind==='cylinder'?5:4;
   assert.ok(a.slice(0,ci).every(Number.isFinite));assert.ok(a.slice(3,ci).every(v=>v>0));
   assert.equal(a[ci].length,3);assert.ok(a[ci].every(c=>Number.isFinite(c)&&c>=0&&c<=1));assert.ok(Number.isFinite(a[ci+1]));
   if(kind==='cylinder')assert.ok(Number.isInteger(a[7])&&a[7]>=3&&a[7]<=20);
   const extents=kind==='box'?a.slice(3,6).map(v=>v/2):kind==='cylinder'?[a[3],a[4]/2,a[3]]:[a[3],a[3],a[3]];
   for(const [axis,min,max] of [[0,-room.width/2-.31,room.width/2+.31],[1,-.27,room.identity.ceilingHeight+.19],[2,-room.depth/2-.31,room.depth/2+.31]])assert.ok(a[axis]-extents[axis]>=min&&a[axis]+extents[axis]<=max,`${object.id}/${kind}: mesh stays inside room bounds on axis ${axis}`);
  }
 }
 assert.ok(largest*3*10*Float32Array.BYTES_PER_ELEMENT*12<21*1024*1024,'twelve generated room buffers stay under 21 MiB');
});
