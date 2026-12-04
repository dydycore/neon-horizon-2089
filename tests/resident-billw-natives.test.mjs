import test from 'node:test';
import assert from 'node:assert/strict';
import {gunzipSync} from 'node:zlib';
import {readFileSync} from 'node:fs';
import {characters} from '../characters.mjs';
import {residentCostume} from '../public/resident-costumes.js';
import {residentMesh} from '../public/visuals.js';
const manifest=JSON.parse(readFileSync(new URL('../docs/references-god/visages-blender-natifs.json',import.meta.url),'utf8'));
test('the seven original women assets preserve Blender’s face, hair, colors, weights and authored detail at all distances',async()=>{
 assert.equal(Object.keys(manifest).length,7);
 assert.equal(new Set(Object.values(manifest).map(a=>a.head)).size,7);
 for(const [id,a] of Object.entries(manifest)){
  const c=characters.find(c=>c.id===id),clothes=residentCostume(id),mesh=await clothes.ready();
  const {meshGzip64,nativeHeadStart}=await import('../public/costume-'+id+'-data.js');
  assert.match(clothes.source,/^BillW/);assert.equal(mesh.nativeHeadStart,a.sourceHeadStart);
  assert.equal(mesh.nativeHeadStart,nativeHeadStart);assert.equal(mesh.indices.length/3,a.triangles);
  assert.ok(Math.abs(clothes.height*a.height-clothes.heightCm/100)<1e-8);
  const bytes=gunzipSync(Buffer.from(meshGzip64,'base64'));
  const faceVerts=new Set(mesh.indices.slice(nativeHeadStart*3));
  assert.ok(faceVerts.size>200);
  for(const i of faceVerts){
   const k=176+15*i,p=i*10;
   for(let j=0;j<3;j++){
    assert.equal(mesh.points[p+j],bytes.readInt16LE(k+2*j)/8192);
    assert.ok(Math.abs(mesh.points[p+6+j]-bytes[k+9+j]/255)<1e-7);
    assert.equal(mesh.weights[i*3+j],bytes[k+12+j]);
   }
  }
  const person={...c,costumeRig:mesh,profile:{index:characters.indexOf(c)},plan:{kind:'leisure'}};
  const near=residentMesh(person,1,2).body,far=residentMesh(person,1,0).body;
  assert.deepEqual(far,near);
  const posed=residentMesh({...person,walking:true,gaitPhase:1.6,gaitStride:.72},1,2).body;
  assert.equal(posed.length,near.length);assert.notDeepEqual(posed,near);
  for(let i=nativeHeadStart*30+9;i<near.length;i+=10)assert.equal(near[i],22);
 }
});
