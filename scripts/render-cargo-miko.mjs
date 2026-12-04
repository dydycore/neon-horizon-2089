import {readFileSync,writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {join} from 'node:path';
import {drawFlightPod} from '../public/air-mobility.js';
import {surfaceMaterialModulation,arrivalCeramicPool} from '../public/surface-materials.js';
let createCanvas;const req=createRequire(import.meta.url);
try{({createCanvas}=req('@napi-rs/canvas'));}catch{({createCanvas}=req(join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'@napi-rs/canvas')));}
const src=readFileSync(new URL('../public/game.js',import.meta.url),'utf8'),cut=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)));
const geometry=new Function('draw','id',cut('const V=[],D=[]','const solid=')+
 'box(0,-.04,0,10,.08,10,[.11,.21,.25],8);box(0,.008,0,4.50,.022,4.50,[.22,.36,.36],9);draw({tri},{id,x:0,y:1.2,z:0,yaw:0,phase:"idle"});return new Float32Array(V);');
const paint=new Function('surfaceMaterialModulation','arrivalCeramicPool','mesh','pixels','w','h','eye','yaw','pitch',cut('function multiply(','let player=')+
 cut('function project(','function drawAtmosphere(')+'softwareRoomLight=1;const depth=new Float32Array(w*h),vp=matrix(eye,yaw,pitch,w/h,1.20);drawSoftwareMesh(mesh,vp,eye,true,pixels,depth,w,h,false,1,false);');
const total=createCanvas(1520,596),ctx=total.getContext('2d');
ctx.fillStyle='#0d1a25';ctx.fillRect(0,0,1520,596);ctx.fillStyle='#a5ecce';ctx.font='bold 27px sans-serif';
ctx.fillText('NÉON HORIZON / PROTOTYPE CARGO DE MIKO',18,42);
for(const [id,left,label] of [['aero-3',12,'AVANT · véhicule de la flotte publique'],['cargo-1',764,'APRÈS · prototype de la Fabrique']]){
 const W=742,H=470,pane=createCanvas(W,H),pc=pane.getContext('2d'),frame=pc.createImageData(W,H),pixels=new Uint32Array(frame.data.buffer);
 pixels.fill(0xff21180f);
 const eye=[2.90,2.46,3.15],yaw=Math.atan2(-eye[0],eye[2]),pitch=Math.atan2(1.07-eye[1],Math.hypot(eye[0],eye[2]));
 paint(surfaceMaterialModulation,arrivalCeramicPool,geometry(drawFlightPod,id),pixels,W,H,eye,yaw,pitch);
 pc.putImageData(frame,0,0);ctx.drawImage(pane,left,60);
 ctx.fillStyle='#edf3f4';ctx.font='bold 17px sans-serif';ctx.fillText(label,left+11,560);
}
ctx.fillStyle='#96adba';ctx.font='13px sans-serif';ctx.fillText('Maillages du moteur · rendu de contrôle local',20,583);
writeFileSync(process.argv[2],total.toBuffer('image/png'));
