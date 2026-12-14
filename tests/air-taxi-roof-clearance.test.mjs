import assert from 'node:assert/strict';
import test from 'node:test';
import {characters} from '../characters.mjs';
import {residentMesh} from '../public/visuals.js';
import {residentCostume,residentCostumeRender} from '../public/resident-costumes.js';
import {drawFlightPod,pearlEntryPose,PEARL_ENTRY_SECONDS} from '../public/air-mobility.js';

function roofSurface(cab) {
 const out=[];
 drawFlightPod({tri:(a,b,c,n,col,mat)=>{
  if(mat!==53||![a,b,c].every(([x,y])=>y>cab.y+.89&&Math.abs(x)<.92))return;
  const u=b[0]-a[0],v=b[2]-a[2],U=c[0]-a[0],V=c[2]-a[2],det=u*V-v*U;
  if(Math.abs(det)>1e-8)out.push({a,u,v,U,V,det,by:b[1]-a[1],cy:c[1]-a[1]});
 }},cab);
 return out;
}
function roofHeightAt(surfaces,x,z){
 let h=-Infinity;
 for(const {a,u,v,U,V,det,by,cy} of surfaces){
  const X=x-a[0],Z=z-a[2],p=(X*V-Z*U)/det,q=(u*Z-v*X)/det;
  if(p>=0&&q>=0&&p+q<=1)h=Math.max(h,a[1]+p*by+q*cy);
 }
 return h;
}

test('Taxi: Malik’s real mesh clears the fixed roof when entering and leaving from both sides',async()=>{
 const id='malik',costume=residentCostume(id),rig=await costume.ready();
 assert.ok(rig,'test the authored tall character, not a placeholder');
 assert.equal(costume.heightCm,198);
 const index=characters.findIndex(n=>n.id===id);
 const n={...characters[index],...residentCostumeRender(id),id,profile:{index},height:costume.height,route:[]};
 const cab={id:'aero-1',x:0,y:1.5,z:0,yaw:0,detail:true,dock:{open:1}};
 const surfaces=roofSurface(cab);
 assert.ok(surfaces.length>=80);
 for(const side of [-1,1])for(const exiting of [false,true]){
  let min=Infinity,covered=0;
  for(let frame=0;frame<=144;frame++){
   const t=frame*PEARL_ENTRY_SECONDS/144;
   const f=pearlEntryPose(cab,side,t,{height:costume.height,exiting});
   const m=residentMesh({...n,walking:f.moving,activityPose:f.moving?'walk':'idle',taxiSit:f.poseBlend,
    gaitPhase:f.gait,gaitStride:f.moving?.62:0,gaitStepLength:.38,seatHeight:f.seatHeight,passengerFootY:f.footY},t,2);
   const yaw=Math.PI-f.yaw,cs=Math.cos(yaw),sn=Math.sin(yaw);
   for(const [arr,bob] of [[m.body,m.bob],[m.limbs,0]])for(let i=0;i<arr.length;i+=10){
    const y=f.offset+(arr[i+1]+bob)*f.scale;
    if(y<cab.y+.76)continue;
    const X=arr[i]*f.xScale*costume.width,Z=arr[i+2]*f.zScale,x=f.x+X*cs+Z*sn,z=f.z-X*sn+Z*cs;
    const h=roofHeightAt(surfaces,x,z);
    if(Number.isFinite(h)){covered++;min=Math.min(min,h-y);}
   }
  }
  assert.ok(covered>=1000,'did not sample the actor inside the canopy');
  assert.ok(min>=.015,`side ${side}, exiting ${exiting}: only ${min.toFixed(3)} m of roof clearance`);
 }
});
