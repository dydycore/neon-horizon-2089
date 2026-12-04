import {readFileSync,writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {join} from 'node:path';
import {surfaceMaterialModulation,arrivalCeramicPool} from '../public/surface-materials.js';
const req=createRequire(import.meta.url);
let createCanvas;
try{({createCanvas}=req('@napi-rs/canvas'));}catch{({createCanvas}=req(join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'@napi-rs/canvas')));}
const src=readFileSync(new URL('../public/game.js',import.meta.url),'utf8'),cut=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)));
const draw=new Function('surfaceMaterialModulation','arrivalCeramicPool','mesh','pixels','w','h','eye','aim','yaw','room',cut('function multiply(','let player=')+
 cut('function project(','function drawAtmosphere(')+'softwareRoomLight=1;const depth=new Float32Array(w*h),vp=matrix(eye,yaw,aim,w/h,1.13);drawSoftwareMesh(room,vp,eye,true,pixels,depth,w,h,false,1,false);drawSoftwareMesh(mesh,vp,eye,true,pixels,depth,w,h,true,1,false);');



import {createInteriorRoom} from '../interiors.mjs';
const building={id:'cantine-proof',address:{label:'Cantine des voisins'},venueIds:['cantine'],apartmentIds:[],venueNames:{}};
const room=createInteriorRoom(building,{type:'venue',venueId:'cantine',floor:0},[],{foodStations:true});
const point=room.fixtures.find(a=>a.kind==='drinking-fountain');
if(!point)throw Error('No fountain geometry');
const geometry=new Function('room',cut('const V=[],D=[]','const solid=')+'room.draw({box,cylinder,sphere});return new Float32Array(V);')(room);
const width=1000,height=660,c=createCanvas(width,height),ctx=c.getContext('2d');
const frame=ctx.createImageData(width,height-98),pixels=new Uint32Array(frame.data.buffer);
pixels.fill(0xff30271e);
const eye=[point.x-2.35,1.57,point.z+2.05],aim=Math.atan2(1.05-eye[1],Math.hypot(point.x-eye[0],point.z-eye[2])),yaw=Math.atan2(point.x-eye[0],eye[2]-point.z);
draw(surfaceMaterialModulation,arrivalCeramicPool,new Float32Array(0),pixels,width,frame.height,eye,aim,yaw,geometry);
ctx.fillStyle='#0e1724';ctx.fillRect(0,0,width,height);ctx.putImageData(frame,0,66);
ctx.fillStyle='#9beac8';ctx.font='bold 25px sans-serif';ctx.fillText('NÉON HORIZON / ABREUVOIR DE LA CANTINE',24,39);
ctx.fillStyle='#e6effa';ctx.font='15px sans-serif';ctx.fillText('Maillage du jeu · rendu de contrôle local, non publié',24,649);
writeFileSync(process.argv[2],c.toBuffer('image/png'));
