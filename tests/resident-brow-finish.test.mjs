import test from 'node:test';
import assert from 'node:assert/strict';
import {browFinishes,residentBrowPigment} from '../public/resident-brow-finish.js';
import {residentCostume,residentCostumeRender} from '../public/resident-costumes.js';
import {residentMesh} from '../public/visuals.js';
import {characters} from '../characters.mjs';

test('all 29 requested brow pairs take their own palette on the original rendered meshes',async()=>{
 assert.equal(Object.keys(browFinishes).length,29);
 for(const [id,[,tone]] of Object.entries(browFinishes)){
  const g=await residentCostume(id).ready(),paint=residentBrowPigment(g,id);
  assert.equal(paint?.size,72,id);
  let left=0,right=0;
  for(const i of paint.keys()){
   const x=g.points[g.indices[i]*10];if(x>0)right++;else left++;
  }
  assert.equal(left,36,id);assert.equal(right,36,id);
  const n={...characters.find(n=>n.id===id),...residentCostumeRender(id),reduceMotion:true};
  const render=residentMesh(n,2,2).body;
  for(const [i,color] of paint)for(let j=0;j<3;j++)
   assert.ok(Math.abs(render[i*10+6+j]-color[j])<1e-6,id);
  assert.deepEqual(residentMesh(n,2,0).body,render,id);
  assert.ok(tone.every(x=>x>=0&&x<=1));
 }
});
test('unlisted faces get no brow pigment and unknown mesh layouts safely skip it',async()=>{
 const q=await residentCostume('rio').ready();
 assert.equal(residentBrowPigment(q,'rio'),null);
 assert.equal(residentBrowPigment(q,'orion'),null);
});
