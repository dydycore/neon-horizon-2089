import test from 'node:test';
import assert from 'node:assert/strict';
import {residentBrowPigment} from '../public/resident-brow-finish.js';
import {characters} from '../characters.mjs';
import {residentCostume} from '../public/resident-costumes.js';
import {residentMesh} from '../public/visuals.js';

test('Blender hair finish keeps protected facial features and mesh shape at every distance',async()=>{
 for(const id of ['ines','cora','maya','nami','tess','hana','uma']){
  const char=characters.find(c=>c.id===id),rig=await residentCostume(id).ready();
  const actor={...char,profile:{index:characters.indexOf(char)},plan:{kind:'leisure'},costumeRig:rig,reduceMotion:true};
  const mesh=residentMesh(actor,1,2).body,far=residentMesh(actor,1,0).body;
  assert.deepEqual(mesh,far);
  const brow=residentBrowPigment(rig,id);
  let finished=0,protectedCount=0,cloth=0;
  for(let i=0;i<rig.indices.length;i++){
   const point=rig.indices[i]*10,start=i*10;
   const colorChanged=[6,7,8].some(k=>Math.abs(rig.points[point+k]-mesh[start+k])>1e-5);
   if(i>=rig.nativeHeadStart*3){
    assert.equal(mesh[start+9],22);
    if(colorChanged)finished++;
    if(!brow?.has(i)&&rig.points[point+1]<=1.736&&rig.points[point+2]>=.085&&Math.abs(rig.points[point])<=.098){
     assert.equal(colorChanged,false,id+' authored face');protectedCount++;
    }
   }else if(colorChanged&&mesh[start+9]>=64){
    const mat=23+Math.floor((mesh[start+9]-64)/262144);
    assert.ok([23,24,26].includes(mat),id+' hardware and face retain their original color');
    cloth++;
   }
  }
  assert.ok(finished>=30&&protectedCount>=40&&cloth>=30,id);
 }
});
