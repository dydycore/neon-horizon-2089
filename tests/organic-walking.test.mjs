import test from 'node:test';
import assert from 'node:assert/strict';
import {createResidentOrientations,createWalkKinematics,noteWalkingDistance,roundWalkCorner,walkingBudget,walkPoseFields,WALK_SETTLE_SECONDS} from '../public/presentation.js';
import {createStreetTransitions} from '../public/street-transitions.js';
import {createInteriorMotion,INDOOR_WALK_PACE} from '../public/interior-motion.js';
import {residentActivityPose,residentMesh} from '../public/visuals.js';
import {createExactMeshCache} from '../public/resident-pose-cache.js';
import {characters} from '../characters.mjs';
import {createLifeSimulation,pedestrianSpeed} from '../simulation.mjs';
import {REAL_GAME_MINUTES_PER_SECOND,advanceSessionGame} from '../public/real-game-clock.js';

const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
test('a spacious right angle rounds without moving the destination; a blocked chord leaves the original route',()=>{
 const at={x:-.38,z:0},destination={x:0,z:.93};
 const make=()=>[{x:0,z:0},destination];
 const path=make(),sweeps=[];
 assert.equal(roundWalkCorner(at,path,(from,to)=>{sweeps.push([from,to]);return true;}),true);
 assert.equal(path.length,5);assert.equal(path.at(-1),destination);
 assert.ok(path.slice(0,3).every(p=>p.x<0&&p.z>0));
 assert.equal(sweeps.length,5);
 const blocked=make(),original=structuredClone(blocked);
 assert.equal(roundWalkCorner(at,blocked,(from,to)=>to.x>=0||to.z<=0),false);
 assert.deepEqual(blocked,original);
 assert.equal(roundWalkCorner(at,Object.freeze(make()),()=>true),false);
});
test('starts gently, brakes before close targets, stays inside pace budget and stops stepping without displacement',()=>{
 const at={x:0,z:0},road=[{x:0,z:12}],state=createWalkKinematics();
 const distances=Array.from({length:15},()=>walkingBudget(state,at,road,.05,1.22));
 assert.ok(distances[0]>0&&distances[0]<.02);
 assert.ok(distances.slice(0,6).every((n,i,a)=>i===0||n>a[i-1]));assert.ok(Math.abs(distances.at(-1)-.061)<1e-9);
 const ending=[{x:0,z:.04}];const brake=walkingBudget(state,at,ending,.05,1.22);
 assert.ok(brake<distances.at(-1));
 noteWalkingDistance(state,distances.at(-1),.05,1);const phase=state.phase,meters=state.stepMeters;assert.ok(phase>0&&state.amplitude>0);
 for(let i=0;i<30;i++)noteWalkingDistance(state,0,.05,1);
 assert.equal(state.phase,phase);assert.equal(state.stepMeters,meters);assert.equal(state.amplitude,0);assert.equal(state.speed,0);
});
test('head/body orientation starts and ends the ninety degree turn gradually',()=>{
 const yaw=createResidentOrientations();yaw.resolve('actor',0,1/60);
 const angles=Array.from({length:61},()=>yaw.resolve('actor',Math.PI/2,1/60));
 const increments=angles.map((a,i)=>a-(angles[i-1]||0));
 assert.ok(increments[0]<.03);assert.ok(increments[4]>increments[0]);assert.ok(Math.max(...increments)<.12);
 assert.ok(Math.abs(angles.at(-1)-Math.PI/2)<.001);
 assert.equal(yaw.resolve('actor',-2,0),angles.at(-1),'paused sample holds its orientation');
});
test('distance-driven pose plants one foot and softens stride at slow pace, without cache churn in Eco',()=>{
 const n={id:'walking',walking:true,profile:{index:0},height:1,plan:{kind:'leisure'},motionPhase:'street'};
 for(let i=0;i<51;i++){
  const gaitPhase=i/50*Math.PI*2,slow=residentActivityPose({...n,gaitPhase,gaitStride:.28},2),brisk=residentActivityPose({...n,gaitPhase,gaitStride:1},19);
  assert.ok(slow.legs.some(leg=>Math.abs(leg.foot[1]-.095)<1e-8));
  assert.ok(brisk.legs.some(leg=>Math.abs(leg.foot[1]-.095)<1e-8));
  for(let leg=0;leg<2;leg++)assert.ok(Math.abs(slow.legs[leg].foot[2])<=Math.abs(brisk.legs[leg].foot[2])+1e-9);
 }
 const c=createExactMeshCache(residentMesh),a={...n,gaitPhase:1,gaitStride:.8},b={...a,gaitPhase:2,gaitStride:.9};
 assert.notEqual(c.mesh(a,2,0),c.mesh(b,2,0));
 assert.equal(c.mesh(a,2,0,{sampleGait:true}),c.mesh(b,2,0,{sampleGait:true}));
 assert.notEqual(c.mesh(b,2.1,0,{sampleGait:true}),c.mesh(b,2,0,{sampleGait:true}));
});
test('a real-clock walker traverses more ground and cadence follows distance without added reduced-motion bounce',t=>{
 const city=createLifeSimulation(characters.filter(n=>n.id==='rio'),null,0,{startMinute:13*60,
  openAvenue:true,pocketVisits:true,minutesPerSecond:REAL_GAME_MINUTES_PER_SECOND,offlineCatchUp:false,hasSkate:()=>true});
 const n=city.get('rio'),road=createStreetTransitions({catalog:{buildings:[]}});
 let previous=road.update({residents:[n]})[0],walked=0,sampledTime=0;
 for(let i=0;i<160;i++){
  advanceSessionGame(city,.05);
  const shown=road.update({residents:[n],dt:.05})[0];
  if(i>=40){
   assert.equal(shown.walking,true);
   assert.ok(gap(shown,previous)<=2.1*.05+1e-8);
   walked+=gap(shown,previous);sampledTime+=.05;
  }
  previous=shown;
 }
 const pace=walked/sampledTime,previousPace=pedestrianSpeed('rio');
 assert.ok(pace>=previousPace*1.10&&pace<=previousPace*1.18,JSON.stringify({pace,previousPace}));
 const gait=residentActivityPose({...previous,walking:true,gaitStride:1.2,gaitPhase:.5},1);
 const reduced=residentActivityPose({...previous,walking:true,reduceMotion:true,gaitStride:1.2,gaitPhase:.5},1);
 assert.equal(reduced.bob,0);assert.notEqual(gait.bob,0);
 assert.ok(reduced.legs.some((leg,i)=>Math.abs(leg.foot[2])<Math.abs(gait.legs[i].foot[2])));
 function steps(speed){
  const s=createWalkKinematics();let progress=0;
  for(let i=0;i<100;i++){
   const before=s.phase;noteWalkingDistance(s,speed*.05,.05,1);
   progress+=(s.phase-before+2*Math.PI)%(2*Math.PI);
  }
  return progress/Math.PI;
 }
 assert.ok(steps(pace)>steps(previousPace)+1);
 const x=n.x,z=n.z,phase=previous.gaitPhase;
 city.paused=true;advanceSessionGame(city,.2);
 const paused=road.update({residents:[n],paused:true,dt:.2})[0];
 assert.equal(n.x,x);assert.equal(n.z,z);assert.equal(paused.gaitPhase,phase);assert.equal(paused.walking,false);
 t.diagnostic(JSON.stringify({oldCanonicalMps:previousPace,newMeasuredPresentedMps:pace,oldSteps5s:steps(previousPace),newSteps5s:steps(pace)}));
});
test('through an exact real doorway in both engines, steps stay tied to measured motion and survive no save fields',()=>{
 const building={id:'cafe',x:10,z:0,w:6,d:10,door:{x:6.35,z:0,yaw:Math.PI/2}};
 const person=Object.freeze({id:'one',x:0,z:-4,height:1,heading:0,walking:false,route:Object.freeze([]),plan:Object.freeze({key:'shift',kind:'work',place:'cafe'})});
 const street=createStreetTransitions({catalog:{buildings:[building]}});
 const room={id:'room',width:14,depth:16,exit:{x:0,z:6},colliders:[{x:0,z:2,w:4,d:.8}],activityStations:[]};
 const layout=people=>people.map(p=>({...p,x:0,z:-4,heading:0,activityPose:'work'}));
 const inside=createInteriorMotion({layoutResidents:layout});
 const location={buildingId:'cafe',type:'venue',venueId:'cafe'};
 let before=street.update({residents:[person]})[0],walked=0;
 for(let i=0;i<260;i++){
  const next=street.update({residents:[person],locations:{one:location},dt:.05})[0];
  if(!next)break;
  assert.ok(gap(before,next)<=.07751);
  assert.ok(next.gaitDistance+1e-8>=before.gaitDistance+gap(before,next));
  walked+=gap(before,next);before=next;
 }
 assert.equal(street.phase('one'),'inside');assert.ok(walked>5);assert.ok(gap(before,building.door)<.05);
 inside.update({room,residents:[]});
 let next=inside.update({room,residents:[person],arrivingIds:['one']})[0];
 assert.equal(gap(next,room.exit),0);assert.equal(next.gaitDistance,0);
 for(let i=0;i<550&&next.motionPhase!=='active';i++){
  const prev=next;next=inside.update({room,residents:[person],dt:.05})[0];
  assert.ok(gap(prev,next)<=INDOOR_WALK_PACE*.05+1e-5);
  assert.ok(next.gaitDistance+1e-8>=prev.gaitDistance+gap(prev,next));
 }
 assert.equal(next.motionPhase,'active');assert.ok(next.gaitDistance>10.1);assert.equal('gaitDistance' in person,false);
});


