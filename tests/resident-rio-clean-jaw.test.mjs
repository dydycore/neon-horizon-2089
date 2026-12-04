import assert from 'node:assert/strict';
import test from 'node:test';
import {characters} from '../characters.mjs';
import {residentCostume,residentCostumeRender} from '../public/resident-costumes.js';
import {residentMesh} from '../public/visuals.js';
import {residentFaceDesign} from '../public/bergs02-mesh.js';

test('Rio has a dyed sculpted beard without dye spreading to eyes, brows or clothes',async()=>{
 const rig=await residentCostume('rio').ready();
 const n=characters.find(n=>n.id==='rio'),state={...n,...residentCostumeRender('rio'),plan:{kind:'leisure'},reduceMotion:true};
 const mesh=residentMesh(state,2,2).body;
 assert.deepEqual(mesh,residentMesh(state,2,0).body);
 assert.equal(residentFaceDesign('rio').facialHair,'short');
 let upper=0,lower=0,lips=0,brows=0;
 for(let i=0;i<rig.indices.length;i++){
  const j=rig.indices[i]*10;
  const [x,y,z,,,,r,g,b]=rig.points.subarray(j,j+9);
  const k=mesh[i*10+9],kind=k<64?k:23+Math.floor((k-64)/262144);
  if(kind===28)lips++;
  if(rig.weights[rig.indices[i]*3]!==1)continue;
  if(Math.abs(x)<.087&&y>1.655&&y<1.753&&z>.060&&z<.121){
   assert.deepEqual(mesh.subarray(i*10+6,i*10+9),rig.points.subarray(j+6,j+9));brows++;
  }
  const [rr,gg,bb]=mesh.subarray(i*10+6,i*10+9);
  const dyed=bb>rr*1.27&&bb>gg*1.31&&r>g*1.22&&z>.055;
  if(dyed&&y>1.596&&y<1.637&&Math.abs(x)<.073)upper++;
  if(dyed&&y>1.520&&y<1.582&&Math.abs(x)<.087)lower++;
 }
 assert.ok(upper>15&&lower>15&&lips>8&&brows>35,`${upper} ${lower} ${lips} ${brows}`);
});

test('Rio has no cobalt tips on the lower jaw and keeps the blue crown',async()=>{
 const q=await residentCostume('rio').ready(),p=q.points;
 let jaw=0,hair=0;
 for(let j=0;j<p.length;j+=10){
  if(q.weights[j/10*3]!==1)continue;
  const [x,y,z,,,,r,g,b]=p.subarray(j,j+9),a=Math.abs(x);
  if(a>.069&&a<.092&&y>1.543&&y<1.608&&z>-.004&&z<.042){
   assert.ok(!(b>g*1.42&&g>r*1.23));
   if(r>.22&&r>g*1.31&&g>b*1.19)jaw++;
  }
  if(y>1.770&&b>g*1.40&&g>r*1.18)hair++;
 }
 assert.ok(jaw>12&&hair>30,`${jaw}/${hair}`);
});
