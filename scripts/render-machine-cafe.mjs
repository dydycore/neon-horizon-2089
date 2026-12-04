import {readFileSync,writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {join} from 'node:path';
import {createCafeAuroresRoom} from '../cafe-aurores-room.mjs';
import {surfaceMaterialModulation,arrivalCeramicPool} from '../public/surface-materials.js';
const req=createRequire(import.meta.url);
let createCanvas;try{({createCanvas}=req('@napi-rs/canvas'));}catch{({createCanvas}=req(join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'@napi-rs/canvas')));}
const src=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
const cut=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)));
const room=createCafeAuroresRoom({id:'machine-cafe',venueNames:{cafe:'Café des Aurores'}},{streetEntry:true});
const bake=new Function('room','cafeBrew',cut('const V=[],D=[]','const solid=')+cut('function drawCafeMachine(){','function roofFruitReceiver(){')+
 'room.draw({box,cylinder,sphere,tri});drawCafeMachine();return new Float32Array(V);');
const draw=new Function('mesh','rgb','w','h','eye','yaw','pitch','surfaceMaterialModulation','arrivalCeramicPool',cut('function multiply(','let player=')+cut('function project(','function renderSoftware(')+
 'softwareRoomLight=1;const depth=new Float32Array(w*h);fillSoftwareSky(rgb,w,h,pitch,true);drawSoftwareMesh(mesh,matrix(eye,yaw,pitch,w/h,1.34),eye,true,rgb,depth,w,h);');
const W=1152,H=716,c=createCanvas(W,H),ctx=c.getContext('2d');
ctx.fillStyle='#101b22';ctx.fillRect(0,0,W,H);
for(const [i,brewing] of [false,true].entries()){
 const eye=[.29,1.80,-1.95],at=[1.71,1.37,-2.65];
 const yaw=Math.atan2(at[0]-eye[0],eye[2]-at[2]),pitch=Math.atan2(at[1]-eye[1],Math.hypot(at[0]-eye[0],eye[2]-at[2]));
 const frame=ctx.createImageData(W/2-12,547);
 draw(bake(room,brewing),new Uint32Array(frame.data.buffer),frame.width,frame.height,eye,yaw,pitch,surfaceMaterialModulation,arrivalCeramicPool);
 ctx.putImageData(frame,i*W/2+6,85);
 ctx.fillStyle='#eaf7f8';ctx.font='bold 20px sans-serif';
 ctx.fillText(i?'02  ·  Écoulement dans la tasse':'01  ·  Machine à l’arrêt',i*W/2+26,662);
}
ctx.fillStyle='#86ebc7';ctx.font='bold 15px sans-serif';ctx.fillText('NÉON HORIZON 2089  /  ESSAI LOCAL',26,28);
ctx.fillStyle='#eaf7f8';ctx.font='bold 32px sans-serif';ctx.fillText('Machine du Café des Aurores',26,64);
ctx.fillStyle='#a9c8d0';ctx.font='14px sans-serif';ctx.fillText('Maillage de contrôle · décor simplifié · pas une capture du jeu',26,696);
writeFileSync(process.argv[2],c.toBuffer('image/png'));
