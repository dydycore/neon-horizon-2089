import test from 'node:test';
import assert from 'node:assert/strict';
import {residentActivityPose,residentMesh} from '../public/visuals.js';

const subject={id:'nami',profile:{index:12},skin:3,height:1,walking:false,plan:{kind:'leisure',label:'Fait une pause'},streetTransitionPhase:'street'};
const pose=(activityPose,t,extra={})=>residentActivityPose({...subject,activityPose,...extra},t);
const frames=kind=>Array.from({length:32},(_,i)=>pose(kind,i/16));
test('the verified button is required and walking, queues and conversation win over leisure',()=>{
 assert.equal(pose(undefined,1).prop,null);
 for(const kind of ['play-ball','jump-rope','dance','stretch'])for(const patch of [
  {walking:true},{held:true},{conversationGesture:'talk'},{motionQueued:true},{motionPhase:'arriving'},{route:[{x:0,z:1}]}
 ]){
  const result=pose(kind,1,patch);assert.notEqual(result.kind,kind);assert.equal(result.prop,null);
 }
});
test('ball bounces and rope passes under a matched hop, using bounded prop positions',()=>{
 const ball=frames('play-ball'),rope=frames('jump-rope');
 assert.ok(ball.every(f=>f.prop==='play-ball'&&f.playBall[1]>=.103&&Math.hypot(f.playBall[0],f.playBall[2])<.60));
 assert.ok(Math.min(...ball.map(f=>f.playBall[1]))<.16);
 assert.ok(Math.max(...ball.map(f=>f.playBall[1]))>.96);
 assert.ok(rope.every(f=>f.prop==='jump-rope'&&f.ropeCenter.y>=.035&&Math.abs(f.ropeCenter.z)<=1.1));
 assert.ok(rope.some(f=>f.ropeCenter.y<.16&&f.legs.every(l=>l.foot[1]>.18)));
});
test('dance and stretches use local feet or limbs without touching objects, moving coordinates or claiming a seat',()=>{
 for(const kind of ['dance','stretch']){
  const list=frames(kind);
  assert.ok(list.every(f=>f.prop===null&&!f.seated));
  assert.notDeepEqual(list[0].hands,list[8].hands);
 }
 assert.ok(frames('dance').some(f=>f.legs.some(l=>l.foot[1]>.13)));
 assert.ok(frames('stretch').every(f=>f.legs.every(l=>l.foot[1]===.095)));
});
test('motion-reduced poses are static and reuse character geometry with small economy props',()=>{
 const staticParts=f=>[f.hands,f.arms,f.legs,f.headYaw,f.bob,f.playBall,f.ropeCenter];
 for(const kind of ['play-ball','jump-rope','dance','stretch']){
  assert.deepEqual(staticParts(pose(kind,4,{reduceMotion:true})),staticParts(pose(kind,20,{reduceMotion:true})));
  const geometry=residentMesh({...subject,activityPose:kind},1,0),idle=residentMesh(subject,1,0);
  assert.equal(geometry.body,idle.body);
  assert.ok((geometry.limbs.length-idle.limbs.length)/10<430,'economy LOD bounds the prop to fewer than 430 vertices');
 }
});
