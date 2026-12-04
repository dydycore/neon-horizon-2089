import assert from 'node:assert/strict';
import test from 'node:test';
import {residentBrowPigment} from '../public/resident-brow-finish.js';
import {residentGroomPigment} from '../public/resident-groom-finish.js';
import {residentCostume,residentCostumeRender} from '../public/resident-costumes.js';
import {residentMesh} from '../public/visuals.js';
import {characters} from '../characters.mjs';

const hairExamples={alba:1185,cora:4925,diego:1806,lila:4073,maya:3843,uma:3663};
test('brows on the six residents reuse each model’s own hair hue',async()=>{
 for(const [id,example] of Object.entries(hairExamples)){
  const rig=await residentCostume(id).ready(),h=rig.indices[example*3]*10,actual=Array.from(residentBrowPigment(rig,id).values());
  const base=rig.points.subarray(h+6,h+9);
  for(const c of actual){
   for(let j=0;j<3;j++)assert.ok(Math.abs(c[j]/c[0]-base[j]/base[0])<.15,id);
  }
 }
});
test('the new grooming overlays cover verified original geometry, without touching the core lips, nose or eyes',async()=>{
 const samples={
  ilan:[1746,1748,1751,1755],leon:[2062,2070,2071,2097,2166,2173],nils:[1620,1622,1955,2067,2074],orion:[2487,2496,2511,2517,2520],
 };
 for(const [id,faces] of Object.entries(samples)){
  const rig=await residentCostume(id).ready(),paint=residentGroomPigment(rig,id);
  for(const f of faces)assert.ok(paint.has(f*3)||paint.has(f*3+1)||paint.has(f*3+2),id+':'+f);
  let retained=0;
  for(let i=0;i<rig.indices.length;i++){
   const p=rig.indices[i]*10,[x,y,z]=rig.points.subarray(p,p+3);
   if(Math.abs(x)<.040&&z>.075&&y>1.64&&y<1.68){assert.ok(!paint.has(i),id);retained++;}
  }
  assert.ok(retained>3,id+': '+retained);
  const n={...characters.find(n=>n.id===id),...residentCostumeRender(id),walking:true,reduceMotion:true};
  assert.deepEqual(residentMesh(n,2,0).body,residentMesh(n,2,2).body,id);
 }
});
