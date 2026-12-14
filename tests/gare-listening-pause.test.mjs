import test from 'node:test';
import assert from 'node:assert/strict';
import {createInteriorRoom,layoutInteriorResidents} from '../interiors.mjs';
import {createInteriorMotion} from '../public/interior-motion.js';
import {interiorPlayerSeats} from '../public/player-seating.js';
import {resolveVisibleResidentActivity,visibleResidentThought} from '../public/visible-resident-activity.js';
import {lifePlan} from '../simulation.mjs';
const room=createInteriorRoom({id:'station-test',venueIds:['gare'],h:10},{type:'venue',venueId:'gare'},[],{foodStations:true});
const romy={id:'romy',profile:{index:1},plan:lifePlan('romy',3113,{parkPlans:true,pocketVisits:true,greenhouseWork:true})};
const water={id:'sacha',profile:{index:2},plan:{kind:'errand',place:'gare',key:'eau:sacha:3113',stage:'boire',waterDuty:true}};
const view=(n)=>resolveVisibleResidentActivity(n,{indoors:true,stations:room.activityStations,venueId:'gare'});
test('a logistics-centre listening visit walks to a real bench without taking the tap or the player chair',()=>{
 const seats=interiorPlayerSeats(room);
 assert.equal(seats.length,12);
 const first=layoutInteriorResidents([romy],room)[0].activityStationId;
 assert.ok(seats.some(s=>s.stationId===first));
 const free={...room,activityStations:room.activityStations.filter(s=>s.id!==first)},engine=createInteriorMotion({layoutResidents:layoutInteriorResidents});
 let walk=false,seen=null;
 for(let i=0;i<180;i++){
  const rows=engine.update({room:free,residents:[romy,water],arrivingIds:i===0?['romy','sacha']:[],dt:.25});
  if(rows.find(x=>x.id==='romy')?.walking)walk=true;
  if(i===179)seen=rows;
 }
 const actor=seen.find(x=>x.id==='romy'),drinker=seen.find(x=>x.id==='sacha');
 assert.ok(walk);
 assert.ok(actor.seatHeight&&room.activityStations.find(s=>s.id===actor.activityStationId)?.platformSeat);
 assert.notEqual(actor.activityStationId,first);
 assert.equal(drinker.activityStationId,'gare:water');
 const active=view(actor);
 assert.equal(active.label,'Écoute les sons du centre, assise sur un banc');
 assert.equal(visibleResidentThought(actor,active),'J’aime écouter le rythme des chariots.');
 assert.notEqual(view({...actor,x:actor.x+.8}).label,active.label);
 assert.notEqual(view({...actor,walking:true}).label,active.label);
 assert.notEqual(view({...actor,plan:{...actor.plan,label:'Pause ordinaire'}}).label,active.label);
 assert.notEqual(view(drinker).label,active.label);
 let end=[];
 for(let i=0;i<150;i++)end=engine.update({room:free,residents:[water],dt:.25});
 assert.ok(end.every(n=>n.id!=='romy'));
});
