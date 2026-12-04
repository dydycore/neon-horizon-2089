import test from 'node:test';
import assert from 'node:assert/strict';
import {fitWardrobePoint,wardrobeFitProfile} from '../public/wardrobe-fit.js';
import {loadWardrobePilot,poseWardrobePilot,wardrobePilotBodies,wardrobePilotOptions,wardrobePilotFittingOptions,wardrobePilotMeasurement} from '../public/wardrobe-pilot.js';
import {samples,auditPose,wardrobeContacts} from '../scripts/audit-wardrobe-fit.mjs';

test('regional adjustments preserve independent proportions and transform the normals by the actual surface derivative',()=>{
 const p=wardrobeFitProfile('compact'),n=[.6,0,.8],perp=[.8,0,-.6],x=.174,y=1.089,z=.116,e=1e-6;
 const at=(x,y,z)=>fitWardrobePoint(p,x,y,z,...n,.12);
 const a=at(x,y,z),b=at(x,y+e,z),c=at(x+e*perp[0],y,z+e*perp[2]);
 for(const other of [b,c])assert.ok(Math.abs(a.slice(3).reduce((s,v,i)=>s+v*(other[i]-a[i])/e,0))<1e-5);
 assert.ok(Math.abs(Math.hypot(...a.slice(3))-1)<1e-10);
 assert.deepEqual(fitWardrobePoint(p,.12,.26,.09,1,0,0),[.12,.26,.09,1,0,0]);
 assert.ok(fitWardrobePoint(p,.16,.94,.09,1,0,0)[0]>.17);
 assert.ok(fitWardrobePoint(p,.16,1.46,.09,1,0,0)[0]<.16);
});
test('only fittings without a rise in intersecting triangle counts per zone are offered on all ten sampled frames',async()=>{
 assert.equal(auditPose('seated').seated,true);
 assert.equal(auditPose('reach').kind,'pick-found');
 let assemblies=0,frames=0;
 for(const {id} of wardrobePilotBodies()){
  const opts=wardrobePilotOptions(id);
  for(const top of opts.top)for(const pants of opts.trousers){
   const source=await loadWardrobePilot(id,top,pants),offered=new Map(wardrobePilotFittingOptions(source));
   assert.match(offered.get('original'),/Coupe source/);
   for(const profile of ['compact','long']){
    if(!offered.has(profile)){
     assert.equal(poseWardrobePilot(source,auditPose(null),profile),null);
     assert.equal(wardrobePilotMeasurement(source,profile),null);continue;
    }
    const baseline=wardrobePilotMeasurement(source,'original'),fitted=wardrobePilotMeasurement(source,profile);
    assert.ok(fitted.top>baseline.top&&Number.isFinite(fitted.hips));
    assert.ok(profile==='compact'?fitted.hips>baseline.hips:fitted.hips<baseline.hips);
    for(const phase of samples){
     const pose=auditPose(phase),before=poseWardrobePilot(source,pose),after=poseWardrobePilot(source,pose,profile);
     const a=wardrobeContacts(before.parts),b=wardrobeContacts(after.parts);
     assert.ok(after.mesh.every(Number.isFinite));
     assert.equal(after.mesh.length,before.mesh.length);
     for(let i=6;i<after.mesh.length;i+=10)for(let j=0;j<4;j++)assert.equal(after.mesh[i+j],before.mesh[i+j]);
     for(const k of Object.keys(a))assert.ok(b[k].areas<=a[k].areas,`${id} ${top} ${pants}, ${profile}, ${phase}, ${k}: ${a[k].areas} -> ${b[k].areas}`);
     frames++;
    }
    assemblies++;
   }
  }
 }
 assert.equal(assemblies,20);assert.equal(frames,200);
});
