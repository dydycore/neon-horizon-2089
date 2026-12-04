import test from 'node:test';
import assert from 'node:assert/strict';
import {characters} from '../characters.mjs';
import {createLifeSimulation,PLACES} from '../simulation.mjs';
import {buildInteriorCatalog,createInteriorRoom,layoutInteriorResidents,residentInterior} from '../interiors.mjs';
import {residentMesh,residentActivityPose,clearVisualCache} from '../public/visuals.js';

function fixture(){
 const buildings=[];
 for(const side of [-1,1])for(let z=22;z>-110;z-=18){
  if(z===-32)continue;
  for(const [x,w,d,h]of [[18,15,13,32],[38,18,14,60],[60,20,17,80]])buildings.push({x:side*x,z,w,d,h});
 }
 buildings.push({x:0,z:-115,w:16,d:13,h:64});
 const sim=createLifeSimulation(characters,null,1000),catalog=buildInteriorCatalog(buildings,sim.residents,PLACES);
 const room=id=>createInteriorRoom(catalog.buildings.find(b=>b.venueIds.includes(id)),{type:'venue',venueId:id},sim.residents);
 return {sim,catalog,room};
}
const collision=(p,c,r=.31)=>Math.abs(p.x-c.x)<c.w/2+r&&Math.abs(p.z-c.z)<c.d/2+r;
const poses=['idle','walk','eat','work','read','repair','serve','sit-eat','sit-drink','sit-read','sit-work','sit-social'];

test('furniture scenes keep all 43 buildings, 50 homes, simulation and personalities unchanged',()=>{
 const {sim,catalog,room}=fixture(),before=sim.snapshot(1000),profiles=structuredClone(sim.residents.map(n=>n.profile));
 const homes=structuredClone(catalog.homeBuilding),addresses=structuredClone(catalog.buildings.map(b=>b.roomFloors));
 assert.equal(catalog.buildings.length,43);assert.equal(Object.keys(homes).length,50);
 for(const id of ['cafe','cantine','bibliotheque','atelier'])layoutInteriorResidents(sim.residents,room(id));
 assert.deepEqual(sim.snapshot(1000),before);assert.deepEqual(sim.residents.map(n=>n.profile),profiles);
 assert.deepEqual(catalog.homeBuilding,homes);assert.deepEqual(catalog.buildings.map(b=>b.roomFloors),addresses);
});

test('seats and workstations are distinct, furniture-bound, deterministic and capacity-one',()=>{
 const {sim,room}=fixture();
 for(const [id,kind,expected]of [['cafe','meal',10],['cantine','meal',12],['bibliotheque','leisure',8],['atelier','work',6]]){
  const r=room(id),population=sim.residents.map(n=>({...n,walking:false,held:false,plan:{kind,place:id}})),before=structuredClone(population);
  const scene=layoutInteriorResidents(population,r),active=scene.filter(n=>n.activityStationId);
  assert.equal(scene.length,50,`${id}: overflow has safe standing space`);
  assert.equal(active.length,expected,`${id}: finite station capacity`);
  assert.equal(new Set(active.map(n=>n.activityStationId)).size,active.length);
  assert.deepEqual(population,before);
  assert.deepEqual(layoutInteriorResidents(population,r),scene);
  assert.deepEqual(layoutInteriorResidents([...population].reverse(),r).reverse(),scene,'input order does not decide who sits where');
  for(let i=0;i<scene.length;i++){
   const n=scene[i],station=r.activityStations.find(s=>s.id===n.activityStationId);
   assert.equal(n.walking,false);assert.equal(n.interior,true);assert.ok(n.labelHeight>1.5&&n.labelHeight<2.6);
   for(const [j,c]of r.colliders.entries())if(j!==station?.supportCollider)assert.equal(collision(n,c),false,`${id}/${n.id}: not inside another object`);
   for(const other of scene.slice(i+1))assert.ok(Math.hypot(n.x-other.x,n.z-other.z)>.78,`${id}: separated bodies`);
   if(station?.seatHeight){assert.ok(collision(n,r.colliders[station.supportCollider],0),'each sitter has an actual cushion');assert.ok(n.activityPose.startsWith('sit-'));}
  }
 }
});

test('meal seats face their own table and keep torsos outside the tabletop',()=>{
 const {room}=fixture();
 for(const id of ['cafe','cantine']){
  const r=room(id);
  for(const s of r.activityStations.filter(s=>s.seatHeight)){
   const table=id==='cantine'?r.fixtures.filter(f=>f.kind==='communal-table').sort((a,b)=>Math.abs(a.x-s.x)-Math.abs(b.x-s.x))[0]:null;
   if(id==='cantine')assert.ok(table,'seat has an authored communal table');
   const target=id==='cantine'?{x:table.x,z:s.z}:s.tableAnchor;
   const dx=target.x-s.x,dz=target.z-s.z,len=Math.hypot(dx,dz);
   assert.ok((dx*Math.sin(s.heading)+dz*Math.cos(s.heading))/len>.999,'face and hands point toward the table');
   if(id==='cafe'){
    const actualTable=r.fixtures.find(f=>f.kind==='cafe-table'&&f.x===target.x&&f.z===target.z);
    assert.ok(actualTable,'each authored seat has its own visible table');
    assert.ok(len-.31>actualTable.depth/2,'a seated torso remains outside the actual table radius');
   }else assert.ok(len>=1.3);
   if(id==='cantine')assert.ok(Math.abs(s.x-target.x)-.31>table.width/2,'narrowed communal table no longer crosses a seated torso');
  }
 }
});

