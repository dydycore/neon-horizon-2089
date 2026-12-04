import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {residentCostume,residentCostumeRender} from '../public/resident-costumes.js';
import {residentMesh} from '../public/visuals.js';
import {characters} from '../characters.mjs';

test('Zara keeps continuous plum brows with shallower arches and all other source vertices intact',async()=>{
 const q=await residentCostume('zara').ready(),h=createHash('sha256');
 const strip=new Set(q.indices.subarray(2974*3,2998*3)),pairs=new Map();
 for(let i=0;i<q.count;i++){
  const k=i*10,[x,y,z,,,,r,g,b]=q.points.subarray(k,k+9);
  if(!strip.has(i)){h.update(Buffer.from(q.points.buffer,k*4,40));continue;}
  assert.ok(r>.09&&r<.12&&b>g&&y>1.712&&y<1.75);
  if(Math.abs(x)<.035)assert.ok(y>1.713);
  const key=x+':'+y+':'+z, count=pairs.get(key)||0;pairs.set(key,count+1);
 }
 assert.ok([...pairs.values()].filter(n=>n>1).length>=12);
 assert.equal(h.digest('hex'),'81b308a1efa289b71d3fd546ed28263977de2fceb1a0d7eed5f128d5a858ce3a');
});
test('Yuna’s front locks clear her eyes while other geometry and near/far identity are preserved',async()=>{
 const q=await residentCostume('yuna').ready(),h=createHash('sha256');
 for(let i=0;i<q.count;i++){
  const k=i*10,[,y,,,,,r,g,b]=q.points.subarray(k,k+9);
  if(!(q.weights[i*3]===1&&y>=1.612&&y<1.84&&r<.23&&b>=r*1.1&&g>=r*1.06))h.update(Buffer.from(q.points.buffer,k*4,40));
 }
 assert.equal(h.digest('hex'),'f1b6f177d251e63d0c40af52951260268550bcf19557ed0365cd82040c6d0acf');
 for(const point of [9056,9057,9058,9599,9600,9601]){
  const [x,y,z]=q.points.subarray(point*10);
  assert.ok(Math.abs(x)>.073&&y>1.712&&z<.125);
 }
 for(const id of ['zara','yuna']){
  const n={...characters.find(n=>n.id===id),...residentCostumeRender(id),walking:true};
  assert.deepEqual(residentMesh(n,2,0).body,residentMesh(n,2,2).body);
 }
});
