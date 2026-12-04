import assert from 'node:assert/strict';
import test from 'node:test';
import {residentBrowPigment} from '../public/resident-brow-finish.js';
import {characters} from '../characters.mjs';
import {residentCostume,residentCostumeRender} from '../public/resident-costumes.js';
import {residentSilhouette,shapeResidentOutfit} from '../public/resident-silhouettes.js';
import {decodeBergs64,bergs02Mesh, residentFaceDesign} from '../public/bergs02-mesh.js';
import {bergs02Data} from '../public/bergs02-data.js';
import {residentActivityPose,residentMesh} from '../public/visuals.js';

test('the 50 existing residents have distinct assignments across fifteen regional fits without replacing garments or altering their face, hands and footwear regions',async()=>{
 const variants=new Set();
 for(const [i,n] of characters.entries()){
  const d=residentSilhouette(n.id);assert.ok(d,n.id);variants.add(d.id);
  const source=n.id==='kael'?decodeBergs64(bergs02Data,'kael'):await residentCostume(n.id).ready();
  const shaped=shapeResidentOutfit(source,n.id);
  assert.equal(shaped.surfaceBase,source);
  for(const prop of ['indices','weights','rest'])assert.equal(shaped[prop],source[prop]);
  let displacement=0,touched=0;
  for(let j=0;j<source.points.length;j+=10){
   const [x,y,z]=source.points.subarray(j,j+3),after=shaped.points.subarray(j,j+10);
   assert.ok(after.every(Number.isFinite));
   assert.equal(after[1],y);
   for(let k=6;k<10;k++)assert.equal(after[k],source.points[j+k]);
   if(y<=.62||y>=1.468||Math.abs(x)>=.275)assert.deepEqual(after,source.points.subarray(j,j+10),n.id+' protected vertex');
   const offset=Math.hypot(after[0]-x,after[2]-z);
   if(offset>1e-5){touched++;displacement=Math.max(displacement,offset);assert.ok(Math.abs(Math.hypot(...after.subarray(3,6))-1)<.00001);}
  }
  assert.ok(touched>30&&displacement>.001&&displacement<.032,n.id);
  const state={...n,...residentCostumeRender(n.id),profile:{index:i},plan:{kind:'leisure'}};
  const at=residentActivityPose(state,.1),original=bergs02Mesh(at,null,source,n.id,'__original__');
  const draw=residentMesh(state,.1,2).body;
  assert.notDeepEqual(draw,original);
  for(const pose of [{},{walking:true,gaitPhase:1.6,gaitStride:.6},{activityPose:'sit-read'},{foundPickup:{pose:'reach',phase:.8}}]){
   const points=residentMesh({...state,...pose},.1,2).body;
   assert.equal(points.length,draw.length,n.id);
   assert.ok(points.every(Number.isFinite),n.id);
  }
  assert.deepEqual(draw,residentMesh(state,.1,0).body,n.id+' no model swap at distance');
 }
 assert.equal(variants.size,15);
 assert.equal(residentSilhouette('not-known'),null);
});

test('new named hair passes protect eye front points outside the separately requested brows; authored beard fits remain intentional',async()=>{
 const hairCampus=['zara','iris','alba','sol','diego','enzo','finn','theo'];
 for(const id of hairCampus){
  const n=characters.find(x=>x.id===id),rig=await residentCostume(id).ready();
  const view=residentMesh({...n,...residentCostumeRender(id),plan:{kind:'leisure'},reduceMotion:true},1.1,2).body;
  const brow=residentBrowPigment(rig,id);
  let strands=0,face=0;
  for(let i=0;i<rig.indices.length;i++){
   const v=rig.indices[i],p=v*10,c=i*10;
   if(rig.weights[v*3]!==1)continue;
   const y=rig.points[p+1],z=rig.points[p+2],a=Math.abs(rig.points[p]);
   if(view[c+9]!==22)continue;
   const changed=[6,7,8].some(k=>Math.abs(rig.points[p+k]-view[c+k])>1e-5);
   if(y>1.74&&changed)strands++;
   if(!brow?.has(i)&&y>=1.66&&y<=1.755&&z>=.085&&a<=.09){face++;assert.equal(changed,false,id);}
  }
  assert.ok(strands>16&&face>3,id+' actual corrective pass preserves facial pigments');
 }
 for(const id of ['sol','diego','enzo','finn','theo'])assert.ok(residentFaceDesign(id).facialHair);
 for(const id of ['zara','alba','iris','ines','maya','cora'])assert.equal(residentFaceDesign(id).facialHair,null);
});
