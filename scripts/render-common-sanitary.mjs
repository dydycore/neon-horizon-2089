import {readFileSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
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
const past=process.argv[3]?await import(pathToFileURL(resolve(process.argv[3])).href):null;
const bake=new Function('room','decorate',cut('const V=[],D=[]','const solid=')+
 'room.draw(decorate({box,cylinder,sphere,tri},room));return new Float32Array(V);');
const draw=new Function('mesh','rgb','w','h','eye','yaw','pitch','surfaceMaterialModulation','arrivalCeramicPool',cut('function multiply(','let player=')+cut('function project(','function renderSoftware(')+
 'softwareDaylight=.68;const depth=new Float32Array(w*h);fillSoftwareSky(rgb,w,h,pitch,true);drawSoftwareMesh(mesh,matrix(eye,yaw,pitch,w/h,1.36),eye,true,rgb,depth,w,h);');
const W=1400,H=760,canvas=createCanvas(W,H),ctx=canvas.getContext('2d');
ctx.fillStyle='#101b22';ctx.fillRect(0,0,W,H);
const venues=[['bar','Le Virage',-.47,1.67],['hopital','Hôpital',-.48,1.62]];
for(const [i,[venueId,label,dx,dz]] of venues.entries()){
 const building=model.buildings.find(b=>b.id===model.venueBuilding[venueId]);
 const room=createInteriorRoom(building,{type:'venue',venueId},characters);
 const [p]=room.sanitaryFixtures;
 const eye=[p.x+dx,1.44,p.z+dz],yaw=Math.atan2(p.x-eye[0],eye[2]-p.z),pitch=Math.atan2(.64-eye[1],Math.hypot(dx,dz));
 const frame=ctx.createImageData(W/2-4,H-111);
 draw(bake(past?past.createInteriorRoom(building,{type:'venue',venueId},characters):room,premiumRoomPrimitives),new Uint32Array(frame.data.buffer),frame.width,frame.height,eye,yaw,pitch,surfaceMaterialModulation,arrivalCeramicPool);
 ctx.putImageData(frame,i*W/2+2,73);
 ctx.font='bold 23px sans-serif';ctx.fillStyle='#eefbfb';ctx.fillText(label,i*W/2+22,H-11);
}
ctx.fillStyle='#f4b87d';ctx.font='bold 13px sans-serif';ctx.fillText('NÉON HORIZON / VUES LOCALES DES MAILLAGES',26,24);
ctx.fillStyle='#eaf7f8';ctx.font='bold 28px sans-serif';ctx.fillText(past?'Avant · cuvettes d’origine':'Après · Le modèle du Café des Aurores, sans redimensionnement',26,55);
writeFileSync(process.argv[2],canvas.toBuffer('image/png'));
