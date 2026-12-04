import test from 'node:test';
import assert from 'node:assert/strict';
import {createExactMeshCache,samplePoseTime} from '../public/resident-pose-cache.js';
import {residentMesh} from '../public/visuals.js';

const resident=()=>({
 id:'pose-cache-audit',profile:{index:3,work:'atelier'},style:1,age:45,skin:2,
 color:[.3,.8,.7],height:1,walking:false,held:false,activityPose:'idle',
 seatHeight:.5,workHeight:1.12,conversationGesture:null,
 plan:{kind:'leisure',label:'Dessine les façades'},route:[],motionQueued:false,
 streetTransitionPhase:null,motionPhase:'active',activityStationId:null
});

test('a frozen exact pose reuses its mesh across disposable copies without changing inputs',()=>{
 const cache=createExactMeshCache(residentMesh),n=resident(),before=structuredClone(n),first=cache.mesh(n,1.2,2);
 for(let i=0;i<100;i++)assert.equal(cache.mesh(structuredClone(n),1.2,2),first);
 assert.deepEqual(n,before);assert.deepEqual(first,residentMesh(n,1.2,2));
 assert.deepEqual(cache.stats,{hits:100,misses:1,size:1,capacity:64});
});

test('every consumed visual input invalidates even when the resident, plan and color objects are mutated in place',()=>{
 const changes=[
  ['profile index',n=>n.profile.index++],['profession',n=>n.profile.work='cafe'],
  ['style',n=>n.style++],['age',n=>n.age++],['skin',n=>n.skin++],
  ...[0,1,2].map(i=>['color '+i,n=>n.color[i]+=.1]),
  ['height',n=>n.height=.9],['walking',n=>n.walking=true],['held',n=>n.held=true],
  ['activity pose',n=>n.activityPose='sit-read'],['seat height',n=>n.seatHeight=.7],
  ['work height',n=>n.workHeight=1.4],['gesture',n=>n.conversationGesture='talk'],
  ['plan kind',n=>n.plan.kind='work'],['plan label',n=>n.plan.label='Observe les pollinisateurs'],
  ['route length',n=>n.route.push({x:1,z:2})],['queued',n=>n.motionQueued=true],
  ['street phase',n=>n.streetTransitionPhase='entering'],['motion phase',n=>n.motionPhase='arriving'],
  ['station',n=>n.activityStationId='seat-test']
 ];
 for(const [label,change]of changes){
  const cache=createExactMeshCache(residentMesh),n=resident(),first=cache.mesh(n,1,1);
  change(n);const before=structuredClone(n),next=cache.mesh(n,1,1);
  assert.notEqual(next,first,label);assert.deepEqual(next,residentMesh(n,1,1),label);
  assert.deepEqual(n,before,label+' stays unchanged by evaluation');
 }
});

test('exact time, detail and resident identity invalidate independently',()=>{
 const cache=createExactMeshCache(residentMesh),n=resident(),first=cache.mesh(n,1,1);
 assert.notEqual(cache.mesh(n,1.001,1),first);
 assert.notEqual(cache.mesh(n,1,0),first);
 assert.notEqual(cache.mesh({...n,id:'another-resident'},1,1),first);
 for(const detail of [0,1,2])assert.deepEqual(cache.mesh(n,2,detail),residentMesh(n,2,detail));
});

test('world coordinates and orientation are neither cached nor quantized with the local pose',()=>{
 const cache=createExactMeshCache(residentMesh),n=resident(),first=cache.mesh(n,1,1);
 for(let i=0;i<30;i++){
  n.x=i*.0137;n.z=-i*.0173;n.heading=i*.0029;
  const expected={x:n.x,z:n.z,heading:n.heading};
  assert.equal(cache.mesh(n,1,1),first);
  assert.deepEqual({x:n.x,z:n.z,heading:n.heading},expected);
 }
 assert.deepEqual(first,residentMesh(n,1,1));
});

test('entries are bounded to 64, retained for all 50 residents and clearable',()=>{
 const cache=createExactMeshCache(residentMesh),n=resident(),first=[];
 for(let i=0;i<50;i++)first.push(cache.mesh({...n,id:'resident-'+i},1,0));
 for(let i=0;i<50;i++)assert.equal(cache.mesh({...n,id:'resident-'+i},1,0),first[i]);
 for(let i=50;i<90;i++)cache.mesh({...n,id:'resident-'+i},1,0);
 assert.equal(cache.stats.size,64);
 assert.notEqual(cache.mesh({...n,id:'resident-0'},1,0),first[0],'old entries are evicted');
 assert.equal(createExactMeshCache(residentMesh,10000).stats.capacity,64);
 cache.clear();assert.deepEqual(cache.stats,{hits:0,misses:0,size:0,capacity:64});
 assert.throws(()=>createExactMeshCache(null),TypeError);
});

test('Detailed and unrestricted Auto preserve exact pose times',()=>{
 for(const time of [0,.0001,.023,1.234,123.123]){
  assert.equal(samplePoseTime(time,{mode:'high',tier:3,animationHz:15}),time);
  assert.equal(samplePoseTime(time,{mode:'auto',tier:0,animationHz:15}),time);
  assert.equal(samplePoseTime(time),time);
 }
 for(const time of [NaN,Infinity,-1])assert.ok(Object.is(samplePoseTime(time,{mode:'eco'}),time));
 assert.equal(samplePoseTime(Number.MAX_VALUE,{mode:'eco'}),Number.MAX_VALUE);
});

test('reduced pose cadence never evaluates a future time and remains bounded at normal and 4x speed',()=>{
 for(const speed of [1,4])for(const hz of [15,20,24]){
  const samples=new Set();
  for(let i=0;i<600;i++){
   const time=i/600*speed,sampled=samplePoseTime(time,{mode:'eco',animationHz:hz,speed});samples.add(sampled);
   assert.ok(sampled<=time);assert.ok(time-sampled<speed/hz+1e-12);
  }
  assert.ok(samples.size<=hz,'local evaluations follow the real-time cadence');
 }
 for(const animationHz of [0,1,1000,NaN])assert.ok(Number.isFinite(samplePoseTime(1.234,{mode:'eco',animationHz})));
});

test('sampled cache equals the exact renderer at each sampled time, including an activity change within one sample',()=>{
 const cache=createExactMeshCache(residentMesh),n=resident();
 for(let i=0;i<90;i++){
  if(i===31)n.activityPose='sit-read';
  if(i===32){n.activityPose='repair';n.plan.kind='work';}
  const before=structuredClone(n),time=i/60,sampled=samplePoseTime(time,{mode:'auto',tier:3,animationHz:20});
  assert.deepEqual(cache.mesh(n,sampled,1),residentMesh(n,sampled,1));assert.deepEqual(n,before);
 }
 assert.ok(cache.stats.hits>0);assert.ok(cache.stats.misses<90);
});
