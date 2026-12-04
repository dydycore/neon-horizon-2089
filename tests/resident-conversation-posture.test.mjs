import test from 'node:test';
import assert from 'node:assert/strict';
import {characters} from '../characters.mjs';
import {residentActivityPose,residentMesh} from '../public/visuals.js';
import {residentCostume,residentCostumeRender} from '../public/resident-costumes.js';

test('all 50 residents use the talk and listen postures without stepping away or changing outfit',async()=>{
 const base={motionPhase:'active',activityPose:'idle',route:[],plan:{kind:'social'}};
 for(const [index,n] of characters.entries()){
  const design=residentCostume(n.id);
  await design?.ready();
  const model={...n,...base,...residentCostumeRender(n.id),height:design?.height??n.height,profile:{index}};
  const talking={...model,conversationGesture:'talk'};
  const listening={...model,conversationGesture:'listen'};
  const a=residentActivityPose(talking,2.7),b=residentActivityPose(listening,2.7);
  assert.equal(a.kind,'idle',n.id);assert.equal(b.kind,'idle',n.id);
  assert.deepEqual(a.legs.map(v=>v.foot),b.legs.map(v=>v.foot),n.id);
  assert.notDeepEqual(a.hands,b.hands,n.id);
  assert.notEqual(a.torsoYaw,b.torsoYaw,n.id);
  assert.equal(a.prop,null);assert.equal(b.prop,null);
  for(const subject of [talking,listening]){
   const near=residentMesh(subject,2.7,2),far=residentMesh(subject,2.7,0);
   assert.deepEqual(near.body,far.body,n.id+' has the same rig at a distance');
   assert.ok(near.body.every(Number.isFinite),n.id);
  }
 }
});
test('reduced-motion listeners stay still standing and seated, and regular gestures stay subtle',()=>{
 const n={...characters[0],conversationGesture:'listen',motionPhase:'active',seatHeight:.57,reduceMotion:true};
 for(const activityPose of ['idle','sit-social']){
  const p={...n,activityPose};
  const x=residentActivityPose(p,1),y=residentActivityPose(p,30);
  assert.deepEqual(x.hands,y.hands);
  assert.deepEqual(x.arms,y.arms);
  assert.equal(x.headYaw,0);assert.equal(y.torsoYaw,0);
  const normal=residentActivityPose({...p,reduceMotion:false},1);
  assert.ok(Math.abs(normal.torsoYaw)<.12);
 }
});
test('leaving a conversation does not keep the social turn over the first walk step',()=>{
 for(const n of characters){
  const walk={...n,walking:true,gaitPhase:.2,gaitStride:.33,gaitStepLength:.45,motionPhase:'moving'};
  const moving=residentActivityPose(walk,2.7);
  const staleGesture=residentActivityPose({...walk,conversationGesture:'listen'},2.7);
  assert.equal(moving.kind,'walk');
  assert.deepEqual(staleGesture,moving,n.id);
  assert.ok(moving.legs.some(({foot})=>Math.abs(foot[2])>.01),n.id);
 }
});
