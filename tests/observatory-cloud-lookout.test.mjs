import test from 'node:test';
import assert from 'node:assert/strict';
import {createInteriorRoom,layoutInteriorResidents,stationClear} from '../interiors.mjs';
import {createInteriorMotion} from '../public/interior-motion.js';
import {resolveVisibleResidentActivity,visibleResidentThought} from '../public/visible-resident-activity.js';
import {lifePlan} from '../simulation.mjs';
test('cloud observation reaches existing optical equipment without occupying a staff desk',()=>{
 const venueId='observatoire';
 const room=createInteriorRoom({id:'cloud-test',venueIds:[venueId],h:10},{type:'venue',venueId},[],{foodStations:true});
 const nils={id:'nils',profile:{index:1},plan:lifePlan('nils',1278,{pocketVisits:true})};
 const worker={id:'lyra',profile:{index:2},plan:{key:'shift',kind:'work',place:venueId}};
 const engine=createInteriorMotion({layoutResidents:layoutInteriorResidents});
 const view=n=>resolveVisibleResidentActivity(n,{indoors:true,venueId,stations:room.activityStations});
 let rows,walk=false;
 for(let i=0;i<170;i++){
  rows=engine.update({room,residents:[nils,worker],arrivingIds:i===0?['nils','lyra']:[],dt:.25});
  walk ||= !!rows.find(x=>x.id==='nils')?.walking;
 }
 const actor=rows.find(x=>x.id==='nils'),staff=rows.find(x=>x.id==='lyra'),station=room.activityStations.find(x=>x.id===actor.activityStationId);
 assert.ok(walk&&station?.cloudLookout&&stationClear(room,station));
 assert.equal(Math.sign(actor.heading),Math.sign(actor.x));
 const activity=view(actor);
 assert.equal(activity.label,'Examine le télescope');
 assert.equal(visibleResidentThought(actor,activity),'J’aimerais savoir où vont ces nuages.');
 assert.equal(view({...actor,x:actor.x+.6}).confirmedLookout,undefined);
 assert.equal(view({...actor,walking:true}).confirmedLookout,undefined);
 assert.equal(view({...actor,conversationGesture:'talk'}).confirmedLookout,undefined);
 assert.ok(room.activityStations.find(x=>x.id===staff.activityStationId)?.kinds.includes('work'));
});

test('Nami and Lyra really observe from different telescopes during their ordinary free time',()=>{
 const venueId='observatoire',room=createInteriorRoom({id:'two-instruments',venueIds:[venueId],h:10},{type:'venue',venueId},[],{foodStations:true});
 const plans=[['nami',1092,'clouds'],['lyra',1861,'stars']];
 const guests=plans.map(([id,m,visit],index)=>{
  const plan=lifePlan(id,m,{parkPlans:true,pocketVisits:true});
  assert.equal(plan.opticalVisit,visit);return {id,plan,profile:{index}};
 });
 const staff={id:'tess',profile:{index:3},plan:{key:'staff-measurement',kind:'work',place:venueId}};
 const people=[...guests,staff],motion=createInteriorMotion({layoutResidents:layoutInteriorResidents});
 const view=n=>resolveVisibleResidentActivity(n,{indoors:true,venueId,stations:room.activityStations});
 const walks=new Set();
 let rows;
 for(let i=0;i<200;i++){
  rows=motion.update({room,residents:people,allResidents:people,arrivingIds:i===0?people.map(n=>n.id):[],dt:.25});
  for(const n of rows)if(n.walking)walks.add(n.id);
 }
 const actors=guests.map(n=>rows.find(row=>row.id===n.id));
 assert.equal(new Set(actors.map(n=>n.activityStationId)).size,2);
 for(const [index,n]of actors.entries()){
  assert.ok(walks.has(n.id));assert.equal(n.motionPhase,'active');
  const station=room.activityStations.find(s=>s.id===n.activityStationId);
  assert.equal(station?.cloudLookout,true);assert.ok(stationClear(room,station));
  const checking=view(n);
  assert.equal(checking.confirmedLookout,true);
  assert.equal(checking.opticalVisit,plans[index][2]);
  assert.equal(checking.gesture,'survey');
  assert.equal(view({...n,z:n.z+.8}).confirmedLookout,undefined);
  assert.equal(view({...n,plan:{...n.plan,opticalVisit:undefined,label:'Ne fait qu’une visite'}}).confirmedLookout,undefined);
 }
 assert.ok(room.activityStations.find(s=>s.id===rows.find(n=>n.id===staff.id).activityStationId)?.kinds.includes('work'));
});

