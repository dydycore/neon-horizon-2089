import test from 'node:test';
import assert from 'node:assert/strict';
import {createInteriorRoom,layoutInteriorResidents} from '../interiors.mjs';
import {createInteriorMotion} from '../public/interior-motion.js';
import {resolveVisibleResidentActivity} from '../public/visible-resident-activity.js';

export const coveredWorkVenues=['archives','observatoire','fabrique','galerie','sport','marche','boulangerie','musique','club_resonance','jeux','laverie','belvedere','police','electronique','vetements','pawnshop','jardin','serre_semences','atelier_reversible'];
const building={id:'workstations-test',label:'Audit',floorCount:12,venueIds:coveredWorkVenues,address:{label:'1, avenue des Possibles'},apartmentIds:[]};
const resident=venueId=>({id:'lea',profile:{index:2},height:1,plan:{key:'shift',kind:'work',place:venueId}});
const d=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const bounds=(n,b)=>Math.abs(n.x-b.x)<b.w/2+.31-1e-6&&Math.abs(n.z-b.z)<b.d/2+.31-1e-6;

test('physical workstations preserve open access, never animate work on the way and resolve at their exact fixtures', t=>{
 let checked=0;
 for(const venueId of coveredWorkVenues){
  const n=resident(venueId),full=createInteriorRoom(building,{type:'venue',venueId},[n]);
  const stations=full.activityStations.filter(s=>s.observableLabel&&s.kinds.includes('work'));
  assert.ok(stations.length>=2,venueId);
  for(const s of stations){
   const room={...full,activityStations:[s]},motion=createInteriorMotion({layoutResidents:layoutInteriorResidents});
   assert.ok(Math.abs(s.x)>=2.9,venueId+' aisle');
   assert.ok(s.approach.length,venueId+' no approach: '+s.id);
   assert.ok(room.colliders.some(b=>Math.hypot(Math.max(0,Math.abs(s.x-b.x)-b.w/2),Math.max(0,Math.abs(s.z-b.z)-b.d/2))<.85),venueId+' missing fixture: '+s.id);
   assert.ok(layoutInteriorResidents([n],room)[0]?.activityStationId,venueId+': '+s.id+' is obstructed');
   const opts={room,residents:[n],allResidents:[n],dt:.075};
   motion.update({...opts,residents:[],dt:0});
   let shown=motion.update({...opts,dt:0})[0],walked=false;
   assert.equal(shown.motionPhase,'arriving',venueId+' did not enter');
   for(let i=0;i<480&&shown.motionPhase!=='active';i++){
    if(shown.walking)walked=true;
    assert.notEqual(resolveVisibleResidentActivity(shown,{indoors:true,stations:[s]}).label,s.observableLabel);
    assert.ok(room.colliders.every((b,j)=>j===s.supportCollider||!bounds(shown,b)),venueId+' crossed furniture');
    shown=motion.update(opts)[0];
   }
   assert.ok(walked,venueId+' no real walking');
   assert.equal(shown.activityStationId,s.id,venueId+' failed to finish path to '+s.id);
   assert.ok(d(shown,s)<.001,venueId+' missed the physical fixture');
   assert.equal(resolveVisibleResidentActivity(shown,{indoors:true,stations:[s]}).label,s.observableLabel);
   assert.notEqual(resolveVisibleResidentActivity({...shown,z:shown.z+.4},{indoors:true,stations:[s]}).label,s.observableLabel);
   checked++;
  }
 }
 t.diagnostic(checked+' authored workstation arrival paths');
});
