import test from 'node:test';
import assert from 'node:assert/strict';
import {residentActivityPose,residentMesh} from '../public/visuals.js';
import {createExactMeshCache} from '../public/resident-pose-cache.js';

const resident=(id='iris',index=1,patch={})=>({id,profile:{index},height:1,skin:index,walking:false,plan:{kind:'leisure',label:'Regarde la rue'},...patch});
test('standing idle has person-specific hand, weight and face movement without footsteps or new props',()=>{
 const a=resident('iris',1,{personality:'réservée'}), b=resident('elio',4,{personality:'extraverti'});
 const snapshots=n=>Array.from({length:48},(_,t)=>residentActivityPose(n,t*.5));
 const x=snapshots(a),y=snapshots(b);
 assert.ok(x.every(v=>v.kind==='idle'&&v.prop===null&&!v.seated));
 assert.ok(x.every(v=>Math.abs(v.headYaw)<.2));
 assert.ok(Math.max(...y.map(v=>Math.abs(v.headYaw)))>Math.max(...x.map(v=>Math.abs(v.headYaw))));
 assert.ok(new Set(x.map(v=>JSON.stringify(v.hands))).size>10);
 assert.ok(new Set(x.map(v=>JSON.stringify(v.legs.map(l=>l.hip)))).size>10);
 assert.ok(x.every(v=>JSON.stringify(v.legs.map(l=>l.foot))===JSON.stringify(x[0].legs.map(l=>l.foot))));
});
test('queued and passing residents have no imagined meal or task while station poses still win',()=>{
 for (const kind of ['meal','work']){
  const waiting=resident('nami',2,{motionQueued:true,streetTransitionPhase:'entering',plan:{kind}});
  const p=residentActivityPose(waiting,2);
  assert.equal(p.kind,'idle');assert.equal(p.prop,null);assert.equal(p.seated,false);assert.notEqual(p.headYaw,0);
  const inside=residentActivityPose({...waiting,motionQueued:false,motionPhase:'active',streetTransitionPhase:undefined,activityPose:'garden-tend',activityStationId:'planter'},2);
  assert.equal(inside.prop,'garden-trowel');
 }
});
test('neutral idle never claims a seat; real bench pose and accessibility are respected',()=>{
 const a=resident('iris',1);
 assert.equal(residentActivityPose(a,8).seated,false);
 const seated={...a,activityPose:'sit-social',seatHeight:.48,seatId:'garden-seat'};
 assert.equal(residentActivityPose(seated,8).seated,true);
 assert.equal(residentActivityPose(seated,8).prop,null);
 for(const subject of [a,seated]){
  const reduced={...subject,reduceMotion:true};
  const pose=residentActivityPose(reduced,2),later=residentActivityPose(reduced,7);
  assert.equal(pose.headYaw,0);
  assert.equal(pose.bob,later.bob);assert.deepEqual(pose.hands,later.hands);
 }
});
test('motion-only improvements reuse body geometry and do not add vertices to idle or waiting',()=>{
 const a=resident(),paused=[residentMesh(a,5),residentMesh(a,5)],moving=residentMesh(a,10);
 assert.equal(paused[0].body,moving.body);
 assert.deepEqual(paused[0].limbs,paused[1].limbs);
 assert.equal(paused[0].limbs.length,moving.limbs.length);
 assert.notEqual(paused[0].headYaw,moving.headYaw);
});

test('visual gesture adapter changes quiet gaze, not the verified role or the cache identity semantics',()=>{
 const waiting=resident('iris',1,{visibleGesture:'wait'}),survey={...waiting,visibleGesture:'survey'};
 const one=residentActivityPose(waiting,8),two=residentActivityPose(survey,8);
 const cache=createExactMeshCache(residentMesh);
 const a=cache.mesh(waiting,8),b=cache.mesh(survey,8);
 assert.equal(a.headYaw,one.headYaw);assert.equal(b.headYaw,two.headYaw);
 assert.equal(cache.mesh(survey,8),b);assert.equal(cache.stats.misses,2);
 assert.ok(Math.abs(two.headYaw)>Math.abs(one.headYaw));assert.equal(two.kind,'idle');assert.equal(two.prop,null);
 const realSeat={...survey,activityPose:'sit-social',seatHeight:.48,seatId:'garden-seat'};
 assert.equal(residentActivityPose(realSeat,8).seated,true);
});
