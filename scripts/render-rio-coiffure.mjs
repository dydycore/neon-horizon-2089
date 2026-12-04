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
const draw=new Function('surfaceMaterialModulation','arrivalCeramicPool','mesh','pixels','w','h','eye','aim','yaw',cut('function multiply(','let player=')+
 cut('function project(','function drawAtmosphere(')+'softwareRoomLight=1;drawSoftwareMesh(mesh,matrix(eye,yaw,aim,w/h,1.03),eye,true,pixels,new Float32Array(w*h),w,h,true,1,false);');
const n=characters.find(n=>n.id==='rio'),d=residentCostume(n.id);await d.ready();
const {body}=residentMesh({...n,x:0,z:0,yaw:0,...residentCostumeRender('rio'),height:d.height,profile:{index:characters.indexOf(n)},plan:{kind:'leisure'},reduceMotion:true},2,2);
for(let v=0;v<body.length;v+=10){body[v]*=d.width;body[v+1]*=d.height;}
const cv=createCanvas(970,572),c=cv.getContext('2d');
const caption=(s,x,y,size,color)=>{c.font=size+'px sans-serif';c.fillStyle=color;c.fillText(s,x,y);};
c.fillStyle='#101a26';c.fillRect(0,0,970,572);
caption('NÉON HORIZON  /  PERSONNAGES',26,36,17,'#86ecca');
caption('Rio : une frange asymétrique',26,75,32,'#eeeaf0');
caption('Rendu du jeu dans la copie locale. La barbe et la tenue restent les mêmes.',26,105,16,'#a8c5d5');
for (const [k,[angle,label]] of [[.02,'De face'],[.63,'De trois quarts']].entries()){
 const w=448,h=379,back=createCanvas(w,h),bc=back.getContext('2d'),frame=bc.createImageData(w,h),pixels=new Uint32Array(frame.data.buffer);
 const range=.487,eye=[Math.sin(angle)*range,1.703*d.height,Math.cos(angle)*range];
 pixels.fill(0xff30271e);
 draw(surfaceMaterialModulation,arrivalCeramicPool,body,pixels,w,h,eye,0,-angle);
 bc.putImageData(frame,0,0);const x=26+k*472;c.drawImage(back,x,135);caption(label,x,548,18,'#a8c5d5');
}
writeFileSync(process.argv[2],cv.toBuffer('image/png'));
