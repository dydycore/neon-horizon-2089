import test from 'node:test';
import assert from 'node:assert/strict';
import {characters} from '../characters.mjs';
import {createLifeSimulation,pedestrianSpeed,LIVE_CITY_WALK_MULTIPLIER} from '../simulation.mjs';
import {createCityDirector} from '../public/city-director.js';
import {createCityOutings} from '../public/city-outings.js';
import {createResidentDirections} from '../public/city-player-requests.js';
import {advanceSessionGame} from '../public/real-game-clock.js';
import {createInteriorRoom,layoutInteriorResidents} from '../interiors.mjs';
import {createInteriorMotion,INDOOR_WALK_PACE} from '../public/interior-motion.js';

const start=(ids,minute,extra={})=>createLifeSimulation(characters.filter(n=>ids.includes(n.id)),null,0,{
 startMinute:minute,openAvenue:true,pocketVisits:true,minutesPerSecond:1/60,offlineCatchUp:false,...extra,
});
const point=n=>({x:n.x,z:n.z});
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const step=(sim,part=.1)=>advanceSessionGame(sim,part);
const active=(sim,seconds)=>{for(let i=0;i<Math.round(seconds*10);i++)step(sim);};
const activate=(n,at,goal)=>Object.assign(n,at,{destination:goal,route:[goal],walking:true});
const canStep=(n,from,dt=.1)=>{
 const max=n.plan.kind==='meal'?Math.max(pedestrianSpeed(n.id),1.6+n.profile.index%6*.01):pedestrianSpeed(n.id);
 assert.ok(gap(n,from)<=1e-8+dt*max*LIVE_CITY_WALK_MULTIPLIER,'canonical pedestrian pace');
};

test('closing a brief chat restores the current walk immediately, without changing its route or moving the actor',()=>{
 const life=start(['nova'],775),n=life.get('nova');
 const before=n.plan.key;
 activate(n,{x:4,z:-22},{x:4,z:-45});
 const route=n.route,stopped=point(n),earned=[n.xp,n.credits,n.workProgress,n.lastMealKey];
 life.meet(n.id);active(life,2);
 assert.equal(n.walking,false);assert.deepEqual(point(n),stopped);assert.equal(n.route,route);
 assert.deepEqual([n.xp,n.credits,n.workProgress,n.lastMealKey],earned);
 assert.equal(life.release(n.id),'resumed');assert.equal(n.plan.key,before);
 assert.equal(n.walking,true);assert.equal(n.route,route);assert.deepEqual(point(n),stopped);
 step(life);assert.ok(gap(n,stopped)>.05);canStep(n,stopped);
});

test('a chat over a work boundary takes the new plan from the frozen point, without eating or finishing work in chat',()=>{
 const life=start(['nova'],779.99),n=life.get('nova'),role=n.plan.key;
 activate(n,{x:4,z:-22},{x:4,z:-45});
 n.workProgress=44.99;
 const stopped=point(n),earned=[n.xp,n.credits,n.workProgress,n.lastMealKey];
 life.meet(n.id);active(life,2);
 assert.ok(life.minute>780);assert.equal(n.plan.key,role);
 assert.deepEqual([n.xp,n.credits,n.workProgress,n.lastMealKey],earned);
 assert.equal(life.release(n.id),'replanned');
 assert.equal(n.plan.kind,'meal');assert.equal(n.plan.place,'boulangerie');
 assert.equal(n.walking,true);assert.deepEqual(point(n),stopped);
 assert.deepEqual([n.xp,n.credits,n.lastMealKey],[earned[0],earned[1],earned[3]]);
 step(life);assert.ok(gap(n,stopped)>0);canStep(n,stopped);
 assert.equal(n.lastMealKey,earned[3]);
});

test('a pressing need that grows in an active chat wins on release; a paused/hidden session never adds elapsed needs',()=>{
 const life=start(['nova','tao'],760),n=life.get('nova'),other=life.get('tao');
 const work=n.plan.key;
 n.toilet=93.997; n.workProgress=15; n.lastTaskKey=work;
 const origin=point(n),payment=[n.xp,n.credits,n.lastMealKey],otherNeeds=[other.energy,other.hunger,other.toilet];
 other.held=true; // non-chat hold, like a transport hand-off
 life.meet(n.id);life.paused=true;
 step(life,1);assert.equal(n.toilet,93.997);
 life.paused=false;
 assert.equal(advanceSessionGame(life,1,{active:false}),0);
 assert.equal(advanceSessionGame(life,23),0);
 active(life,5);
 assert.ok(n.toilet>=94);assert.deepEqual([other.energy,other.hunger,other.toilet],otherNeeds);
 assert.deepEqual(point(n),origin);
 assert.equal(life.release(n.id),'replanned');
 assert.equal(n.plan.stage,'urgent-break');assert.equal(n.plan.place,'home');
 assert.equal(n.workProgress,15);assert.deepEqual([n.xp,n.credits,n.lastMealKey],payment);
 assert.deepEqual(point(n),origin);
 n.toilet=60;const before=point(n);
 step(life);
 assert.equal(n.plan.key,work);canStep(n,before);assert.ok(n.workProgress>=15);
});

