import test from 'node:test';
import assert from 'node:assert/strict';
import {gunzipSync} from 'node:zlib';
import {decodeBergs} from '../public/bergs02-mesh.js';
import {residentCostume} from '../public/resident-costumes.js';
import {residentSilhouette,shapeResidentOutfit} from '../public/resident-silhouettes.js';

const rows={
 diego:['tapered',.056,-.065],
 enzo:['tapered',.021,-.069],
 finn:['tall-athletic',.071,-.023],
 sol:['relaxed',.010,.046],
};
for(const [id,[group,shoulder,waist]] of Object.entries(rows))test(id+' : vêtements ajustés à sa silhouette, barbe localisée sur son visage',async()=>{
 const {mesh64,meshGzip64}=await import('../public/costume-'+id+'-data.js');
 const b=mesh64?Buffer.from(mesh64,'base64'):gunzipSync(Buffer.from(meshGzip64,'base64'));
 const original=decodeBergs(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));
 const rig=await residentCostume(id).ready(),fit=shapeResidentOutfit(rig,id),d=residentSilhouette(id);
 assert.equal(d.id,group);assert.equal(d.measure[0],shoulder);assert.equal(d.measure[2],waist);
 assert.equal(rig.indices,fit.indices);assert.equal(rig.weights,fit.weights);
 let beard=0,garment=0;
 for(let j=0;j<rig.points.length;j+=10){
  const a=original.points.subarray(j,j+10),p=rig.points.subarray(j,j+10),[x,y,z]=p;
  const v=fit.points.subarray(j,j+10);
  assert.deepEqual(v.subarray(6),p.subarray(6));
  if(y<1.49)assert.deepEqual(p,a);
  if(y>1.647&&y<1.738&&z>.065&&Math.abs(x)<.06)assert.deepEqual(p.subarray(6,9),a.subarray(6,9));
  if(y>=1.522&&y<1.59&&z>.075&&Math.abs(x)<.075&&p.subarray(6,9).some((x,k)=>Math.abs(x-a[k+6])>.035))beard++;
  if(y>.90&&y<1.43&&Math.abs(v[0]-x)>.001)garment++;
 }
 assert.ok(beard>=10&&garment>=40,`${id}: beard ${beard}, garment ${garment}`);
});
