import test from 'node:test';
import assert from 'node:assert/strict';
import {characters} from '../characters.mjs';
import {createLifeSimulation} from '../simulation.mjs';
import {residentMesh,residentActivityPose,renderBudget,clearVisualCache} from '../public/visuals.js';

const residents=()=>createLifeSimulation(characters).residents;
const floats=mesh=>mesh.body.length+mesh.limbs.length;
const positions=(array,predicate)=>{
 const result=[];
 for(let i=0;i<array.length;i+=10)if(predicate(array,i))result.push(...array.slice(i,i+3));
 return result;
};

test('all fifty residents have finite, bounded vertices at every LOD and activity',()=>{
 const population=residents();
 assert.equal(population.length,50);
 assert.equal(new Set(population.map(n=>n.id)).size,50);
 for(const n of population)for(const detail of [0,1,2])for(const kind of ['walk','work','meal']){
  const mesh=residentMesh({...n,walking:kind==='walk',plan:{kind}},1.7,detail);
  assert.ok(mesh.body instanceof Float32Array);
  assert.ok(mesh.body.length%30===0);
  assert.ok(mesh.limbs.length%30===0);
  assert.ok(floats(mesh)<31000,`${n.id}: ${detail}/${kind} exceeded the original vertex budget`);
  assert.ok(Number.isFinite(mesh.bob));
  for(const a of [mesh.body,mesh.limbs])for(let i=0;i<a.length;i++){
   assert.ok(Number.isFinite(a[i]),`${n.id} has a non-finite vertex`);
   if(i%10<3)assert.ok(Math.abs(a[i])<2.5);
   if(i%10>=6&&i%10<=8)assert.ok(a[i]>=0&&a[i]<=1);
   if(i%10===9)assert.ok(a[i]===0||a[i]===6||a[i]===22&&a===mesh.body&&i-9>=mesh.headStart&&detail===2||(a[i]>0&&a[i]<=.65));
  }
 }
});

test('smooth character geometry has unit normals, consistent winding and no zero-area triangles',()=>{
 for(const n of residents())for(const detail of [0,1,2]){
  const mesh=residentMesh(n,1.7,detail);
  for(const a of [mesh.body,mesh.limbs]){
   for(let i=0;i<a.length;i+=10)assert.ok(Math.abs(Math.hypot(a[i+3],a[i+4],a[i+5])-1)<1e-5,`${n.id}: non-unit normal`);
   for(let i=0;i<a.length;i+=30){
    const u=[0,1,2].map(k=>a[i+10+k]-a[i+k]),v=[0,1,2].map(k=>a[i+20+k]-a[i+k]);
    const cross=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
    assert.ok(Math.hypot(...cross)>1e-12,`${n.id}: zero-area triangle`);
    assert.ok(cross.reduce((s,x,k)=>s+x*a[i+3+k],0)>=-1e-10,`${n.id}: reversed surface`);
   }
  }
 }
});

test('every distance LOD saves geometry and a full population remains within memory budgets',()=>{
 let staticBytes=0,nearFloats=0,middleFloats=0,farFloats=0;
 for(const n of residents()){
  const near=residentMesh(n,1,2),middle=residentMesh(n,1,1),far=residentMesh(n,1,0);
  assert.ok(floats(far)<floats(middle));
  assert.ok(floats(middle)<floats(near)*.75,`${n.id}: middle LOD not reduced enough`);
  assert.ok(floats(far)<floats(near)*.45,`${n.id}: far LOD not reduced enough`);
  staticBytes+=near.body.byteLength+middle.body.byteLength+far.body.byteLength;
  nearFloats+=floats(near);middleFloats+=floats(middle);farFloats+=floats(far);
 }
 assert.ok(staticBytes<6*1024*1024,`three cached LODs exceed 6 MiB: ${staticBytes}`);
 assert.ok(nearFloats<50*29000);
 assert.ok(middleFloats<nearFloats*.55);
 assert.ok(farFloats<nearFloats*.36);
});