test('measured support cancels forward motion at indoor and avenue pace',t=>{
 const errors=[];
 const render=n=>residentActivityPose({id:'walk-balance',profile:{index:5},height:1,walking:true,plan:{kind:'leisure'},motionPhase:'street',...n},4);
 for(const speed of [.43,.88,1.25,1.65]){
  const k=createWalkKinematics(),dt=1/120;
  for(let i=0;i<240;i++)noteWalkingDistance(k,speed*dt,dt,1);
  let previous=null,before=null,oldPeak=0,newPeak=0,count=0;
  for(let i=0;i<360;i++){
   noteWalkingDistance(k,speed*dt,dt,1);
   const fields=walkPoseFields(k),now=render(fields),old=render({...fields,gaitStepLength:undefined});
   for(let j=0;j<2;j++)if(previous&&previous.legs[j].foot[1]===.095&&now.legs[j].foot[1]===.095){
    newPeak=Math.max(newPeak,Math.abs(speed*dt+now.legs[j].foot[2]-previous.legs[j].foot[2]));
    oldPeak=Math.max(oldPeak,Math.abs(speed*dt+old.legs[j].foot[2]-before.legs[j].foot[2]));
    count++;
   }
   previous=now;before=old;
  }
  assert.ok(count>120&&oldPeak>.00035);
  assert.ok(newPeak<.000001,JSON.stringify({speed,newPeak,oldPeak}));
  const steady=walkPoseFields(k);
  for(let i=0;i<60;i++)noteWalkingDistance(k,0,dt,1);
  assert.equal(k.amplitude,0);assert.equal(k.phase,steady.gaitPhase);
  const stopped=render({...walkPoseFields(k),walking:false});
  assert.ok(stopped.legs.every(leg=>leg.foot[1]===.095&&leg.foot[2]===0));
  const normal=render({...steady,gaitPhase:.25}),reduced=render({...steady,gaitPhase:.25,reduceMotion:true});
  assert.equal(reduced.bob,0);assert.ok(Math.abs(reduced.legs[0].foot[2])<Math.abs(normal.legs[0].foot[2]));
  errors.push({speed,oldMmPerFrame:Math.round(oldPeak*10000)/10,newMmPerFrame:Math.round(newPeak*10000)/10});
 }
 t.diagnostic(JSON.stringify(errors));
});