test('crowd overflow never duplicates a seat, overlaps a body, or removes collision barriers',()=>{
 const {sim,room}=fixture(),r=room('cantine'),before=structuredClone(r.colliders);
 const crowd=Array.from({length:100},(_,i)=>({...sim.residents[i%50],id:`crowd-${i}`,profile:{...sim.residents[i%50].profile,index:i},plan:{kind:'meal',place:'cantine'}}));
 const scene=layoutInteriorResidents(crowd,r);
 assert.ok(scene.length>=50&&scene.length<100,'excess visual capacity is capped, never stacked');
 assert.equal(scene.filter(n=>n.activityPose==='sit-eat').length,12);
 for(let i=0;i<scene.length;i++)for(const other of scene.slice(i+1))assert.ok(Math.hypot(scene[i].x-other.x,scene[i].z-other.z)>.78);
 assert.deepEqual(r.colliders,before,'NPC use does not make player collisions disappear');
});

test('all new poses stay finite and bounded for fifty identities, every detail level and arbitrary time',()=>{
 const {sim}=fixture();
 for(const n of sim.residents)for(const activityPose of poses){
  const actor={...n,walking:false,held:false,activityPose,seatHeight:.565,workHeight:1.63};
  for(const time of [-1,0,1.2,NaN,Infinity,1e308]){
   const pose=residentActivityPose(actor,time);
   assert.ok(Number.isFinite(pose.bob));assert.ok(Number.isFinite(pose.labelHeight));
   for(const limb of [...pose.arms,...pose.legs])for(const point of Object.values(limb).filter(Array.isArray))assert.ok(point.every(v=>Number.isFinite(v)&&Math.abs(v)<2.5));
  }
  for(const detail of [0,1,2]){
   const mesh=residentMesh(actor,1.2,detail);
   assert.ok(mesh.body instanceof Float32Array);assert.equal(mesh.body.length%30,0);assert.equal(mesh.limbs.length%30,0);
   assert.ok(mesh.body.length+mesh.limbs.length<33000,`${n.id}/${activityPose}/${detail}: bounded geometry`);
   for(const a of [mesh.body,mesh.limbs])for(let i=0;i<a.length;i+=10){
    assert.ok(a.slice(i,i+10).every(Number.isFinite));assert.ok(a.slice(i,i+3).every(v=>Math.abs(v)<2.5));
    assert.ok(Math.abs(Math.hypot(a[i+3],a[i+4],a[i+5])-1)<1e-5,'unit normal in either renderer');
   }
  }
 }
});

test('seated hips follow physical cushions despite resident height and low LOD keeps activities legible',()=>{
 const {sim}=fixture();
 for(const n of sim.residents)for(const seatHeight of [.49,.565,.785]){
  const actor={...n,walking:false,activityPose:'sit-read',seatHeight},pose=residentActivityPose(actor,0);
  assert.ok(Math.abs(pose.legs[0].hip[1]*n.height-seatHeight-.11*n.height)<1e-9);
  assert.ok(pose.legs[0].knee[2]>.4,'bent thigh points forward');assert.ok(pose.legs[0].foot[1]<.12,'foot remains on floor');
  assert.equal(pose.prop,'book');
 }
 const n={...sim.residents[0],walking:false,held:false};
 const low=kind=>residentMesh({...n,activityPose:kind},1,0).limbs;
 assert.notDeepEqual(low('sit-read'),low('sit-social'),'book still visible in economy/software mode');
 assert.notDeepEqual(low('repair'),low('work'),'screwdriver remains distinct from generic work');
 assert.notDeepEqual(low('sit-eat'),low('sit-social'),'meal tray stays visible at low detail');
});

test('conversation gestures animate talk and listening without standing a seated person or changing identity',()=>{
 const {sim}=fixture(),n={...sim.residents[0],walking:false,held:false,activityPose:'sit-read',seatHeight:.565};
 clearVisualCache();const base=residentMesh(n,0,2);
 for(const gesture of ['talk','listen']){
  const actor={...n,conversationGesture:gesture},pose=residentActivityPose(actor,1);
  assert.equal(pose.seated,true);assert.equal(pose.prop,null);
  const first=residentMesh(actor,0,2),later=residentMesh(actor,1,2);
  assert.equal(first.body,base.body);assert.equal(later.body,base.body,'gesture does not churn cached appearance');
  assert.notDeepEqual(first.limbs,later.limbs);
  assert.deepEqual(residentMesh(actor,1,2),later,'a frozen supplied time freezes all motion');
 }
 assert.notDeepEqual(residentMesh({...n,conversationGesture:'talk'},1,1).limbs,residentMesh({...n,conversationGesture:'listen'},1,1).limbs);
});

test('outdoor gatherings stay outdoors without overriding homes, work or held-room safety',()=>{
 const {sim,catalog}=fixture(),n={...sim.residents[0],walking:false,held:false,route:[],plan:{kind:'social',place:'atelier',outdoor:true}};
 assert.equal(residentInterior(n,catalog),null);
 assert.ok(residentInterior({...n,plan:{...n.plan,kind:'work'}},catalog));
 assert.ok(residentInterior({...n,plan:{...n.plan,kind:'rest',place:'home'}},catalog));
 const heldInterior={buildingId:catalog.venueBuilding.atelier,type:'venue',venueId:'atelier'};
 assert.deepEqual(residentInterior({...n,held:true,heldInterior},catalog),heldInterior);
 assert.equal(residentInterior({...n,held:true,heldInterior:{...heldInterior,buildingId:'missing'}},catalog),null);
});
