import {readFileSync,writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {join} from 'node:path';
import {characters} from '../characters.mjs';
import {residentCostume,residentCostumeRender} from '../public/resident-costumes.js';
import {residentMesh} from '../public/visuals.js';
import {surfaceMaterialModulation,arrivalCeramicPool} from '../public/surface-materials.js';
const req=createRequire(import.meta.url);
let createCanvas;
try{({createCanvas}=req('@napi-rs/canvas'));}catch{({createCanvas}=req(join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'@napi-rs/canvas')));}
const src=readFileSync(new URL('../public/game.js',import.meta.url),'utf8'),cut=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)));
const draw=new Function('surfaceMaterialModulation','arrivalCeramicPool','mesh','pixels','w','h','eye','aim','yaw','room',cut('function multiply(','let player=')+
 cut('function project(','function drawAtmosphere(')+'softwareRoomLight=1;const depth=new Float32Array(w*h),vp=matrix(eye,yaw,aim,w/h,1.13);drawSoftwareMesh(room,vp,eye,true,pixels,depth,w,h,false,1,false);drawSoftwareMesh(mesh,vp,eye,true,pixels,depth,w,h,true,1,false);');


import {createInteriorRoom,layoutInteriorResidents} from '../interiors.mjs';
import {createInteriorMotion} from '../public/interior-motion.js';
import {lifePlan} from '../simulation.mjs';
const names=['observatoire','atelier','cafe'];
const building={id:'portrait-interior-inspection',label:'Inspection Aurora',floorCount:8,venueIds:names,apartmentIds:[],venueNames:{}};
const points=new Function('room',cut('const V=[],D=[]','const solid=')+'room.draw({box,cylinder,sphere});return new Float32Array(V);');
const plans=t=>characters.map((n,index)=>({...n,profile:{index},plan:lifePlan(n.id,t),route:[]}));
const time=Array.from({length:72},(_,i)=>i*20).find(t=>lifePlan('nils',t).place==='observatoire'&&lifePlan('nils',t).kind==='work');
if(time===undefined)throw Error('roster has no observatory shift');
const source=plans(time).filter(n=>n.plan.place==='observatoire'&&!['rest','hygiene'].includes(n.plan.kind));
const room=createInteriorRoom(building,{type:'venue',venueId:'observatoire'});
const scene=createInteriorMotion({layoutResidents:layoutInteriorResidents}).update({room,residents:source,dt:0});
const vertices=[];
for(const n of scene){
 const d=residentCostume(n.id);await d?.ready();
 const view=residentMesh({...n,...residentCostumeRender(n.id),height:d?.height??n.height,reduceMotion:true},2.7,2);
 const w=d?.width??1+(n.skin%3)*.045,h=d?.height??n.height,cs=Math.cos(n.heading),sn=Math.sin(n.heading);
 for(const [part,bob]of [[view.body,view.bob],[view.limbs,0]])for(let i=0;i<part.length;i+=10){
  const [x,y,z,nx,ny,nz,r,g,b,m]=part.slice(i,i+10);
  vertices.push(n.x+x*w*cs+z*sn,(y+bob)*h,n.z-x*w*sn+z*cs,nx*cs+nz*sn,ny,-nx*sn+nz*cs,r,g,b,m);
 }
}
const n=scene.find(n=>n.id==='nils');if(!n)throw Error('Nils not located in his planned room');
const occupied=p=>room.colliders.some(c=>Math.abs(c.x-p.x)<c.w/2+.22&&Math.abs(c.z-p.z)<c.d/2+.22);
const options=[];
for(const a of [0,.28,-.28,.57,-.57,1,-1,1.4,-1.4,3.14])for(const r of [2.15,2.65,3.2]){
 const angle=n.heading+a,p={x:n.x+Math.sin(angle)*r,z:n.z+Math.cos(angle)*r};
 if(Math.abs(p.x)>room.width/2-.4||Math.abs(p.z)>room.depth/2-.4||occupied(p))continue;
 const score=Array.from({length:12},(_,i)=>(i+1)/14).filter(t=>occupied({x:p.x+(n.x-p.x)*t,z:p.z+(n.z-p.z)*t})).length;
 options.push({p,angle,r,score});
}
const {p,angle,r}=options.sort((a,b)=>a.score-b.score)[0]??{p:room.spawn,angle:0,r:3.5};
const W=1100,H=655,cv=createCanvas(W,H),bc=cv.getContext('2d'),frame=bc.createImageData(W,H),pixels=new Uint32Array(frame.data.buffer);
pixels.fill(0xff30271e);
draw(surfaceMaterialModulation,arrivalCeramicPool,new Float32Array(vertices),pixels,W,H,[p.x,1.49,p.z],Math.atan2(1.07-1.49,r),-angle,points(room));
bc.putImageData(frame,0,0);
bc.fillStyle='#0e1724';bc.fillRect(0,0,W,62);
bc.font='bold 21px sans-serif';bc.fillStyle='#9beac8';bc.fillText('NILS DANS SON LIEU DE TRAVAIL',22,27);
bc.font='14px sans-serif';bc.fillStyle='#e6effa';bc.fillText(room.title+' · Rendu local de la pièce et des habitants prévus à ce moment',23,50);
writeFileSync(process.argv[2],cv.toBuffer('image/png'));
console.log(JSON.stringify({time,venue:room.venueId,actors:scene.map(n=>({id:n.id,pose:n.activityPose})),camera:options[0]}));