test('the final step finishes over 300 ms without a snap, motion after arrival or a wrong activity pose',t=>{
 const dt=1/120, actor={id:'arriving',profile:{index:3},height:1,motionPhase:'settling',plan:{kind:'leisure'}};
 const distances=[];
 for(const phase of [.17,1.52,2.98,4.23,5.77]){
  const k=createWalkKinematics();
  for(let i=0;i<100;i++)noteWalkingDistance(k,.85*dt,dt,1);
  k.phase=phase;
  const root=walkPoseFields(k).gaitDistance;
  let previous=residentActivityPose({...actor,walking:true,...walkPoseFields(k)},3);
  let max=0,usedLift=false;
  for(let i=1;i<=40;i++){
   noteWalkingDistance(k,0,dt,1);
   const data=walkPoseFields(k),p=residentActivityPose({...actor,walking:false,...data},3+i*dt);
   assert.equal(data.gaitDistance,root);
   assert.equal(data.gaitPhase,phase);
   max=Math.max(max,...p.legs.map((leg,j)=>Math.hypot(leg.foot[2]-previous.legs[j].foot[2],leg.foot[1]-previous.legs[j].foot[1])));
   if(i<25)usedLift||=p.legs.some(l=>l.foot[1]>.096);
   if(i*dt>=WALK_SETTLE_SECONDS)assert.ok(p.legs.every(l=>l.foot[1]===.095&&l.foot[2]===0));
   if(i===7){
    const low=residentActivityPose({...actor,...data,reduceMotion:true},3);
    assert.ok(low.legs.every(l=>l.foot[1]===.095));
    const seated=residentActivityPose({...actor,...data,activityPose:'sit-read'},3);
    assert.equal(seated.prop,'book');assert.ok(seated.seated);
   }
   previous=p;
  }
  assert.ok(max<.026&&usedLift,JSON.stringify({phase,max,usedLift}));
  distances.push({phase,maxStepMm:+(max*1000).toFixed(1)});
 }
 t.diagnostic(JSON.stringify(distances));
});
