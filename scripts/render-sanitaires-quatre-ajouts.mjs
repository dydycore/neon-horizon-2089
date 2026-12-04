import {readFileSync,writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {join} from 'node:path';
import {createInteriorRoom} from '../interiors.mjs';
import {characters} from '../characters.mjs';
import {drawIndoorSanitaryCabin} from '../public/street-spaces.js';
import {surfaceMaterialModulation,arrivalCeramicPool} from '../public/surface-materials.js';
const require=createRequire(import.meta.url);
let createCanvas;try{({createCanvas}=require('@napi-rs/canvas'));}catch{({createCanvas}=require(join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'@napi-rs/canvas')));}
const src=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
const cut=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)));
const bake=new Function('room','drawCabin',cut('const V=[],D=[]','const solid=')+
 'room.draw({box,cylinder,sphere,tri});drawCabin({box,tri},room.privacyCabin,{phase:0,opaque:true});return new Float32Array(V);');
const draw=new Function('mesh','rgb','w','h','eye','yaw','pitch','surfaceMaterialModulation','arrivalCeramicPool',cut('function multiply(','let player=')+cut('function project(','function renderSoftware(')+
 'softwareDaylight=.68;const depth=new Float32Array(w*h);fillSoftwareSky(rgb,w,h,pitch,true);drawSoftwareMesh(mesh,matrix(eye,yaw,pitch,w/h,1.23),eye,true,rgb,depth,w,h);');
const W=1300,H=900,c=createCanvas(W,H),ctx=c.getContext('2d');
ctx.fillStyle='#101c25';ctx.fillRect(0,0,W,H);
const rooms=[['boulangerie','Boulangerie'],['epicerie','Épicerie'],['ecole','École'],['cinema','Cinéma']];
for(const [i,[id,label]] of rooms.entries()){
 const room=createInteriorRoom({id:id+'-sanitaire-audit',venueIds:[id],floorCount:4},{type:'venue',venueId:id},characters,{managementTerminal:true,foodStations:true});
 const p=room.privacyCabin,o=p.outside,d=p.doorway,gap=Math.hypot(o.x-d.x,o.z-d.z),nx=(o.x-d.x)/gap,nz=(o.z-d.z)/gap;
 const eye=[o.x+nx*1.9+nz*.91,1.63,o.z+nz*1.9-nx*.91],yaw=Math.atan2(p.x-eye[0],eye[2]-p.z),pitch=Math.atan2(1.3-eye[1],Math.hypot(p.x-eye[0],eye[2]-p.z));
 const frame=ctx.createImageData(W/2-18,344);
 draw(bake(room,drawIndoorSanitaryCabin),new Uint32Array(frame.data.buffer),frame.width,frame.height,eye,yaw,pitch,surfaceMaterialModulation,arrivalCeramicPool);
 const x=i%2*(W/2)+9,y=Math.floor(i/2)*394+78;
 ctx.putImageData(frame,x,y);
 ctx.font='bold 20px sans-serif';ctx.fillStyle='#eaf7f8';ctx.fillText(label,x+15,y+371);
}
ctx.fillStyle='#83e6cd';ctx.font='bold 15px sans-serif';ctx.fillText('NÉON HORIZON 2089 / ESSAI LOCAL',18,28);
ctx.fillStyle='#eaf7f8';ctx.font='bold 30px sans-serif';ctx.fillText('Quatre nouvelles salles de bain',18,64);
ctx.font='14px sans-serif';ctx.fillText('Vue depuis le corridor, cabine en mode occupé. Rendus des maillages, pas des captures du lien privé.',18,888);
writeFileSync(process.argv[2],c.toBuffer('image/png'));
