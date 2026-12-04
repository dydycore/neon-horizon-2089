import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {bergs02Data} from '../public/bergs02-data.js';
import {decodeBergs} from '../public/bergs02-mesh.js';
import {residentMesh,visiblePortraitDescription} from '../public/visuals.js';
import {createExactMeshCache} from '../public/resident-pose-cache.js';
import {surfaceMaterialModulation} from '../public/surface-materials.js';

const n={id:'kael',name:'Kaël',height:.9,fullBergs:true,style:2,profile:{index:7,work:'fabrique'},plan:{kind:'leisure'}};
const file=new URL('../public/game.js',import.meta.url);
const source=readFileSync(file,'utf8');
const cut=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b,source.indexOf(a)));
function span(body,axis){
 let lo=Infinity,hi=-Infinity;
 for(let p=axis;p<body.length;p+=10){lo=Math.min(lo,body[p]);hi=Math.max(hi,body[p]);}
 return [lo,hi];
}
test('Bergs02 uses the authored model only on Kaël nearby; walking, seated and repair remain articulated',()=>{
 const raw=Uint8Array.from(Buffer.from(bergs02Data,'base64')).buffer;
 assert.equal(decodeBergs(raw).indices.length/3,3156);
 assert.throws(()=>decodeBergs(raw.slice(0,-1)),/length|geometry/);
 const stand=residentMesh(n,1.7,2);
 const walk=residentMesh({...n,walking:true,gaitPhase:0,gaitStride:1},1.7,2);
 const crossed=residentMesh({...n,walking:true,gaitPhase:Math.PI,gaitStride:1},1.7,2);
 const seated=residentMesh({...n,activityPose:'sit-read'},1.7,2);
 const repair=residentMesh({...n,activityPose:'repair'},1.7,2);
 for(const m of [stand,walk,crossed,seated,repair]){
  assert.equal(m.body.length,3156*30);
  for(let i=0;i<m.body.length;i+=10){
   const [x,y,z,nx,ny,nz,...colors]=m.body.subarray(i,i+10);
   assert.ok([x,y,z,nx,ny,nz,...colors].every(Number.isFinite));
   assert.ok(Math.abs(Math.hypot(nx,ny,nz)-1)<.01);
   assert.ok(y>-.08&&y<2.1);
  }
 }
 assert.ok(span(stand.body,1)[1]>1.7);
 assert.ok(span(seated.body,1)[1]+.16<span(stand.body,1)[1]);
 assert.ok(span(walk.body,2)[1]>span(stand.body,2)[1]+.13);
 assert.notDeepEqual(crossed.body,walk.body);
 assert.ok(seated.limbs.length>0&&repair.limbs.length>0);
 assert.match(visiblePortraitDescription(n),/barbe courte/);
 const cache=createExactMeshCache(residentMesh);
 assert.equal(cache.mesh(n,1.7).body.length,3156*30);
 assert.notEqual(cache.mesh({...n,fullBergs:false},1.7).body.length,3156*30);
 assert.notEqual(residentMesh({...n,id:'nova'},1.7).body.length,3156*30);
});
test('actual game compatibility renderer draws the web asset at rest and after an authored step',()=>{
 const raster=new Function('body','surfaceMaterialModulation',
  'let vertices=[];'+cut('const vert=','const solid=')+cut('function multiply(','let player=')+cut('function project(','function drawAtmosphere(')+
  'const w=506,h=416,eye=[0,1.57,2.9],vp=matrix(eye,0,-.18,w/h);const p=new Uint32Array(w*h),d=new Float32Array(p.length); softwareRoomLight=1; drawSoftwareMesh(body,vp,eye,true,p,d,w,h); return {p,d,w,h};');
 const rest=raster(residentMesh(n,2,2).body,surfaceMaterialModulation);
 const walk=raster(residentMesh({...n,walking:true,gaitPhase:.7,gaitStride:.85},2,2).body,surfaceMaterialModulation);
 for(const {p,d,w,h} of [rest,walk]){
  let covered=0,chroma=0,ylo=h,yhi=0;
  for(let i=0;i<d.length;i++)if(d[i]>0){
   covered++;const y=Math.floor(i/w),rgb=p[i];
   ylo=Math.min(y,ylo);yhi=Math.max(y,yhi);
   if((rgb>>>8&255)>(rgb&255)+8)chroma++;
  }
  assert.ok(covered>2200&&chroma>300&&yhi-ylo>130&&yhi<h-8,JSON.stringify({covered,chroma,ylo,yhi,h}));
 }
 let delta=0;for(let i=0;i<rest.d.length;i++)if((rest.d[i]>0)!==(walk.d[i]>0))delta++;
 assert.ok(delta>500);
});
