import test from 'node:test';
import assert from 'node:assert/strict';
import {gunzipSync} from 'node:zlib';
import {characters} from '../characters.mjs';
import {decodeBergs,residentFaceDesign} from '../public/bergs02-mesh.js';
import {residentCostume,residentCostumeRender} from '../public/resident-costumes.js';
import {residentBrowPigment} from '../public/resident-brow-finish.js';
import {residentGroomPigment} from '../public/resident-groom-finish.js';
import {residentMesh} from '../public/visuals.js';

for(const id of ['axel','kian','lucas','remy'])test(id+' : retouche intégrée au vrai modèle, sans changer la tenue ni les yeux',async()=>{
 const {mesh64,meshGzip64}=await import('../public/costume-'+id+'-data.js');
 const bytes=mesh64?Buffer.from(mesh64,'base64'):gunzipSync(Buffer.from(meshGzip64,'base64'));
 const original=decodeBergs(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));
 const rig=await residentCostume(id).ready();
 assert.equal(rig.nativeHeadStart,null);
 for(const field of ['indices','weights','rest'])assert.deepEqual(rig[field],original[field]);
 let sculpted=0,beard=0;
 for(let j=0;j<rig.points.length;j+=10){
  const raw=original.points.subarray(j,j+10),now=rig.points.subarray(j,j+10),[x,y,z]=raw;
  if(y<1.49)assert.deepEqual(now,raw);
  const moved=Math.hypot(x-now[0],y-now[1],z-now[2]);
  if(moved>1e-5){
   if(id==='axel'&&y>1.665&&y<1.805&&z>.053){assert.ok(moved<.038);continue;}
   assert.ok(y>1.546&&y<1.707&&z>.041&&Math.abs(x)<.113);
   assert.ok(moved<.014&&Math.abs(Math.hypot(...now.subarray(3,6))-1)<1e-5);
   sculpted++;
  }
  if(y>1.54&&y<1.58&&z>.069&&Math.abs(x)<.055&&Math.abs(raw[6]-now[6])>.01)beard++;
 }
 assert.ok(sculpted>=20&&beard>=8,`${id}: sculpt ${sculpted}, beard ${beard}`);
 assert.ok(residentFaceDesign(id).facialHair);
 const n=characters.find(n=>n.id===id),state={...n,...residentCostumeRender(id),plan:{kind:'leisure'},reduceMotion:true};
 const near=residentMesh(state,2,2).body;
 assert.deepEqual(near,residentMesh(state,2,0).body);
 const brow=residentBrowPigment(rig,id),groom=residentGroomPigment(rig,id);
 let hair=0,eyes=0;
 for(let i=0;i<rig.indices.length;i++){
  const v=rig.indices[i],j=v*10,k=i*10,[x,y,z]=rig.points.subarray(j,j+3);
  if(rig.weights[v*3]!==1||near[k+9]!==22)continue;
  const painted=[6,7,8].some(p=>Math.abs(near[k+p]-rig.points[j+p])>1e-5);
  if(y>1.764&&painted)hair++;
  if(!brow?.has(i)&&!groom?.has(i)&&y>1.697&&y<1.757&&z>.085&&Math.abs(x)<.075){eyes++;assert.equal(painted,false);}
 }
 assert.ok(hair>=16&&eyes>=3,`${id}: hair ${hair}, eyes ${eyes}`);
});