test('if Cindy asks for a real detour, the order expires and the resident walks towards the current original routine',()=>{
 const life=start(['hugo'],860),n=life.get('hugo');
 const directions=createResidentDirections({residents:life.residents});
 life.installResidentDirections((actor,base,m)=>directions.plan(actor,base,m));
 const original=n.plan.key, actual=point(n);
 const accepted=directions.ask(n,'away',{minute:life.minute,view:{kind:'street'},near:true,safePoint:()=>({x:5.7,z:-38})});
 assert.equal(accepted.ok,true);
 life.meet(n.id);assert.equal(life.release(n.id),'replanned');
 assert.equal(n.plan.key,directions.key(accepted.row));assert.deepEqual(point(n),actual);
 step(life);canStep(n,actual);
 const after=point(n);
 // This is a clock input only, not a simulated walk or a witness of arrival.
 life.meet(n.id);life.alignClock(882);
 assert.equal(life.release(n.id),'replanned');
 assert.equal(n.plan.key,original);assert.deepEqual(point(n),after);
 assert.equal(directions.get(n.id).arrived,null);
 step(life);canStep(n,after);
});

test('a shop that closes while a guest is talking is not considered reached; reopening during the same slot allows a real return',()=>{
 let open=true;
 const life=start(['yuna'],1000,{directorFactory:sim=>createCityDirector({residents:sim.residents,
  minute:sim.minute,venueOpenAt:venue=>venue!=='cafe'||open,
 })});
 const n=life.get('yuna'),key=n.plan.key;assert.equal(n.plan.place,'cafe');
 life.meet(n.id);open=false;active(life,2);
 const before=point(n);assert.equal(life.release(n.id),'replanned');
 assert.notEqual(n.plan.key,key);assert.notEqual(n.plan.place,'cafe');assert.deepEqual(point(n),before);
 active(life,1);
 const at=point(n);assert.ok(gap(at,before)>.1);
 open=true;step(life);
 assert.equal(n.plan.key,key);assert.equal(n.plan.place,'cafe');assert.ok(n.walking);canStep(n,at);
});

test('an autonomous gathering diverts nearby residents only while valid, then each resumes a current routine',()=>{
 const life=start(['yuna','iris'],949.999);
 const bookings=createCityOutings({residents:life.residents,planAt:life.calendarPlan,isOpen:()=>true,saved:{version:1,rows:[{
  from:'yuna',to:'iris',venue:'place',created:938,start:950,reason:'',status:'planned',metAt:null,
 }]}});
 life.installDirector(createCityDirector({residents:life.residents,outingPlan:bookings.plan,venueOpenAt:()=>true}));
 const actors=life.residents,keys=actors.map(n=>n.plan.key),positions=actors.map(point);
 step(life);
 for(const [i,n] of actors.entries()){
  assert.equal(n.plan.stage,'outing');assert.equal(n.plan.place,'place');canStep(n,positions[i]);
 }
 // An absent partner remains absent. An expired event never fabricates arrival.
 life.alignClock(978);
 bookings.advance({minute:life.minute,locate:()=>null});
 assert.equal(bookings.snapshot().rows[0].status,'missed');
 assert.equal(bookings.snapshot().rows[0].metAt,null);
 for(const [i,n] of actors.entries()){
  assert.equal(n.plan.key,keys[i]);assert.deepEqual(n.plan.meetingId,undefined);assert.ok(n.route.length);
 }
});

function publicApproach(){
 const life=start(['yuna','iris'],950);
 const mover=life.get('yuna'),peer=life.get('iris');
 let peerLeft=false;
 // Pick two valid existing public plan states for the same sidewalk strip.
 life.installResidentDirections((n,base)=>n===mover?{...base,key:'local-promenade',kind:'social',place:'jardin',
  outdoor:true,streetPoint:{x:6.65,z:-25}}:n===peer&&peerLeft?{...base,key:'appointment-started',kind:'social',place:'cafe',serviceInterior:true,outdoor:false,meetingId:'appointment'}:null);
 life.replanResident(mover.id);
 for(const [n,x,z] of [[mover,6.65,-25],[peer,6.68,-20.6]])Object.assign(n,{x,z,route:[],walking:false});
 assert.equal(life.beginPublicSocialWalk(mover.id,peer.id,{x:6.68,z:-22.49},()=>true),true);
 active(life,.5);
 return {life,mover,peer,leave:()=>{peerLeft=true;},prior:{x:6.65,z:-25}};
}

