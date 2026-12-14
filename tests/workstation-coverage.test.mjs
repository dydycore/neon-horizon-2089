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

test('Kaël actually reaches a parts display without taking the employee station',()=>{
 const venueId='electronique';
 const kael={...resident(venueId),id:'kael',credits:37,plan:{kind:'errand',key:'parts',place:venueId,label:'Choisit des pièces pour réparer un appareil'}};
 const staff={...resident(venueId),id:'vega'};
 const people=[kael,staff],room=createInteriorRoom(building,{type:'venue',venueId},people);
 const motion=createInteriorMotion({layoutResidents:layoutInteriorResidents});
 const options={room,residents:people,allResidents:people,dt:.075};
 const view=n=>resolveVisibleResidentActivity(n,{indoors:true,venueId,stations:room.activityStations});
 motion.update({...options,residents:[],dt:0});
 let rows=motion.update({...options,dt:0}),walked=false;
 for(let i=0;i<480;i++){
  if(rows.find(n=>n.id==='kael')?.walking)walked=true;
  rows=motion.update(options);
 }
 const buyer=rows.find(n=>n.id==='kael'),owner=rows.find(n=>n.id==='vega');
 const station=room.activityStations.find(s=>s.id===buyer.activityStationId);
 assert.ok(walked&&station?.electronicsDisplay);
 assert.ok(room.activityStations.find(s=>s.id===owner.activityStationId)?.kinds.includes('work'));
 assert.equal(view(buyer)?.label,'Compare les pièces sur le présentoir');
 assert.equal(view({...buyer,x:buyer.x+.5})?.electronicsDisplay,undefined);
 assert.equal(kael.credits,37);
});

test('Axel and Orion walk to separate, nearby meeting points in the real grocery',async()=>{
 const {lifePlan}=await import('../simulation.mjs');
 const venueId='epicerie',people=['axel','orion'].map((id,i)=>({id,profile:{index:[10,29][i]},plan:lifePlan(id,3945)}));
 const room=createInteriorRoom(building,{type:'venue',venueId},people,{foodStations:true});
 const engine=createInteriorMotion({layoutResidents:layoutInteriorResidents});
 engine.update({room,residents:[],dt:0});
 let rows,went=new Set();
 for(let i=0;i<180;i++){
  rows=engine.update({room,residents:people,allResidents:people,arrivingIds:i===0?people.map(n=>n.id):[],dt:.125});
  for(const a of rows)if(a.walking)went.add(a.id);
 }
 assert.equal(went.size,2);
 assert.ok(rows.every(a=>a.motionPhase==='active'&&a.activityStationId?.startsWith('epicerie:friend-chat-')));
 assert.notEqual(rows[0].activityStationId,rows[1].activityStationId);
 assert.ok(d(...rows)<1.5&&d(...rows)>.9);
});

test('Jade walks to the real materials depot before inspecting parts, without faking a purchase',()=>{
 const venueId='fabrique';
 const jade={...resident(venueId),id:'jade',credits:37,plan:{kind:'errand',key:'0:errand|materials',place:venueId,directorTag:'materials',serviceInterior:true}};
 const enzo={...resident(venueId),id:'enzo'};
 const people=[jade,enzo],room=createInteriorRoom(building,{type:'venue',venueId},people);
 const motion=createInteriorMotion({layoutResidents:layoutInteriorResidents});
 const opts={room,residents:people,allResidents:people,dt:.075};
 motion.update({...opts,residents:[],dt:0});
 let rows=motion.update({...opts,dt:0}),walked=false;
 for(let i=0;i<480;i++){
  walked ||= rows.find(n=>n.id==='jade')?.walking;
  rows=motion.update(opts);
 }
 const buyer=rows.find(n=>n.id==='jade'),other=rows.find(n=>n.id==='enzo');
 const depot=room.activityStations.find(s=>s.id===buyer.activityStationId);
 const view=n=>resolveVisibleResidentActivity(n,{indoors:true,venueId,stations:room.activityStations});
 assert.ok(walked&&depot?.materialDepot);
 assert.notEqual(other.activityStationId,depot.id);
 assert.equal(view(buyer)?.label,'Examine les pièces au dépôt de matériaux');
 assert.equal(view({...buyer,x:buyer.x+.5})?.materialDepot,undefined);
 assert.equal(view({...buyer,plan:{...buyer.plan,directorTag:'pantry'}})?.materialDepot,undefined);
 assert.equal(jade.credits,37);
});
