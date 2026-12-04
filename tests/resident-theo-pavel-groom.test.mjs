import test from 'node:test';
import assert from 'node:assert/strict';
import {characters} from '../characters.mjs';
import {residentCostume,residentCostumeRender} from '../public/resident-costumes.js';
import {residentMesh} from '../public/visuals.js';
for(const [id,bottom,top,material] of [['theo',1290,1411,29],['pavel',1206,1223,27]])test(id+' shades the original beard and preserves the front eye and brow pigments',async()=>{
 const rig=await residentCostume(id).ready(),n=characters.find(r=>r.id===id);
 const state={...n,...residentCostumeRender(id),plan:{kind:'leisure'},reduceMotion:true};
 const mesh=residentMesh(state,2,2).body;
 let dyed=0,brow=0,lip=0;
 for(let j=0;j<rig.indices.length;j++){
  const v=rig.indices[j],p=v*10,k=j*10,[x,y,z]=rig.points.subarray(p,p+3);
  if(rig.weights[v*3]!==1)continue;
  const pigment=mesh.subarray(k+6,k+9),base=rig.points.subarray(p+6,p+9);
  if(y>1.671&&y<1.741&&z>.088&&Math.abs(x)<.073){assert.deepEqual(pigment,base);brow++;}
  const face=Math.floor(j/3),type=mesh[k+9]<64?mesh[k+9]:23+Math.floor((mesh[k+9]-64)/262144);
  if(type===material)lip++;
  if(face>=bottom&&face<=top&&y>=1.521&&y<1.636&&z>.053&&[0,1,2].some(t=>Math.abs(pigment[t]-base[t])>.042)){
   assert.ok(pigment[0]>pigment[1]&&pigment[1]>pigment[2]);dyed++;
  }
 }
 assert.ok(dyed>=12&&brow>=12&&lip>=12,`${id} ${dyed}/${brow}/${lip}`);
});
