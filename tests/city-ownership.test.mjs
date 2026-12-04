import test from 'node:test';
import assert from 'node:assert/strict';
import {characters} from '../characters.mjs';
import {buildInteriorCatalog,getBuildingFloors} from '../interiors.mjs';
import {RELATIONSHIP_VENUES} from '../relationships.mjs';
import {buildServiceCatalog} from '../services.mjs';
import {lifePlan,LIFE_PROFILES,PLACES} from '../simulation.mjs';
import {createCityOwnership,VENUE_OPERATORS} from '../public/city-ownership.js';

function fixture(residents=characters,expansion){
 const buildings=[];
 for(const side of [-1,1])for(let z=22;z>-110;z-=18){
  if(z===-32)continue;
  for(const [x,w,d,h]of [[18,15,13,32],[38,18,14,60],[60,20,17,80]])buildings.push({x:side*x,z,w,d,h});
 }
 buildings.push({x:0,z:-115,w:16,d:13,h:64});
 const places={...PLACES,...Object.fromEntries(RELATIONSHIP_VENUES.map(v=>[v.id,{name:v.label,...v.position}]))};
 const interiorCatalog=buildInteriorCatalog(buildings,residents,places);
 const serviceCatalog=buildServiceCatalog({profiles:LIFE_PROFILES,places:PLACES});
 return {interiorCatalog,serviceCatalog,directory:createCityOwnership({residents,interiorCatalog,serviceCatalog,expansion})};
}

test('all physical legacy venues have a named operator, and only private enterprises have an individual owner',()=>{
 const {directory,interiorCatalog,serviceCatalog}=fixture(),venues=directory.venues().filter(v=>v.buildingId),byId=new Map(characters.map(n=>[n.id,n.name]));
 assert.equal(venues.length,32);
 assert.deepEqual(Object.keys(VENUE_OPERATORS).filter(id=>!['west-mist','east-resonance'].includes(id)).sort(),Object.keys(interiorCatalog.venueBuilding).sort());
 for(const v of venues){
  assert.ok(byId.has(v.operatorId),v.id);assert.equal(v.operatorName,byId.get(v.operatorId),v.id);
  assert.equal(v.buildingId,interiorCatalog.venueBuilding[v.id],v.id);
  assert.equal(v.floor,interiorCatalog.buildings.find(b=>b.id===v.buildingId).roomFloors.venues[v.id],v.id);
  assert.equal(v.ownerId,['commerce','private'].includes(v.kind)?v.operatorId:null,v.id);
  assert.deepEqual(v.staff.map(p=>p.npcId).sort(),serviceCatalog[v.id].roster.map(p=>p.npcId).sort(),v.id);
  assert.deepEqual([...v.employees].sort(),v.staff.filter(p=>p.npcId!==v.operatorId).map(p=>p.npcId).sort(),v.id);
  if(v.automated){assert.equal(v.staff.length,0);assert.equal(v.operatorId,'axel');continue;}
  assert.ok(v.staff.some(p=>p.npcId===v.operatorId),v.id+' has a scheduled operator');
  for(const shift of v.staff)for(const block of shift.blocks){
   const work=lifePlan(shift.npcId,block.start+30);
   assert.equal(work.kind,'work');assert.equal(work.place,v.id);
  }
 }
 assert.equal(directory.venue('cafe').ownerId,'tao');assert.deepEqual(directory.venue('cafe').employees,['oscar']);
 assert.equal(directory.venue('hopital').ownerId,null);assert.equal(directory.venue('hopital').operatorId,'lila');
 assert.equal(directory.venue('impossible'),null);
});

test('each of 50 residences resolves to its actual apartment landing and gaps are never made up',()=>{
 const {directory,interiorCatalog}=fixture();
 const reordered=fixture([...characters].reverse()).directory;
 for(const n of characters){
  const h=directory.home(n.id),resident=directory.resident(n.id);
  assert.deepEqual(resident.home,h);assert.equal(h.buildingId,interiorCatalog.homeBuilding[n.id]);
  const building=interiorCatalog.buildings.find(b=>b.id===h.buildingId);
  assert.ok(getBuildingFloors(building,characters).find(f=>f.floor===h.floor).rooms.some(r=>r.type==='apartment'&&r.residentId===n.id),n.id);
  assert.deepEqual(h,reordered.home(n.id),n.id);
  assert.ok(resident.jobs.length,n.id);
 }
 assert.equal(directory.home('ghost'),null);
 assert.equal(new Set(characters.map(n=>directory.home(n.id).residentId)).size,50);
});

test('expansion shops remain in their project phase until opened and hiring immediately updates the same directory',()=>{
 let outlet={id:'levain',name:'Le Pain des Passerelles',founder:'alba',stage:2,hire:null};
 const {directory}=fixture(characters,{all:()=>[outlet],outlet:id=>id===outlet.id?outlet:null});
 assert.equal(directory.venue('levain'),null);
 assert.equal(directory.venues().length,34);
 outlet={...outlet,stage:3};
 assert.equal(directory.venue('levain').operatorId,'alba');
 assert.equal(directory.venue('levain').ownerId,'alba');
 assert.ok(directory.resident('alba').manages.some(r=>r.id==='levain'));
 assert.ok(!directory.resident('romy').jobs.some(j=>j.venueId==='levain'));
 outlet={...outlet,hire:'romy',ready:true};
 assert.deepEqual(directory.venue('levain').employees,['romy']);
 assert.ok(directory.resident('romy').jobs.some(j=>j.venueId==='levain'&&j.operatorId==='alba'&&j.role==='staff'));
 assert.equal(directory.venues().length,35);
});

test('directory projections can be mutated by the host without altering real work schedules',()=>{
 const {directory,serviceCatalog}=fixture();
 const cafe=directory.venue('cafe');cafe.staff[0].blocks[0].start=99999;cafe.employees.splice(0);
 assert.deepEqual(directory.venue('cafe').employees,['oscar']);
 assert.notEqual(directory.venue('cafe').staff[0].blocks[0].start,99999);
 assert.notEqual(serviceCatalog.cafe.roster[0].blocks[0].start,99999);
 const resident=directory.resident('oscar');resident.jobs[0].blocks[0].start=99999;
 assert.notEqual(directory.resident('oscar').jobs[0].blocks[0].start,99999);
});