test('static mesh cache is reused across frames, refreshes appearance and can be cleared',()=>{
 clearVisualCache();
 const n=residents()[0],first=residentMesh(n,1,2);
 for(let frame=0;frame<60;frame++)assert.equal(residentMesh({...n,walking:frame%2===0},frame/30,2).body,first.body);
 const aged=residentMesh({...n,age:84},1,2);
 assert.notEqual(aged.body,first.body);
 assert.notDeepEqual(aged.body,first.body);
 assert.equal(residentMesh({...n,age:84},2,2).body,aged.body);
 const restored=residentMesh(n,1,2);
 assert.deepEqual(restored.body,first.body);
 clearVisualCache();
 const fresh=residentMesh(n,1,2);
 assert.notEqual(fresh.body,restored.body);
 assert.deepEqual(fresh.body,restored.body);
});

test('cache retains all fifty inhabitants across three LODs and evicts excess identities',()=>{
 clearVisualCache();
 const population=residents(),initial=population.flatMap(n=>[0,1,2].map(d=>residentMesh(n,1,d).body));
 let i=0;
 for(const n of population)for(const detail of [0,1,2])assert.equal(residentMesh(n,2,detail).body,initial[i++]);
 const overflow=residentMesh({...population[0],id:'temporary-preview'},1,2);
 assert.ok(overflow.body.length);
 const evicted=residentMesh(population[0],1,0);
 assert.notEqual(evicted.body,initial[0]);
 assert.deepEqual(evicted.body,initial[0]);
 clearVisualCache();
});

test('coiffures, jawlines and garment silhouettes vary independently of palette',()=>{
 const population=residents(),hairShapes=new Set(),garmentShapes=new Set(),jawShapes=new Set();
 for(const n of population){
  const a=residentMesh(n,1,2).body;
  const shape=predicate=>JSON.stringify(positions(a,predicate).map(v=>Math.round(v*1000)));
  hairShapes.add(shape((v,i)=>v[i+1]>1.81&&[0,22].includes(v[i+9])));
  garmentShapes.add(shape((v,i)=>v[i+1]>.65&&v[i+1]<1.5&&v[i+9]===6));
  jawShapes.add(shape((v,i)=>v[i+1]>1.51&&v[i+1]<1.65&&Math.abs(v[i])<.14&&v[i+2]>0));
 }
 assert.ok(hairShapes.size>=8);
 assert.ok(garmentShapes.size>=10);
 assert.ok(jawShapes.size>=5);
});

test('eyes stay non-emissive while fabric and handheld screens retain their materials',()=>{
 const n=residents()[0],mesh=residentMesh({...n,walking:false,held:false,activityPose:'work',activityStationId:'work-station',plan:{kind:'work'}},1,2);
 assert.ok(mesh.body.some((v,i)=>i%10===9&&v===6));
 assert.ok(mesh.limbs.some((v,i)=>i%10===9&&v===6));
 assert.ok(mesh.limbs.some((v,i)=>i%10===9&&v===.65));
 for(let i=0;i<mesh.body.length;i+=10)if(mesh.body[i+1]>1.52)assert.ok([0,22].includes(mesh.body[i+9]));
});

test('walking, meal and professional props animate without invalidating static bodies',()=>{
 const n=residents()[0];
 const walking=t=>residentMesh({...n,walking:true,held:false},t,2);
 assert.notDeepEqual(walking(0).limbs,walking(.5).limbs);
 assert.equal(walking(0).body,walking(.5).body);
 const meal=t=>residentMesh({...n,walking:false,held:false,activityPose:'eat',activityStationId:'meal-station',plan:{kind:'meal'}},t,2);
 assert.notDeepEqual(meal(0).limbs,meal(1.7).limbs);
 const idle=residentMesh({...n,walking:false,held:false,plan:{kind:'social'}},0,2);
 const held=residentMesh({...n,walking:false,held:true,plan:{kind:'meal'}},0,2);
 assert.equal(held.limbs.length,idle.limbs.length); // no food appears while held; idle may naturally shift weight
 const propMeshes=['cafe','jardin','atelier'].map(work=>residentMesh({...n,walking:false,held:false,profile:{...n.profile,work},activityPose:'work',activityStationId:'work-station',plan:{kind:'work'}},0,2));
 assert.equal(new Set(propMeshes.map(m=>JSON.stringify(m.limbs))).size,3);
 for(const prop of propMeshes){assert.equal(prop.body,idle.body);assert.ok(prop.limbs.length>idle.limbs.length);}
});

