import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {drawIndoorSanitaryCabin} from '../public/street-spaces.js';
import {createRequire} from 'node:module';
import {buildInteriorCatalog,createInteriorRoom} from '../interiors.mjs';
import {characters} from '../characters.mjs';
import {PLACES} from '../simulation.mjs';
import {SERVICE_PLACES} from '../services.mjs';
import {premiumRoomPrimitives} from '../public/city-premium.js';
import {surfaceMaterialModulation,arrivalCeramicPool} from '../public/surface-materials.js';
const require=createRequire(import.meta.url);
let createCanvas;try{({createCanvas}=require('@napi-rs/canvas'));}catch{({createCanvas}=require(join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'@napi-rs/canvas')));}
const src=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
const cut=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)));
const world=[];for(const side of [-1,1])for(let z=22;z>-110;z-=18)
 for(const [x,w,d,h]of [[18,15,13,32],[38,18,14,60],[60,20,17,80]])world.push({x:side*x,z,w,d,h});
const model=buildInteriorCatalog(world,characters,{...PLACES,...SERVICE_PLACES});
const bake=new Function('room','decorate','cab','door',cut('const V=[],D=[]','const solid=')+
 'room.draw(decorate({box,cylinder,sphere,tri},room));const glass=[];const shell=(...x)=>{if(x[5]!==43)return tri(...x);vertices=glass;tri(...x);vertices=V;};cab({box,tri:shell},room.privacyCabin,door);return [new Float32Array(V),new Float32Array(glass)];');
const draw=new Function('mesh','glass','rgb','w','h','eye','yaw','pitch','surfaceMaterialModulation','arrivalCeramicPool',cut('function multiply(','let player=')+cut('function project(','function renderSoftware(')+
 'softwareDaylight=.68;const depth=new Float32Array(w*h);fillSoftwareSky(rgb,w,h,pitch,true);const vp=matrix(eye,yaw,pitch,w/h,.89);drawSoftwareMesh(mesh,vp,eye,true,rgb,depth,w,h);overlayParkGlass(glass,vp,eye,rgb,depth,w,h,{pixels:new Uint32Array(w*h),depth:new Float32Array(w*h)});');
const W=1600,H=1300,canvas=createCanvas(W,H),ctx=canvas.getContext('2d');
ctx.fillStyle='#101b22';ctx.fillRect(0,0,W,H);
const samples=[];
for(const [turn,layoutScale,label] of [[1,.83,'Studio compact'],[3,1.10,'Appartement spacieux']]){
 for(const n of characters){
  const hall=model.buildings.find(b=>b.id===model.homeBuilding[n.id]);
  const building={...hall,playerHomes:{[n.id]:{layoutScale}}};
  const room=createInteriorRoom(building,{type:'apartment',residentId:n.id},characters);
  if(room.privacyCabin.turn===turn){samples.push([room,label]);break;}
 }
}
for(const [row,[room,label]] of samples.entries()){
 const p=room.privacyCabin;
 for(let i=0;i<2;i++){
  const opaque=i===1,eye=[p.x+(p.turn===1?-2.55:2.55),1.75,p.z+(p.turn===1?1.23:-1.23)];
  const yaw=Math.atan2(p.x-eye[0],eye[2]-p.z),pitch=Math.atan2(1.40-eye[1],Math.hypot(p.x-eye[0],p.z-eye[2]));
  const frame=ctx.createImageData(W/2-4,(H-78)/2-38);
  const [mesh,glass]=bake(room,premiumRoomPrimitives,drawIndoorSanitaryCabin,{opaque,phase:0});
  draw(mesh,glass,new Uint32Array(frame.data.buffer),frame.width,frame.height,eye,yaw,pitch,surfaceMaterialModulation,arrivalCeramicPool);
  ctx.putImageData(frame,i*W/2+2,73+row*(H-73)/2);
  ctx.font='bold 23px sans-serif';ctx.fillStyle='#eefbfb';
  ctx.fillText(label+(opaque?' · occupée':' · libre'),i*W/2+22,73+(row+1)*(H-73)/2-10);
 }
}
ctx.fillStyle='#f4b87d';ctx.font='bold 13px sans-serif';ctx.fillText('NÉON HORIZON / VUES LOCALES DES MAILLAGES',26,24);
ctx.fillStyle='#eaf7f8';ctx.font='bold 28px sans-serif';ctx.fillText('Logements · la même cuvette, même dans un studio',26,55);
writeFileSync(process.argv[2],canvas.toBuffer('image/png'));
