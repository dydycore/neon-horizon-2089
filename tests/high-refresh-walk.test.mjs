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
import {presentWalkingResident} from '../public/presentation.js';
function trace(walkPaceScale,hz){
 const person={id:'one',x:0,z:-4,height:1,heading:Math.PI,walking:false,route:[],plan:{kind:'work',key:'shift',place:'cafe'}};
 const room={id:'test-corner',width:14,depth:16,exit:{x:0,z:6},colliders:[{x:0,z:2,w:4,d:.8}],activityStations:[]};
 const engine=createInteriorMotion({layoutResidents:people=>people.map(n=>({...n,x:0,z:-4,heading:0,activityPose:'work'}))});
 const yaw=createResidentOrientations(),dt=1/hz;
 engine.update({room,residents:[]});
 let last=null,lastActor=null,meters=0,phaseTurns=0,peakFootFrame=0,bothPlanted=0,end=null,settled=null,peak=0,headingTravel=0;
 for(let i=0;i<3600;i++){
  const [a]=engine.update({room,residents:[person],dt,walkPaceScale,...(i===0?{arrivingIds:['one']}:{})});
  assert.ok(a);
  const heading=yaw.resolve(a.id,a.heading,dt),pose=residentActivityPose(presentWalkingResident(a),i*dt);
  const feet=pose.legs.map(v=>{const [x,y,z]=v.foot;return {x:a.x+x*Math.cos(heading)+z*Math.sin(heading),z:a.z-x*Math.sin(heading)+z*Math.cos(heading),plant:Math.abs(y-.095)<1e-8};});
  if(lastActor){
   const d=gap(a,lastActor.a);
   assert.ok(d<=(INDOOR_WALK_PACE*walkPaceScale)*dt+1e-7);
   meters+=d;const phase=a.gaitPhase-lastActor.a.gaitPhase;if(a.walking){assert.ok(a.gaitDistance>=lastActor.a.gaitDistance);if(phase<-.005)phaseTurns++;}
   peak=Math.max(peak,d);headingTravel+=Math.abs(Math.atan2(Math.sin(heading-lastActor.heading),Math.cos(heading-lastActor.heading)));
  }
  if(last&&a.walking&&lastActor.a.walking)for(let k=0;k<2;k++)if(feet[k].plant&&last[k].plant){
   bothPlanted++;peakFootFrame=Math.max(peakFootFrame,gap(feet[k],last[k]));
  }
  if(!a.walking&&a.motionPhase==='settling'&&end===null)end=i*dt;
  if(a.motionPhase==='active'){settled=i*dt;assert.ok(pose.legs.every(l=>Math.abs(l.foot[2])<1e-6));break;}
  last=feet;lastActor={a,heading};
 }
 assert.ok(meters>10&&headingTravel>1.5&&phaseTurns>5&&bothPlanted>150&&settled>end,JSON.stringify({meters,headingTravel,phaseTurns,bothPlanted,settled,end,peakFootFrame}));
 return {hz,walkPaceScale,meters,end,settled,phaseTurns,bothPlanted,peakFootFrame,peak,headingTravel};
}
for(const hz of [30,60,120,144])test('indoor corner completes at '+hz+' fps, baseline and +10%',()=>{
 const base=trace(1,hz),faster=trace(1.1,hz);console.log(JSON.stringify({base,faster}));
 assert.ok(faster.end<base.end);
 assert.ok(Math.abs(faster.meters-base.meters)<.2);
 assert.ok(faster.peakFootFrame<base.peakFootFrame+.015);
});
