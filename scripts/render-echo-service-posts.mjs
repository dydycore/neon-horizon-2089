import {readFileSync,writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {join} from 'node:path';
import {createInteriorRoom} from '../interiors.mjs';
import {createPublicTablets} from '../public/public-tablets.js';
import {selectEchoProjection,drawEchoProjection} from '../public/echo-merkaba.js';
import {surfaceMaterialModulation,arrivalCeramicPool} from '../public/surface-materials.js';
const req=createRequire(import.meta.url);
let createCanvas;try{({createCanvas}=req('@napi-rs/canvas'));}catch{({createCanvas}=req(join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'@napi-rs/canvas')));}
const src=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
const cut=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)));
const bake=new Function('drawScene','drawEchoProjection','anchor','phase',cut('const V=[],D=[]','const solid=')+
 'drawScene({box,cylinder,sphere,tri});drawEchoProjection({tri},anchor,phase);return new Float32Array(V);');
const draw=new Function('mesh','rgb','w','h','eye','yaw','pitch','surfaceMaterialModulation','arrivalCeramicPool','indoor',cut('function multiply(','let player=')+cut('function project(','function renderSoftware(')+
 'softwareDaylight=.56;const depth=new Float32Array(w*h);fillSoftwareSky(rgb,w,h,pitch,indoor);drawSoftwareMesh(mesh,matrix(eye,yaw,pitch,w/h,1.31),eye,indoor,rgb,depth,w,h);');
const W=1350,H=685,c=createCanvas(W,H),ctx=c.getContext('2d');
ctx.fillStyle='#111e29';ctx.fillRect(0,0,W,H);
const entries=[['place','refuge-meal','01 · Repas gratuit au Refuge',.9,2.35],
 ['gare','echo-gare-depot','02 · Dépôt du grossiste, à la gare',.84,2.15]].map(([venueId,id,label,dx,dz])=>{
 const room=createInteriorRoom({id:'echo-'+venueId,venueIds:[venueId],floorCount:4},{type:'venue',venueId},[],{foodStations:true});
 const point=room.hotspots.find(h=>h.id===id);
 return {anchor:selectEchoProjection({player:point,room}),drawScene:api=>{room.draw(api);room.drawOverlay?.(api);},dx,dz,label,indoor:true};
});
for(const [i,e] of entries.entries()){
 const a=e.anchor;const eye=[a.x+e.dx,1.52,a.z+e.dz],at=[a.x,a.y-.5,a.z];
 const yaw=Math.atan2(at[0]-eye[0],eye[2]-at[2]),pitch=Math.atan2(at[1]-eye[1],Math.hypot(at[0]-eye[0],eye[2]-at[2]));
 const frame=ctx.createImageData(650,503),x=12+i*675;
 draw(bake(e.drawScene,drawEchoProjection,a,.47+i*.61),new Uint32Array(frame.data.buffer),frame.width,frame.height,eye,yaw,pitch,surfaceMaterialModulation,arrivalCeramicPool,e.indoor);
 ctx.putImageData(frame,x,87);
 ctx.fillStyle='#eaf7f8';ctx.font='bold 23px sans-serif';ctx.fillText(e.label,x+13,626);
}
ctx.fillStyle='#86ebc7';ctx.font='bold 15px sans-serif';ctx.fillText('NÉON HORIZON 2089 / COPIE LOCALE',25,29);
ctx.fillStyle='#eaf7f8';ctx.font='bold 31px sans-serif';ctx.fillText('Écho aux postes de service',25,67);
ctx.fillStyle='#b0ccd3';ctx.font='15px sans-serif';ctx.fillText('Rendus du maillage du jeu : deux appareils en copie locale. Pas une capture du site privé.',25,665);
writeFileSync(process.argv[2],c.toBuffer('image/png'));
