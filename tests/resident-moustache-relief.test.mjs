import test from 'node:test';
import assert from 'node:assert/strict';
import {characters} from '../characters.mjs';
import {residentCostume,residentCostumeRender} from '../public/resident-costumes.js';
import {residentMesh} from '../public/visuals.js';
import {surfaceMaterialModulation as gain} from '../public/surface-materials.js';

test('moustache pigment is in narrow wings above the lips; nose and chin shadows are neutral and separate',()=>{
 for(const k of [33,34,35,36]){
  for(const x of [-.018,.018]){
   assert.ok(gain(k,x,.022+(k-33)*.00055,1)<.38);
   assert.equal(gain(k,x,0,1),1);
   assert.equal(gain(k,x,-.012,1),1);
  }
  assert.equal(gain(k,0,.022,1),1);
  for(let x=-.040;x<=.040;x+=.001)for(let y=.011;y<=.0155;y+=.0005){
   assert.equal(gain(k,x,y,1),1);
  }
  assert.equal(gain(k,.047,.017,1),1);
  assert.ok(gain(k+4,0,.037,1)<.88);
  assert.ok(gain(k+4,0,-.014,1)<.92);
  assert.equal(gain(k+4,.053,.030,1),1);
  assert.equal(gain(k,.018,.017,.10),1);
 }
});
const sculptedFaces={
 diego:[2349,2374,2381,2382],enzo:[5756,5757,5762,5763,5764,5765],
 finn:[3873,3874,3907,3914],sol:[3162,3163,3164,3166],
};
for(const [id,seeds] of Object.entries(sculptedFaces))test(id+' colours the raised authored object and never layers a painted moustache over the mouth',async()=>{
 const rig=await residentCostume(id).ready(),n=characters.find(n=>n.id===id);
 const state={...n,...residentCostumeRender(id),plan:{kind:'leisure'},reduceMotion:true};
 const mesh=residentMesh(state,2,2).body,walk=residentMesh({...state,walking:true,gaitPhase:1.2,gaitStride:.6},2,2).body;
 const before=new Set(seeds);
 let changed=0,lip=0;
 for(let j=0;j<rig.indices.length;j++){
  const g=mesh[j*10+9],kind=g<64?g:23+Math.floor((g-64)/262144);
  assert.equal(walk[j*10+9],g);
  assert.ok(kind<33||kind>36);
  if(kind>=27&&kind<=30)lip++;
  if(!before.has(Math.floor(j/3)))continue;
  assert.equal(kind,22);
  const p=rig.indices[j]*10;
  assert.equal(rig.weights[rig.indices[j]*3],1);
  if([6,7,8].some(k=>Math.abs(mesh[j*10+k]-rig.points[p+k])>.048))changed++;
 }
 assert.ok(changed>=8&&lip>=9,id+' '+changed+'/'+lip);
});
