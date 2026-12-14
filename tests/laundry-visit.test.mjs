import test from 'node:test';
import assert from 'node:assert/strict';
import {createInteriorRoom,layoutInteriorResidents} from '../interiors.mjs';
import {createInteriorMotion} from '../public/interior-motion.js';
import {resolveVisibleResidentActivity as activity,visibleResidentThought as thought} from '../public/visible-resident-activity.js';
const room=createInteriorRoom({id:'laundry-test',venueIds:['laverie'],h:10},{type:'venue',venueId:'laverie'});
const emma={id:'emma',profile:{index:1},plan:{kind:'errand',place:'laverie',key:'0:errand|visit'},hunger:20,energy:80};
const context={indoors:true,venueId:'laverie',stations:room.activityStations};
test('an arriving laundry visitor approaches real washer controls then walks to a free bench',()=>{
 const engine=createInteriorMotion({layoutResidents:layoutInteriorResidents});
 const seen=[];
 for(let i=0;i<220;i++){
  const n=engine.update({room,residents:[emma],arrivingIds:i===0?['emma']:[],dt:.25})[0];
  if(!n)continue;
  const a=activity(n,context);
  const id=n.activityStationId;
  if(seen.at(-1)?.label!==a.label)seen.push({label:a.label,id,pose:a.pose,idea:thought(n,a)});
 }
 const check=seen.findIndex(x=>x.label==='Vérifie les commandes d’une laveuse');
 const rest=seen.findIndex(x=>x.label==='Attend sur le banc de la laverie');
 assert.ok(check>0&&rest>check,JSON.stringify(seen));
 assert.ok(seen.slice(check+1,rest).some(x=>x.pose==='walk'));
 assert.ok(room.activityStations.find(s=>s.id===seen[rest].id)?.seatHeight);
 assert.notEqual(seen[check].id,seen[rest].id);
 assert.equal(seen[check].idea,'Je vérifie si je peux utiliser cette laveuse.');
 assert.doesNotMatch(seen.map(x=>x.label).join(' '),/lavé|plie|prêt/i);
 assert.deepEqual(emma.plan,{kind:'errand',place:'laverie',key:'0:errand|visit'});
});
test('laundry controls do not turn an unrelated visitor or a worker into a customer',()=>{
 const worker={...emma,id:'anouk',plan:{...emma.plan,kind:'work'}};
 const visitor={...emma,id:'visitor',plan:{...emma.plan,kind:'social'}};
 const n=layoutInteriorResidents([worker,visitor],room);
 assert.ok(room.activityStations.find(s=>s.id===n[0].activityStationId)?.kinds.includes('work'));
 assert.equal(n[1].activityStationId,null);
 const machine=room.activityStations.find(s=>s.laundryVisit==='check');
 const fake={...emma,x:machine.x+1,z:machine.z,motionPhase:'active',activityPose:'work',activityStationId:machine.id};
 assert.doesNotMatch(activity(fake,context).label,/commandes/);
 assert.doesNotMatch(activity({...fake,x:machine.x,motionPhase:'settling'},context).label,/commandes/);
});
