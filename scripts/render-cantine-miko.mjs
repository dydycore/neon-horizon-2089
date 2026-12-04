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

const names=['gare','cantine'];
const building={id:'food-interior-inspection',label:'Inspection Aurora',floorCount:8,venueIds:names,apartmentIds:[],venueNames:{}};
const points=new Function('room','courier','task',cut('const V=[],D=[]','const solid=')+'room.draw({box,cylinder,sphere});if(task==="deliver"){const f=courier.heading,x=courier.x+Math.sin(f)*.29,z=courier.z+Math.cos(f)*.29;box(x,1.00,z,.42,.24,.30,[.29,.42,.50],6);box(x,1.10,z,.43,.035,.31,[.65,.76,.54],1.5);}return new Float32Array(V);');
async function render(place,task,heading){
 const actor=(id,duty)=>{const index=characters.findIndex(k=>k.id===id);return {...characters[index],profile:{index},route:[],plan:{...lifePlan(id,680),place,kind:'work',foodDuty:duty}};};
 const source=place==='gare'?[actor('miko',task)]:[actor('miko',task),actor('alba',null)];
 const room=createInteriorRoom(building,{type:'venue',venueId:place},source,{foodStations:true});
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
const n=scene.find(n=>n.id==='miko');if(!n)throw Error('Miko not located in the assigned room');
const occupied=p=>room.colliders.some(c=>Math.abs(c.x-p.x)<c.w/2+.22&&Math.abs(c.z-p.z)<c.d/2+.22);
const options=[];
for(const a of [0,.28,-.28,.57,-.57,1,-1,1.4,-1.4,3.14])for(const r of [2.15,2.65,3.2]){
 const angle=n.heading+a,p={x:n.x+Math.sin(angle)*r,z:n.z+Math.cos(angle)*r};
 if(Math.abs(p.x)>room.width/2-.4||Math.abs(p.z)>room.depth/2-.4||occupied(p))continue;
 const score=Array.from({length:12},(_,i)=>(i+1)/14).filter(t=>occupied({x:p.x+(n.x-p.x)*t,z:p.z+(n.z-p.z)*t})).length;
 options.push({p,angle,r,score});
}
const {p,angle,r}=options.sort((a,b)=>a.score-b.score)[0]??{p:room.spawn,angle:0,r:3.5};
const W=760,H=568,cv=createCanvas(W,H),bc=cv.getContext('2d'),frame=bc.createImageData(W,H),pixels=new Uint32Array(frame.data.buffer);
pixels.fill(0xff30271e);
draw(surfaceMaterialModulation,arrivalCeramicPool,new Float32Array(vertices),pixels,W,H,[p.x,1.49,p.z],Math.atan2(1.07-1.49,r),-angle,points(room,n,task));
bc.putImageData(frame,0,0);
bc.fillStyle='#0e1724';bc.fillRect(0,0,W,62);
bc.font='bold 21px sans-serif';bc.fillStyle='#9beac8';bc.fillText(heading,22,27);
bc.font='14px sans-serif';bc.fillStyle='#e6effa';bc.fillText(room.title+' · Rendu de contrôle local',23,50);

 return cv;
}
const a=await render('gare','collect','01  /  RETRAIT À LA GARE');
const b=await render('cantine','deliver','02  /  REMISE À LA CANTINE');
const page=createCanvas(1544,674), c=page.getContext('2d');
c.fillStyle='#0e1724';c.fillRect(0,0,page.width,page.height);
c.fillStyle='#9beac8';c.font='bold 27px sans-serif';c.fillText('NÉON HORIZON / MIKO ET LA CAISSE D’INGRÉDIENTS',14,43);
c.drawImage(a,8,56);c.drawImage(b,776,56);
c.fillStyle='#e6effa';c.font='18px sans-serif';c.fillText('Maillages et postes du jeu · Deux poses de contrôle local · Pas une capture de partie',14,654);
writeFileSync(process.argv[2],page.toBuffer('image/png'));
