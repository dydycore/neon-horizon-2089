import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {characters} from '../characters.mjs';
import {residentCostume,residentCostumeRender} from '../public/resident-costumes.js';
import {residentMesh} from '../public/visuals.js';

test('Rio has a continuous blue front hairline and keeps his accepted beard and outfit byte for byte',async()=>{
 const id='rio',rig=await residentCostume(id).ready();
 const mesh=residentMesh({...characters.find(x=>x.id===id),...residentCostumeRender(id),plan:{kind:'leisure'},reduceMotion:true},2,2).body;
 const h=createHash('sha256');let fringe=0,unchanged=0;
 for(let i=0;i<rig.indices.length;i++){
  const v=rig.indices[i],p=v*10,k=i*10,[x,y,z,,,,a,b,c]=rig.points.subarray(p,p+9);
  if(y<1.666)h.update(Buffer.from(mesh.buffer,mesh.byteOffset+i*40,40));
  if(rig.weights[v*3]!==1)continue;
  const [r,g,s]=mesh.subarray(k+6,k+9);
  if(y>1.690&&y<1.749&&z>.148&&Math.abs(x)<.088&&a>b*1.22&&b>c*1.10&&s>g*1.35&&g>r*1.19)fringe++;
  if(y>1.658&&y<1.718&&z>.075&&z<.121&&Math.abs(x)<.063){
   assert.deepEqual(mesh.subarray(k+6,k+9),rig.points.subarray(p+6,p+9));unchanged++;
  }
 }
 assert.equal(h.digest('hex'),'8104c47860415a654a3ebba3623b4bdbe6e54ce4ef097b9d4bb2f5b348491879');
 assert.ok(fringe>=12&&unchanged>80,`${fringe}/${unchanged}`);
});

test('the known underside of the fringe takes the cobalt palette, not its original skin pigment',async()=>{
 const n=characters.find(x=>x.id==='rio'),rig=await residentCostume(n.id).ready();
 const mesh=residentMesh({...n,...residentCostumeRender(n.id),plan:{kind:'leisure'},reduceMotion:true},2,2).body;
 let corrected=0;
 for(const f of [1572,1580,1657,1805,2118,2156,2188,2234]){
  for(let j=f*3;j<f*3+3;j++){
   const v=rig.indices[j],k=v*10;
   const [x,y,z,,,,r,g,b]=rig.points.subarray(k,k+9);
   if(z<=.121||r<=g*1.22||g<=b*1.10||y<1.687||y>1.755||Math.abs(x)>=.101)continue;
   const [nr,ng,nb]=mesh.subarray(j*10+6,j*10+9);
   assert.ok(nb>ng*1.35&&ng>nr*1.19,`${f}/${v}`);
   corrected++;
  }
 }
 assert.ok(corrected>=12);
});
