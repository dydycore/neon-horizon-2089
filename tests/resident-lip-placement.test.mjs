import assert from 'node:assert/strict';
import test from 'node:test';
import {characters} from '../characters.mjs';
import {residentCostume,residentCostumeRender} from '../public/resident-costumes.js';
import {residentMesh} from '../public/visuals.js';
import {surfaceMaterialModulation} from '../public/surface-materials.js';

function frontSample(rig,mesh,x,y){
 let front=null;
 for(let i=0;i<rig.indices.length;i+=3){
  const indices=Array.from(rig.indices.slice(i,i+3));
  if(!indices.every(v=>rig.weights[v*3]===1))continue;
  const [a,b,c]=indices.map(v=>rig.points.subarray(v*10,v*10+3));
  const d=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);
  if(Math.abs(d)<1e-10)continue;
  const w=[((b[1]-c[1])*(x-c[0])+(c[0]-b[0])*(y-c[1]))/d,((c[1]-a[1])*(x-c[0])+(a[0]-c[0])*(y-c[1]))/d];
  w.push(1-w[0]-w[1]);
  if(w.some(v=>v<-.0000001))continue;
  const z=w[0]*a[2]+w[1]*b[2]+w[2]*c[2];
  if(front&&z<=front.z)continue;
  const encoded=[0,1,2].map(j=>mesh[(i+j)*10+9]-64),kind=23+Math.floor(encoded[0]/262144);
  let amount=0;
  if(kind>=27&&kind<=30||kind>=33&&kind<=36){
   const uv=encoded.map(v=>v%262144);
   const u=w.reduce((p,t,j)=>p+t*(Math.floor(uv[j]/512)/1450-.17),0);
   const v=w.reduce((p,t,j)=>p+t*((uv[j]%512)/1900-.13),0);
   amount=1-surfaceMaterialModulation(kind>=33?[27,29,28,29][kind-33]:kind,u,v+(kind>=33?.004:0),1);
   if(kind>=33&&v>=.011)amount=0;
  }
  front={z,amount};
 }
 return front?.amount??0;
}

const authored=['axel','kian','lucas','remy','romy','tao','diego','enzo','finn','sol','rio','theo','pavel'];
for(const [id,mid] of authored.map((id,i)=>[id,[1.602,1.599,1.602,1.595,1.596,1.604,1.594,1.590,1.591,1.597,1.596,1.603,1.592][i]]))test(id+' : pigment at the intended lip, never on the visible cheeks or chin',async()=>{
 const rig=await residentCostume(id).ready(),c=characters.find(n=>n.id===id);
 const state={...c,...residentCostumeRender(id),plan:{kind:'leisure'},reduceMotion:true};
 const mesh=residentMesh(state,2,2).body;
 assert.equal(mesh.length,rig.indices.length*10);
 assert.deepEqual(mesh,residentMesh({...state,activityPose:'sit-read'},2,2).body.map((v,i)=>i%10===9?v:mesh[i]));
 const central=[-.009,-.005,0,.004,.008].map(y=>frontSample(rig,mesh,.002,mid+y));
 assert.ok(central.some(a=>a>.19),id+' visible pigment '+central);
 for(const x of [-.051,-.044,0,.044,.051]){
  assert.equal(frontSample(rig,mesh,x,mid+.022),0,id+' upper lip boundary');
  assert.equal(frontSample(rig,mesh,x,mid-.022),0,id+' lower lip boundary');
  if(x)assert.equal(frontSample(rig,mesh,x,mid),0,id+' cheek boundary');
 }
});
