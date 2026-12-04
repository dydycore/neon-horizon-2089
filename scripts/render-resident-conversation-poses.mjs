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
const board=createCanvas(1160,860),ctx=board.getContext('2d');
ctx.fillStyle='#101a26';ctx.fillRect(0,0,board.width,board.height);
function text(v,x,y,size,fill='#e8edf6',font='normal'){
 ctx.font=font+' '+size+'px sans-serif';ctx.fillStyle=fill;ctx.fillText(v,x,y);
}
text('NÉON HORIZON  /  ANIMATIONS',28,37,17,'#86ecca','bold');
text('Parler et écouter',28,82,36,'#f6edf1','bold');
text('Trois exemples des mêmes poses appliquées aux 50 personnages.',29,112,17,'#aabfca');
for(const [i,id] of ['rio','zara','yuna'].entries()){
 const n=characters.find(n=>n.id===id),d=residentCostume(id);
 if(!await d.ready())throw Error(id);
 const x=28+372*i;
 ctx.fillStyle='#182635';ctx.fillRect(x,144,360,652);
 text(n.name,x+15,184,25,'#f6edf1','bold');
 for(const [j,gesture] of ['talk','listen'].entries()){
  const {body}=residentMesh({...n,...residentCostumeRender(id),height:d.height,
   activityPose:'idle',profile:{index:characters.indexOf(n)},plan:{kind:'social'},conversationGesture:gesture},2.7,2);
  for(let v=0;v<body.length;v+=10){body[v]*=d.width;body[v+1]*=d.height;}
  const w=160,h=515,cv=createCanvas(w,h),bc=cv.getContext('2d'),frame=bc.createImageData(w,h);
  const angle=.31,r=2.20,eye=[Math.sin(angle)*r,.91,Math.cos(angle)*r],pixels=new Uint32Array(frame.data.buffer);
  pixels.fill(0xff30271e);
  draw(surfaceMaterialModulation,arrivalCeramicPool,body,pixels,w,h,eye,Math.atan2(d.height*.92-eye[1],r),-angle);
  bc.putImageData(frame,0,0);
  const px=x+15+j*170;ctx.drawImage(cv,px,205);
  text(gesture==='talk'?'Parle':'Écoute',px,751,16,'#86ecca','bold');
 }
}
text('Images tirées de la copie locale du jeu.',28,835,14,'#aabfca');
writeFileSync(process.argv[2],board.toBuffer('image/png'));
