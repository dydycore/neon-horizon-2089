import test from 'node:test';
import assert from 'node:assert/strict';
import {characters} from '../characters.mjs';
import {createLifeSimulation,INDIVIDUAL_ROUTINES} from '../simulation.mjs';
import {createInteriorRoom,layoutInteriorResidents} from '../interiors.mjs';
import {createInteriorMotion} from '../public/interior-motion.js';

const population=createLifeSimulation(characters).residents;
const get=id=>population.find(n=>n.id===id);
const building={id:'domestic-test',label:'Logements tests',floorCount:9,venueIds:[],apartmentIds:population.map(n=>n.id)};
const roomFor=(id,options={})=>createInteriorRoom(building,{type:'apartment',residentId:id},population,{apartmentFormat:{label:'Loft',layoutScale:1.03},...options});
function hobby(id,homeTask='personal',label=INDIVIDUAL_ROUTINES[id].homeActivity){
 const n=get(id);
 return {...n,route:[],walking:false,held:false,plan:{kind:'leisure',place:'home',stage:'home-'+homeTask,key:'home-occupation',homeTask,label}};
}
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);

test('actual authored home readers and artists use grounded furniture, not a generic sofa',()=>{
 for(const id of ['ada','finn','lucas','remy','uma','orion','nami','selene','hana','emma','freya']){
  const actor=hobby(id),room=roomFor(id);
  const engine=createInteriorMotion({layoutResidents:layoutInteriorResidents});
  const [present]=engine.update({room,residents:[actor],dt:0});
  const station=room.activityStations.find(s=>s.id===present.activityStationId);
  assert.ok(station?.approach.length, id);
  if(['ada','finn','lucas','remy','uma'].includes(id)){
   assert.equal(present.activityPose,'sit-read',id);
   assert.ok(Number.isInteger(station.supportCollider)&&present.seatHeight>0);
  }else{
   assert.equal(present.activityPose,'home-project',id);
   assert.ok(present.workHeight>.8);
  }
  assert.ok(distance(room.homeAnchors.desk,present)<3.5,id);
 }
});

test('owner, exact intended pastime and physical equipment gate the specialized pose',()=>{
 const ada=roomFor('ada');
 assert.equal(layoutInteriorResidents([hobby('ada','personal','Je lis vaguement une note')],ada)[0].activityPose,'sit-social');
 assert.notEqual(layoutInteriorResidents([hobby('finn')],ada)[0].activityPose,'sit-read');
 assert.notEqual(layoutInteriorResidents([{...hobby('ada'),plan:{...hobby('ada').plan,kind:'work'}}],ada)[0].activityPose,'sit-read');
 const room=roomFor('sacha');
 assert.ok(room.homeAnchors.legacyScreen,'the old home screen in PNJ-40-OBJ-20 exists as furniture');
 assert.equal(room.homeAnchors.television,undefined);
 assert.ok(!room.hotspots.some(h=>h.kind==='television'));
 const attempted=hobby('sacha','television','Fait une pause devant la télé');
 assert.ok(!room.activityStations.some(s=>s.kinds.includes('home-screen')));
 assert.equal(layoutInteriorResidents([attempted],room)[0].activityPose,'sit-social');
 assert.ok(!layoutInteriorResidents([attempted],room)[0].activityStationId?.includes('screen'));
 const equipped=roomFor('sacha',{apartmentEquipment:{television:true}});
 const [watch]=layoutInteriorResidents([attempted],equipped);
 const station=equipped.activityStations.find(s=>s.id===watch.activityStationId),screen=equipped.homeAnchors.television;
 assert.ok(station?.kinds.includes('home-screen')&&station.approach.length);
 assert.equal(screen.x,watch.x);
 assert.ok(screen.z<watch.z);
 assert.equal(watch.heading,Math.PI);
 assert.ok(!equipped.hotspots.some(h=>h.kind==='television'),'pose/equipment is not playback or player permission');
});
