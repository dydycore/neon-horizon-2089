import test from 'node:test';
import assert from 'node:assert/strict';
import {residentActivityPose as pose, residentMesh as mesh} from '../public/visuals.js';

const actor = activityPose => ({id: 'daily-gesture', profile: {index: 0}, height: 1, walking: false, held: false, activityPose});
const distance = (a,b) => Math.hypot(...a.map((v,i)=>v-b[i]));
const kinds = ['eat','sit-eat','sit-drink','read','sit-read','repair','serve'];

test('daily handling is continuous, bounded, stationary and deterministic on supplied motion time',()=>{
 for(const kind of kinds){
  const n=actor(kind); let previous=pose(n,0);
  for(let i=1;i<=1200;i++){
   const current=pose(n,i/60);
   assert.deepEqual(current,pose(n,i/60));
   assert.deepEqual(current.legs.map(l=>l.foot),previous.legs.map(l=>l.foot),'station feet stay planted');
   for(let j=0;j<2;j++){
    assert.ok(distance(current.hands[j],previous.hands[j])<.012,`${kind}: no hand teleport`);
    assert.ok(current.hands[j].every(Number.isFinite));
    assert.ok(current.hands[j][2]>=.18&&current.hands[j][2]<=.61);
   }
   previous=current;
  }
  for(const detail of [0,1,2])assert.deepEqual(mesh(n,7,detail),mesh(n,7,detail),'paused caller time freezes props and body');
 }
});

test('meal and drink approach the lower face and rest between handling cycles',()=>{
 for(const kind of ['eat','sit-eat','sit-drink']){
  const n=actor(kind),raised=pose(n,Math.PI/2/.9),rest=pose(n,3*Math.PI/2/.9);
  assert.ok(raised.hands[1][1]-rest.hands[1][1]>.23);
  assert.ok(raised.hands[1][0]<.08,'hand moves inward toward mouth');
  assert.ok(Math.abs(raised.hands[1][1]-(1.5+raised.bob))<1e-8);
  const next=pose(n,3*Math.PI/2/.9+.08);
  assert.deepEqual(next.hands[1],rest.hands[1],'short lower dwell avoids perpetual stirring');
  assert.deepEqual(next.hands[0],rest.hands[0],'plate support is steady');
 }
});

test('repair tool tip stays over the held component without penetrating work surface',()=>{
 for(const height of [.8,1,1.2])for(const workHeight of [.85,1.12,1.4])for(let i=0;i<240;i++){
  const p=pose({...actor('repair'),height,workHeight},i/24),[left,right]=p.hands;
  const center=left[0]+.07,tip=right[1]-.22,top=p.workHeight+.025+.035/2;
  assert.ok(Math.abs(right[0]-center)<.09-.009,'shaft lies inside component width');
  assert.ok(Math.abs(right[2]-.59)<.065-.009,'shaft lies inside component depth');
  assert.ok(tip>=top&&tip-top<.025,'short screwdriver stroke clears component and bench');
 }
});

test('light ribbon contact follows the raised layer while service remains above the counter',()=>{
 for(let i=0;i<300;i++){
  const t=i/20,p=pose(actor('sit-read'),t),m=mesh(actor('sit-read'),t,1);
  // Find the raised light layer using its exact authored emissive color; keep wrist close to its edge.
  let pageTop=-Infinity;
  for(let j=0;j<m.limbs.length;j+=10)if(m.limbs[j+6]===.24&&m.limbs[j+7]===.84&&m.limbs[j+9]===.46)pageTop=Math.max(pageTop,m.limbs[j+1]);
  assert.ok(Math.abs(p.hands[1][1]-.027-pageTop)<1e-9);
  assert.equal(p.hands[1][0],.19);
  const serve=pose(actor('serve'),t);
  assert.ok(serve.hands[1][1]-.02>serve.workHeight,'cup bottom clears counter');
  assert.ok(serve.hands[1][2]>=.43&&serve.hands[1][2]<=.51);
 }
});

test('walk recovery lifts one foot while stance and stopped poses stay grounded',()=>{
 for(let i=0;i<180;i++){
  const t=i/60,p=pose({...actor('walk'),walking:true},t);
  assert.ok(p.legs.some(l=>l.foot[1]===.095),'one foot always contacts floor');
  for(const l of p.legs){
   assert.ok(l.foot[1]>=.095&&l.foot[1]<=.17500001);
   assert.ok(Math.abs(l.foot[2])<=.25);
   if(l.foot[1]>.096)assert.ok(Math.cos(t*7.4)*l.side>0,'lift occurs on forward recovery');
  }
  const held=pose({...actor('walk'),walking:true,held:true},t);
  assert.equal(held.kind,'idle');assert.equal(held.prop,null);
  assert.ok(held.legs.every(l=>l.foot[1]===.095&&Math.abs(l.foot[2])===0));
 }
 for(const kind of kinds)assert.equal(pose({...actor(kind),held:true},1).prop,null);
});

test('props keep static body caching and fixed bounded geometry at every detail',()=>{
 for(const kind of kinds)for(const detail of [0,1,2]){
  const n=actor(kind),a=mesh(n,0,detail),b=mesh(n,2,detail);
  assert.equal(a.body,b.body);assert.equal(a.limbs.length,b.limbs.length);
  assert.ok(a.body.length+a.limbs.length<33000);
  assert.ok(a.limbs.every(Number.isFinite));
 }
 const idle=mesh(actor('idle'),0,0),drink=mesh(actor('sit-drink'),0,0);
 assert.ok(drink.limbs.length>idle.limbs.length,'cup silhouette remains visible in software/economy LOD');
 for(const kind of ['sit-drink','serve'])assert.ok(mesh(actor(kind),0,0).limbs.length<=3720*1.1,'low-detail cup stays below 10% added dynamic geometry');
});

test('gesture size varies by personality, while gardening uses a moving tool and observation turns the head',()=>{
 const base={...actor('idle'),conversationGesture:'talk'};
 const quiet=pose({...base,personality:'Réservée et discrète'},.72);
 const social=pose({...base,personality:'Extravertie et expressive'},.72);
 assert.notDeepEqual(quiet.hands,social.hands);
 assert.ok(Math.max(...[.3,.72,1.2,1.6].map(t=>pose({...base,personality:'Extravertie'},t).hands[0][1]))>
  Math.max(...[.3,.72,1.2,1.6].map(t=>pose({...base,personality:'Réservée'},t).hands[0][1])));
 const work=actor('garden-tend'),a=pose(work,.5),b=pose(work,1.7);
 assert.equal(a.prop,'garden-trowel');assert.notDeepEqual(a.hands,b.hands);
 assert.equal(pose({...work,walking:true},1).prop,null);
 const park={...actor('sit-social'),seatHeight:.48};
 const m=mesh(park,.5,1),n=mesh(park,1.7,1);
 assert.equal(m.body,n.body);assert.ok(m.headStart>0&&m.headStart<m.body.length);
 assert.notEqual(m.headYaw,n.headYaw);
 assert.equal(pose({...park,reduceMotion:true},1.5).headYaw,0);
});