test('a belvedere visit reaches a real viewing station instead of an idle floor spot',()=>{
 const venueId='belvedere',room=createInteriorRoom({id:'belvedere-visit',venueIds:[venueId],h:30},{type:'venue',venueId},[],{foodStations:true});
 const lyra={id:'lyra',profile:{index:1},plan:{key:'belvedere-visit',kind:'leisure',place:venueId}};
 const staff={id:'tess',profile:{index:2},plan:{key:'belvedere-shift',kind:'work',place:venueId}};
 const engine=createInteriorMotion({layoutResidents:layoutInteriorResidents});
 let rows,walk=false;
 for(let i=0;i<200;i++){
  rows=engine.update({room,residents:[lyra,staff],arrivingIds:i===0?['lyra','tess']:[],dt:.25});
  walk ||= !!rows.find(n=>n.id==='lyra')?.walking;
 }
 const actor=rows.find(n=>n.id==='lyra'),station=room.activityStations.find(s=>s.id===actor.activityStationId);
 assert.ok(walk&&station?.belvedereLookout&&stationClear(room,station));
 assert.equal(Math.sign(actor.heading),Math.sign(actor.x));
 const view=n=>resolveVisibleResidentActivity(n,{indoors:true,venueId,stations:room.activityStations});
 const activity=view(actor);
 assert.equal(activity.gesture,'survey');assert.equal(activity.confirmedLookout,true);
 assert.equal(visibleResidentThought(actor,activity),'J’aime voir le quartier d’un autre angle.');
 assert.equal(view({...actor,x:actor.x+.6})?.confirmedLookout,undefined);
 assert.equal(view({...actor,walking:true})?.confirmedLookout,undefined);
 assert.ok(room.activityStations.find(s=>s.id===rows.find(n=>n.id==='tess').activityStationId)?.kinds.includes('work'));
});

test('Hugo walks to a real Archives console to consult images without entering a work shift',()=>{
 const venueId='archives',room=createInteriorRoom({id:'archives-visitor',venueIds:[venueId],h:30},{type:'venue',venueId},[],{foodStations:true});
 const hugo={id:'hugo',profile:{index:30},plan:{kind:'leisure',place:venueId,key:'0:late-leisure',label:'Regarde des archives d’images'}};
 const staff=['sora','ada','remy','lucas'].map((id,i)=>({id,profile:{index:[4,8,20,33][i]},plan:{kind:'work',place:venueId,key:'archive-shift'}}));
 const engine=createInteriorMotion({layoutResidents:layoutInteriorResidents});
 let rows,walk=false;
 for(let i=0;i<200;i++){
  rows=engine.update({room,residents:[hugo,...staff],arrivingIds:i===0?['hugo',...staff.map(n=>n.id)]:[],dt:.25});
  walk ||= !!rows.find(n=>n.id==='hugo')?.walking;
 }
 const h=rows.find(n=>n.id==='hugo'),a=rows.find(n=>n.id==='ada'),station=room.activityStations.find(s=>s.id===h?.activityStationId);
 assert.ok(walk&&station?.archiveViewing&&stationClear(room,station));
 assert.equal(h.plan.kind,'leisure');assert.notEqual(h.activityStationId,a.activityStationId);
 assert.deepEqual(room.activityStations.filter(s=>s.kinds.includes('work')).map(s=>s.id),['archives:0','archives:1','archives:2','archives:3']);
 assert.ok(staff.every(n=>room.activityStations.find(s=>s.id===rows.find(a=>a.id===n.id)?.activityStationId)?.kinds.includes('work')));
 const restarted=createInteriorMotion({layoutResidents:layoutInteriorResidents}).update({room,residents:[hugo,...staff]});
 assert.ok(room.activityStations.find(s=>s.id===restarted.find(n=>n.id==='hugo').activityStationId)?.archiveViewing);

 const view=n=>resolveVisibleResidentActivity(n,{indoors:true,venueId,stations:room.activityStations});
 assert.equal(view(h).label,'Consulte les images au terminal des Archives');
 assert.notEqual(view({...h,z:h.z+.6}).label,view(h).label);
 assert.notEqual(view({...h,walking:true}).label,view(h).label);
 assert.notEqual(view(a).label,view(h).label);
});
