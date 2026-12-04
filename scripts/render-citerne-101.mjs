import {readFileSync,writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {join} from 'node:path';
import {characters} from '../characters.mjs';
import {PLACES} from '../simulation.mjs';
import {buildInteriorCatalog,ensureSafeEntrances} from '../interiors.mjs';
import {RELATIONSHIP_VENUES} from '../relationships.mjs';
import {airRoofTerraces} from '../public/air-mobility.js';
import {drawPremiumRoofTerrace} from '../public/city-premium.js';
import {GARDEN_ROOF_ID,GARDEN_PLANT_MINUTES,roofGardenLayout} from '../public/roof-garden.js';
import {surfaceMaterialModulation,arrivalCeramicPool} from '../public/surface-materials.js';
const req=createRequire(import.meta.url);
let createCanvas;try{({createCanvas}=req('@napi-rs/canvas'));}catch{({createCanvas}=req(join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'@napi-rs/canvas')));}
const src=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
const cut=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)));
const buildings=new Function(cut('let seed=7814','const vertexSrc')+';return [...colliders,{x:0,z:-115,w:16,d:13,h:64}];')();
const model=ensureSafeEntrances(buildInteriorCatalog(buildings,characters,{...PLACES,...Object.fromEntries(RELATIONSHIP_VENUES.map(v=>[v.id,{name:v.label,...v.position}]))},{streetFrontages:true}));
const roof=airRoofTerraces(model.buildings).find(b=>b.id===GARDEN_ROOF_ID);
const bake=new Function('roof','roofGardenLayout','drawPremiumRoofTerrace','GARDEN_PLANT_MINUTES','state','buildings',
 cut('const V=[],D=[]','const solid=')+cut('function drawRoofCrop(){','const insideAirRoof=')+`
 const airRoof=roof,airTerraces=[roof],roofGarden={view:()=>state};
 for(const b of buildings){
  const h=b.h;if(!Number.isFinite(h)||Math.hypot(b.x-roof.x,b.z-roof.z)>120)continue;
  box(b.x,h/2-.2,b.z,b.w*.93,h,b.d*.92,[.125,.22,.30],6);
  for(let k=4;k<h-2;k+=4)box(b.x,k,b.z,b.w*.947,.07,b.d*.937,[.22,.41,.46],.38);
 }
 box(0,-.1,-45,135,.2,180,[.105,.18,.20],6);
 drawAirTerraces();drawRoofCrop();return new Float32Array(V);
 `);
const draw=new Function('mesh','rgb','w','h','eye','yaw','pitch','surfaceMaterialModulation','arrivalCeramicPool',cut('function multiply(','let player=')+cut('function project(','function renderSoftware(')+
 'softwareDaylight=.67;const depth=new Float32Array(w*h);fillSoftwareSky(rgb,w,h,pitch,false);drawSoftwareMesh(mesh,matrix(eye,yaw,pitch,w/h,1.31),eye,false,rgb,depth,w,h);');
const W=1440,H=790,c=createCanvas(W,H),ctx=c.getContext('2d');
ctx.fillStyle='#101b22';ctx.fillRect(0,0,W,H);
const layout=roofGardenLayout(roof);
for(const [i,state] of [{phase:'empty'},{phase:'ready'}].entries()){
 const eye=i?[roof.x-1.0,roof.height+2.04,roof.z-.09]:[roof.x+2.55,roof.height+3.35,roof.z+2.05],at=i?[layout.collector.x,roof.height+.59,layout.collector.z]:[roof.x-.62,roof.height+.45,roof.z-1.37];
 const yaw=Math.atan2(at[0]-eye[0],eye[2]-at[2]),pitch=Math.atan2(at[1]-eye[1],Math.hypot(at[0]-eye[0],eye[2]-at[2]));
 const frame=ctx.createImageData(W/2-12,635);
 draw(bake(roof,roofGardenLayout,drawPremiumRoofTerrace,GARDEN_PLANT_MINUTES,state,buildings),new Uint32Array(frame.data.buffer),frame.width,frame.height,eye,yaw,pitch,surfaceMaterialModulation,arrivalCeramicPool);
 ctx.putImageData(frame,i*W/2+6,78);
 ctx.fillStyle='#eaf7f8';ctx.font='bold 23px sans-serif';
 ctx.fillText(i?'02  ·  Collecteur et conduite':'01  ·  Citerne à gauche du bac',i*W/2+26,746);
}
ctx.fillStyle='#86ebc7';ctx.font='bold 15px sans-serif';ctx.fillText('NÉON HORIZON 2089  /  ESSAI LOCAL',26,28);
ctx.fillStyle='#eaf7f8';ctx.font='bold 32px sans-serif';ctx.fillText('Citerne de pluie · Toit du 101',26,64);
ctx.fillStyle='#a9c8d0';ctx.font='14px sans-serif';ctx.fillText('Maillages du jardin et de la citerne · Volumes simplifiés pour le quartier · Pas une capture du jeu',26,774);
writeFileSync(process.argv[2],c.toBuffer('image/png'));
