import test from 'node:test';
import assert from 'node:assert/strict';
import {gunzipSync} from 'node:zlib';
import {characters} from '../characters.mjs';
import {decodeBergs, decodeBergs64, residentFaceDesign} from '../public/bergs02-mesh.js';
import {bergs02Data} from '../public/bergs02-data.js';
import {residentCostume, residentCostumeRender} from '../public/resident-costumes.js';
import {residentMesh} from '../public/visuals.js';

const cleanWomen='nova iris sora lyra ada miko vega nami zara yuna lila noor ines maya selene tess anouk hana jade aisha romy lou emma alba freya cora uma'.split(' ');
const beardIds='orion axel kael leon finn lucas diego enzo kian pavel remy sol theo'.split(' ');
const originals=new Set(['ines','maya','cora','tess','nami','uma','hana']);
const shoes='ines romy lila zara cora alba'.split(' ');
const a=await Promise.all(characters.map(async c=>{
 const {mesh64,meshGzip64}=c.id==='kael'?{mesh64:bergs02Data}:await import('../public/costume-'+c.id+'-data.js');
 if(mesh64)return [c.id,decodeBergs64(mesh64),decodeBergs64(mesh64,c.id)];
 const gzip=gunzipSync(Buffer.from(meshGzip64,'base64'));
 const data=gzip.buffer.slice(gzip.byteOffset,gzip.byteOffset+gzip.byteLength);
 return [c.id,decodeBergs(data),decodeBergs(data,c.id)];
}));
test('all 50 face rigs preserve topology, skeleton, weights, body height and movement anchors',()=>{
 assert.equal(a.length,50);
 for(const [id,before,after] of a){
  assert.deepEqual(before.indices,after.indices,id+' topology');
  assert.deepEqual(before.rest,after.rest,id+' skeleton');
  assert.deepEqual(before.weights,after.weights,id+' skin weights');
  if(originals.has(id))continue; // Original female surfaces have separate source tests.
  let face=0,boots=0;
  for(let j=0;j<before.points.length;j+=10){
   const changed=after.points.subarray(j,j+10).some((v,k)=>v!==before.points[j+k]);
   if(!changed)continue;
   const y=before.points[j+1];
   if(y<.16){
    assert.ok(shoes.includes(id));assert.equal(after.points[j+1],y,id+' shoe sole height');
    boots++;continue;
   }
   assert.ok(y>1.49,id+' changed a non-head vertex');
   assert.equal(before.weights[j/10*3],1,id+' changed a non-head bone');
   face++;
  }
  if(cleanWomen.includes(id)||beardIds.includes(id)||['rio','elio','tao','malik','nils'].includes(id))assert.ok(face>8,id);
  if(shoes.includes(id))assert.ok(boots>8,id);
 }
});
test('authored facial-hair choices are specific to the resident, never numeric or inherited by a woman',()=>{
 for(const id of [...cleanWomen,'elio']){
  const selected=residentFaceDesign(id);
  assert.equal(selected?.facialHair,null,id);
 }
 for(const id of [...beardIds,'rio'])assert.ok(residentFaceDesign(id)?.facialHair,id);
 for(const id of ['tao','miko','pavel','unknown','toString','constructor',null]){
  if(id==='pavel')continue;
  assert.equal(residentFaceDesign(id)?.facialHair??null,null,id);
 }
});
test('Orion remodeling changes both the sculpt and pigments in the actual distance-stable drawable rig',async()=>{
 const [,before,after]=a.find(([id])=>id==='orion');
 let sculpt=0,pigment=0;
 for(let j=0;j<before.points.length;j+=10){
  if(before.points[j+1]<1.51)continue;
  if(Math.hypot(...Array.from(before.points.subarray(j,j+3),(v,k)=>v-after.points[j+k]))>.008)sculpt++;
  if(Math.hypot(...Array.from(before.points.subarray(j+6,j+9),(v,k)=>v-after.points[j+6+k]))>.08)pigment++;
 }
 assert.ok(sculpt>200);assert.ok(pigment>100);
 const c=characters.find(c=>c.id==='orion');
 await residentCostume(c.id).ready();
 const person={...c,...residentCostumeRender(c.id),profile:{index:characters.indexOf(c)},plan:{kind:'leisure'},reduceMotion:true};
 const near=residentMesh(person,0,2).body,far=residentMesh(person,0,0).body,walk=residentMesh({...person,reduceMotion:false,walking:true,gaitPhase:1.2,gaitStride:.72},0,2).body;
 assert.deepEqual(near,far);
 assert.equal(near.length,walk.length);
 assert.notDeepEqual(near,walk);
});