test('mobile and low-power budgets limit resolution and effects',()=>{
 const high=renderBudget({mode:'high',width:1440,pixelRatio:3});assert.equal(high.pixelRatio,1.5);
 const mobile=renderBudget({width:390,pixelRatio:3});assert.equal(mobile.pixelRatio,1.1);assert.ok(mobile.particles<high.particles);
 for(const args of [{mode:'eco'},{slow:true},{webgl:false}]){
  const eco=renderBudget(args);assert.ok(eco.pixelRatio<=.8);assert.ok(eco.npcDistance<high.npcDistance);assert.equal(eco.effects,false);
 }
});

test('the fictional population spans young adults and older residents',()=>{
 assert.ok(characters.filter(n=>n.age<=30).length>=10);
 assert.ok(characters.filter(n=>n.age>=65).length>=10);
 assert.ok(characters.every(n=>Number.isInteger(n.age)&&n.age>=18&&n.age<=84));
});

test('all fifty residents use anatomical faces nearby, with native movement and low-cost distant LODs',()=>{
 const faces=a=>Array.from({length:a.length/10},(_,i)=>a[i*10+9]).filter(m=>m===22).length/3;
 for(const n of residents()){
  const at=residentMesh({...n,walking:false,activityPose:'idle'},1,2),inMotion=residentMesh({...n,walking:true,activityPose:'walk'},1,2);
  assert.equal(at.body,inMotion.body);assert.notDeepEqual(at.limbs,inMotion.limbs);
  assert.ok(faces(at.body)>=432);
  assert.equal(faces(residentMesh(n,1,1).body),0);
  assert.equal(faces(residentMesh(n,1,0).body),0);
  assert.ok(floats(at)<31000);
 }
});
test('complexions carry to skin on face and hands at all distances, independent of old saved skin indices',()=>{
 for(const detail of [0,1,2]){
  const tones=new Set();
  for(const n of residents()){
   const m=residentMesh({...n,skin:99,held:false,walking:false,activityPose:'idle',plan:{kind:'social'}},1,detail),pixels=new Map();
   for(let i=0;i<m.limbs.length;i+=10)if(m.limbs[i+9]===0&&m.limbs[i+1]>.69&&m.limbs[i+1]<1.19){
    const c=m.limbs.slice(i+6,i+9).join(',');pixels.set(c,(pixels.get(c)||0)+1);
   }
   const tone=[...pixels].sort((a,b)=>b[1]-a[1])[0][0],rgb=tone.split(',').map(Number);
   assert.ok(rgb[0]>=.28&&rgb[0]<=.62&&rgb[1]>=.16&&rgb[1]<=.40&&rgb[2]>=.13&&rgb[2]<=.30,n.id);
   assert.ok(m.body.some((_,i)=>i%10===6&&rgb.every((c,j)=>Math.abs(m.body[i+j]-c)<1e-6)),n.id);
   tones.add(tone);
  }
  assert.equal(tones.size,12);
 }
});
test('weight transfer, arm follow-through and counter-turns are continuous, with reduced-motion option',()=>{
 for(const n of residents()){
  const at=(phase,extra={})=>residentActivityPose({...n,held:false,walking:true,gaitStride:.85,gaitPhase:phase,...extra},phase/6);
  const a=at(Math.PI*.5),b=at(Math.PI*1.5);
  assert.ok(a.weight>0&&b.weight<0);
  assert.ok(a.torsoYaw*a.headYaw<0&&b.torsoYaw*b.headYaw<0);
  let previous=at(0);
  for(let f=1;f<=120;f++){
   const pose=at(f*Math.PI/60);
   assert.ok(Math.abs(pose.torsoYaw-previous.torsoYaw)<.01);
   for(let k=0;k<2;k++){
    const dist=(a,b)=>Math.hypot(...a.map((c,j)=>c-b[j]));
    assert.ok(dist(pose.legs[k].foot,previous.legs[k].foot)<.04);
    assert.ok(dist(pose.hands[k],previous.hands[k])<.04);
   }
   previous=pose;
  }
  const quiet=at(Math.PI*.5,{reduceMotion:true});
  assert.equal(quiet.weight,0);assert.equal(quiet.torsoYaw,0);assert.equal(quiet.headYaw,0);
 }
});
