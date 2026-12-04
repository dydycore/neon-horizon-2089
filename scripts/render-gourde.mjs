import {readFileSync,writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {join} from 'node:path';
import {characters} from '../characters.mjs';
import {residentMesh} from '../public/visuals.js';
import {surfaceMaterialModulation,arrivalCeramicPool} from '../public/surface-materials.js';
const req=createRequire(import.meta.url);
let createCanvas;try{({createCanvas}=req('@napi-rs/canvas'));}catch{({createCanvas}=req(join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'@napi-rs/canvas')));}
const src=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
const cut=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)));
const bake=new Function(cut('const V=[],D=[]','const solid=')+'box(0,-.06,0,8,.12,8,[.10,.21,.25],8);return new Float32Array(V);');
const draw=new Function('room','mesh','rgb','w','h','eye','yaw','pitch','surfaceMaterialModulation','arrivalCeramicPool',cut('function multiply(','let player=')+cut('function project(','function renderSoftware(')+
 'softwareDaylight=.70;const depth=new Float32Array(w*h);fillSoftwareSky(rgb,w,h,pitch,true);const vp=matrix(eye,yaw,pitch,w/h,1.18);drawSoftwareMesh(room,vp,eye,true,rgb,depth,w,h);drawSoftwareMesh(mesh,vp,eye,true,rgb,depth,w,h,true);');
const n={...characters.find(c=>c.id==='iris'),activityPose:'drink-water',motionTime:.8};
const view=residentMesh(n,.8,2),height=n.height||1,mesh=[];
for(const [part,bob] of [[view.body,view.bob],[view.limbs,0]])for(let i=0;i<part.length;i+=10){
 const p=part.slice(i,i+10);p[1]=(p[1]+bob)*height;mesh.push(...p);
}
const W=1060,H=590,c=createCanvas(W,H),ctx=c.getContext('2d'),frame=ctx.createImageData(W,H-94);
const eye=[.68,1.52,1.70],at=[.10,1.61,.22],yaw=Math.atan2(at[0]-eye[0],eye[2]-at[2]),pitch=Math.atan2(at[1]-eye[1],Math.hypot(at[0]-eye[0],eye[2]-at[2]));
draw(bake(),new Float32Array(mesh),new Uint32Array(frame.data.buffer),W,frame.height,eye,yaw,pitch,surfaceMaterialModulation,arrivalCeramicPool);
ctx.fillStyle='#101c25';ctx.fillRect(0,0,W,H);ctx.putImageData(frame,0,68);
ctx.fillStyle='#83e6cd';ctx.font='bold 14px sans-serif';ctx.fillText('NÉON HORIZON 2089 / ESSAI LOCAL',22,24);
ctx.fillStyle='#eaf7f8';ctx.font='bold 27px sans-serif';ctx.fillText('Gourde réutilisable et geste de boisson',22,55);
ctx.font='13px sans-serif';ctx.fillText('Pose et objet du moteur · rendu de contrôle, pas une capture de partie',22,575);
writeFileSync(process.argv[2],c.toBuffer('image/png'));
