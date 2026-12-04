import test from 'node:test';
import assert from 'node:assert/strict';
import {auditMonthDispositions} from '../scripts/audit-month-dispositions.mjs';

test('physical checkpoint audit samples all residents and never claims continuous execution',()=>{
 const r=auditMonthDispositions({days:2,minuteOfDay:[0,780,990]});
 assert.equal(r.mode,'clean-runtime-checkpoints');
 assert.equal(r.totals.actorChecks,300);
 assert.equal(r.totals.checkpoints,6);
 assert.equal(Object.keys(r.observations).length,50);
 assert.ok(Object.values(r.observations).every(count=>count===6));
 assert.equal(r.totals.indoorAssignments+r.totals.outsideOrInTransit,300);
 assert.equal(r.totals.wrongRoom,0);
 assert.equal(r.totals.missingRoom,0);
 assert.equal(r.totals.furnitureOverlap,0);
 assert.equal(r.totals.residentsOverlap,0);
 assert.equal(r.totals.exactStationAssignments,r.totals.assignedStation);
 assert.ok(r.totals.physicalPropVisible>0);
 assert.match(r.caveat,/not a replay/);
 assert.throws(()=>auditMonthDispositions({minuteOfDay:[1440]}),RangeError);
});

test('new work positions are exact, distinct, supported by visible fixtures and clear from the route',async()=>{
 const {createInteriorRoom,layoutInteriorResidents}=await import('../interiors.mjs');
 const {createInteriorMotion}=await import('../public/interior-motion.js');
 const {resolveVisibleResidentActivity}=await import('../public/visible-resident-activity.js');
 const workers=['ana','ben'].map((id,index)=>({id,profile:{index},plan:{key:'work',kind:'work',place:'gare'}}));
 const venueIds=['gare','seuil','cinema','place'];
 const building={id:'test',label:'Test',h:36,floorCount:9,venueIds,address:{label:'100, avenue des Possibles'},apartmentIds:[]};
 for(const venueId of venueIds){
  const room=createInteriorRoom(building,{type:'venue',venueId},workers);
  const workstations=room.activityStations.filter(s=>s.observableLabel&&!s.communityWorkstation);
  assert.equal(workstations.length,venueId==='place'?1:2,venueId);
  for(const s of workstations){
   assert.ok(s.approach.length,venueId+': '+s.id);
   assert.ok(Math.abs(s.x)>2.5,venueId+' central aisle');
   assert.ok(room.colliders.some(c=>Math.hypot(s.x-c.x,s.z-c.z)<1.6),venueId+' no fixture at station');
  }
  const people=workers.slice(0,workstations.length);
  people.forEach(n=>n.plan.place=venueId);
  const motion=createInteriorMotion({layoutResidents:layoutInteriorResidents});
  const shown=motion.update({room,residents:people,allResidents:people,dt:0});
  assert.equal(shown.length,people.length);
  for(const n of shown){
   const station=workstations.find(s=>s.id===n.activityStationId);
   assert.ok(station,venueId+' missing allocation');
   const ctx={indoors:true,stations:room.activityStations};
   assert.equal(resolveVisibleResidentActivity(n,ctx).label,station.observableLabel);
   assert.notEqual(resolveVisibleResidentActivity({...n,x:n.x+.4},ctx).label,station.observableLabel);
  }
 }
});
