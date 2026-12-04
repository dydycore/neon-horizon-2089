import test from 'node:test';
import assert from 'node:assert/strict';
import {residentActivityPose,residentMesh} from '../public/visuals.js';

const n={id:'rio',height:1,skin:2,profile:{index:23},x:7,z:8,plan:{kind:'leisure'},motionPhase:'street',activityPose:'practice-skate'};
test('verified skate pose balances with planted feet on a stationary board',()=>{
 const start=residentActivityPose(n,.3),end=residentActivityPose(n,1.4);
 assert.equal(start.prop,'skateboard');assert.equal(start.seated,false);
 assert.deepEqual(start.legs.map(l=>l.foot),end.legs.map(l=>l.foot));
 assert.ok(start.legs.every(l=>l.foot[1]===.177));
 assert.notDeepEqual(start.legs.map(l=>l.hip),end.legs.map(l=>l.hip));
 assert.notDeepEqual(start.hands,end.hands);
 const board=residentMesh(n,.3,0),stationary=residentMesh({...n,activityPose:'idle'},.3,0);
 assert.equal(board.body,stationary.body);
 assert.ok((board.limbs.length-stationary.limbs.length)/10<450);
 assert.equal(n.x,7);assert.equal(n.z,8);
});

test('movement, a conversation or a queue immediately suppresses the skate prop; accessibility locks posture',()=>{
 for(const override of [{activityPose:undefined},{held:true},{walking:true},{motionQueued:true},{conversationGesture:'listen'},{streetTransitionPhase:'leaving'},{route:[{x:8,z:8}]}]){
  const p=residentActivityPose({...n,...override},2);
  assert.notEqual(p.kind,'practice-skate');assert.equal(p.prop,null);
 }
 const reduced={...n,reduceMotion:true};
 const a=residentActivityPose(reduced,.4),b=residentActivityPose(reduced,3);
 assert.deepEqual(a.legs,b.legs);assert.deepEqual(a.hands,b.hands);assert.equal(a.headYaw,0);
});
