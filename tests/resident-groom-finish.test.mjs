import test from 'node:test';
import assert from 'node:assert/strict';
import {decodeBergs64} from '../public/bergs02-mesh.js';
import {bergs02Data} from '../public/bergs02-data.js';
import {residentGroomPigment} from '../public/resident-groom-finish.js';
import {residentCostume,residentCostumeRender} from '../public/resident-costumes.js';
import {residentMesh} from '../public/visuals.js';
import {characters} from '../characters.mjs';

for(const id of ['ada','amir','axel','elio','jade','kael','leon','lou','malik','nils','orion','vega']){
 test(id+' keeps the original rig and applies its isolated cosmetic finish',async()=>{
  const q=id==='kael'?decodeBergs64(bergs02Data,id):await residentCostume(id).ready();
  const paint=residentGroomPigment(q,id);
  assert.ok(paint?.size>=14,id);
  const input={...characters.find(n=>n.id===id),...residentCostumeRender(id),reduceMotion:true};
  const out=residentMesh(input,1.5,2).body;
  assert.deepEqual(residentMesh(input,1.5,0).body,out);
  for(const [i,rgb] of paint){
   const v=q.indices[i],k=v*10;
   assert.equal(q.weights[v*3],1);
   assert.ok(q.points[k+1]>1.51);
   assert.ok(rgb.every(x=>x>=0&&x<=1));
   if(id!=='orion'&&id!=='malik'&&id!=='elio')
    for(let j=0;j<3;j++)assert.ok(Math.abs(out[i*10+6+j]-rgb[j])<1e-6);
  }
 });
}
