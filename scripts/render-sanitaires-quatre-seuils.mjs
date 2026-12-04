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
const W=1440,H=980,c=createCanvas(W,H),ctx=c.getContext('2d');
ctx.fillStyle='#101c25';ctx.fillRect(0,0,W,H);
const rooms=[['jardin','Serre des racines · céramique verte'],['belvedere','Belvédère · métal bleuté'],['vetements','Vestiaire · prune fumée'],['pawnshop','Comptoir des trouvailles · bronze']]; 
for(const [i,[id,label]] of rooms.entries()){
 const room=createInteriorRoom({id:id+'-sanitaire-audit',venueIds:[id],floorCount:4},{type:'venue',venueId:id},characters,{managementTerminal:true,foodStations:true});
 const p=room.privacyCabin,o=p.outside,d=p.doorway,gap=Math.hypot(o.x-d.x,o.z-d.z),nx=(o.x-d.x)/gap,nz=(o.z-d.z)/gap;
 const mesh=bake(room,drawIndoorSanitaryCabin);
 const target=room.hotspots.find(h=>h.kind==='water'&&h.privacyTap).interactionAnchor;
 const side=p.turn===1?1:-1;
 const eyeOutside=p.turn===0?[p.x+3.30,1.62,p.z+4.14]:[o.x+nx*2.02-nz*.93,1.63,o.z+nz*2.02+nx*.93];
 const eyeInside=p.turn===0?[p.x-.82,1.46,p.z+.89]:[p.x+nx*.89,1.46,p.z+nz*.89-side*.82];
 const views=[[eyeOutside,[p.x,1.30,p.z]],[eyeInside,[target.x,.81,target.z]]];
 for(const [k,[eye,at]] of views.entries()){
  const yaw=Math.atan2(at[0]-eye[0],eye[2]-at[2]),pitch=Math.atan2(at[1]-eye[1],Math.hypot(at[0]-eye[0],eye[2]-at[2]));
  const frame=ctx.createImageData(342,363);
  draw(mesh,new Uint32Array(frame.data.buffer),frame.width,frame.height,eye,yaw,pitch,surfaceMaterialModulation,arrivalCeramicPool);
  const x=i%2*720+k*350+10,y=Math.floor(i/2)*421+88;
  ctx.putImageData(frame,x,y);
  ctx.font='bold 15px sans-serif';ctx.fillStyle='#c1dbdb';ctx.fillText(k?'Lavabo · vue intérieure':'Cabine · vue du corridor',x+10,y+382);
 }
 ctx.font='bold 21px sans-serif';ctx.fillStyle='#eaf7f8';ctx.fillText(label,i%2*720+20,Math.floor(i/2)*421+494);
}
ctx.fillStyle='#83e6cd';ctx.font='bold 15px sans-serif';ctx.fillText('NÉON HORIZON 2089 / ESSAI LOCAL',18,28);
ctx.fillStyle='#eaf7f8';ctx.font='bold 30px sans-serif';ctx.fillText('La cabine du Café, adaptée à quatre lieux',18,64);
ctx.font='14px sans-serif';ctx.fillText('Cabine occupée et détail du lavabo. Rendus des maillages, pas des captures du lien privé.',18,967);
writeFileSync(process.argv[2],c.toBuffer('image/png'));
