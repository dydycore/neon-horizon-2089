import {pathToFileURL} from 'node:url';
import {loadWardrobePilot,poseWardrobePilot,poseWardrobeCandidate,wardrobePilotBodies,wardrobePilotOptions,wardrobeFitProfiles} from '../public/wardrobe-pilot.js';
import {residentActivityPose} from '../public/visuals.js';
const subtract=(a,b)=>a.map((v,i)=>v-b[i]);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const xyz=(mesh,i)=>Array.from(mesh.subarray(i,i+3));
function triangles(mesh){
 const rows=[],allowances=process.argv.slice(2).map(Number);
 if(!allowances.length)allowances.push(0);
 for(let i=0;i<mesh.length;i+=30){
  const v=[xyz(mesh,i),xyz(mesh,i+10),xyz(mesh,i+20)];
  const range=[0,1,2].map(k=>[Math.min(...v.map(x=>x[k])),Math.max(...v.map(x=>x[k]))]);
  rows.push({v,range});
 }
 return rows.sort((a,b)=>a.range[1][0]-b.range[1][0]);
}
// Interior segment vs triangle. Edges merely touching and coplanar
// triangles are intentionally excluded. This is not cloth physics.
function cuts(a,b,[p,q,r]){
 const segment=subtract(b,a),u=subtract(q,p),v=subtract(r,p),h=cross(segment,v),det=dot(u,h);
 if(Math.abs(det)<1e-11)return false;
 const s=subtract(a,p),x=dot(s,h)/det;
 if(x<=.0001||x>=.9999)return false;
 const k=cross(s,u),y=dot(segment,k)/det;
 if(y<=.0001||x+y>=.9999)return false;
 const t=dot(v,k)/det;
 return t>.0001&&t<.9999;
}
function crossing(left,right){
 let pairs=0,areas=0;
 for(const a of triangles(left)){
  let touched=false;
  for(const b of right){
   if(b.range[1][0]>a.range[1][1])break;
   if(b.range[1][1]<a.range[1][0]||a.range[0][1]<b.range[0][0]||a.range[0][0]>b.range[0][1]||
      a.range[2][1]<b.range[2][0]||a.range[2][0]>b.range[2][1])continue;
   for(let e=0;e<3;e++)if(cuts(a.v[e],a.v[(e+1)%3],b.v)||cuts(b.v[e],b.v[(e+1)%3],a.v)){
    pairs++;touched=true;break;
   }
  }
  if(touched)areas++;
 }
 return {pairs,areas};
}
export function wardrobeContacts(parts){
 const [head,,hand,shoe,top,pants]=parts;
 return {
  cuff:crossing(hand,triangles(top)),
  neckline:crossing(head,triangles(top)),
  hem:crossing(shoe,triangles(pants)),
  waist:crossing(top,triangles(pants))
 };
}
export function auditPose(phase){
 if(phase==='seated')return residentActivityPose({activityPose:'sit-read'},1.1);
 if(phase==='reach')return residentActivityPose({foundPickup:{pose:'reach',phase:.8}},1.1);
 return residentActivityPose({plan:{kind:'leisure'},walking:phase!==null,gaitPhase:phase??0,gaitStride:.62,reduceMotion:false},1.1);
}
export const samples=[null,0,.6,1.6,2.7,3.8,5.1,6.0,'seated','reach'];
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const rows=[],allowances=process.argv.slice(2).map(Number);
 if(!allowances.length)allowances.push(0);
 for(const {id} of wardrobePilotBodies()){
  const opts=wardrobePilotOptions(id);
  for(const top of opts.top)for(const pants of opts.trousers){
   const fitting=await loadWardrobePilot(id,top,pants);
   for(const phase of samples){
    const pose=auditPose(phase),base=wardrobeContacts(poseWardrobePilot(fitting,pose).parts);
    for(const [profile] of wardrobeFitProfiles().slice(1))for(const allowance of allowances){
     const next=wardrobeContacts(poseWardrobeCandidate(fitting,pose,profile,allowance).parts);
     rows.push({id,top,pants,profile,allowance,phase,base,next});
    }
   }
  }
 }
 process.stdout.write(JSON.stringify(rows,null,2)+'\n');
}
