import test from 'node:test';
import assert from 'node:assert/strict';
import {gunzipSync} from 'node:zlib';
import {decodeBergs,decodeBergs64} from '../public/bergs02-mesh.js';
import {residentCostume, residentCostumeRender} from '../public/resident-costumes.js';
import {characters} from '../characters.mjs';
import {residentMesh} from '../public/visuals.js';
import {surfaceMaterialModulation} from '../public/surface-materials.js';
const six=['rio','romy','nils','malik','leon','pavel'];
const records=new Map(await Promise.all(six.map(async id=>{
 const {mesh64,meshGzip64}=await import('../public/costume-'+id+'-data.js');
 if(mesh64)return [id,[decodeBergs64(mesh64),decodeBergs64(mesh64,id)]];
 const g=gunzipSync(Buffer.from(meshGzip64,'base64')),raw=g.buffer.slice(g.byteOffset,g.byteOffset+g.byteLength);
 return [id,[decodeBergs(raw),decodeBergs(raw,id)]];
})));
const samples=(id,pick)=>{
 const [before,after]=records.get(id),out=[];
 for(let j=0;j<before.points.length;j+=10){
  if(before.weights[j/10*3]!==1)continue;
  const a=Array.from(before.points.subarray(j,j+10)),b=Array.from(after.points.subarray(j,j+10));
  if(pick(a,b))out.push([a,b]);
 }
 return out;
};
test('Rio no longer displays turquoise lining above the actual neck',()=>{
 const rows=samples('rio',([x,y,z,,, ,r,g,b])=>Math.abs(x)<.09&&y>1.53&&y<1.62&&z>.063&&(g>r*1.24||b>r*1.38));
 assert.ok(rows.length>20);
 assert.ok(rows.every(([a,b])=>b[2]<a[2]-.035&&b[6]>b[7]));
 const [before,after]=records.get('rio');
 let costume=0;
 for(let j=0;j<before.points.length;j+=10){
  if(before.points[j+1]>=1.51||before.points[j+7]<before.points[j+6]*1.24)continue;
  assert.deepEqual(before.points.subarray(j,j+10),after.points.subarray(j,j+10));costume++;
 }
 assert.ok(costume>100);
});
test('Nils has blue helmet pigment while Malik keeps source skin and revised dark hair only',()=>{
 const helmet=samples('nils',([x,y,z,,, ,r,g,b])=>y>1.72&&b>g*1.06&&g>r*1.035&&b>.24);
 assert.ok(helmet.length>70&&helmet.every(([a,b])=>b[8]-b[6]>a[8]-a[6]+.12));
 const skin=samples('malik',([x,y,z,,, ,r,g,b])=>z>.055&&r>g*1.24&&g>b*1.10);
 assert.ok(skin.length>100&&skin.every(([a,b])=>a.every((v,k)=>v===b[k])));
 const hair=samples('malik',(a,b)=>a[8]>a[7]*1.075&&a[7]>a[6]*1.035&&b[8]-a[8]>.02);
 assert.ok(hair.length>50);
});
test('Léon and Pavel use different restrained beard palettes without swapping rigs',()=>{
 for(const id of ['leon','pavel']){
  const [before,after]=records.get(id);
  assert.deepEqual(before.indices,after.indices);
  assert.deepEqual(before.weights,after.weights);
 }
 const leon=samples('leon', (a,b)=>a[1]>1.52&&a[1]<1.61&&a[2]>.07&&Math.abs(a[0])<.105&&b[2]<a[2]-.005);
 assert.ok(leon.length>15);
 assert.ok(leon.every(([a,b])=>b[8]<.48));
 const pavel=samples('pavel',(a,b)=>a[1]>1.54&&a[1]<1.59&&a[2]>.08&&Math.abs(a[0])<.06&&b[6]>b[7]*1.38&&b[7]>b[8]*1.28&&b[6]<a[6]-.045);
 assert.ok(pavel.length>15);
});
test('Romy uses the visible compact lip material in the actual near and far rig',async()=>{
 const c=characters.find(c=>c.id==='romy');
 await residentCostume(c.id).ready();
 const n={...c,...residentCostumeRender(c.id),profile:{index:characters.indexOf(c)},plan:{kind:'leisure'},reduceMotion:true};
 const near=residentMesh(n,0,2).body,far=residentMesh(n,0,0).body;
 assert.deepEqual(near,far);
 const mouth=Array.from(near).filter((v,k)=>k%10===9&&v>=64&&23+Math.floor((v-64)/262144)===29);
 assert.ok(mouth.length>0);
 assert.ok(surfaceMaterialModulation(29,0,.003,1)<.8);
 assert.equal(surfaceMaterialModulation(29,.08,0,1),1);
});
