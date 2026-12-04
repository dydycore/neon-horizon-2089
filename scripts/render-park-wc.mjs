import {readFileSync,writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {join} from 'node:path';
import {createStreetSpaces,PARK_WC,drawParkToiletDoor,drawParkToiletShell} from '../public/street-spaces.js';
import {surfaceMaterialModulation,arrivalCeramicPool} from '../public/surface-materials.js';
const req=createRequire(import.meta.url);
let createCanvas;try{({createCanvas}=req('@napi-rs/canvas'));}catch{({createCanvas}=req(join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'@napi-rs/canvas')));}
const src=readFileSync(new URL('../public/game.js',import.meta.url),'utf8'),cut=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)));
const target=createStreetSpaces({parkToilet:true,management:true});
const opaque=process.argv[3]!=='vacant',inner=process.argv[3]==='interior';
const [geo,glass]=new Function('target','drawParkToiletDoor','drawParkToiletShell','opaque',cut('const V=[],D=[]','const solid=')+'box(21,-.09,-32,30,.10,50,[.31,.36,.36],7);target.draw({box,cylinder,sphere,tri},"east-resonance");const g=[];const shell=(...x)=>{if(x[5]!==43)return tri(...x);vertices=g;tri(...x);vertices=V;};drawParkToiletShell({box,tri:shell},opaque);drawParkToiletDoor({box,tri:shell},0,opaque);return [new Float32Array(V),new Float32Array(g)];')(target,drawParkToiletDoor,drawParkToiletShell,opaque);
const render=new Function('geo','glass','pixels','w','h','eye','yaw','pitch','surfaceMaterialModulation','arrivalCeramicPool',cut('function multiply(','let player=')+cut('function project(','function renderSoftware(')+
 'softwareDaylight=.78;const depth=new Float32Array(w*h),vp=matrix(eye,yaw,pitch,w/h,1.61);fillSoftwareSky(pixels,w,h,pitch,false,yaw,.78);drawSoftwareMesh(geo,vp,eye,false,pixels,depth,w,h,false,1,true);overlayParkGlass(glass,vp,eye,pixels,depth,w,h,{pixels:new Uint32Array(w*h),depth:new Float32Array(w*h)});');
const W=1280,H=816,cv=createCanvas(W,H),ctx=cv.getContext('2d'),frame=ctx.createImageData(W,H-100),pixels=new Uint32Array(frame.data.buffer);
const eye=inner?[25.35,1.78,-34.09]:[23.15,2.10,-28.14];
const x=inner?27.09:PARK_WC.x,z=inner?-35.63:PARK_WC.z;
const yaw=Math.atan2(x-eye[0],eye[2]-z),pitch=Math.atan2((inner?1.08:1.32)-eye[1],Math.hypot(x-eye[0],z-eye[2]));
render(geo,glass,pixels,W,H-100,eye,yaw,pitch,surfaceMaterialModulation,arrivalCeramicPool);
ctx.fillStyle='#101b22';ctx.fillRect(0,0,W,H);ctx.putImageData(frame,0,70);
ctx.fillStyle='#f5b577';ctx.font='bold 12px sans-serif';ctx.fillText('NÉON HORIZON  /  JARDIN DES RÉSONANCES',28,24);
ctx.fillStyle='#eaf7f8';ctx.font='bold 26px sans-serif';ctx.fillText(inner?'Toilettes du jardin · face intérieure':opaque?'Toilettes du jardin · occupées':'Toilettes du jardin · libres',28,54);
ctx.fillStyle='#a7c6cb';ctx.font='13px sans-serif';ctx.fillText('Vue locale tirée des maillages du jeu  •  Pavillon accessible depuis l’allée du jardin',28,H-9);
writeFileSync(process.argv[2],cv.toBuffer('image/png'));
