import test from 'node:test';
import assert from 'node:assert/strict';
import {characters} from '../characters.mjs';
import {residentCostume,residentCostumeRender} from '../public/resident-costumes.js';
import {lowerMaskPanel} from '../public/resident-groom-finish.js';
import {residentMesh} from '../public/visuals.js';

for(const id of ['nils','lou'])test(id+' : le bord du casque est bleu et ne recolore ni le visage ni le vêtement',async()=>{
 const rig=await residentCostume(id).ready(),n=characters.find(n=>n.id===id);
 const state={...n,...residentCostumeRender(id),plan:{kind:'leisure'},reduceMotion:true};
 const near=residentMesh(state,2,2).body;
 assert.deepEqual(near,residentMesh(state,2,0).body);
 let shell=0,corrected=0,protectedSkin=0,lower=0;
 for(let i=0;i<rig.indices.length;i++){
  const v=rig.indices[i],p=v*10,k=i*10;
  const [x,y,z,,,,r,g,b]=rig.points.subarray(p,p+9);
  const material=23+Math.floor((near[k+9]-64)/262144);
  if((material===32||material===41&&y>=1.684&&z>.145)&&y>=1.59&&rig.weights[v*3]===1){
   assert.equal(rig.weights[v*3],1);
   assert.ok(y>=1.59);
   assert.ok(near[k+8]>near[k+7]*1.12);
   if(r>g*1.15&&g>b*1.05){
    assert.ok(y>=1.684&&z>(id==='nils'?.145:.148));
    assert.ok(near[k+8]>near[k+6]*2);
    corrected++;
   }
   shell++;
  }
  const first=i-i%3, tri=[0,1,2].map(j=>rig.indices[first+j]);
  const lowerPanel=tri.every(v=>rig.weights[v*3]===1)&&lowerMaskPanel(id,first/3,tri.map(v=>rig.points.subarray(v*10,v*10+9)));
  if(lowerPanel){assert.ok(near[k+8]>near[k+7]&&near[k+7]>near[k+6]);lower++;}
  if(!lowerPanel&&Math.abs(x)<.063&&y>1.565&&y<1.735&&z>.063&&z<.140&&r>g*1.16&&g>b*1.05){
   assert.ok(material!==32&&material!==41);
   assert.deepEqual(near.subarray(k+6,k+9),rig.points.subarray(p+6,p+9));
   protectedSkin++;
  }
 }
 assert.ok(shell>160&&corrected>30&&protectedSkin>45&&lower>30,`${id}: shell ${shell}, corrected ${corrected}, retained skin ${protectedSkin}`);
});
