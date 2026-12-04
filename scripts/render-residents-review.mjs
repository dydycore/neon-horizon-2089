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
const withBody=process.argv[3]==='personnalites',retouched=process.argv[3]==='retouches';
const board=createCanvas(1050,withBody?782:660),ctx=board.getContext('2d');
ctx.fillStyle='#101a26';ctx.fillRect(0,0,1050,board.height);
function t(v,x,y,size,fill='#e8edf6',weight='normal'){
 ctx.font=weight+' '+size+'px sans-serif';ctx.fillStyle=fill;ctx.fillText(v,x,y);
}
t('NÉON HORIZON  /  PERSONNAGES',28,36,15,'#86ecca','bold');
t(withBody?'Zara et Yuna · visage et silhouette':retouched?'Zara et Yuna · visages retouchés':'Les deux visages à revoir en premier',28,78,32,'#f6edf1','bold');
t(retouched?'Rendus après les retouches, sur les modèles d’origine.':'Rendus actuels du jeu. Ces deux retouches ne sont pas encore faites.',29,105,17,'#aabfca');
const rows=[
 ['zara','Zara',retouched?'Sourcils prune plus fins et moins inclinés.':'Adoucir l’angle et l’épaisseur des sourcils.'],
 ['yuna','Yuna',retouched?'Frange relevée pour dégager les yeux.':'Dégager l’œil caché par la frange.']
];
for(const [i,[id,name,label]] of rows.entries()){
 const n=characters.find(n=>n.id===id),d=residentCostume(id);
 if(!await d.ready())throw Error('missing styled model: '+id);
 const {body}=residentMesh({...n,x:0,z:0,yaw:0,...residentCostumeRender(id),height:d.height,profile:{index:characters.indexOf(n)},plan:{kind:'leisure'},reduceMotion:true},2,2);
 for(let v=0;v<body.length;v+=10){body[v]*=d.width;body[v+1]*=d.height;}
 const x=28+502*i;
 ctx.fillStyle='#182635';ctx.fillRect(x,132,490,withBody?590:480);
 t(name,x+15,172,25,'#f6edf1','bold');
 for (const [j,[angle,camera]] of (withBody?[[.16,'Visage'],[.32,'Vue en pied']]:[[.012,'De face'],[.59,'De trois quarts']]).entries()){
  const w=223,h=320,cv=createCanvas(w,h),bc=cv.getContext('2d'),frame=bc.createImageData(w,h);
  const full=withBody&&j===1,r=full?1.88:.47,eye=[Math.sin(angle)*r,full?1.03:1.688*d.height,Math.cos(angle)*r];
  const pixels=new Uint32Array(frame.data.buffer);
  pixels.fill(0xff30271e);
  draw(surfaceMaterialModulation,arrivalCeramicPool,body,pixels,w,h,eye,full?Math.atan2(.94*d.height-eye[1],r):0,-angle);
  bc.putImageData(frame,0,0);
  const px=x+15+j*237;
  ctx.drawImage(cv,px,192);
  t(camera,px,540,15,'#aabfca');
 }
 if(withBody){
  const personality=n.personality[0].toUpperCase()+n.personality.slice(1);
  const [work,passion]=id==='zara'?
   ['Crée des vêtements lumineux qui suivent les mouvements.','Réinventer une silhouette par les vêtements.']:
   ['Crée des jardins où le vent fait vibrer des carillons.','Accorder de petites pierres sonores pour le plaisir.'];
  t(n.role+' · '+personality,x+15,575,15,'#e8edf6');
  t('Métier : '+work,x+15,609,15,'#e8edf6');
  t('Passion : '+passion,x+15,640,15,'#e8edf6');
  t('À revoir : '+label[0].toLowerCase()+label.slice(1),x+15,685,16,'#86ecca');
 }else t(label,x+15,580,17,'#86ecca');
}
t(retouched?'Même tenue et même modèle de personnage.':'Rio n’est pas dans cette planche : sa coiffure a été validée.',28,withBody?756:640,15,'#aabfca');
writeFileSync(process.argv[2],board.toBuffer('image/png'));
