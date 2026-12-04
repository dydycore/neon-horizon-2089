import assert from 'node:assert/strict';
import test from 'node:test';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {characters} from '../characters.mjs';
import {residentCostume,residentCostumeRender} from '../public/resident-costumes.js';
import {residentMesh} from '../public/visuals.js';
import {residentBrowPigment} from '../public/resident-brow-finish.js';
import {decodeBergs} from '../public/bergs02-mesh.js';

test('approved Finn render and Sol outside the requested eyebrows are byte-for-byte unchanged',async()=>{
 for(const [id,expected] of Object.entries({
  finn:'3516f1a6a106da34326a242ab99f6e8540f59a4cb806cb5410e997a477da9f4c',
  sol:'e421811f6351e9ad90baeaf947f0526f16651600b6c449baaf36409d71a55dbe',
 })){
  const rig=await residentCostume(id).ready(),brow=residentBrowPigment(rig,id);
  const body=residentMesh({...characters.find(n=>n.id===id),...residentCostumeRender(id),plan:{kind:'leisure'},reduceMotion:true},2,2).body;
  const h=createHash('sha256');
  for(let i=0;i<rig.indices.length;i++)if(!brow?.has(i))h.update(Buffer.from(body.buffer,body.byteOffset+i*40,40));
  assert.equal(h.digest('hex'),expected);
 }
});
for(const id of ['diego','enzo'])test(id+' changes only the sculpted moustache shape without disturbing the eyes, chin geometry or outfit',async()=>{
 const {mesh64,meshGzip64}=await import('../public/costume-'+id+'-data.js');
 const bytes=mesh64?Buffer.from(mesh64,'base64'):gunzipSync(Buffer.from(meshGzip64,'base64'));
 const source=decodeBergs(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));
 const rig=await residentCostume(id).ready();
 assert.deepEqual(source.indices,rig.indices);assert.deepEqual(source.weights,rig.weights);assert.deepEqual(source.rest,rig.rest);
 let moved=0;
 for(let j=0;j<source.points.length;j+=10){
  const a=source.points.subarray(j,j+10),b=rig.points.subarray(j,j+10);
  const delta=Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
  if(a[1]<1.49||a[1]>1.66)assert.deepEqual(a,b);
  if(delta>1e-6){
   assert.ok(a[1]>1.58&&a[1]<1.64&&Math.abs(a[0])<.077&&delta<.029);
   assert.equal(rig.weights[j/10*3],1);moved++;
  }
 }
 assert.ok(moved>10);
});

for(const id of ['diego','enzo'])test(id+' keeps the same intended hue on the moustache, chin and visible side beard without colouring the outfit or eyes',async()=>{
 const rig=await residentCostume(id).ready(),n=characters.find(n=>n.id===id);
 const state={...n,...residentCostumeRender(id),plan:{kind:'leisure'},reduceMotion:true};
 const drawn=residentMesh(state,2,2).body;
 const brow=residentBrowPigment(rig,id);
 const regions={moustache:0,chin:0,jaw:0};let unaltered=0;
 for(let i=0;i<rig.indices.length;i++){
  const p=rig.indices[i]*10,k=i*10,[x,y,z]=rig.points.subarray(p,p+3);
  if(rig.weights[rig.indices[i]*3]!==1||z<.050)continue;
  const [r,g,b]=drawn.subarray(k+6,k+9),base=rig.points.subarray(p+6,p+9);
  if(!brow?.has(i)&&y>1.646&&y<1.727&&Math.abs(x)<.066){assert.deepEqual(drawn.subarray(k+6,k+9),base);unaltered++;}
  if(![0,1,2].some(t=>Math.abs(drawn[k+6+t]-base[t])>.045))continue;
  const matches=id==='enzo'?b>g*1.29&&g>r*1.07:r>g*1.50&&g>b*1.32;
  if(!matches)continue;
  if(y>=1.600&&y<1.638&&Math.abs(x)<.060)regions.moustache++;
  else if(y>1.518&&y<1.577&&Math.abs(x)<.035)regions.chin++;
  else if(y>1.531&&y<1.598&&Math.abs(x)>.027)regions.jaw++;
 }
 for(const [name,n] of Object.entries(regions))assert.ok(n>=7,`${id} ${name}: ${n}`);
 assert.ok(unaltered>20);
});
