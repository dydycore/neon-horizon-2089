import test from 'node:test';
import assert from 'node:assert/strict';
import {residentGroomPigment} from '../public/resident-groom-finish.js';
import {residentBrowPigment} from '../public/resident-brow-finish.js';
import {characters} from '../characters.mjs';
import {residentCostume,residentCostumeRender} from '../public/resident-costumes.js';
import {residentMesh} from '../public/visuals.js';

for(const id of ['freya','malik'])test(id+' : la mèche reprend sa couleur sans teindre les yeux, la peau ni le col',async()=>{
 const rig=await residentCostume(id).ready(),n=characters.find(n=>n.id===id);
 const state={...n,...residentCostumeRender(id),plan:{kind:'leisure'},reduceMotion:true};
 const near=residentMesh(state,2,2).body;
 assert.deepEqual(near,residentMesh(state,2,0).body);
 const brow=residentBrowPigment(rig,id),groom=residentGroomPigment(rig,id);
 let protectedSkin=0,repainted=0;
 for(let i=0;i<rig.indices.length;i++){
  const v=rig.indices[i],p=v*10,k=i*10,[x,y,z,,,,r,g,b]=rig.points.subarray(p,p+9);
  if(rig.weights[v*3]!==1||near[k+9]!==22)continue;
  if(!groom?.has(i)&&y>1.584&&y<1.695&&Math.abs(x)<.070&&z>.061&&r>g*1.23&&g>b*1.08){
   assert.deepEqual(near.subarray(k+6,k+9),rig.points.subarray(p+6,p+9));protectedSkin++;
  }
  if(!brow?.has(i)&&r/g>1.23&&g/b>1.08&&Math.abs(near[k+6]-r)>.04){
   if(id==='freya'){assert.ok(y>=1.704&&y<1.738&&z>.116);assert.ok(near[k+8]>.45);}
   else{assert.ok(groom?.has(i)||(Math.abs(x)>.074&&y<1.576&&r>.52));assert.ok(near[k+8]>near[k+6]);}
   repainted++;
  }
 }
 assert.ok(repainted>10&&protectedSkin>20,`${id}: repaint ${repainted}, intact skin ${protectedSkin}`);
});
