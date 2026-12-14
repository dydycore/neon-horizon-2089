import test from 'node:test';
import assert from 'node:assert/strict';
import {createInteriorRoom,layoutInteriorResidents} from '../interiors.mjs';
import {characters} from '../characters.mjs';
import {createInteriorMotion} from '../public/interior-motion.js';
import {createResidentInitiatives} from '../public/resident-initiative.js';
import {isPlayerGreetingSightClear} from '../public/player-greetings.js';
import {LIFE_PROFILES} from '../simulation.mjs';
const room=createInteriorRoom({id:'building-6',floorCount:5,venueFloors:{vetements:0},w:18,d:16,units:[]},
 {type:'venue',venueId:'vetements'},characters);
const customize=(id,kind)=>({...characters.find(c=>c.id===id),profile:LIFE_PROFILES[id],plan:{kind,place:'vetements',key:id+'-visit'},
 x:0,z:1,credits:40,xp:5,energy:80,hunger:20,toilet:20,route:[]});
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
test('Nova walks to a safe conversational distance from Zara, whose real station stays unchanged',()=>{
 const nova=customize('nova','leisure'),zara=customize('zara','work');
 const plain=layoutInteriorResidents([nova,zara],room),visit={...nova,plan:{...nova.plan,consultationPeer:'zara'}};
 const target=layoutInteriorResidents([visit,zara],room);
 assert.ok(dist(target[0],target[1])>=1.49&&dist(target[0],target[1])<=3.11);
 assert.deepEqual([target[1].x,target[1].z,target[1].activityStationId],[plain[1].x,plain[1].z,plain[1].activityStationId]);
 assert.ok(dist(target[0],room.exit)>1.55);
 const support=room.activityStations.find(s=>s.id===target[1].activityStationId)?.supportCollider;
 assert.ok(isPlayerGreetingSightClear({...target[0],y:1.5},target[1],room.colliders.filter((_,i)=>i!==support),1.5));
 assert.deepEqual(layoutInteriorResidents([visit],room),layoutInteriorResidents([nova],room).map(n=>({...n,plan:visit.plan})));
 const motion=createInteriorMotion({layoutResidents:layoutInteriorResidents});
 motion.update({room,residents:[zara],dt:.1});
 const start=motion.update({room,residents:[zara,visit],arrivingIds:['nova'],dt:.05}).find(n=>n.id==='nova');
 assert.ok(start&&start.motionPhase!=='active');assert.ok(dist(start,target[0])>.3);
 let moved=false,end=start;
 for(let i=0;i<440;i++){
  end=motion.update({room,residents:[zara,visit],dt:.1}).find(n=>n.id==='nova');
  moved||=end.walking;
  if(end.motionPhase==='active')break;
 }
 assert.ok(moved);
 assert.equal(end.motionPhase,'active');assert.ok(dist(end,target[0])<.12);
 const saved={version:1,rows:['goal','tested','blocked'].map((stage,i)=>({actor:'nova',stage,minute:600+i*5,place:'atelier',partner:null}))};
 const initiatives=createResidentInitiatives({residents:[nova,zara],profiles:LIFE_PROFILES,saved,venueOpen:()=>true});
 const location=()=>({type:'venue',venueId:'vetements',buildingId:'building-6'});
 initiatives.advance({minute:640,locate:location,locateWitness:location});
 const route=initiatives.route(nova,nova.plan,641);assert.equal(route?.consultationPeer,'zara');
 assert.equal(initiatives.route(nova,{...nova.plan,kind:'work'},641),null);
 assert.equal(initiatives.report('nova',641).status.stage,'blocked');
});
