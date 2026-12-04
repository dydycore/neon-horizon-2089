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

import {getCharacterLifeProfile} from '../lore.mjs';
import {decodeBergs64} from '../public/bergs02-mesh.js';
import {bergs02Data} from '../public/bergs02-data.js';
import {GARMENT_MATERIALS} from '../public/surface-materials.js';
const out=process.argv[2];
const known=new Set(Object.values(GARMENT_MATERIALS));
function still(arr,id,w,h,angle,distance,eyeHeight,target){
 const eye=[Math.sin(angle)*distance,eyeHeight,Math.cos(angle)*distance];
 const cv=createCanvas(w,h),ctx=cv.getContext('2d'),frame=ctx.createImageData(w,h),pixels=new Uint32Array(frame.data.buffer);
 pixels.fill(0xff30271e);
 draw(surfaceMaterialModulation,arrivalCeramicPool,arr,pixels,w,h,eye,Math.atan2(target-eyeHeight,distance),-angle);
 ctx.putImageData(frame,0,0);writeFileSync(join(out,id+'.png'),cv.toBuffer('image/png'));
}
const profile={};
const all=process.argv[3]==='all',portraitsOnly=process.argv[4]==='portraits';
const ids=all?[...characters].sort((a,b)=>a.name.localeCompare(b.name,'fr')).map(n=>n.id):process.argv[3]?.split(',')??['zara','yuna'];
for(const id of ids){
 const n=characters.find(n=>n.id===id),d=residentCostume(id)??{height:n.height??1,width:1+(n.skin%3)*.045,texture:null};
 const rig=id==='kael'?decodeBergs64(bergs02Data,'kael'):await d.ready();
 if(!rig)throw Error('missing original rig '+id);
 const {body}=residentMesh({...n,x:0,z:0,yaw:0,...residentCostumeRender(id),height:d.height,profile:{index:characters.indexOf(n)},plan:{kind:'leisure'},reduceMotion:true},2,2);
 for(let v=0;v<body.length;v+=10){body[v]*=d.width;body[v+1]*=d.height;}
 if(portraitsOnly){
  // The wider portrait distance keeps hats, crowns and long side locks
  // in frame; no mesh or shoe changes are made for the catalogue.
  const headCenter=1.655*(d.height??1);
  still(body,id+'-face',440,510,.025,.63,headCenter,headCenter);
  still(body,id+'-troisquarts',440,510,.57,.67,headCenter,headCenter);
  profile[id]={name:n.name};continue;
 }
 const attire=[],surfaces={};
 for(let t=0;t<body.length;t+=30){
  const mat=body[t+9],kind=mat>=64?23+Math.floor((mat-64)/262144):mat;
  if(!known.has(kind))continue;
  // Some exports reuse the garment material on fingertip and low hair
  // triangles. Filter those original rig corners, too, for attire-only views.
  const vertices=[0,1,2].map(k=>rig.indices[t/10+k]);
  const bareHand=vertices.every(v=>{
   const [x,y,z,,,,r,g,b]=rig.points.subarray(v*10,v*10+9),joint=rig.weights[v*3];
   return (joint===3||joint===4||joint===9||joint===10)&&y>.83&&y<1.185&&Math.abs(x)>.24&&r>g*1.18&&g>b*1.09;
  });
  const lowHair=id==='yuna'&&vertices.every(v=>{
   const [x,y,z,,,,r,g,b]=rig.points.subarray(v*10,v*10+9);
   return rig.weights[v*3]===1&&y>1.33&&z<-.035&&b>r*1.17&&r<.20;
  });
  const aboveCollar=all&&vertices.every(v=>rig.weights[v*3]===1&&rig.points[v*10+1]>1.455);
  if(bareHand||lowHair||aboveCollar)continue;
  for(let j=0;j<30;j++)attire.push(body[t+j]);
  surfaces[kind]=(surfaces[kind]||0)+1;
 }
 if(attire.length<1000)throw Error('missing clothes: '+id);
 const garments=new Float32Array(attire),faceY=d.height*1.685,center=d.height*.93;
 still(body,id+'-face',420,510,.11,.50,faceY,faceY);
 if(process.argv[4]==='review')still(body,id+'-troisquarts',420,510,.57,.53,faceY,faceY);
 still(body,id+'-silhouette',360,510,.34,1.78,1.05,center);
 still(garments,id+'-tenue',360,510,.05,1.57,.87,center*.86);
 still(garments,id+'-dos',360,510,3.18,1.57,.87,center*.86);
 still(garments,id+'-detail',505,270,.32,.74,1.22*d.height,1.24*d.height);
 profile[id]={name:n.name,role:n.role,personality:n.personality,passion:getCharacterLifeProfile(id).passion,heightCm:d.heightCm,texture:d.texture,surfaces};
}
if(portraitsOnly){writeFileSync(join(out,'profile.json'),JSON.stringify(profile,null,2));process.exit(0);}
const colors=[[74,120,110],[115,65,122],[120,138,153],[73,109,147],[155,103,79]];
for(const [i,[name,kind]] of Object.entries(GARMENT_MATERIALS).entries()){
 const w=520,h=135,cv=createCanvas(w,h),ctx=cv.getContext('2d'),frame=ctx.createImageData(w,h);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const gain=surfaceMaterialModulation(kind,x/w*.75,y/h*.48,1.1);
  const shine=.82+.28*Math.exp(-((x/w-.61)**2)*16);
  const k=(y*w+x)*4;for(let c=0;c<3;c++)frame.data[k+c]=Math.min(255,Math.round(colors[i][c]*gain*shine));
  frame.data[k+3]=255;
 }
 ctx.putImageData(frame,0,0);writeFileSync(join(out,'mat-'+name+'.png'),cv.toBuffer('image/png'));
}
writeFileSync(join(out,'profile.json'),JSON.stringify(profile,null,2));
