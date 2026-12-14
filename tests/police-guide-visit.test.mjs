import test from 'node:test';
import assert from 'node:assert/strict';
import {createInteriorRoom,layoutInteriorResidents,stationClear} from '../interiors.mjs';
import {createInteriorMotion} from '../public/interior-motion.js';
import {resolveVisibleResidentActivity,visibleResidentThought} from '../public/visible-resident-activity.js';
test('two actual sign-reading visits share the waiting bench without touching the workstations',()=>{
 const venueId='police';
 const room=createInteriorRoom({id:'poste-test',venueIds:[venueId],h:10},{type:'venue',venueId},[],{foodStations:true});
 const welcome=room.signs.find(s=>s.text==='ACCUEIL · SIGNALEMENTS');
 const guide=room.activityStations.find(s=>s.policeVisit==='guide');
 assert.ok(welcome&&guide&&stationClear(room,guide));
 assert.ok(Math.hypot(welcome.x-guide.x,welcome.z-guide.z)<1);
 const visit={kind:'errand',place:venueId,label:'Passe au bureau des objets retrouvés du quartier'};
 const people=['ines','lou','sora'].map((id,index)=>({id,profile:{index},plan:index<2?{...visit,key:id}:{kind:'work',place:venueId,key:'shift'}}));
 const motion=createInteriorMotion({layoutResidents:layoutInteriorResidents});
 const seen=new Set();let rows=[],sawWalk=false;
 const view=n=>resolveVisibleResidentActivity(n,{indoors:true,venueId,stations:room.activityStations});
 for(let i=0;i<340;i++){
  rows=motion.update({room,residents:people,arrivingIds:i===0?people.map(p=>p.id):[],dt:.25});
  sawWalk ||= rows.some(n=>n.id==='ines'&&n.walking);
  for(const n of rows){
   const a=view(n);
   if(a?.policeGuide){
    seen.add(n.id);
    assert.equal(n.activityStationId,guide.id);
    assert.equal(visibleResidentThought(n,a),'Je regarde où je peux demander de l’aide.');
    assert.equal(view({...n,x:n.x+.8})?.policeGuide,undefined);
    assert.equal(view({...n,held:true})?.policeGuide,undefined);
   }
  }
 }
 assert.ok(sawWalk);
 assert.deepEqual([...seen].sort(),['ines','lou']);
 const visitors=rows.filter(n=>n.id!=='sora');
 assert.equal(new Set(visitors.map(n=>n.activityStationId)).size,2);
 assert.ok(visitors.every(n=>n.seatHeight&&view(n).label==='Prend une pause sur le banc du poste'));
 assert.equal(view(rows.find(n=>n.id==='sora')).label,'Consulte les signalements au bureau');
 assert.equal(layoutInteriorResidents([{...people[0],plan:{...visit,label:'Autre commission'}}],room)[0].activityStationId,null);
});