test('a short conversation can preserve a real approach towards another resident, but an expired one returns on foot',()=>{
 for(const expired of [false,true]){
  const {life,mover,prior}=publicApproach(),at=point(mover),route=mover.route,dest=mover.destination;
  life.meet(mover.id);active(life,expired?8:1);
  assert.deepEqual(point(mover),at);
  assert.equal(life.release(mover.id),expired?'replanned':'resumed');
  assert.ok(mover.walking);assert.deepEqual(point(mover),at);
  if(expired){assert.deepEqual(mover.destination,prior);assert.notEqual(mover.route,route);}
  else{assert.equal(mover.destination,dest);assert.equal(mover.route,route);}
  step(life);assert.ok(gap(mover,mover.destination)<gap(at,mover.destination));canStep(mover,at);
 }
});

test('if the other resident leaves during a chat, resume the original activity, not the stale approach',()=>{
 const {life,mover,peer,leave,prior}=publicApproach(),at=point(mover);
 life.meet(mover.id);leave();active(life,1);
 assert.equal(peer.plan.meetingId,'appointment');assert.ok(peer.walking);
 assert.equal(life.release(mover.id),'replanned');
 assert.deepEqual(point(mover),at);assert.deepEqual(mover.destination,prior);
 step(life);assert.ok(gap(mover,prior)<gap(at,prior));canStep(mover,at);
});

test('a held worker stays at the same real station; if its fixture disappeared, they walk to another valid station without completing the old action',()=>{
 const life=start(['tao'],758),n=life.get('tao'),m=createInteriorMotion({layoutResidents:layoutInteriorResidents});
 const room=createInteriorRoom({id:'salle-test',floorCount:8,venueIds:['cantine'],apartmentIds:[]},{type:'venue',venueId:'cantine'});
 const sample=(r=room,dt=.1)=>m.update({room:r,residents:[n],dt})[0];
 const station=sample(),at=point(station);assert.ok(station.activityStationId);
 life.meet(n.id);active(life,2);
 assert.deepEqual(point(sample()),at);
 const reduced={...room,activityStations:room.activityStations.filter(s=>s.id!==station.activityStationId)};
 assert.deepEqual(point(sample(reduced)),at);
 assert.equal(life.release(n.id),'resumed','same plan, but the real room validates its station again');
 let arrived,previous=station;
 for(let i=0;i<240;i++){
  const a=sample(reduced);
  assert.ok(gap(a,previous)<=INDOOR_WALK_PACE*.1+1e-6);
  previous=a;
  if(a.motionPhase==='active'){arrived=a;break;}
 }
 assert.ok(arrived&&arrived.activityStationId);
 assert.notEqual(arrived.activityStationId,station.activityStationId);
 assert.ok(gap(arrived,at)>.35);
});


test('a voluntary indoor request is suspended when the venue closes, reopens only while valid, and cannot witness a closed arrival',()=>{
 let opened=false;
 const life=start(['hugo'],860),n=life.get('hugo'),base=n.plan.key;
 const directions=createResidentDirections({residents:life.residents,isVenueOpen:v=>v!=='cafe'||opened});
 life.installResidentDirections((actor,prior,m)=>directions.plan(actor,prior,m));
 const ask=()=>directions.ask(n,'away',{minute:life.minute,view:{kind:'room'},near:true,chooseVenue:()=> 'cafe'});
 assert.deepEqual(ask(),{ok:false,reason:'closed'});
 opened=true;const {ok,row}=ask();assert.ok(ok);
 life.replanResident(n.id);assert.equal(n.plan.key,directions.key(row));step(life);
 life.meet(n.id);opened=false;active(life,1);const at=point(n);
 assert.equal(life.release(n.id),'replanned');assert.deepEqual(point(n),at);assert.equal(n.plan.key,base);
 const pending={...n,plan:{key:directions.key(row)},route:[],walking:false};
 assert.equal(directions.witness(pending,{kind:'room',loc:{venueId:'cafe'}},life.minute),null);
 assert.equal(directions.get(n.id).arrived,null);
 opened=true;const before=point(n);step(life);
 assert.equal(n.plan.key,directions.key(row));canStep(n,before);
 opened=false;life.alignClock(881);opened=true;step(life);
 assert.equal(n.plan.key,base);
});

test('a pressing private need preempts a voluntary request but does not delete the still valid detour',()=>{
 const life=start(['hugo'],860),n=life.get('hugo');
 const directions=createResidentDirections({residents:life.residents});
 life.installResidentDirections((actor,base,m)=>directions.plan(actor,base,m));
 const {ok,row}=directions.ask(n,'away',{minute:life.minute,view:{kind:'street'},near:true,safePoint:()=>({x:5.7,z:-38})});
 assert.ok(ok);const key=directions.key(row);
 life.replanResident(n.id);assert.equal(n.plan.key,key);step(life);
 life.meet(n.id);const at=point(n);n.toilet=95;
 assert.equal(life.release(n.id),'replanned');assert.deepEqual(point(n),at);
 assert.equal(n.plan.stage,'urgent-break');assert.equal(directions.get(n.id).arrived,null);
 n.toilet=55;const before=point(n);step(life);
 assert.equal(n.plan.key,key);assert.ok(n.walking);canStep(n,before);
});
