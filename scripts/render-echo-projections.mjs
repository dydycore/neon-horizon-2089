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
const tablets=createPublicTablets({buildings:[]}),shell=tablets.tablets[0],tablet=tablets.nearby(shell.approach,{isStreet:true});
const workspace=createInteriorRoom({id:'echo-cafe-proof',venueIds:['cafe'],floorCount:4},{type:'venue',venueId:'cafe'},[],{managementTerminal:true});
const workstation=workspace.hotspots.find(h=>h.kind==='management-terminal');
const entries=[
 {anchor:selectEchoProjection({player:shell.approach,tablet,tabletShell:shell}),drawScene(api){
  api.box(shell.x,-.08,shell.z,20,.16,20,[.23,.31,.32],7);
  api.box(shell.x-2.8,1.7,shell.z-2.9,1.9,3.4,1.4,[.24,.34,.38],9);
  api.box(shell.x+1.9,1.6,shell.z-2.5,2.8,3.2,.25,[.24,.33,.37],9);
  tablets.draw(api);
 },dx:.95,dz:2.9,label:'01 · Borne publique',indoor:false},
 {anchor:selectEchoProjection({player:workstation,room:workspace}),drawScene:api=>{workspace.draw(api);workspace.drawOverlay(api);},dx:-.56,dz:2.35,label:'02 · Ordinateur de gestion du Café',indoor:true}
];
for(const [i,e] of entries.entries()){
 const a=e.anchor;const eye=[a.x+e.dx,1.52,a.z+e.dz],at=[a.x,a.y-.5,a.z];
 const yaw=Math.atan2(at[0]-eye[0],eye[2]-at[2]),pitch=Math.atan2(at[1]-eye[1],Math.hypot(at[0]-eye[0],eye[2]-at[2]));
 const frame=ctx.createImageData(650,503),x=12+i*675;
 draw(bake(e.drawScene,drawEchoProjection,a,.47+i*.61),new Uint32Array(frame.data.buffer),frame.width,frame.height,eye,yaw,pitch,surfaceMaterialModulation,arrivalCeramicPool,e.indoor);
 ctx.putImageData(frame,x,87);
 ctx.fillStyle='#eaf7f8';ctx.font='bold 23px sans-serif';ctx.fillText(e.label,x+13,626);
}
ctx.fillStyle='#86ebc7';ctx.font='bold 15px sans-serif';ctx.fillText('NÉON HORIZON 2089 / COPIE LOCALE',25,29);
ctx.fillStyle='#eaf7f8';ctx.font='bold 31px sans-serif';ctx.fillText('Écho : hologramme transparent',25,67);
ctx.fillStyle='#b0ccd3';ctx.font='15px sans-serif';ctx.fillText('Rendus du même maillage à deux phases. Décor extérieur simplifié. Pas une capture du site privé.',25,665);
writeFileSync(process.argv[2],c.toBuffer('image/png'));
