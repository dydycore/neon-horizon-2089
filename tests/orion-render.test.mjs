import test from 'node:test';
import assert from 'node:assert/strict';
import {characters} from '../characters.mjs';
import {residentMesh} from '../public/visuals.js';
import {residentCostume,residentCostumeRender} from '../public/resident-costumes.js';
const n={...characters.find(a=>a.id==='orion'),profile:{index:characters.findIndex(a=>a.id==='orion')},plan:{kind:'leisure'}};
test('Orion has a new flight outfit: same rig and color identity at distance and while loading',async()=>{
 const design=residentCostume('orion');
 assert.equal(design.source,'Survival01'); assert.equal(design.heightCm,179);
 const cold=residentCostumeRender(n.id,{distance:1.8,detail:2});
 const distant=residentCostumeRender(n.id,{distance:52,detail:0,webgl:false});
 assert.equal(cold.pending,true);assert.equal(distant.pending,true);
 const near=await design.ready();
 assert.equal(near.indices.length/3,4754);
 assert.equal(residentCostumeRender(n.id,{distance:1.8}).costumeRig,near);
 assert.equal(residentCostumeRender(n.id,{distance:52}).costumeRig,near);
});
test('new Orion uses the same authored body in conversation, walking, sitting and flying-related work',async()=>{
 const design=residentCostume(n.id),rig=await design.ready();
 const shapes=[];
 for(const x of [{},{walking:true,gaitPhase:1.51,gaitStride:.78},{held:true,conversationGesture:'talk'},{activityPose:'sit-drink'},{activityPose:'repair'}]){
  const m=residentMesh({...n,...x,height:design.height,costumeRig:rig},1.3,2);
  assert.equal(m.body.length,4754*30);
  assert.ok(m.body.every(Number.isFinite));assert.equal(m.headStart,Infinity);
  for(let i=1;i<m.body.length;i+=10)assert.ok(m.body[i]>-.13&&m.body[i]<2.16);
  if(['sit-drink','repair'].includes(x.activityPose))assert.ok(m.limbs.length>0);
  shapes.push(m.body);
 }
 for(const x of shapes.slice(1))assert.notDeepEqual(x,shapes[0]);
});
